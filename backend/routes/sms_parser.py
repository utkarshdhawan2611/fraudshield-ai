import re
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import BankAccount, Transaction
from extensions import db
from services.fraud_service import analyze_transaction, create_fraud_alert
from datetime import datetime
import uuid

sms_bp = Blueprint("sms", __name__, url_prefix="/api/sms")

def parse_sms(text):
    text = text.strip()
    amount = None
    merchant = None
    card_last4 = None
    bank = "Unknown Bank"

    # Extract amount - simple patterns only
    for pat in [r"Rs\.?\s*([\d,]+\.?\d*)", r"INR\s*([\d,]+\.?\d*)"]:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            amount = float(m.group(1).replace(",", ""))
            break

    if amount is None:
        return None

    # Extract card last 4
    for pat in [r"XX(\d{4})", r"\*+(\d{4})", r"ending\s+(\d{4})", r"a/c\s+\S*?(\d{4})"]:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            card_last4 = m.group(1)
            break

    # Extract merchant - look for known Indian brands first
    brands = [
        "Amazon India", "Amazon", "Flipkart", "Swiggy", "Zomato", "BigBasket",
        "DMart", "Myntra", "Ola", "Uber", "IRCTC", "IndiGo", "MakeMyTrip",
        "Croma", "Reliance", "Apollo Pharmacy", "Medplus", "BookMyShow",
        "Jio", "Airtel", "BPCL", "HPCL", "Rapido", "Meesho", "Nykaa",
        "PhonePe", "Paytm", "Unknown Merchant"
    ]
    for brand in brands:
        if brand.lower() in text.lower():
            merchant = brand
            break

    # Fallback: extract word after "at " or "to "
    if not merchant:
        m = re.search(r"\bat\s+([A-Za-z][A-Za-z0-9 ]{2,25})", text)
        if m:
            merchant = m.group(1).strip()
    if not merchant:
        m = re.search(r"\bto\s+([A-Za-z][A-Za-z0-9 ]{2,25})", text)
        if m:
            merchant = m.group(1).strip()

    # Detect bank
    bank_map = {
        "hdfc": "HDFC Bank", "icici": "ICICI Bank", "sbi": "State Bank of India",
        "axis": "Axis Bank", "kotak": "Kotak Mahindra Bank", "pnb": "Punjab National Bank",
        "canara": "Canara Bank", "indusind": "IndusInd Bank", "yes bank": "Yes Bank",
        "upi": "UPI Payment",
    }
    tl = text.lower()
    for key, name in bank_map.items():
        if key in tl:
            bank = name
            break

    return {
        "amount": amount,
        "merchant_name": merchant or "Unknown Merchant",
        "card_last4": card_last4,
        "bank": bank,
        "parsed": True,
    }


@sms_bp.route("/parse", methods=["POST"])
@jwt_required()
def parse_transaction_sms():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    sms_text = data.get("sms_text", "")
    if not sms_text:
        return jsonify({"error": "SMS text required"}), 400

    parsed = parse_sms(sms_text)
    if not parsed:
        return jsonify({"error": "Could not find amount in SMS. Ensure it contains Rs. or INR.", "parsed": False}), 400

    account = BankAccount.query.filter_by(user_id=user_id).first()
    if not account:
        return jsonify({"error": "No bank account linked"}), 404

    tx_data = {
        "transaction_id": str(uuid.uuid4()),
        "account_id": account.id,
        "merchant_name": parsed["merchant_name"],
        "amount": parsed["amount"],
        "timestamp": datetime.utcnow().isoformat(),
        "location": account.typical_location,
        "category": _guess_category(parsed["merchant_name"]),
        "device_info": "SMS Parser / " + parsed["bank"],
        "is_foreign_location": False,
        "avg_amount": 1500.0,
        "velocity_score": 0.2,
        "is_weekend": 0,
    }

    analysis = analyze_transaction(tx_data, account)
    tx = Transaction(
        transaction_id=tx_data["transaction_id"],
        account_id=account.id,
        merchant_name=parsed["merchant_name"],
        amount=parsed["amount"],
        location=account.typical_location,
        category=tx_data["category"],
        device_info=tx_data["device_info"],
        is_fraud=analysis["is_fraud"],
        fraud_score=analysis["fraud_score"],
        status="fraud" if analysis["is_fraud"] else "safe",
    )
    db.session.add(tx)
    db.session.flush()
    if analysis["is_fraud"]:
        create_fraud_alert(tx, analysis)
    db.session.commit()

    return jsonify({
        "parsed": parsed,
        "transaction": tx.to_dict(),
        "fraud_score": float(analysis["fraud_score"]),
        "is_fraud": bool(analysis["is_fraud"]),
    }), 200


@sms_bp.route("/test-parse", methods=["POST"])
def test_parse():
    data = request.get_json()
    result = parse_sms(data.get("sms_text", ""))
    return jsonify(result if result else {"parsed": False}), 200


def _guess_category(merchant):
    m = merchant.lower()
    if any(x in m for x in ["swiggy","zomato","dominos","kfc","restaurant"]):
        return "dining"
    if any(x in m for x in ["amazon","flipkart","myntra","meesho","nykaa"]):
        return "online_shopping"
    if any(x in m for x in ["irctc","indigo","makemytrip","ola","uber","rapido"]):
        return "travel"
    if any(x in m for x in ["bigbasket","dmart","reliance","blinkit","zepto"]):
        return "groceries"
    if any(x in m for x in ["apollo","medplus","1mg","pharmeasy"]):
        return "healthcare"
    if any(x in m for x in ["bpcl","hpcl","petrol","fuel"]):
        return "fuel"
    if any(x in m for x in ["atm","cash"]):
        return "atm"
    return "online_shopping"
