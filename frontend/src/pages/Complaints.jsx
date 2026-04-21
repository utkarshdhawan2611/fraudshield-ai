import React, { useState, useEffect, useCallback } from "react";
import { FileText, Plus, Clock, CheckCircle, XCircle, Search } from "lucide-react";
import { format } from "date-fns";
import API from "../utils/api";
import toast from "react-hot-toast";

const statusConfig = {
  open: { label: "Open", color: "bg-blue-500/20 text-blue-400", icon: Clock },
  investigating: { label: "Investigating", color: "bg-yellow-500/20 text-yellow-400", icon: Search },
  resolved: { label: "Resolved", color: "bg-green-500/20 text-green-400", icon: CheckCircle },
  rejected: { label: "Rejected", color: "bg-red-500/20 text-red-400", icon: XCircle },
};

export default function Complaints() {
  const [complaints, setComplaints] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ subject: "", description: "", transaction_id: "", evidence_url: "" });
  const [submitting, setSubmitting] = useState(false);

  const fetchComplaints = useCallback(async () => {
    try {
      const res = await API.get("/complaints/");
      setComplaints(res.data);
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => { fetchComplaints(); }, [fetchComplaints]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await API.post("/complaints/", form);
      toast.success("Complaint submitted successfully");
      setShowForm(false);
      setForm({ subject: "", description: "", transaction_id: "", evidence_url: "" });
      fetchComplaints();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to submit complaint");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Complaints</h2>
          <p className="text-gray-400 text-sm mt-1">Track your fraud dispute cases</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Complaint
        </button>
      </div>

      {/* Complaint Form */}
      {showForm && (
        <div className="card border-primary-500/30">
          <h3 className="font-semibold text-gray-200 mb-4">Submit New Complaint</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Subject</label>
              <input type="text" required placeholder="Brief description of the issue"
                className="input-field" value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Transaction ID (optional)</label>
              <input type="text" placeholder="e.g. txn_abc123"
                className="input-field" value={form.transaction_id}
                onChange={(e) => setForm({ ...form, transaction_id: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
              <textarea required rows={4} placeholder="Describe the fraudulent activity in detail..."
                className="input-field resize-none" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Evidence URL (optional)</label>
              <input type="url" placeholder="https://..."
                className="input-field" value={form.evidence_url}
                onChange={(e) => setForm({ ...form, evidence_url: e.target.value })} />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Submitting..." : "Submit Complaint"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Complaints List */}
      {complaints.length === 0 ? (
        <div className="card text-center py-16">
          <FileText className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 font-medium">No complaints filed</p>
          <p className="text-gray-500 text-sm mt-1">Submit a complaint if you suspect fraudulent activity</p>
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => {
            const cfg = statusConfig[c.status] || statusConfig.open;
            const StatusIcon = cfg.icon;
            return (
              <div key={c.id} className="card hover:border-gray-600 transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
                        <StatusIcon className="w-3 h-3" /> {cfg.label}
                      </span>
                      <span className="text-xs text-gray-500">#{c.id}</span>
                      {c.transaction_id && (
                        <span className="text-xs text-gray-500 bg-gray-700/50 px-2 py-0.5 rounded">
                          TXN: {c.transaction_id.slice(0, 12)}...
                        </span>
                      )}
                    </div>
                    <h4 className="font-semibold text-gray-100 mt-2">{c.subject}</h4>
                    <p className="text-sm text-gray-400 mt-1 line-clamp-2">{c.description}</p>
                    {c.admin_notes && (
                      <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                        <p className="text-xs font-medium text-blue-400 mb-1">Admin Response:</p>
                        <p className="text-xs text-gray-300">{c.admin_notes}</p>
                      </div>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-gray-500">
                      {c.created_at ? format(new Date(c.created_at), "MMM d, yyyy") : ""}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
