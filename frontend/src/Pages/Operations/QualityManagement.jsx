import React, { useContext, useState, useEffect } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Calendar, 
  TrendingUp,
  Package,
  AlertTriangle,
  CheckCircle,
  X,
  Award,
  FileText,
  Download,
  Upload,
  TrendingDown,
  Settings,
  Shield
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = import.meta.env.VITE_API_URL; 

const cardShell = 'relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300';

const formatNumber = (value, fractionDigits = 0) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fractionDigits > 0 ? `0.${'0'.repeat(fractionDigits)}` : '0';
  return parsed.toFixed(fractionDigits);
};

const QualityManagement = () => {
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
  
  // Form state
  const [formData, setFormData] = useState({
    company_id: companyId,
    entry_month: new Date().getMonth() + 1,
    entry_year: new Date().getFullYear(),
    total_production_quantity: 0,
    rejected_quantity: 0,
    reworked_quantity: 0,
    customer_complaints: 0,
    rework_cost: 0,
    quality_certifications: '',
    is_traceability_system: false
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      company_id: companyId,
      created_by: createdBy
    }));
  }, [companyId, createdBy]);

  // Calculate rejection rate automatically
  const calculateRejectionRate = (total, rejected) => {
    if (!total || total === 0) return 0;
    return ((rejected / total) * 100).toFixed(2);
  };

  // Get quality rating based on rejection rate
  const getQualityRating = (rate) => {
    if (rate <= 2) return { text: 'Excellent', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: Award };
    if (rate <= 5) return { text: 'Good', color: 'text-sky-600', bg: 'bg-sky-100', icon: CheckCircle };
    if (rate <= 10) return { text: 'Average', color: 'text-amber-600', bg: 'bg-amber-100', icon: AlertTriangle };
    return { text: 'Poor', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertTriangle };
  };

  // Auto-calculate when form fields change
  useEffect(() => {
    const rejectionRate = calculateRejectionRate(
      formData.total_production_quantity,
      formData.rejected_quantity
    );
    setFormData(prev => ({ ...prev, rejection_rate_percent: rejectionRate }));
  }, [formData.total_production_quantity, formData.rejected_quantity]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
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
      const response = await fetch(`${BaseUrl}/monthly-quality?${queryParams.toString()}`);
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
      const response = await fetch(`${BaseUrl}/monthly-quality/summary?${queryParams.toString()}`);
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
      });
      const response = await fetch(`${BaseUrl}/monthly-quality/trend?${queryParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        setTrend(data.data);
      }
    } catch (error) {
      console.error('Error fetching trend:', error);
    }
  };

  useEffect(() => {
    fetchEntries();
    fetchSummary();
    fetchTrend();
  }, [filters]);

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
        ? `${BaseUrl}/monthly-quality/${editingEntry.quality_entry_id}`
        : `${BaseUrl}/monthly-quality`;
      
      const method = editingEntry ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(editingEntry ? 'Quality entry updated successfully!' : 'Quality entry created successfully!');
        setShowModal(false);
        setEditingEntry(null);
        resetForm();
        fetchEntries();
        fetchSummary();
        fetchTrend();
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
    if (window.confirm('Are you sure you want to delete this quality entry?')) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/monthly-quality/${id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (data.success) {
          alert('Quality entry deleted successfully!');
          fetchEntries();
          fetchSummary();
          fetchTrend();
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
      total_production_quantity: entry.total_production_quantity,
      rejected_quantity: entry.rejected_quantity,
      reworked_quantity: entry.reworked_quantity,
      customer_complaints: entry.customer_complaints,
      rework_cost: entry.rework_cost,
      quality_certifications: entry.quality_certifications || '',
      is_traceability_system: entry.is_traceability_system || false
    });
    setShowModal(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      company_id: companyId,
      entry_month: new Date().getMonth() + 1,
      entry_year: new Date().getFullYear(),
      total_production_quantity: 0,
      rejected_quantity: 0,
      reworked_quantity: 0,
      customer_complaints: 0,
      rework_cost: 0,
      quality_certifications: '',
      is_traceability_system: false
    });
  };

  // Handle bulk import
  const handleBulkImport = async () => {
    try {
      const entries = JSON.parse(bulkData);
      const response = await fetch(`${BaseUrl}/monthly-quality/bulk`, {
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
      } else {
        alert('Bulk import failed');
      }
    } catch (error) {
      alert('Invalid JSON format');
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['Month', 'Year', 'Total Production', 'Rejected', 'Reworked', 'Rejection Rate %', 'Complaints', 'Rework Cost', 'Traceability'];
    const csvData = entries.map(entry => [
      getMonthName(entry.entry_month),
      entry.entry_year,
      entry.total_production_quantity,
      entry.rejected_quantity,
      entry.reworked_quantity,
      entry.rejection_rate_percent,
      entry.customer_complaints,
      entry.rework_cost,
      entry.is_traceability_system ? 'Yes' : 'No'
    ]);
    
    const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quality_data_${filters.entry_year}_${filters.entry_month}.csv`;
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
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Quality Control</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Quality Management Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">Monitor production quality metrics and track rejection rates in real-time.</p>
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
                  <p className="text-sm font-medium text-slate-500">Avg Rejection Rate</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatNumber(summary.avg_rejection_rate, 2)}%</p>
                  <p className="mt-1 text-xs text-slate-500">Year to date average</p>
                </div>
                <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                  <TrendingDown size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Production</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_production ? summary.total_production.toLocaleString() : 0}</p>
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
                  <p className="text-sm font-medium text-slate-500">Total Rejected</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_rejected ? summary.total_rejected.toLocaleString() : 0}</p>
                </div>
                <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                  <AlertTriangle size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 to-pink-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Customer Complaints</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_complaints || 0}</p>
                </div>
                <div className="rounded-2xl bg-rose-500/10 p-3 text-rose-600">
                  <FileText size={22} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters Section */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Filters</h2>
              <p className="mt-1 text-sm text-slate-500">Narrow quality entries by year and month.</p>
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
                <p className="mt-1 text-sm text-slate-500">Quality performance over the last 6 months</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <TrendingUp size={18} />
              </div>
            </div>
            <div className="space-y-4">
              {trend.slice(0, 6).map((item, index) => {
                const rating = getQualityRating(item.rejection_rate_percent);
                const RatingIcon = rating.icon;
                return (
                  <div key={index} className="group transition-all hover:translate-x-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="flex w-32 items-center gap-2 text-sm font-medium text-slate-700">
                        <Calendar size={14} className="text-slate-400" />
                        {getMonthName(item.entry_month)} {item.entry_year}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                            <div 
                              className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
                              style={{ width: `${Math.min(100, item.rejection_rate_percent * 4)}%` }}
                            ></div>
                          </div>
                          <span className="min-w-[60px] text-right text-sm font-semibold text-slate-900">
                            {item.rejection_rate_percent}%
                          </span>
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${rating.bg} ${rating.color}`}>
                            <RatingIcon size={12} />
                            <span className="text-xs font-medium">{rating.text}</span>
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
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Production</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Rejected</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Reworked</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Rejection Rate</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Complaints</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Rework Cost</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Traceability</th>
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
                      No quality entries found for the selected period
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => {
                    const rating = getQualityRating(entry.rejection_rate_percent);
                    const RatingIcon = rating.icon;
                    return (
                      <tr key={entry.quality_entry_id} className="transition-colors hover:bg-slate-50/80">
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
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                          {entry.total_production_quantity.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-rose-600">
                          {entry.rejected_quantity.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                          {entry.reworked_quantity.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
                              <div
                                className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500"
                                style={{ width: `${Math.min(100, entry.rejection_rate_percent * 2)}%` }}
                              ></div>
                            </div>
                            <span className="min-w-[60px] text-right text-sm font-semibold text-slate-900">
                              {entry.rejection_rate_percent}%
                            </span>
                            <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${rating.bg} ${rating.color}`}>
                              <RatingIcon size={12} />
                              <span className="text-xs font-medium">{rating.text}</span>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          {entry.customer_complaints > 0 ? (
                            <div className="flex items-center gap-1.5">
                              <AlertTriangle size={14} className="text-amber-500" />
                              <span className="text-sm font-medium text-amber-600">{entry.customer_complaints}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <CheckCircle size={14} className="text-emerald-500" />
                              <span className="text-sm text-emerald-600">No complaints</span>
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-700">
                          ${entry.rework_cost.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          {entry.is_traceability_system ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
                              <Shield size={12} />
                              Yes
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                              <X size={12} />
                              No
                            </span>
                          )}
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
                              onClick={() => handleDelete(entry.quality_entry_id)}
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
                    {editingEntry ? 'Edit Quality Entry' : 'Add New Quality Entry'}
                  </h2>
                  <p className="mt-1 text-sm text-teal-100">Capture monthly production quality metrics and track KPIs.</p>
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
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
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

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Total Production Quantity *</label>
                  <input
                    type="number"
                    name="total_production_quantity"
                    value={formData.total_production_quantity}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    required
                    min="0"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Rejected Quantity *</label>
                  <input
                    type="number"
                    name="rejected_quantity"
                    value={formData.rejected_quantity}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    required
                    min="0"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Reworked Quantity</label>
                  <input
                    type="number"
                    name="reworked_quantity"
                    value={formData.reworked_quantity}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    min="0"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Rejection Rate (Auto-calculated)</label>
                  <input
                    type="text"
                    value={`${formData.rejection_rate_percent || 0}%`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-500"
                    disabled
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Customer Complaints</label>
                  <input
                    type="number"
                    name="customer_complaints"
                    value={formData.customer_complaints}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    min="0"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Rework Cost ($)</label>
                  <input
                    type="number"
                    name="rework_cost"
                    value={formData.rework_cost}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Quality Certifications</label>
                  <input
                    type="text"
                    name="quality_certifications"
                    value={formData.quality_certifications}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    placeholder="ISO 9001, Six Sigma, Lean Manufacturing, etc."
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      name="is_traceability_system"
                      checked={formData.is_traceability_system}
                      onChange={handleInputChange}
                      className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-2 focus:ring-teal-500/20"
                    />
                    <div>
                      <span className="text-sm font-medium text-slate-700">Traceability System Implemented</span>
                      <p className="text-xs text-slate-500">Check if full batch traceability is active</p>
                    </div>
                  </label>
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
                  <h2 className="font-display text-xl font-bold text-white">Bulk Import Quality Entries</h2>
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
    "total_production_quantity": 1000,
    "rejected_quantity": 25,
    "reworked_quantity": 10,
    "customer_complaints": 2,
    "rework_cost": 500,
    "quality_certifications": "ISO 9001",
    "is_traceability_system": true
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

export default QualityManagement;