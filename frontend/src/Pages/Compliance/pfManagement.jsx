// PFFilingManagement.jsx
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
  TrendingDown,
  PieChart,
  Building
} from 'lucide-react';

import { AuthContext } from '../../context/AuthContext';

const API_URL = 'http://localhost:5000/api/pf-filing';

const PFFilingManagement = () => {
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
    filing_month: '',
    year: '',
    due_date: '',
    filed_date: '',
    payment_due_date: '',
    payment_date: '',
    employer_contribution: '',
    employee_contribution: ''
  });

  // State for view details
  const [showDetails, setShowDetails] = useState(false);
  const [viewingEntry, setViewingEntry] = useState(null);

  // State for search/filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterMonth, setFilterMonth] = useState('');

  // State for pagination
  const [pagination, setPagination] = useState({
    limit: 10,
    offset: 0,
    total: 0,
    currentPage: 1,
    totalPages: 1
  });

  // State for summary statistics
  const [summary, setSummary] = useState({
    total_filings: 0,
    filed_count: 0,
    pending_count: 0,
    overdue_count: 0,
    avg_delay_days: null
  });

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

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
      
      if (filterMonth) {
        params.append('filing_month', filterMonth);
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
      const summaryData = response.data?.summary || {};
      
      console.log('Entries Data:', entriesData);
      console.log('Pagination:', paginationData);
      console.log('Summary:', summaryData);
      
      setEntries(entriesData);
      
      // Update pagination state
      setPagination(prev => ({
        ...prev,
        total: paginationData.total || 0,
        totalPages: paginationData.totalPages || 1,
        currentPage: paginationData.currentPage || 1
      }));
      
      // Update summary statistics
      setSummary(summaryData);
      
      setError('');
    } catch (err) {
      console.error('API Error:', err);
      setError('Failed to fetch PF filing entries');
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
  }, [company_id, filterYear, filterMonth, pagination.offset, pagination.limit]);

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
      filing_month: '',
      year: '',
      due_date: '',
      filed_date: '',
      payment_due_date: '',
      payment_date: '',
      employer_contribution: '',
      employee_contribution: ''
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
        const response = await axios.put(`${API_URL}/${selectedEntry.pf_filing_id}`, updateData);
        setSuccess('PF filing updated successfully!');
        // Reset to first page to see updated entry
        setPagination(prev => ({ ...prev, offset: 0, currentPage: 1 }));
        await fetchEntries();
      } else {
        // Create
        const response = await axios.post(API_URL, submitData);
        setSuccess('PF filing created successfully!');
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
      filing_month: entry.filing_month || '',
      year: entry.year || '',
      due_date: entry.due_date ? entry.due_date.split('T')[0] : '',
      filed_date: entry.filed_date ? entry.filed_date.split('T')[0] : '',
      payment_due_date: entry.payment_due_date ? entry.payment_due_date.split('T')[0] : '',
      payment_date: entry.payment_date ? entry.payment_date.split('T')[0] : '',
      employer_contribution: entry.employer_contribution || '',
      employee_contribution: entry.employee_contribution || ''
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

  // Get unique years for filter (from entries)
  const uniqueYears = [...new Set(entries.map(e => e.year))].filter(Boolean).sort().reverse();

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  // Status badge colors
  const getStatusColor = (entry) => {
    if (!entry.filed_date) return 'bg-red-100 text-red-800';
    if (entry.filed_date && entry.due_date && new Date(entry.filed_date) > new Date(entry.due_date)) {
      return 'bg-yellow-100 text-yellow-800';
    }
    return 'bg-green-100 text-green-800';
  };

  const getStatusText = (entry) => {
    if (!entry.filed_date) return 'Not Filed';
    if (entry.filed_date && entry.due_date && new Date(entry.filed_date) > new Date(entry.due_date)) {
      return 'Delayed';
    }
    return 'On Time';
  };

  // Calculate totals from current entries
  const totalEmployerContribution = entries.reduce((sum, entry) => sum + (Number(entry.employer_contribution) || 0), 0);
  const totalEmployeeContribution = entries.reduce((sum, entry) => sum + (Number(entry.employee_contribution) || 0), 0);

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
                <FileText className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">PF Filing Tracker</h1>
                <p className="text-sm text-gray-500">Manage Provident Fund filing entries</p>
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
              <span className="font-medium">New Filing</span>
            </button>
          </div>
        </div>

        {/* Stats Cards - Using summary from API */}
        {entries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Filings</p>
                  <p className="text-2xl font-bold text-gray-900">{summary.total_filings || entries.length}</p>
                </div>
                <div className="bg-blue-100 p-3 rounded-lg">
                  <FileText className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Employer Contribution</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(totalEmployerContribution)}</p>
                </div>
                <div className="bg-green-100 p-3 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Employee Contribution</p>
                  <p className="text-2xl font-bold text-blue-600">{formatCurrency(totalEmployeeContribution)}</p>
                </div>
                <div className="bg-purple-100 p-3 rounded-lg">
                  <TrendingDown className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Contributions</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalEmployerContribution + totalEmployeeContribution)}</p>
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
                {isEditing ? 'Edit PF Filing' : 'Create New PF Filing'}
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
                {/* Filing Month */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Filing Month <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="filing_month"
                    value={formData.filing_month}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select month</option>
                    {months.map(month => (
                      <option key={month} value={month}>{month}</option>
                    ))}
                  </select>
                </div>

                {/* Year */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Year <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="year"
                    value={formData.year}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    placeholder="e.g., 2025"
                    min="2000"
                    max="2100"
                  />
                </div>

                {/* Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date
                  </label>
                  <input
                    type="date"
                    name="due_date"
                    value={formData.due_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Filed Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Filed Date
                  </label>
                  <input
                    type="date"
                    name="filed_date"
                    value={formData.filed_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Payment Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Due Date
                  </label>
                  <input
                    type="date"
                    name="payment_due_date"
                    value={formData.payment_due_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Payment Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    name="payment_date"
                    value={formData.payment_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Employer Contribution */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employer Contribution (₹)
                  </label>
                  <input
                    type="number"
                    name="employer_contribution"
                    value={formData.employer_contribution}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    placeholder="0.00"
                  />
                </div>

                {/* Employee Contribution */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Employee Contribution (₹)
                  </label>
                  <input
                    type="number"
                    name="employee_contribution"
                    value={formData.employee_contribution}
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
                  <span>{isEditing ? 'Update Filing' : 'Create Filing'}</span>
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
              <h2 className="text-xl font-bold text-gray-900">PF Filing Details</h2>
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
                <label className="text-xs font-medium text-gray-500 uppercase">Company</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {viewingEntry.company_name || `Company ${viewingEntry.company_id}`}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Filing Month</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">{viewingEntry.filing_month}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Year</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">{viewingEntry.year}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Status</label>
                <p className="mt-1">
                  <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getStatusColor(viewingEntry)}`}>
                    {getStatusText(viewingEntry)}
                  </span>
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Due Date</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {viewingEntry.due_date ? new Date(viewingEntry.due_date).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Filed Date</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {viewingEntry.filed_date ? new Date(viewingEntry.filed_date).toLocaleDateString() : 'Not Filed'}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Payment Due Date</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {viewingEntry.payment_due_date ? new Date(viewingEntry.payment_due_date).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Payment Date</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {viewingEntry.payment_date ? new Date(viewingEntry.payment_date).toLocaleDateString() : 'Not Paid'}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Employer Contribution</label>
                <p className="text-lg font-semibold text-green-600 mt-1">
                  {formatCurrency(viewingEntry.employer_contribution)}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Employee Contribution</label>
                <p className="text-lg font-semibold text-blue-600 mt-1">
                  {formatCurrency(viewingEntry.employee_contribution)}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Total Contribution</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {formatCurrency((Number(viewingEntry.employer_contribution) || 0) + (Number(viewingEntry.employee_contribution) || 0))}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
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
                    placeholder="Search by month or year..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>
                <div className="flex items-center space-x-3">
                  <select
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">All Months</option>
                    {months.map(month => (
                      <option key={month} value={month}>{month}</option>
                    ))}
                  </select>
                  <select
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                    className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">All Years</option>
                    {uniqueYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setFilterMonth('');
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
                  <span className="text-gray-500">Loading PF filings...</span>
                </div>
              </div>
            ) : entries.length === 0 ? (
              <div className="text-center py-20">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900">No PF filings found for your company</h3>
                <p className="text-gray-500 mt-1">Start by creating a new PF filing entry</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Month</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employer</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {entries.map((entry) => (
                      <tr key={entry.pf_filing_id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm text-gray-500">#{entry.pf_filing_id}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <Building className="w-4 h-4 text-gray-400" />
                            <span className="text-sm font-medium text-gray-900">
                              {entry.company_name || `Company ${entry.company_id}`}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{entry.filing_month}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{entry.year}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(entry)}`}>
                            {getStatusText(entry)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-green-600 font-medium">
                          {formatCurrency(entry.employer_contribution)}
                        </td>
                        <td className="px-6 py-4 text-sm text-blue-600 font-medium">
                          {formatCurrency(entry.employee_contribution)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 font-bold">
                          {formatCurrency((Number(entry.employer_contribution) || 0) + (Number(entry.employee_contribution) || 0))}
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
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Footer Stats with Pagination */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="text-sm text-gray-500">
                  Showing {entries.length} of {pagination.total} filings for your company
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

export default PFFilingManagement;