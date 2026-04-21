from extensions import db
from datetime import datetime

class MerchantReport(db.Model):
    __tablename__ = "merchant_reports"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    transaction_id = db.Column(db.Integer, db.ForeignKey("transactions.id"), nullable=True)
    merchant_name = db.Column(db.String(100), nullable=False)
    reason = db.Column(db.String(50), nullable=False)
    # unauthorized | overcharged | fake_merchant | phishing | duplicate_charge | other
    description = db.Column(db.Text)
    status = db.Column(db.String(20), default="pending")  # pending | reviewed | escalated | resolved
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "transaction_id": self.transaction_id,
            "merchant_name": self.merchant_name,
            "reason": self.reason,
            "description": self.description,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
