from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, Transaction, FraudAlert, Complaint, AdminLog, BankAccount
from extensions import db
from functools import wraps

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")

def admin_required(fn):
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        if not user or user.role != "admin":
            return jsonify({"error": "Admin access required"}), 403
        return fn(*args, **kwargs)
    return wrapper

@admin_bp.route("/stats", methods=["GET"])
@admin_required
def get_stats():
    total_users = User.query.filter_by(role="user").count()
    total_transactions = Transaction.query.count()
    fraud_count = Transaction.query.filter_by(is_fraud=True).count()
    open_complaints = Complaint.query.filter_by(status="open").count()
    total_complaints = Complaint.query.count()

    # Fraud by day (last 7 days)
    from datetime import datetime, timedelta
    from sqlalchemy import func
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    daily_fraud = (db.session.query(
        func.date(Transaction.timestamp).label("date"),
        func.count(Transaction.id).label("count")
    ).filter(Transaction.is_fraud == True, Transaction.timestamp >= seven_days_ago)
     .group_by(func.date(Transaction.timestamp)).all())

    return jsonify({
        "total_users": total_users,
        "total_transactions": total_transactions,
        "fraud_count": fraud_count,
        "fraud_rate": round(fraud_count / total_transactions * 100, 2) if total_transactions else 0,
        "open_complaints": open_complaints,
        "total_complaints": total_complaints,
        "daily_fraud": [{"date": str(r.date), "count": r.count} for r in daily_fraud],
    }), 200

@admin_bp.route("/users", methods=["GET"])
@admin_required
def get_users():
    users = User.query.filter_by(role="user").all()
    result = []
    for u in users:
        d = u.to_dict()
        acc = BankAccount.query.filter_by(user_id=u.id).first()
        d["account"] = acc.to_dict() if acc else None
        result.append(d)
    return jsonify(result), 200

@admin_bp.route("/transactions", methods=["GET"])
@admin_required
def get_all_transactions():
    page = request.args.get("page", 1, type=int)
    fraud_only = request.args.get("fraud_only", "false").lower() == "true"
    query = Transaction.query
    if fraud_only:
        query = query.filter_by(is_fraud=True)
    paginated = query.order_by(Transaction.timestamp.desc()).paginate(page=page, per_page=30)
    return jsonify({
        "transactions": [t.to_dict() for t in paginated.items],
        "total": paginated.total,
        "pages": paginated.pages,
    }), 200

@admin_bp.route("/complaints", methods=["GET"])
@admin_required
def get_complaints():
    complaints = Complaint.query.order_by(Complaint.created_at.desc()).all()
    result = []
    for c in complaints:
        d = c.to_dict()
        user = User.query.get(c.user_id)
        d["user"] = user.to_dict() if user else None
        result.append(d)
    return jsonify(result), 200

@admin_bp.route("/complaints/<int:complaint_id>", methods=["PUT"])
@admin_required
def update_complaint(complaint_id):
    admin_id = int(get_jwt_identity())
    complaint = Complaint.query.get_or_404(complaint_id)
    data = request.get_json()
    complaint.status = data.get("status", complaint.status)
    complaint.admin_notes = data.get("admin_notes", complaint.admin_notes)
    db.session.add(AdminLog(
        admin_id=admin_id,
        action=f"Updated complaint #{complaint_id} to status: {complaint.status}",
        target_type="complaint",
        target_id=complaint_id,
    ))
    db.session.commit()
    return jsonify(complaint.to_dict()), 200

@admin_bp.route("/merchants/suspicious", methods=["GET"])
@admin_required
def suspicious_merchants():
    from sqlalchemy import func
    results = (db.session.query(
        Transaction.merchant_name,
        func.count(Transaction.id).label("fraud_count"),
        func.avg(Transaction.fraud_score).label("avg_score")
    ).filter(Transaction.is_fraud == True)
     .group_by(Transaction.merchant_name)
     .order_by(func.count(Transaction.id).desc())
     .limit(10).all())

    return jsonify([{
        "merchant": r.merchant_name,
        "fraud_count": r.fraud_count,
        "avg_score": round(r.avg_score, 2)
    } for r in results]), 200

@admin_bp.route("/make-admin/<int:user_id>", methods=["PUT"])
@admin_required
def make_admin(user_id):
    admin_id = int(get_jwt_identity())
    user = User.query.get_or_404(user_id)
    user.role = "admin"
    db.session.add(AdminLog(admin_id=admin_id, action=f"Promoted user {user_id} to admin",
                            target_type="user", target_id=user_id))
    db.session.commit()
    return jsonify({"message": f"{user.username} is now an admin"}), 200
