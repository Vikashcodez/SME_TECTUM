import React, { useContext, useState, useEffect } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Calendar, 
  TrendingUp,
  Package,
  AlertCircle,
  X,
  Download,
  Upload,
  Box,
  TrendingDown,
  ShoppingCart,
  Factory,
  CheckCircle,
  AlertTriangle,
  BarChart3,
  Layers
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = import.meta.env.VITE_API_URL; 

const cardShell = 'relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300';

const formatNumber = (value, fractionDigits = 0) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fractionDigits > 0 ? `0.${'0'.repeat(fractionDigits)}` : '0';
  return parsed.toLocaleString(undefined, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits });
};

const InventorySupplyManagement = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  const createdBy = user?.id ?? user?.user_id ?? null;
  
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkData, setBulkData] = useState('');
  const [filters, setFilters] = useState({ 
    entry_year: new Date().getFullYear(), 
    entry_month: new Date().getMonth() + 1 
  });
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [valuation, setValuation] = useState([]);
  
  // Form state
  const [formData, setFormData] = useState({
    company_id: companyId,
    entry_month: new Date().getMonth() + 1,
    entry_year: new Date().getFullYear(),
    raw_material_opening_stock: 0,
    raw_material_used: 0,
    raw_material_closing_stock: 0,
    wip_opening_stock: 0,
    wip_closing_stock: 0,
    finished_goods_opening_stock: 0,
    finished_goods_closing_stock: 0,
    stockout_incidents: 0,
    raw_material_lead_time_days: 0,
    created_by: createdBy
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      company_id: companyId,
      created_by: createdBy
    }));
  }, [companyId, createdBy]);

  // Auto-calculate raw material closing stock
  const calculateClosingStock = (opening, used) => {
    return Math.max(0, opening - used);
  };

  // Auto-calculate when form fields change
  useEffect(() => {
    const closingStock = calculateClosingStock(
      formData.raw_material_opening_stock,
      formData.raw_material_used
    );
    setFormData(prev => ({ ...prev, raw_material_closing_stock: closingStock }));
  }, [formData.raw_material_opening_stock, formData.raw_material_used]);

  // Get stockout risk level
  const getRiskLevel = (incidents) => {
    if (incidents === 0) return { text: 'Low Risk', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
    if (incidents <= 3) return { text: 'Medium Risk', color: 'text-amber-600', bg: 'bg-amber-100', icon: AlertTriangle };
    return { text: 'High Risk', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertCircle };
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: parseFloat(value) || 0 
    }));
  };

  // Fetch entries
  const fetchEntries = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        entry_year: String(filters.entry_year),
        entry_month: String(filters.entry_month),
        ...(companyId ? { company_id: String(companyId) } : {}),
      });
      const response = await fetch(`${BaseUrl}/inventory-supply?${queryParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        setEntries(data.data);
      }
    } catch (error) {
      console.error('Error fetching entries:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch summary
  const fetchSummary = async () => {
    try {
      const queryParams = new URLSearchParams({
        entry_year: String(filters.entry_year),
        ...(companyId ? { company_id: String(companyId) } : {}),
      });
      const response = await fetch(`${BaseUrl}/inventory-supply/summary?${queryParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        setSummary(data.data);
      }
    } catch (error) {
      console.error('Error fetching summary:', error);
    }
  };

  // Fetch trend data
  const fetchTrend = async () => {
    try {
      const queryParams = new URLSearchParams({
        ...(companyId ? { company_id: String(companyId) } : {}),
        months: '6'
      });
      const response = await fetch(`${BaseUrl}/inventory-supply/trend?${queryParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        setTrend(data.data);
      }
    } catch (error) {
      console.error('Error fetching trend:', error);
    }
  };

  // Fetch valuation
  const fetchValuation = async () => {
    try {
      const queryParams = new URLSearchParams({
        ...(companyId ? { company_id: String(companyId) } : {}),
        entry_year: String(filters.entry_year)
      });
      const response = await fetch(`${BaseUrl}/inventory-supply/stock-valuation?${queryParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        setValuation(data.data);
      }
    } catch (error) {
      console.error('Error fetching valuation:', error);
    }
  };

  useEffect(() => {
    if (companyId) {
      fetchEntries();
      fetchSummary();
      fetchTrend();
      fetchValuation();
    }
  }, [filters, companyId]);

  // Create or update entry
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const payload = {
        ...formData,
        company_id: companyId ?? formData.company_id,
        created_by: createdBy ?? formData.created_by
      };

      const url = editingEntry 
        ? `${BaseUrl}/inventory-supply/${editingEntry.inventory_entry_id}`
        : `${BaseUrl}/inventory-supply`;
      
      const method = editingEntry ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(editingEntry ? 'Inventory entry updated successfully!' : 'Inventory entry created successfully!');
        setShowModal(false);
        setEditingEntry(null);
        resetForm();
        fetchEntries();
        fetchSummary();
        fetchTrend();
        fetchValuation();
      } else {
        alert(data.message || 'Operation failed');
      }
    } catch (error) {
      console.error('Error saving entry:', error);
      alert('Error saving entry');
    } finally {
      setLoading(false);
    }
  };

  // Delete entry
  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this inventory entry?')) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/inventory-supply/${id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (data.success) {
          alert('Inventory entry deleted successfully!');
          fetchEntries();
          fetchSummary();
          fetchTrend();
          fetchValuation();
        } else {
          alert(data.message || 'Delete failed');
        }
      } catch (error) {
        console.error('Error deleting entry:', error);
        alert('Error deleting entry');
      } finally {
        setLoading(false);
      }
    }
  };

  // Edit entry
  const handleEdit = (entry) => {
    setEditingEntry(entry);
    setFormData({
      company_id: entry.company_id ?? companyId,
      entry_month: entry.entry_month,
      entry_year: entry.entry_year,
      raw_material_opening_stock: entry.raw_material_opening_stock,
      raw_material_used: entry.raw_material_used,
      raw_material_closing_stock: entry.raw_material_closing_stock,
      wip_opening_stock: entry.wip_opening_stock,
      wip_closing_stock: entry.wip_closing_stock,
      finished_goods_opening_stock: entry.finished_goods_opening_stock,
      finished_goods_closing_stock: entry.finished_goods_closing_stock,
      stockout_incidents: entry.stockout_incidents,
      raw_material_lead_time_days: entry.raw_material_lead_time_days,
      created_by: entry.created_by ?? createdBy
    });
    setShowModal(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      company_id: companyId,
      entry_month: new Date().getMonth() + 1,
      entry_year: new Date().getFullYear(),
      raw_material_opening_stock: 0,
      raw_material_used: 0,
      raw_material_closing_stock: 0,
      wip_opening_stock: 0,
      wip_closing_stock: 0,
      finished_goods_opening_stock: 0,
      finished_goods_closing_stock: 0,
      stockout_incidents: 0,
      raw_material_lead_time_days: 0,
      created_by: createdBy
    });
  };

  // Handle bulk import
  const handleBulkImport = async () => {
    try {
      const entries = JSON.parse(bulkData);
      const response = await fetch(`${BaseUrl}/inventory-supply/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries })
      });
      
      const data = await response.json();
      if (data.success) {
        alert(`Successfully imported ${data.data.length} entries`);
        setShowBulkModal(false);
        setBulkData('');
        fetchEntries();
        fetchSummary();
        fetchTrend();
        fetchValuation();
      } else {
        alert('Bulk import failed');
      }
    } catch (error) {
      alert('Invalid JSON format');
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['Month', 'Year', 'Raw Material Opening', 'Raw Material Used', 'Raw Material Closing', 'WIP Opening', 'WIP Closing', 'FG Opening', 'FG Closing', 'Stockouts', 'Lead Time Days'];
    const csvData = entries.map(entry => [
      getMonthName(entry.entry_month),
      entry.entry_year,
      entry.raw_material_opening_stock,
      entry.raw_material_used,
      entry.raw_material_closing_stock,
      entry.wip_opening_stock,
      entry.wip_closing_stock,
      entry.finished_goods_opening_stock,
      entry.finished_goods_closing_stock,
      entry.stockout_incidents,
      entry.raw_material_lead_time_days
    ]);
    
    const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventory_data_${filters.entry_year}_${filters.entry_month}.csv`;
    a.click();
  };

  // Get month name
  const getMonthName = (month) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1];
  };

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Inventory & Supply Chain</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Inventory Management Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">Track raw materials, WIP, finished goods, and supply chain metrics.</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowBulkModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-md"
            >
              <Upload size={18} />
              Bulk Import
            </button>
            <button
              onClick={exportToCSV}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-md"
            >
              <Download size={18} />
              Export CSV
            </button>
            <button
              onClick={() => {
                setEditingEntry(null);
                resetForm();
                setShowModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-500/20"
            >
              <Plus size={18} />
              Add Entry
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 to-emerald-500"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Avg Raw Material Stock</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {formatNumber((summary.avg_raw_material_opening + summary.avg_raw_material_closing) / 2, 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                  <Box size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Raw Material Used</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {formatNumber(summary.total_raw_material_used, 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
                  <Package size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Stockout Incidents</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {summary.total_stockout_incidents || 0}
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                  <AlertCircle size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 to-pink-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Avg Lead Time (Days)</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {formatNumber(summary.avg_lead_time_days, 1)}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-500/10 p-3 text-rose-600">
                  <ShoppingCart size={22} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Inventory Valuation Section */}
        {valuation.length > 0 && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Inventory Valuation</h2>
                <p className="mt-1 text-sm text-slate-500">Monthly closing inventory values by category</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <BarChart3 size={18} />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="pb-3 text-left text-xs font-semibold text-slate-500">Month</th>
                    <th className="pb-3 text-right text-xs font-semibold text-slate-500">Raw Material</th>
                    <th className="pb-3 text-right text-xs font-semibold text-slate-500">WIP</th>
                    <th className="pb-3 text-right text-xs font-semibold text-slate-500">Finished Goods</th>
                    <th className="pb-3 text-right text-xs font-semibold text-slate-500">Total Value</th>
                  </tr>
                </thead>
                <tbody>
                  {valuation.slice(0, 6).map((item, idx) => (
                    <tr key={idx} className="border-b border-slate-100">
                      <td className="py-3 text-sm font-medium text-slate-700">
                        {getMonthName(item.entry_month)} {item.entry_year}
                      </td>
                      <td className="py-3 text-right text-sm text-slate-600">
                        {formatNumber(item.raw_material_closing_stock, 0)}
                      </td>
                      <td className="py-3 text-right text-sm text-slate-600">
                        {formatNumber(item.wip_closing_stock, 0)}
                      </td>
                      <td className="py-3 text-right text-sm text-slate-600">
                        {formatNumber(item.finished_goods_closing_stock, 0)}
                      </td>
                      <td className="py-3 text-right text-sm font-semibold text-slate-900">
                        {formatNumber(item.total_closing_inventory, 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Filters Section */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Filters</h2>
              <p className="mt-1 text-sm text-slate-500">Narrow inventory entries by year and month.</p>
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Year</label>
                <select
                  value={filters.entry_year}
                  onChange={(e) => setFilters({ ...filters, entry_year: parseInt(e.target.value) })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                >
                  {[2023, 2024, 2025, 2026].map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Month</label>
                <select
                  value={filters.entry_month}
                  onChange={(e) => setFilters({ ...filters, entry_month: parseInt(e.target.value) })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                >
                  <option value="0">All Months</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                    <option key={month} value={month}>{getMonthName(month)}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => {
                  fetchEntries();
                  fetchSummary();
                  fetchValuation();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-800"
              >
                <Search size={16} />
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        {/* Trend Analysis Section */}
        {trend.length > 0 && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Trend Analysis</h2>
                <p className="mt-1 text-sm text-slate-500">Inventory turnover and stockout trends</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <TrendingUp size={18} />
              </div>
            </div>
            <div className="space-y-4">
              {trend.map((item, index) => {
                const risk = getRiskLevel(item.stockout_incidents);
                const RiskIcon = risk.icon;
                return (
                  <div key={index} className="group transition-all hover:translate-x-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="flex w-32 items-center gap-2 text-sm font-medium text-slate-700">
                        <Calendar size={14} className="text-slate-400" />
                        {getMonthName(item.entry_month)} {item.entry_year}
                      </div>
                      <div className="flex-1">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                              <span>Inventory Turnover</span>
                              <span>{item.inventory_turnover_ratio || 0}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                              <div 
                                className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
                                style={{ width: `${Math.min(100, (item.inventory_turnover_ratio || 0) * 10)}%` }}
                              ></div>
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                              <span>Lead Time (Days)</span>
                              <span>{item.raw_material_lead_time_days}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                              <div 
                                className="h-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
                                style={{ width: `${Math.min(100, (item.raw_material_lead_time_days || 0) * 2)}%` }}
                              ></div>
                            </div>
                          </div>
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${risk.bg} ${risk.color} w-fit`}>
                            <RiskIcon size={12} />
                            <span className="text-xs font-medium">{risk.text}</span>
                            <span className="text-xs font-bold ml-1">({item.stockout_incidents})</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Data Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Month</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Raw Material</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">WIP</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Finished Goods</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Stockouts</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Lead Time</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Turnover</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Risk Level</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="px-6 py-14 text-center">
                      <div className="flex justify-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-500"></div>
                      </div>
                    </td>
                  </tr>
                ) : entries.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-6 py-14 text-center text-sm text-slate-500">
                      No inventory entries found for the selected period
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => {
                    const risk = getRiskLevel(entry.stockout_incidents);
                    const RiskIcon = risk.icon;
                    return (
                      <tr key={entry.inventory_entry_id} className="transition-colors hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                              <Calendar size={14} />
                            </div>
                            <span className="text-sm font-medium text-slate-900">
                              {getMonthName(entry.entry_month)} {entry.entry_year}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="space-y-1">
                            <div className="text-xs text-slate-500">Open: {formatNumber(entry.raw_material_opening_stock, 0)}</div>
                            <div className="text-sm font-medium text-emerald-600">Used: {formatNumber(entry.raw_material_used, 0)}</div>
                            <div className="text-xs text-slate-500">Close: {formatNumber(entry.raw_material_closing_stock, 0)}</div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="space-y-1">
                            <div className="text-xs text-slate-500">Open: {formatNumber(entry.wip_opening_stock, 0)}</div>
                            <div className="text-sm font-medium text-slate-700">Close: {formatNumber(entry.wip_closing_stock, 0)}</div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="space-y-1">
                            <div className="text-xs text-slate-500">Open: {formatNumber(entry.finished_goods_opening_stock, 0)}</div>
                            <div className="text-sm font-medium text-slate-700">Close: {formatNumber(entry.finished_goods_closing_stock, 0)}</div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span className={`text-sm font-medium ${entry.stockout_incidents > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {entry.stockout_incidents}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                          {entry.raw_material_lead_time_days} days
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span className="text-sm font-semibold text-slate-900">
                            {entry.inventory_turnover_ratio || 0}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${risk.bg} ${risk.color}`}>
                            <RiskIcon size={12} />
                            <span className="text-xs font-medium">{risk.text}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEdit(entry)}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-600"
                              title="Edit"
                            >
                              <Edit2 size={17} />
                            </button>
                            <button
                              onClick={() => handleDelete(entry.inventory_entry_id)}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                              title="Delete"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 py-10 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-slideUp">
            <div className="bg-gradient-to-r from-teal-500 to-emerald-600 px-6 py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {editingEntry ? 'Edit Inventory Entry' : 'Add New Inventory Entry'}
                  </h2>
                  <p className="mt-1 text-sm text-teal-100">Track raw materials, WIP, finished goods, and supply metrics.</p>
                </div>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingEntry(null);
                    resetForm();
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto bg-slate-50 p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* Basic Info */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">Period Information</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Month *</label>
                      <select
                        name="entry_month"
                        value={formData.entry_month}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        required
                      >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                          <option key={month} value={month}>{getMonthName(month)}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Year *</label>
                      <select
                        name="entry_year"
                        value={formData.entry_year}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        required
                      >
                        {[2023, 2024, 2025, 2026].map(year => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Raw Materials Section */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Package size={16} className="text-teal-500" />
                    Raw Materials
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Opening Stock</label>
                      <input
                        type="number"
                        name="raw_material_opening_stock"
                        value={formData.raw_material_opening_stock}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Quantity Used</label>
                      <input
                        type="number"
                        name="raw_material_used"
                        value={formData.raw_material_used}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Closing Stock (Auto)</label>
                      <input
                        type="text"
                        value={formatNumber(formData.raw_material_closing_stock, 2)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-500"
                        disabled
                      />
                    </div>
                  </div>
                </div>

                {/* Work In Progress Section */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Factory size={16} className="text-sky-500" />
                    Work In Progress (WIP)
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Opening Stock</label>
                      <input
                        type="number"
                        name="wip_opening_stock"
                        value={formData.wip_opening_stock}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Closing Stock</label>
                      <input
                        type="number"
                        name="wip_closing_stock"
                        value={formData.wip_closing_stock}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                  </div>
                </div>

                {/* Finished Goods Section */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Box size={16} className="text-emerald-500" />
                    Finished Goods
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Opening Stock</label>
                      <input
                        type="number"
                        name="finished_goods_opening_stock"
                        value={formData.finished_goods_opening_stock}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Closing Stock</label>
                      <input
                        type="number"
                        name="finished_goods_closing_stock"
                        value={formData.finished_goods_closing_stock}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                  </div>
                </div>

                {/* Supply Chain Metrics */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <ShoppingCart size={16} className="text-amber-500" />
                    Supply Chain Metrics
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Stockout Incidents</label>
                      <input
                        type="number"
                        name="stockout_incidents"
                        value={formData.stockout_incidents}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Raw Material Lead Time (Days)</label>
                      <input
                        type="number"
                        name="raw_material_lead_time_days"
                        value={formData.raw_material_lead_time_days}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingEntry(null);
                    resetForm();
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Saving...' : (editingEntry ? 'Update Entry' : 'Create Entry')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="bg-gradient-to-r from-teal-500 to-emerald-600 px-6 py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Bulk Import Inventory Entries</h2>
                  <p className="mt-1 text-sm text-teal-100">Import multiple entries using JSON format</p>
                </div>
                <button
                  onClick={() => {
                    setShowBulkModal(false);
                    setBulkData('');
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-slate-700">JSON Data</label>
                <textarea
                  value={bulkData}
                  onChange={(e) => setBulkData(e.target.value)}
                  rows={10}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                  placeholder={`[
  {
    "company_id": 1,
    "entry_month": 1,
    "entry_year": 2024,
    "raw_material_opening_stock": 5000,
    "raw_material_used": 3500,
    "wip_opening_stock": 1000,
    "wip_closing_stock": 1200,
    "finished_goods_opening_stock": 2000,
    "finished_goods_closing_stock": 1800,
    "stockout_incidents": 2,
    "raw_material_lead_time_days": 15
  }
]`}
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowBulkModal(false);
                    setBulkData('');
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkImport}
                  className="rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-500/20"
                >
                  Import Data
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventorySupplyManagement;