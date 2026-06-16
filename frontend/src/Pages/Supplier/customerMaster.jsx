import React, { useContext, useState, useEffect } from 'react';
import { 
  Save, 
  Edit2, 
  Trash2, 
  Search, 
  Plus,
  X,
  Download,
  Upload,
  User,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Users,
  FileText,
  Building,
  Key,
  RefreshCw
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = 'http://localhost:5000/api';

const CustomerMasterForm = () => {
  const { user } = useContext(AuthContext);

  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkData, setBulkData] = useState('');
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  
  // Form state - Updated to match backend controller
  const [formData, setFormData] = useState({
    customer_id: null,
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    country: 'India',
    postal_code: '',
    pan_number: '',
    gstin_number: '',
    customer_type: 'individual', // individual or company
    is_active: true,
    // Company specific fields (only for company type)
    company_name: '',
    industry: '',
    company_address: ''
  });

  // Validation errors
  const [errors, setErrors] = useState({});

  // Fetch customers
  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BaseUrl}/customers`);
      const data = await response.json();
      if (data.success) {
        setCustomers(data.data);
      } else {
        console.error('Failed to fetch customers:', data.error);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Validate form - Updated validation rules
  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.first_name?.trim()) {
      newErrors.first_name = 'First name is required';
    }
    
    if (!formData.last_name?.trim()) {
      newErrors.last_name = 'Last name is required';
    }
    
    if (!formData.email?.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.phone?.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = 'Phone number must be 10 digits';
    }
    
    if (!formData.pan_number?.trim()) {
      newErrors.pan_number = 'PAN number is required';
    } else if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(formData.pan_number.toUpperCase())) {
      newErrors.pan_number = 'Invalid PAN number format (e.g., ABCDE1234F)';
    }
    
    if (formData.gstin_number && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstin_number.toUpperCase())) {
      newErrors.gstin_number = 'Invalid GSTIN number format';
    }

    // Validate company fields if customer_type is 'company'
    if (formData.customer_type === 'company') {
      if (!formData.company_name?.trim()) {
        newErrors.company_name = 'Company name is required for company type';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle input change
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Convert to uppercase for PAN and GSTIN
    let processedValue = value;
    if (name === 'pan_number' || name === 'gstin_number') {
      processedValue = value.toUpperCase();
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : processedValue
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Submit form - Updated to match backend API
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      // Prepare data for API
      const submitData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: formData.phone,
        address_line1: formData.address_line1 || null,
        address_line2: formData.address_line2 || null,
        city: formData.city || null,
        state: formData.state || null,
        country: formData.country || null,
        postal_code: formData.postal_code || null,
        pan_number: formData.pan_number.toUpperCase(),
        gstin_number: formData.gstin_number?.toUpperCase() || null,
        customer_type: formData.customer_type,
        is_active: formData.is_active
      };

      // Add company details if customer_type is 'company'
      if (formData.customer_type === 'company') {
        submitData.company_name = formData.company_name;
        submitData.industry = formData.industry || null;
        submitData.company_address = formData.company_address || null;
      }

      const url = editingCustomer 
        ? `${BaseUrl}/customers/${editingCustomer.customer_id}`
        : `${BaseUrl}/customers`;
      
      const method = editingCustomer ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitData)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(editingCustomer ? 'Customer updated successfully!' : 'Customer created successfully! Default password: welcome');
        setShowModal(false);
        resetForm();
        fetchCustomers();
      } else {
        alert(data.error || data.message || 'Operation failed');
      }
    } catch (error) {
      console.error('Error saving customer:', error);
      alert('Error saving customer');
    } finally {
      setLoading(false);
    }
  };

  // Delete customer
  const handleDelete = async (customer) => {
    if (window.confirm(`Are you sure you want to delete customer "${customer.first_name} ${customer.last_name}"?`)) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/customers/${customer.customer_id}`, { 
          method: 'DELETE' 
        });
        const data = await response.json();
        
        if (data.success) {
          alert('Customer deleted successfully!');
          fetchCustomers();
        } else {
          alert(data.error || 'Delete failed');
        }
      } catch (error) {
        console.error('Error deleting customer:', error);
        alert('Error deleting customer');
      } finally {
        setLoading(false);
      }
    }
  };

  // Reset password
  const handleResetPassword = async (customerId) => {
    if (window.confirm('Reset password to default "welcome"?')) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/customers/${customerId}/reset-password`, {
          method: 'PATCH'
        });
        const data = await response.json();
        
        if (data.success) {
          alert('Password reset to default: welcome');
        } else {
          alert(data.error || 'Reset failed');
        }
      } catch (error) {
        console.error('Error resetting password:', error);
        alert('Error resetting password');
      } finally {
        setLoading(false);
        setShowPasswordReset(false);
      }
    }
  };

  // Edit customer - Updated to handle company details
  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      customer_id: customer.customer_id,
      first_name: customer.first_name || '',
      last_name: customer.last_name || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address_line1: customer.address_line1 || '',
      address_line2: customer.address_line2 || '',
      city: customer.city || '',
      state: customer.state || '',
      country: customer.country || 'India',
      postal_code: customer.postal_code || '',
      pan_number: customer.pan_number || '',
      gstin_number: customer.gstin_number || '',
      customer_type: customer.customer_type || 'individual',
      is_active: customer.is_active !== undefined ? customer.is_active : true,
      // Company fields
      company_name: customer.company_name || '',
      industry: customer.industry || '',
      company_address: customer.company_address || ''
    });
    setShowModal(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      customer_id: null,
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      country: 'India',
      postal_code: '',
      pan_number: '',
      gstin_number: '',
      customer_type: 'individual',
      is_active: true,
      company_name: '',
      industry: '',
      company_address: ''
    });
    setEditingCustomer(null);
    setErrors({});
  };

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Address', 'City', 'State', 'Country', 'Postal Code', 'PAN', 'GSTIN', 'Type', 'Status', 'Company Name', 'Industry'];
    const rows = customers.map(c => [
      c.customer_id,
      c.first_name,
      c.last_name,
      c.email,
      c.phone,
      `${c.address_line1 || ''} ${c.address_line2 || ''}`.trim(),
      c.city || '',
      c.state || '',
      c.country || '',
      c.postal_code || '',
      c.pan_number || '',
      c.gstin_number || '',
      c.customer_type,
      c.is_active ? 'Active' : 'Inactive',
      c.company_name || '',
      c.industry || ''
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `customers_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // Handle bulk import - Updated to match API
  const handleBulkImport = async () => {
    try {
      const customersData = JSON.parse(bulkData);
      
      for (const customer of customersData) {
        const submitData = {
          first_name: customer.first_name,
          last_name: customer.last_name,
          email: customer.email,
          phone: customer.phone,
          address_line1: customer.address_line1 || null,
          address_line2: customer.address_line2 || null,
          city: customer.city || null,
          state: customer.state || null,
          country: customer.country || 'India',
          postal_code: customer.postal_code || null,
          pan_number: customer.pan_number?.toUpperCase() || '',
          gstin_number: customer.gstin_number?.toUpperCase() || null,
          customer_type: customer.customer_type || 'individual',
          is_active: customer.is_active !== undefined ? customer.is_active : true
        };

        if (customer.customer_type === 'company') {
          submitData.company_name = customer.company_name;
          submitData.industry = customer.industry || null;
          submitData.company_address = customer.company_address || null;
        }

        await fetch(`${BaseUrl}/customers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(submitData)
        });
      }
      
      setShowBulkModal(false);
      setBulkData('');
      alert('Bulk data imported successfully!');
      fetchCustomers();
    } catch (error) {
      alert('Invalid JSON format or import failed: ' + error.message);
    }
  };

  // Filter customers based on search
  const filteredCustomers = customers.filter(customer => {
    const searchLower = searchTerm.toLowerCase();
    return (
      customer.first_name?.toLowerCase().includes(searchLower) ||
      customer.last_name?.toLowerCase().includes(searchLower) ||
      customer.email?.toLowerCase().includes(searchLower) ||
      customer.phone?.includes(searchTerm) ||
      customer.pan_number?.toLowerCase().includes(searchLower) ||
      customer.company_name?.toLowerCase().includes(searchLower)
    );
  });

  const getStatusBadge = (isActive) => {
    if (isActive) {
      return { text: 'Active', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
    }
    return { text: 'Inactive', color: 'text-slate-600', bg: 'bg-slate-100', icon: AlertCircle };
  };

  const getCustomerTypeBadge = (type) => {
    switch(type) {
      case 'individual':
        return { text: 'Individual', color: 'text-blue-600', bg: 'bg-blue-100', icon: User };
      case 'company':
        return { text: 'Company', color: 'text-purple-600', bg: 'bg-purple-100', icon: Building };
      default:
        return { text: 'Individual', color: 'text-blue-600', bg: 'bg-blue-100', icon: User };
    }
  };

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-indigo-600">Master Data</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Customer Master</h1>
            <p className="mt-1 text-sm text-slate-500">Manage customer information, contact details, and tax identifiers</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => setShowBulkModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:bg-slate-50"
            >
              <Upload size={18} />
              Bulk Import
            </button>
            <button
              onClick={exportToCSV}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:bg-slate-50"
            >
              <Download size={18} />
              Export CSV
            </button>
            <button
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/20"
            >
              <Plus size={18} />
              Add Customer
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, email, phone, PAN, or company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Customers</p>
                <p className="text-2xl font-bold text-slate-900">{customers.length}</p>
              </div>
              <div className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-600">
                <Users size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Active Customers</p>
                <p className="text-2xl font-bold text-emerald-600">{customers.filter(c => c.is_active).length}</p>
              </div>
              <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                <CheckCircle size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Company Customers</p>
                <p className="text-2xl font-bold text-purple-600">{customers.filter(c => c.customer_type === 'company').length}</p>
              </div>
              <div className="rounded-2xl bg-purple-500/10 p-3 text-purple-600">
                <Building size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">With PAN/GST</p>
                <p className="text-2xl font-bold text-amber-600">{customers.filter(c => c.gstin_number || c.pan_number).length}</p>
              </div>
              <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                <FileText size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Customers Table - Updated columns */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">ID</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Customer</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Contact</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">PAN/GSTIN</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Type</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Company</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Status</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center">
                      <div className="flex justify-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-500"></div>
                      </div>
                    </td>
                  </tr>
                ) : filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-12 text-center text-sm text-slate-500">
                      No customers found. Click "Add Customer" to create one.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((customer) => {
                    const status = getStatusBadge(customer.is_active);
                    const StatusIcon = status.icon;
                    const type = getCustomerTypeBadge(customer.customer_type);
                    const TypeIcon = type.icon;
                    
                    return (
                      <tr key={customer.customer_id} className="transition-colors hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-600">
                          #{customer.customer_id}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-indigo-100 p-2 text-indigo-600">
                              <User size={14} />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {customer.first_name} {customer.last_name}
                              </p>
                              <p className="text-xs text-slate-500">{customer.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div>
                            <p className="text-sm text-slate-700">{customer.phone}</p>
                            <p className="text-xs text-slate-500">{customer.city}, {customer.state}</p>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div>
                            {customer.pan_number && (
                              <p className="text-sm font-medium text-slate-700">{customer.pan_number}</p>
                            )}
                            {customer.gstin_number && (
                              <p className="text-xs text-slate-500">{customer.gstin_number}</p>
                            )}
                            {!customer.pan_number && !customer.gstin_number && (
                              <p className="text-sm text-slate-400">-</p>
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${type.bg} ${type.color}`}>
                            <TypeIcon size={12} />
                            <span className="text-xs font-medium">{type.text}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          {customer.customer_type === 'company' ? (
                            <div>
                              <p className="text-sm font-medium text-slate-700">{customer.company_name}</p>
                              {customer.industry && (
                                <p className="text-xs text-slate-500">{customer.industry}</p>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm text-slate-400">-</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${status.bg} ${status.color}`}>
                            <StatusIcon size={12} />
                            <span className="text-xs font-medium">{status.text}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleEdit(customer)}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600"
                              title="Edit"
                            >
                              <Edit2 size={17} />
                            </button>
                            <button
                              onClick={() => handleResetPassword(customer.customer_id)}
                              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-amber-50 hover:text-amber-600"
                              title="Reset Password"
                            >
                              <Key size={17} />
                            </button>
                            <button
                              onClick={() => handleDelete(customer)}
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

      {/* Customer Form Modal - Updated fields */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 px-4 py-10 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
                  </h2>
                  <p className="mt-1 text-sm text-indigo-100">
                    {editingCustomer ? 'Update customer details' : 'Create new customer with default password: welcome'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowModal(false);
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
                {/* Personal Information */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <User size={16} className="text-indigo-500" />
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        First Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="first_name"
                        value={formData.first_name}
                        onChange={handleInputChange}
                        className={`w-full rounded-lg border ${errors.first_name ? 'border-rose-500' : 'border-slate-300'} px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                      />
                      {errors.first_name && <p className="mt-1 text-xs text-rose-500">{errors.first_name}</p>}
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Last Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="last_name"
                        value={formData.last_name}
                        onChange={handleInputChange}
                        className={`w-full rounded-lg border ${errors.last_name ? 'border-rose-500' : 'border-slate-300'} px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                      />
                      {errors.last_name && <p className="mt-1 text-xs text-rose-500">{errors.last_name}</p>}
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Mail size={16} className="text-indigo-500" />
                    Contact Information
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Email <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className={`w-full rounded-lg border ${errors.email ? 'border-rose-500' : 'border-slate-300'} px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                      />
                      {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email}</p>}
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Phone <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className={`w-full rounded-lg border ${errors.phone ? 'border-rose-500' : 'border-slate-300'} px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                        placeholder="10-digit mobile number"
                      />
                      {errors.phone && <p className="mt-1 text-xs text-rose-500">{errors.phone}</p>}
                    </div>
                  </div>
                </div>

                {/* Address Information */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <MapPin size={16} className="text-indigo-500" />
                    Address Information
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Address Line 1</label>
                      <input
                        type="text"
                        name="address_line1"
                        value={formData.address_line1}
                        onChange={handleInputChange}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Address Line 2</label>
                      <input
                        type="text"
                        name="address_line2"
                        value={formData.address_line2}
                        onChange={handleInputChange}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">City</label>
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">State</label>
                        <input
                          type="text"
                          name="state"
                          value={formData.state}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Postal Code</label>
                        <input
                          type="text"
                          name="postal_code"
                          value={formData.postal_code}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Country</label>
                        <input
                          type="text"
                          name="country"
                          value={formData.country}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tax Information */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <CreditCard size={16} className="text-indigo-500" />
                    Tax Information
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        PAN Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="pan_number"
                        value={formData.pan_number}
                        onChange={handleInputChange}
                        className={`w-full rounded-lg border ${errors.pan_number ? 'border-rose-500' : 'border-slate-300'} px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                        placeholder="ABCDE1234F"
                      />
                      {errors.pan_number && <p className="mt-1 text-xs text-rose-500">{errors.pan_number}</p>}
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">GSTIN Number</label>
                      <input
                        type="text"
                        name="gstin_number"
                        value={formData.gstin_number}
                        onChange={handleInputChange}
                        className={`w-full rounded-lg border ${errors.gstin_number ? 'border-rose-500' : 'border-slate-300'} px-3 py-2 text-sm uppercase focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                        placeholder="22AAAAA0000A1Z"
                      />
                      {errors.gstin_number && <p className="mt-1 text-xs text-rose-500">{errors.gstin_number}</p>}
                    </div>
                  </div>
                </div>

                {/* Customer Type & Company Details */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <Building size={16} className="text-indigo-500" />
                    Customer Type
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">
                        Customer Type <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="customer_type"
                        value={formData.customer_type}
                        onChange={handleInputChange}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      >
                        <option value="individual">Individual</option>
                        <option value="company">Company / Business</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Company Details - Only show when customer_type is 'company' */}
                {formData.customer_type === 'company' && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <Building size={16} className="text-purple-500" />
                      Company Details
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">
                          Company Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="company_name"
                          value={formData.company_name}
                          onChange={handleInputChange}
                          className={`w-full rounded-lg border ${errors.company_name ? 'border-rose-500' : 'border-slate-300'} px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                        />
                        {errors.company_name && <p className="mt-1 text-xs text-rose-500">{errors.company_name}</p>}
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Industry</label>
                        <input
                          type="text"
                          name="industry"
                          value={formData.industry}
                          onChange={handleInputChange}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          placeholder="e.g., Technology, Manufacturing, Retail"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Company Address</label>
                        <textarea
                          name="company_address"
                          value={formData.company_address}
                          onChange={handleInputChange}
                          rows="3"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          placeholder="Registered office address"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Status */}
                <div className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${formData.customer_type === 'company' ? '' : 'md:col-span-2'}`}>
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                    <CheckCircle size={16} className="text-indigo-500" />
                    Status
                  </h3>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Account Status</label>
                    <select
                      name="is_active"
                      value={formData.is_active}
                      onChange={handleInputChange}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value={true}>Active</option>
                      <option value={false}>Inactive</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Saving...' : (editingCustomer ? 'Update Customer' : 'Create Customer')}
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
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Bulk Import Customers</h2>
                  <p className="mt-1 text-sm text-indigo-100">Import multiple customers using JSON format</p>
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
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                  placeholder={`[
  {
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.doe@example.com",
    "phone": "9876543210",
    "address_line1": "123 Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postal_code": "400001",
    "pan_number": "ABCDE1234F",
    "gstin_number": "22AAAAA0000A1Z",
    "customer_type": "company",
    "company_name": "ABC Corp",
    "industry": "Technology",
    "is_active": true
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
                  className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/20"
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

export default CustomerMasterForm;