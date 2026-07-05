// ComplianceLicenses.jsx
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
  Clock,
  Check,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  CheckCircle as CheckCircleIcon,
  Building,
  Award,
  Shield,
  Filter
} from 'lucide-react';

import { AuthContext } from '../../context/AuthContext';

const API_URL = `${import.meta.env.VITE_API_URL}/compliance-certifications`;

const ComplianceLicenses = () => {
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
    license_name: '',
    expiry_date: ''
  });

  // State for view details
  const [showDetails, setShowDetails] = useState(false);
  const [viewingEntry, setViewingEntry] = useState(null);

  // State for search/filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [statusCounts, setStatusCounts] = useState({
    expired: 0,
    expiring_soon: 0,
    valid: 0
  });

  // Fetch all entries
  const fetchEntries = async () => {
    setLoading(true);
    try {
      const response = await axios.get(API_URL);
      
      console.log('API Response:', response.data); // Debug log
      
      // Get data from response
      const entriesData = response.data?.data || [];
      const statusData = response.data?.status_counts || { expired: 0, expiring_soon: 0, valid: 0 };
      
      console.log('Entries Data:', entriesData); // Debug log
      
      // Convert status counts to numbers (they come as strings from API)
      setStatusCounts({
        expired: parseInt(statusData.expired) || 0,
        expiring_soon: parseInt(statusData.expiring_soon) || 0,
        valid: parseInt(statusData.valid) || 0
      });
      
      // Filter entries by company_id if user has one AND if the entry has company_id field
      // If entries don't have company_id, show all entries
      let filteredData = entriesData;
      
      // Check if the first entry has company_id field
      if (entriesData.length > 0 && entriesData[0].company_id !== undefined) {
        // Filter by company_id
        filteredData = company_id 
          ? entriesData.filter(entry => entry.company_id === parseInt(company_id))
          : entriesData;
      }
      
      console.log('Filtered Data:', filteredData); // Debug log
      
      setEntries(filteredData || []);
      setError('');
    } catch (err) {
      console.error('API Error:', err);
      setError('Failed to fetch compliance licenses');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, [company_id]);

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
      license_name: '',
      expiry_date: ''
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
        company_id: company_id || null
      };

      if (isEditing && selectedEntry) {
        // Update
        const response = await axios.put(`${API_URL}/${selectedEntry.license_id}`, submitData);
        setSuccess('License updated successfully!');
        setEntries(entries.map(entry => 
          entry.license_id === selectedEntry.license_id ? response.data.data : entry
        ));
      } else {
        // Create
        const response = await axios.post(API_URL, submitData);
        setSuccess('License created successfully!');
        setEntries([response.data.data, ...entries]);
      }

      setTimeout(() => {
        setShowForm(false);
        resetForm();
        setSuccess('');
        fetchEntries(); // Refresh to update status counts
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
      license_name: entry.license_name || '',
      expiry_date: entry.expiry_date ? entry.expiry_date.split('T')[0] : ''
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

  // Filter entries
  const filteredEntries = entries.filter(entry => {
    const matchesSearch = 
      entry.license_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Status filtering
    let matchesStatus = true;
    if (entry.expiry_date) {
      const currentDate = new Date();
      const expiryDate = new Date(entry.expiry_date);
      const daysUntilExpiry = Math.ceil((expiryDate - currentDate) / (1000 * 60 * 60 * 24));
      
      if (filterStatus === 'expired') {
        matchesStatus = daysUntilExpiry < 0;
      } else if (filterStatus === 'expiring_soon') {
        matchesStatus = daysUntilExpiry >= 0 && daysUntilExpiry <= 30;
      } else if (filterStatus === 'valid') {
        matchesStatus = daysUntilExpiry > 30;
      }
    }
    
    return matchesSearch && matchesStatus;
  });

  // Get license status
  const getLicenseStatus = (expiryDate) => {
    if (!expiryDate) {
      return { status: 'N/A', color: 'bg-gray-100 text-gray-800', days: 'N/A' };
    }
    
    const currentDate = new Date();
    const expiry = new Date(expiryDate);
    const daysUntilExpiry = Math.ceil((expiry - currentDate) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry < 0) {
      return { status: 'Expired', color: 'bg-red-100 text-red-800', days: Math.abs(daysUntilExpiry) };
    } else if (daysUntilExpiry <= 30) {
      return { status: 'Expiring Soon', color: 'bg-yellow-100 text-yellow-800', days: daysUntilExpiry };
    } else {
      return { status: 'Valid', color: 'bg-green-100 text-green-800', days: daysUntilExpiry };
    }
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-8 border border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="bg-green-600 p-3 rounded-xl">
                <Award className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Compliance Licenses</h1>
                <p className="text-sm text-gray-500">Manage company compliance licenses and certifications</p>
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
              <span className="font-medium">New License</span>
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        {entries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-4 border border-green-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Valid Licenses</p>
                  <p className="text-2xl font-bold text-green-600">{statusCounts.valid}</p>
                </div>
                <div className="bg-green-100 p-3 rounded-lg">
                  <CheckCircleIcon className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-yellow-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Expiring Soon</p>
                  <p className="text-2xl font-bold text-yellow-600">{statusCounts.expiring_soon}</p>
                </div>
                <div className="bg-yellow-100 p-3 rounded-lg">
                  <AlertTriangle className="w-6 h-6 text-yellow-600" />
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-red-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Expired Licenses</p>
                  <p className="text-2xl font-bold text-red-600">{statusCounts.expired}</p>
                </div>
                <div className="bg-red-100 p-3 rounded-lg">
                  <X className="w-6 h-6 text-red-600" />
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
                {isEditing ? 'Edit License' : 'Add New License'}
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* License Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    License Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="license_name"
                    value={formData.license_name}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                    placeholder="e.g., GST Registration, Professional Tax, etc."
                  />
                </div>

                {/* Expiry Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    name="expiry_date"
                    value={formData.expiry_date}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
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
                  <span>{isEditing ? 'Update License' : 'Add License'}</span>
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
              <h2 className="text-xl font-bold text-gray-900">License Details</h2>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">License Name</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">{viewingEntry.license_name}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Status</label>
                <p className="mt-1">
                  <span className={`px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full ${getLicenseStatus(viewingEntry.expiry_date).color}`}>
                    {getLicenseStatus(viewingEntry.expiry_date).status}
                  </span>
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Expiry Date</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {formatDate(viewingEntry.expiry_date)}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4">
                <label className="text-xs font-medium text-gray-500 uppercase">Days Until Expiry</label>
                <p className="text-lg font-semibold text-gray-900 mt-1">
                  {viewingEntry.expiry_date ? getLicenseStatus(viewingEntry.expiry_date).days : 'N/A'}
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
                    placeholder="Search by license name..."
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
                    <option value="valid">Valid</option>
                    <option value="expiring_soon">Expiring Soon</option>
                    <option value="expired">Expired</option>
                  </select>
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setFilterStatus('');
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
                  <span className="text-gray-500">Loading licenses...</span>
                </div>
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="text-center py-20">
                <Award className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900">No licenses found</h3>
                <p className="text-gray-500 mt-1">Start by adding a new compliance license</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">License Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days Left</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredEntries.map((entry) => {
                      const status = getLicenseStatus(entry.expiry_date);
                      return (
                        <tr key={entry.license_id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-sm text-gray-500">#{entry.license_id}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              <Shield className="w-4 h-4 text-gray-400" />
                              <span className="text-sm font-medium text-gray-900">{entry.license_name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{formatDate(entry.expiry_date)}</td>
                          <td className="px-6 py-4">
                            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${status.color}`}>
                              {status.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">
                            {entry.expiry_date ? (
                              <span className={
                                status.days < 0 ? 'text-red-600 font-bold' : 
                                status.days <= 30 ? 'text-yellow-600 font-bold' : 
                                'text-green-600'
                              }>
                                {status.days} days
                              </span>
                            ) : 'N/A'}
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

            {/* Footer Stats */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
              <div className="flex flex-wrap items-center justify-between text-sm text-gray-500 gap-2">
                <span>Showing {filteredEntries.length} of {entries.length} licenses</span>
                <div className="flex items-center space-x-4">
                  <span className="flex items-center space-x-1">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span>Valid ({statusCounts.valid})</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <span>Expiring Soon ({statusCounts.expiring_soon})</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span>Expired ({statusCounts.expired})</span>
                  </span>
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

export default ComplianceLicenses;