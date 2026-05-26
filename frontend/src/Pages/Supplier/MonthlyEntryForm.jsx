import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MASTER_SUPPLIERS_INIT } from "./data";

function TransactionBlock({ idx, onRemove }) {
  return (
    <div className="bg-gray-50 border-2 rounded-xl p-5 mb-3.5">
      <div className="flex justify-between mb-4">
        <span className="font-bold text-emerald-700"> Transaction {idx + 1}</span>
        {idx > 0 && <button onClick={onRemove} className="w-8 h-8 rounded-lg bg-red-100 text-red-500">✕</button>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label>Supplier *</label>
          <select className="w-full px-3.5 py-2.5 border-2 rounded-lg">
            <option value="">Select supplier from master</option>
            {MASTER_SUPPLIERS_INIT.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div><label>Purchase Value (₹)</label><input type="number" className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
        <div><label>Invoice Date</label><input type="date" className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
        <div><label>Paid Amount (₹)</label><input type="number" className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
        <div><label>Payment Date</label><input type="date" className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
        <div><label>Outstanding Amount (₹)</label><input type="number" className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
      </div>
    </div>
  );
}

export function EntryPage() {
  const navigate = useNavigate();
  const [txns, setTxns] = useState([0]);

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <div className="flex items-center gap-3 pb-6 border-b mb-6">
        <button onClick={() => navigate("/hub")} className="px-4 py-2 rounded-xl border-2">← Back</button>
        <div>
          <div className="font-bold text-xl">Monthly Supplier Entry</div>
          <div className="text-sm text-gray-500">Record procurement data for the period</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border p-6 mb-5">
        <div className="flex gap-2.5 mb-5 pb-3 border-b">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">📅</div>
          <span className="font-bold">Entry Period</span>
        </div>
        <div className="grid grid-cols-2 gap-4 max-w-sm">
          <div>
            <label>Month *</label>
            <select className="w-full px-3.5 py-2.5 border-2 rounded-lg">
              {["January", "February", "March", "April", "May", "June"].map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label>Year *</label>
            <select className="w-full px-3.5 py-2.5 border-2 rounded-lg">
              {[2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border p-6 mb-5">
        <div className="flex gap-2.5 mb-5 pb-3 border-b">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">🚚</div>
          <span className="font-bold">Supplier Transactions</span>
        </div>
        {txns.map(idx => <TransactionBlock key={idx} idx={idx} onRemove={() => setTxns(txns.filter(i => i !== idx))} />)}
        <button onClick={() => setTxns([...txns, Math.max(...txns) + 1])} className="w-full py-3.5 border-2 border-dashed border-emerald-300 rounded-xl bg-emerald-50 text-emerald-700 font-semibold">
          + Add Transaction
        </button>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={() => navigate("/hub")} className="px-7 py-2.5 border-2 rounded-xl">Cancel</button>
        <button onClick={() => { alert("Entry saved"); navigate("/hub"); }} className="px-8 py-2.5 bg-emerald-600 text-white rounded-xl">✓ Save Entry</button>
      </div>
    </div>
  );
}