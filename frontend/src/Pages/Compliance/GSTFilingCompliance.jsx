import React, { useContext, useState, useEffect } from 'react';
import { 
  FileText, 
  Calendar, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  TrendingUp,
  Shield,
  Download,
  Save,
  X,
  Building,
  CreditCard,
  AlertTriangle,
  Star
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = 'http://localhost:5000/api';

const GSTFilingForm = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  const createdBy = user?.id ?? user?.user_id ?? null;

  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });

  // Form state
  const [formData, setFormData] = useState({
    company_id: companyId,
    filing_month: new Date().getMonth() + 1,
    filing_year: new Date().getFullYear(),
    gst_return_type: 'GSTR-3B',
    due_date: '',
    actual_filing_date: '',
    gst_amount_paid: 0,
    late_fee_paid: 0,
    interest_paid: 0,
    filing_status: 'filed',
    compliance_status: 'compliant',
    payment_delay_days: 0,
    remarks: '',
    created_by: createdBy
  });

  // Auto-calculated fields
  const [autoCalculated, setAutoCalculated] = useState({
    paymentDelayDays: 0,
    complianceScore: 100,
    filingDiscipline: 'High',
    isLate: false,
    daysLate: 0
  });

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      company_id: companyId,
      created_by: createdBy
    }));
  }, [companyId, createdBy]);

  // Calculate payment delay days when due date or actual filing date changes
  useEffect(() => {
    calculatePaymentDelay();
  }, [formData.due_date, formData.actual_filing_date]);

  // Calculate compliance status when payment delay changes
  useEffect(() => {
    calculateCompliance();
  }, [autoCalculated.paymentDelayDays, formData.filing_status]);

  const calculatePaymentDelay = () => {
    if (!formData.due_date || !formData.actual_filing_date) {
      setAutoCalculated(prev => ({ ...prev, paymentDelayDays: 0, daysLate: 0, isLate: false }));
      setFormData(prev => ({ ...prev, payment_delay_days: 0 }));
      return;
    }

    const dueDate = new Date(formData.due_date);
    const actualDate = new Date(formData.actual_filing_date);
    
    if (actualDate > dueDate) {
      const diffTime = Math.abs(actualDate - dueDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setAutoCalculated(prev => ({ 
        ...prev, 
        paymentDelayDays: diffDays,
        daysLate: diffDays,
        isLate: true
      }));
      setFormData(prev => ({ ...prev, payment_delay_days: diffDays }));
    } else {
      setAutoCalculated(prev => ({ 
        ...prev, 
        paymentDelayDays: 0,
        daysLate: 0,
        isLate: false
      }));
      setFormData(prev => ({ ...prev, payment_delay_days: 0 }));
    }
  };

  const calculateCompliance = () => {
    let score = 100;
    let discipline = 'High';
    let status = 'compliant';

    // Penalty for late filing
    if (autoCalculated.paymentDelayDays > 0) {
      score -= Math.min(50, autoCalculated.paymentDelayDays * 2);
      if (autoCalculated.paymentDelayDays <= 5) {
        discipline = 'Medium';
        status = 'partially_compliant';
      } else if (autoCalculated.paymentDelayDays <= 15) {
        discipline = 'Low';
        status = 'non_compliant';
      } else {
        discipline = 'Poor';
        status = 'defaulted';
      }
    }

    // Penalty for not filed
    if (formData.filing_status === 'not_filed') {
      score = 0;
      discipline = 'Poor';
      status = 'defaulted';
    } else if (formData.filing_status === 'filed_with_errors') {
      score = Math.min(score, 60);
      if (discipline === 'High') discipline = 'Medium';
    }

    setAutoCalculated(prev => ({
      ...prev,
      complianceScore: Math.max(0, score),
      filingDiscipline: discipline,
      complianceStatus: status
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const payload = {
        ...formData,
        company_id: companyId,
        created_by: createdBy,
        payment_delay_days: autoCalculated.paymentDelayDays,
        compliance_score: autoCalculated.complianceScore,
        filing_discipline: autoCalculated.filingDiscipline
      };

      const url = editingEntry 
        ? `${BaseUrl}/gst-filing/${editingEntry.gst_filing_id}`
        : `${BaseUrl}/gst-filing`;
      
      const method = editingEntry ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(editingEntry ? 'GST filing entry updated successfully!' : 'GST filing entry created successfully!');
        setShowForm(false);
        setEditingEntry(null);
        resetForm();
        fetchEntries();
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

  const resetForm = () => {
    setFormData({
      company_id: companyId,
      filing_month: new Date().getMonth() + 1,
      filing_year: new Date().getFullYear(),
      gst_return_type: 'GSTR-3B',
      due_date: '',
      actual_filing_date: '',
      gst_amount_paid: 0,
      late_fee_paid: 0,
      interest_paid: 0,
      filing_status: 'filed',
      compliance_status: 'compliant',
      payment_delay_days: 0,
      remarks: '',
      created_by: createdBy
    });
    setAutoCalculated({
      paymentDelayDays: 0,
      complianceScore: 100,
      filingDiscipline: 'High',
      isLate: false,
      daysLate: 0
    });
  };

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BaseUrl}/gst-filing?company_id=${companyId}&year=${selectedPeriod.year}&month=${selectedPeriod.month}`);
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

  useEffect(() => {
    if (companyId) {
      fetchEntries();
    }
  }, [companyId, selectedPeriod]);

  const getFilingStatusBadge = (status) => {
    switch(status) {
      case 'filed':
        return { text: 'On-time', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
      case 'filed_with_errors':
        return { text: 'Filed with Errors', color: 'text-amber-600', bg: 'bg-amber-100', icon: AlertCircle };
      case 'not_filed':
        return { text: 'Not Filed', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertTriangle };
      default:
        return { text: 'Unknown', color: 'text-slate-600', bg: 'bg-slate-100', icon: FileText };
    }
  };

  const getComplianceBadge = (score) => {
    if (score >= 90) return { text: 'Fully Compliant', color: 'text-emerald-600', bg: 'bg-emerald-100' };
    if (score >= 70) return { text: 'Partially Compliant', color: 'text-amber-600', bg: 'bg-amber-100' };
    if (score >= 50) return { text: 'Non-Compliant', color: 'text-orange-600', bg: 'bg-orange-100' };
    return { text: 'Defaulted', color: 'text-rose-600', bg: 'bg-rose-100' };
  };

  const getDisciplineBadge = (discipline) => {
    switch(discipline) {
      case 'High':
        return { text: 'High', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: Star };
      case 'Medium':
        return { text: 'Medium', color: 'text-amber-600', bg: 'bg-amber-100', icon: TrendingUp };
      case 'Low':
        return { text: 'Low', color: 'text-orange-600', bg: 'bg-orange-100', icon: AlertCircle };
      default:
        return { text: 'Poor', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertTriangle };
    }
  };

  const getMonthName = (month) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1];
  };

  const formatDate = (date) => {
    if (!date) return 'Not set';
    return new Date(date).toLocaleDateString('en-IN');
  };

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-indigo-600">Tax Compliance</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">GST Filing Compliance</h1>
            <p className="mt-1 text-sm text-slate-500">Track GST return filings, payment compliance, and filing discipline</p>
          </div>
          <button
            onClick={() => {
              setEditingEntry(null);
              resetForm();
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/20"
          >
            <FileText size={18} />
            Add Filing Record
          </button>
        </div>

        {/* Period Filter */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Financial Year</label>
              <select
                value={selectedPeriod.year}
                onChange={(e) => setSelectedPeriod({ ...selectedPeriod, year: parseInt(e.target.value) })}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              >
                {[2023, 2024, 2025, 2026].map(year => (
                  <option key={year} value={year}>{year}-{year + 1}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Month</label>
              <select
                value={selectedPeriod.month}
                onChange={(e) => setSelectedPeriod({ ...selectedPeriod, month: parseInt(e.target.value) })}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                  <option key={month} value={month}>{getMonthName(month)}</option>
                ))}
              </select>
            </div>
            <button
              onClick={fetchEntries}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800"
            >
              Load Records
            </button>
          </div>
        </div>

        {/* Current Period Summary Card */}
        {entries.length > 0 && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
              {/* Filing Status */}
              <div className="rounded-xl bg-slate-50 p-4 text-center">
                <p className="text-sm font-medium text-slate-600">GST Filing Status</p>
                {(() => {
                  const latestEntry = entries[0];
                  const status = getFilingStatusBadge(latestEntry.filing_status);
                  const StatusIcon = status.icon;
                  return (
                    <div className="mt-2">
                      <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${status.bg} ${status.color}`}>
                        <StatusIcon size={16} />
                        <span className="font-semibold">{status.text}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Compliance Status */}
              <div className="rounded-xl bg-slate-50 p-4 text-center">
                <p className="text-sm font-medium text-slate-600">GST Compliance</p>
                {(() => {
                  const latestEntry = entries[0];
                  const compliance = getComplianceBadge(latestEntry.compliance_score || 100);
                  return (
                    <div className="mt-2">
                      <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${compliance.bg} ${compliance.color}`}>
                        <Shield size={16} />
                        <span className="font-semibold">{compliance.text}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Payment Delay */}
              <div className="rounded-xl bg-slate-50 p-4 text-center">
                <p className="text-sm font-medium text-slate-600">GST Payment Delay (Days)</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {entries[0]?.payment_delay_days || 0}
                </p>
                <p className="text-xs text-slate-500 mt-1">Number of days payment was delayed</p>
              </div>

              {/* Filing Discipline */}
              <div className="rounded-xl bg-slate-50 p-4 text-center">
                <p className="text-sm font-medium text-slate-600">Filing Discipline</p>
                {(() => {
                  const latestEntry = entries[0];
                  const discipline = getDisciplineBadge(latestEntry.filing_discipline || 'High');
                  const DisciplineIcon = discipline.icon;
                  return (
                    <div className="mt-2">
                      <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${discipline.bg} ${discipline.color}`}>
                        <DisciplineIcon size={16} />
                        <span className="font-semibold">{discipline.text}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* GST Filing Form Modal */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {editingEntry ? 'Edit GST Filing Record' : 'Add GST Filing Record'}
                    </h2>
                    <p className="mt-1 text-sm text-indigo-100">Record monthly GST return filing details</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowForm(false);
                      setEditingEntry(null);
                      resetForm();
                    }}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="overflow-y-auto p-6 max-h-[calc(90vh-120px)]">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {/* Period Information */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <Calendar size={16} className="text-indigo-500" />
                      Filing Period
                    </h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">Month</label>
                        <select
                          name="filing_month"
                          value={formData.filing_month}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                          required
                        >
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                            <option key={month} value={month}>{getMonthName(month)}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">Year</label>
                        <select
                          name="filing_year"
                          value={formData.filing_year}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                          required
                        >
                          {[2023, 2024, 2025, 2026].map(year => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">Return Type</label>
                        <select
                          name="gst_return_type"
                          value={formData.gst_return_type}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                        >
                          <option value="GSTR-1">GSTR-1 (Outward Supplies)</option>
                          <option value="GSTR-3B">GSTR-3B (Monthly Return)</option>
                          <option value="GSTR-9">GSTR-9 (Annual Return)</option>
                          <option value="GSTR-9C">GSTR-9C (Audit Report)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Filing Dates */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <Clock size={16} className="text-amber-500" />
                      Filing Dates
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">Due Date of Filing Return</label>
                        <input
                          type="date"
                          name="due_date"
                          value={formData.due_date}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                          required
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">Actual Filing Date</label>
                        <input
                          type="date"
                          name="actual_filing_date"
                          value={formData.actual_filing_date}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Payment Details */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <CreditCard size={16} className="text-emerald-500" />
                      Payment Details
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">GST Amount Paid (₹)</label>
                        <input
                          type="number"
                          name="gst_amount_paid"
                          value={formData.gst_amount_paid}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">Late Fee Paid (₹)</label>
                        <input
                          type="number"
                          name="late_fee_paid"
                          value={formData.late_fee_paid}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">Interest Paid (₹)</label>
                        <input
                          type="number"
                          name="interest_paid"
                          value={formData.interest_paid}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                          min="0"
                          step="0.01"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Auto-Calculated Fields */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-sm md:col-span-2">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <TrendingUp size={16} className="text-indigo-500" />
                      Auto-Calculated Compliance Metrics
                    </h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div className="rounded-lg bg-white p-3 text-center">
                        <p className="text-xs text-slate-500">Payment Delay (Days)</p>
                        <p className={`text-xl font-bold ${autoCalculated.paymentDelayDays > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {autoCalculated.paymentDelayDays}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-3 text-center">
                        <p className="text-xs text-slate-500">Compliance Score</p>
                        <p className={`text-xl font-bold ${autoCalculated.complianceScore >= 90 ? 'text-emerald-600' : autoCalculated.complianceScore >= 70 ? 'text-amber-600' : 'text-rose-600'}`}>
                          {autoCalculated.complianceScore}%
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-3 text-center">
                        <p className="text-xs text-slate-500">Filing Discipline</p>
                        <p className={`text-xl font-bold ${autoCalculated.filingDiscipline === 'High' ? 'text-emerald-600' : autoCalculated.filingDiscipline === 'Medium' ? 'text-amber-600' : 'text-rose-600'}`}>
                          {autoCalculated.filingDiscipline}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Filing Status */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <label className="mb-2 block text-sm font-medium text-slate-700">Filing Status</label>
                    <select
                      name="filing_status"
                      value={formData.filing_status}
                      onChange={handleInputChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                    >
                      <option value="filed">Filed - On Time</option>
                      <option value="filed_with_errors">Filed with Errors</option>
                      <option value="not_filed">Not Filed</option>
                    </select>
                  </div>

                  {/* Remarks */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-slate-700">Remarks / Notes</label>
                    <textarea
                      name="remarks"
                      value={formData.remarks}
                      onChange={handleInputChange}
                      rows="3"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
                      placeholder="Any additional notes about the filing..."
                    />
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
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
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/20 disabled:opacity-50"
                  >
                    <Save size={18} />
                    {loading ? 'Saving...' : (editingEntry ? 'Update Record' : 'Save Record')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Filing History Table */}
        {entries.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50/80">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Period</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Return Type</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Due Date</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Filing Date</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Delay (Days)</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Discipline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {entries.map((entry) => {
                    const status = getFilingStatusBadge(entry.filing_status);
                    const StatusIcon = status.icon;
                    const discipline = getDisciplineBadge(entry.filing_discipline || 'High');
                    const DisciplineIcon = discipline.icon;
                    
                    return (
                      <tr key={entry.gst_filing_id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-900">
                          {getMonthName(entry.filing_month)} {entry.filing_year}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                          {entry.gst_return_type}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                          {formatDate(entry.due_date)}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                          {formatDate(entry.actual_filing_date)}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span className={`text-sm font-medium ${entry.payment_delay_days > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {entry.payment_delay_days}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${status.bg} ${status.color}`}>
                            <StatusIcon size={12} />
                            <span className="text-xs font-medium">{status.text}</span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${discipline.bg} ${discipline.color}`}>
                            <DisciplineIcon size={12} />
                            <span className="text-xs font-medium">{discipline.text}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GSTFilingForm;