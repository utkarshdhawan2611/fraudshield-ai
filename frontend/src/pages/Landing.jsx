import React from "react";
import { Link } from "react-router-dom";
import { Shield, Zap, BarChart3, Bell, Lock, Globe } from "lucide-react";

const features = [
  { icon: Zap, title: "Real-Time Detection", desc: "ML-powered fraud detection on every transaction in milliseconds." },
  { icon: Bell, title: "Instant Alerts", desc: "Get notified immediately when suspicious activity is detected." },
  { icon: BarChart3, title: "Analytics Dashboard", desc: "Comprehensive fraud analytics with interactive charts and heatmaps." },
  { icon: Lock, title: "Secure Portal", desc: "JWT authentication with role-based access control." },
  { icon: Globe, title: "Location Intelligence", desc: "Geographic fraud detection flags unusual location patterns." },
  { icon: Shield, title: "Case Management", desc: "Submit and track fraud complaints with full investigation workflow." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-dark-950">
      {/* Nav */}
      <nav className="border-b border-gray-800 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-white">FraudShield</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-gray-400 hover:text-white text-sm font-medium transition-colors">Sign In</Link>
          <Link to="/register" className="btn-primary text-sm">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-8 py-24 text-center">
        <div className="inline-flex items-center gap-2 bg-primary-600/10 border border-primary-500/30 text-primary-400 text-sm font-medium px-4 py-2 rounded-full mb-8">
          <Zap className="w-4 h-4" /> AI-Powered Fraud Detection
        </div>
        <h1 className="text-6xl font-extrabold text-white leading-tight mb-6">
          Protect Every<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-blue-300">
            Transaction
          </span>
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
          Real-time credit card fraud detection powered by machine learning.
          Monitor transactions, get instant alerts, and manage fraud cases — all in one portal.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Link to="/register" className="btn-primary text-base px-8 py-3">Start Monitoring Free</Link>
          <Link to="/login" className="btn-ghost text-base px-8 py-3">Sign In</Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto mt-20">
          {[["99.2%", "Detection Accuracy"], ["< 50ms", "Response Time"], ["RBI Compliant", "Card Tokenisation"]].map(([val, label]) => (
            <div key={label} className="text-center">
              <p className="text-3xl font-bold text-primary-400">{val}</p>
              <p className="text-sm text-gray-500 mt-1">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-8 py-16">
        <h2 className="text-3xl font-bold text-white text-center mb-12">Everything You Need</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card hover:border-primary-500/30 transition-all group">
              <div className="w-12 h-12 bg-primary-600/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary-600/30 transition-all">
                <Icon className="w-6 h-6 text-primary-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-gray-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-8 py-16 text-center">
        <div className="card border-primary-500/30 bg-gradient-to-br from-primary-600/10 to-blue-600/5">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to secure your transactions?</h2>
          <p className="text-gray-400 mb-8">Join thousands of users protecting their finances with AI.</p>
          <Link to="/register" className="btn-primary text-base px-10 py-3">Create Free Account</Link>
        </div>
      </section>

      <footer className="border-t border-gray-800 px-8 py-6 text-center text-sm text-gray-600">
        © 2024 FraudShield — AI-Powered Credit Card Fraud Detection Portal
      </footer>
    </div>
  );
}
