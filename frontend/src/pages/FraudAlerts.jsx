import React, { useState, useEffect, useCallback } from "react";
import { ShieldAlert, CheckCircle, MapPin, Clock } from "lucide-react";
import { format } from "date-fns";
import API from "../utils/api";
import FraudScoreGauge from "../components/FraudScoreGauge";
import toast from "react-hot-toast";

const severityColors = {
  critical: "border-red-500/50 bg-red-500/5",
  high: "border-orange-500/50 bg-orange-500/5",
  medium: "border-yellow-500/50 bg-yellow-500/5",
  low: "border-blue-500/50 bg-blue-500/5",
};

const severityBadge = {
  critical: "bg-red-500/20 text-red-400",
  high: "bg-orange-500/20 text-orange-400",
  medium: "bg-yellow-500/20 text-yellow-400",
  low: "bg-blue-500/20 text-blue-400",
};

export default function FraudAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await API.get("/fraud/alerts");
      setAlerts(res.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  const markRead = async (alertId) => {
    try {
      await API.put(`/fraud/alerts/${alertId}/read`);
      setAlerts(alerts.map(a => a.id === alertId ? { ...a, is_read: true } : a));
    } catch { toast.error("Failed to mark alert"); }
  };

  const unread = alerts.filter(a => !a.is_read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Fraud Alerts</h2>
          <p className="text-gray-400 text-sm mt-1">
            {unread > 0 ? <span className="text-red-400 font-medium">{unread} unread alerts</span> : "All alerts reviewed"}
          </p>
        </div>
        {unread > 0 && (
          <button onClick={async () => {
            for (const a of alerts.filter(x => !x.is_read)) await markRead(a.id);
          }} className="btn-ghost text-sm">Mark all read</button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : alerts.length === 0 ? (
        <div className="card text-center py-16">
          <ShieldAlert className="w-12 h-12 text-green-400 mx-auto mb-4" />
          <p className="text-gray-300 font-medium">No fraud alerts</p>
          <p className="text-gray-500 text-sm mt-1">Your transactions look clean!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => (
            <div key={alert.id}
              className={`card border transition-all ${severityColors[alert.severity] || "border-gray-700/50"} ${!alert.is_read ? "ring-1 ring-red-500/20" : "opacity-70"}`}>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center flex-shrink-0">
                  <ShieldAlert className="w-5 h-5 text-red-400" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${severityBadge[alert.severity]}`}>
                      {alert.severity}
                    </span>
                    <span className="text-xs text-gray-500 bg-gray-700/50 px-2.5 py-1 rounded-full">
                      {alert.alert_type?.replace("_", " ")}
                    </span>
                    {!alert.is_read && (
                      <span className="text-xs text-red-400 font-medium">● NEW</span>
                    )}
                  </div>
                  <p className="text-gray-200 font-medium mt-2">{alert.message}</p>
                  {alert.transaction && (
                    <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                      <span className="font-semibold text-gray-300">{alert.transaction.merchant_name}</span>
                      <span className="text-green-400 font-bold">₹{alert.transaction.amount?.toFixed(2)}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{alert.transaction.location}</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {alert.created_at ? format(new Date(alert.created_at), "MMM d, HH:mm") : ""}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-center gap-3 flex-shrink-0">
                  {alert.transaction && (
                    <FraudScoreGauge score={alert.transaction.fraud_score || 0} size={80} />
                  )}
                  {!alert.is_read && (
                    <button onClick={() => markRead(alert.id)}
                      className="flex items-center gap-1 text-xs text-green-400 hover:text-green-300 transition-colors">
                      <CheckCircle className="w-4 h-4" /> Mark read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
