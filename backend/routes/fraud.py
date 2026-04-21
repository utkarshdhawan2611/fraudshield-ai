from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import FraudAlert, Transaction, BankAccount
from extensions import db

fraud_bp = Blueprint("fraud", __name__, url_prefix="/api/fraud")

@fraud_bp.route("/alerts", methods=["GET"])
@jwt_required()
def get_alerts():
    user_id = int(get_jwt_identity())
    account = BankAccount.query.filter_by(user_id=user_id).first()
    if not account:
        return jsonify([]), 200

    tx_ids = [t.id for t in Transaction.query.filter_by(account_id=account.id).all()]
    alerts = (FraudAlert.query
              .filter(FraudAlert.transaction_id.in_(tx_ids))
              .order_by(FraudAlert.created_at.desc())
              .limit(50).all())

    result = []
    for alert in alerts:
        d = alert.to_dict()
        tx = Transaction.query.get(alert.transaction_id)
        if tx:
            d["transaction"] = tx.to_dict()
        result.append(d)

    return jsonify(result), 200

@fraud_bp.route("/alerts/<int:alert_id>/read", methods=["PUT"])
@jwt_required()
def mark_read(alert_id):
    alert = FraudAlert.query.get_or_404(alert_id)
    alert.is_read = True
    db.session.commit()
    return jsonify({"message": "Alert marked as read"}), 200

@fraud_bp.route("/alerts/unread-count", methods=["GET"])
@jwt_required()
def unread_count():
    user_id = int(get_jwt_identity())
    account = BankAccount.query.filter_by(user_id=user_id).first()
    if not account:
        return jsonify({"count": 0}), 200

    tx_ids = [t.id for t in Transaction.query.filter_by(account_id=account.id).all()]
    count = FraudAlert.query.filter(
        FraudAlert.transaction_id.in_(tx_ids),
        FraudAlert.is_read == False
    ).count()
    return jsonify({"count": count}), 200

@fraud_bp.route("/score/<string:tx_id>", methods=["GET"])
@jwt_required()
def get_fraud_score(tx_id):
    tx = Transaction.query.filter_by(transaction_id=tx_id).first_or_404()
    return jsonify({
        "transaction_id": tx_id,
        "fraud_score": tx.fraud_score,
        "is_fraud": tx.is_fraud,
        "status": tx.status,
    }), 200

@fraud_bp.route("/heatmap", methods=["GET"])
@jwt_required()
def get_heatmap():
    """Return fraud counts grouped by location for heatmap."""
    user_id = int(get_jwt_identity())
    account = BankAccount.query.filter_by(user_id=user_id).first()
    if not account:
        return jsonify([]), 200

    txs = Transaction.query.filter_by(account_id=account.id, is_fraud=True).all()
    location_counts = {}
    for tx in txs:
        loc = tx.location or "Unknown"
        location_counts[loc] = location_counts.get(loc, 0) + 1

    return jsonify([{"location": k, "count": v} for k, v in location_counts.items()]), 200
