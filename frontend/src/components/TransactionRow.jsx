import React from "react";
import { format } from "date-fns";
import { MapPin, Monitor, CheckCircle, AlertTriangle } from "lucide-react";
import API from "../utils/api";
import toast from "react-hot-toast";

export default function TransactionRow({ tx, onUpdate }) {
  const handleConfirmSafe = async () => {
    try {
      await API.put(`/transactions/${tx.id}/confirm-safe`);
      toast.success("Transaction confirmed as safe");
      if (onUpdate) onUpdate();
    } catch { toast.error("Failed to update transaction"); }
  };

  const handleReportFraud = async () => {
    try {
      await API.put(`/transactions/${tx.id}/report-fraud`);
      toast.error("Transaction reported as fraud");
      if (onUpdate) onUpdate();
    } catch { toast.error("Failed to update transaction"); }
  };

  const scoreColor = tx.fraud_score >= 70 ? "text-red-400" : tx.fraud_score >= 40 ? "text-yellow-400" : "text-green-400";
  const scoreBg = tx.fraud_score >= 70 ? "bg-red-500/10" : tx.fraud_score >= 40 ? "bg-yellow-500/10" : "bg-green-500/10";

  return (
    <div className={`flex items-center gap-4 p-4 rounded-xl border transition-all hover:border-gray-600 ${
      tx.is_fraud ? "border-red-500/30 bg-red-500/5" : "border-gray-700/50 bg-dark-800"
    }`}>
      {/* Category icon */}
      <div className="w-10 h-10 rounded-xl bg-primary-600/20 flex items-center justify-center flex-shrink-0">
        <span className="text-lg">{getCategoryEmoji(tx.category)}</span>
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-gray-100 truncate">{tx.merchant_name}</p>
          {tx.is_fraud && <span className="badge-fraud">⚠ Fraud</span>}
          {tx.is_confirmed_safe && <span className="badge-safe">✓ Safe</span>}
          {tx.status === "pending" && <span className="badge-pending">Pending</span>}
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{tx.location}</span>
          <span className="flex items-center gap-1"><Monitor className="w-3 h-3" />{tx.device_info?.split("/")[0]}</span>
          <span>{tx.timestamp ? format(new Date(tx.timestamp), "MMM d, HH:mm") : ""}</span>
        </div>
      </div>

      {/* Amount */}
      <div className="text-right flex-shrink-0">
        <p className="font-bold text-gray-100">₹{tx.amount?.toFixed(2)}</p>
        <div className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full mt-1 ${scoreBg} ${scoreColor}`}>
          Risk: {tx.fraud_score?.toFixed(0)}%
        </div>
      </div>

      {/* Actions */}
      {!tx.is_confirmed_safe && !tx.is_reported && (
        <div className="flex gap-2 flex-shrink-0">
          <button onClick={handleConfirmSafe} title="Confirm Safe"
            className="p-2 rounded-lg bg-green-500/10 hover:bg-green-500/20 text-green-400 transition-all">
            <CheckCircle className="w-4 h-4" />
          </button>
          <button onClick={handleReportFraud} title="Report Fraud"
            className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-all">
            <AlertTriangle className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function getCategoryEmoji(cat) {
  const map = {
    groceries: "🛒", electronics: "💻", travel: "✈️", dining: "🍔",
    entertainment: "🎬", healthcare: "💊", fuel: "⛽", online_shopping: "📦",
    atm: "🏧", transfer: "💸",
  };
  return map[cat] || "💳";
}
