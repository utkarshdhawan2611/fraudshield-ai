from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import MerchantReport, Transaction, BankAccount, User
from extensions import db
from sqlalchemy import func
from functools import wraps

merchant_bp = Blueprint("merchants", __name__, url_prefix="/api/merchants")

REPORT_REASONS = [
    "unauthorized",
    "overcharged",
    "fake_merchant",
    "phishing",
    "duplicate_charge",
    "other",
]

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

@merchant_bp.route("/report", methods=["POST"])
@jwt_required()
def report_merchant():
    user_id = int(get_jwt_identity())
    data = request.get_json()

    merchant_name = data.get("merchant_name", "").strip()
    reason = data.get("reason", "")
    description = data.get("description", "").strip()
    transaction_id = data.get("transaction_id")

    if not merchant_name:
        return jsonify({"error": "Merchant name is required"}), 400
    if reason not in REPORT_REASONS:
        return jsonify({"error": f"Invalid reason. Choose from: {', '.join(REPORT_REASONS)}"}), 400

    report = MerchantReport(
        user_id=user_id,
        transaction_id=transaction_id,
        merchant_name=merchant_name,
        reason=reason,
        description=description,
    )
    db.session.add(report)
    db.session.commit()

    return jsonify({
        "message": f"Merchant '{merchant_name}' reported successfully. Our team will review it.",
        "report": report.to_dict(),
    }), 201

@merchant_bp.route("/my-reports", methods=["GET"])
@jwt_required()
def my_reports():
    user_id = int(get_jwt_identity())
    reports = MerchantReport.query.filter_by(user_id=user_id)\
        .order_by(MerchantReport.created_at.desc()).all()
    return jsonify([r.to_dict() for r in reports]), 200

@merchant_bp.route("/reasons", methods=["GET"])
def get_reasons():
    return jsonify(REPORT_REASONS), 200

# Admin endpoints
@merchant_bp.route("/admin/reports", methods=["GET"])
@admin_required
def admin_get_reports():
    reports = MerchantReport.query.order_by(MerchantReport.created_at.desc()).all()
    result = []
    for r in reports:
        d = r.to_dict()
        user = User.query.get(r.user_id)
        d["user"] = {"name": user.full_name, "email": user.email} if user else None
        result.append(d)
    return jsonify(result), 200

@merchant_bp.route("/admin/reports/<int:report_id>", methods=["PUT"])
@admin_required
def admin_update_report(report_id):
    report = MerchantReport.query.get_or_404(report_id)
    data = request.get_json()
    report.status = data.get("status", report.status)
    db.session.commit()
    return jsonify(report.to_dict()), 200

@merchant_bp.route("/admin/blacklist", methods=["GET"])
@admin_required
def get_blacklisted_merchants():
    """Merchants reported 3+ times are auto-flagged."""
    results = db.session.query(
        MerchantReport.merchant_name,
        func.count(MerchantReport.id).label("report_count"),
        func.group_concat(MerchantReport.reason).label("reasons"),
    ).group_by(MerchantReport.merchant_name)\
     .having(func.count(MerchantReport.id) >= 1)\
     .order_by(func.count(MerchantReport.id).desc()).all()

    return jsonify([{
        "merchant": r.merchant_name,
        "report_count": r.report_count,
        "reasons": list(set(r.reasons.split(","))),
        "blacklisted": r.report_count >= 3,
    } for r in results]), 200
