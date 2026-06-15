import React, { useContext, useState, useEffect } from 'react';
import { 
  Save, 
  Edit2,
  CheckCircle,
  AlertCircle,
  Calendar,
  FileText,
  Download,
  Upload,
  X,
  TrendingUp,
  Clock,
  AlertTriangle,
  Shield,
  Leaf,
  Factory,
  FileCheck,
  Building
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = 'http://localhost:5000/api';

const LicensesEnvironment = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  const createdBy = user?.id ?? user?.user_id ?? null;

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    id: null,
    company_id: companyId,
    
    // License Status
    license_valid: 'yes',
    license_expiring_soon: false,
    license_expired: false,
    
    // Regulatory Notices
    regulatory_notices: 'none',
    
    // License Details
    license_name: '',
    license_number: '',
    license_issue_date: '',
    license_expiry_date: '',
    license_issuing_authority: '',
    
    // Environmental Compliance
    environmental_compliance: 'yes',
    consent_renewals_pending: 'no',
    pollution_control_consent_valid: true,
    hazardous_waste_authorization: false,
    water_consent_valid: false,
    air_consent_valid: false,
    
    // Additional Details
    last_inspection_date: '',
    next_inspection_date: '',
    remarks: '',
    
    created_by: createdBy
  });

  const [licensesList, setLicensesList] = useState([]);
  const [showLicenseModal, setShowLicenseModal] = useState(false);
  const [editingLicense, setEditingLicense] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkData, setBulkData] = useState('');

  // License form state
  const [licenseForm, setLicenseForm] = useState({
    license_name: '',
    license_number: '',
    issue_date: '',
    expiry_date: '',
    issuing_authority: '',
    status: 'active'
  });

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      company_id: companyId,
      created_by: createdBy
    }));
  }, [companyId, createdBy]);

  // Fetch existing data
  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch main compliance data
      const response = await fetch(`${BaseUrl}/licenses-compliance?company_id=${companyId}`);
      const data = await response.json();
      if (data.success && data.data) {
        setFormData(prev => ({ ...prev, ...data.data }));
      }

      // Fetch licenses list
      const licensesRes = await fetch(`${BaseUrl}/licenses?company_id=${companyId}`);
      const licensesData = await licensesRes.json();
      if (licensesData.success && licensesData.data) {
        setLicensesList(licensesData.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (companyId) {
      fetchData();
    }
  }, [companyId]);

  // Handle form input change
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Save main form
  const saveForm = async () => {
    setLoading(true);
    try {
      const url = formData.id ? `${BaseUrl}/licenses-compliance/${formData.id}` : `${BaseUrl}/licenses-compliance`;
      const method = formData.id ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert('Compliance data saved successfully!');
        fetchData();
      } else {
        alert(data.message || 'Save failed');
      }
    } catch (error) {
      console.error('Error saving data:', error);
      alert('Error saving data');
    } finally {
      setLoading(false);
    }
  };

  // Add license
  const addLicense = async () => {
    if (!licenseForm.license_name) {
      alert('Please enter license name');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${BaseUrl}/licenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...licenseForm, company_id: companyId, created_by: createdBy })
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert('License added successfully!');
        setShowLicenseModal(false);
        resetLicenseForm();
        fetchData();
      } else {
        alert(data.message || 'Add failed');
      }
    } catch (error) {
      console.error('Error adding license:', error);
      alert('Error adding license');
    } finally {
      setLoading(false);
    }
  };

  // Update license
  const updateLicense = async () => {
    if (!licenseForm.license_name) {
      alert('Please enter license name');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${BaseUrl}/licenses/${editingLicense.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(licenseForm)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert('License updated successfully!');
        setShowLicenseModal(false);
        setEditingLicense(null);
        resetLicenseForm();
        fetchData();
      } else {
        alert(data.message || 'Update failed');
      }
    } catch (error) {
      console.error('Error updating license:', error);
      alert('Error updating license');
    } finally {
      setLoading(false);
    }
  };

  // Delete license
  const deleteLicense = async (id) => {
    if (window.confirm('Are you sure you want to delete this license?')) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/licenses/${id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (data.success) {
          alert('License deleted successfully!');
          fetchData();
        } else {
          alert(data.message || 'Delete failed');
        }
      } catch (error) {
        console.error('Error deleting license:', error);
        alert('Error deleting license');
      } finally {
        setLoading(false);
      }
    }
  };

  // Edit license
  const editLicense = (license) => {
    setEditingLicense(license);
    setLicenseForm({
      license_name: license.license_name,
      license_number: license.license_number || '',
      issue_date: license.issue_date || '',
      expiry_date: license.expiry_date || '',
      issuing_authority: license.issuing_authority || '',
      status: license.status || 'active'
    });
    setShowLicenseModal(true);
  };

  // Reset license form
  const resetLicenseForm = () => {
    setLicenseForm({
      license_name: '',
      license_number: '',
      issue_date: '',
      expiry_date: '',
      issuing_authority: '',
      status: 'active'
    });
    setEditingLicense(null);
  };

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['License Name', 'License Number', 'Issue Date', 'Expiry Date', 'Issuing Authority', 'Status'];
    const rows = licensesList.map(license => [
      license.license_name,
      license.license_number || '',
      license.issue_date || '',
      license.expiry_date || '',
      license.issuing_authority || '',
      license.status
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `licenses_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // Handle bulk import
  const handleBulkImport = async () => {
    try {
      const data = JSON.parse(bulkData);
      
      for (const license of data) {
        await fetch(`${BaseUrl}/licenses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...license, company_id: companyId, created_by: createdBy })
        });
      }
      
      setShowBulkModal(false);
      setBulkData('');
      alert('Bulk data imported successfully!');
      fetchData();
    } catch (error) {
      alert('Invalid JSON format');
    }
  };

  const getLicenseStatusBadge = (expiryDate) => {
    if (!expiryDate) return { text: 'Unknown', color: 'text-slate-600', bg: 'bg-slate-100', icon: AlertCircle };
    
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry < 0) {
      return { text: 'Expired', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertCircle };
    } else if (daysUntilExpiry <= 30) {
      return { text: 'Expiring Soon', color: 'text-amber-600', bg: 'bg-amber-100', icon: Clock };
    } else {
      return { text: 'Valid', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
    }
  };

  const getNoticeStatus = (level) => {
    switch(level) {
      case 'none':
        return { text: 'None', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
      case 'minor':
        return { text: 'Minor', color: 'text-amber-600', bg: 'bg-amber-100', icon: AlertCircle };
      case 'major':
        return { text: 'Major', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertTriangle };
      default:
        return { text: 'None', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
    }
  };

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-600">Regulatory Compliance</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Licenses, Notices & Environment</h1>
            <p className="mt-1 text-sm text-slate-500">Manage licenses, track regulatory notices, and monitor environmental compliance</p>
          </div>
          <div className="flex gap-3">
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
              onClick={saveForm}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/20 disabled:opacity-50"
            >
              <Save size={18} />
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">License/Certification</p>
                <div className="mt-1">
                  {formData.license_valid === 'yes' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <CheckCircle size={18} />
                      <span className="font-semibold">Valid</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-600">
                      <AlertCircle size={18} />
                      <span className="font-semibold">Invalid</span>
                    </span>
                  )}
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                <Shield size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Regulatory Notices</p>
                {(() => {
                  const notice = getNoticeStatus(formData.regulatory_notices);
                  const NoticeIcon = notice.icon;
                  return (
                    <div className={`mt-1 inline-flex items-center gap-1 ${notice.color}`}>
                      <NoticeIcon size={18} />
                      <span className="font-semibold">{notice.text}</span>
                    </div>
                  );
                })()}
              </div>
              <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                <FileText size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Environmental Compliance</p>
                <div className="mt-1">
                  {formData.environmental_compliance === 'yes' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <Leaf size={18} />
                      <span className="font-semibold">Compliant</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-600">
                      <AlertCircle size={18} />
                      <span className="font-semibold">Non-Compliant</span>
                    </span>
                  )}
                </div>
              </div>
              <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                <Leaf size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Consent Renewals</p>
                <div className="mt-1">
                  {formData.consent_renewals_pending === 'no' ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <CheckCircle size={18} />
                      <span className="font-semibold">Up to Date</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-amber-600">
                      <Clock size={18} />
                      <span className="font-semibold">Pending</span>
                    </span>
                  )}
                </div>
              </div>
              <div className="rounded-2xl bg-blue-500/10 p-3 text-blue-600">
                <Factory size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Main Compliance Form */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-4">Compliance Status</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* License Status */}
            <div className="rounded-xl border border-slate-200 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-700">License/Certification Valid?</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="license_valid"
                    value="yes"
                    checked={formData.license_valid === 'yes'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-emerald-600"
                  />
                  <span className="text-sm">Yes</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="license_valid"
                    value="no"
                    checked={formData.license_valid === 'no'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-rose-600"
                  />
                  <span className="text-sm">No</span>
                </label>
              </div>
            </div>

            {/* Expiring Soon/Expired */}
            <div className="rounded-xl border border-slate-200 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-700">Status</label>
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="license_expiring_soon"
                    checked={formData.license_expiring_soon}
                    onChange={handleInputChange}
                    className="h-4 w-4 rounded border-slate-300 text-amber-600"
                  />
                  <span className="text-sm">Expiring Soon</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="license_expired"
                    checked={formData.license_expired}
                    onChange={handleInputChange}
                    className="h-4 w-4 rounded border-slate-300 text-rose-600"
                  />
                  <span className="text-sm">Expired</span>
                </label>
              </div>
            </div>

            {/* Regulatory Notices */}
            <div className="rounded-xl border border-slate-200 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-700">Regulatory Notices?</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="regulatory_notices"
                    value="none"
                    checked={formData.regulatory_notices === 'none'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-emerald-600"
                  />
                  <span className="text-sm">None</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="regulatory_notices"
                    value="minor"
                    checked={formData.regulatory_notices === 'minor'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-amber-600"
                  />
                  <span className="text-sm">Minor</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="regulatory_notices"
                    value="major"
                    checked={formData.regulatory_notices === 'major'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-rose-600"
                  />
                  <span className="text-sm">Major</span>
                </label>
              </div>
            </div>

            {/* License Details */}
            <div className="rounded-xl border border-slate-200 p-4 md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">License Name</label>
              <input
                type="text"
                name="license_name"
                value={formData.license_name}
                onChange={handleInputChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="e.g., Factory License, Trade License, GST Registration"
              />
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-700">License Expiry Date</label>
              <input
                type="date"
                name="license_expiry_date"
                value={formData.license_expiry_date}
                onChange={handleInputChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Environmental Compliance */}
            <div className="rounded-xl border border-slate-200 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-700">Environmental Compliance?</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="environmental_compliance"
                    value="yes"
                    checked={formData.environmental_compliance === 'yes'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-emerald-600"
                  />
                  <span className="text-sm">Yes</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="environmental_compliance"
                    value="no"
                    checked={formData.environmental_compliance === 'no'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-rose-600"
                  />
                  <span className="text-sm">No</span>
                </label>
              </div>
            </div>

            {/* Consent Renewals */}
            <div className="rounded-xl border border-slate-200 p-4">
              <label className="mb-2 block text-sm font-medium text-slate-700">Consent Renewals Pending?</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="consent_renewals_pending"
                    value="yes"
                    checked={formData.consent_renewals_pending === 'yes'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-amber-600"
                  />
                  <span className="text-sm">Yes</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="consent_renewals_pending"
                    value="no"
                    checked={formData.consent_renewals_pending === 'no'}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-emerald-600"
                  />
                  <span className="text-sm">No</span>
                </label>
              </div>
            </div>

            {/* Additional Environmental Details */}
            <div className="rounded-xl border border-slate-200 p-4 md:col-span-3">
              <label className="mb-3 block text-sm font-medium text-slate-700">Environmental Clearances</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="pollution_control_consent_valid"
                    checked={formData.pollution_control_consent_valid}
                    onChange={handleInputChange}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span className="text-sm">Pollution Control Consent</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="hazardous_waste_authorization"
                    checked={formData.hazardous_waste_authorization}
                    onChange={handleInputChange}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span className="text-sm">Hazardous Waste Authorization</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="water_consent_valid"
                    checked={formData.water_consent_valid}
                    onChange={handleInputChange}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span className="text-sm">Water Consent Valid</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Licenses List Section */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck size={20} className="text-white" />
                <h2 className="text-lg font-semibold text-white">Licenses & Certifications</h2>
              </div>
              <button
                onClick={() => {
                  resetLicenseForm();
                  setShowLicenseModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-white/20 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/30"
              >
                + Add License
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">License Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">License Number</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Issue Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Expiry Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {licensesList.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-sm text-slate-500">
                      No licenses added yet. Click "Add License" to add.
                    </td>
                  </tr>
                ) : (
                  licensesList.map((license) => {
                    const status = getLicenseStatusBadge(license.expiry_date);
                    const StatusIcon = status.icon;
                    return (
                      <tr key={license.id} className="hover:bg-slate-50/80">
                        <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-900">
                          {license.license_name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {license.license_number || '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {license.issue_date ? new Date(license.issue_date).toLocaleDateString('en-IN') : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {license.expiry_date ? new Date(license.expiry_date).toLocaleDateString('en-IN') : '-'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${status.bg} ${status.color}`}>
                            <StatusIcon size={12} />
                            <span className="text-xs font-medium">{status.text}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => editLicense(license)}
                              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => deleteLicense(license.id)}
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 size={16} />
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

        {/* Inspection Dates */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-4">Inspection Schedule</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Last Inspection Date</label>
              <input
                type="date"
                name="last_inspection_date"
                value={formData.last_inspection_date}
                onChange={handleInputChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Next Inspection Date</label>
              <input
                type="date"
                name="next_inspection_date"
                value={formData.next_inspection_date}
                onChange={handleInputChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">Remarks / Notes</label>
              <textarea
                name="remarks"
                value={formData.remarks}
                onChange={handleInputChange}
                rows="3"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                placeholder="Any additional notes about compliance, inspections, or pending matters..."
              />
            </div>
          </div>
        </div>

        {/* License Modal */}
        {showLicenseModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
            <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white">
                    {editingLicense ? 'Edit License' : 'Add New License'}
                  </h2>
                  <button
                    onClick={() => {
                      setShowLicenseModal(false);
                      resetLicenseForm();
                    }}
                    className="rounded-lg bg-white/20 p-1 text-white hover:bg-white/30"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">License Name *</label>
                  <input
                    type="text"
                    value={licenseForm.license_name}
                    onChange={(e) => setLicenseForm({ ...licenseForm, license_name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g., Factory License, Trade License"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">License Number</label>
                  <input
                    type="text"
                    value={licenseForm.license_number}
                    onChange={(e) => setLicenseForm({ ...licenseForm, license_number: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Issue Date</label>
                    <input
                      type="date"
                      value={licenseForm.issue_date}
                      onChange={(e) => setLicenseForm({ ...licenseForm, issue_date: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Expiry Date</label>
                    <input
                      type="date"
                      value={licenseForm.expiry_date}
                      onChange={(e) => setLicenseForm({ ...licenseForm, expiry_date: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Issuing Authority</label>
                  <input
                    type="text"
                    value={licenseForm.issuing_authority}
                    onChange={(e) => setLicenseForm({ ...licenseForm, issuing_authority: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g., Municipal Corporation, Pollution Control Board"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
                  <select
                    value={licenseForm.status}
                    onChange={(e) => setLicenseForm({ ...licenseForm, status: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="expiring">Expiring Soon</option>
                    <option value="expired">Expired</option>
                    <option value="pending">Pending Renewal</option>
                  </select>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    onClick={() => {
                      setShowLicenseModal(false);
                      resetLicenseForm();
                    }}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={editingLicense ? updateLicense : addLicense}
                    disabled={loading}
                    className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-sm font-semibold text-white hover:shadow-lg disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : (editingLicense ? 'Update' : 'Add')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Import Modal */}
        {showBulkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white">Bulk Import Licenses</h2>
                  <button
                    onClick={() => {
                      setShowBulkModal(false);
                      setBulkData('');
                    }}
                    className="rounded-lg bg-white/20 p-1 text-white hover:bg-white/30"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              <div className="p-6">
                <textarea
                  value={bulkData}
                  onChange={(e) => setBulkData(e.target.value)}
                  rows={10}
                  className="w-full rounded-lg border border-slate-300 font-mono text-sm p-3 focus:border-emerald-500 focus:outline-none"
                  placeholder={`[
  {
    "license_name": "Factory License",
    "license_number": "FL/2024/001",
    "issue_date": "2024-01-01",
    "expiry_date": "2026-12-31",
    "issuing_authority": "Municipal Corporation",
    "status": "active"
  }
]`}
                />
                <div className="flex justify-end gap-3 mt-4">
                  <button
                    onClick={() => {
                      setShowBulkModal(false);
                      setBulkData('');
                    }}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleBulkImport}
                    className="rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Import
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LicensesEnvironment;