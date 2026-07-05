import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Layout from '../../components/layout/Layout';
import { useAuth } from '../../context/AuthContext';

const BaseUrl = import.meta.env.VITE_API_URl;

// --- Professional SVG Icons ---
const IconArrowLeft = () => (
  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
);
const IconCalendar = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
);
const IconTruck = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 17h8M8 17a2 2 0 11-4 0 2 2 0 014 0zm8 0a2 2 0 11-4 0 2 2 0 014 0zM3 7h12l2 4m0 0H3m14 0v4M3 7v10m0 0h2m12-6v6" /></svg>
);
const IconBarChart = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
);
const IconTrendingDown = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" /></svg>
);
const IconShield = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
);
const IconPlus = () => (
  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
);
const IconX = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
);
const IconCheck = () => (
  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
);
const IconExternalLink = () => (
  <svg className="w-3.5 h-3.5 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
);
const IconPackage = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
);

// --- Reusable Input Classes ---
const inputClass = "w-full px-4 py-2.5 border border-gray-300 rounded-xl bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-emerald-500 focus:border-emerald-500 transition-all shadow-sm";
const labelClass = "text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block";

// --- Toggle Switch Component ---
function ToggleSwitch({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between py-2 cursor-pointer group">
      <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900 transition-colors">{label}</span>
      <div className="relative">
        <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
        <div className={`w-10 h-5 rounded-full transition-colors ${checked ? 'bg-emerald-500' : 'bg-gray-300'}`}></div>
        <div className={`absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-transform shadow-sm ${checked ? 'transform translate-x-5' : ''}`}></div>
      </div>
    </label>
  );
}

