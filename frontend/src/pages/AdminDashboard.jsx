import React, { useState, useEffect, useCallback } from "react";
import { Users, CreditCard, ShieldAlert, FileText, TrendingUp, Store, Database } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import API from "../utils/api";
import StatCard from "../components/StatCard";
import toast from "react-hot-toast";

const COLORS = ["#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#8b5cf6"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const seedUsers = async () => {
    setSeeding(true);
    try {
      const res = await API.post("/admin/seed-users");
      toast.success(res.data.message);
      fetchData();
    } catch { toast.error("Seeding failed"); }
    finally { setSeeding(false); }
  };

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, merchantRes] = await Promise.all([
        API.get("/admin/stats"),
        API.get("/admin/merchants/suspicious"),
      ]);
      setStats(statsRes.data);
      setMerchants(merchantRes.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const pieData = [
    { name: "Safe", value: (stats?.total_transactions || 0) - (stats?.fraud_count || 0) },
    { name: "Fraud", value: stats?.fraud_count || 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Admin Analytics</h2>
          <p className="text-gray-400 text-sm mt-1">System-wide fraud detection overview</p>
        </div>
        <button onClick={seedUsers} disabled={seeding}
          className="flex items-center gap-2 btn-primary text-sm">
          <Database className="w-4 h-4" />
          {seeding ? "Seeding 100 users..." : "Seed 100 Indian Users"}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Users" value={stats?.total_users || 0} icon={Users} color="primary" />
        <StatCard title="Total Transactions" value={stats?.total_transactions || 0} icon={CreditCard} color="primary" />
        <StatCard title="Fraud Detected" value={stats?.fraud_count || 0} icon={ShieldAlert} color="danger" />
        <StatCard title="Open Complaints" value={stats?.open_complaints || 0} icon={FileText} color="warning" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily fraud trend */}
        <div className="card lg:col-span-2">
          <h3 className="font-semibold text-gray-200 mb-4">Fraud Trend (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={stats?.daily_fraud || []}>
              <XAxis dataKey="date" stroke="#4b5563" tick={{ fill: "#9ca3af", fontSize: 11 }} />
              <YAxis stroke="#4b5563" tick={{ fill: "#9ca3af", fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#1e2130", border: "1px solid #374151", borderRadius: 8 }}
                labelStyle={{ color: "#e5e7eb" }} itemStyle={{ color: "#f87171" }} />
              <Line type="monotone" dataKey="count" stroke="#ef4444" strokeWidth={2} dot={{ fill: "#ef4444" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Pie chart */}
        <div className="card flex flex-col items-center">
          <h3 className="font-semibold text-gray-200 mb-4">Transaction Breakdown</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}>
                {pieData.map((_, i) => <Cell key={i} fill={i === 0 ? "#22c55e" : "#ef4444"} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "#1e2130", border: "1px solid #374151", borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex gap-4 text-xs text-gray-400 mt-2">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500 inline-block" />Safe</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" />Fraud</span>
          </div>
        </div>
      </div>

      {/* Suspicious merchants */}
      <div className="card">
        <h3 className="font-semibold text-gray-200 mb-4 flex items-center gap-2">
          <Store className="w-5 h-5 text-red-400" /> Most Suspicious Merchants
        </h3>
        {merchants.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">No suspicious merchant data yet.</p>
        ) : (
          <div className="space-y-3">
            {merchants.map((m, i) => (
              <div key={m.merchant} className="flex items-center gap-4 p-3 rounded-xl bg-dark-900">
                <span className="text-lg font-bold text-gray-600 w-6">#{i + 1}</span>
                <div className="flex-1">
                  <p className="font-medium text-gray-200">{m.merchant}</p>
                  <div className="w-full bg-gray-700 rounded-full h-1.5 mt-1">
                    <div className="bg-red-500 h-1.5 rounded-full transition-all"
                      style={{ width: `${Math.min((m.fraud_count / (merchants[0]?.fraud_count || 1)) * 100, 100)}%` }} />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-red-400">{m.fraud_count} frauds</p>                  <p className="text-xs text-gray-500">avg score: {m.avg_score}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fraud rate */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">Overall Fraud Rate</p>
            <p className="text-4xl font-bold text-white mt-1">{stats?.fraud_rate || 0}%</p>
          </div>
          <div className="w-24 h-24 rounded-full border-4 border-red-500/30 flex items-center justify-center">
            <TrendingUp className="w-8 h-8 text-red-400" />
          </div>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2 mt-4">
          <div className="bg-gradient-to-r from-green-500 to-red-500 h-2 rounded-full"
            style={{ width: `${Math.min(stats?.fraud_rate || 0, 100)}%` }} />
        </div>
      </div>
    </div>
  );
}
