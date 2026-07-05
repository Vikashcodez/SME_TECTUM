import React, { useContext, useState, useEffect } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Calendar, 
  TrendingUp,
  Package,
  Award,
  Users,
  Building,
  CheckCircle,
  X,
  Download,
  Upload,
  Factory,
  TrendingDown,
  AlertCircle,
  Star,
  BarChart3,
  Shield,
  Trophy
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = import.meta.env.VITE_API_URL; 

const cardShell = 'relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300';

const formatNumber = (value, fractionDigits = 0) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fractionDigits > 0 ? `0.${'0'.repeat(fractionDigits)}` : '0';
  return parsed.toLocaleString(undefined, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits });
};

const OEMReadinessManagement = () => {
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
    production_capacity_per_month: 0,
    current_utilization_percent: 0,
    quality_certification: '',
    major_customers_count: 0,
    years_in_operation: 0,
    skilled_workforce_count: 0,
    created_by: createdBy
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      company_id: companyId,
      created_by: createdBy
    }));
  }, [companyId, createdBy]);

  // Calculate readiness score dynamically
  const calculateReadinessScore = (data) => {
    let score = 0;
    
    // Production Capacity Score (max 25 points)
    const capacityScore = Math.min(25, (data.production_capacity_per_month / 10000) * 25);
    score += capacityScore;
    
    // Utilization Rate Score (max 20 points)
    const utilizationScore = Math.min(20, (data.current_utilization_percent / 100) * 20);
    score += utilizationScore;
    
    // Quality Certification Score (max 20 points)
    let certScore = 0;
    if (data.quality_certification) {
      const certs = data.quality_certification.toLowerCase();
      if (certs.includes('iso 9001')) certScore += 10;
      if (certs.includes('iatf 16949')) certScore += 10;
      if (certs.includes('six sigma')) certScore += 5;
      if (certs.includes('lean')) certScore += 5;
      certScore = Math.min(20, certScore);
    }
    score += certScore;
    
    // Major Customers Score (max 15 points)
    const customerScore = Math.min(15, data.major_customers_count * 3);
    score += customerScore;
    
    // Years in Operation Score (max 10 points)
    const yearsScore = Math.min(10, data.years_in_operation);
    score += yearsScore;
    
    // Skilled Workforce Score (max 10 points)
    const workforceScore = Math.min(10, (data.skilled_workforce_count / 500) * 10);
    score += workforceScore;
    
    return Math.round(score * 10) / 10;
  };

  // Get readiness level
  const getReadinessLevel = (score) => {
    if (score >= 85) return { level: 'Excellent', color: 'text-emerald-600', bg: 'bg-emerald-100', border: 'border-emerald-200', icon: Trophy };
    if (score >= 70) return { level: 'Good', color: 'text-sky-600', bg: 'bg-sky-100', border: 'border-sky-200', icon: CheckCircle };
    if (score >= 50) return { level: 'Average', color: 'text-amber-600', bg: 'bg-amber-100', border: 'border-amber-200', icon: AlertCircle };
    if (score >= 30) return { level: 'Poor', color: 'text-orange-600', bg: 'bg-orange-100', border: 'border-orange-200', icon: TrendingDown };
    return { level: 'Critical', color: 'text-rose-600', bg: 'bg-rose-100', border: 'border-rose-200', icon: AlertCircle };
  };

  // Auto-calculate when form fields change
  const currentReadinessScore = calculateReadinessScore(formData);
  const currentReadinessLevel = getReadinessLevel(currentReadinessScore);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'number' ? (parseFloat(value) || 0) : value 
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
      const response = await fetch(`${BaseUrl}/oem-readiness?${queryParams.toString()}`);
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
        ...(companyId ? { company_id: String(companyId) } : {}),
        ...(filters.entry_year ? { entry_year: String(filters.entry_year) } : {}),
      });
      const response = await fetch(`${BaseUrl}/oem-readiness/summary?${queryParams.toString()}`);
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
      const response = await fetch(`${BaseUrl}/oem-readiness/trend?${queryParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        setTrend(data.data);
      }
    } catch (error) {
      console.error('Error fetching trend:', error);
    }
  };

  useEffect(() => {
    if (companyId) {
      fetchEntries();
      fetchSummary();
      fetchTrend();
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
        ? `${BaseUrl}/oem-readiness/${editingEntry.oem_readiness_id}`
        : `${BaseUrl}/oem-readiness`;
      
      const method = editingEntry ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(editingEntry ? 'OEM readiness entry updated successfully!' : 'OEM readiness entry created successfully!');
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
    if (window.confirm('Are you sure you want to delete this OEM readiness entry?')) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/oem-readiness/${id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (data.success) {
          alert('OEM readiness entry deleted successfully!');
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
      production_capacity_per_month: entry.production_capacity_per_month,
      current_utilization_percent: entry.current_utilization_percent,
      quality_certification: entry.quality_certification || '',
      major_customers_count: entry.major_customers_count,
      years_in_operation: entry.years_in_operation,
      skilled_workforce_count: entry.skilled_workforce_count,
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
      production_capacity_per_month: 0,
      current_utilization_percent: 0,
      quality_certification: '',
      major_customers_count: 0,
      years_in_operation: 0,
      skilled_workforce_count: 0,
      created_by: createdBy
    });
  };

  // Handle bulk import
  const handleBulkImport = async () => {
    try {
      const entries = JSON.parse(bulkData);
      const response = await fetch(`${BaseUrl}/oem-readiness/bulk`, {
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
    const headers = ['Month', 'Year', 'Production Capacity', 'Utilization %', 'Major Customers', 'Years in Operation', 'Skilled Workforce', 'Readiness Score', 'Readiness Level'];
    const csvData = entries.map(entry => [
      getMonthName(entry.entry_month),
      entry.entry_year,
      entry.production_capacity_per_month,
      entry.current_utilization_percent,
      entry.major_customers_count,
      entry.years_in_operation,
      entry.skilled_workforce_count,
      entry.oem_readiness_score,
      entry.readiness_level
    ]);
    
    const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `oem_readiness_${filters.entry_year}_${filters.entry_month}.csv`;
    a.click();
  };

  // Get month name
  const getMonthName = (month) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1];
  };

  // Get score color class
  const getScoreColorClass = (score) => {
    if (score >= 85) return 'text-emerald-600';
    if (score >= 70) return 'text-sky-600';
    if (score >= 50) return 'text-amber-600';
    if (score >= 30) return 'text-orange-600';
    return 'text-rose-600';
  };

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-600">OEM Readiness Assessment</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">OEM Readiness Management</h1>
            <p className="mt-1 text-sm text-slate-500">Track and evaluate your readiness for OEM partnerships and large-scale manufacturing.</p>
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
                  <p className="text-sm font-medium text-slate-500">Current Readiness Score</p>
                  <p className={`mt-2 text-2xl font-bold tracking-tight ${getScoreColorClass(summary.latest_readiness_score)}`}>
                    {summary.latest_readiness_score || 0}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Latest assessment</p>
                </div>
                <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                  <Trophy size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Avg Production Capacity</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {formatNumber(summary.avg_production_capacity, 0)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">units/month</p>
                </div>
                <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
                  <Factory size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Major Customers</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {formatNumber(summary.avg_customers, 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                  <Building size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 to-pink-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Skilled Workforce</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                    {formatNumber(summary.avg_workforce, 0)}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-500/10 p-3 text-rose-600">
                  <Users size={22} />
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
              <p className="mt-1 text-sm text-slate-500">Narrow OEM readiness entries by year and month.</p>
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
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Readiness Trend</h2>
                <p className="mt-1 text-sm text-slate-500">OEM readiness score progression over time</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <TrendingUp size={18} />
              </div>
            </div>
            <div className="space-y-4">
              {trend.map((item, index) => {
                const level = getReadinessLevel(item.readiness_score);
                const LevelIcon = level.icon;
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
                              style={{ width: `${item.readiness_score}%` }}
                            ></div>
                          </div>
                          <span className="min-w-[60px] text-right text-sm font-semibold text-slate-900">
                            {item.readiness_score}
                          </span>
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${level.bg} ${level.color}`}>
                            <LevelIcon size={12} />
                            <span className="text-xs font-medium">{level.level}</span>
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
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Period</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Production Capacity</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Utilization</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Major Customers</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Years in Operation</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Skilled Workforce</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Readiness Score</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Level</th>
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
                      No OEM readiness entries found for the selected period
                     </td>
                  </tr>
                ) : (
                  entries.map((entry) => {
                    const level = getReadinessLevel(entry.oem_readiness_score);
                    const LevelIcon = level.icon;
                    return (
                      <tr key={entry.oem_readiness_id} className="transition-colors hover:bg-slate-50/80">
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
                          <div className="flex items-center gap-1.5">
                            <Factory size={14} className="text-slate-400" />
                            <span className="text-sm text-slate-700">{formatNumber(entry.production_capacity_per_month, 0)}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                              <div 
                                className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500"
                                style={{ width: `${entry.current_utilization_percent}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-slate-700">{entry.current_utilization_percent}%</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <Building size={14} className="text-slate-400" />
                            <span className="text-sm text-slate-700">{entry.major_customers_count}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                          {entry.years_in_operation} years
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <Users size={14} className="text-slate-400" />
                            <span className="text-sm text-slate-700">{formatNumber(entry.skilled_workforce_count, 0)}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span className={`text-sm font-bold ${getScoreColorClass(entry.oem_readiness_score)}`}>
                            {entry.oem_readiness_score}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${level.bg} ${level.color}`}>
                            <LevelIcon size={12} />
                            <span className="text-xs font-medium">{level.level}</span>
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
                              onClick={() => handleDelete(entry.oem_readiness_id)}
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
                    {editingEntry ? 'Edit OEM Readiness Entry' : 'Add New OEM Readiness Entry'}
                  </h2>
                  <p className="mt-1 text-sm text-teal-100">Assess your manufacturing readiness for OEM partnerships.</p>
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
                {/* Period Information */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Calendar size={16} className="text-teal-500" />
                    Assessment Period
                  </h3>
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

                {/* Production Capabilities */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Factory size={16} className="text-sky-500" />
                    Production Capabilities
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Production Capacity (units/month)</label>
                      <input
                        type="number"
                        name="production_capacity_per_month"
                        value={formData.production_capacity_per_month}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                      <p className="text-xs text-slate-400 mt-1">Max 10,000+ units for full score</p>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Current Utilization (%)</label>
                      <input
                        type="number"
                        name="current_utilization_percent"
                        value={formData.current_utilization_percent}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                        max="100"
                        step="0.1"
                      />
                    </div>
                  </div>
                </div>

                {/* Quality & Certifications */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Shield size={16} className="text-emerald-500" />
                    Quality & Certifications
                  </h3>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Quality Certifications</label>
                    <textarea
                      name="quality_certification"
                      value={formData.quality_certification}
                      onChange={handleInputChange}
                      rows="3"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                      placeholder="ISO 9001, IATF 16949, Six Sigma, Lean Manufacturing, TQM, Kaizen..."
                    />
                    <p className="text-xs text-slate-400 mt-1">Each certification adds points to your readiness score</p>
                  </div>
                </div>

                {/* Business Metrics */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Building size={16} className="text-amber-500" />
                    Business Metrics
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Major Customers Count</label>
                      <input
                        type="number"
                        name="major_customers_count"
                        value={formData.major_customers_count}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Years in Operation</label>
                      <input
                        type="number"
                        name="years_in_operation"
                        value={formData.years_in_operation}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                  </div>
                </div>

                {/* Workforce */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Users size={16} className="text-rose-500" />
                    Workforce
                  </h3>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Skilled Workforce Count</label>
                    <input
                      type="number"
                      name="skilled_workforce_count"
                      value={formData.skilled_workforce_count}
                      onChange={handleInputChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                      min="0"
                    />
                    <p className="text-xs text-slate-400 mt-1">Target: 500+ skilled workers for full score</p>
                  </div>
                </div>

                {/* Readiness Score Preview */}
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-r from-teal-50 to-emerald-50 p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Trophy size={16} className="text-teal-600" />
                    Readiness Score Preview
                  </h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-3xl font-bold text-slate-900">{currentReadinessScore}</p>
                      <p className="text-sm text-slate-600">out of 100</p>
                    </div>
                    <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${currentReadinessLevel.bg} ${currentReadinessLevel.color}`}>
                      <currentReadinessLevel.icon size={18} />
                      <span className="font-semibold">{currentReadinessLevel.level}</span>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div 
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
                      style={{ width: `${currentReadinessScore}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Score based on: Production Capacity (25), Utilization (20), Certifications (20), 
                    Customers (15), Years (10), Workforce (10)
                  </p>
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
                  <h2 className="font-display text-xl font-bold text-white">Bulk Import OEM Readiness Entries</h2>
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
    "production_capacity_per_month": 15000,
    "current_utilization_percent": 85.5,
    "quality_certification": "ISO 9001, IATF 16949",
    "major_customers_count": 12,
    "years_in_operation": 15,
    "skilled_workforce_count": 450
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

export default OEMReadinessManagement;