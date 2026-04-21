import React, { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import API from "../utils/api";
import toast from "react-hot-toast";

const statuses = ["open", "investigating", "resolved", "rejected"];
const statusColors = {
  open: "bg-blue-500/20 text-blue-400",
  investigating: "bg-yellow-500/20 text-yellow-400",
  resolved: "bg-green-500/20 text-green-400",
  rejected: "bg-red-500/20 text-red-400",
};

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ status: "", admin_notes: "" });

  const fetchComplaints = useCallback(async () => {
    try {
      const res = await API.get("/admin/complaints");
      setComplaints(res.data);
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => { fetchComplaints(); }, [fetchComplaints]);

  const startEdit = (c) => {
    setEditing(c.id);
    setForm({ status: c.status, admin_notes: c.admin_notes || "" });
  };

  const saveEdit = async (id) => {
    try {
      await API.put(`/admin/complaints/${id}`, form);
      toast.success("Complaint updated");
      setEditing(null);
      fetchComplaints();
    } catch { toast.error("Failed to update"); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">All Complaints</h2>
        <p className="text-gray-400 text-sm mt-1">{complaints.length} total complaints</p>
      </div>

      <div className="space-y-4">
        {complaints.map((c) => (
          <div key={c.id} className="card hover:border-gray-600 transition-all">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusColors[c.status]}`}>
                    {c.status}
                  </span>
                  <span className="text-xs text-gray-500">#{c.id}</span>
                  {c.user && (
                    <span className="text-xs text-gray-400 bg-gray-700/50 px-2 py-0.5 rounded">
                      {c.user.full_name} ({c.user.email})
                    </span>
                  )}
                </div>
                <h4 className="font-semibold text-gray-100 mt-2">{c.subject}</h4>
                <p className="text-sm text-gray-400 mt-1">{c.description}</p>
                {c.transaction_id && (
                  <p className="text-xs text-gray-500 mt-1">TXN: {c.transaction_id}</p>
                )}
                {c.admin_notes && editing !== c.id && (
                  <div className="mt-2 p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <p className="text-xs text-blue-400">Admin: {c.admin_notes}</p>
                  </div>
                )}

                {editing === c.id && (
                  <div className="mt-4 space-y-3 p-4 bg-dark-900 rounded-xl">
                    <div>
                      <label className="text-xs font-medium text-gray-400 mb-1 block">Status</label>
                      <select className="input-field text-sm" value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}>
                        {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-400 mb-1 block">Admin Notes</label>
                      <textarea rows={3} className="input-field text-sm resize-none"
                        value={form.admin_notes}
                        onChange={(e) => setForm({ ...form, admin_notes: e.target.value })}
                        placeholder="Add investigation notes..." />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => saveEdit(c.id)} className="btn-primary text-sm px-4 py-2">Save</button>
                      <button onClick={() => setEditing(null)} className="btn-ghost text-sm px-4 py-2">Cancel</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                <p className="text-xs text-gray-500">
                  {c.created_at ? format(new Date(c.created_at), "MMM d, yyyy") : ""}
                </p>
                {editing !== c.id && (
                  <button onClick={() => startEdit(c)} className="btn-ghost text-xs px-3 py-1.5">
                    Investigate
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
