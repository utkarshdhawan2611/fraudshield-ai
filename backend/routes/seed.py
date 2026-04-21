"""
Demo data seeder — call POST /api/seed-demo to instantly populate
the database with realistic transactions for any logged-in user.
"""
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import BankAccount, Transaction, FraudAlert
from extensions import db
from services.banking_service import generate_transaction
from ml.fraud_model import predict_fraud
from services.fraud_service import analyze_transaction, create_fraud_alert
from datetime import datetime, timedelta
import random

seed_bp = Blueprint("seed", __name__, url_prefix="/api")

@seed_bp.route("/seed-demo", methods=["POST"])
@jwt_required()
def seed_demo():
    user_id = int(get_jwt_identity())
    account = BankAccount.query.filter_by(user_id=user_id).first()
    if not account:
        return jsonify({"error": "No bank account found"}), 404

    # Clear existing transactions for fresh demo
    existing = Transaction.query.filter_by(account_id=account.id).all()
    for t in existing:
        if t.fraud_alert:
            db.session.delete(t.fraud_alert)
        db.session.delete(t)
    db.session.commit()

    created = 0
    fraud_created = 0
    now = datetime.utcnow()

    # Generate 60 transactions spread over last 7 days
    for i in range(60):
        # 12% fraud rate for demo
        is_fraud_scenario = (i % 8 == 0)
        tx_data = generate_transaction(
            account.id,
            account.typical_location,
            avg_amount=500.0,
            is_fraud_scenario=is_fraud_scenario
        )

        # Spread timestamps over last 7 days
        hours_ago = random.randint(0, 168)
        tx_timestamp = now - timedelta(hours=hours_ago)
        tx_data["timestamp"] = tx_timestamp.isoformat()

        # Run ML analysis
        recent_txs = Transaction.query.filter_by(account_id=account.id)\
            .order_by(Transaction.timestamp.desc()).limit(20).all()
        amounts = [t.amount for t in recent_txs] if recent_txs else [tx_data["amount"]]
        avg_amount = sum(amounts) / len(amounts)
        tx_data["avg_amount"] = avg_amount
        tx_data["velocity_score"] = 0.8 if is_fraud_scenario else random.uniform(0, 0.3)
        tx_data["is_foreign_location"] = (
            tx_data.get("location", "") != account.typical_location
        )

        result = predict_fraud(tx_data)
        fraud_score = result["fraud_score"]
        is_fraud = result["is_fraud"]

        alert_type = "unusual_location" if tx_data["is_foreign_location"] else \
                     "high_amount" if tx_data["amount"] > avg_amount * 3 else \
                     "velocity" if is_fraud_scenario else "pattern"
        severity = "critical" if fraud_score >= 85 else \
                   "high" if fraud_score >= 70 else "medium"

        tx = Transaction(
            transaction_id=tx_data["transaction_id"],
            account_id=account.id,
            merchant_name=tx_data["merchant_name"],
            amount=tx_data["amount"],
            timestamp=tx_timestamp,
            location=tx_data["location"],
            category=tx_data["category"],
            device_info=tx_data["device_info"],
            is_fraud=is_fraud,
            fraud_score=fraud_score,
            status="fraud" if is_fraud else "safe",
        )
        db.session.add(tx)
        db.session.flush()

        if is_fraud:
            msg_map = {
                "unusual_location": f"Transaction at {tx.merchant_name} from unusual location '{tx.location}'. Risk: {fraud_score:.0f}%",
                "high_amount": f"High-value transaction of ₹{tx.amount:.2f} at {tx.merchant_name}. Risk: {fraud_score:.0f}%",
                "velocity": f"Rapid transactions detected. Possible card skimming. Risk: {fraud_score:.0f}%",
                "pattern": f"Suspicious pattern at {tx.merchant_name}. Risk: {fraud_score:.0f}%",
            }
            alert = FraudAlert(
                transaction_id=tx.id,
                alert_type=alert_type,
                severity=severity,
                message=msg_map.get(alert_type, f"Suspicious transaction. Risk: {fraud_score:.0f}%"),
                is_read=random.random() > 0.5,
            )
            db.session.add(alert)
            fraud_created += 1

        created += 1

    db.session.commit()

    return jsonify({
        "message": f"Demo data seeded successfully",
        "transactions_created": created,
        "fraud_detected": fraud_created,
    }), 200
