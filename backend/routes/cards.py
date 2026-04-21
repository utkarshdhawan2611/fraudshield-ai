from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import BankAccount
from extensions import db
import re, random, string

cards_bp = Blueprint("cards", __name__, url_prefix="/api/cards")

INDIAN_BANKS = [
    "State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank",
    "Kotak Mahindra Bank", "Punjab National Bank", "Bank of Baroda",
    "Canara Bank", "IndusInd Bank", "Yes Bank", "IDFC First Bank",
    "Federal Bank", "South Indian Bank", "Union Bank of India",
]

def _detect_network(n):
    if n.startswith("4"): return "Visa"
    if n.startswith(("51","52","53","54","55")): return "Mastercard"
    if n.startswith(("6069","6070","6521","6522","508","353","356")): return "RuPay"
    if n.startswith(("34","37")): return "Amex"
    return "Unknown"

def _luhn_check(n):
    n = n.replace(" ", "")
    if not n.isdigit() or len(n) < 13:
        return False
    total = 0
    for i, d in enumerate(n[::-1]):
        x = int(d)
        if i % 2 == 1:
            x *= 2
            if x > 9: x -= 9
        total += x
    return total % 10 == 0

@cards_bp.route("/banks", methods=["GET"])
def get_banks():
    return jsonify(INDIAN_BANKS), 200

@cards_bp.route("/my-card", methods=["GET"])
@jwt_required()
def get_my_card():
    user_id = int(get_jwt_identity())
    account = BankAccount.query.filter_by(user_id=user_id).first()
    if not account or not account.card_last4:
        return jsonify({"linked": False}), 200
    return jsonify({
        "linked": True,
        "card_last4": account.card_last4,
        "card_network": account.card_network,
        "card_expiry": account.card_expiry,
        "card_holder_name": account.card_holder_name,
        "bank_name": account.bank_name,
        "currency": account.currency,
    }), 200

@cards_bp.route("/link", methods=["POST"])
@jwt_required()
def link_card():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    card_number = data.get("card_number", "").replace(" ", "").replace("-", "")
    cvv = data.get("cvv", "")
    expiry = data.get("expiry", "")
    card_holder = data.get("card_holder_name", "").strip()
    bank_name = data.get("bank_name", "")
    if not _luhn_check(card_number):
        return jsonify({"error": "Invalid card number"}), 400
    if not re.match(r"^\d{3,4}$", cvv):
        return jsonify({"error": "Invalid CVV"}), 400
    if not re.match(r"^(0[1-9]|1[0-2])\/20\d{2}$", expiry):
        return jsonify({"error": "Invalid expiry. Use MM/YYYY"}), 400
    if not card_holder:
        return jsonify({"error": "Card holder name required"}), 400
    if bank_name not in INDIAN_BANKS:
        return jsonify({"error": "Select a valid Indian bank"}), 400
    network = _detect_network(card_number)
    last4 = card_number[-4:]
    account = BankAccount.query.filter_by(user_id=user_id).first()
    if account:
        account.card_last4 = last4
        account.card_network = network
        account.card_expiry = expiry
        account.card_holder_name = card_holder
        account.bank_name = bank_name
        account.currency = "INR"
        account.typical_location = "Mumbai, IN"
    else:
        acc_num = "4" + "".join(random.choices(string.digits, k=15))
        account = BankAccount(
            user_id=user_id, account_number=acc_num,
            bank_name=bank_name, account_type="credit",
            balance=round(random.uniform(10000, 200000), 2),
            currency="INR", typical_location="Mumbai, IN",
            card_last4=last4, card_network=network,
            card_expiry=expiry, card_holder_name=card_holder,
        )
        db.session.add(account)
    db.session.commit()
    return jsonify({
        "message": f"{network} card ending in {last4} linked to {bank_name}",
        "card_last4": last4, "card_network": network,
        "bank_name": bank_name, "account": account.to_dict(),
    }), 200
