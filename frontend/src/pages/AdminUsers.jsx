import React, { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { UserCheck } from "lucide-react";
import API from "../utils/api";
import toast from "react-hot-toast";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await API.get("/admin/users");
      setUsers(res.data);
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const makeAdmin = async (userId) => {
    try {
      await API.put(`/admin/make-admin/${userId}`);
      toast.success("User promoted to admin");
      fetchUsers();
    } catch { toast.error("Failed to promote user"); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Users</h2>
        <p className="text-gray-400 text-sm mt-1">{users.length} registered users</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              {["User", "Email", "Bank", "Balance", "Joined", "Actions"].map(h => (
                <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider pb-3 pr-4">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-dark-900/50 transition-colors">
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
                      {u.full_name?.[0] || "U"}
                    </div>
                    <div>
                      <p className="font-medium text-gray-200">{u.full_name}</p>
                      <p className="text-xs text-gray-500">@{u.username}</p>
                    </div>
                  </div>
                </td>
                <td className="py-3 pr-4 text-gray-400">{u.email}</td>
                <td className="py-3 pr-4">
                  {u.account ? (
                    <div>
                      <p className="text-gray-300">{u.account.bank_name}</p>
                      <p className="text-xs text-gray-500">{u.account.account_number}</p>
                    </div>
                  ) : <span className="text-gray-600">—</span>}
                </td>
                <td className="py-3 pr-4 font-semibold text-green-400">
                  {u.account ? `₹${u.account.balance?.toFixed(2)}` : "—"}
                </td>
                <td className="py-3 pr-4 text-gray-500 text-xs">
                  {u.created_at ? format(new Date(u.created_at), "MMM d, yyyy") : ""}
                </td>
                <td className="py-3">
                  <button onClick={() => makeAdmin(u.id)}
                    className="flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 transition-colors">
                    <UserCheck className="w-3.5 h-3.5" /> Make Admin
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
