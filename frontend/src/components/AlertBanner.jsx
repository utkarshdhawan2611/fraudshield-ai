import React from "react";
import { AlertTriangle, X } from "lucide-react";

export default function AlertBanner({ alert, onDismiss }) {
  if (!alert) return null;
  const severityColors = {
    critical: "border-red-500 bg-red-500/10 text-red-300",
    high: "border-orange-500 bg-orange-500/10 text-orange-300",
    medium: "border-yellow-500 bg-yellow-500/10 text-yellow-300",
    low: "border-blue-500 bg-blue-500/10 text-blue-300",
  };
  const cls = severityColors[alert.severity] || severityColors.medium;

  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border ${cls} animate-pulse-once`}>
      <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="font-semibold text-sm">🚨 Fraud Alert — {alert.severity?.toUpperCase()} RISK</p>
        <p className="text-xs mt-1 opacity-80">{alert.message}</p>
        {alert.transaction && (
          <p className="text-xs mt-1 opacity-60">
            {alert.transaction.merchant_name} · ${alert.transaction.amount?.toFixed(2)} · {alert.transaction.location}
          </p>
        )}
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="opacity-60 hover:opacity-100 transition-opacity">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
