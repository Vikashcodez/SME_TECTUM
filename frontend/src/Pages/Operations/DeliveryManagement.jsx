import React, { useContext, useState, useEffect } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Calendar, 
  TrendingUp,
  Package,
  Truck,
  AlertCircle,
  X
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = import.meta.env.VITE_API_URL; 

const cardShell = 'relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300';

const formatNumber = (value, fractionDigits = 0) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fractionDigits > 0 ? `0.${'0'.repeat(fractionDigits)}` : '0';
  return parsed.toFixed(fractionDigits);
};

const DeliveryManagement = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  const createdBy = user?.id ?? user?.user_id ?? null;
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [filters, setFilters] = useState({ entry_year: new Date().getFullYear(), entry_month: new Date().getMonth() + 1 });
  const [summary, setSummary] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    company_id: companyId,
    entry_month: new Date().getMonth() + 1,
    entry_year: new Date().getFullYear(),
    total_orders_received: 0,
    order_delivered_on_time: 0,
    orders_delayed: 0,
    average_lead_time_days: 0,
    delay_reasons: '',
    created_by: createdBy
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      company_id: companyId,
      created_by: createdBy
    }));
  }, [companyId, createdBy]);

  // Calculate on-time delivery percentage automatically
  const calculateOnTimePercentage = (total, onTime) => {
    if (!total || total === 0) return 0;
    return ((onTime / total) * 100).toFixed(2);
  };

  // Auto-calculate when form fields change
  useEffect(() => {
    const onTimePercent = calculateOnTimePercentage(
      formData.total_orders_received,
      formData.order_delivered_on_time
    );
    setFormData(prev => ({ ...prev, on_time_delivery_percent: onTimePercent }));
  }, [formData.total_orders_received, formData.order_delivered_on_time]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Auto-calculate orders_delayed
    if (name === 'total_orders_received' || name === 'order_delivered_on_time') {
      const total = name === 'total_orders_received' ? parseInt(value) : formData.total_orders_received;
      const onTime = name === 'order_delivered_on_time' ? parseInt(value) : formData.order_delivered_on_time;
      const delayed = total - onTime;
      setFormData(prev => ({ ...prev, orders_delayed: delayed > 0 ? delayed : 0 }));
    }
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
      const response = await fetch(`${BaseUrl}/monthly-delivery?${queryParams.toString()}`);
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
      const response = await fetch(`${BaseUrl}/monthly-delivery/summary?${queryParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        setSummary(data.data);
      }
    } catch (error) {
      console.error('Error fetching summary:', error);
    }
  };

  useEffect(() => {
    fetchEntries();
    fetchSummary();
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
        ? `${BaseUrl}/monthly-delivery/${editingEntry.delivery_entry_id}`
        : `${BaseUrl}/monthly-delivery`;
      
      const method = editingEntry ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(editingEntry ? 'Entry updated successfully!' : 'Entry created successfully!');
        setShowModal(false);
        setEditingEntry(null);
        resetForm();
        fetchEntries();
        fetchSummary();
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
    if (window.confirm('Are you sure you want to delete this entry?')) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/monthly-delivery/${id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (data.success) {
          alert('Entry deleted successfully!');
          fetchEntries();
          fetchSummary();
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
      total_orders_received: entry.total_orders_received,
      order_delivered_on_time: entry.order_delivered_on_time,
      orders_delayed: entry.orders_delayed,
      average_lead_time_days: entry.average_lead_time_days,
      delay_reasons: entry.delay_reasons || '',
      created_by: entry.created_by ?? createdBy,
      on_time_delivery_percent: entry.on_time_delivery_percent
    });
    setShowModal(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      company_id: companyId,
      entry_month: new Date().getMonth() + 1,
      entry_year: new Date().getFullYear(),
      total_orders_received: 0,
      order_delivered_on_time: 0,
      orders_delayed: 0,
      average_lead_time_days: 0,
      delay_reasons: '',
      created_by: createdBy
    });
  };

  // Get month name
  const getMonthName = (month) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1];
  };

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Operations</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Delivery Performance Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">Manage monthly delivery entries and track KPI trends in one place.</p>
          </div>
          <button
            onClick={() => {
              setEditingEntry(null);
              resetForm();
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-500/20"
          >
            <Plus size={18} />
            Add New Entry
          </button>
        </div>

        {summary && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 to-emerald-500"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Avg On-Time Delivery</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{formatNumber(summary.avg_on_time_percentage, 1)}%</p>
                </div>
                <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                  <Truck size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Orders</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_orders || 0}</p>
                </div>
                <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
                  <Package size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">On-Time Deliveries</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_on_time_deliveries || 0}</p>
                </div>
                <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                  <TrendingUp size={22} />
                </div>
              </div>
            </div>

            <div className={cardShell}>
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-600"></div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">Delayed Orders</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_delayed_orders || 0}</p>
                </div>
                <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                  <AlertCircle size={22} />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Filters</h2>
              <p className="mt-1 text-sm text-slate-500">Narrow entries by year and month.</p>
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

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Month</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Total Orders</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">On-Time</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Delayed</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">On-Time %</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Avg Lead Time</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-14 text-center">
                      <div className="flex justify-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-500"></div>
                      </div>
                    </td>
                  </tr>
                ) : entries.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-14 text-center text-sm text-slate-500">
                      No delivery entries found
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.delivery_entry_id} className="transition-colors hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                            <Calendar size={14} />
                          </div>
                          <span className="text-sm font-medium text-slate-900">{getMonthName(entry.entry_month)} {entry.entry_year}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">{entry.total_orders_received}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-emerald-600">{entry.order_delivered_on_time}</td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-amber-600">{entry.orders_delayed}</td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500"
                              style={{ width: `${entry.on_time_delivery_percent}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-semibold text-slate-900">{entry.on_time_delivery_percent}%</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-700">{entry.average_lead_time_days} days</td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm">
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleEdit(entry)}
                            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-600"
                          >
                            <Edit2 size={17} />
                          </button>
                          <button
                            onClick={() => handleDelete(entry.delivery_entry_id)}
                            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 py-10 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-slideUp">
            <div className="bg-gradient-to-r from-teal-500 to-emerald-600 px-6 py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">{editingEntry ? 'Edit Delivery Entry' : 'Add New Delivery Entry'}</h2>
                  <p className="mt-1 text-sm text-teal-100">Capture monthly delivery metrics and delay notes.</p>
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
                  <label className="mb-2 block text-sm font-medium text-slate-700">Total Orders Received *</label>
                  <input
                    type="number"
                    name="total_orders_received"
                    value={formData.total_orders_received}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    required
                    min="0"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Orders Delivered On Time *</label>
                  <input
                    type="number"
                    name="order_delivered_on_time"
                    value={formData.order_delivered_on_time}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    required
                    min="0"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Orders Delayed (Auto-calculated)</label>
                  <input
                    type="number"
                    value={formData.orders_delayed}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-500"
                    disabled
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                  <label className="mb-2 block text-sm font-medium text-slate-700">On-Time Delivery % (Auto-calculated)</label>
                  <input
                    type="text"
                    value={`${formData.on_time_delivery_percent}%`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-500"
                    disabled
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Average Lead Time (Days)</label>
                  <input
                    type="number"
                    name="average_lead_time_days"
                    value={formData.average_lead_time_days}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    step="0.01"
                    min="0"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">Delay Reasons</label>
                  <textarea
                    name="delay_reasons"
                    value={formData.delay_reasons}
                    onChange={handleInputChange}
                    rows="4"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                    placeholder="Explain reasons for delays if any..."
                  />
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
    </div>
  );
};

export default DeliveryManagement;