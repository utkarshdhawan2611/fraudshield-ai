"""
NOVELTY 1: Razorpay / PayU Webhook Integration
In production, configure your Razorpay dashboard to POST to:
  https://yourdomain.com/api/webhook/razorpay

This endpoint receives real credit card transactions the moment
they are authorized — before they settle — and runs fraud detection.
"""
import hmac, hashlib, json
from flask import Blueprint, request, jsonify
from models import BankAccount, Transaction, FraudAlert
from extensions import db
from services.fraud_service import analyze_transaction, create_fraud_alert
from datetime import datetime
import os, uuid

webhook_bp = Blueprint("webhook", __name__, url_prefix="/api/webhook")

RAZORPAY_WEBHOOK_SECRET = os.getenv("RAZORPAY_WEBHOOK_SECRET", "test_webhook_secret")

def _verify_razorpay_signature(payload: bytes, signature: str) -> bool:
    expected = hmac.new(
        RAZORPAY_WEBHOOK_SECRET.encode(),
        payload, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)

@webhook_bp.route("/razorpay", methods=["POST"])
def razorpay_webhook():
    """
    Receives real Razorpay payment events.
    Configure in Razorpay Dashboard > Settings > Webhooks
    Events: payment.authorized, payment.captured
    """
    payload = request.get_data()
    signature = request.headers.get("X-Razorpay-Signature", "")

    # Verify signature in production
    # if not _verify_razorpay_signature(payload, signature):
    #     return jsonify({"error": "Invalid signature"}), 400

    data = request.get_json(force=True)
    event = data.get("event", "")

    if event not in ("payment.authorized", "payment.captured"):
        return jsonify({"status": "ignored"}), 200

    payment = data.get("payload", {}).get("payment", {}).get("entity", {})
    return _process_payment(payment)

@webhook_bp.route("/payu", methods=["POST"])
def payu_webhook():
    """Receives PayU payment gateway events."""
    data = request.get_json(force=True) or request.form.to_dict()
    payment = {
        "id": data.get("txnid", str(uuid.uuid4())),
        "amount": int(float(data.get("amount", 0)) * 100),
        "currency": "INR",
        "description": data.get("productinfo", ""),
        "contact": data.get("phone", ""),
        "email": data.get("email", ""),
        "method": "card",
    }
    return _process_payment(payment)

@webhook_bp.route("/simulate", methods=["POST"])
def simulate_webhook():
    """
    Simulate a real payment webhook for demo purposes.
    POST /api/webhook/simulate
    Body: { "account_id": 1, "amount": 5000, "merchant": "Amazon India" }
    """
    data = request.get_json()
    account_id = data.get("account_id")
    account = BankAccount.query.get(account_id)
    if not account:
        return jsonify({"error": "Account not found"}), 404

    tx_data = {
        "transaction_id": str(uuid.uuid4()),
        "account_id": account_id,
        "merchant_name": data.get("merchant", "Unknown Merchant"),
        "amount": float(data.get("amount", 1000)),
        "timestamp": datetime.utcnow().isoformat(),
        "location": data.get("location", account.typical_location),
        "category": data.get("category", "online_shopping"),
        "device_info": data.get("device", "Webhook / API"),
        "is_foreign_location": False,
        "avg_amount": 1500.0,
        "velocity_score": 0.2,
        "is_weekend": 0,
    }

    analysis = analyze_transaction(tx_data, account)
    tx = Transaction(
        transaction_id=tx_data["transaction_id"],
        account_id=account_id,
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

    return jsonify({
        "transaction": tx.to_dict(),
        "fraud_score": float(analysis["fraud_score"]),
        "is_fraud": bool(analysis["is_fraud"]),
        "message": "Transaction processed via webhook"
    }), 200

def _process_payment(payment: dict):
    """Common handler for all payment gateway webhooks."""
    try:
        phone = payment.get("contact", "").replace("+91", "").replace(" ", "")
        from models import User
        user = User.query.filter_by(phone=phone).first()
        if not user:
            return jsonify({"status": "user_not_found"}), 200

        account = BankAccount.query.filter_by(user_id=user.id).first()
        if not account:
            return jsonify({"status": "account_not_found"}), 200

        amount_paise = payment.get("amount", 0)
        amount_inr = amount_paise / 100

        tx_data = {
            "transaction_id": payment.get("id", str(uuid.uuid4())),
            "account_id": account.id,
            "merchant_name": payment.get("description", "Online Payment"),
            "amount": amount_inr,
            "timestamp": datetime.utcnow().isoformat(),
            "location": account.typical_location,
            "category": "online_shopping",
            "device_info": f"Razorpay / {payment.get('method', 'card')}",
            "is_foreign_location": False,
            "avg_amount": 1500.0,
            "velocity_score": 0.2,
            "is_weekend": 0,
        }

        analysis = analyze_transaction(tx_data, account)
        tx = Transaction(
            transaction_id=tx_data["transaction_id"],
            account_id=account.id,
            merchant_name=tx_data["merchant_name"],
            amount=amount_inr,
            location=account.typical_location,
            category="online_shopping",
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

        return jsonify({"status": "processed", "fraud_score": analysis["fraud_score"]}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500
