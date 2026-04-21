import React, { useState } from "react";
import { MessageSquare, CheckCircle, AlertTriangle, Zap } from "lucide-react";
import API from "../utils/api";
import FraudScoreGauge from "../components/FraudScoreGauge";
import toast from "react-hot-toast";

const SAMPLE_SMS = [
  "Rs.5,000.00 debited from HDFC Bank a/c XX1234 on 14-04-26 at Amazon India. Avl bal Rs.45,230",
  "INR 2500.00 spent on ICICI Bank Credit Card XX5678 at Swiggy on 14-Apr-26",
  "Your SBI Credit Card XX9012 has been used for Rs.15000 at Croma Electronics on 14/04/26",
  "Rs.45,000 debited from Axis Bank Credit Card ending 3456 at Unknown Merchant. Call 1800 if not done by you.",
  "Paid Rs.500 to Zomato via UPI on 14-04-2026. UPI Ref No 123456789",
  "Dear Customer, Rs.1200 has been debited from your Kotak Bank a/c XX7890 for Flipkart purchase",
];

export default function SmsParser() {
  const [smsText, setSmsText] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleParse = async () => {
    if (!smsText.trim()) { toast.error("Enter an SMS message"); return; }
    setLoading(true);
    try {
      const res = await API.post("/sms/parse", { sms_text: smsText });
      setResult(res.data);
      if (res.data.is_fraud) toast.error("🚨 Fraud detected in this transaction!");
      else toast.success("Transaction parsed and recorded safely");
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not parse SMS");
      setResult(null);
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <MessageSquare className="w-6 h-6 text-primary-400" /> SMS Transaction Parser
        </h2>
        <p className="text-gray-400 text-sm mt-1">
          Paste a bank SMS to instantly parse and analyze it for fraud
        </p>
      </div>

      <div className="card border-blue-500/20 bg-blue-500/5">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-blue-300">Real-Time Integration</p>
            <p className="text-gray-400 mt-1">
              In production, your Android phone automatically sends bank SMS to this system
              via a background service. Supports HDFC, ICICI, SBI, Axis Bank, Kotak, and UPI.
            </p>
          </div>
        </div>
      </div>

      <div className="card">
        <label className="block text-sm font-medium text-gray-300 mb-2">Bank SMS Message</label>
        <textarea rows={4} className="input-field resize-none font-mono text-sm"
          placeholder="Paste your bank SMS here..."
          value={smsText} onChange={e => setSmsText(e.target.value)} />

        <div className="mt-3">
          <p className="text-xs text-gray-500 mb-2">Try a sample SMS:</p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_SMS.map((s, i) => (
              <button key={i} onClick={() => setSmsText(s)}
                className="text-xs bg-gray-700/50 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-all">
                Sample {i + 1}
              </button>
            ))}
          </div>
        </div>

        <button onClick={handleParse} disabled={loading}
          className="btn-primary w-full mt-4">
          {loading ? "Parsing & Analyzing..." : "Parse SMS & Check Fraud"}
        </button>
      </div>

      {result && (
        <div className={`card border ${result.is_fraud ? "border-red-500/40 bg-red-500/5" : "border-green-500/40 bg-green-500/5"}`}>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-3">
                {result.is_fraud
                  ? <AlertTriangle className="w-5 h-5 text-red-400" />
                  : <CheckCircle className="w-5 h-5 text-green-400" />}
                <span className={`font-semibold ${result.is_fraud ? "text-red-300" : "text-green-300"}`}>
                  {result.is_fraud ? "FRAUD DETECTED" : "Transaction Safe"}
                </span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Merchant</span>
                  <span className="text-gray-200 font-medium">{result.parsed?.merchant_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Amount</span>
                  <span className="text-gray-200 font-bold">₹{result.parsed?.amount?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Bank</span>
                  <span className="text-gray-200">{result.parsed?.bank}</span>
                </div>
                {result.parsed?.card_last4 && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Card</span>
                    <span className="text-gray-200">•••• {result.parsed.card_last4}</span>
                  </div>
                )}
              </div>
            </div>
            <FraudScoreGauge score={result.fraud_score || 0} size={100} />
          </div>
        </div>
      )}
    </div>
  );
}
