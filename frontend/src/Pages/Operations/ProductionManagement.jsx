import React, { useContext, useState, useEffect } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Calendar, 
  TrendingUp,
  Package,
  Settings,
  AlertCircle,
  X,
  Download,
  Upload,
  Factory,
  Users,
  Wrench,
  Zap,
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = import.meta.env.VITE_API_URL; 

const cardShell = 'relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300';

const formatNumber = (value, fractionDigits = 0) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fractionDigits > 0 ? `0.${'0'.repeat(fractionDigits)}` : '0';
  return parsed.toFixed(fractionDigits);
};

const ProductionManagement = () => {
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
    start_date: '',
    end_date: ''
  });
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  
  // Form state
  const [formData, setFormData] = useState({
    company_id: companyId,
    entry_month: new Date().getMonth() + 1,
    entry_year: new Date().getFullYear(),
    installed_capacity: 0,
    actual_production: 0,
    max_monthly_capacity: 0,
    machine_breakdown_frequency: '',
    workers_adequately_skilled: false,
    workforce_count: 0,
    machine_downtime_hours: 0,
    raw_material_delay: false,
    machine_breakdown_delay: false,
    labour_shortage_delay: false,
    power_issues_delay: false,
    planning_scheduling_delay: false,
    other_delay_reason: '',
    created_by: createdBy
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      company_id: companyId,
      created_by: createdBy
    }));
  }, [companyId, createdBy]);

  // Calculate capacity utilization automatically
  const calculateCapacityUtilization = (actual, capacity) => {
    if (!capacity || capacity === 0) return 0;
    return ((actual / capacity) * 100).toFixed(2);
  };

  // Auto-calculate when form fields change
  useEffect(() => {
    const utilization = calculateCapacityUtilization(
      formData.actual_production,
      formData.installed_capacity
    );
    setFormData(prev => ({ ...prev, capacity_utilization: utilization }));
  }, [formData.actual_production, formData.installed_capacity]);

  // Get utilization rating
  const getUtilizationRating = (rate) => {
    if (rate >= 85) return { text: 'Excellent', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
    if (rate >= 70) return { text: 'Good', color: 'text-sky-600', bg: 'bg-sky-100', icon: TrendingUp };
    if (rate >= 50) return { text: 'Average', color: 'text-amber-600', bg: 'bg-amber-100', icon: Clock };
    return { text: 'Poor', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertTriangle };
  };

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
        ...(companyId ? { company_id: String(companyId) } : {}),
        ...(filters.start_date ? { start_date: filters.start_date } : {}),
        ...(filters.end_date ? { end_date: filters.end_date } : {}),
      });
      const response = await fetch(`${BaseUrl}/monthly-production?${queryParams.toString()}`);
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
        company_id: String(companyId),
        ...(filters.start_date ? { start_date: filters.start_date } : {}),
        ...(filters.end_date ? { end_date: filters.end_date } : {}),
      });
      const response = await fetch(`${BaseUrl}/monthly-production/summary?${queryParams.toString()}`);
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
        company_id: String(companyId),
        months: '6'
      });
      const response = await fetch(`${BaseUrl}/monthly-production/trend?${queryParams.toString()}`);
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
      const entry_date = `${formData.entry_year}-${String(formData.entry_month).padStart(2, '0')}-01`;

      const payload = {
        ...formData,
        entry_date,
        company_id: companyId ?? formData.company_id,
        created_by: createdBy ?? formData.created_by
      };

      const url = editingEntry 
        ? `${BaseUrl}/monthly-production/${editingEntry.production_entry_id}`
        : `${BaseUrl}/monthly-production`;
      
      const method = editingEntry ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(editingEntry ? 'Production entry updated successfully!' : 'Production entry created successfully!');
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
    if (window.confirm('Are you sure you want to delete this production entry?')) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/monthly-production/${id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (data.success) {
          alert('Production entry deleted successfully!');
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
      entry_month: new Date(entry.entry_date).getMonth() + 1,
      entry_year: new Date(entry.entry_date).getFullYear(),
      installed_capacity: entry.installed_capacity,
      actual_production: entry.actual_production,
      max_monthly_capacity: entry.max_monthly_capacity,
      machine_breakdown_frequency: entry.machine_breakdown_frequency || '',
      workers_adequately_skilled: entry.workers_adequately_skilled || false,
      workforce_count: entry.workforce_count,
      machine_downtime_hours: entry.machine_downtime_hours,
      raw_material_delay: entry.raw_material_delay || false,
      machine_breakdown_delay: entry.machine_breakdown_delay || false,
      labour_shortage_delay: entry.labour_shortage_delay || false,
      power_issues_delay: entry.power_issues_delay || false,
      planning_scheduling_delay: entry.planning_scheduling_delay || false,
      other_delay_reason: entry.other_delay_reason || '',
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
      installed_capacity: 0,
      actual_production: 0,
      max_monthly_capacity: 0,
      machine_breakdown_frequency: '',
      workers_adequately_skilled: false,
      workforce_count: 0,
      machine_downtime_hours: 0,
      raw_material_delay: false,
      machine_breakdown_delay: false,
      labour_shortage_delay: false,
      power_issues_delay: false,
      planning_scheduling_delay: false,
      other_delay_reason: '',
      created_by: createdBy
    });
  };

  // Handle bulk import
  const handleBulkImport = async () => {
    try {
      const entries = JSON.parse(bulkData);
      const response = await fetch(`${BaseUrl}/monthly-production/bulk`, {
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
    const headers = ['Date', 'Installed Capacity', 'Actual Production', 'Capacity %', 'Workforce', 'Downtime Hours', 'Raw Material Delay', 'Machine Delay', 'Labour Delay', 'Power Delay', 'Planning Delay'];
    const csvData = entries.map(entry => [
      entry.entry_date,
      entry.installed_capacity,
      entry.actual_production,
      entry.capacity_utilization,
      entry.workforce_count,
      entry.machine_downtime_hours,
      entry.raw_material_delay ? 'Yes' : 'No',
      entry.machine_breakdown_delay ? 'Yes' : 'No',
      entry.labour_shortage_delay ? 'Yes' : 'No',
      entry.power_issues_delay ? 'Yes' : 'No',
      entry.planning_scheduling_delay ? 'Yes' : 'No'
    ]);
    
    const csvContent = [headers, ...csvData].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `production_data_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // Format date
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header Section */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Manufacturing</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Production Management Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">Track production capacity, utilization rates, and operational delays.</p>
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
                  <p className="text-sm font-medium text-slate-500">Avg Capacity Utilization</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatNumber(summary.avg_capacity_utilization, 1)}%</p>
                </div>
                <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                  <Factory size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Production</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_production?.toLocaleString() || 0}</p>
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
                  <p className="text-sm font-medium text-slate-500">Total Downtime Hours</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatNumber(summary.total_machine_downtime, 1)}</p>
                </div>
                <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                  <Clock size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 to-pink-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Avg Workforce</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatNumber(summary.avg_workforce, 0)}</p>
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
              <p className="mt-1 text-sm text-slate-500">Filter production entries by date range.</p>
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Start Date</label>
                <input
                  type="date"
                  value={filters.start_date}
                  onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">End Date</label>
                <input
                  type="date"
                  value={filters.end_date}
                  onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                />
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
              <button
                onClick={() => {
                  setFilters({ start_date: '', end_date: '' });
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50"
              >
                <X size={16} />
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* Delay Analysis Summary */}
        {summary && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Delay Analysis</h2>
                <p className="mt-1 text-sm text-slate-500">Most common production delay factors</p>
              </div>
              <div className="rounded-xl bg-amber-100 p-2 text-amber-600">
                <AlertCircle size={18} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-2xl font-bold text-slate-900">{summary.raw_material_delay_count || 0}</p>
                <p className="text-xs text-slate-600">Raw Material</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-2xl font-bold text-slate-900">{summary.machine_breakdown_delay_count || 0}</p>
                <p className="text-xs text-slate-600">Machine Breakdown</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-2xl font-bold text-slate-900">{summary.labour_shortage_delay_count || 0}</p>
                <p className="text-xs text-slate-600">Labour Shortage</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-2xl font-bold text-slate-900">{summary.power_issues_delay_count || 0}</p>
                <p className="text-xs text-slate-600">Power Issues</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-2xl font-bold text-slate-900">{summary.planning_scheduling_delay_count || 0}</p>
                <p className="text-xs text-slate-600">Planning Issues</p>
              </div>
            </div>
          </div>
        )}

        {/* Trend Analysis Section */}
        {trend.length > 0 && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Trend Analysis</h2>
                <p className="mt-1 text-sm text-slate-500">Monthly production performance trends</p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                <TrendingUp size={18} />
              </div>
            </div>
            <div className="space-y-4">
              {trend.map((item, index) => {
                const rating = getUtilizationRating(item.avg_capacity_utilization);
                const RatingIcon = rating.icon;
                return (
                  <div key={index} className="group transition-all hover:translate-x-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="flex w-32 items-center gap-2 text-sm font-medium text-slate-700">
                        <Calendar size={14} className="text-slate-400" />
                        {item.month}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                            <div 
                              className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-500"
                              style={{ width: `${item.avg_capacity_utilization}%` }}
                            ></div>
                          </div>
                          <span className="min-w-[60px] text-right text-sm font-semibold text-slate-900">
                            {formatNumber(item.avg_capacity_utilization, 1)}%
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
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Date</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Installed Capacity</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actual Production</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Utilization</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Workforce</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Downtime (hrs)</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Delays</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-14 text-center">
                      <div className="flex justify-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-500"></div>
                      </div>
                    </td>
                  </tr>
                ) : entries.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-14 text-center text-sm text-slate-500">
                      No production entries found for the selected period
                     </td>
                  </tr>
                ) : (
                  entries.map((entry) => {
                    const rating = getUtilizationRating(entry.capacity_utilization);
                    const RatingIcon = rating.icon;
                    const hasAnyDelay = entry.raw_material_delay || entry.machine_breakdown_delay || entry.labour_shortage_delay || entry.power_issues_delay || entry.planning_scheduling_delay;
                    
                    return (
                      <tr key={entry.production_entry_id} className="transition-colors hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                              <Calendar size={14} />
                            </div>
                            <span className="text-sm font-medium text-slate-900">
                              {formatDate(entry.entry_date)}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">
                          {entry.installed_capacity.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-emerald-600">
                          {entry.actual_production.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
                              <div
                                className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500"
                                style={{ width: `${entry.capacity_utilization}%` }}
                              ></div>
                            </div>
                            <span className="min-w-[60px] text-right text-sm font-semibold text-slate-900">
                              {entry.capacity_utilization}%
                            </span>
                            <div className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${rating.bg} ${rating.color}`}>
                              <RatingIcon size={12} />
                              <span className="text-xs font-medium">{rating.text}</span>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <Users size={14} className="text-slate-400" />
                            <span className="text-sm text-slate-700">{entry.workforce_count}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <Clock size={14} className="text-amber-500" />
                            <span className="text-sm text-slate-700">{entry.machine_downtime_hours}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          {hasAnyDelay ? (
                            <div className="flex items-center gap-1">
                              <AlertTriangle size={14} className="text-amber-500" />
                              <span className="text-xs text-amber-600">Delays present</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <CheckCircle size={14} className="text-emerald-500" />
                              <span className="text-xs text-emerald-600">No delays</span>
                            </div>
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
                              onClick={() => handleDelete(entry.production_entry_id)}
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
                    {editingEntry ? 'Edit Production Entry' : 'Add New Production Entry'}
                  </h2>
                  <p className="mt-1 text-sm text-teal-100">Track production metrics, capacity utilization, and delay factors.</p>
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
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">Basic Information</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Month & Year *</label>
                      <div className="flex gap-2">
                        <select
                          name="entry_month"
                          value={formData.entry_month}
                          onChange={handleInputChange}
                          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                          required
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                            <option key={month} value={month}>{new Date(0, month - 1).toLocaleString('default', { month: 'long' })}</option>
                          ))}
                        </select>
                        <select
                          name="entry_year"
                          value={formData.entry_year}
                          onChange={handleInputChange}
                          className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                          required
                        >
                          {[2023, 2024, 2025, 2026, 2027].map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Machine Breakdown Frequency</label>
                      <select
                        name="machine_breakdown_frequency"
                        value={formData.machine_breakdown_frequency}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                      >
                        <option value="">Select frequency</option>
                        <option value="Daily">Daily</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Rarely">Rarely</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Capacity Section */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">Capacity & Production</h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Installed Capacity</label>
                      <input
                        type="number"
                        name="installed_capacity"
                        value={formData.installed_capacity}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Actual Production</label>
                      <input
                        type="number"
                        name="actual_production"
                        value={formData.actual_production}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Capacity Utilization (Auto)</label>
                      <input
                        type="text"
                        value={`${formData.capacity_utilization || 0}%`}
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-500"
                        disabled
                      />
                    </div>
                  </div>
                </div>

                {/* Workforce Section */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">Workforce</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">Workforce Count</label>
                      <input
                        type="number"
                        name="workforce_count"
                        value={formData.workforce_count}
                        onChange={handleInputChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="flex cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          name="workers_adequately_skilled"
                          checked={formData.workers_adequately_skilled}
                          onChange={handleInputChange}
                          className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-2 focus:ring-teal-500/20"
                        />
                        <span className="text-sm font-medium text-slate-700">Workers Adequately Skilled</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Machine Downtime */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">Machine Performance</h3>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Machine Downtime (Hours)</label>
                    <input
                      type="number"
                      name="machine_downtime_hours"
                      value={formData.machine_downtime_hours}
                      onChange={handleInputChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                      step="0.5"
                      min="0"
                    />
                  </div>
                </div>

                {/* Delay Factors */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 text-sm font-semibold text-slate-700">Production Delay Factors</h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-3 transition hover:bg-slate-50">
                      <input
                        type="checkbox"
                        name="raw_material_delay"
                        checked={formData.raw_material_delay}
                        onChange={handleInputChange}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-sm text-slate-700">Raw Material</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-3 transition hover:bg-slate-50">
                      <input
                        type="checkbox"
                        name="machine_breakdown_delay"
                        checked={formData.machine_breakdown_delay}
                        onChange={handleInputChange}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-sm text-slate-700">Machine Breakdown</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-3 transition hover:bg-slate-50">
                      <input
                        type="checkbox"
                        name="labour_shortage_delay"
                        checked={formData.labour_shortage_delay}
                        onChange={handleInputChange}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-sm text-slate-700">Labour Shortage</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-3 transition hover:bg-slate-50">
                      <input
                        type="checkbox"
                        name="power_issues_delay"
                        checked={formData.power_issues_delay}
                        onChange={handleInputChange}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-sm text-slate-700">Power Issues</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-3 transition hover:bg-slate-50">
                      <input
                        type="checkbox"
                        name="planning_scheduling_delay"
                        checked={formData.planning_scheduling_delay}
                        onChange={handleInputChange}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-sm text-slate-700">Planning Issues</span>
                    </label>
                  </div>
                  <div className="mt-4">
                    <label className="mb-2 block text-sm font-medium text-slate-700">Other Delay Reason</label>
                    <textarea
                      name="other_delay_reason"
                      value={formData.other_delay_reason}
                      onChange={handleInputChange}
                      rows="2"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                      placeholder="Specify any other delay reasons..."
                    />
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
                  <h2 className="font-display text-xl font-bold text-white">Bulk Import Production Entries</h2>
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
    "entry_date": "2024-01-15",
    "installed_capacity": 1000,
    "actual_production": 850,
    "max_monthly_capacity": 10000,
    "workforce_count": 50,
    "machine_downtime_hours": 12.5,
    "raw_material_delay": false,
    "machine_breakdown_delay": true,
    "labour_shortage_delay": false,
    "power_issues_delay": false,
    "planning_scheduling_delay": false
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

export default ProductionManagement;