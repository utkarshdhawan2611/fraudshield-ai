"""
Standalone ML training script.
Run: python ml_model/train.py
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../backend"))

from ml.fraud_model import train_model

if __name__ == "__main__":
    print("Training fraud detection model...")
    metrics = train_model()
    print("\n=== Model Evaluation Metrics ===")
    print(f"Accuracy:  {metrics['accuracy']}")
    print(f"Precision: {metrics['precision']}")
    print(f"Recall:    {metrics['recall']}")
    print(f"F1 Score:  {metrics['f1_score']}")
    print(f"Confusion Matrix: {metrics['confusion_matrix']}")
    print("\nModel saved to ml_model/saved_models/")
