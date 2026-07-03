import React, { useContext, useState, useEffect } from 'react';
import { 
  Save, 
  Edit2, 
  Trash2,
  CheckCircle,
  AlertCircle,
  Calendar,
  DollarSign,
  Users,
  Download,
  Upload,
  X,
  TrendingUp,
  FileText,
  Clock,
  Plus,
  Filter
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const BaseUrl = 'http://localhost:5000/api';

const PFFilingsForm = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  const createdBy = user?.id ?? user?.user_id ?? null;

  const [loading, setLoading] = useState(false);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [entries, setEntries] = useState({});
  const [editingCell, setEditingCell] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkData, setBulkData] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState('');

  // Months array for financial year
  const months = [
    'April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December', 'January', 'February', 'March'
  ];

  const monthNumbers = {
    'April': 4, 'May': 5, 'June': 6, 'July': 7, 'August': 8, 'September': 9,
    'October': 10, 'November': 11, 'December': 12, 'January': 1, 'February': 2, 'March': 3
  };

  const getFinancialYear = (year) => {
    return `${year}-${year + 1}`;
  };

  // Calculate due date (15th of next month)
  const calculateDueDate = (month, year) => {
    let dueMonth = monthNumbers[month] + 1;
    let dueYear = year;
    
    if (dueMonth > 12) {
      dueMonth = 1;
      dueYear = year + 1;
    }
    
    const date = new Date(dueYear, dueMonth - 1, 15);
    return date.toISOString().split('T')[0];
  };

  // Get empty entry
  const getEmptyEntry = (month) => ({
    filing_id: null,
    company_id: companyId,
    month: month,
    filing_year: selectedYear,
    due_date: calculateDueDate(month, selectedYear),
    filed_date: '',
    pay_due_date: calculateDueDate(month, selectedYear),
    paid_date: '',
    employer_contribution: 0,
    employee_contribution: 0,
    late_fee: 0,
    interest: 0,
    filing_status: 'pending',
    payment_status: 'pending',
    remarks: '',
    created_by: createdBy
  });

  // Initialize entries
  useEffect(() => {
    const initialEntries = {};
    months.forEach(month => {
      initialEntries[month] = getEmptyEntry(month);
    });
    setEntries(initialEntries);
  }, [selectedYear]);

  // Fetch existing data
  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BaseUrl}/pf-filings?company_id=${companyId}&year=${selectedYear}`);
      const data = await response.json();
      
      console.log('API Response:', data); // Debug log
      
      if (data.success && data.data) {
        // Check if entries have company_id field
        const entriesData = data.data;
        let filteredData = entriesData;
        
        // Only filter by company_id if entries have the field
        if (entriesData.length > 0 && entriesData[0].company_id !== undefined) {
          filteredData = companyId 
            ? entriesData.filter(entry => entry.company_id === parseInt(companyId))
            : entriesData;
        }
        
        console.log('Filtered Data:', filteredData); // Debug log
        
        const updatedEntries = { ...entries };
        filteredData.forEach(entry => {
          if (updatedEntries[entry.month]) {
            updatedEntries[entry.month] = { ...updatedEntries[entry.month], ...entry };
          }
        });
        setEntries(updatedEntries);
      }
    } catch (error) {
      console.error('Error fetching PF filings:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (companyId) {
      fetchData();
    }
  }, [companyId, selectedYear]);

  // Handle cell edit
  const handleCellEdit = (month, field, value) => {
    setEntries(prev => ({
      ...prev,
      [month]: { ...prev[month], [field]: value }
    }));
    setEditingCell(null);
  };

  // Save single entry
  const saveEntry = async (month) => {
    const entry = entries[month];
    setLoading(true);
    
    try {
      const url = entry.filing_id 
        ? `${BaseUrl}/pf-filings/${entry.filing_id}`
        : `${BaseUrl}/pf-filings`;
      
      const method = entry.filing_id ? 'PUT' : 'POST';
      
      // Prepare data - only include company_id if it exists in the entry
      const saveData = { ...entry };
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saveData)
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(`${month} PF filing saved successfully!`);
        fetchData();
      } else {
        alert(data.message || 'Save failed');
      }
    } catch (error) {
      console.error('Error saving entry:', error);
      alert('Error saving entry');
    } finally {
      setLoading(false);
    }
  };

  // Save all entries
  const saveAllEntries = async () => {
    setLoading(true);
    try {
      const savePromises = [];
      
      for (const month of months) {
        const entry = entries[month];
        if (entry.employer_contribution > 0 || entry.employee_contribution > 0 || entry.filed_date) {
          const url = entry.filing_id 
            ? `${BaseUrl}/pf-filings/${entry.filing_id}`
            : `${BaseUrl}/pf-filings`;
          
          const method = entry.filing_id ? 'PUT' : 'POST';
          
          const saveData = { ...entry };
          
          savePromises.push(fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(saveData)
          }));
        }
      }

      await Promise.all(savePromises);
      alert('All PF filings saved successfully!');
      fetchData();
    } catch (error) {
      console.error('Error saving entries:', error);
      alert('Error saving entries');
    } finally {
      setLoading(false);
    }
  };

  // Delete entry
  const deleteEntry = async (month) => {
    const entry = entries[month];
    if (!entry.filing_id) return;
    
    if (window.confirm(`Delete PF filing for ${month} ${getFinancialYear(selectedYear)}?`)) {
      setLoading(true);
      try {
        const response = await fetch(`${BaseUrl}/pf-filings/${entry.filing_id}`, { method: 'DELETE' });
        const data = await response.json();
        
        if (data.success) {
          alert(`${month} PF filing deleted successfully!`);
          setEntries(prev => ({
            ...prev,
            [month]: getEmptyEntry(month)
          }));
          fetchData();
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

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['Month', 'Due Date', 'Filed Date', 'Pay Due Date', 'Paid Date', 'Employer (₹)', 'Employee (₹)', 'Late Fee', 'Interest', 'Status'];
    const rows = Object.values(entries).map(entry => [
      entry.month,
      entry.due_date,
      entry.filed_date || '',
      entry.pay_due_date,
      entry.paid_date || '',
      entry.employer_contribution,
      entry.employee_contribution,
      entry.late_fee || 0,
      entry.interest || 0,
      entry.filing_status
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pf_filings_${getFinancialYear(selectedYear)}.csv`;
    a.click();
  };

  // Handle bulk import
  const handleBulkImport = async () => {
    try {
      const data = JSON.parse(bulkData);
      const updatedEntries = { ...entries };
      
      data.forEach(entry => {
        if (updatedEntries[entry.month]) {
          updatedEntries[entry.month] = { ...updatedEntries[entry.month], ...entry };
        }
      });
      
      setEntries(updatedEntries);
      setShowBulkModal(false);
      setBulkData('');
      alert('Bulk data imported successfully!');
    } catch (error) {
      alert('Invalid JSON format');
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'filed':
        return { text: 'Filed', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
      case 'pending':
        return { text: 'Pending', color: 'text-amber-600', bg: 'bg-amber-100', icon: Clock };
      case 'overdue':
        return { text: 'Overdue', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertCircle };
      default:
        return { text: 'Not Filed', color: 'text-slate-600', bg: 'bg-slate-100', icon: AlertCircle };
    }
  };

  const EditableCell = ({ value, month, field, isDate = false }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(value || '');

    const handleSave = () => {
      handleCellEdit(month, field, editValue);
      setIsEditing(false);
    };

    if (isEditing) {
      return (
        <div className="flex items-center gap-1">
          <input
            type={isDate ? 'date' : 'number'}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="w-28 rounded border border-indigo-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            autoFocus
          />
          <button
            onClick={handleSave}
            className="rounded bg-indigo-500 px-2 py-1 text-white hover:bg-indigo-600"
          >
            ✓
          </button>
          <button
            onClick={() => setIsEditing(false)}
            className="rounded bg-slate-300 px-2 py-1 text-slate-700 hover:bg-slate-400"
          >
            ✗
          </button>
        </div>
      );
    }

    return (
      <div
        onClick={() => setIsEditing(true)}
        className="cursor-pointer rounded px-2 py-1 hover:bg-indigo-50 min-w-[80px]"
      >
        {isDate && value ? new Date(value).toLocaleDateString('en-IN') : (value || '-')}
      </div>
    );
  };

  const totalEmployerContribution = Object.values(entries).reduce((sum, e) => sum + (e.employer_contribution || 0), 0);
  const totalEmployeeContribution = Object.values(entries).reduce((sum, e) => sum + (e.employee_contribution || 0), 0);
  const totalLateFee = Object.values(entries).reduce((sum, e) => sum + (e.late_fee || 0), 0);
  const totalInterest = Object.values(entries).reduce((sum, e) => sum + (e.interest || 0), 0);
  const filedCount = Object.values(entries).filter(e => e.filing_status === 'filed').length;
  const pendingCount = Object.values(entries).filter(e => e.filing_status === 'pending').length;

  return (
    <div className="min-h-full bg-slate-50">
      <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-indigo-600">Statutory Compliance</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">PF Filings Tracker</h1>
            <p className="mt-1 text-sm text-slate-500">
              Provident Fund Filings - Financial Year {getFinancialYear(selectedYear)}
            </p>
          </div>
          <div className="flex gap-3">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
            >
              {[2023, 2024, 2025, 2026].map(year => (
                <option key={year} value={year}>{year}-{year + 1}</option>
              ))}
            </select>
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
              onClick={saveAllEntries}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/20 disabled:opacity-50"
            >
              <Save size={18} />
              {loading ? 'Saving...' : 'Save All'}
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Employer PF</p>
                <p className="text-2xl font-bold text-slate-900">₹{totalEmployerContribution.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-600">
                <Users size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Employee PF</p>
                <p className="text-2xl font-bold text-slate-900">₹{totalEmployeeContribution.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                <DollarSign size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Late Fee</p>
                <p className="text-2xl font-bold text-rose-600">₹{totalLateFee.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl bg-rose-500/10 p-3 text-rose-600">
                <AlertCircle size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Interest</p>
                <p className="text-2xl font-bold text-amber-600">₹{totalInterest.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                <TrendingUp size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Compliance Rate</p>
                <p className="text-2xl font-bold text-slate-900">{Math.round((filedCount / 12) * 100)}%</p>
                <p className="text-xs text-slate-500">{filedCount}/12 months filed</p>
              </div>
              <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                <FileText size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* PF Filings Table */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users size={20} className="text-white" />
                <h2 className="text-lg font-semibold text-white">PF Filings - Monthly Details</h2>
              </div>
              <div className="text-white text-sm">
                Due Date: 15th of next month
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Month</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Due Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Filed Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Pay Due</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Paid Date</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Employer (₹)</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Employee (₹)</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Late Fee</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Interest</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {months.map((month) => {
                  const entry = entries[month];
                  const status = getStatusBadge(entry?.filing_status);
                  const StatusIcon = status.icon;
                  
                  return (
                    <tr key={month} className="hover:bg-slate-50/80">
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-900">
                        {month}
                       </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                        {entry?.due_date ? new Date(entry.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '15th'}
                       </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <EditableCell
                          value={entry?.filed_date}
                          month={month}
                          field="filed_date"
                          isDate={true}
                        />
                       </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                        {entry?.pay_due_date ? new Date(entry.pay_due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '15th'}
                       </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <EditableCell
                          value={entry?.paid_date}
                          month={month}
                          field="paid_date"
                          isDate={true}
                        />
                       </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <EditableCell
                          value={entry?.employer_contribution}
                          month={month}
                          field="employer_contribution"
                        />
                       </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <EditableCell
                          value={entry?.employee_contribution}
                          month={month}
                          field="employee_contribution"
                        />
                       </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <EditableCell
                          value={entry?.late_fee}
                          month={month}
                          field="late_fee"
                        />
                       </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <EditableCell
                          value={entry?.interest}
                          month={month}
                          field="interest"
                        />
                       </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <select
                          value={entry?.filing_status || 'pending'}
                          onChange={(e) => handleCellEdit(month, 'filing_status', e.target.value)}
                          className={`rounded-lg border px-2 py-1 text-xs focus:outline-none ${status.bg} ${status.color}`}
                        >
                          <option value="filed">Filed</option>
                          <option value="pending">Pending</option>
                          <option value="overdue">Overdue</option>
                        </select>
                       </td>
                      <td className="whitespace-nowrap px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => saveEntry(month)}
                            className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                            title="Save"
                          >
                            <Save size={16} />
                          </button>
                          {entry?.filing_id && (
                            <button
                              onClick={() => deleteEntry(month)}
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                       </td>
                    </tr>
                  );
                })}
              </tbody>
             </table>
          </div>
        </div>

        {/* Bulk Import Modal */}
        {showBulkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">Bulk Import PF Filings</h2>
                    <p className="mt-1 text-sm text-indigo-100">Import PF data using JSON format</p>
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
    "month": "April",
    "filed_date": "2024-05-15",
    "paid_date": "2024-05-15",
    "employer_contribution": 25000,
    "employee_contribution": 18000,
    "late_fee": 0,
    "interest": 0,
    "filing_status": "filed"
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
    </div>
  );
};

export default PFFilingsForm;