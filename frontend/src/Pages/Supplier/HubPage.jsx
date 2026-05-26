import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { MASTER_SUPPLIERS_INIT } from "./data";

export function HubPage() {
  const navigate = useNavigate();
  const [masterSuppliers] = useState(MASTER_SUPPLIERS_INIT);

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <div className="flex items-center gap-3 pb-6 border-b mb-6">
        <button onClick={() => navigate("/")} className="px-4 py-2 rounded-xl border-2 hover:border-emerald-400">← Dashboard</button>
        <div>
          <div className="font-bold text-xl">Supplier Data Management</div>
          <div className="text-sm text-gray-500">Add and manage supplier information</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mb-8">
        <div onClick={() => navigate("/supplier-master")} className="bg-white rounded-2xl border-2 p-8 cursor-pointer hover:shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-teal-100 flex items-center justify-center text-2xl mb-5">🏢</div>
          <h3 className="font-bold text-xl mb-2">Supplier Master</h3>
          <p className="text-sm text-gray-500 mb-5">Manage supplier profiles — add contact details, GSTIN, addresses</p>
          <span className="text-teal-700 font-semibold">Open Master →</span>
        </div>
        <div onClick={() => navigate("/supplier-entry")} className="bg-white rounded-2xl border-2 p-8 cursor-pointer hover:shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center text-2xl mb-5">📝</div>
          <h3 className="font-bold text-xl mb-2">Monthly Supplier Entry</h3>
          <p className="text-sm text-gray-500 mb-5">Record monthly procurement data — purchases, payments, ageing</p>
          <span className="text-emerald-700 font-semibold">New Entry →</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border overflow-hidden">
        <div className="px-6 py-4 border-b">
          <span className="font-bold">Recent Supplier Master Records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>{["ID", "Supplier Name", "GSTIN", "Contact Person", "City", "State", "Created"].map(h => <th key={h} className="text-left px-4 py-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {masterSuppliers.map(s => (
                <tr key={s.id} className="border-b hover:bg-emerald-50">
                  <td className="px-4 py-3 font-bold text-teal-700">#{s.id}</td>
                  <td className="px-4 py-3 font-semibold">{s.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{s.gstin}</td>
                  <td className="px-4 py-3">{s.contact}</td>
                  <td className="px-4 py-3">{s.city}</td>
                  <td className="px-4 py-3">{s.state}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{s.created}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}