// --- Raw Material Selection Component ---
function RawMaterialSelector({ supplierId, selectedMaterials, onMaterialsChange }) {
  const [allRawMaterials, setAllRawMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAllRawMaterials = async () => {
      setLoading(true);
      setError("");
      
      try {
        const res = await axios.get(`${BaseUrl}/raw-materials`);
        
        if (res?.data?.success) {
          setAllRawMaterials(res.data.data || []);
        } else {
          setError(res?.data?.message || 'Failed to load raw materials');
          setAllRawMaterials([]);
        }
      } catch (err) {
        console.error('Error fetching raw materials:', err);
        setError('Failed to load raw materials');
        setAllRawMaterials([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAllRawMaterials();
  }, []); // Only fetch once when component mounts

  const toggleMaterial = (material) => {
    const exists = selectedMaterials.find(m => m.raw_material_id === material.raw_material_id);
    
    if (exists) {
      onMaterialsChange(selectedMaterials.filter(m => m.raw_material_id !== material.raw_material_id));
    } else {
      onMaterialsChange([...selectedMaterials, { 
        raw_material_id: material.raw_material_id, 
        quantity: 0,
        raw_material_name: material.raw_material_name,
        hsn_code: material.hsn_code
      }]);
    }
  };

  const updateQuantity = (materialId, quantity) => {
    onMaterialsChange(selectedMaterials.map(m => 
      m.raw_material_id === materialId ? { ...m, quantity: parseFloat(quantity) || 0 } : m
    ));
  };

  // If no supplier is selected, show a message
  if (!supplierId || supplierId === "") {
    return (
      <div className="mt-4 pt-4 border-t border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <IconPackage />
          <span className="text-sm font-semibold text-gray-700">Raw Materials</span>
        </div>
        <p className="text-sm text-gray-400 italic">Please select a supplier first to add raw materials.</p>
      </div>
    );
  }

  return (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <div className="flex items-center gap-2 mb-3">
        <IconPackage />
        <span className="text-sm font-semibold text-gray-700">Raw Materials</span>
        {loading && <span className="text-xs text-gray-400 ml-2">Loading...</span>}
        {error && <span className="text-xs text-red-500 ml-2">{error}</span>}
      </div>

      {allRawMaterials.length === 0 && !loading && (
        <p className="text-sm text-gray-400 italic">No raw materials available in the system.</p>
      )}

      <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
        {allRawMaterials.map((material) => {
          const selected = selectedMaterials.find(m => m.raw_material_id === material.raw_material_id);
          return (
            <div key={material.raw_material_id} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3 hover:bg-gray-100 transition-colors">
              <input
                type="checkbox"
                checked={!!selected}
                onChange={() => toggleMaterial(material)}
                className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
              />
              <div className="flex-1">
                <span className="text-sm font-medium text-gray-800">{material.raw_material_name}</span>
                {material.hsn_code && (
                  <span className="text-xs text-gray-400 ml-2">HSN: {material.hsn_code}</span>
                )}
              </div>
              {selected && (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-500">Qty:</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={selected.quantity}
                    onChange={(e) => updateQuantity(material.raw_material_id, e.target.value)}
                    className="w-20 px-2 py-1 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Transaction Block Component ---
function TransactionBlock({ idx, onRemove, data, setData, suppliers }) {
  const handleChange = (field, value) => {
    setData({ ...data, [field]: value });
  };
  
  const handleRawMaterialsChange = (materials) => {
    setData({ ...data, raw_materials: materials });
  };

  // Handle supplier selection
  const handleSupplierChange = (e) => {
    const value = e.target.value;
    // Store as string for display, but we'll convert to number in payload
    setData({ 
      ...data, 
      supplierId: value,
      raw_materials: [] // Reset raw materials when supplier changes
    });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4 shadow-sm hover:border-gray-300 transition-colors">
      <div className="flex justify-between items-center mb-5">
        <span className="text-sm font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs font-bold">
            {idx + 1}
          </span>
          Supplier {idx + 1}
        </span>
        {idx > 0 && (
          <button onClick={onRemove} className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors" title="Remove transaction">
            <IconX />
          </button>
        )}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4 mb-5">
        <div className="md:col-span-2">
          <label className={labelClass}>Supplier Name</label>
          <select 
            className={inputClass} 
            value={data.supplierId || ""} 
            onChange={handleSupplierChange}
          >
            <option value="">Select supplier from master</option>
            {suppliers.map(s => (
              <option key={s.id} value={String(s.id)}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>Purchase Value (₹)</label>
          <input 
            type="number" 
            placeholder="0.00" 
            className={inputClass} 
            value={data.purchaseValue || ""} 
            onChange={(e) => handleChange('purchaseValue', e.target.value)} 
          />
        </div>
        <div>
          <label className={labelClass}>Invoice Date</label>
          <input 
            type="date" 
            className={inputClass} 
            value={data.invoiceDate || ""} 
            onChange={(e) => handleChange('invoiceDate', e.target.value)} 
          />
        </div>
        <div>
          <label className={labelClass}>Paid Amount (₹)</label>
          <input 
            type="number" 
            placeholder="0.00" 
            className={inputClass} 
            value={data.paidAmount || ""} 
            onChange={(e) => handleChange('paidAmount', e.target.value)} 
          />
        </div>
        <div>
          <label className={labelClass}>Payment Date</label>
          <input 
            type="date" 
            className={inputClass} 
            value={data.paymentDate || ""} 
            onChange={(e) => handleChange('paymentDate', e.target.value)} 
          />
        </div>
        <div>
          <label className={labelClass}>Outstanding Amount (₹)</label>
          <input 
            type="number" 
            placeholder="0.00" 
            className={inputClass} 
            value={data.outstandingAmount || ""} 
            onChange={(e) => handleChange('outstandingAmount', e.target.value)} 
          />
        </div>
      </div>

      <div className="border-t border-gray-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-x-8">
        <ToggleSwitch 
          label="Delivery Delay?" 
          checked={data.deliveryDelay || false} 
          onChange={(e) => handleChange('deliveryDelay', e.target.checked)} 
        />
        <ToggleSwitch 
          label="Price Change?" 
          checked={data.priceChange || false} 
          onChange={(e) => handleChange('priceChange', e.target.checked)} 
        />
      </div>

      {/* Raw Materials Selector - Only show if supplier is selected */}
      {data.supplierId && data.supplierId !== "" && (
        <RawMaterialSelector
          supplierId={data.supplierId}
          selectedMaterials={data.raw_materials || []}
          onMaterialsChange={handleRawMaterialsChange}
        />
      )}
    </div>
  );
}

// --- Main Entry Page Component ---
export function EntryPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const companyId = user?.company_id ?? user?.companyId ?? null;
  const createdBy = user?.user_id ?? user?.id ?? null;
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // State for monthly_supplier_entries
  const [entryMeta, setEntryMeta] = useState({
    month: "May", year: 2026, totalPurchase: "",
    onTimeDelivery: "", alternateSuppliers: false,
    paymentDiscipline: "Good", priceVolatility: "Low",
    geographicConcentration: "Regional", importDependency: "",
    leadTimeVariability: "", emergencyBackup: false,
    financialStability: "Good", status: "Draft"
  });

  // State for supplier_transactions array
  const [txns, setTxns] = useState([
    { 
      id: Date.now(), 
      supplierId: "", 
      purchaseValue: "", 
      invoiceDate: "", 
      paidAmount: "", 
      paymentDate: "", 
      outstandingAmount: "", 
      deliveryDelay: false, 
      priceChange: false,
      raw_materials: []
    }
  ]);

  // State for supplier_creditor_ageing
  const [ageing, setAgeing] = useState({
    lessThan6m: "", m6to1y: "", y1to2: "", y2to3: "", above3y: ""
  });

  useEffect(() => {
    const loadSuppliers = async () => {
      if (!companyId) {
        setSuppliers([]);
        setError("Company not found for the current user.");
        return;
      }

      try {
        const res = await axios.get(`${BaseUrl}/supplier-master/company/${companyId}`);
        if (res?.data?.success) {
          setSuppliers((res.data.data || []).map((supplier) => ({
            id: supplier.supplier_id || supplier.id,
            name: supplier.supplier_name,
          })));
        } else {
          setSuppliers([]);
          setError(res?.data?.message || 'Failed to load suppliers');
        }
      } catch (loadError) {
        console.error('Error loading suppliers:', loadError);
        setSuppliers([]);
        setError(loadError?.response?.data?.message || 'Failed to load suppliers');
      }
    };

    loadSuppliers();
  }, [companyId]);

  const totalPayable = [ageing.lessThan6m, ageing.m6to1y, ageing.y1to2, ageing.y2to3, ageing.above3y]
    .reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

  const handleMetaChange = (field, value) => setEntryMeta({ ...entryMeta, [field]: value });
  const handleAgeingChange = (field, value) => setAgeing({ ...ageing, [field]: value });

  const addTransaction = () => {
    setTxns([...txns, { 
      id: Date.now(), 
      supplierId: "", 
      purchaseValue: "", 
      invoiceDate: "", 
      paidAmount: "", 
      paymentDate: "", 
      outstandingAmount: "", 
      deliveryDelay: false, 
      priceChange: false,
      raw_materials: []
    }]);
  };

  const removeTransaction = (id) => setTxns(txns.filter(t => t.id !== id));
  const updateTransaction = (id, data) => setTxns(txns.map(t => t.id === id ? data : t));

  const buildPayload = (status) => {
    const monthIndex = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ].indexOf(entryMeta.month) + 1;

    // Calculate total creditors payable from ageing data
    const totalCreditorsPayable = [
      parseFloat(ageing.lessThan6m) || 0,
      parseFloat(ageing.m6to1y) || 0,
      parseFloat(ageing.y1to2) || 0,
      parseFloat(ageing.y2to3) || 0,
      parseFloat(ageing.above3y) || 0
    ].reduce((sum, val) => sum + val, 0);

    return {
      company_id: parseInt(companyId),
      entry_month: monthIndex,
      entry_year: parseInt(entryMeta.year),
      total_purchase: parseFloat(entryMeta.totalPurchase) || 0,
      supplier_ontime_delivery_percent: parseFloat(entryMeta.onTimeDelivery) || 0,
      alternate_suppliers_available: entryMeta.alternateSuppliers,
      payment_discipline: entryMeta.paymentDiscipline,
      price_volatility: entryMeta.priceVolatility,
      geographic_concentration: entryMeta.geographicConcentration,
      import_dependency_percent: parseFloat(entryMeta.importDependency) || 0,
      lead_time_variability_days: parseFloat(entryMeta.leadTimeVariability) || 0,
      emergency_backup_plan: entryMeta.emergencyBackup,
      supplier_financial_stability: entryMeta.financialStability,
      status: status || entryMeta.status || 'Draft',
      created_by: createdBy ? parseInt(createdBy) : null,
      transactions: txns
        .filter((txn) => txn.supplierId && txn.supplierId !== "")
        .map((txn) => ({
          supplier_id: parseInt(txn.supplierId),
          purchase_value: parseFloat(txn.purchaseValue) || 0,
          invoice_date: txn.invoiceDate || null,
          paid_amount: parseFloat(txn.paidAmount) || 0,
          payment_date: txn.paymentDate || null,
          outstanding_amount: parseFloat(txn.outstandingAmount) || 0,
          delivery_delay: txn.deliveryDelay || false,
          price_change: txn.priceChange || false,
          raw_materials: (txn.raw_materials || [])
            .filter(m => m.raw_material_id && m.quantity > 0)
            .map(m => ({
              raw_material_id: parseInt(m.raw_material_id),
              quantity: parseFloat(m.quantity) || 0
            }))
        })),
      creditor_ageing: {
        less_than_6m: parseFloat(ageing.lessThan6m) || 0,
        months_6_to_1_year: parseFloat(ageing.m6to1y) || 0,
        years_1_to_2: parseFloat(ageing.y1to2) || 0,
        years_2_to_3: parseFloat(ageing.y2to3) || 0,
        above_3_years: parseFloat(ageing.above3y) || 0,
        total_creditors_payable: totalCreditorsPayable
      }
    };
  };

  const saveEntry = async (status) => {
    if (!companyId) {
      setError('Company not found for the current user.');
      return;
    }

    // Validate that at least one transaction has a supplier
    const hasValidTransaction = txns.some(txn => txn.supplierId && txn.supplierId !== "");
    if (!hasValidTransaction) {
      setError('At least one supplier transaction is required.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      const payload = buildPayload(status);
      
      console.log('Payload being sent:', JSON.stringify(payload, null, 2)); // For debugging

      const res = await axios.post(`${BaseUrl}/monthly-supplier-entry`, payload);

      if (res?.data?.success) {
        setSaveSuccess(true);
        setTimeout(() => {
          setSaveSuccess(false);
          navigate('/hub');
        }, 1500);
      } else {
        setError(res?.data?.message || 'Failed to save monthly entry');
      }
    } catch (saveError) {
      console.error('Error saving monthly entry:', saveError);
      setError(saveError?.response?.data?.message || 'Failed to save monthly entry');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = () => saveEntry('Submitted');
  const handleDraft = () => saveEntry('Draft');

  return (
    <Layout title="Monthly Supplier Entry">
      <div className="bg-gray-50/50 max-w-screen-xl mx-auto">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200 mb-8">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate("/hub")} className="flex items-center text-sm font-semibold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 px-4 py-2.5 rounded-xl transition-colors shadow-sm">
            <IconArrowLeft /> Back
          </button>
          <div>
            <div className="text-xl font-bold text-gray-900 tracking-tight">Supplier Entry</div>
            <div className="text-sm text-gray-500 mt-0.5">Monthly supplier and procurement data</div>
          </div>
        </div>
      </div>

      {/* Top Meta Bar: Period & Status */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><IconCalendar /></div>
          <div className="flex gap-3 items-center">
            <select className={`${inputClass} w-32 font-semibold`} value={entryMeta.month} onChange={(e) => handleMetaChange('month', e.target.value)}>
              {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map(m => <option key={m}>{m}</option>)}
            </select>
            <select className={`${inputClass} w-24 font-semibold`} value={entryMeta.year} onChange={(e) => handleMetaChange('year', e.target.value)}>
              {[2023, 2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
            </select>
          </div>
        </div>
        <div>
          <select className={`${inputClass} w-32 font-semibold text-center ${entryMeta.status === 'Draft' ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-emerald-700 bg-emerald-50 border-emerald-200'}`} value={entryMeta.status} onChange={(e) => handleMetaChange('status', e.target.value)}>
            <option value="Draft">Draft</option>
            <option value="Submitted">Submitted</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 text-red-700 rounded-2xl px-4 py-3 mb-6 text-sm font-medium">
          {error}
        </div>
      )}

      {/* 1. Supplier Details Card */}
      <div className="bg-gray-50/50 rounded-2xl border border-gray-200 p-6 md:p-8 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><IconTruck /></div>
          <span className="font-bold text-gray-900 text-lg">Supplier Details</span>
          <span className="text-xs text-gray-400 ml-2">(Select supplier to add raw materials)</span>
        </div>
        
        {txns.map((txn) => (
          <TransactionBlock 
            key={txn.id} 
            idx={txns.indexOf(txn)} 
            onRemove={() => removeTransaction(txn.id)} 
            data={txn} 
            setData={(data) => updateTransaction(txn.id, data)} 
            suppliers={suppliers} 
          />
        ))}

        <button onClick={addTransaction} className="w-full py-3.5 border-2 border-dashed border-gray-300 hover:border-emerald-400 rounded-xl bg-white hover:bg-emerald-50/50 text-gray-600 hover:text-emerald-700 font-semibold transition-colors flex items-center justify-center text-sm">
          <IconPlus /> Add Supplier
        </button>
      </div>

      {/* 2. Overall Supplier Metrics Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 md:p-8 mb-6 shadow-sm">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center"><IconBarChart /></div>
          <span className="font-bold text-gray-900 text-lg">Overall Supplier Metrics</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          <div>
            <label className={labelClass}>Total Purchase (₹)</label>
            <input type="number" placeholder="0.00" className={inputClass} value={entryMeta.totalPurchase} onChange={(e) => handleMetaChange('totalPurchase', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Supplier On-Time Delivery (%)</label>
            <input type="number" placeholder="e.g. 95.5" className={inputClass} value={entryMeta.onTimeDelivery} onChange={(e) => handleMetaChange('onTimeDelivery', e.target.value)} />
          </div>
          <div className="flex items-end pb-1">
            <ToggleSwitch label="Alternate Suppliers Available?" checked={entryMeta.alternateSuppliers} onChange={(e) => handleMetaChange('alternateSuppliers', e.target.checked)} />
          </div>
          <div>
            <label className={labelClass}>Payment Discipline</label>
            <select className={inputClass} value={entryMeta.paymentDiscipline} onChange={(e) => handleMetaChange('paymentDiscipline', e.target.value)}>
              <option>Good</option><option>On-time</option><option>Delayed</option><option>Advance</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Price Volatility</label>
            <select className={inputClass} value={entryMeta.priceVolatility} onChange={(e) => handleMetaChange('priceVolatility', e.target.value)}>
              <option>Low</option><option>Medium</option><option>High</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Geographic Concentration</label>
            <select className={inputClass} value={entryMeta.geographicConcentration} onChange={(e) => handleMetaChange('geographicConcentration', e.target.value)}>
              <option>Regional</option><option>Single Region</option><option>Multi-region</option><option>Global</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. Sundry Creditors Ageing Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 md:p-8 mb-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><IconTrendingDown /></div>
            <span className="font-bold text-gray-900 text-lg">Sundry Creditors Ageing (₹)</span>
          </div>
          <button className="text-sm font-semibold text-teal-600 hover:text-teal-700 flex items-center transition-colors">
            Go to Financial tab for Ageing Setup <IconExternalLink />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-x-5 gap-y-5">
          <div>
            <label className={labelClass}>Less than 6m</label>
            <input type="number" placeholder="₹ 0.00" className={inputClass} value={ageing.lessThan6m} onChange={(e) => handleAgeingChange('lessThan6m', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>6m – 1 Year</label>
            <input type="number" placeholder="₹ 0.00" className={inputClass} value={ageing.m6to1y} onChange={(e) => handleAgeingChange('m6to1y', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>1 – 2 Years</label>
            <input type="number" placeholder="₹ 0.00" className={inputClass} value={ageing.y1to2} onChange={(e) => handleAgeingChange('y1to2', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>2 – 3 Years</label>
            <input type="number" placeholder="₹ 0.00" className={inputClass} value={ageing.y2to3} onChange={(e) => handleAgeingChange('y2to3', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>&gt; 3 Years</label>
            <input type="number" placeholder="₹ 0.00" className={inputClass} value={ageing.above3y} onChange={(e) => handleAgeingChange('above3y', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Total Creditors Payable (₹)</label>
            <div className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-900 text-sm font-bold shadow-sm">
              ₹ {totalPayable.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Risk & Stability Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 md:p-8 mb-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
          <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center"><IconShield /></div>
          <span className="font-bold text-gray-900 text-lg">Risk & Stability</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5">
          <div>
            <label className={labelClass}>Import Dependency (%)</label>
            <input type="number" placeholder="e.g. 40.0" className={inputClass} value={entryMeta.importDependency} onChange={(e) => handleMetaChange('importDependency', e.target.value)} />
          </div>
          <div>
            <label className={labelClass}>Lead Time Variability (days)</label>
            <input type="number" placeholder="e.g. 3" className={inputClass} value={entryMeta.leadTimeVariability} onChange={(e) => handleMetaChange('leadTimeVariability', e.target.value)} />
          </div>
          <div className="flex items-end pb-1">
            <ToggleSwitch label="Emergency Backup Plan?" checked={entryMeta.emergencyBackup} onChange={(e) => handleMetaChange('emergencyBackup', e.target.checked)} />
          </div>
          <div>
            <label className={labelClass}>Supplier Financial Stability</label>
            <select className={inputClass} value={entryMeta.financialStability} onChange={(e) => handleMetaChange('financialStability', e.target.value)}>
              <option>Good</option><option>Strong</option><option>Moderate</option><option>Weak</option>
            </select>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col md:flex-row items-center justify-end gap-4">
        {saveSuccess && (
          <div className="flex items-center text-sm font-semibold text-emerald-600 bg-emerald-50 px-4 py-2.5 rounded-xl border border-emerald-100 shadow-sm animate-pulse">
            <IconCheck /> Entry saved successfully! Redirecting...
          </div>
        )}
        <button onClick={handleDraft} disabled={saving} className="w-full md:w-auto text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed px-7 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
          Save as Draft
        </button>
        <button onClick={handleSubmit} disabled={saving} className="w-full md:w-auto bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed px-8 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm flex items-center justify-center">
          <IconCheck /> {saving ? 'Saving...' : 'Submit'}
        </button>
      </div>
      </div>
    </Layout>
  );
}

export default EntryPage;