from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models import User, BankAccount, Transaction, FraudAlert
from extensions import db
from datetime import datetime, timedelta
import random, string

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

def _seed_initial_transactions(account):
    """Seed 50 realistic transactions on new account so dashboard is populated immediately."""
    try:
        from services.banking_service import generate_transaction
        from ml.fraud_model import predict_fraud
        now = datetime.utcnow()
        for i in range(50):
            is_fraud_scenario = (i % 8 == 0)
            tx_data = generate_transaction(
                account.id, account.typical_location,
                avg_amount=500.0, is_fraud_scenario=is_fraud_scenario
            )
            hours_ago = random.randint(0, 168)
            tx_timestamp = now - timedelta(hours=hours_ago)
            tx_data["timestamp"] = tx_timestamp.isoformat()
            tx_data["avg_amount"] = 500.0
            tx_data["velocity_score"] = 0.8 if is_fraud_scenario else random.uniform(0, 0.3)
            tx_data["is_foreign_location"] = tx_data.get("location", "") != account.typical_location

            result = predict_fraud(tx_data)
            fraud_score = result["fraud_score"]
            is_fraud = result["is_fraud"]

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
                alert_type = "unusual_location" if tx_data["is_foreign_location"] else \
                             "high_amount" if tx_data["amount"] > 360 else "pattern"
                severity = "critical" if fraud_score >= 85 else "high" if fraud_score >= 70 else "medium"
                alert = FraudAlert(
                    transaction_id=tx.id,
                    alert_type=alert_type,
                    severity=severity,
                    message=f"Suspicious transaction at {tx.merchant_name} — Risk score: {fraud_score:.0f}%",
                    is_read=False,
                )
                db.session.add(alert)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Seed error: {e}")

@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json()
    required = ["username", "email", "password", "full_name"]
    if not all(k in data for k in required):
        return jsonify({"error": "Missing required fields"}), 400

    if User.query.filter_by(email=data["email"]).first():
        return jsonify({"error": "Email already registered"}), 409
    if User.query.filter_by(username=data["username"]).first():
        return jsonify({"error": "Username already taken"}), 409

    user = User(
        username=data["username"],
        email=data["email"],
        full_name=data["full_name"],
        phone=data.get("phone", ""),
        role="user",
    )
    user.set_password(data["password"])
    db.session.add(user)
    db.session.flush()

    # Auto-create a simulated bank account
    acc_num = "4" + "".join(random.choices(string.digits, k=15))
    account = BankAccount(
        user_id=user.id,
        account_number=acc_num,
        bank_name=random.choice(["HDFC Bank", "ICICI Bank", "SBI", "Axis Bank", "Kotak Mahindra Bank"]),
        account_type="credit",
        balance=round(random.uniform(50000, 500000), 2),
        currency="INR",
        typical_location=random.choice(["Mumbai, MH", "Delhi, DL", "Bengaluru, KA", "Hyderabad, TS", "Chennai, TN"]),
    )
    db.session.add(account)
    db.session.commit()

    # Auto-seed realistic transaction history so dashboard is populated immediately
    _seed_initial_transactions(account)

    token = create_access_token(identity=str(user.id))
    return jsonify({"token": token, "user": user.to_dict()}), 201
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data.get("email", "")).first()
    if not user or not user.check_password(data.get("password", "")):
        return jsonify({"error": "Invalid credentials"}), 401

    user.last_login = datetime.utcnow()
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    return jsonify({"token": token, "user": user.to_dict()}), 200

@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    return jsonify(user.to_dict()), 200

@auth_bp.route("/change-password", methods=["PUT"])
@jwt_required()
def change_password():
    user_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    data = request.get_json()
    if not user.check_password(data.get("old_password", "")):
        return jsonify({"error": "Current password is incorrect"}), 400
    user.set_password(data["new_password"])
    db.session.commit()
    return jsonify({"message": "Password updated"}), 200
