import React, { useState, useEffect, useCallback } from "react";
import { CreditCard, ShieldAlert, TrendingUp, Activity } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { format } from "date-fns";
import API from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../hooks/useSocket";
import StatCard from "../components/StatCard";
import FraudScoreGauge from "../components/FraudScoreGauge";
import TransactionRow from "../components/TransactionRow";
import AlertBanner from "../components/AlertBanner";
import toast from "react-hot-toast";

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [liveAlert, setLiveAlert] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, txRes] = await Promise.all([
        API.get("/transactions/stats"),
        API.get("/transactions/?per_page=5"),
      ]);
      setStats(statsRes.data);
      setTransactions(txRes.data.transactions || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Auto-refresh every 30s
  useEffect(() => {
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleFraudAlert = useCallback((data) => {
    setLiveAlert(data.alert);
    toast.error(`🚨 Fraud detected! ${data.alert?.message?.slice(0, 60)}...`, { duration: 6000 });
    fetchData();
  }, [fetchData]);

  useSocket(user?.id, handleFraudAlert);

  // Build chart data from transactions
  const chartData = transactions.slice().reverse().map((tx) => ({
    time: tx.timestamp ? format(new Date(tx.timestamp), "HH:mm") : "",
    amount: tx.amount,
    score: tx.fraud_score,
  }));

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Dashboard</h2>
        <p className="text-gray-400 text-sm mt-1">Welcome back, {user?.full_name} — here's your fraud overview</p>
      </div>

      {liveAlert && (
        <AlertBanner alert={liveAlert} onDismiss={() => setLiveAlert(null)} />
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Transactions" value={stats?.total_transactions || 0}
          icon={CreditCard} color="primary" />
        <StatCard title="Fraud Detected" value={stats?.fraud_count || 0}
          icon={ShieldAlert} color="danger" />
        <StatCard title="Safe Transactions" value={stats?.safe_count || 0}
          icon={Activity} color="success" />
        <StatCard title="Avg Risk Score" value={`${stats?.avg_fraud_score || 0}%`}
          icon={TrendingUp} color="warning" />      </div>

      {/* Charts + Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h3 className="font-semibold text-gray-200 mb-4">Transaction Activity</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="amountGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="time" stroke="#4b5563" tick={{ fill: "#9ca3af", fontSize: 11 }} />
              <YAxis stroke="#4b5563" tick={{ fill: "#9ca3af", fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#1e2130", border: "1px solid #374151", borderRadius: 8 }}
                labelStyle={{ color: "#e5e7eb" }} itemStyle={{ color: "#93c5fd" }}
                formatter={(value) => [`₹${value}`, "Amount"]} />
              <Area type="monotone" dataKey="amount" stroke="#3b82f6" fill="url(#amountGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card flex flex-col items-center justify-center">
          <h3 className="font-semibold text-gray-200 mb-4">Current Risk Score</h3>
          <FraudScoreGauge score={stats?.avg_fraud_score || 0} size={160} />
          <p className="text-xs text-gray-500 mt-4 text-center">
            Based on your last {stats?.total_transactions || 0} transactions
          </p>
        </div>
      </div>

      {/* Fraud Score Bar Chart */}
      <div className="card">
        <h3 className="font-semibold text-gray-200 mb-4">Fraud Risk per Transaction</h3>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={chartData}>
            <XAxis dataKey="time" stroke="#4b5563" tick={{ fill: "#9ca3af", fontSize: 11 }} />
            <YAxis domain={[0, 100]} stroke="#4b5563" tick={{ fill: "#9ca3af", fontSize: 11 }} />
            <Tooltip contentStyle={{ background: "#1e2130", border: "1px solid #374151", borderRadius: 8 }}
              labelStyle={{ color: "#e5e7eb" }} />
            <Bar dataKey="score" fill="#ef4444" radius={[4, 4, 0, 0]} opacity={0.8} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Transactions */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-200">Recent Transactions</h3>
          <a href="/transactions" className="text-sm text-primary-400 hover:text-primary-300">View all →</a>
        </div>
        <div className="space-y-3">
          {transactions.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-8">
              No transactions yet. The system will automatically fetch transactions every 30 seconds.
            </p>
          ) : (
            transactions.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} onUpdate={fetchData} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
