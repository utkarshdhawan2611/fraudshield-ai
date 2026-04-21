"""
Fraud detection service — orchestrates ML prediction + behavioral analysis.
"""
from ml.fraud_model import predict_fraud
from models import Transaction, FraudAlert, BankAccount
from extensions import db, socketio
from datetime import datetime, timedelta

def analyze_transaction(tx_data: dict, account: BankAccount) -> dict:
    """Run full fraud analysis on a transaction and persist alert if needed."""
    # Enrich with behavioral context
    recent = (Transaction.query
              .filter_by(account_id=account.id)
              .order_by(Transaction.timestamp.desc())
              .limit(20).all())

    amounts = [t.amount for t in recent] if recent else [tx_data["amount"]]
    avg_amount = sum(amounts) / len(amounts)
    tx_data["avg_amount"] = avg_amount

    # Velocity: how many transactions in last hour
    one_hour_ago = datetime.utcnow() - timedelta(hours=1)
    recent_count = sum(1 for t in recent if t.timestamp and t.timestamp > one_hour_ago)
    tx_data["velocity_score"] = min(recent_count / 10.0, 1.0)

    # Location anomaly — different city from user's typical location
    tx_data["is_foreign_location"] = (
        tx_data.get("location", "").split(",")[1].strip() if "," in tx_data.get("location","") else ""
    ) != (
        account.typical_location.split(",")[1].strip() if "," in account.typical_location else ""
    )

    result = predict_fraud(tx_data)
    fraud_score = result["fraud_score"]
    is_fraud = result["is_fraud"]

    # Determine alert type and severity
    alert_type = _determine_alert_type(tx_data, avg_amount, recent_count)
    severity = "critical" if fraud_score >= 85 else "high" if fraud_score >= 70 else "medium"

    return {
        "fraud_score": fraud_score,
        "is_fraud": is_fraud,
        "alert_type": alert_type,
        "severity": severity,
        "avg_amount": avg_amount,
        "velocity": recent_count,
    }

def _determine_alert_type(tx_data, avg_amount, velocity):
    amount = tx_data.get("amount", 0)
    if tx_data.get("is_foreign_location"):
        return "unusual_location"
    if amount > avg_amount * 3:
        return "high_amount"
    if velocity > 5:
        return "velocity"
    return "pattern"

def create_fraud_alert(transaction: Transaction, analysis: dict):
    """Persist a FraudAlert and emit real-time socket event."""
    alert = FraudAlert(
        transaction_id=transaction.id,
        alert_type=analysis["alert_type"],
        severity=analysis["severity"],
        message=_build_alert_message(transaction, analysis),
    )
    db.session.add(alert)
    db.session.commit()

    # Emit real-time alert via WebSocket
    socketio.emit("fraud_alert", {
        "transaction": transaction.to_dict(),
        "alert": alert.to_dict(),
        "fraud_score": analysis["fraud_score"],
    }, room=f"user_{transaction.account.user_id}")

    return alert

def _build_alert_message(transaction: Transaction, analysis: dict) -> str:
    score = analysis["fraud_score"]
    atype = analysis["alert_type"]
    messages = {
        "unusual_location": f"Transaction at {transaction.merchant_name} detected from a different city '{transaction.location}' than your registered location. Risk score: {score}.",
        "high_amount": f"Unusually high transaction of ₹{transaction.amount:.2f} at {transaction.merchant_name}. Risk score: {score}.",
        "velocity": f"Multiple rapid transactions detected. Possible card skimming. Risk score: {score}.",
        "pattern": f"Suspicious spending pattern detected at {transaction.merchant_name}. Risk score: {score}.",
    }
    return messages.get(atype, f"Suspicious transaction detected. Risk score: {score}.")
