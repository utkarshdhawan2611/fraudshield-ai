import React, { useState, useEffect } from "react";
import { Brain, TrendingUp, AlertTriangle, ShoppingBag } from "lucide-react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
         BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";
import API from "../utils/api";
import FraudScoreGauge from "../components/FraudScoreGauge";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({length: 24}, (_, i) => `${i}:00`);

export default function BehaviorProfile() {
  const [profile, setProfile] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get("/behavior/profile"),
      API.get("/behavior/anomalies"),
    ]).then(([p, a]) => {
      setProfile(p.data);
      setAnomalies(a.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!profile || profile.message) return (
    <div className="card text-center py-16">
      <Brain className="w-12 h-12 text-gray-600 mx-auto mb-4" />
      <p className="text-gray-400">No transaction history yet to build a behavioral profile.</p>
    </div>
  );

  const categoryData = Object.entries(profile.by_category || {}).map(([name, value]) => ({ name, value }));
  const dayData = (profile.by_day || []).map((v, i) => ({ day: DAYS[i], amount: v }));
  const hourData = (profile.by_hour || [])
    .map((v, i) => ({ hour: `${i}h`, count: v }))
    .filter(d => d.count > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6 text-primary-400" /> Behavioral Spending Profile
        </h2>
        <p className="text-gray-400 text-sm mt-1">AI-powered analysis of your spending patterns</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Avg Transaction", value: `₹${profile.avg_transaction?.toLocaleString("en-IN")}` },
          { label: "Total Spent", value: `₹${profile.total_spent?.toLocaleString("en-IN")}` },
          { label: "Total Transactions", value: profile.transaction_count },
          { label: "Fraud Detected", value: profile.fraud_count, danger: true },
        ].map(s => (
          <div key={s.label} className="card">
            <p className="text-xs text-gray-400">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.danger ? "text-red-400" : "text-white"}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Spending change */}
      {profile.spending_change_pct !== 0 && (
        <div className={`card border ${profile.spending_change_pct > 20 ? "border-red-500/30 bg-red-500/5" : "border-green-500/30 bg-green-500/5"}`}>
          <div className="flex items-center gap-3">
            <TrendingUp className={`w-5 h-5 ${profile.spending_change_pct > 20 ? "text-red-400" : "text-green-400"}`} />
            <p className="text-sm text-gray-300">
              Your spending this week is{" "}
              <span className={`font-bold ${profile.spending_change_pct > 0 ? "text-red-400" : "text-green-400"}`}>
                {profile.spending_change_pct > 0 ? "+" : ""}{profile.spending_change_pct}%
              </span>{" "}
              compared to last week
              {profile.spending_change_pct > 20 && " — unusual spike detected"}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category breakdown */}
        <div className="card">
          <h3 className="font-semibold text-gray-200 mb-4 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-primary-400" /> Spending by Category
          </h3>
          <div className="space-y-3">
            {categoryData.slice(0, 6).map(({ name, value }) => {
              const pct = Math.round((value / profile.total_spent) * 100);
              return (
                <div key={name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-300 capitalize">{name.replace("_", " ")}</span>
                    <span className="text-gray-400">₹{value.toLocaleString("en-IN")} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-gray-700 rounded-full h-1.5">
                    <div className="bg-primary-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weekly pattern */}
        <div className="card">
          <h3 className="font-semibold text-gray-200 mb-4">Weekly Spending Pattern</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={dayData}>
              <XAxis dataKey="day" stroke="#4b5563" tick={{ fill: "#9ca3af", fontSize: 11 }} />
              <YAxis stroke="#4b5563" tick={{ fill: "#9ca3af", fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "#1e2130", border: "1px solid #374151", borderRadius: 8 }}
                formatter={(v) => [`₹${v.toLocaleString("en-IN")}`, "Spent"]} />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                {dayData.map((_, i) => (
                  <Cell key={i} fill={i >= 5 ? "#f59e0b" : "#3b82f6"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="text-xs text-gray-500 mt-2 text-center">Yellow = Weekend</p>
        </div>
      </div>

      {/* Top merchants */}
      <div className="card">
        <h3 className="font-semibold text-gray-200 mb-4">Top Merchants</h3>
        <div className="space-y-3">
          {(profile.top_merchants || []).map((m, i) => (
            <div key={m.merchant} className="flex items-center gap-3 p-3 rounded-xl bg-dark-900">
              <span className="text-gray-600 font-bold w-5">#{i + 1}</span>
              <span className="flex-1 text-gray-200 text-sm">{m.merchant}</span>
              <span className="text-primary-400 font-semibold text-sm">₹{m.total.toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Anomalies */}
      {anomalies.length > 0 && (
        <div className="card border-yellow-500/20">
          <h3 className="font-semibold text-gray-200 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-400" /> Detected Anomalies
          </h3>
          <div className="space-y-3">
            {anomalies.map((a, i) => (
              <div key={i} className="p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-gray-200 text-sm">{a.transaction.merchant_name}</p>
                    <p className="text-primary-400 font-bold text-sm">₹{a.transaction.amount?.toLocaleString("en-IN")}</p>
                    <ul className="mt-2 space-y-1">
                      {a.reasons.map((r, j) => (
                        <li key={j} className="text-xs text-yellow-300 flex items-center gap-1">
                          <span>⚠</span> {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <FraudScoreGauge score={a.anomaly_score} size={70} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
