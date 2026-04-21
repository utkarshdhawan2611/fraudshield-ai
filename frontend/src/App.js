 import React, { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import InstallPrompt from "./components/InstallPrompt";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import FraudAlerts from "./pages/FraudAlerts";
import Complaints from "./pages/Complaints";
import AdminDashboard from "./pages/AdminDashboard";
import AdminComplaints from "./pages/AdminComplaints";
import AdminUsers from "./pages/AdminUsers";
import LinkCard from "./pages/LinkCard";
import SmsParser from "./pages/SmsParser";
import BehaviorProfile from "./pages/BehaviorProfile";
import ReportMerchant from "./pages/ReportMerchant";
import API from "./utils/api";

function ProtectedLayout() {
  const { user, loading } = useAuth();
  const [alertCount, setAlertCount] = useState(0);

  const fetchAlertCount = useCallback(async () => {
    try {
      const res = await API.get("/fraud/alerts/unread-count");
      setAlertCount(res.data.count || 0);
    } catch {}
  }, []);

  useEffect(() => {
    if (user) {
      fetchAlertCount();
      const interval = setInterval(fetchAlertCount, 30000);
      return () => clearInterval(interval);
    }
  }, [user, fetchAlertCount]);

  if (loading) return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen bg-dark-950">
      <Sidebar alertCount={alertCount} />
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}

function AdminRoute({ children }) {
  const { user } = useAuth();
  if (user?.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <InstallPrompt />
        <Toaster position="top-right" toastOptions={{
          style: { background: "#1e2130", color: "#e5e7eb", border: "1px solid #374151" },
          success: { iconTheme: { primary: "#22c55e", secondary: "#1e2130" } },
          error: { iconTheme: { primary: "#ef4444", secondary: "#1e2130" } },
        }} />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />          <Route element={<ProtectedLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/alerts" element={<FraudAlerts />} />
            <Route path="/complaints" element={<Complaints />} />
            <Route path="/link-card" element={<LinkCard />} />
            <Route path="/sms-parser" element={<SmsParser />} />
            <Route path="/behavior" element={<BehaviorProfile />} />
            <Route path="/report-merchant" element={<ReportMerchant />} />
            <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/complaints" element={<AdminRoute><AdminComplaints /></AdminRoute>} />
            <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
