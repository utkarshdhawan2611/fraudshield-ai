"""
Bulk seed 100 realistic Indian users with transactions.
POST /api/admin/seed-users  (admin only)
"""
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import User, BankAccount, Transaction, FraudAlert
from extensions import db
from services.banking_service import generate_transaction
from ml.fraud_model import predict_fraud
from datetime import datetime, timedelta
import random, string

bulk_bp = Blueprint("bulk", __name__, url_prefix="/api/admin")

INDIAN_FIRST_NAMES = [
    "Aarav","Vivaan","Aditya","Vihaan","Arjun","Sai","Reyansh","Ayaan","Krishna","Ishaan",
    "Priya","Ananya","Pooja","Sneha","Divya","Kavya","Meera","Riya","Nisha","Anjali",
    "Rahul","Rohit","Amit","Suresh","Rajesh","Vikram","Nikhil","Karan","Manish","Deepak",
    "Sunita","Rekha","Geeta","Suman","Lata","Usha","Asha","Manju","Sarla","Kamla",
    "Aryan","Rohan","Varun","Akash","Gaurav","Harsh","Kunal","Mohit","Piyush","Ravi",
    "Shreya","Swati","Tanvi","Neha","Komal","Simran","Pallavi","Madhuri","Shweta","Preeti",
    "Sunil","Anil","Ramesh","Dinesh","Mahesh","Naresh","Girish","Harish","Satish","Yogesh",
    "Bhavna","Hema","Jyoti","Kiran","Mona","Naina","Puja","Radha","Sarita","Vandana",
    "Abhinav","Chirag","Dhruv","Farhan","Gaurav","Hemant","Ishan","Jayesh","Kartik","Lalit",
    "Alka","Bindu","Chitra","Deepika","Ekta","Falguni","Garima","Heena","Isha","Jasmine",
]

INDIAN_LAST_NAMES = [
    "Sharma","Verma","Gupta","Singh","Kumar","Patel","Shah","Mehta","Joshi","Mishra",
    "Yadav","Tiwari","Pandey","Dubey","Shukla","Agarwal","Bansal","Garg","Mittal","Goyal",
    "Reddy","Rao","Naidu","Pillai","Nair","Menon","Iyer","Iyengar","Krishnan","Subramanian",
    "Chatterjee","Mukherjee","Banerjee","Das","Bose","Sen","Roy","Ghosh","Dey","Chakraborty",
    "Desai","Jain","Kapoor","Malhotra","Khanna","Chopra","Bhatia","Sethi","Arora","Bajaj",
]

INDIAN_CITIES = [
    "Mumbai, MH", "Delhi, DL", "Bengaluru, KA", "Hyderabad, TS",
    "Chennai, TN", "Kolkata, WB", "Pune, MH", "Ahmedabad, GJ",
    "Jaipur, RJ", "Lucknow, UP", "Surat, GJ", "Kochi, KL",
    "Nagpur, MH", "Indore, MP", "Bhopal, MP", "Patna, BR",
    "Vadodara, GJ", "Coimbatore, TN", "Visakhapatnam, AP", "Noida, UP",
    "Gurgaon, HR", "Chandigarh, PB", "Bhubaneswar, OD", "Thiruvananthapuram, KL",
]

INDIAN_BANKS = [
    "HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank",
    "Kotak Mahindra Bank", "Punjab National Bank", "Bank of Baroda",
    "Canara Bank", "IndusInd Bank", "Yes Bank",
]

def _make_username(first, last, idx):
    return f"{first.lower()}{last.lower()}{idx}"

def _make_email(first, last, idx):
    return f"{first.lower()}.{last.lower()}{idx}@gmail.com"

@bulk_bp.route("/seed-users", methods=["POST"])
@jwt_required()
def seed_users():
    admin_id = int(get_jwt_identity())
    admin = User.query.get(admin_id)
    if not admin or admin.role != "admin":
        return jsonify({"error": "Admin only"}), 403

    created_users = 0
    created_txns = 0

    for i in range(1, 101):
        first = random.choice(INDIAN_FIRST_NAMES)
        last = random.choice(INDIAN_LAST_NAMES)
        username = _make_username(first, last, i)
        email = _make_email(first, last, i)

        if User.query.filter_by(email=email).first():
            continue

        user = User(
            username=username, email=email,
            full_name=f"{first} {last}", role="user",
            phone=f"+91 {random.randint(7000000000, 9999999999)}",
        )
        user.set_password("User@1234")
        db.session.add(user)
        db.session.flush()

        city = random.choice(INDIAN_CITIES)
        acc_num = "4" + "".join(random.choices(string.digits, k=15))
        account = BankAccount(
            user_id=user.id, account_number=acc_num,
            bank_name=random.choice(INDIAN_BANKS),
            account_type="credit",
            balance=round(random.uniform(10000, 500000), 2),
            currency="INR", typical_location=city,
        )
        db.session.add(account)
        db.session.flush()

        # Generate 20-40 transactions per user
        num_txns = random.randint(20, 40)
        now = datetime.utcnow()
        for j in range(num_txns):
            is_fraud = (j % 10 == 0)
            tx_data = generate_transaction(account.id, city, avg_amount=500.0, is_fraud_scenario=is_fraud)
            hours_ago = random.randint(0, 720)  # last 30 days
            tx_timestamp = now - timedelta(hours=hours_ago)
            tx_data["timestamp"] = tx_timestamp.isoformat()
            tx_data["avg_amount"] = 1500.0
            tx_data["velocity_score"] = 0.8 if is_fraud else random.uniform(0, 0.3)
            tx_data["is_foreign_location"] = is_fraud

            result = predict_fraud(tx_data)
            fraud_score = result["fraud_score"]
            is_fraud_detected = result["is_fraud"]

            tx = Transaction(
                transaction_id=tx_data["transaction_id"],
                account_id=account.id,
                merchant_name=tx_data["merchant_name"],
                amount=tx_data["amount"],
                timestamp=tx_timestamp,
                location=tx_data["location"],
                category=tx_data["category"],
                device_info=tx_data["device_info"],
                is_fraud=is_fraud_detected,
                fraud_score=fraud_score,
                status="fraud" if is_fraud_detected else "safe",
            )
            db.session.add(tx)
            db.session.flush()

            if is_fraud_detected:
                alert = FraudAlert(
                    transaction_id=tx.id,
                    alert_type="unusual_location" if is_fraud else "pattern",
                    severity="high" if fraud_score >= 70 else "medium",
                    message=f"Suspicious transaction at {tx.merchant_name} — Risk: {fraud_score:.0f}%",
                    is_read=random.random() > 0.3,
                )
                db.session.add(alert)

            created_txns += 1

        created_users += 1
        if created_users % 10 == 0:
            db.session.commit()

    db.session.commit()
    return jsonify({
        "message": f"Seeded {created_users} Indian users with {created_txns} transactions",
        "users_created": created_users,
        "transactions_created": created_txns,
    }), 200
