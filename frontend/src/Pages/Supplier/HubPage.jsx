import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import Layout from '../../components/layout/Layout';
import { useAuth } from '../../context/AuthContext';

const BaseUrl = import.meta.env.VITE_API_URL;

// --- Professional SVG Icons (Replacing Emojis) ---
const IconArrowLeft = () => (
  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

const IconBuilding = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

const IconClipboard = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
  </svg>
);

const IconChevronRight = () => (
  <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

const IconTable = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

// --- Main Hub Component ---
export function HubPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const companyId = user?.company_id ?? user?.companyId ?? null;
  const [masterSuppliers, setMasterSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSuppliers = async () => {
      if (!companyId) {
        setMasterSuppliers([]);
        setError("Company not found for the current user.");
        return;
      }

      try {
        setLoading(true);
        setError("");
        const res = await axios.get(`${BaseUrl}/supplier-master/company/${companyId}`);

        if (res?.data?.success) {
          const rows = (res.data.data || []).map((supplier) => ({
            id: supplier.supplier_id || supplier.id,
            supplier_name: supplier.supplier_name,
            gstin: supplier.gstin,
            contact_person: supplier.contact_person,
            city: supplier.city,
            state: supplier.state,
            created: supplier.created_at ? new Date(supplier.created_at).toLocaleDateString() : "-",
          }));

          setMasterSuppliers(rows);
        } else {
          setMasterSuppliers([]);
          setError(res?.data?.message || "Failed to load suppliers.");
        }
      } catch (err) {
        console.error("Error loading suppliers:", err);
        setMasterSuppliers([]);
        setError(err?.response?.data?.message || "Failed to load suppliers.");
      } finally {
        setLoading(false);
      }
    };

    loadSuppliers();
  }, [companyId]);

  return (
    <Layout title="Supplier Hub">
      <div className="bg-gray-50/50 max-w-screen-xl mx-auto">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200 mb-8">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate("/")} 
            className="flex items-center text-sm font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 px-4 py-2.5 rounded-xl transition-colors shadow-sm"
          >
            <IconArrowLeft /> Dashboard
          </button>
          <div>
            <div className="text-xl font-bold text-gray-900 tracking-tight">Supplier Data Management</div>
            <div className="text-sm text-gray-500 mt-0.5">Add and manage supplier information</div>
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
        <div 
          onClick={() => navigate("/supplier-master")} 
          className="bg-white rounded-2xl border border-gray-100 p-8 cursor-pointer hover:shadow-lg hover:border-gray-200 transition-all duration-200 group shadow-sm"
        >
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-5 group-hover:bg-teal-100 transition-colors">
            <IconBuilding />
          </div>
          <h3 className="font-bold text-lg text-gray-900 mb-2">Supplier Master</h3>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">Manage supplier profiles — add contact details, GSTIN, addresses</p>
          <span className="text-teal-600 font-semibold text-sm flex items-center gap-1">
            Open Master <IconChevronRight />
          </span>
        </div>

        <div 
          onClick={() => navigate("/supplier-entry")} 
          className="bg-white rounded-2xl border border-gray-100 p-8 cursor-pointer hover:shadow-lg hover:border-gray-200 transition-all duration-200 group shadow-sm"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-5 group-hover:bg-emerald-100 transition-colors">
            <IconClipboard />
          </div>
          <h3 className="font-bold text-lg text-gray-900 mb-2">Monthly Supplier Entry</h3>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">Record monthly procurement data — purchases, payments, ageing</p>
          <span className="text-emerald-600 font-semibold text-sm flex items-center gap-1">
            New Entry <IconChevronRight />
          </span>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
          <IconTable />
          <span className="font-bold text-gray-900">Recent Supplier Master Records</span>
        </div>
        {error && (
          <div className="px-6 py-4 text-sm font-medium text-red-600 bg-red-50 border-b border-red-100">
            {error}
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 border-b border-gray-100">
              <tr>
                {["ID", "Supplier Name", "GSTIN", "Contact Person", "City", "State", "Created"].map(h => (
                  <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td className="px-6 py-6 text-gray-500" colSpan={7}>Loading suppliers...</td>
                </tr>
              ) : masterSuppliers.length === 0 ? (
                <tr>
                  <td className="px-6 py-6 text-gray-500" colSpan={7}>No suppliers found for this company.</td>
                </tr>
              ) : masterSuppliers.map(s => (
                <tr key={s.id} className="hover:bg-gray-50 transition-colors cursor-pointer">
                  <td className="px-6 py-4 font-bold text-teal-600">#{s.id}</td>
                  <td className="px-6 py-4 font-semibold text-gray-900">{s.supplier_name}</td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">{s.gstin}</span>
                  </td>
                  <td className="px-6 py-4 text-gray-700">{s.contact_person}</td>
                  <td className="px-6 py-4 text-gray-700">{s.city}</td>
                  <td className="px-6 py-4 text-gray-700">{s.state}</td>
                  <td className="px-6 py-4 text-xs text-gray-500 font-medium">{s.created}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </Layout>
  );
}

export default HubPage;