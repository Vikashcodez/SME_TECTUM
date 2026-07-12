import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/layout/Layout';

const BaseUrl = import.meta.env.VITE_API_URL;

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const compactCurrency = (value) => {
  const amount = Number(value || 0);
  if (Math.abs(amount) >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (Math.abs(amount) >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return currencyFormatter.format(amount);
};

const compactNumber = (value) => new Intl.NumberFormat('en-IN').format(Number(value || 0));

const monthName = (value) => {
  const lookup = {
    january: 'Jan', february: 'Feb', march: 'Mar', april: 'Apr', may: 'May', june: 'Jun',
    july: 'Jul', august: 'Aug', september: 'Sep', october: 'Oct', november: 'Nov', december: 'Dec'
  };
  return lookup[String(value || '').toLowerCase()] || value || '-';
};

const ChevronRightIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

const TrendIcon = ({ delta }) => (
  <span className={`text-xs font-semibold ${delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
    {delta >= 0 ? '↑' : '↓'} {Math.abs(delta).toFixed(1)}%
  </span>
);

const UserDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const companyId = user?.company_id ?? user?.companyId ?? user?.company_info?.company_id ?? null;

  const [company, setCompany] = useState(null);
  const [financialSummary, setFinancialSummary] = useState(null);
  const [financialRows, setFinancialRows] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      if (!companyId) {
        setLoading(false);
        setError('Company context was not available for this account.');
        return;
      }

      try {
        setLoading(true);
        setError('');

        const [companyRes, financialSummaryRes, financialRowsRes, suppliersRes] = await Promise.all([
          axios.get(`${BaseUrl}/companies/${companyId}`),
          axios.get(`${BaseUrl}/financials/summary/${companyId}`),
          axios.get(`${BaseUrl}/financials/company/${companyId}?limit=12`),
          axios.get(`${BaseUrl}/supplier-master/company/${companyId}`),
        ]);

        setCompany(companyRes?.data?.data || null);
        setFinancialSummary(financialSummaryRes?.data?.data || null);
        setFinancialRows(Array.isArray(financialRowsRes?.data?.data) ? financialRowsRes.data.data : []);
        setSuppliers(Array.isArray(suppliersRes?.data?.data) ? suppliersRes.data.data : []);
      } catch (fetchError) {
        console.error('Dashboard load error:', fetchError);
        setError(fetchError?.response?.data?.message || 'Unable to load dashboard data right now.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [companyId]);

  const latestFinancial = financialRows[0] || null;
  const previousFinancial = financialRows[1] || null;

  const metrics = useMemo(() => {
    const revenue = Number(financialSummary?.total_revenue || 0);
    const expenses = Number(financialSummary?.total_expenses || 0);
    const netProfit = Number(financialSummary?.total_net_profit || revenue - expenses);
    const suppliersCount = suppliers.length;
    const monthsCovered = Number(financialSummary?.total_months || financialRows.length || 0);
    const avgCashReserve = Number(financialSummary?.avg_cash_reserve_months || 0);
    const totalReceivables = Number(financialSummary?.total_receivables || 0);

    return {
      revenue,
      expenses,
      netProfit,
      suppliersCount,
      monthsCovered,
      avgCashReserve,
      totalReceivables,
    };
  }, [financialSummary, financialRows.length, suppliers.length]);

  const revenueChange = useMemo(() => {
    if (!latestFinancial || !previousFinancial) return 0;
    const latest = Number(latestFinancial.revenue || 0);
    const previous = Number(previousFinancial.revenue || 0);
    if (!previous) return 0;
    return ((latest - previous) / previous) * 100;
  }, [latestFinancial, previousFinancial]);

  const profitMargin = metrics.revenue > 0 ? (metrics.netProfit / metrics.revenue) * 100 : 0;
  const cashHealth = metrics.avgCashReserve >= 3 ? 'Strong' : metrics.avgCashReserve >= 1.5 ? 'Stable' : 'Watchlist';
  const supplierHealth = metrics.suppliersCount >= 10 ? 'Mature network' : metrics.suppliersCount >= 3 ? 'Growing base' : 'Needs expansion';

  const actionCards = [
    { label: 'Open Financial Dashboard', path: '/FinacleReport', description: 'Review detailed finance performance and trends.' },
    { label: 'Add Financial Entry', path: '/financial/new', description: 'Capture the latest month end numbers.' },
    { label: 'Manage Suppliers', path: '/supplier-dashboard', description: 'Inspect supplier performance and coverage.' },
    { label: 'Edit Company Profile', path: '/data-entry/business-profile', description: 'Update company master information.' },
  ];

  return (
    <Layout title="Executive Dashboard">
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-8 text-white shadow-xl">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.22),transparent_35%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.18),transparent_35%)]" />
          <div className="relative grid gap-6 lg:grid-cols-[1.4fr_0.9fr] lg:items-end">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-slate-300">Company Overview</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">
                Welcome back, {user?.employee_name?.split(' ')?.[0] || 'team'}.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
                A live snapshot of your company financials, supplier base, and operational position, powered directly from the backend.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur">
              <div className="text-xs uppercase tracking-[0.3em] text-slate-300">Current context</div>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-4"><span className="text-slate-300">Company</span><span className="font-medium">{company?.company_name || user?.company_name || 'N/A'}</span></div>
                <div className="flex justify-between gap-4"><span className="text-slate-300">Location</span><span className="font-medium">{company?.location || user?.company_info?.location || 'N/A'}</span></div>
                <div className="flex justify-between gap-4"><span className="text-slate-300">Industry</span><span className="font-medium">{company?.industry || user?.company_info?.industry || 'N/A'}</span></div>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Revenue</p>
            <div className="mt-3 text-2xl font-semibold text-slate-900">{loading ? 'Loading...' : compactCurrency(metrics.revenue)}</div>
            <div className="mt-2 text-sm text-slate-500">{metrics.monthsCovered} months recorded</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Net Profit</p>
            <div className="mt-3 text-2xl font-semibold text-slate-900">{loading ? 'Loading...' : compactCurrency(metrics.netProfit)}</div>
            <div className="mt-2 text-sm text-slate-500">Profit margin {profitMargin.toFixed(1)}%</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Suppliers</p>
            <div className="mt-3 text-2xl font-semibold text-slate-900">{loading ? 'Loading...' : compactNumber(metrics.suppliersCount)}</div>
            <div className="mt-2 text-sm text-slate-500">{supplierHealth}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Cash Reserve</p>
            <div className="mt-3 text-2xl font-semibold text-slate-900">{loading ? 'Loading...' : `${metrics.avgCashReserve.toFixed(1)} mo`}</div>
            <div className="mt-2 text-sm text-slate-500">{cashHealth} liquidity profile</div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Live Company Snapshot</h3>
                <p className="text-sm text-slate-500">Profile, finance and supplier data from backend endpoints.</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${revenueChange >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                {latestFinancial ? <TrendIcon delta={revenueChange} /> : 'No trend data'}
              </span>
            </div>
            <div className="grid gap-6 p-6 md:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-5">
                <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Company Details</h4>
                <div className="mt-4 space-y-3 text-sm">
                  <div><p className="text-slate-500">Company</p><p className="font-medium text-slate-900">{company?.company_name || user?.company_name || 'N/A'}</p></div>
                  <div><p className="text-slate-500">Industry</p><p className="font-medium text-slate-900">{company?.industry || 'N/A'}</p></div>
                  <div><p className="text-slate-500">Location</p><p className="font-medium text-slate-900">{company?.location || 'N/A'}</p></div>
                  <div><p className="text-slate-500">GST / PAN</p><p className="font-medium text-slate-900">{company?.gst_number || company?.pan_number ? `${company?.gst_number || 'N/A'} / ${company?.pan_number || 'N/A'}` : 'N/A'}</p></div>
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 p-5">
                <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Latest Financial Month</h4>
                <div className="mt-4 space-y-3 text-sm">
                  <div><p className="text-slate-500">Period</p><p className="font-medium text-slate-900">{latestFinancial ? `${monthName(latestFinancial.month)} ${latestFinancial.fiscal_year || ''}`.trim() : 'No records yet'}</p></div>
                  <div><p className="text-slate-500">Revenue</p><p className="font-medium text-slate-900">{latestFinancial ? compactCurrency(latestFinancial.revenue) : 'N/A'}</p></div>
                  <div><p className="text-slate-500">Expenses</p><p className="font-medium text-slate-900">{latestFinancial ? compactCurrency(latestFinancial.expenses) : 'N/A'}</p></div>
                  <div><p className="text-slate-500">Cash Balance</p><p className="font-medium text-slate-900">{latestFinancial ? compactCurrency(latestFinancial.cash_balance) : 'N/A'}</p></div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-5">
              <h3 className="text-lg font-semibold text-slate-900">Quick Actions</h3>
              <p className="text-sm text-slate-500">Most common next steps for this account.</p>
            </div>
            <div className="p-4">
              {actionCards.map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.path)}
                  className="group mb-2 flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left transition-all hover:border-sky-200 hover:bg-sky-50"
                >
                  <span>
                    <span className="block text-sm font-semibold text-slate-900">{action.label}</span>
                    <span className="block text-xs text-slate-500">{action.description}</span>
                  </span>
                  <ChevronRightIcon />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-5">
              <h3 className="text-lg font-semibold text-slate-900">Supplier Overview</h3>
              <p className="text-sm text-slate-500">Current supplier footprint and recent additions.</p>
            </div>
            <div className="p-6">
              <div className="mb-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Total Suppliers</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{loading ? '...' : compactNumber(metrics.suppliersCount)}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Recent Finance Record</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{latestFinancial ? `${monthName(latestFinancial.month)} ${latestFinancial.fiscal_year || ''}`.trim() : 'No record available'}</p>
                  <p className="text-xs text-slate-500">{latestFinancial ? compactCurrency(latestFinancial.revenue) : 'Add your first entry to unlock trends'}</p>
                </div>
              </div>

              {suppliers.length > 0 ? (
                <div className="space-y-3">
                  {suppliers.slice(0, 4).map((supplier) => (
                    <div key={supplier.supplier_id} className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                      <div>
                        <p className="font-medium text-slate-900">{supplier.supplier_name}</p>
                        <p className="text-xs text-slate-500">{supplier.city || supplier.state || 'Location not set'}</p>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                        {supplier.contact_person || 'Supplier'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-8 text-center text-sm text-slate-500">
                  No suppliers found for this company yet.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-5">
              <h3 className="text-lg font-semibold text-slate-900">Finance Highlights</h3>
              <p className="text-sm text-slate-500">Summary metrics from the finance summary endpoint.</p>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Receivables</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">{compactCurrency(metrics.totalReceivables)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Expenses</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">{compactCurrency(metrics.expenses)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Profit Margin</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">{profitMargin.toFixed(1)}%</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">Latest Change</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">{latestFinancial ? <TrendIcon delta={revenueChange} /> : 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default UserDashboard;