"""
Simulated Open Banking API — Indian credit card transactions.
"""
import uuid
import random
from datetime import datetime, timedelta

MERCHANTS = [
    ("Amazon India", "online_shopping"),
    ("Flipkart", "online_shopping"),
    ("Swiggy", "dining"),
    ("Zomato", "dining"),
    ("BigBasket", "groceries"),
    ("DMart", "groceries"),
    ("Reliance Fresh", "groceries"),
    ("BPCL Petrol Pump", "fuel"),
    ("Indian Oil", "fuel"),
    ("MakeMyTrip", "travel"),
    ("IndiGo Airlines", "travel"),
    ("IRCTC", "travel"),
    ("Ola Cabs", "travel"),
    ("Rapido", "travel"),
    ("Croma Electronics", "electronics"),
    ("Vijay Sales", "electronics"),
    ("Apollo Pharmacy", "healthcare"),
    ("Medplus", "healthcare"),
    ("BookMyShow", "entertainment"),
    ("Hotstar Subscription", "entertainment"),
    ("Jio Recharge", "entertainment"),
    ("ATM Withdrawal SBI", "atm"),
    ("ATM Withdrawal HDFC", "atm"),
    ("NEFT Transfer", "transfer"),
    ("UPI Transfer", "transfer"),
    ("Foreign Merchant", "online_shopping"),
    ("Crypto Exchange India", "transfer"),
    ("Unknown Merchant", "online_shopping"),
    ("Tanishq Jewellery", "electronics"),
    ("Myntra", "online_shopping"),
]

INDIAN_LOCATIONS = [
    "Mumbai, MH", "Delhi, DL", "Bengaluru, KA", "Hyderabad, TS",
    "Chennai, TN", "Kolkata, WB", "Pune, MH", "Ahmedabad, GJ",
    "Jaipur, RJ", "Lucknow, UP", "Surat, GJ", "Kochi, KL",
    "Nagpur, MH", "Indore, MP", "Bhopal, MP", "Patna, BR",
    "Vadodara, GJ", "Coimbatore, TN", "Visakhapatnam, AP", "Noida, UP",
    "Gurgaon, HR", "Chandigarh, PB", "Bhubaneswar, OD", "Thiruvananthapuram, KL",
]

# Only Indian locations used throughout
FOREIGN_LOCATIONS = []  # Not used anymore

DEVICES = [
    "iPhone 15 / iOS 17",
    "Samsung Galaxy S24 / Android 14",
    "OnePlus 12 / Android 14",
    "Chrome Browser / Windows 11",
    "Safari / macOS",
    "Unknown Device",
    "ATM Terminal",
    "POS Terminal",
    "PhonePe App / Android",
    "GPay App / Android",
]

# Realistic Indian middle-class transaction amounts in INR
AMOUNT_RANGES = {
    "online_shopping": (199, 3999),
    "groceries": (150, 1500),
    "dining": (80, 800),
    "fuel": (500, 2500),
    "travel": (200, 5000),
    "electronics": (500, 15000),
    "healthcare": (50, 1500),
    "entertainment": (99, 599),
    "atm": (500, 5000),
    "transfer": (500, 10000),
}

def generate_transaction(account_id: int, user_typical_location: str = "Mumbai, MH",
                          avg_amount: float = 1500.0, is_fraud_scenario: bool = False) -> dict:
    merchant, category = random.choice(MERCHANTS)
    now = datetime.utcnow()
    lo, hi = AMOUNT_RANGES.get(category, (200, 5000))

    if is_fraud_scenario:
        amount = round(random.uniform(hi * 2, hi * 5), 2)  # 2x-5x normal max
        # Fraud uses a different Indian city, not foreign
        location = random.choice([c for c in INDIAN_LOCATIONS if c != user_typical_location])
        device = random.choice(["Unknown Device", "ATM Terminal"])
        hour_offset = random.randint(0, 4)
        timestamp = now.replace(hour=hour_offset, minute=random.randint(0, 59))
        merchant = random.choice(["Unknown Merchant", "Crypto Exchange India", "ATM Withdrawal SBI"])
        category = "transfer"
    else:
        amount = round(random.uniform(lo, hi), 2)
        location = user_typical_location if random.random() > 0.15 else random.choice(INDIAN_LOCATIONS)
        device = random.choice(DEVICES)
        timestamp = now - timedelta(minutes=random.randint(0, 60))

    is_foreign = False  # All locations are Indian
    amount_ratio = amount / avg_amount if avg_amount > 0 else 1.0

    return {
        "transaction_id": str(uuid.uuid4()),
        "account_id": account_id,
        "merchant_name": merchant,
        "amount": amount,
        "timestamp": timestamp.isoformat(),
        "location": location,
        "category": category,
        "device_info": device,
        "is_foreign_location": is_foreign,
        "avg_amount": avg_amount,
        "velocity_score": round(random.uniform(0.7, 1.0) if is_fraud_scenario else random.uniform(0, 0.3), 2),
        "is_weekend": 1 if timestamp.weekday() >= 5 else 0,
        "currency": "INR",
    }

def fetch_transactions_for_account(account_id: int, typical_location: str,
                                    avg_amount: float, count: int = 3) -> list:
    transactions = []
    for _ in range(count):
        is_fraud = random.random() < 0.05
        tx = generate_transaction(account_id, typical_location, avg_amount, is_fraud)
        transactions.append(tx)
    return transactions
