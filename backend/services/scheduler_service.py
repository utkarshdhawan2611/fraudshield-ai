"""
Background scheduler — periodically fetches simulated bank transactions
and runs them through the fraud detection pipeline.
"""
from apscheduler.schedulers.background import BackgroundScheduler
from services.banking_service import fetch_transactions_for_account
from services.fraud_service import analyze_transaction, create_fraud_alert
from models import BankAccount, Transaction
from extensions import db
import logging

logger = logging.getLogger(__name__)
_scheduler = None

def process_new_transactions(app):
    """Fetch and process transactions for all connected accounts."""
    with app.app_context():
        accounts = BankAccount.query.filter_by(is_connected=True).all()
        for account in accounts:
            try:
                # Compute avg amount from history
                recent = (Transaction.query
                          .filter_by(account_id=account.id)
                          .order_by(Transaction.timestamp.desc())
                          .limit(50).all())
                avg_amount = (sum(t.amount for t in recent) / len(recent)) if recent else 100.0

                raw_txs = fetch_transactions_for_account(
                    account.id, account.typical_location, avg_amount, count=2
                )

                for tx_data in raw_txs:
                    # Skip duplicates
                    if Transaction.query.filter_by(transaction_id=tx_data["transaction_id"]).first():
                        continue

                    analysis = analyze_transaction(tx_data, account)

                    tx = Transaction(
                        transaction_id=tx_data["transaction_id"],
                        account_id=account.id,
                        merchant_name=tx_data["merchant_name"],
                        amount=tx_data["amount"],
                        location=tx_data["location"],
                        category=tx_data["category"],
                        device_info=tx_data["device_info"],
                        is_fraud=analysis["is_fraud"],
                        fraud_score=analysis["fraud_score"],
                        status="fraud" if analysis["is_fraud"] else "safe",
                    )
                    db.session.add(tx)
                    db.session.flush()

                    if analysis["is_fraud"]:
                        create_fraud_alert(tx, analysis)

                db.session.commit()
            except Exception as e:
                db.session.rollback()
                logger.error(f"Error processing account {account.id}: {e}")

def start_scheduler(app):
    global _scheduler
    _scheduler = BackgroundScheduler()
    _scheduler.add_job(
        func=process_new_transactions,
        args=[app],
        trigger="interval",
        seconds=30,
        id="fetch_transactions",
        replace_existing=True,
    )
    _scheduler.start()
    logger.info("Transaction scheduler started.")
    return _scheduler
