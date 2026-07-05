// Dashboard.jsx
import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { 
  FileText, 
  Shield, 
  Receipt, 
  Layers, 
  Award,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  AlertCircle,
  Clock,
  DollarSign,
  Users,
  Building,
  Calendar,
  ChevronRight,
  BarChart3,
  PieChart,
  Activity,
  AlertTriangle,
  Check,
  X
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';

const ComplianceDashboard = () => {
  const { user } = useContext(AuthContext);
  const company_id = user?.company_id || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    compliance: { total: 0, fullyCompliant: 0, partiallyCompliant: 0 },
    pf: { total: 0, employerTotal: 0, employeeTotal: 0 },
    tds: { total: 0, totalAmount: 0, paid: 0, pending: 0 },
    tdsQuarterly: { total: 0, form24qTotal: 0, form26qTotal: 0 },
    licenses: { total: 0, valid: 0, expiringSoon: 0, expired: 0 }
  });

  const [recentActivities, setRecentActivities] = useState([]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Build query parameters with company_id
      const params = new URLSearchParams();
      if (company_id) {
        params.append('company_id', company_id);
      }
      const queryString = params.toString();
      const baseUrl = import.meta.env.VITE_API_URL;

      // Fetch all data in parallel with company_id filter
      const [
        complianceRes,
        pfRes,
        tdsRes,
        tdsQuarterlyRes,
        licensesRes
      ] = await Promise.all([
        axios.get(`${baseUrl}/compliance-monthly${queryString ? `?${queryString}` : ''}`),
        axios.get(`${baseUrl}/pf-filing${queryString ? `?${queryString}` : ''}`),
        axios.get(`${baseUrl}/tds-payment${queryString ? `?${queryString}` : ''}`),
        axios.get(`${baseUrl}/tds-quarterly${queryString ? `?${queryString}` : ''}`),
        axios.get(`${baseUrl}/compliance-certifications${queryString ? `?${queryString}` : ''}`)
      ]);

      console.log('Compliance Response:', complianceRes.data);
      console.log('PF Response:', pfRes.data);
      console.log('TDS Response:', tdsRes.data);
      console.log('TDS Quarterly Response:', tdsQuarterlyRes.data);
      console.log('Licenses Response:', licensesRes.data);

      // Process Compliance Data
      const complianceData = complianceRes.data?.data || [];
      const statusCounts = complianceRes.data?.status_counts || { fully_compliant: 0, partially_compliant: 0 };
      
      // Process PF Data
      const pfData = pfRes.data?.data || [];
      const pfTotals = pfData.reduce((acc, curr) => ({
        employerTotal: acc.employerTotal + (parseFloat(curr.employer_contribution) || 0),
        employeeTotal: acc.employeeTotal + (parseFloat(curr.employee_contribution) || 0)
      }), { employerTotal: 0, employeeTotal: 0 });

      // Process TDS Data
      const tdsData = tdsRes.data?.data || [];
      const tdsTotals = tdsData.reduce((acc, curr) => ({
        totalAmount: acc.totalAmount + (parseFloat(curr.tds_amount) || 0),
        paid: acc.paid + (curr.paid_date ? 1 : 0),
        pending: acc.pending + (curr.paid_date ? 0 : 1)
      }), { totalAmount: 0, paid: 0, pending: 0 });

      // Process TDS Quarterly Data
      const tdsQuarterlyData = tdsQuarterlyRes.data?.data || [];
      const quarterlyTotals = tdsQuarterlyData.reduce((acc, curr) => ({
        form24qTotal: acc.form24qTotal + (parseFloat(curr.form24q_tds_amount) || 0),
        form26qTotal: acc.form26qTotal + (parseFloat(curr.form26q_tds_amount) || 0)
      }), { form24qTotal: 0, form26qTotal: 0 });

      // Process Licenses Data
      const licensesData = licensesRes.data?.data || [];
      const licenseCounts = licensesRes.data?.status_counts || { expired: 0, expiring_soon: 0, valid: 0 };

      setStats({
        compliance: {
          total: complianceData.length,
          fullyCompliant: parseInt(statusCounts.fully_compliant) || 0,
          partiallyCompliant: parseInt(statusCounts.partially_compliant) || 0
        },
        pf: {
          total: pfData.length,
          employerTotal: pfTotals.employerTotal,
          employeeTotal: pfTotals.employeeTotal
        },
        tds: {
          total: tdsData.length,
          totalAmount: tdsTotals.totalAmount,
          paid: tdsTotals.paid,
          pending: tdsTotals.pending
        },
        tdsQuarterly: {
          total: tdsQuarterlyData.length,
          form24qTotal: quarterlyTotals.form24qTotal,
          form26qTotal: quarterlyTotals.form26qTotal
        },
        licenses: {
          total: licensesData.length,
          valid: parseInt(licenseCounts.valid) || 0,
          expiringSoon: parseInt(licenseCounts.expiring_soon) || 0,
          expired: parseInt(licenseCounts.expired) || 0
        }
      });

      // Prepare recent activities
      const activities = [];
      
      complianceData.forEach(entry => {
        activities.push({
          id: `compliance-${entry.compliance_id}`,
          type: 'compliance',
          title: `Compliance Entry - FY ${entry.financial_year}`,
          status: entry.gst_compliance_status,
          date: entry.created_at,
          company_name: entry.company_name || `Company ${entry.company_id}`
        });
      });

      pfData.forEach(entry => {
        activities.push({
          id: `pf-${entry.pf_filing_id}`,
          type: 'pf',
          title: `PF Filing - ${entry.filing_month} ${entry.year}`,
          status: entry.filed_date ? 'Filed' : 'Pending',
          date: entry.created_at,
          amount: (parseFloat(entry.employer_contribution) || 0) + (parseFloat(entry.employee_contribution) || 0)
        });
      });

      tdsData.forEach(entry => {
        activities.push({
          id: `tds-${entry.tds_payment_id}`,
          type: 'tds',
          title: `TDS Payment - ${entry.payment_month} ${entry.payment_year || ''}`,
          status: entry.paid_date ? 'Paid' : 'Pending',
          date: entry.created_at,
          amount: parseFloat(entry.tds_amount) || 0
        });
      });

      tdsQuarterlyData.forEach(entry => {
        activities.push({
          id: `tdsq-${entry.tds_return_id}`,
          type: 'tds_quarterly',
          title: `TDS Quarterly - ${entry.quarter} ${entry.year || ''}`,
          status: entry.form24q_filed_date && entry.form26q_filed_date ? 'Filed' : 'Partial',
          date: entry.created_at,
          amount: (parseFloat(entry.form24q_tds_amount) || 0) + (parseFloat(entry.form26q_tds_amount) || 0)
        });
      });

      licensesData.forEach(entry => {
        activities.push({
          id: `license-${entry.license_id}`,
          type: 'license',
          title: `License - ${entry.license_name}`,
          status: entry.expiry_date ? 'Active' : 'N/A',
          date: entry.created_at,
          expiry: entry.expiry_date
        });
      });

      // Sort by date and get latest 10
      activities.sort((a, b) => new Date(b.date) - new Date(a.date));
      setRecentActivities(activities.slice(0, 10));

      setError('');
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setError('Failed to load dashboard data');
      setStats({
        compliance: { total: 0, fullyCompliant: 0, partiallyCompliant: 0 },
        pf: { total: 0, employerTotal: 0, employeeTotal: 0 },
        tds: { total: 0, totalAmount: 0, paid: 0, pending: 0 },
        tdsQuarterly: { total: 0, form24qTotal: 0, form26qTotal: 0 },
        licenses: { total: 0, valid: 0, expiringSoon: 0, expired: 0 }
      });
      setRecentActivities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (company_id) {
      fetchDashboardData();
    } else {
      // Reset stats if no company_id
      setStats({
        compliance: { total: 0, fullyCompliant: 0, partiallyCompliant: 0 },
        pf: { total: 0, employerTotal: 0, employeeTotal: 0 },
        tds: { total: 0, totalAmount: 0, paid: 0, pending: 0 },
        tdsQuarterly: { total: 0, form24qTotal: 0, form26qTotal: 0 },
        licenses: { total: 0, valid: 0, expiringSoon: 0, expired: 0 }
      });
      setRecentActivities([]);
      setLoading(false);
    }
  }, [company_id]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount || 0);
  };

  const getStatusColor = (status) => {
    const colors = {
      'Fully Compliant': 'bg-green-100 text-green-800',
      'Partially Compliant': 'bg-yellow-100 text-yellow-800',
      'Filed': 'bg-green-100 text-green-800',
      'Pending': 'bg-yellow-100 text-yellow-800',
      'Paid': 'bg-green-100 text-green-800',
      'Active': 'bg-blue-100 text-blue-800',
      'Partial': 'bg-orange-100 text-orange-800',
      'Not Filed': 'bg-red-100 text-red-800',
      'Not Paid': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'Fully Compliant': <CheckCircle className="w-4 h-4" />,
      'Partially Compliant': <AlertCircle className="w-4 h-4" />,
      'Filed': <CheckCircle className="w-4 h-4" />,
      'Pending': <Clock className="w-4 h-4" />,
      'Paid': <CheckCircle className="w-4 h-4" />,
      'Active': <CheckCircle className="w-4 h-4" />,
      'Not Filed': <X className="w-4 h-4" />,
      'Not Paid': <X className="w-4 h-4" />
    };
    return icons[status] || <AlertCircle className="w-4 h-4" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="flex items-center space-x-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
          <span className="text-gray-500">Loading dashboard...</span>
        </div>
      </div>
    );
  }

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
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-sm text-gray-500 mt-1">Overview of all compliance activities</p>
              {company_id && (
                <p className="text-xs text-gray-400 mt-1">Company ID: {company_id}</p>
              )}
            </div>
            <button
              onClick={fetchDashboardData}
              className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl transition-all shadow-md hover:shadow-lg"
            >
              <Activity className="w-4 h-4" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Compliance Card */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200 hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-blue-100 p-3 rounded-xl">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-full">Monthly</span>
            </div>
            <h3 className="text-sm font-medium text-gray-500">Compliance</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stats.compliance.total}</p>
            <div className="flex items-center space-x-3 mt-2">
              <span className="text-xs text-green-600 flex items-center">
                <Check className="w-3 h-3 mr-1" />
                {stats.compliance.fullyCompliant}
              </span>
              <span className="text-xs text-yellow-600 flex items-center">
                <AlertCircle className="w-3 h-3 mr-1" />
                {stats.compliance.partiallyCompliant}
              </span>
            </div>
          </div>

          {/* PF Card */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200 hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-purple-100 p-3 rounded-xl">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded-full">PF</span>
            </div>
            <h3 className="text-sm font-medium text-gray-500">PF Filings</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stats.pf.total}</p>
            <div className="flex items-center space-x-3 mt-2">
              <span className="text-xs text-gray-600">Employer: {formatCurrency(stats.pf.employerTotal)}</span>
            </div>
          </div>

          {/* TDS Card */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200 hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-green-100 p-3 rounded-xl">
                <Receipt className="w-6 h-6 text-green-600" />
              </div>
              <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">TDS</span>
            </div>
            <h3 className="text-sm font-medium text-gray-500">TDS Payments</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stats.tds.total}</p>
            <div className="flex items-center space-x-3 mt-2">
              <span className="text-xs text-green-600 flex items-center">
                <Check className="w-3 h-3 mr-1" />
                {stats.tds.paid} Paid
              </span>
              <span className="text-xs text-red-600 flex items-center">
                <Clock className="w-3 h-3 mr-1" />
                {stats.tds.pending} Pending
              </span>
            </div>
          </div>

          {/* Licenses Card */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200 hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-yellow-100 p-3 rounded-xl">
                <Award className="w-6 h-6 text-yellow-600" />
              </div>
              <span className="text-xs font-medium text-yellow-600 bg-yellow-50 px-2 py-1 rounded-full">Licenses</span>
            </div>
            <h3 className="text-sm font-medium text-gray-500">Licenses</h3>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stats.licenses.total}</p>
            <div className="flex items-center space-x-3 mt-2">
              <span className="text-xs text-green-600">{stats.licenses.valid} Valid</span>
              <span className="text-xs text-yellow-600">{stats.licenses.expiringSoon} Expiring</span>
              <span className="text-xs text-red-600">{stats.licenses.expired} Expired</span>
            </div>
          </div>
        </div>

        {/* Quick Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-100">Total TDS Amount</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.tds.totalAmount)}</p>
              </div>
              <DollarSign className="w-10 h-10 text-blue-200 opacity-50" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-100">Total PF Contributions</p>
                <p className="text-2xl font-bold">{formatCurrency(stats.pf.employerTotal + stats.pf.employeeTotal)}</p>
              </div>
              <Users className="w-10 h-10 text-purple-200 opacity-50" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-100">TDS Quarterly Returns</p>
                <p className="text-2xl font-bold">{stats.tdsQuarterly.total}</p>
              </div>
              <Layers className="w-10 h-10 text-green-200 opacity-50" />
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Compliance Status Chart */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Compliance Status</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Fully Compliant</span>
                  <span>{stats.compliance.fullyCompliant}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-green-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ 
                      width: stats.compliance.total > 0 
                        ? `${(stats.compliance.fullyCompliant / stats.compliance.total) * 100}%` 
                        : '0%' 
                    }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Partially Compliant</span>
                  <span>{stats.compliance.partiallyCompliant}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-yellow-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ 
                      width: stats.compliance.total > 0 
                        ? `${(stats.compliance.partiallyCompliant / stats.compliance.total) * 100}%` 
                        : '0%' 
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* License Status Chart */}
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">License Status</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Valid</span>
                  <span>{stats.licenses.valid}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-green-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ 
                      width: stats.licenses.total > 0 
                        ? `${(stats.licenses.valid / stats.licenses.total) * 100}%` 
                        : '0%' 
                    }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Expiring Soon</span>
                  <span>{stats.licenses.expiringSoon}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-yellow-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ 
                      width: stats.licenses.total > 0 
                        ? `${(stats.licenses.expiringSoon / stats.licenses.total) * 100}%` 
                        : '0%' 
                    }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Expired</span>
                  <span>{stats.licenses.expired}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-red-600 h-2.5 rounded-full transition-all duration-500"
                    style={{ 
                      width: stats.licenses.total > 0 
                        ? `${(stats.licenses.expired / stats.licenses.total) * 100}%` 
                        : '0%' 
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-green-500 to-green-600">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white flex items-center">
                <Activity className="w-5 h-5 mr-2" />
                Recent Activities
              </h3>
              <span className="text-xs text-green-100">{recentActivities.length} entries</span>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {recentActivities.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No recent activities for your company</p>
              </div>
            ) : (
              recentActivities.map((activity, index) => (
                <div key={activity.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`p-2 rounded-lg ${
                        activity.type === 'compliance' ? 'bg-blue-100' :
                        activity.type === 'pf' ? 'bg-purple-100' :
                        activity.type === 'tds' ? 'bg-green-100' :
                        activity.type === 'tds_quarterly' ? 'bg-orange-100' :
                        'bg-yellow-100'
                      }`}>
                        {activity.type === 'compliance' && <FileText className="w-4 h-4 text-blue-600" />}
                        {activity.type === 'pf' && <Users className="w-4 h-4 text-purple-600" />}
                        {activity.type === 'tds' && <Receipt className="w-4 h-4 text-green-600" />}
                        {activity.type === 'tds_quarterly' && <Layers className="w-4 h-4 text-orange-600" />}
                        {activity.type === 'license' && <Award className="w-4 h-4 text-yellow-600" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                        <div className="flex items-center space-x-3 mt-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full flex items-center space-x-1 ${getStatusColor(activity.status)}`}>
                            {getStatusIcon(activity.status)}
                            <span>{activity.status}</span>
                          </span>
                          {activity.amount && (
                            <span className="text-xs text-gray-500">{formatCurrency(activity.amount)}</span>
                          )}
                          {activity.expiry && (
                            <span className="text-xs text-gray-500">
                              Expires: {new Date(activity.expiry).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-gray-400">
                      {new Date(activity.date).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplianceDashboard;