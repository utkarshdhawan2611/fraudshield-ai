from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import Complaint, User
from extensions import db

complaints_bp = Blueprint("complaints", __name__, url_prefix="/api/complaints")

@complaints_bp.route("/", methods=["POST"])
@jwt_required()
def submit_complaint():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    if not data.get("subject") or not data.get("description"):
        return jsonify({"error": "Subject and description are required"}), 400

    complaint = Complaint(
        user_id=user_id,
        transaction_id=data.get("transaction_id"),
        subject=data["subject"],
        description=data["description"],
        evidence_url=data.get("evidence_url"),
    )
    db.session.add(complaint)
    db.session.commit()
    return jsonify(complaint.to_dict()), 201

@complaints_bp.route("/", methods=["GET"])
@jwt_required()
def get_my_complaints():
    user_id = int(get_jwt_identity())
    complaints = (Complaint.query.filter_by(user_id=user_id)
                  .order_by(Complaint.created_at.desc()).all())
    return jsonify([c.to_dict() for c in complaints]), 200

@complaints_bp.route("/<int:complaint_id>", methods=["GET"])
@jwt_required()
def get_complaint(complaint_id):
    user_id = int(get_jwt_identity())
    complaint = Complaint.query.filter_by(id=complaint_id, user_id=user_id).first_or_404()
    return jsonify(complaint.to_dict()), 200
