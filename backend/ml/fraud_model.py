import numpy as np
import pandas as pd
import joblib
import os
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import (accuracy_score, precision_score,
                             recall_score, f1_score, confusion_matrix)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../../ml_model/saved_models/fraud_model.pkl")
SCALER_PATH = os.path.join(os.path.dirname(__file__), "../../ml_model/saved_models/scaler.pkl")

_model = None
_scaler = None

CATEGORIES = ["groceries", "electronics", "travel", "dining", "entertainment",
              "healthcare", "fuel", "online_shopping", "atm", "transfer"]

def _encode_category(cat):
    cat = (cat or "").lower()
    return CATEGORIES.index(cat) if cat in CATEGORIES else len(CATEGORIES)

def _extract_features(transaction: dict) -> np.ndarray:
    """Convert a transaction dict into a feature vector."""
    amount = float(transaction.get("amount", 0))
    hour = 0
    try:
        from datetime import datetime
        ts = transaction.get("timestamp", "")
        if isinstance(ts, str):
            dt = datetime.fromisoformat(ts)
        else:
            dt = ts
        hour = dt.hour
    except Exception:
        hour = 12

    category_enc = _encode_category(transaction.get("category", ""))
    is_online = 1 if "online" in str(transaction.get("merchant_name", "")).lower() else 0
    is_foreign = 1 if transaction.get("is_foreign_location", False) else 0
    velocity = float(transaction.get("velocity_score", 0))
    avg_amount = float(transaction.get("avg_amount", amount))
    amount_ratio = amount / avg_amount if avg_amount > 0 else 1.0
    is_night = 1 if hour < 6 or hour > 22 else 0
    is_weekend = int(transaction.get("is_weekend", 0))

    return np.array([[amount, hour, category_enc, is_online, is_foreign,
                      velocity, amount_ratio, is_night, is_weekend]])

def _generate_synthetic_data(n=5000):
    """Generate synthetic fraud/non-fraud training data."""
    np.random.seed(42)
    normal_n = int(n * 0.97)
    fraud_n = n - normal_n

    def make_normal(n):
        return pd.DataFrame({
            "amount": np.random.exponential(80, n),
            "hour": np.random.randint(8, 22, n),
            "category_enc": np.random.randint(0, 10, n),
            "is_online": np.random.binomial(1, 0.3, n),
            "is_foreign": np.random.binomial(1, 0.05, n),
            "velocity_score": np.random.uniform(0, 0.3, n),
            "amount_ratio": np.random.uniform(0.5, 1.5, n),
            "is_night": np.random.binomial(1, 0.1, n),
            "is_weekend": np.random.binomial(1, 0.28, n),
            "label": 0
        })

    def make_fraud(n):
        return pd.DataFrame({
            "amount": np.random.exponential(500, n),
            "hour": np.random.choice(list(range(0, 6)) + list(range(22, 24)), n),
            "category_enc": np.random.randint(0, 10, n),
            "is_online": np.random.binomial(1, 0.8, n),
            "is_foreign": np.random.binomial(1, 0.6, n),
            "velocity_score": np.random.uniform(0.6, 1.0, n),
            "amount_ratio": np.random.uniform(3.0, 10.0, n),
            "is_night": np.random.binomial(1, 0.7, n),
            "is_weekend": np.random.binomial(1, 0.5, n),
            "label": 1
        })

    return pd.concat([make_normal(normal_n), make_fraud(fraud_n)], ignore_index=True)

def train_model():
    """Train and persist the fraud detection model."""
    df = _generate_synthetic_data(10000)
    features = ["amount", "hour", "category_enc", "is_online", "is_foreign",
                "velocity_score", "amount_ratio", "is_night", "is_weekend"]
    X = df[features].values
    y = df["label"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s = scaler.transform(X_test)

    model = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, class_weight="balanced")
    model.fit(X_train_s, y_train)

    y_pred = model.predict(X_test_s)
    metrics = {
        "accuracy": round(accuracy_score(y_test, y_pred), 4),
        "precision": round(precision_score(y_test, y_pred), 4),
        "recall": round(recall_score(y_test, y_pred), 4),
        "f1_score": round(f1_score(y_test, y_pred), 4),
        "confusion_matrix": confusion_matrix(y_test, y_pred).tolist()
    }

    os.makedirs(os.path.dirname(MODEL_PATH), exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    joblib.dump(scaler, SCALER_PATH)

    return metrics

def load_model():
    global _model, _scaler
    if not os.path.exists(MODEL_PATH):
        train_model()
    _model = joblib.load(MODEL_PATH)
    _scaler = joblib.load(SCALER_PATH)

def predict_fraud(transaction: dict) -> dict:
    """Return fraud prediction and risk score (0-100) for a transaction."""
    global _model, _scaler
    if _model is None:
        load_model()

    features = _extract_features(transaction)
    features_scaled = _scaler.transform(features)
    proba = _model.predict_proba(features_scaled)[0]
    fraud_prob = proba[1]
    fraud_score = round(fraud_prob * 100, 2)
    is_fraud = fraud_score >= 60

    return {
        "fraud_score": float(fraud_score),
        "is_fraud": bool(is_fraud),
        "confidence": float(round(max(proba) * 100, 2))
    }
