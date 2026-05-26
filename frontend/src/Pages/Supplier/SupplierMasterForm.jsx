import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MASTER_SUPPLIERS_INIT } from "./data";

export function MasterPage() {
  const navigate = useNavigate();
  const [masterSuppliers, setMasterSuppliers] = useState(MASTER_SUPPLIERS_INIT);
  const [form, setForm] = useState({ name: "", gstin: "", contact: "", phone: "", email: "", address: "", city: "", state: "", country: "India" });

  const handleSave = () => {
    const newId = masterSuppliers.length ? Math.max(...masterSuppliers.map(s => s.id)) + 1 : 1;
    setMasterSuppliers([...masterSuppliers, { ...form, id: newId, created: new Date().toLocaleDateString("en-IN") }]);
    setForm({ name: "", gstin: "", contact: "", phone: "", email: "", address: "", city: "", state: "", country: "India" });
    alert("Supplier saved successfully");
  };

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <div className="flex items-center gap-3 pb-6 border-b mb-6">
        <button onClick={() => navigate("/hub")} className="px-4 py-2 rounded-xl border-2">← Back</button>
        <div>
          <div className="font-bold text-xl">Supplier Master</div>
          <div className="text-sm text-gray-500">Add and manage supplier profiles</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border p-6 mb-5">
        <div className="flex gap-2.5 mb-5 pb-3 border-b">
          <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center">🏢</div>
          <span className="font-bold">Supplier Information</span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="text-xs font-semibold">Supplier Name *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" />
          </div>
          <div><label>GSTIN</label><input type="text" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
          <div><label>Contact Person</label><input type="text" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
          <div><label>Phone</label><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
          <div><label>Email</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
          <div className="col-span-2"><label>Address</label><input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
          <div><label>City</label><input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
          <div><label>State</label><input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
          <div><label>Country</label><input type="text" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full px-3.5 py-2.5 border-2 rounded-lg" /></div>
        </div>
      </div>

      <div className="flex justify-end gap-3 mb-6">
        <button onClick={() => navigate("/hub")} className="px-7 py-2.5 border-2 rounded-xl">Cancel</button>
        <button onClick={handleSave} className="px-8 py-2.5 bg-emerald-600 text-white rounded-xl">✓ Save Supplier</button>
      </div>

      <div className="bg-white rounded-2xl border overflow-hidden">
        <div className="px-6 py-4 border-b">
          <span className="font-bold">Existing Suppliers</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>{["ID", "Supplier Name", "GSTIN", "Contact Person", "Phone", "City", "State"].map(h => <th key={h} className="text-left px-4 py-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {masterSuppliers.map(s => (
                <tr key={s.id} className="border-b hover:bg-emerald-50">
                  <td className="px-4 py-3 font-bold text-teal-700">#{s.id}</td>
                  <td className="px-4 py-3 font-semibold">{s.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{s.gstin}</td>
                  <td className="px-4 py-3">{s.contact}</td>
                  <td className="px-4 py-3">{s.phone}</td>
                  <td className="px-4 py-3">{s.city}</td>
                  <td className="px-4 py-3">{s.state}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}