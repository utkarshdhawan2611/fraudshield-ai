import React, { useState, useEffect, useCallback } from "react";
import { Store, AlertTriangle, CheckCircle, Clock, ShieldAlert } from "lucide-react";
import { format } from "date-fns";
import API from "../utils/api";
import toast from "react-hot-toast";

const REASON_LABELS = {
  unauthorized: { label: "Unauthorized Charge", color: "text-red-400", bg: "bg-red-500/10" },
  overcharged: { label: "Overcharged", color: "text-orange-400", bg: "bg-orange-500/10" },
  fake_merchant: { label: "Fake / Scam Merchant", color: "text-red-400", bg: "bg-red-500/10" },
  phishing: { label: "Phishing Attempt", color: "text-purple-400", bg: "bg-purple-500/10" },
  duplicate_charge: { label: "Duplicate Charge", color: "text-yellow-400", bg: "bg-yellow-500/10" },
  other: { label: "Other", color: "text-gray-400", bg: "bg-gray-500/10" },
};

const STATUS_CONFIG = {
  pending: { label: "Pending Review", color: "text-yellow-400", bg: "bg-yellow-500/10", icon: Clock },
  reviewed: { label: "Reviewed", color: "text-blue-400", bg: "bg-blue-500/10", icon: CheckCircle },
  escalated: { label: "Escalated", color: "text-red-400", bg: "bg-red-500/10", icon: ShieldAlert },
  resolved: { label: "Resolved", color: "text-green-400", bg: "bg-green-500/10", icon: CheckCircle },
};

export default function ReportMerchant() {
  const [myReports, setMyReports] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    merchant_name: "", reason: "", description: "", transaction_id: ""
  });

  const fetchData = useCallback(async () => {
    try {
      const [reportsRes, txRes] = await Promise.all([
        API.get("/merchants/my-reports"),
        API.get("/transactions/?per_page=30"),
      ]);
      setMyReports(reportsRes.data);
      setTransactions(txRes.data.transactions || []);
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await API.post("/merchants/report", form);
      toast.success(res.data.message);
      setShowForm(false);
      setForm({ merchant_name: "", reason: "", description: "", transaction_id: "" });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to submit report");
    } finally { setSubmitting(false); }
  };

  const handleTxSelect = (e) => {
    const txId = e.target.value;
    const tx = transactions.find(t => String(t.id) === txId);
    if (tx) setForm(f => ({ ...f, transaction_id: txId, merchant_name: tx.merchant_name }));
    else setForm(f => ({ ...f, transaction_id: "" }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Store className="w-6 h-6 text-red-400" /> Report Merchant
          </h2>
          <p className="text-gray-400 text-sm mt-1">
            Report suspicious or fraudulent merchants to protect other users
          </p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-danger flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> Report a Merchant
        </button>
      </div>

      {/* Info banner */}
      <div className="card border-blue-500/20 bg-blue-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-blue-300">How this helps</p>
            <p className="text-gray-400 mt-1">
              When a merchant receives 3+ reports, they are automatically blacklisted and flagged
              in our fraud detection system. All future transactions with that merchant will be
              scored higher risk. Reports are reviewed by our admin team within 24 hours.
            </p>
          </div>
        </div>
      </div>

      {/* Report Form */}
      {showForm && (
        <div className="card border-red-500/20">
          <h3 className="font-semibold text-gray-200 mb-4">Submit Merchant Report</h3>
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Link to transaction */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Link to a Transaction (optional)
              </label>
              <select className="input-field" onChange={handleTxSelect}>
                <option value="">-- Select a recent transaction --</option>
                {transactions.map(tx => (
                  <option key={tx.id} value={tx.id}>
                    {tx.merchant_name} — ₹{tx.amount?.toFixed(0)} ({tx.timestamp?.slice(0,10)})
                  </option>
                ))}
              </select>
            </div>

            {/* Merchant name */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Merchant Name</label>
              <input type="text" required placeholder="e.g. Unknown Merchant, Fake Store"
                className="input-field" value={form.merchant_name}
                onChange={e => setForm({ ...form, merchant_name: e.target.value })} />
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Reason for Report</label>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(REASON_LABELS).map(([key, { label, color, bg }]) => (
                  <button key={key} type="button"
                    onClick={() => setForm({ ...form, reason: key })}
                    className={`p-3 rounded-xl border text-sm font-medium text-left transition-all ${
                      form.reason === key
                        ? `border-primary-500 ${bg} ${color}`
                        : "border-gray-700 text-gray-400 hover:border-gray-600"
                    }`}>
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Description <span className="text-gray-500">(optional)</span>
              </label>
              <textarea rows={3} className="input-field resize-none"
                placeholder="Describe what happened..."
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>

            <div className="flex gap-3">
              <button type="submit" disabled={submitting || !form.reason}
                className="btn-danger flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                {submitting ? "Submitting..." : "Submit Report"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* My Reports */}
      <div>
        <h3 className="font-semibold text-gray-200 mb-4">My Reports ({myReports.length})</h3>
        {myReports.length === 0 ? (
          <div className="card text-center py-12">
            <Store className="w-10 h-10 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No merchant reports yet</p>
            <p className="text-gray-500 text-sm mt-1">
              Report suspicious merchants to help protect the community
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {myReports.map(r => {
              const reasonCfg = REASON_LABELS[r.reason] || REASON_LABELS.other;
              const statusCfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
              const StatusIcon = statusCfg.icon;
              return (
                <div key={r.id} className="card hover:border-gray-600 transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${reasonCfg.bg} ${reasonCfg.color}`}>
                          {reasonCfg.label}
                        </span>
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${statusCfg.bg} ${statusCfg.color}`}>
                          <StatusIcon className="w-3 h-3" /> {statusCfg.label}
                        </span>
                      </div>
                      <p className="font-semibold text-gray-100 mt-2">{r.merchant_name}</p>
                      {r.description && (
                        <p className="text-sm text-gray-400 mt-1">{r.description}</p>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 flex-shrink-0">
                      {r.created_at ? format(new Date(r.created_at), "MMM d, yyyy") : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
