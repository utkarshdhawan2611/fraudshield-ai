import React, { useState, useEffect } from "react";
import { CreditCard, Lock, CheckCircle, Building2, Shield } from "lucide-react";
import API from "../utils/api";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const NETWORKS = {
  "4": { name: "Visa", color: "text-blue-400", bg: "bg-blue-500/10" },
  "5": { name: "Mastercard", color: "text-orange-400", bg: "bg-orange-500/10" },
  "6": { name: "RuPay", color: "text-green-400", bg: "bg-green-500/10" },
  "3": { name: "Amex", color: "text-purple-400", bg: "bg-purple-500/10" },
};

function formatCardNumber(value) {
  return value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, "").slice(0, 6);
  if (digits.length >= 3) return digits.slice(0, 2) + "/" + digits.slice(2);
  return digits;
}

export default function LinkCard() {
  const [banks, setBanks] = useState([]);
  const [linked, setLinked] = useState(null);
  const [form, setForm] = useState({ card_number: "", cvv: "", expiry: "", card_holder_name: "", bank_name: "" });
  const [loading, setLoading] = useState(false);
  const [showCvv, setShowCvv] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    API.get("/cards/banks").then(r => setBanks(r.data));
    API.get("/cards/my-card").then(r => { if (r.data.linked) setLinked(r.data); });
  }, []);

  const detectedNetwork = NETWORKS[form.card_number.replace(/\s/g, "")[0]] || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, expiry: form.expiry };
      const res = await API.post("/cards/link", payload);
      toast.success(res.data.message);
      setLinked({
        linked: true,
        card_last4: res.data.card_last4,
        card_network: res.data.card_network,
        bank_name: res.data.bank_name,
        card_holder_name: form.card_holder_name,
        card_expiry: form.expiry,
      });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to link card");
    } finally {
      setLoading(false);
    }
  };

  if (linked) {
    const net = Object.values(NETWORKS).find(n => n.name === linked.card_network) || NETWORKS["4"];
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Linked Card</h2>
          <p className="text-gray-400 text-sm mt-1">Your credit card is connected and being monitored</p>
        </div>

        {/* Card visual */}
        <div className="relative h-48 rounded-2xl p-6 overflow-hidden bg-gradient-to-br from-primary-700 to-blue-900 border border-primary-500/30">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
          <div className="relative z-10 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                <div className="w-8 h-6 bg-yellow-400/80 rounded-sm" />
                <div className="w-8 h-6 bg-yellow-400/40 rounded-sm -ml-3" />
              </div>
              <span className={`text-sm font-bold ${net.color}`}>{linked.card_network}</span>
            </div>
            <div>
              <p className="text-white/60 text-xs mb-1 tracking-widest">CARD NUMBER</p>
              <p className="text-white font-mono text-lg tracking-widest">
                •••• •••• •••• {linked.card_last4}
              </p>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-white/60 text-xs">CARD HOLDER</p>
                <p className="text-white font-medium text-sm">{linked.card_holder_name}</p>
              </div>
              <div className="text-right">
                <p className="text-white/60 text-xs">EXPIRES</p>
                <p className="text-white font-medium text-sm">{linked.card_expiry}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card border-green-500/30 bg-green-500/5">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0" />
            <div>
              <p className="font-semibold text-green-300">Card Linked & Monitored</p>
              <p className="text-sm text-gray-400 mt-0.5">
                {linked.bank_name} — {linked.card_network} ending in {linked.card_last4}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                All transactions on this card are being monitored by our AI fraud detection system in real time.
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => setLinked(null)} className="btn-ghost text-sm">Update Card</button>
          <button onClick={() => navigate("/dashboard")} className="btn-primary text-sm">Go to Dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Link Your Credit Card</h2>
        <p className="text-gray-400 text-sm mt-1">Connect your Indian bank credit card for fraud monitoring</p>
      </div>

      {/* Security notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
        <Shield className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-blue-300">Bank-grade security</p>
          <p className="text-gray-400 mt-0.5">
            Your card number is validated using the Luhn algorithm and only the last 4 digits are stored.
            CVV is never saved. This simulates the RBI-compliant card tokenisation framework.
          </p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Bank selection */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
              <Building2 className="w-4 h-4" /> Select Your Bank
            </label>
            <select required className="input-field" value={form.bank_name}
              onChange={e => setForm({ ...form, bank_name: e.target.value })}>
              <option value="">-- Select Indian Bank --</option>
              {banks.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          {/* Card number */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
              <CreditCard className="w-4 h-4" /> Card Number
            </label>
            <div className="relative">
              <input type="text" required placeholder="1234 5678 9012 3456"
                className="input-field pr-24" maxLength={19}
                value={form.card_number}
                onChange={e => setForm({ ...form, card_number: formatCardNumber(e.target.value) })} />
              {detectedNetwork && (
                <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold px-2 py-1 rounded-lg ${detectedNetwork.bg} ${detectedNetwork.color}`}>
                  {detectedNetwork.name}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">Supports Visa, Mastercard, RuPay, Amex</p>
          </div>

          {/* Holder name */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Card Holder Name</label>
            <input type="text" required placeholder="As printed on card"
              className="input-field" value={form.card_holder_name}
              onChange={e => setForm({ ...form, card_holder_name: e.target.value.toUpperCase() })} />
          </div>

          {/* Expiry + CVV */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Expiry Date</label>
              <input type="text" required placeholder="MM/YYYY"
                className="input-field" maxLength={7}
                value={form.expiry}
                onChange={e => setForm({ ...form, expiry: formatExpiry(e.target.value) })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" /> CVV
              </label>
              <div className="relative">
                <input type={showCvv ? "text" : "password"} required placeholder="•••"
                  className="input-field pr-16" maxLength={4}
                  value={form.cvv}
                  onChange={e => setForm({ ...form, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
                <button type="button" onClick={() => setShowCvv(!showCvv)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-300">
                  {showCvv ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? "Verifying & Linking..." : "Link Card for Fraud Monitoring"}
          </button>
        </form>
      </div>

      <p className="text-xs text-gray-600 text-center">
        This is a simulated academic system. No real transactions are processed.
        Card data is handled per RBI tokenisation guidelines (Card-on-File Tokenisation).
      </p>
    </div>
  );
}
