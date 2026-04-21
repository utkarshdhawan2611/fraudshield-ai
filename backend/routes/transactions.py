from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import Transaction, BankAccount, User
from extensions import db

tx_bp = Blueprint("transactions", __name__, url_prefix="/api/transactions")

def _get_user_account(user_id):
    return BankAccount.query.filter_by(user_id=user_id).first()

@tx_bp.route("/", methods=["GET"])
@jwt_required()
def get_transactions():
    user_id = int(get_jwt_identity())
    account = _get_user_account(user_id)
    if not account:
        return jsonify([]), 200

    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    fraud_only = request.args.get("fraud_only", "false").lower() == "true"

    query = Transaction.query.filter_by(account_id=account.id)
    if fraud_only:
        query = query.filter_by(is_fraud=True)

    paginated = query.order_by(Transaction.timestamp.desc()).paginate(page=page, per_page=per_page)
    return jsonify({
        "transactions": [t.to_dict() for t in paginated.items],
        "total": paginated.total,
        "pages": paginated.pages,
        "current_page": page,
    }), 200

@tx_bp.route("/<int:tx_id>/confirm-safe", methods=["PUT"])
@jwt_required()
def confirm_safe(tx_id):
    user_id = int(get_jwt_identity())
    account = _get_user_account(user_id)
    tx = Transaction.query.filter_by(id=tx_id, account_id=account.id).first_or_404()
    tx.is_confirmed_safe = True
    tx.status = "safe"
    db.session.commit()
    return jsonify({"message": "Transaction confirmed as safe", "transaction": tx.to_dict()}), 200

@tx_bp.route("/<int:tx_id>/report-fraud", methods=["PUT"])
@jwt_required()
def report_fraud(tx_id):
    user_id = int(get_jwt_identity())
    account = _get_user_account(user_id)
    tx = Transaction.query.filter_by(id=tx_id, account_id=account.id).first_or_404()
    tx.is_reported = True
    tx.status = "fraud"
    db.session.commit()
    return jsonify({"message": "Transaction reported as fraud", "transaction": tx.to_dict()}), 200

@tx_bp.route("/stats", methods=["GET"])
@jwt_required()
def get_stats():
    user_id = int(get_jwt_identity())
    account = _get_user_account(user_id)
    if not account:
        return jsonify({}), 200

    total = Transaction.query.filter_by(account_id=account.id).count()
    fraud_count = Transaction.query.filter_by(account_id=account.id, is_fraud=True).count()
    safe_count = total - fraud_count

    recent = (Transaction.query.filter_by(account_id=account.id)
              .order_by(Transaction.timestamp.desc()).limit(10).all())
    avg_score = 0
    if recent:
        avg_score = sum(t.fraud_score for t in recent) / len(recent)

    return jsonify({
        "total_transactions": total,
        "fraud_count": fraud_count,
        "safe_count": safe_count,
        "avg_fraud_score": round(avg_score, 2),
        "account": account.to_dict(),
    }), 200

@tx_bp.route("/timeline", methods=["GET"])
@jwt_required()
def get_timeline():
    user_id = int(get_jwt_identity())
    account = _get_user_account(user_id)
    if not account:
        return jsonify([]), 200

    txs = (Transaction.query.filter_by(account_id=account.id)
           .order_by(Transaction.timestamp.desc()).limit(50).all())
    return jsonify([t.to_dict() for t in txs]), 200
