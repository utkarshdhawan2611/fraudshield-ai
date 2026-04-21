from extensions import db
from datetime import datetime

class BankAccount(db.Model):
    __tablename__ = "bank_accounts"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    account_number = db.Column(db.String(20), unique=True, nullable=False)
    bank_name = db.Column(db.String(100), nullable=False)
    account_type = db.Column(db.String(30), default="credit")
    balance = db.Column(db.Float, default=0.0)
    currency = db.Column(db.String(10), default="USD")
    is_connected = db.Column(db.Boolean, default=True)
    typical_location = db.Column(db.String(100), default="New York, US")
    card_last4 = db.Column(db.String(4), nullable=True)
    card_network = db.Column(db.String(20), nullable=True)
    card_expiry = db.Column(db.String(7), nullable=True)
    card_holder_name = db.Column(db.String(120), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    transactions = db.relationship("Transaction", backref="account", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "account_number": self.account_number[-4:].rjust(16, "*"),
            "bank_name": self.bank_name,
            "account_type": self.account_type,
            "balance": self.balance,
            "currency": self.currency,
            "is_connected": self.is_connected,
            "typical_location": self.typical_location,
            "card_last4": self.card_last4,
            "card_network": self.card_network,
            "card_expiry": self.card_expiry,
            "card_holder_name": self.card_holder_name,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
