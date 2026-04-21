import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard, CreditCard, ShieldAlert, FileText,
  BarChart3, LogOut, Shield, Users, Link, MessageSquare, Brain, Store
} from "lucide-react";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/transactions", icon: CreditCard, label: "Transactions" },
  { to: "/alerts", icon: ShieldAlert, label: "Fraud Alerts" },
  { to: "/behavior", icon: Brain, label: "Spending Profile" },
  { to: "/sms-parser", icon: MessageSquare, label: "SMS Parser" },
  { to: "/report-merchant", icon: Store, label: "Report Merchant" },
  { to: "/link-card", icon: Link, label: "Link Card" },
  { to: "/complaints", icon: FileText, label: "Complaints" },
];

const adminItems = [
  { to: "/admin", icon: BarChart3, label: "Analytics" },
  { to: "/admin/users", icon: Users, label: "Users" },
  { to: "/admin/complaints", icon: FileText, label: "All Complaints" },
];

export default function Sidebar({ alertCount = 0 }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-dark-900 border-r border-gray-800 flex flex-col z-40">
      {/* Logo */}
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-white text-lg leading-none">FraudShield</h1>
            <p className="text-xs text-gray-500 mt-0.5">AI Fraud Detection</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 mb-3">Main Menu</p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive ? "bg-primary-600/20 text-primary-400 border border-primary-500/30"
                         : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
              }`
            }>
            <Icon className="w-5 h-5" />
            <span>{label}</span>
            {label === "Fraud Alerts" && alertCount > 0 && (
              <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {alertCount}
              </span>
            )}
          </NavLink>
        ))}

        {user?.role === "admin" && (
          <>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 mt-6 mb-3">Admin</p>
            {adminItems.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive ? "bg-primary-600/20 text-primary-400 border border-primary-500/30"
                             : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
                  }`
                }>
                <Icon className="w-5 h-5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </>
        )}
      </nav>

      {/* User */}
      <div className="p-4 border-t border-gray-800">
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-dark-800 mb-2">
          <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-sm font-bold text-white">
            {user?.full_name?.[0] || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-200 truncate">{user?.full_name}</p>
            <p className="text-xs text-gray-500 truncate">{user?.role}</p>
          </div>
        </div>
        <button onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all">
          <LogOut className="w-5 h-5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
