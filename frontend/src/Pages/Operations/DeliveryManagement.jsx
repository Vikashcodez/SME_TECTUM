import React, { useState, useEffect } from 'react';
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

const DeliveryManagement = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [filters, setFilters] = useState({ entry_year: new Date().getFullYear(), entry_month: new Date().getMonth() + 1 });
  const [summary, setSummary] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    company_id: 1,
    entry_month: new Date().getMonth() + 1,
    entry_year: new Date().getFullYear(),
    total_orders_received: 0,
    order_delivered_on_time: 0,
    orders_delayed: 0,
    average_lead_time_days: 0,
    delay_reasons: '',
    created_by: 1
  });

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
      const response = await fetch(`/api/delivery-entries?entry_year=${filters.entry_year}&entry_month=${filters.entry_month}`);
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
      const response = await fetch(`/api/delivery-summary?company_id=1&entry_year=${filters.entry_year}`);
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
      const url = editingEntry 
        ? `/api/delivery-entries/${editingEntry.delivery_entry_id}`
        : '/api/delivery-entries';
      
      const method = editingEntry ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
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
        const response = await fetch(`/api/delivery-entries/${id}`, { method: 'DELETE' });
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
      company_id: entry.company_id,
      entry_month: entry.entry_month,
      entry_year: entry.entry_year,
      total_orders_received: entry.total_orders_received,
      order_delivered_on_time: entry.order_delivered_on_time,
      orders_delayed: entry.orders_delayed,
      average_lead_time_days: entry.average_lead_time_days,
      delay_reasons: entry.delay_reasons || '',
      created_by: entry.created_by || 1,
      on_time_delivery_percent: entry.on_time_delivery_percent
    });
    setShowModal(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      company_id: 1,
      entry_month: new Date().getMonth() + 1,
      entry_year: new Date().getFullYear(),
      total_orders_received: 0,
      order_delivered_on_time: 0,
      orders_delayed: 0,
      average_lead_time_days: 0,
      delay_reasons: '',
      created_by: 1
    });
  };

  // Get month name
  const getMonthName = (month) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1];
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Delivery Performance Dashboard</h1>
              <p className="text-gray-600 mt-1">Manage monthly delivery entries and track KPIs</p>
            </div>
            <button
              onClick={() => {
                setEditingEntry(null);
                resetForm();
                setShowModal(true);
              }}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
            >
              <Plus size={20} />
              Add New Entry
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Avg On-Time Delivery</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">
                    {summary.avg_on_time_percentage ? summary.avg_on_time_percentage.toFixed(1) : 0}%
                  </p>
                </div>
                <div className="bg-green-100 rounded-full p-3">
                  <Truck className="text-green-600" size={24} />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Total Orders</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{summary.total_orders || 0}</p>
                </div>
                <div className="bg-blue-100 rounded-full p-3">
                  <Package className="text-blue-600" size={24} />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">On-Time Deliveries</p>
                  <p className="text-2xl font-bold text-green-600 mt-1">{summary.total_on_time_deliveries || 0}</p>
                </div>
                <div className="bg-green-100 rounded-full p-3">
                  <TrendingUp className="text-green-600" size={24} />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">Delayed Orders</p>
                  <p className="text-2xl font-bold text-orange-600 mt-1">{summary.total_delayed_orders || 0}</p>
                </div>
                <div className="bg-orange-100 rounded-full p-3">
                  <AlertCircle className="text-orange-600" size={24} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
              <select
                value={filters.entry_year}
                onChange={(e) => setFilters({ ...filters, entry_year: parseInt(e.target.value) })}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-green-500 focus:border-green-500"
              >
                {[2023, 2024, 2025, 2026].map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Month</label>
              <select
                value={filters.entry_month}
                onChange={(e) => setFilters({ ...filters, entry_month: parseInt(e.target.value) })}
                className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-green-500 focus:border-green-500"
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
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2"
            >
              <Search size={18} />
              Apply Filters
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Month</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Orders</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">On-Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Delayed</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">On-Time %</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Avg Lead Time</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center">
                      <div className="flex justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                      </div>
                    </td>
                  </tr>
                ) : entries.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-gray-500">
                      No delivery entries found
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.delivery_entry_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Calendar size={16} className="text-gray-400" />
                          <span className="text-sm font-medium text-gray-900">
                            {getMonthName(entry.entry_month)} {entry.entry_year}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{entry.total_orders_received}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-green-600 font-medium">{entry.order_delivered_on_time}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-orange-600">{entry.orders_delayed}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2 w-20">
                            <div 
                              className="bg-green-600 rounded-full h-2" 
                              style={{ width: `${entry.on_time_delivery_percent}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-semibold text-gray-900">{entry.on_time_delivery_percent}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{entry.average_lead_time_days} days</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(entry)}
                            className="text-blue-600 hover:text-blue-800 transition-colors"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(entry.delivery_entry_id)}
                            className="text-red-600 hover:text-red-800 transition-colors"
                          >
                            <Trash2 size={18} />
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

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">
                {editingEntry ? 'Edit Delivery Entry' : 'Add New Delivery Entry'}
              </h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  setEditingEntry(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Month *</label>
                  <select
                    name="entry_month"
                    value={formData.entry_month}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-green-500 focus:border-green-500"
                    required
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                      <option key={month} value={month}>{getMonthName(month)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Year *</label>
                  <select
                    name="entry_year"
                    value={formData.entry_year}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-green-500 focus:border-green-500"
                    required
                  >
                    {[2023, 2024, 2025, 2026].map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Total Orders Received *</label>
                  <input
                    type="number"
                    name="total_orders_received"
                    value={formData.total_orders_received}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-green-500 focus:border-green-500"
                    required
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Orders Delivered On Time *</label>
                  <input
                    type="number"
                    name="order_delivered_on_time"
                    value={formData.order_delivered_on_time}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-green-500 focus:border-green-500"
                    required
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Orders Delayed (Auto-calculated)</label>
                  <input
                    type="number"
                    value={formData.orders_delayed}
                    className="w-full border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-gray-600"
                    disabled
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">On-Time Delivery % (Auto-calculated)</label>
                  <input
                    type="text"
                    value={`${formData.on_time_delivery_percent}%`}
                    className="w-full border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-gray-600"
                    disabled
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Average Lead Time (Days)</label>
                  <input
                    type="number"
                    name="average_lead_time_days"
                    value={formData.average_lead_time_days}
                    onChange={handleInputChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-green-500 focus:border-green-500"
                    step="0.01"
                    min="0"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delay Reasons</label>
                  <textarea
                    name="delay_reasons"
                    value={formData.delay_reasons}
                    onChange={handleInputChange}
                    rows="3"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-green-500 focus:border-green-500"
                    placeholder="Explain reasons for delays if any..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingEntry(null);
                    resetForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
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