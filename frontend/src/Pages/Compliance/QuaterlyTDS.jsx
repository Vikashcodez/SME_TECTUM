// TDSQuarterlyReturns.jsx
import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { 
  Plus, 
  Edit, 
  Eye, 
  Save, 
  X, 
  AlertCircle, 
  CheckCircle,
  Search,
  Calendar,
  FileText,
  DollarSign,
  Clock,
  Check,
  RefreshCw,
  TrendingUp,
  PieChart,
  Building,
  FileCheck,
  Layers
} from 'lucide-react';

import { AuthContext } from '../../context/AuthContext';

const API_URL = `${import.meta.env.VITE_API_URL}/tds-quarterly`;

const TDSQuarterlyReturns = () => {
  // State for entries list
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user } = useContext(AuthContext);
  const company_id = user?.company_id || '';
  
  // State for form
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [formData, setFormData] = useState({
    year: '',
    quarter: '',
    form24q_due_date: '',
    form24q_filed_date: '',
    form26q_due_date: '',
    form26q_filed_date: '',
    form24q_tds_amount: '',
    form26q_tds_amount: ''
  });

  // State for view details
  const [showDetails, setShowDetails] = useState(false);
  const [viewingEntry, setViewingEntry] = useState(null);

  // State for search/filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterQuarter, setFilterQuarter] = useState('');
  const [filterYear, setFilterYear] = useState('');

  // State for pagination
  const [pagination, setPagination] = useState({
    limit: 10,
    offset: 0,
    total: 0,
    currentPage: 1,
    totalPages: 1
  });

  const quarters = [
    'Q1 (Apr-Jun)',
    'Q2 (Jul-Sep)',
    'Q3 (Oct-Dec)',
    'Q4 (Jan-Mar)'
  ];

  // Generate years for filter (from current year going back 10 years)
  const generateYears = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear; i >= currentYear - 10; i--) {
      years.push(i);
    }
    return years;
  };

  const availableYears = generateYears();

  // Fetch all entries with query parameters
  const fetchEntries = async () => {
    setLoading(true);
    try {
      // Build query parameters
      const params = new URLSearchParams();
      
      // Always include company_id if available
      if (company_id) {
        params.append('company_id', company_id);
      }
      
      // Add filters
      if (filterYear) {
        params.append('year', filterYear);
      }
      
      if (filterQuarter) {
        params.append('quarter', filterQuarter);
      }
      
      // Add pagination
      params.append('limit', pagination.limit);
      params.append('offset', pagination.offset);
      
      const url = `${API_URL}?${params.toString()}`;
      console.log('Fetching URL:', url);
      
      const response = await axios.get(url);
      
      console.log('API Response:', response.data);
      
      // Get data from response
      const entriesData = response.data?.data || [];
      const paginationData = response.data?.pagination || {};
      
      console.log('Entries Data:', entriesData);
      console.log('Pagination:', paginationData);
      
      setEntries(entriesData || []);
      
      // Update pagination state
      setPagination(prev => ({
        ...prev,
        total: paginationData.total || 0,
        totalPages: paginationData.totalPages || 1,
        currentPage: paginationData.currentPage || 1
      }));
      
      setError('');
    } catch (err) {
      console.error('API Error:', err);
      setError('Failed to fetch TDS quarterly returns');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch entries when dependencies change
  useEffect(() => {
    if (company_id) {
      fetchEntries();
    }
  }, [company_id, filterQuarter, filterYear, pagination.offset, pagination.limit]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      year: '',
      quarter: '',
      form24q_due_date: '',
      form24q_filed_date: '',
      form26q_due_date: '',
      form26q_filed_date: '',
      form24q_tds_amount: '',
      form26q_tds_amount: ''
    });
    setIsEditing(false);
    setSelectedEntry(null);
    setError('');
    setSuccess('');
  };

  // Handle form submit (create/update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const submitData = {
        ...formData,
        company_id: company_id
      };

      if (isEditing && selectedEntry) {
        // Update - don't allow company_id change during edit
        const updateData = { ...submitData };
        delete updateData.company_id; // Remove company_id from update
        const response = await axios.put(`${API_URL}/${selectedEntry.tds_return_id}`, updateData);
        setSuccess('TDS quarterly return updated successfully!');
        // Reset to first page to see updated entry
        setPagination(prev => ({ ...prev, offset: 0, currentPage: 1 }));
        await fetchEntries();
      } else {
        // Create
        const response = await axios.post(API_URL, submitData);
        setSuccess('TDS quarterly return created successfully!');
        // Reset to first page to see new entry
        setPagination(prev => ({ ...prev, offset: 0, currentPage: 1 }));
        await fetchEntries();
      }

      setTimeout(() => {
        setShowForm(false);
        resetForm();
        setSuccess('');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  // Handle edit
  const handleEdit = (entry) => {
    setSelectedEntry(entry);
    setFormData({
      year: entry.year || '',
      quarter: entry.quarter || '',
      form24q_due_date: entry.form24q_due_date ? entry.form24q_due_date.split('T')[0] : '',
      form24q_filed_date: entry.form24q_filed_date ? entry.form24q_filed_date.split('T')[0] : '',
      form26q_due_date: entry.form26q_due_date ? entry.form26q_due_date.split('T')[0] : '',
      form26q_filed_date: entry.form26q_filed_date ? entry.form26q_filed_date.split('T')[0] : '',
      form24q_tds_amount: entry.form24q_tds_amount || '',
      form26q_tds_amount: entry.form26q_tds_amount || ''
    });
    setIsEditing(true);
    setShowForm(true);
    setShowDetails(false);
  };

  // Handle view details
  const handleViewDetails = (entry) => {
    setViewingEntry(entry);
    setShowDetails(true);
    setShowForm(false);
  };

  // Handle page change
  const handlePageChange = (newPage) => {
    const newOffset = (newPage - 1) * pagination.limit;
    setPagination(prev => ({
      ...prev,
      offset: newOffset,
      currentPage: newPage
    }));
  };

  // Handle limit change
  const handleLimitChange = (newLimit) => {
    setPagination(prev => ({
      ...prev,
      limit: newLimit,
      offset: 0,
      currentPage: 1
    }));
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  // Status badge colors for Form 24Q
  const getForm24QStatus = (entry) => {
    if (!entry.form24q_filed_date) return { color: 'bg-red-100 text-red-800', text: 'Not Filed' };
    if (entry.form24q_filed_date && entry.form24q_due_date && 
        new Date(entry.form24q_filed_date) > new Date(entry.form24q_due_date)) {
      return { color: 'bg-yellow-100 text-yellow-800', text: 'Delayed' };
    }
    return { color: 'bg-green-100 text-green-800', text: 'Filed' };
  };

  // Status badge colors for Form 26Q
  const getForm26QStatus = (entry) => {
    if (!entry.form26q_filed_date) return { color: 'bg-red-100 text-red-800', text: 'Not Filed' };
    if (entry.form26q_filed_date && entry.form26q_due_date && 
        new Date(entry.form26q_filed_date) > new Date(entry.form26q_due_date)) {
      return { color: 'bg-yellow-100 text-yellow-800', text: 'Delayed' };
    }
    return { color: 'bg-green-100 text-green-800', text: 'Filed' };
  };

  // Calculate totals
  const totalForm24Q = entries.reduce((sum, entry) => sum + (Number(entry.form24q_tds_amount) || 0), 0);
  const totalForm26Q = entries.reduce((sum, entry) => sum + (Number(entry.form26q_tds_amount) || 0), 0);
  const totalTDS = totalForm24Q + totalForm26Q;

  if (!company_id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-md">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">No Company Assigned</h2>
          <p className="text-gray-500">Please contact your administrator to assign a company to your account.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="bg-green-600 p-3 rounded-xl">
                <Layers className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">TDS Quarterly Returns</h1>
                <p className="text-sm text-gray-500">Manage TDS quarterly returns (Form 24Q & 26Q)</p>
                {company_id && (
                  <p className="text-xs text-gray-400 mt-1">Company ID: {company_id}</p>
                )}
              </div>
            </div>
            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
                setShowDetails(false);
              }}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-xl transition-all shadow-md hover:shadow-lg transform hover:scale-105"
            >
              <Plus className="w-5 h-5" />
              <span className="font-medium">New Quarterly Return</span>
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        {entries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Returns</p>
                  <p className="text-2xl font-bold text-gray-900">{entries.length}</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <FileCheck className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Form 24Q Total</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(totalForm24Q)}</p>
                </div>
                <div className="bg-green-100 p-3 rounded-lg">
                  <FileText className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Form 26Q Total</p>
                  <p className="text-2xl font-bold text-blue-600">{formatCurrency(totalForm26Q)}</p>
                </div>
                <div className="bg-purple-100 p-3 rounded-lg">
                  <FileText className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total TDS Amount</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalTDS)}</p>
                </div>
                <div className="bg-yellow-100 p-3 rounded-lg">
                  <PieChart className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl flex items-center space-x-2 animate-fade-in">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <span>{success}</span>
          </div>
        )}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Section */}
        {showForm && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200 animate-slide-down">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                {isEditing ? 'Edit TDS Quarterly Return' : 'Create New TDS Quarterly Return'}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Year */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Year <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="year"
                    value={formData.year}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select year</option>
                    {availableYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>

                {/* Quarter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quarter <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="quarter"
                    value={formData.quarter}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select quarter</option>
                    {quarters.map(quarter => (
                      <option key={quarter} value={quarter}>{quarter}</option>
                    ))}
                  </select>
                </div>

                {/* Form 24Q - Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Form 24Q - Due Date
                  </label>
                  <input
                    type="date"
                    name="form24q_due_date"
                    value={formData.form24q_due_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Form 24Q - Filed Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Form 24Q - Filed Date
                  </label>
                  <input
                    type="date"
                    name="form24q_filed_date"
                    value={formData.form24q_filed_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Form 26Q - Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Form 26Q - Due Date
                  </label>
                  <input
                    type="date"
                    name="form26q_due_date"
                    value={formData.form26q_due_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Form 26Q - Filed Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Form 26Q - Filed Date
                  </label>
                  <input
                    type="date"
                    name="form26q_filed_date"
                    value={formData.form26q_filed_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Form 24Q - TDS Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Form 24Q - TDS Amount (₹)
                  </label>
                  <input
                    type="number"
                    name="form24q_tds_amount"
                    value={formData.form24q_tds_amount}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    placeholder="0.00"
                  />
                </div>

                {/* Form 26Q - TDS Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Form 26Q - TDS Amount (₹)
                  </label>
                  <input
                    type="number"
                    name="form26q_tds_amount"
                    value={formData.form26q_tds_amount}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex items-center space-x-4 pt-4 border-t border-gray-200">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isEditing ? 'Update Return' : 'Create Return'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="flex items-center space-x-2 border border-gray-300 hover:bg-gray-50 text-gray-700 px-6 py-2.5 rounded-xl transition-all"
                >
                  <X className="w-4 h-4" />
                  <span>Cancel</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Details View */}
        {showDetails && viewingEntry && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200 animate-slide-down">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">TDS Quarterly Return Details</h2>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => handleEdit(viewingEntry)}
                  className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition-all"
                >
                  <Edit className="w-4 h-4" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setShowDetails(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Year</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">{viewingEntry.year}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Quarter</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">{viewingEntry.quarter}</p>
              </div>
              
              {/* Form 24Q Section */}
              <div className="bg-gray-50 rounded-xl p-4 col-span-1 md:col-span-2 lg:col-span-3">
                <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                  <FileText className="w-4 h-4 mr-2 text-green-600" />
                  Form 24Q Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase">Due Date</label>
                    <p className="text-sm font-semibold text-gray-900 mt-1">
                      {viewingEntry.form24q_due_date ? new Date(viewingEntry.form24q_due_date).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase">Filed Date</label>
                    <p className="text-sm font-semibold text-gray-900 mt-1">
                      {viewingEntry.form24q_filed_date ? new Date(viewingEntry.form24q_filed_date).toLocaleDateString() : 'Not Filed'}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase">Status</label>
                    <p className="mt-1">
                      <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getForm24QStatus(viewingEntry).color}`}>
                        {getForm24QStatus(viewingEntry).text}
                      </span>
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase">TDS Amount</label>
                    <p className="text-sm font-bold text-green-600 mt-1">
                      {formatCurrency(viewingEntry.form24q_tds_amount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Form 26Q Section */}
              <div className="bg-gray-50 rounded-xl p-4 col-span-1 md:col-span-2 lg:col-span-3">
                <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                  <FileText className="w-4 h-4 mr-2 text-blue-600" />
                  Form 26Q Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase">Due Date</label>
                    <p className="text-sm font-semibold text-gray-900 mt-1">
                      {viewingEntry.form26q_due_date ? new Date(viewingEntry.form26q_due_date).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase">Filed Date</label>
                    <p className="text-sm font-semibold text-gray-900 mt-1">
                      {viewingEntry.form26q_filed_date ? new Date(viewingEntry.form26q_filed_date).toLocaleDateString() : 'Not Filed'}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase">Status</label>
                    <p className="mt-1">
                      <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getForm26QStatus(viewingEntry).color}`}>
                        {getForm26QStatus(viewingEntry).text}
                      </span>
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase">TDS Amount</label>
                    <p className="text-sm font-bold text-blue-600 mt-1">
                      {formatCurrency(viewingEntry.form26q_tds_amount)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 col-span-1 md:col-span-2 lg:col-span-3">
                <label className="text-xs font-medium text-gray-500 uppercase">Created At</label>
                <p className="text-sm text-gray-700 mt-1">
                  {new Date(viewingEntry.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* List View */}
        {!showForm && !showDetails && (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200">
            {/* Search and Filter Bar */}
            <div className="p-6 border-b border-gray-200 bg-gray-50">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by quarter or amount..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>
                <div className="flex items-center space-x-3">
                  <select
                    value={filterQuarter}
                    onChange={(e) => setFilterQuarter(e.target.value)}
                    className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">All Quarters</option>
                    {quarters.map(quarter => (
                      <option key={quarter} value={quarter}>{quarter}</option>
                    ))}
                  </select>
                  <select
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                    className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">All Years</option>
                    {availableYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setFilterQuarter('');
                      setFilterYear('');
                      setPagination(prev => ({ ...prev, offset: 0, currentPage: 1 }));
                    }}
                    className="px-4 py-2.5 text-gray-600 hover:bg-gray-200 rounded-xl transition-all"
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Entries Table */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="flex items-center space-x-3">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                  <span className="text-gray-500">Loading TDS quarterly returns...</span>
                </div>
              </div>
            ) : entries.length === 0 ? (
              <div className="text-center py-20">
                <Layers className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900">No TDS quarterly returns found for your company</h3>
                <p className="text-gray-500 mt-1">Start by creating a new TDS quarterly return</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quarter</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Form 24Q</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Form 26Q</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total TDS</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {entries.map((entry) => {
                      const form24QStatus = getForm24QStatus(entry);
                      const form26QStatus = getForm26QStatus(entry);
                      const totalAmount = (Number(entry.form24q_tds_amount) || 0) + (Number(entry.form26q_tds_amount) || 0);
                      
                      return (
                        <tr key={entry.tds_return_id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-sm text-gray-500">#{entry.tds_return_id}</td>
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{entry.year}</td>
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{entry.quarter}</td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${form24QStatus.color}`}>
                              {form24QStatus.text}
                            </span>
                            <div className="text-xs text-gray-500 mt-1">
                              {formatCurrency(entry.form24q_tds_amount)}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${form26QStatus.color}`}>
                              {form26QStatus.text}
                            </span>
                            <div className="text-xs text-gray-500 mt-1">
                              {formatCurrency(entry.form26q_tds_amount)}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 font-bold">
                            {formatCurrency(totalAmount)}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end space-x-2">
                              <button
                                onClick={() => handleViewDetails(entry)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                title="View Details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleEdit(entry)}
                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-all"
                                title="Edit Entry"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer Stats with Pagination */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="text-sm text-gray-500">
                  Showing {entries.length} of {pagination.total} quarterly returns for your company
                </div>
                
                {/* Pagination Controls */}
                {pagination.totalPages > 1 && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handlePageChange(pagination.currentPage - 1)}
                      disabled={pagination.currentPage === 1}
                      className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-gray-600">
                      Page {pagination.currentPage} of {pagination.totalPages}
                    </span>
                    <button
                      onClick={() => handlePageChange(pagination.currentPage + 1)}
                      disabled={pagination.currentPage === pagination.totalPages}
                      className="px-3 py-1 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      Next
                    </button>
                  </div>
                )}
                
                {/* Limit selector */}
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">Show:</span>
                  <select
                    value={pagination.limit}
                    onChange={(e) => handleLimitChange(Number(e.target.value))}
                    className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .animate-slide-down {
          animation: slideDown 0.3s ease-out;
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default TDSQuarterlyReturns;