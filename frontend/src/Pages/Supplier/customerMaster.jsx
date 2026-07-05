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
  RefreshCw,
  ChevronDown,
  Filter,
  ArrowUpDown,
  Eye,
  MoreVertical,
  Sparkles,
  Shield,
  Hash,
  Globe,
  Briefcase,
  ToggleLeft,
  ToggleRight,
  Clipboard,
  ArrowLeft
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = import.meta.env.VITE_API_URL;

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
  const [activeFilter, setActiveFilter] = useState('all');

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
    customer_type: 'individual',
    is_active: true,
    company_name: '',
    industry: '',
    company_address: ''
  });

  const [errors, setErrors] = useState({});
  const [formStep, setFormStep] = useState(0);

  const formSteps = [
    { label: 'Personal', icon: User },
    { label: 'Address', icon: MapPin },
    { label: 'Tax & Type', icon: CreditCard },
    { label: 'Review', icon: CheckCircle },
  ];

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

  const validateForm = () => {
    const newErrors = {};

    if (!formData.first_name?.trim()) newErrors.first_name = 'First name is required';
    if (!formData.last_name?.trim()) newErrors.last_name = 'Last name is required';
    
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
      newErrors.pan_number = 'Invalid PAN format (e.g., ABCDE1234F)';
    }
    
    if (formData.gstin_number && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstin_number.toUpperCase())) {
      newErrors.gstin_number = 'Invalid GSTIN format';
    }

    if (formData.customer_type === 'company' && !formData.company_name?.trim()) {
      newErrors.company_name = 'Company name is required for company type';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    let processedValue = value;
    if (name === 'pan_number' || name === 'gstin_number') {
      processedValue = value.toUpperCase();
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : processedValue
    }));
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setLoading(true);
    
    try {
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

  const handleDelete = async (customer) => {
    if (window.confirm(`Are you sure you want to delete customer "${customer.first_name} ${customer.last_name}"?`)) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/customers/${customer.customer_id}`, { method: 'DELETE' });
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

  const handleResetPassword = async (customerId) => {
    if (window.confirm('Reset password to default "welcome"?')) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/customers/${customerId}/reset-password`, { method: 'PATCH' });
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
      }
    }
  };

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
      company_name: customer.company_name || '',
      industry: customer.industry || '',
      company_address: customer.company_address || ''
    });
    setFormStep(0);
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      customer_id: null, first_name: '', last_name: '', email: '', phone: '',
      address_line1: '', address_line2: '', city: '', state: '', country: 'India',
      postal_code: '', pan_number: '', gstin_number: '', customer_type: 'individual',
      is_active: true, company_name: '', industry: '', company_address: ''
    });
    setEditingCustomer(null);
    setErrors({});
    setFormStep(0);
  };

  const exportToCSV = () => {
    const headers = ['ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Address', 'City', 'State', 'Country', 'Postal Code', 'PAN', 'GSTIN', 'Type', 'Status', 'Company Name', 'Industry'];
    const rows = customers.map(c => [
      c.customer_id, c.first_name, c.last_name, c.email, c.phone,
      `${c.address_line1 || ''} ${c.address_line2 || ''}`.trim(),
      c.city || '', c.state || '', c.country || '', c.postal_code || '',
      c.pan_number || '', c.gstin_number || '', c.customer_type,
      c.is_active ? 'Active' : 'Inactive', c.company_name || '', c.industry || ''
    ]);
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `customers_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleBulkImport = async () => {
    try {
      const customersData = JSON.parse(bulkData);
      for (const customer of customersData) {
        const submitData = {
          first_name: customer.first_name, last_name: customer.last_name,
          email: customer.email, phone: customer.phone,
          address_line1: customer.address_line1 || null, address_line2: customer.address_line2 || null,
          city: customer.city || null, state: customer.state || null,
          country: customer.country || 'India', postal_code: customer.postal_code || null,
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

  const filteredCustomers = customers.filter(customer => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = (
      customer.first_name?.toLowerCase().includes(searchLower) ||
      customer.last_name?.toLowerCase().includes(searchLower) ||
      customer.email?.toLowerCase().includes(searchLower) ||
      customer.phone?.includes(searchTerm) ||
      customer.pan_number?.toLowerCase().includes(searchLower) ||
      customer.company_name?.toLowerCase().includes(searchLower)
    );
    if (activeFilter === 'all') return matchesSearch;
    if (activeFilter === 'active') return matchesSearch && customer.is_active;
    if (activeFilter === 'inactive') return matchesSearch && !customer.is_active;
    if (activeFilter === 'company') return matchesSearch && customer.customer_type === 'company';
    if (activeFilter === 'individual') return matchesSearch && customer.customer_type === 'individual';
    return matchesSearch;
  });

  const getInitials = (firstName, lastName) => `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  const avatarColors = ['from-violet-500 to-purple-600', 'from-cyan-500 to-blue-600', 'from-emerald-500 to-teal-600', 'from-orange-500 to-red-500', 'from-pink-500 to-rose-600', 'from-amber-500 to-yellow-600'];
  const getAvatarColor = (id) => avatarColors[id % avatarColors.length];

  const InputField = ({ label, name, type = 'text', value, onChange, error, placeholder, required, icon: Icon }) => (
    <div className="group">
      <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-slate-600">
        {Icon && <Icon size={13} className="text-slate-400" />}
        {label}
        {required && <span className="text-rose-400">*</span>}
      </label>
      <input
        type={type} name={name} value={value} onChange={onChange} placeholder={placeholder}
        className={`w-full rounded-xl border bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 hover:bg-slate-50 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10 ${error ? 'border-rose-300 bg-rose-50/30 focus:border-rose-400 focus:ring-rose-500/10' : 'border-slate-200'}`}
      />
      {error && <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-rose-500"><AlertCircle size={11} />{error}</p>}
    </div>
  );

  const SelectField = ({ label, name, value, onChange, options, required, icon: Icon }) => (
    <div className="group">
      <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-slate-600">
        {Icon && <Icon size={13} className="text-slate-400" />}
        {label}
        {required && <span className="text-rose-400">*</span>}
      </label>
      <div className="relative">
        <select name={name} value={value} onChange={onChange}
          className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 hover:bg-slate-50 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10">
          {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  );

  const TextareaField = ({ label, name, value, onChange, placeholder, rows = 3, icon: Icon }) => (
    <div className="group">
      <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-slate-600">
        {Icon && <Icon size={13} className="text-slate-400" />}
        {label}
      </label>
      <textarea name={name} value={value} onChange={onChange} placeholder={placeholder} rows={rows}
        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 hover:bg-slate-50 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
      />
    </div>
  );

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-slate-50">
      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 space-y-5">
        
        {/* Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-6 shadow-xl shadow-slate-900/10">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSA2MCAwIEwgMCAwIDAgNjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0icmdiYSgyNTUsMjU1LDI1NSwwLjAzKSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-50" />
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/25">
                <Users size={22} className="text-white" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">Master Data</p>
                <h1 className="text-2xl font-bold tracking-tight text-white">Customer Master</h1>
                <p className="mt-0.5 text-sm text-slate-400">Manage customers, contacts, and tax details</p>
              </div>
            </div>
            <div className="flex gap-2.5 flex-wrap">
              <button onClick={() => setShowBulkModal(true)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 backdrop-blur-sm transition-all hover:bg-white/10 hover:text-white">
                <Upload size={16} /> Import
              </button>
              <button onClick={exportToCSV} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 backdrop-blur-sm transition-all hover:bg-white/10 hover:text-white">
                <Download size={16} /> Export
              </button>
              <button onClick={() => { resetForm(); setShowModal(true); }} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-500/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/30 active:translate-y-0">
                <Plus size={17} /> Add Customer
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: 'Total Customers', value: customers.length, icon: Users, bg: 'bg-violet-50', text: 'text-violet-700' },
            { label: 'Active', value: customers.filter(c => c.is_active).length, icon: CheckCircle, bg: 'bg-emerald-50', text: 'text-emerald-700' },
            { label: 'Companies', value: customers.filter(c => c.customer_type === 'company').length, icon: Building, bg: 'bg-cyan-50', text: 'text-cyan-700' },
            { label: 'With GST', value: customers.filter(c => c.gstin_number || c.pan_number).length, icon: Shield, bg: 'bg-amber-50', text: 'text-amber-700' },
          ].map((stat, i) => (
            <div key={i} className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{stat.label}</p>
                  <p className={`mt-1 text-3xl font-bold ${stat.text}`}>{stat.value}</p>
                </div>
                <div className={`rounded-xl ${stat.bg} p-2.5`}><stat.icon size={20} className={stat.text} /></div>
              </div>
            </div>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input type="text" placeholder="Search customers..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition-all focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
            />
          </div>
          <div className="flex gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
            {[
              { key: 'all', label: 'All' }, { key: 'active', label: 'Active' },
              { key: 'company', label: 'Company' }, { key: 'individual', label: 'Individual' },
            ].map((f) => (
              <button key={f.key} onClick={() => setActiveFilter(f.key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${activeFilter === f.key ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Customer</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Contact</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Location</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Tax Info</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Type</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-widest text-slate-400">Status</th>
                  <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase tracking-widest text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  <tr><td colSpan="7" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-slate-100 border-t-violet-500" />
                      <p className="text-sm text-slate-400">Loading customers...</p>
                    </div>
                  </td></tr>
                ) : filteredCustomers.length === 0 ? (
                  <tr><td colSpan="7" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="rounded-2xl bg-slate-50 p-4"><Users size={32} className="text-slate-300" /></div>
                      <p className="text-sm font-medium text-slate-500">No customers found</p>
                      <p className="text-xs text-slate-400">Try adjusting your search or add a new customer</p>
                    </div>
                  </td></tr>
                ) : (
                  filteredCustomers.map((customer) => (
                    <tr key={customer.customer_id} className="transition-colors hover:bg-slate-50/50 group">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${getAvatarColor(customer.customer_id)} text-xs font-bold text-white shadow-sm`}>
                            {getInitials(customer.first_name, customer.last_name)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{customer.first_name} {customer.last_name}</p>
                            <p className="text-[11px] text-slate-400">#{String(customer.customer_id).padStart(4, '0')}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-sm text-slate-700">{customer.email}</p>
                        <p className="text-[11px] text-slate-400">{customer.phone}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-sm text-slate-700">{customer.city || '-'}</p>
                        <p className="text-[11px] text-slate-400">{customer.state || '-'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {customer.pan_number && <p className="text-xs font-mono font-semibold text-slate-700">{customer.pan_number}</p>}
                        {customer.gstin_number && <p className="text-[10px] font-mono text-slate-400">{customer.gstin_number}</p>}
                        {!customer.pan_number && !customer.gstin_number && <span className="text-xs text-slate-300">—</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        {customer.customer_type === 'company' ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2 py-1 text-[11px] font-semibold text-cyan-700"><Building size={11} /> Company</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-1 text-[11px] font-semibold text-violet-700"><User size={11} /> Individual</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {customer.is_active ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-slate-400" /> Inactive</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-center gap-0.5">
                          <button onClick={() => handleEdit(customer)} className="rounded-lg p-2 text-slate-400 transition-all hover:bg-violet-50 hover:text-violet-600" title="Edit"><Edit2 size={15} /></button>
                          <button onClick={() => handleResetPassword(customer.customer_id)} className="rounded-lg p-2 text-slate-400 transition-all hover:bg-amber-50 hover:text-amber-600" title="Reset Password"><Key size={15} /></button>
                          <button onClick={() => handleDelete(customer)} className="rounded-lg p-2 text-slate-400 transition-all hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {filteredCustomers.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-3">
              <p className="text-xs text-slate-400">Showing <span className="font-semibold text-slate-600">{filteredCustomers.length}</span> of <span className="font-semibold text-slate-600">{customers.length}</span> customers</p>
            </div>
          )}
        </div>
      </div>

      {/* ─── FULL PAGE ADD/EDIT MODAL ─── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white animate-slideUp">
          {/* Sticky Top Header */}
          <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur-lg">
            <div className="mx-auto max-w-5xl px-4 sm:px-6">
              <div className="flex h-16 items-center justify-between">
                <div className="flex items-center gap-3">
                  <button onClick={() => { setShowModal(false); resetForm(); }} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700">
                    <ArrowLeft size={18} />
                  </button>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{editingCustomer ? 'Edit Customer' : 'New Customer'}</h2>
                    <p className="text-[11px] text-slate-500">Default password: welcome</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50">
                    Cancel
                  </button>
                  {formStep < 3 ? (
                    <button type="button" onClick={() => setFormStep(s => s + 1)} className="rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-violet-500/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-violet-500/25">
                      Continue
                    </button>
                  ) : (
                    <button type="submit" form="customer-form" disabled={loading} className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-500/25 disabled:opacity-50">
                      {loading ? 'Saving...' : editingCustomer ? 'Update Customer' : 'Create Customer'}
                    </button>
                  )}
                </div>
              </div>
              
              {/* Step Tabs */}
              <div className="flex gap-1 -mb-px">
                {formSteps.map((step, i) => (
                  <button key={i} type="button" onClick={() => setFormStep(i)}
                    className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                      formStep === i 
                        ? 'border-violet-500 text-violet-600' 
                        : formStep > i 
                          ? 'border-transparent text-emerald-600 hover:text-emerald-700' 
                          : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {formStep > i ? <CheckCircle size={15} /> : <step.icon size={15} />}
                    <span className="hidden sm:inline">{step.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Scrollable Content Area */}
          <div className="flex-1 overflow-y-auto bg-slate-50/50">
            <form id="customer-form" onSubmit={handleSubmit} className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
              
              {/* Step 0: Personal */}
              {formStep === 0 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100"><User size={16} className="text-violet-600" /></div>
                      Personal Information
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 mb-6">Enter the customer's basic identity details.</p>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <InputField label="First Name" name="first_name" value={formData.first_name} onChange={handleInputChange} error={errors.first_name} required icon={User} placeholder="Enter first name" />
                      <InputField label="Last Name" name="last_name" value={formData.last_name} onChange={handleInputChange} error={errors.last_name} required icon={User} placeholder="Enter last name" />
                      <InputField label="Email Address" name="email" type="email" value={formData.email} onChange={handleInputChange} error={errors.email} required icon={Mail} placeholder="name@example.com" />
                      <InputField label="Phone Number" name="phone" type="tel" value={formData.phone} onChange={handleInputChange} error={errors.phone} required icon={Phone} placeholder="10-digit number" />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 1: Address */}
              {formStep === 1 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-100"><MapPin size={16} className="text-cyan-600" /></div>
                      Address Details
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 mb-6">Customer's residential or business location.</p>
                    <div className="space-y-5">
                      <InputField label="Address Line 1" name="address_line1" value={formData.address_line1} onChange={handleInputChange} icon={MapPin} placeholder="Street address, P.O. box" />
                      <InputField label="Address Line 2" name="address_line2" value={formData.address_line2} onChange={handleInputChange} placeholder="Apartment, suite, unit, building, floor" />
                      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
                        <InputField label="City" name="city" value={formData.city} onChange={handleInputChange} placeholder="City" />
                        <InputField label="State" name="state" value={formData.state} onChange={handleInputChange} placeholder="State" />
                        <InputField label="Postal Code" name="postal_code" value={formData.postal_code} onChange={handleInputChange} placeholder="PIN code" />
                        <InputField label="Country" name="country" value={formData.country} onChange={handleInputChange} icon={Globe} placeholder="Country" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Tax & Type */}
              {formStep === 2 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100"><CreditCard size={16} className="text-amber-600" /></div>
                      Tax & Classification
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 mb-6">PAN, GSTIN, and business classification details.</p>
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <InputField label="PAN Number" name="pan_number" value={formData.pan_number} onChange={handleInputChange} error={errors.pan_number} required icon={Hash} placeholder="ABCDE1234F" />
                        <InputField label="GSTIN Number" name="gstin_number" value={formData.gstin_number} onChange={handleInputChange} error={errors.gstin_number} icon={Shield} placeholder="22AAAAA0000A1Z5" />
                      </div>
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <SelectField label="Customer Type" name="customer_type" value={formData.customer_type} onChange={handleInputChange} options={[{ value: 'individual', label: 'Individual' }, { value: 'company', label: 'Company / Business' }]} required icon={Briefcase} />
                        <SelectField label="Account Status" name="is_active" value={formData.is_active} onChange={handleInputChange} options={[{ value: true, label: 'Active' }, { value: false, label: 'Inactive' }]} icon={CheckCircle} />
                      </div>

                      {formData.customer_type === 'company' && (
                        <div className="mt-4 rounded-xl border border-dashed border-violet-200 bg-violet-50/30 p-5 space-y-5">
                          <h4 className="flex items-center gap-2 text-sm font-bold text-violet-700"><Building size={15} /> Company Details</h4>
                          <InputField label="Company Name" name="company_name" value={formData.company_name} onChange={handleInputChange} error={errors.company_name} required icon={Building} placeholder="Legal entity name" />
                          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <InputField label="Industry" name="industry" value={formData.industry} onChange={handleInputChange} icon={Briefcase} placeholder="e.g., Technology" />
                          </div>
                          <TextareaField label="Company Address" name="company_address" value={formData.company_address} onChange={handleInputChange} placeholder="Registered office address" icon={MapPin} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Review */}
              {formStep === 3 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="flex items-center gap-2 text-base font-bold text-slate-800">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100"><CheckCircle size={16} className="text-emerald-600" /></div>
                      Review & Submit
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 mb-6">Verify all details before saving the customer record.</p>
                    
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Personal Info</p>
                          <button type="button" onClick={() => setFormStep(0)} className="text-[11px] font-semibold text-violet-600 hover:text-violet-700">Edit</button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                          <div><span className="block text-[11px] text-slate-400">Full Name</span><span className="font-medium text-slate-800">{formData.first_name} {formData.last_name}</span></div>
                          <div><span className="block text-[11px] text-slate-400">Email</span><span className="font-medium text-slate-800">{formData.email || '—'}</span></div>
                          <div><span className="block text-[11px] text-slate-400">Phone</span><span className="font-medium text-slate-800">{formData.phone || '—'}</span></div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Address</p>
                          <button type="button" onClick={() => setFormStep(1)} className="text-[11px] font-semibold text-violet-600 hover:text-violet-700">Edit</button>
                        </div>
                        <div className="text-sm">
                          <span className="block text-[11px] text-slate-400">Location</span>
                          <p className="font-medium text-slate-800">{[formData.address_line1, formData.address_line2, formData.city, formData.state, formData.postal_code, formData.country].filter(Boolean).join(', ') || '—'}</p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tax & Type</p>
                          <button type="button" onClick={() => setFormStep(2)} className="text-[11px] font-semibold text-violet-600 hover:text-violet-700">Edit</button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                          <div><span className="block text-[11px] text-slate-400">PAN</span><span className="font-mono font-medium text-slate-800">{formData.pan_number || '—'}</span></div>
                          <div><span className="block text-[11px] text-slate-400">GSTIN</span><span className="font-mono font-medium text-slate-800">{formData.gstin_number || '—'}</span></div>
                          <div><span className="block text-[11px] text-slate-400">Type / Status</span><span className="font-medium text-slate-800 capitalize">{formData.customer_type} / {formData.is_active ? 'Active' : 'Inactive'}</span></div>
                        </div>
                        {formData.customer_type === 'company' && (
                          <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 border-t border-slate-100 pt-3">
                            <div><span className="block text-[11px] text-slate-400">Company Name</span><span className="font-medium text-slate-800">{formData.company_name || '—'}</span></div>
                            <div><span className="block text-[11px] text-slate-400">Industry</span><span className="font-medium text-slate-800">{formData.industry || '—'}</span></div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* ─── Bulk Import Modal (Small Popup) ─── */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) { setShowBulkModal(false); setBulkData(''); } }}>
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl shadow-slate-900/20 animate-fadeIn">
            <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-5">
              <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(139,92,246,0.1),rgba(6,182,212,0.1))]" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/25"><Upload size={18} className="text-white" /></div>
                  <div><h2 className="text-lg font-bold text-white">Bulk Import</h2><p className="text-xs text-slate-400">Import customers from JSON data</p></div>
                </div>
                <button onClick={() => { setShowBulkModal(false); setBulkData(''); }} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"><X size={18} /></button>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-slate-600"><Clipboard size={13} className="text-slate-400" />JSON Data</label>
                <textarea value={bulkData} onChange={(e) => setBulkData(e.target.value)} rows={10}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 font-mono text-xs text-slate-700 outline-none transition-all focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                  placeholder={`[\n  {\n    "first_name": "John",\n    "last_name": "Doe",\n    "email": "john@example.com",\n    "phone": "9876543210",\n    "pan_number": "ABCDE1234F",\n    "customer_type": "individual",\n    "is_active": true\n  }\n]`}
                />
              </div>
              <div className="flex justify-end gap-2.5">
                <button onClick={() => { setShowBulkModal(false); setBulkData(''); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-50">Cancel</button>
                <button onClick={handleBulkImport} className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-500/25">Import Data</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Animations */}
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(5%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.25s ease-out;
        }
      `}</style>
    </div>
  );
};

export default CustomerMasterForm;