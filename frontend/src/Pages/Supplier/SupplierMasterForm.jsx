import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Layout from '../../components/layout/Layout';
import { useAuth } from '../../context/AuthContext';

const BaseUrl = 'http://localhost:5000/api';

// --- Professional SVG Icons ---
const IconArrowLeft = () => (
  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

const IconBuilding = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

const IconCheck = () => (
  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

// --- Reusable Input Class ---
const inputClass = "w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-teal-500 focus:border-teal-500 transition-all shadow-sm";
const labelClass = "text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block";

export function MasterPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const companyId = user?.company_id ?? 1;
  const [form, setForm] = useState({ company_id: companyId, supplier_name: "", gstin: "", contact_person: "", phone: "", email: "", address: "", city: "", state: "", country: "India" });

  const handleSave = async () => {
    if (!form.supplier_name) return; // Basic validation
    try {
      const payload = { ...form, company_id: companyId };
      const res = await axios.post(`${BaseUrl}/supplier-master`, payload);
      if (res?.data?.success) {
        setForm({ company_id: companyId, supplier_name: "", gstin: "", contact_person: "", phone: "", email: "", address: "", city: "", state: "", country: "India" });
        navigate("/hub");
      }
    } catch (err) {
      console.error('Save failed', err);
    }
  };

  return (
    <Layout title="Supplier Master">
      <div className="bg-gray-50/50 max-w-screen-xl mx-auto">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200 mb-8">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate("/hub")} 
            className="flex items-center text-sm font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 px-4 py-2.5 rounded-xl transition-colors shadow-sm"
          >
            <IconArrowLeft /> Back
          </button>
          <div>
            <div className="text-xl font-bold text-gray-900 tracking-tight">Supplier Master</div>
            <div className="text-sm text-gray-500 mt-0.5">Add and manage supplier profiles</div>
          </div>
        </div>
      </div>

      {/* Form Section */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 md:p-8 mb-6 shadow-sm">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <IconBuilding />
          </div>
          <span className="font-bold text-gray-900">Supplier Information</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          <div className="md:col-span-2">
            <label className={labelClass}>Supplier Name *</label>
            <input type="text" placeholder="Enter official supplier name" value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>GSTIN</label>
            <input type="text" placeholder="22AAAAA0000A1Z5" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Contact Person</label>
            <input type="text" placeholder="Primary contact name" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Phone</label>
            <input type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input type="email" placeholder="contact@supplier.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Address</label>
            <input type="text" placeholder="Street address, landmark" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>City</label>
            <input type="text" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>State</label>
            <input type="text" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Country</label>
            <input type="text" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={inputClass} />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col md:flex-row items-center justify-end gap-4 mb-8">
        <button onClick={() => navigate("/hub")} className="w-full md:w-auto text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 px-7 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">Cancel</button>
        <button onClick={handleSave} className="w-full md:w-auto bg-teal-600 text-white hover:bg-teal-700 px-8 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm flex items-center justify-center">
          <IconCheck /> Save Supplier
        </button>
      </div>
      </div>
    </Layout>
  );
}

export default MasterPage;