from extensions import db
from datetime import datetime

class Transaction(db.Model):
    __tablename__ = "transactions"

    id = db.Column(db.Integer, primary_key=True)
    transaction_id = db.Column(db.String(50), unique=True, nullable=False)
    account_id = db.Column(db.Integer, db.ForeignKey("bank_accounts.id"), nullable=False)
    merchant_name = db.Column(db.String(100), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    location = db.Column(db.String(100))
    category = db.Column(db.String(50))
    device_info = db.Column(db.String(200))
    is_fraud = db.Column(db.Boolean, default=False)
    fraud_score = db.Column(db.Float, default=0.0)
    is_confirmed_safe = db.Column(db.Boolean, default=False)
    is_reported = db.Column(db.Boolean, default=False)
    status = db.Column(db.String(20), default="pending")  # pending | safe | fraud

    fraud_alert = db.relationship("FraudAlert", backref="transaction", uselist=False, lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "transaction_id": self.transaction_id,
            "account_id": self.account_id,
            "merchant_name": self.merchant_name,
            "amount": self.amount,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "location": self.location,
            "category": self.category,
            "device_info": self.device_info,
            "is_fraud": self.is_fraud,
            "fraud_score": self.fraud_score,
            "is_confirmed_safe": self.is_confirmed_safe,
            "is_reported": self.is_reported,
            "status": self.status,
        }
