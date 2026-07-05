// components/Dashboard.jsx - Updated with Score Explanation Modal
import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Download, TrendingUp, TrendingDown, DollarSign, Wallet, Activity, Shield, ChevronRight, BarChart3, PieChart as PieChartIcon, ArrowUpRight, ArrowDownRight, Minus, Eye, Edit3, Filter, Calendar, RefreshCw, FileText, Printer, Info, X } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, RadialBarChart, RadialBar,
  Legend, ComposedChart, Line
} from 'recharts';

const Dashboard = ({ onAddClick }) => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFiscalYear, setSelectedFiscalYear] = useState('');
  const [hoveredCard, setHoveredCard] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [selectedScoreType, setSelectedScoreType] = useState('');

  const handleAdd = () => {
    if (onAddClick) return onAddClick();
    navigate('/financial/new');
  };

  const fetchFinancials = async () => {
    setLoading(true);
    setError('');
    try {
      const companyId = user?.company_id || user?.companyId;
      const queryParams = new URLSearchParams({
        page: '1',
        limit: '100',
        ...(companyId && { company_id: String(companyId) }),
        ...(selectedFiscalYear && { fiscal_year: selectedFiscalYear })
      });
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/financials?${queryParams.toString()}`);
      const rows = response?.data?.data || [];
      setEntries(Array.isArray(rows) ? rows : []);
    } catch (fetchError) {
      console.error('Error fetching dashboard financials:', fetchError);
      setError('Unable to load financial dashboard data. Please try again.');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFinancials(); }, [selectedFiscalYear, user?.company_id, user?.companyId]);

  const formatCurrency = (value) => {
    const num = Number(value || 0);
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(num);
  };

  const formatCompactCurrency = (value) => {
    const num = Number(value || 0);
    if (Math.abs(num) >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
    return formatCurrency(num);
  };

  const metrics = useMemo(() => {
    const totalRevenue = entries.reduce((sum, row) => sum + Number(row.revenue || 0), 0);
    const totalExpenses = entries.reduce((sum, row) => sum + Number(row.expenses || 0), 0);
    const totalCashBalance = entries.reduce((sum, row) => sum + Number(row.cash_balance || 0), 0);
    const totalNetProfit = totalRevenue - totalExpenses;
    return { totalRevenue, totalExpenses, totalNetProfit, totalCashBalance };
  }, [entries]);

  const availableFiscalYears = useMemo(() => {
    const years = [...new Set(entries.map((row) => row.fiscal_year).filter(Boolean))];
    return years.sort((a, b) => String(b).localeCompare(String(a)));
  }, [entries]);

  const monthOrder = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  const monthShort = { january: 'Jan', february: 'Feb', march: 'Mar', april: 'Apr', may: 'May', june: 'Jun', july: 'Jul', august: 'Aug', september: 'Sep', october: 'Oct', november: 'Nov', december: 'Dec' };

  const latestEntry = useMemo(() => {
    if (!entries.length) return null;
    const parseYear = (value) => {
      if (!value) return 0;
      const yearText = String(value);
      const firstPart = Number(yearText.split('-')[0]);
      return Number.isNaN(firstPart) ? Number(yearText) || 0 : firstPart;
    };
    return [...entries].sort((a, b) => {
      const yearDiff = parseYear(b.fiscal_year) - parseYear(a.fiscal_year);
      if (yearDiff !== 0) return yearDiff;
      const monthDiff = (monthOrder[String(b.month || '').toLowerCase()] || 0) - (monthOrder[String(a.month || '').toLowerCase()] || 0);
      if (monthDiff !== 0) return monthDiff;
      return Number(b.financial_id || 0) - Number(a.financial_id || 0);
    })[0];
  }, [entries]);

  const healthMetrics = useMemo(() => {
    if (!latestEntry) return { 
      financialScore: 0, liquidityScore: 0, currentRatio: null, receivableDays: null, 
      liquidityRatio: 0, wcUtilization: 0, cashReserveMonths: 0, debtToRevenue: null, 
      interestCoverage: null, workingCapitalRatio: null, over60DaysPercent: 0, over90DaysPercent: 0,
      // Detailed breakdown for explanation
      scoreBreakdown: { currentRatio: 0, liquidityRatio: 0, cashReserve: 0, debtToRevenue: 0, over60Days: 0 }
    };
    
    const currentAssets = Number(latestEntry.current_assets || 0);
    const currentLiabilities = Number(latestEntry.current_liabilities || 0);
    const revenue = Number(latestEntry.revenue || 0);
    const expenses = Number(latestEntry.expenses || 0);
    const cashBalance = Number(latestEntry.cash_balance || 0);
    const totalDebt = Number(latestEntry.total_debt || 0);
    const interestExpense = Number(latestEntry.interest_expense || 0);
    const workingCapital = currentAssets - currentLiabilities;
    const currentRatio = currentLiabilities > 0 ? currentAssets / currentLiabilities : null;
    const cashReserveMonths = Number(latestEntry.avg_monthly_outflows || 0) > 0 ? cashBalance / Number(latestEntry.avg_monthly_outflows || 1) : 0;
    const debtToRevenue = revenue > 0 ? totalDebt / revenue : null;
    const interestCoverage = interestExpense > 0 ? Math.max(0, (revenue - expenses) / interestExpense) : null;
    const workingCapitalRatio = revenue > 0 ? workingCapital / revenue : null;
    const receivablesTotal = Number(latestEntry.recv_not_due || 0) + Number(latestEntry.recv_less_30 || 0) + Number(latestEntry.recv_30_60 || 0) + Number(latestEntry.recv_60_90 || 0) + Number(latestEntry.recv_90_180 || 0) + Number(latestEntry.recv_above_180 || 0);
    const over60Days = Number(latestEntry.recv_60_90 || 0) + Number(latestEntry.recv_90_180 || 0) + Number(latestEntry.recv_above_180 || 0);
    const over90Days = Number(latestEntry.recv_90_180 || 0) + Number(latestEntry.recv_above_180 || 0);
    const over60DaysPercent = receivablesTotal > 0 ? (over60Days / receivablesTotal) * 100 : 0;
    const over90DaysPercent = receivablesTotal > 0 ? (over90Days / receivablesTotal) * 100 : 0;
    const receivableDays = revenue > 0 ? (receivablesTotal / revenue) * 30 : null;
    const liquidityRatio = currentLiabilities > 0 ? cashBalance / currentLiabilities : 0;
    const wcUtilization = Number(latestEntry.working_capital_limit || 0) > 0 ? (Number(latestEntry.wc_utilization_used || 0) / Number(latestEntry.working_capital_limit || 1)) * 100 : 0;
    
    let financialScore = 0;
    let scoreBreakdown = { currentRatio: 0, liquidityRatio: 0, cashReserve: 0, debtToRevenue: 0, over60Days: 0 };
    
    // 1. Current Ratio (max 12 points)
    if (currentRatio !== null) { 
      if (currentRatio >= 1.5 && currentRatio <= 2) {
        financialScore += 12;
        scoreBreakdown.currentRatio = 12;
      } else if (currentRatio >= 1.2 && currentRatio < 1.5) {
        financialScore += 9;
        scoreBreakdown.currentRatio = 9;
      } else if (currentRatio > 2 && currentRatio <= 3) {
        financialScore += 8;
        scoreBreakdown.currentRatio = 8;
      } else if (currentRatio > 0.8 && currentRatio < 1.2) {
        financialScore += 5;
        scoreBreakdown.currentRatio = 5;
      }
    }
    
    // 2. Liquidity Ratio (max 10 points)
    if (liquidityRatio >= 1) {
      financialScore += 10;
      scoreBreakdown.liquidityRatio = 10;
    } else if (liquidityRatio >= 0.5) {
      financialScore += 6;
      scoreBreakdown.liquidityRatio = 6;
    } else {
      financialScore += 2;
      scoreBreakdown.liquidityRatio = 2;
    }
    
    // 3. Cash Reserve (max 8 points)
    if (cashReserveMonths >= 3) {
      financialScore += 8;
      scoreBreakdown.cashReserve = 8;
    } else if (cashReserveMonths >= 2) {
      financialScore += 6;
      scoreBreakdown.cashReserve = 6;
    } else if (cashReserveMonths >= 1) {
      financialScore += 4;
      scoreBreakdown.cashReserve = 4;
    }
    
    // 4. Debt to Revenue (max 5 points)
    if (debtToRevenue !== null) { 
      if (debtToRevenue <= 0.5) {
        financialScore += 5;
        scoreBreakdown.debtToRevenue = 5;
      } else if (debtToRevenue <= 1) {
        financialScore += 3;
        scoreBreakdown.debtToRevenue = 3;
      } else {
        financialScore += 1;
        scoreBreakdown.debtToRevenue = 1;
      }
    }
    
    // 5. Over 60 Days Receivables (max 5 points)
    if (over60DaysPercent <= 10) {
      financialScore += 5;
      scoreBreakdown.over60Days = 5;
    } else if (over60DaysPercent <= 25) {
      financialScore += 3;
      scoreBreakdown.over60Days = 3;
    } else {
      financialScore += 1;
      scoreBreakdown.over60Days = 1;
    }
    
    financialScore = Math.min(40, financialScore);
    
    let liquidityScore = 0;
    if (cashReserveMonths >= 3) liquidityScore += 8; else if (cashReserveMonths >= 2) liquidityScore += 6; else if (cashReserveMonths >= 1) liquidityScore += 4;
    if (liquidityRatio >= 1) liquidityScore += 6; else if (liquidityRatio >= 0.5) liquidityScore += 4; else liquidityScore += 1;
    if (currentRatio !== null) { if (currentRatio >= 1.5 && currentRatio <= 2.0) liquidityScore += 6; else if (currentRatio >= 1.2 && currentRatio < 1.5) liquidityScore += 4; else liquidityScore += 1; }
    if (over90DaysPercent <= 10) liquidityScore += 0; else if (over90DaysPercent <= 25) liquidityScore -= 1; else liquidityScore -= 2;
    liquidityScore = Math.max(0, Math.min(20, liquidityScore));
    
    return { 
      financialScore, liquidityScore, currentRatio, receivableDays, liquidityRatio, 
      wcUtilization, cashReserveMonths, debtToRevenue, interestCoverage, 
      workingCapitalRatio, over60DaysPercent, over90DaysPercent, scoreBreakdown 
    };
  }, [latestEntry]);

  // Chart Data
  const revenueExpenseChartData = useMemo(() => {
    const sorted = [...entries].sort((a, b) => {
      const yA = Number(String(a.fiscal_year || '0').split('-')[0]) || 0;
      const yB = Number(String(b.fiscal_year || '0').split('-')[0]) || 0;
      if (yA !== yB) return yA - yB;
      return (monthOrder[String(a.month || '').toLowerCase()] || 0) - (monthOrder[String(b.month || '').toLowerCase()] || 0);
    });
    return sorted.map(e => ({
      name: `${monthShort[String(e.month || '').toLowerCase()] || e.month || ''} ${String(e.fiscal_year || '').slice(-2)}`,
      revenue: Number(e.revenue || 0),
      expenses: Number(e.expenses || 0),
      profit: Number(e.revenue || 0) - Number(e.expenses || 0),
      cash: Number(e.cash_balance || 0)
    }));
  }, [entries]);

  const profitChartData = useMemo(() => {
    return revenueExpenseChartData.map(d => ({ name: d.name, profit: d.profit, margin: d.revenue > 0 ? ((d.profit / d.revenue) * 100) : 0 }));
  }, [revenueExpenseChartData]);

  const receivablesAgingData = useMemo(() => {
    if (!latestEntry) return [];
    const data = [
      { name: 'Not Due', value: Number(latestEntry.recv_not_due || 0), color: '#10b981' },
      { name: '< 30 Days', value: Number(latestEntry.recv_less_30 || 0), color: '#14b8a6' },
      { name: '30-60 Days', value: Number(latestEntry.recv_30_60 || 0), color: '#f59e0b' },
      { name: '60-90 Days', value: Number(latestEntry.recv_60_90 || 0), color: '#f97316' },
      { name: '90-180 Days', value: Number(latestEntry.recv_90_180 || 0), color: '#ef4444' },
      { name: '> 180 Days', value: Number(latestEntry.recv_above_180 || 0), color: '#991b1b' },
    ];
    return data.filter(d => d.value > 0);
  }, [latestEntry]);

  const healthGaugeData = useMemo(() => {
    const score = healthMetrics.financialScore + healthMetrics.liquidityScore;
    return [{ name: 'Score', value: score, fill: score >= 45 ? '#10b981' : score >= 30 ? '#f59e0b' : '#ef4444' }];
  }, [healthMetrics]);

  const scoreBandData = useMemo(() => {
    const total = healthMetrics.financialScore + healthMetrics.liquidityScore;
    return [
      { 
        name: 'Financial', 
        value: healthMetrics.financialScore, 
        max: 40, 
        color: '#6366f1',
        breakdown: healthMetrics.scoreBreakdown
      },
      { 
        name: 'Liquidity', 
        value: healthMetrics.liquidityScore, 
        max: 20, 
        color: '#06b6d4'
      },
    ];
  }, [healthMetrics]);

  // Helpers
  const getStatusBadge = (status) => {
    const normalized = (status || '').toLowerCase();
    const styles = { approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20', submitted: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20', draft: 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20', rejected: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20' };
    return styles[normalized] || 'bg-gray-100 text-gray-600 ring-1 ring-gray-500/20';
  };

  const getScoreLabel = (score, max) => {
    const pct = score / max;
    if (pct >= 0.75) return 'Excellent';
    if (pct >= 0.5) return 'Good';
    if (pct >= 0.25) return 'Fair';
    return 'Needs Attention';
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 text-sm">
        <p className="font-semibold mb-2 text-slate-300">{label}</p>
        {payload.map((p, i) => (
          <div key={i} className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }}></span>
            <span className="text-slate-400">{p.name}:</span>
            <span className="font-semibold">{p.name === 'margin' ? `${p.value.toFixed(1)}%` : formatCompactCurrency(p.value)}</span>
          </div>
        ))}
      </div>
    );
  };

  const totalScore = healthMetrics.financialScore + healthMetrics.liquidityScore;

  // Generate Financial Report
  const generateFinancialReport = () => {
    if (!entries.length) return null;

    const latest = latestEntry;
    const totalRevenue = entries.reduce((sum, row) => sum + Number(row.revenue || 0), 0);
    const totalExpenses = entries.reduce((sum, row) => sum + Number(row.expenses || 0), 0);
    const totalProfit = totalRevenue - totalExpenses;
    const totalCash = entries.reduce((sum, row) => sum + Number(row.cash_balance || 0), 0);

    const receivablesTotal = Number(latest?.recv_not_due || 0) + Number(latest?.recv_less_30 || 0) + 
                           Number(latest?.recv_30_60 || 0) + Number(latest?.recv_60_90 || 0) + 
                           Number(latest?.recv_90_180 || 0) + Number(latest?.recv_above_180 || 0);

    const payablesTotal = Number(latest?.pay_not_due || 0) + Number(latest?.pay_less_30 || 0) + 
                         Number(latest?.pay_30_60 || 0) + Number(latest?.pay_60_90 || 0) +
                         Number(latest?.pay_90_180 || 0) + Number(latest?.pay_above_180 || 0);

    return {
      period: `${latest?.month || 'N/A'} ${latest?.fiscal_year || 'N/A'}`,
      totalEntries: entries.length,
      revenue: totalRevenue,
      expenses: totalExpenses,
      profit: totalProfit,
      cashBalance: totalCash,
      receivablesTotal,
      payablesTotal,
      currentRatio: healthMetrics.currentRatio,
      cashReserveMonths: healthMetrics.cashReserveMonths,
      debtToRevenue: healthMetrics.debtToRevenue,
      interestCoverage: healthMetrics.interestCoverage,
      wcUtilization: healthMetrics.wcUtilization,
      over60DaysPercent: healthMetrics.over60DaysPercent,
      receivableDays: healthMetrics.receivableDays,
      healthScore: totalScore,
      riskLevel: getScoreLabel(totalScore, 60)
    };
  };

  const report = generateFinancialReport();

  // Score Explanation Modal Content
  const getScoreExplanation = (type) => {
    if (type === 'financial') {
      const breakdown = healthMetrics.scoreBreakdown;
      return {
        title: 'Financial Score Calculation',
        total: healthMetrics.financialScore,
        max: 40,
        description: 'The Financial Score measures your company\'s financial health across 5 key parameters.',
        details: [
          {
            name: 'Current Ratio',
            value: healthMetrics.currentRatio !== null ? healthMetrics.currentRatio.toFixed(2) : 'N/A',
            points: breakdown.currentRatio,
            maxPoints: 12,
            explanation: 'Current Assets ÷ Current Liabilities. Measures ability to pay short-term obligations.',
            criteria: [
              '≥ 1.5 and ≤ 2.0 → 12 points',
              '1.2 - 1.5 → 9 points',
              '2.0 - 3.0 → 8 points',
              '0.8 - 1.2 → 5 points',
              'Other → 0 points'
            ]
          },
          {
            name: 'Liquidity Ratio',
            value: healthMetrics.liquidityRatio.toFixed(2),
            points: breakdown.liquidityRatio,
            maxPoints: 10,
            explanation: 'Cash Balance ÷ Current Liabilities. Measures immediate liquidity position.',
            criteria: [
              '≥ 1.0 → 10 points',
              '0.5 - 1.0 → 6 points',
              '< 0.5 → 2 points'
            ]
          },
          {
            name: 'Cash Reserve',
            value: `${healthMetrics.cashReserveMonths.toFixed(1)} months`,
            points: breakdown.cashReserve,
            maxPoints: 8,
            explanation: 'Cash Balance ÷ Average Monthly Outflows. Shows how many months expenses can be covered.',
            criteria: [
              '≥ 3 months → 8 points',
              '2 - 3 months → 6 points',
              '1 - 2 months → 4 points',
              '< 1 month → 0 points'
            ]
          },
          {
            name: 'Debt to Revenue',
            value: healthMetrics.debtToRevenue !== null ? healthMetrics.debtToRevenue.toFixed(2) : 'N/A',
            points: breakdown.debtToRevenue,
            maxPoints: 5,
            explanation: 'Total Debt ÷ Revenue. Measures debt burden relative to revenue.',
            criteria: [
              '≤ 0.5 → 5 points',
              '0.5 - 1.0 → 3 points',
              '> 1.0 → 1 point'
            ]
          },
          {
            name: 'Over 60 Days Receivables',
            value: `${healthMetrics.over60DaysPercent.toFixed(0)}%`,
            points: breakdown.over60Days,
            maxPoints: 5,
            explanation: 'Receivables > 60 days ÷ Total Receivables × 100. Measures collection efficiency.',
            criteria: [
              '≤ 10% → 5 points',
              '10% - 25% → 3 points',
              '> 25% → 1 point'
            ]
          }
        ]
      };
    } else if (type === 'liquidity') {
      return {
        title: 'Liquidity Score Calculation',
        total: healthMetrics.liquidityScore,
        max: 20,
        description: 'The Liquidity Score measures your company\'s ability to meet short-term obligations.',
        details: [
          {
            name: 'Cash Reserve',
            value: `${healthMetrics.cashReserveMonths.toFixed(1)} months`,
            points: healthMetrics.cashReserveMonths >= 3 ? 8 : healthMetrics.cashReserveMonths >= 2 ? 6 : healthMetrics.cashReserveMonths >= 1 ? 4 : 0,
            maxPoints: 8,
            explanation: 'Cash Balance ÷ Average Monthly Outflows. Shows how many months expenses can be covered.',
            criteria: [
              '≥ 3 months → 8 points',
              '2 - 3 months → 6 points',
              '1 - 2 months → 4 points',
              '< 1 month → 0 points'
            ]
          },
          {
            name: 'Liquidity Ratio',
            value: healthMetrics.liquidityRatio.toFixed(2),
            points: healthMetrics.liquidityRatio >= 1 ? 6 : healthMetrics.liquidityRatio >= 0.5 ? 4 : 1,
            maxPoints: 6,
            explanation: 'Cash Balance ÷ Current Liabilities. Measures immediate liquidity position.',
            criteria: [
              '≥ 1.0 → 6 points',
              '0.5 - 1.0 → 4 points',
              '< 0.5 → 1 point'
            ]
          },
          {
            name: 'Current Ratio',
            value: healthMetrics.currentRatio !== null ? healthMetrics.currentRatio.toFixed(2) : 'N/A',
            points: healthMetrics.currentRatio !== null ? (healthMetrics.currentRatio >= 1.5 && healthMetrics.currentRatio <= 2.0 ? 6 : healthMetrics.currentRatio >= 1.2 ? 4 : 1) : 0,
            maxPoints: 6,
            explanation: 'Current Assets ÷ Current Liabilities. Measures ability to pay short-term obligations.',
            criteria: [
              '1.5 - 2.0 → 6 points',
              '1.2 - 1.5 → 4 points',
              'Other → 1 point'
            ]
          }
        ]
      };
    }
    return null;
  };

  const handleScoreClick = (type) => {
    setSelectedScoreType(type);
    setShowScoreModal(true);
  };

  const kpiCards = [
    { title: 'Total Revenue', value: formatCompactCurrency(metrics.totalRevenue), subtitle: `${entries.length} entries`, icon: TrendingUp, trend: metrics.totalRevenue > metrics.totalExpenses ? 'up' : 'down', gradient: 'from-emerald-500 to-teal-600', bgGlow: 'bg-emerald-500/10', iconBg: 'bg-emerald-500/15' },
    { title: 'Total Expenses', value: formatCompactCurrency(metrics.totalExpenses), subtitle: 'Selected period', icon: TrendingDown, trend: 'neutral', gradient: 'from-rose-500 to-pink-600', bgGlow: 'bg-rose-500/10', iconBg: 'bg-rose-500/15' },
    { title: 'Net Profit', value: formatCompactCurrency(metrics.totalNetProfit), subtitle: metrics.totalNetProfit >= 0 ? 'Positive margin' : 'Negative margin', icon: DollarSign, trend: metrics.totalNetProfit >= 0 ? 'up' : 'down', gradient: metrics.totalNetProfit >= 0 ? 'from-teal-500 to-cyan-600' : 'from-rose-500 to-red-600', bgGlow: metrics.totalNetProfit >= 0 ? 'bg-teal-500/10' : 'bg-rose-500/10', iconBg: metrics.totalNetProfit >= 0 ? 'bg-teal-500/15' : 'bg-rose-500/15' },
    { title: 'Cash Balance', value: formatCompactCurrency(metrics.totalCashBalance), subtitle: 'Closing total', icon: Wallet, trend: 'neutral', gradient: 'from-indigo-500 to-violet-600', bgGlow: 'bg-indigo-500/10', iconBg: 'bg-indigo-500/15' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-4 border-slate-200"></div>
            <div className="absolute inset-0 rounded-full border-4 border-teal-500 border-t-transparent animate-spin"></div>
          </div>
          <p className="text-slate-600 font-medium">Loading dashboard...</p>
          <p className="text-slate-400 text-sm mt-1">Fetching your financial data</p>
        </div>
      </div>
    );
  }

  return (
    <Layout title="Finance">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top toolbar */}
        <div className="flex items-center justify-between">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">{selectedFiscalYear || 'All Years'}</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setShowReport(!showReport)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/25">
              <FileText className="w-4 h-4" />
              <span>{showReport ? 'Hide Report' : 'View Report'}</span>
            </button>
            <button onClick={fetchFinancials} className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-400 hover:text-slate-600" title="Refresh">
              <RefreshCw className="w-4 h-4" />
            </button>
            <button onClick={handleAdd} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 text-white font-semibold rounded-xl hover:from-teal-700 hover:to-emerald-700 transition-all shadow-lg shadow-teal-500/25 active:scale-[0.98]">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
              <span>Record</span>
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl px-5 py-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <p className="text-rose-700 font-medium text-sm">{error}</p>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card, i) => {
            const Icon = card.icon;
            const TrendIcon = card.trend === 'up' ? ArrowUpRight : card.trend === 'down' ? ArrowDownRight : Minus;
            return (
              <div
                key={i}
                onMouseEnter={() => setHoveredCard(i)}
                onMouseLeave={() => setHoveredCard(null)}
                className={`relative overflow-hidden bg-white rounded-2xl border border-slate-200/80 p-5 transition-all duration-300 ${hoveredCard === i ? 'shadow-xl shadow-slate-200/50 -translate-y-1 border-slate-300/80' : 'shadow-sm'}`}
              >
                <div className={`absolute top-0 right-0 w-32 h-32 ${card.bgGlow} rounded-full blur-3xl -translate-y-8 translate-x-8 transition-opacity duration-300 ${hoveredCard === i ? 'opacity-100' : 'opacity-50'}`}></div>
                <div className="relative">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-11 h-11 rounded-xl ${card.iconBg} flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-slate-700" />
                    </div>
                    <div className={`flex items-center gap-0.5 text-xs font-bold px-2 py-1 rounded-lg ${card.trend === 'up' ? 'bg-emerald-50 text-emerald-600' : card.trend === 'down' ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
                      <TrendIcon className="w-3 h-3" />
                    </div>
                  </div>
                  <p className="text-sm font-medium text-slate-500 mb-1">{card.title}</p>
                  <p className="font-display text-2xl font-bold text-slate-900 tracking-tight">{card.value}</p>
                  <p className="text-xs text-slate-400 mt-1.5 font-medium">{card.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Revenue vs Expenses</h3>
                <p className="text-xs text-slate-400 mt-0.5">Monthly trend comparison</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>Revenue</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>Expenses</span>
              </div>
            </div>
            <div className="px-4 py-4 h-[300px]">
              {revenueExpenseChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueExpenseChartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="gradExpenses" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 10000000 ? `${(v / 10000000).toFixed(0)}Cr` : v >= 100000 ? `${(v / 100000).toFixed(0)}L` : v} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#14b8a6" strokeWidth={2.5} fill="url(#gradRevenue)" />
                    <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#f43f5e" strokeWidth={2.5} fill="url(#gradExpenses)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">No data available for chart</div>
              )}
            </div>
          </div>

          {/* Health Score Gauge - Clickable */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Health Score</h3>
              <p className="text-xs text-slate-400 mt-0.5">Overall financial wellness</p>
            </div>
            <div className="px-4 py-6 flex flex-col items-center">
              <div 
                className="relative w-48 h-48 cursor-pointer hover:scale-105 transition-transform"
                onClick={() => handleScoreClick('financial')}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={healthGaugeData} startAngle={180} endAngle={0} barSize={18}>
                    <RadialBar background={{ fill: '#f1f5f9' }} dataKey="value" cornerRadius={10} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-4xl font-bold text-slate-900">{totalScore}</span>
                  <span className="text-xs text-slate-400 font-medium">/60</span>
                </div>
                <div className="absolute -top-2 -right-2 bg-indigo-100 rounded-full p-1">
                  <Info className="w-4 h-4 text-indigo-600" />
                </div>
              </div>
              <div className={`mt-3 px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer hover:opacity-80 transition-opacity ${totalScore >= 45 ? 'bg-emerald-50 text-emerald-700' : totalScore >= 30 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}
                onClick={() => handleScoreClick('financial')}
              >
                {getScoreLabel(totalScore, 60)} - Click for details
              </div>
              <div className="w-full mt-6 space-y-3 px-2">
                {scoreBandData.map((band) => (
                  <div 
                    key={band.name} 
                    className="cursor-pointer hover:bg-slate-50 p-1 rounded-lg transition-colors"
                    onClick={() => handleScoreClick(band.name === 'Financial' ? 'financial' : 'liquidity')}
                  >
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-slate-500 font-medium">{band.name}</span>
                      <span className="font-bold text-slate-900">{band.value}<span className="text-slate-400 font-normal">/{band.max}</span></span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(band.value / band.max) * 100}%`, backgroundColor: band.color }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Second Charts Row */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Profit & Margin Trend</h3>
                <p className="text-xs text-slate-400 mt-0.5">Net profit with margin percentage</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>Profit</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>Margin %</span>
              </div>
            </div>
            <div className="px-4 py-4 h-[280px]">
              {profitChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={profitChartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradProfit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 10000000 ? `${(v / 10000000).toFixed(0)}Cr` : v >= 100000 ? `${(v / 100000).toFixed(0)}L` : v} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area yAxisId="left" type="monotone" dataKey="profit" name="Profit" stroke="#6366f1" strokeWidth={2.5} fill="url(#gradProfit)" />
                    <Line yAxisId="right" type="monotone" dataKey="margin" name="Margin" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b', r: 3 }} activeDot={{ r: 5 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-sm">No data available</div>
              )}
            </div>
          </div>

          {/* Receivables Aging Donut */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Receivables Aging</h3>
              <p className="text-xs text-slate-400 mt-0.5">Outstanding by aging bucket</p>
            </div>
            <div className="px-4 py-4">
              {receivablesAgingData.length > 0 ? (
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={receivablesAgingData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" strokeWidth={0}>
                        {receivablesAgingData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCompactCurrency(value)} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.15)', fontSize: '13px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center text-slate-400 text-sm">No receivables data</div>
              )}
              <div className="mt-3 space-y-2 px-1">
                {receivablesAgingData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }}></span>
                      <span className="text-slate-500 font-medium">{item.name}</span>
                    </div>
                    <span className="font-bold text-slate-700">{formatCompactCurrency(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ============ FINANCIAL REPORT ============ */}
        {showReport && report && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-lg overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-50 to-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-lg">Financial Report</h2>
                  <p className="text-xs text-slate-500">Generated from {report.totalEntries} entries • Period: {report.period}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm">
                  <Printer className="w-4 h-4" />
                  Print
                </button>
                <button className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-all shadow-sm">
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                  <p className="text-xs text-emerald-600 font-semibold uppercase tracking-wider">Total Revenue</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">{formatCompactCurrency(report.revenue)}</p>
                </div>
                <div className="bg-rose-50 rounded-xl p-4 border border-rose-100">
                  <p className="text-xs text-rose-600 font-semibold uppercase tracking-wider">Total Expenses</p>
                  <p className="text-2xl font-bold text-rose-700 mt-1">{formatCompactCurrency(report.expenses)}</p>
                </div>
                <div className={`${report.profit >= 0 ? 'bg-teal-50 border-teal-100' : 'bg-red-50 border-red-100'} rounded-xl p-4 border`}>
                  <p className={`text-xs ${report.profit >= 0 ? 'text-teal-600' : 'text-red-600'} font-semibold uppercase tracking-wider`}>Net Profit</p>
                  <p className={`text-2xl font-bold ${report.profit >= 0 ? 'text-teal-700' : 'text-red-700'} mt-1`}>{formatCompactCurrency(report.profit)}</p>
                </div>
                <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
                  <p className="text-xs text-indigo-600 font-semibold uppercase tracking-wider">Cash Balance</p>
                  <p className="text-2xl font-bold text-indigo-700 mt-1">{formatCompactCurrency(report.cashBalance)}</p>
                </div>
              </div>

              {/* Financial Health Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">Health Score</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{report.healthScore}<span className="text-sm font-normal text-slate-400">/60</span></p>
                  <p className="text-xs text-slate-600 mt-1 font-medium">{report.riskLevel}</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">Current Ratio</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{report.currentRatio !== null ? report.currentRatio.toFixed(2) : '—'}</p>
                  <p className="text-xs text-slate-500 mt-1">Target: 1.5 - 2.0</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">Cash Reserve</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{report.cashReserveMonths.toFixed(1)}<span className="text-sm font-normal text-slate-400"> mo</span></p>
                  <p className="text-xs text-slate-500 mt-1">Target: ≥ 3 months</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">Debt/Revenue</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{report.debtToRevenue !== null ? report.debtToRevenue.toFixed(2) : '—'}</p>
                  <p className="text-xs text-slate-500 mt-1">Target: ≤ 0.5</p>
                </div>
              </div>

              {/* Receivables & Payables Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                  <p className="text-xs text-blue-600 font-semibold uppercase tracking-wider">Total Receivables</p>
                  <p className="text-2xl font-bold text-blue-700 mt-1">{formatCompactCurrency(report.receivablesTotal)}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs">
                    <span className="text-blue-600">Over 60 Days: {report.over60DaysPercent.toFixed(0)}%</span>
                    <span className="text-blue-600">Receivable Days: {report.receivableDays !== null ? `${report.receivableDays.toFixed(0)} days` : '—'}</span>
                  </div>
                </div>
                <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                  <p className="text-xs text-purple-600 font-semibold uppercase tracking-wider">Total Payables</p>
                  <p className="text-2xl font-bold text-purple-700 mt-1">{formatCompactCurrency(report.payablesTotal)}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs">
                    <span className="text-purple-600">WC Utilization: {report.wcUtilization.toFixed(0)}%</span>
                    <span className="text-purple-600">Interest Cover: {report.interestCoverage !== null ? `${report.interestCoverage.toFixed(1)}x` : '—'}</span>
                  </div>
                </div>
              </div>

              {/* Detailed Breakdown Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-slate-600">Metric</th>
                      <th className="px-4 py-3 text-right font-semibold text-slate-600">Value</th>
                      <th className="px-4 py-3 text-right font-semibold text-slate-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="px-4 py-3 text-slate-700">Revenue</td>
                      <td className="px-4 py-3 text-right font-medium">{formatCompactCurrency(report.revenue)}</td>
                      <td className="px-4 py-3 text-right"><span className="text-emerald-600 font-medium">✓</span></td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-700">Expenses</td>
                      <td className="px-4 py-3 text-right font-medium">{formatCompactCurrency(report.expenses)}</td>
                      <td className="px-4 py-3 text-right"><span className="text-amber-600 font-medium">—</span></td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-700">Net Profit</td>
                      <td className={`px-4 py-3 text-right font-bold ${report.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{formatCompactCurrency(report.profit)}</td>
                      <td className="px-4 py-3 text-right">{report.profit >= 0 ? '✅ Positive' : '❌ Negative'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-700">Current Ratio</td>
                      <td className="px-4 py-3 text-right font-medium">{report.currentRatio !== null ? report.currentRatio.toFixed(2) : '—'}</td>
                      <td className="px-4 py-3 text-right">{report.currentRatio !== null && report.currentRatio >= 1.5 ? '✅ Good' : '⚠️ Review'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-700">Cash Reserve (Months)</td>
                      <td className="px-4 py-3 text-right font-medium">{report.cashReserveMonths.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right">{report.cashReserveMonths >= 3 ? '✅ Good' : '⚠️ Low'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-700">Debt to Revenue</td>
                      <td className="px-4 py-3 text-right font-medium">{report.debtToRevenue !== null ? report.debtToRevenue.toFixed(2) : '—'}</td>
                      <td className="px-4 py-3 text-right">{report.debtToRevenue !== null && report.debtToRevenue <= 0.5 ? '✅ Good' : '⚠️ High'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 text-slate-700">Interest Coverage</td>
                      <td className="px-4 py-3 text-right font-medium">{report.interestCoverage !== null ? `${report.interestCoverage.toFixed(1)}x` : '—'}</td>
                      <td className="px-4 py-3 text-right">{report.interestCoverage !== null && report.interestCoverage >= 3 ? '✅ Good' : '⚠️ Low'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="text-center text-xs text-slate-400 border-t border-slate-200 pt-4">
                Report generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()} • Based on {report.totalEntries} financial entries
              </div>
            </div>
          </div>
        )}

        {/* Entries Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
                <Activity className="w-4 h-4 text-slate-600" />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">Monthly Entries</h2>
                <p className="text-xs text-slate-400 mt-0.5">{entries.length} records found</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedFiscalYear}
                  onChange={(e) => setSelectedFiscalYear(e.target.value)}
                  className="pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 appearance-none cursor-pointer"
                >
                  <option value="">All Fiscal Years</option>
                  {availableFiscalYears.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 rotate-90 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50/80">
                  {['Period', 'Revenue', 'Expenses', 'Net Profit', 'Cash Balance', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3.5 text-left text-[11px] font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!error && entries.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                          <BarChart3 className="w-7 h-7 text-slate-300" />
                        </div>
                        <p className="text-slate-500 font-semibold">No financial entries found</p>
                        <p className="text-sm text-slate-400 mt-1">Add your first entry to get started</p>
                        <button onClick={handleAdd} className="mt-4 px-5 py-2 bg-teal-600 text-white text-sm font-semibold rounded-xl hover:bg-teal-700 transition-colors">
                          Add Entry
                        </button>
                      </div>
                    </td>
                  </tr>
                )}

                {entries.map((entry) => {
                  const profit = Number(entry.revenue || 0) - Number(entry.expenses || 0);
                  return (
                    <tr key={entry.financial_id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-slate-100 to-slate-50 border border-slate-200 flex items-center justify-center flex-shrink-0">
                            <span className="text-[10px] font-bold text-slate-500 uppercase">{String(entry.month || '').slice(0, 3)}</span>
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 text-sm">{entry.month}</p>
                            <p className="text-[11px] text-slate-400 font-medium">{entry.fiscal_year}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-display font-semibold text-slate-800 text-sm">{formatCurrency(entry.revenue)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-display font-semibold text-slate-800 text-sm">{formatCurrency(entry.expenses)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          {profit >= 0 ? <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" /> : <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />}
                          <span className={`font-display font-bold text-sm ${profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{formatCurrency(profit)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-display font-semibold text-slate-800 text-sm">{formatCurrency(entry.cash_balance)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wide ${getStatusBadge(entry.status)}`}>
                          {entry.status || 'Draft'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => navigate(`/financial/${entry.financial_id}/edit`)} className="p-1.5 rounded-lg hover:bg-teal-50 text-slate-400 hover:text-teal-600 transition-colors" title="Edit">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors" title="View">
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {entries.length > 0 && (
            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
              <p className="text-xs text-slate-400 font-medium">Showing {entries.length} of {entries.length} entries</p>
              <div className="flex items-center gap-1">
                <button className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200">1</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============ SCORE EXPLANATION MODAL ============ */}
      {showScoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-xl text-white">
                  {getScoreExplanation(selectedScoreType)?.title || 'Score Explanation'}
                </h3>
                <p className="text-sm text-indigo-100 mt-1">
                  Total: {getScoreExplanation(selectedScoreType)?.total || 0} / {getScoreExplanation(selectedScoreType)?.max || 0}
                </p>
              </div>
              <button
                onClick={() => setShowScoreModal(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto p-6 max-h-[calc(90vh-120px)]">
              <p className="text-sm text-slate-600 mb-6">
                {getScoreExplanation(selectedScoreType)?.description || ''}
              </p>

              <div className="space-y-4">
                {getScoreExplanation(selectedScoreType)?.details?.map((detail, index) => (
                  <div key={index} className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{detail.name}</span>
                        <span className="text-xs text-slate-400">({detail.maxPoints} pts max)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-indigo-600">{detail.points}</span>
                        <span className="text-xs text-slate-400">/ {detail.maxPoints}</span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden mb-2">
                      <div 
                        className="h-full rounded-full transition-all duration-700" 
                        style={{ 
                          width: `${(detail.points / detail.maxPoints) * 100}%`,
                          backgroundColor: detail.points / detail.maxPoints >= 0.7 ? '#10b981' : 
                                         detail.points / detail.maxPoints >= 0.4 ? '#f59e0b' : '#ef4444'
                        }}
                      ></div>
                    </div>
                    <p className="text-xs text-slate-500 mb-2">{detail.explanation}</p>
                    <p className="text-xs text-slate-400">Current Value: <span className="font-medium text-slate-700">{detail.value}</span></p>
                    <div className="mt-2 pt-2 border-t border-slate-100">
                      <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider mb-1">Scoring Criteria:</p>
                      <ul className="text-xs text-slate-500 space-y-0.5">
                        {detail.criteria?.map((criterion, i) => (
                          <li key={i}>• {criterion}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Note:</span> Scores are calculated based on the latest financial entry data. 
                  The scoring criteria are designed to assess financial health and liquidity position.
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setShowScoreModal(false)}
                className="px-6 py-2 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-all shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Dashboard;