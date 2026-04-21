"""
NOVELTY 3: Behavioral Spending Profile Analysis
Tracks each user's spending patterns and detects anomalies.
"""
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import Transaction, BankAccount
from extensions import db
from sqlalchemy import func
from datetime import datetime, timedelta

behavior_bp = Blueprint("behavior", __name__, url_prefix="/api/behavior")

@behavior_bp.route("/profile", methods=["GET"])
@jwt_required()
def get_spending_profile():
    """Returns user's behavioral spending profile."""
    user_id = int(get_jwt_identity())
    account = BankAccount.query.filter_by(user_id=user_id).first()
    if not account:
        return jsonify({}), 200

    txs = Transaction.query.filter_by(account_id=account.id).all()
    if not txs:
        return jsonify({"message": "No transaction history yet"}), 200

    amounts = [t.amount for t in txs]
    avg = sum(amounts) / len(amounts)
    max_amt = max(amounts)
    min_amt = min(amounts)

    # Spending by category
    by_category = {}
    for t in txs:
        cat = t.category or "other"
        by_category[cat] = by_category.get(cat, 0) + t.amount

    # Spending by hour
    by_hour = [0] * 24
    for t in txs:
        if t.timestamp:
            by_hour[t.timestamp.hour] += 1

    # Peak spending hour
    peak_hour = by_hour.index(max(by_hour))

    # Weekly pattern
    by_day = [0] * 7
    for t in txs:
        if t.timestamp:
            by_day[t.timestamp.weekday()] += t.amount

    # Recent 7 days vs previous 7 days
    now = datetime.utcnow()
    week1 = [t for t in txs if t.timestamp and t.timestamp >= now - timedelta(days=7)]
    week2 = [t for t in txs if t.timestamp and
             now - timedelta(days=14) <= t.timestamp < now - timedelta(days=7)]
    week1_total = sum(t.amount for t in week1)
    week2_total = sum(t.amount for t in week2)
    spending_change = round(((week1_total - week2_total) / week2_total * 100), 1) if week2_total > 0 else 0

    # Top merchants
    merchant_spend = {}
    for t in txs:
        merchant_spend[t.merchant_name] = merchant_spend.get(t.merchant_name, 0) + t.amount
    top_merchants = sorted(merchant_spend.items(), key=lambda x: x[1], reverse=True)[:5]

    return jsonify({
        "avg_transaction": round(avg, 2),
        "max_transaction": round(max_amt, 2),
        "min_transaction": round(min_amt, 2),
        "total_spent": round(sum(amounts), 2),
        "transaction_count": len(txs),
        "fraud_count": sum(1 for t in txs if t.is_fraud),
        "by_category": {k: round(v, 2) for k, v in sorted(by_category.items(), key=lambda x: x[1], reverse=True)},
        "by_hour": by_hour,
        "peak_hour": peak_hour,
        "by_day": [round(d, 2) for d in by_day],
        "spending_change_pct": spending_change,
        "top_merchants": [{"merchant": m, "total": round(s, 2)} for m, s in top_merchants],
        "risk_level": "high" if sum(1 for t in txs if t.is_fraud) / len(txs) > 0.1 else "low",
    }), 200

@behavior_bp.route("/anomalies", methods=["GET"])
@jwt_required()
def get_anomalies():
    """Detect behavioral anomalies in recent transactions."""
    user_id = int(get_jwt_identity())
    account = BankAccount.query.filter_by(user_id=user_id).first()
    if not account:
        return jsonify([]), 200

    all_txs = Transaction.query.filter_by(account_id=account.id)\
        .order_by(Transaction.timestamp.desc()).limit(100).all()
    if len(all_txs) < 5:
        return jsonify([]), 200

    amounts = [t.amount for t in all_txs]
    avg = sum(amounts) / len(amounts)
    std = (sum((x - avg) ** 2 for x in amounts) / len(amounts)) ** 0.5

    anomalies = []
    for tx in all_txs[:20]:  # Check recent 20
        reasons = []
        if tx.amount > avg + 2 * std:
            reasons.append(f"Amount ₹{tx.amount:.0f} is {((tx.amount/avg)-1)*100:.0f}% above your average")
        if tx.timestamp and (tx.timestamp.hour < 6 or tx.timestamp.hour > 23):
            reasons.append(f"Transaction at unusual hour ({tx.timestamp.hour}:00)")
        if tx.fraud_score > 60:
            reasons.append(f"High fraud risk score: {tx.fraud_score:.0f}%")
        if reasons:
            anomalies.append({
                "transaction": tx.to_dict(),
                "reasons": reasons,
                "anomaly_score": round(tx.fraud_score, 1),
            })

    return jsonify(anomalies[:10]), 200
