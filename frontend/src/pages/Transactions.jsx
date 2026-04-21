import React, { useState, useEffect, useCallback } from "react";
import { Search, Filter } from "lucide-react";
import API from "../utils/api";
import TransactionRow from "../components/TransactionRow";

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [fraudOnly, setFraudOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get(`/transactions/?page=${page}&per_page=15&fraud_only=${fraudOnly}`);
      setTransactions(res.data.transactions || []);
      setTotal(res.data.total || 0);
      setPages(res.data.pages || 1);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [page, fraudOnly]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Transactions</h2>
          <p className="text-gray-400 text-sm mt-1">{total} total transactions</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => { setFraudOnly(!fraudOnly); setPage(1); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              fraudOnly ? "bg-red-500/20 text-red-400 border border-red-500/30" : "btn-ghost"
            }`}>
            <Filter className="w-4 h-4" />
            {fraudOnly ? "Showing Fraud Only" : "All Transactions"}
          </button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : transactions.length === 0 ? (
          <p className="text-gray-500 text-center py-12">No transactions found.</p>
        ) : (
          <div className="space-y-3">
            {transactions.map((tx) => (
              <TransactionRow key={tx.id} tx={tx} onUpdate={fetchTransactions} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}
              className="btn-ghost text-sm px-4 py-2 disabled:opacity-40">← Prev</button>
            <span className="text-gray-400 text-sm">Page {page} of {pages}</span>
            <button disabled={page === pages} onClick={() => setPage(page + 1)}
              className="btn-ghost text-sm px-4 py-2 disabled:opacity-40">Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}
