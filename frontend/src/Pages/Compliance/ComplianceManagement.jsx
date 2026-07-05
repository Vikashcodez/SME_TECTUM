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
  Filter,
  ChevronDown,
  Calendar,
  Building,
  FileText,
  Shield,
  Clock,
  Check,
  RefreshCw
} from 'lucide-react';

import { AuthContext } from '../../context/AuthContext';

const ComplianceManagement = () => {
  // State for entries list
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user } = useContext(AuthContext);
  const company_id = user?.company_id || '';

  const API_URL = `${import.meta.env.VITE_API_URL}/compliance-monthly`;  
  
  // State for form
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [formData, setFormData] = useState({
    financial_year: '',
    gst_filing_status: '',
    gst_due_date: '',
    gst_actual_filing_date: '',
    gst_payment_delay_days: 0,
    gst_compliance_status: '',
    filing_discipline: '',
    license_status: '',
    regulatory_notice_status: '',
    environmental_compliance: true,
    consent_renewals_pending: false,
    created_by: user?.user_id || 1
  });

  // State for view details
  const [showDetails, setShowDetails] = useState(false);
  const [viewingEntry, setViewingEntry] = useState(null);

  // State for search/filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterYear, setFilterYear] = useState('');
  
  // State for pagination
  const [pagination, setPagination] = useState({
    limit: 10,
    offset: 0,
    total: 0,
    currentPage: 1,
    totalPages: 1
  });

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
        params.append('financial_year', filterYear);
      }
      
      if (filterStatus) {
        params.append('gst_compliance_status', filterStatus);
      }
      
      if (searchTerm) {
        params.append('search', searchTerm);
      }
      
      // Add pagination
      params.append('limit', pagination.limit);
      params.append('offset', pagination.offset);
      
      const url = `${API_URL}?${params.toString()}`;
      console.log('Fetching URL:', url); // Debug log
      
      const response = await axios.get(url);
      
      console.log('API Response:', response.data); // Debug log
      
      // Get data from response
      const entriesData = response.data?.data || [];
      const paginationData = response.data?.pagination || {};
      const statusCounts = response.data?.status_counts || {};
      
      console.log('Entries Data:', entriesData); // Debug log
      console.log('Pagination:', paginationData);
      console.log('Status Counts:', statusCounts);
      
      setEntries(entriesData);
      
      // Update pagination state
      setPagination(prev => ({
        ...prev,
        total: paginationData.total || 0,
        totalPages: paginationData.totalPages || 1,
        currentPage: paginationData.currentPage || 1
      }));
      
      // You can also store status counts if needed
      // setStatusCounts(statusCounts);
      
      setError('');
    } catch (err) {
      console.error('API Error:', err);
      setError('Failed to fetch entries');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch entries when dependencies change
  useEffect(() => {
    fetchEntries();
  }, [company_id, filterYear, filterStatus, searchTerm, pagination.offset, pagination.limit]);

  // Update formData when user changes
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      created_by: user?.user_id || 1
    }));
  }, [user]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      financial_year: '',
      gst_filing_status: '',
      gst_due_date: '',
      gst_actual_filing_date: '',
      gst_payment_delay_days: 0,
      gst_compliance_status: '',
      filing_discipline: '',
      license_status: '',
      regulatory_notice_status: '',
      environmental_compliance: true,
      consent_renewals_pending: false,
      created_by: user?.user_id || 1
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
      // Prepare data with company_id from context
      const submitData = {
        ...formData,
        company_id: company_id || null,
        created_by: user?.user_id || 1
      };

      if (isEditing && selectedEntry) {
        // Update - don't allow company_id change during edit
        const updateData = { ...submitData };
        delete updateData.company_id; // Remove company_id from update
        const response = await axios.put(`${API_URL}/${selectedEntry.compliance_id}`, updateData);
        setSuccess('Entry updated successfully!');
        await fetchEntries(); // Refresh data
      } else {
        // Create
        const response = await axios.post(API_URL, submitData);
        setSuccess('Entry created successfully!');
        // Reset to first page to see new entry
        setPagination(prev => ({ ...prev, offset: 0 }));
        await fetchEntries(); // Refresh data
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
      financial_year: entry.financial_year || '',
      gst_filing_status: entry.gst_filing_status || '',
      gst_due_date: entry.gst_due_date ? entry.gst_due_date.split('T')[0] : '',
      gst_actual_filing_date: entry.gst_actual_filing_date ? entry.gst_actual_filing_date.split('T')[0] : '',
      gst_payment_delay_days: entry.gst_payment_delay_days || 0,
      gst_compliance_status: entry.gst_compliance_status || '',
      filing_discipline: entry.filing_discipline || '',
      license_status: entry.license_status || '',
      regulatory_notice_status: entry.regulatory_notice_status || '',
      environmental_compliance: entry.environmental_compliance !== undefined ? entry.environmental_compliance : true,
      consent_renewals_pending: entry.consent_renewals_pending || false,
      created_by: entry.created_by || user?.user_id || 1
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

  // Get unique years for filter
  // Note: This now comes from the API, but we can still compute from entries
  const uniqueYears = [...new Set(entries.map(e => e.financial_year))].filter(Boolean).sort().reverse();

  // Status badge colors
  const getStatusColor = (status) => {
    const colors = {
      'Fully Compliant': 'bg-green-100 text-green-800',
      'Partially Compliant': 'bg-yellow-100 text-yellow-800',
      'On-time': 'bg-green-100 text-green-800',
      'Delayed': 'bg-orange-100 text-orange-800',
      'Not Filed': 'bg-red-100 text-red-800',
      'Valid': 'bg-green-100 text-green-800',
      'Expiring Soon': 'bg-yellow-100 text-yellow-800',
      'Expired': 'bg-red-100 text-red-800',
      'High': 'bg-red-100 text-red-800',
      'Medium': 'bg-yellow-100 text-yellow-800',
      'Low': 'bg-green-100 text-green-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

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
                <h1 className="text-2xl font-bold text-gray-900">Compliance Management</h1>
                <p className="text-sm text-gray-500">Manage monthly compliance entries for companies</p>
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
              <span className="font-medium">New Entry</span>
            </button>
          </div>
        </div>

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
                {isEditing ? 'Edit Compliance Entry' : 'Create New Compliance Entry'}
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
                {/* Financial Year */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Financial Year <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="financial_year"
                    value={formData.financial_year}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    placeholder="e.g., 2025"
                  />
                </div>

                {/* GST Filing Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    GST Filing Status
                  </label>
                  <select
                    name="gst_filing_status"
                    value={formData.gst_filing_status}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select status</option>
                    <option value="On-time">On-time</option>
                    <option value="Delayed">Delayed</option>
                    <option value="Not Filed">Not Filed</option>
                  </select>
                </div>

                {/* GST Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    GST Due Date
                  </label>
                  <input
                    type="date"
                    name="gst_due_date"
                    value={formData.gst_due_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* GST Actual Filing Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Actual Filing Date
                  </label>
                  <input
                    type="date"
                    name="gst_actual_filing_date"
                    value={formData.gst_actual_filing_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>

                {/* Payment Delay Days */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Delay (Days)
                  </label>
                  <input
                    type="number"
                    name="gst_payment_delay_days"
                    value={formData.gst_payment_delay_days}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    min="0"
                  />
                </div>

                {/* GST Compliance Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Compliance Status
                  </label>
                  <select
                    name="gst_compliance_status"
                    value={formData.gst_compliance_status}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select status</option>
                    <option value="Fully Compliant">Fully Compliant</option>
                    <option value="Partially Compliant">Partially Compliant</option>
                  </select>
                </div>

                {/* Filing Discipline */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Filing Discipline
                  </label>
                  <select
                    name="filing_discipline"
                    value={formData.filing_discipline}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select level</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                {/* License Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    License Status
                  </label>
                  <select
                    name="license_status"
                    value={formData.license_status}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select status</option>
                    <option value="Valid">Valid</option>
                    <option value="Expiring Soon">Expiring Soon</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>

                {/* Regulatory Notice Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Regulatory Notice
                  </label>
                  <select
                    name="regulatory_notice_status"
                    value={formData.regulatory_notice_status}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select status</option>
                    <option value="None">None</option>
                    <option value="Minor">Minor</option>
                    <option value="Major">Major</option>
                  </select>
                </div>

                {/* Environmental Compliance */}
                <div className="flex items-center space-x-3 pt-2">
                  <input
                    type="checkbox"
                    name="environmental_compliance"
                    checked={formData.environmental_compliance}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-green-600 rounded border-gray-300 focus:ring-green-500"
                  />
                  <label className="text-sm font-medium text-gray-700">
                    Environmental Compliance
                  </label>
                </div>

                {/* Consent Renewals Pending */}
                <div className="flex items-center space-x-3 pt-2">
                  <input
                    type="checkbox"
                    name="consent_renewals_pending"
                    checked={formData.consent_renewals_pending}
                    onChange={handleInputChange}
                    className="w-5 h-5 text-green-600 rounded border-gray-300 focus:ring-green-500"
                  />
                  <label className="text-sm font-medium text-gray-700">
                    Consent Renewals Pending
                  </label>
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
                  <span>{isEditing ? 'Update Entry' : 'Create Entry'}</span>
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
              <h2 className="text-xl font-bold text-gray-900">Compliance Entry Details</h2>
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
                <label className="text-xs font-medium text-gray-500 uppercase">Company ID</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">{viewingEntry.company_id}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Financial Year</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">{viewingEntry.financial_year}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">GST Filing Status</label>
                <p className="mt-1">
                  <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getStatusColor(viewingEntry.gst_filing_status)}`}>
                    {viewingEntry.gst_filing_status || 'N/A'}
                  </span>
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">GST Due Date</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {viewingEntry.gst_due_date ? new Date(viewingEntry.gst_due_date).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Actual Filing Date</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {viewingEntry.gst_actual_filing_date ? new Date(viewingEntry.gst_actual_filing_date).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Payment Delay</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">{viewingEntry.gst_payment_delay_days} days</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Compliance Status</label>
                <p className="mt-1">
                  <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getStatusColor(viewingEntry.gst_compliance_status)}`}>
                    {viewingEntry.gst_compliance_status || 'N/A'}
                  </span>
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Filing Discipline</label>
                <p className="mt-1">
                  <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getStatusColor(viewingEntry.filing_discipline)}`}>
                    {viewingEntry.filing_discipline || 'N/A'}
                  </span>
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">License Status</label>
                <p className="mt-1">
                  <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getStatusColor(viewingEntry.license_status)}`}>
                    {viewingEntry.license_status || 'N/A'}
                  </span>
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Regulatory Notice</label>
                <p className="mt-1">
                  <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getStatusColor(viewingEntry.regulatory_notice_status)}`}>
                    {viewingEntry.regulatory_notice_status || 'N/A'}
                  </span>
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Environmental Compliance</label>
                <p className="mt-1">
                  {viewingEntry.environmental_compliance ? (
                    <span className="flex items-center space-x-1 text-green-600">
                      <Check className="w-5 h-5" />
                      <span>Compliant</span>
                    </span>
                  ) : (
                    <span className="flex items-center space-x-1 text-red-600">
                      <X className="w-5 h-5" />
                      <span>Non-Compliant</span>
                    </span>
                  )}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Consent Renewals Pending</label>
                <p className="mt-1">
                  {viewingEntry.consent_renewals_pending ? (
                    <span className="text-red-600 font-semibold">Yes</span>
                  ) : (
                    <span className="text-green-600 font-semibold">No</span>
                  )}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Created At</label>
                <p className="text-sm text-gray-700 mt-1">
                  {new Date(viewingEntry.created_at).toLocaleString()}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Last Updated</label>
                <p className="text-sm text-gray-700 mt-1">
                  {new Date(viewingEntry.updated_at).toLocaleString()}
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
                    placeholder="Search by company name or year..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  />
                </div>
                <div className="flex items-center space-x-3">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                  >
                    <option value="">All Status</option>
                    <option value="Fully Compliant">Fully Compliant</option>
                    <option value="Partially Compliant">Partially Compliant</option>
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
                      setFilterStatus('');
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
                  <span className="text-gray-500">Loading entries...</span>
                </div>
              </div>
            ) : entries.length === 0 ? (
              <div className="text-center py-20">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900">No entries found</h3>
                <p className="text-gray-500 mt-1">Start by creating a new compliance entry</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Year</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">GST Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Compliance</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">License</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {entries.map((entry) => (
                      <tr key={entry.compliance_id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm text-gray-500">#{entry.compliance_id}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <Building className="w-4 h-4 text-gray-400" />
                            <span className="text-sm font-medium text-gray-900">
                              {entry.company_name || `Company ${entry.company_id}`}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{entry.financial_year}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(entry.gst_filing_status)}`}>
                            {entry.gst_filing_status || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(entry.gst_compliance_status)}`}>
                            {entry.gst_compliance_status || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(entry.license_status)}`}>
                            {entry.license_status || 'N/A'}
                          </span>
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
                  Showing {entries.length} of {pagination.total} entries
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

export default ComplianceManagement;