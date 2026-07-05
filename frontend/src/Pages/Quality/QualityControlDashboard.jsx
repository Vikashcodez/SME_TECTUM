import React, { useContext, useState, useEffect } from 'react';
import { 
  Download, 
  TrendingUp, 
  TrendingDown,
  CheckCircle,
  AlertCircle,
  Shield,
  Gauge,
  Calendar,
  BarChart3,
  Target,
  FileText,
  ClipboardCheck,
  BookOpen,
  AlertTriangle,
  Award,
  Star,
  ThumbsUp,
  Activity
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  RadialLinearScale
} from 'chart.js';
import { Doughnut, Bar, Line, Radar } from 'react-chartjs-2';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  RadialLinearScale
);

const BaseUrl = import.meta.env.VITE_API_URL;

const QualityControlDashboard = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Data states
  const [qualityData, setQualityData] = useState(null);
  const [complianceData, setComplianceData] = useState({
    sopAvailable: false,
    internalAudit: false,
    documentSystem: false,
    calibrationSystem: false,
    trainingProgram: false
  });
  
  // Calculated metrics
  const [metrics, setMetrics] = useState({
    rejectionRate: 0,
    defectRatio: 0,
    complaints: 0,
    qualityScore: 0,
    outputPerformance: 0,
    issueResponse: 0,
    qualitySystems: 0,
    monthlyTrend: []
  });

  // Fetch quality data
  const fetchQualityData = async () => {
    setLoading(true);
    try {
      // Fetch Quality Data for current month (backend: /monthly-quality)
      const qualityRes = await fetch(`${BaseUrl}/monthly-quality?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const qualityDataJson = await qualityRes.json();
      if (qualityDataJson.success && qualityDataJson.data.length > 0) {
        setQualityData(qualityDataJson.data[0]);
      } else {
        setQualityData(null);
      }

      // Fetch quality data for trend (last 12 months) (backend: /monthly-quality/trend)
      const trendRes = await fetch(`${BaseUrl}/monthly-quality/trend?company_id=${companyId}`);
      const trendDataJson = await trendRes.json();
      if (trendDataJson.success) {
        setMetrics(prev => ({ ...prev, monthlyTrend: trendDataJson.data.slice(0, 6) }));
      }
    } catch (error) {
      console.error('Error fetching quality data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate all metrics when data changes
  useEffect(() => {
    if (companyId) {
      fetchQualityData();
    }
  }, [companyId, selectedMonth, selectedYear]);

  useEffect(() => {
    calculateAllMetrics();
  }, [qualityData]);

  const calculateAllMetrics = () => {
    // 1. Rejection Rate
    let rejectionRate = 0;
    let defectRatio = 0;
    let complaints = 0;
    
    if (qualityData) {
      rejectionRate = parseFloat(qualityData.rejection_rate_percent || 0);
      defectRatio = rejectionRate; // Defect ratio is same as rejection rate
      complaints = qualityData.customer_complaints || 0;
    }
    
    // 2. Output Performance Score (0-10)
    // Based on rejection rate and rework quantity
    let outputPerformance = 10;
    if (qualityData) {
      const rejectionPenalty = Math.min(5, rejectionRate / 2);
      const reworkPenalty = Math.min(3, (qualityData.reworked_quantity || 0) / 100);
      outputPerformance = Math.max(0, 10 - rejectionPenalty - reworkPenalty);
    }
    outputPerformance = Math.round(outputPerformance * 10) / 10;
    
    // 3. Issue Response Score (0-10)
    // Based on customer complaints and resolution time
    let issueResponse = 10;
    if (qualityData) {
      const complaintPenalty = Math.min(10, (qualityData.customer_complaints || 0) * 2);
      issueResponse = Math.max(0, 10 - complaintPenalty);
    }
    issueResponse = Math.round(issueResponse * 10) / 10;
    
    // 4. Quality Systems Score (0-10)
    // Based on compliance checkboxes
    let qualitySystemsScore = 0;
    const complianceChecks = [
      complianceData.sopAvailable,
      complianceData.internalAudit,
      complianceData.documentSystem,
      complianceData.calibrationSystem,
      complianceData.trainingProgram
    ];
    const activeCompliance = complianceChecks.filter(c => c === true).length;
    qualitySystemsScore = (activeCompliance / 5) * 10;
    qualitySystemsScore = Math.round(qualitySystemsScore * 10) / 10;
    
    // 5. Overall Quality Score (0-20)
    const qualityScore = outputPerformance + issueResponse + qualitySystemsScore;
    
    setMetrics(prev => ({
      ...prev,
      rejectionRate: rejectionRate.toFixed(2),
      defectRatio: defectRatio.toFixed(2),
      complaints: complaints,
      qualityScore: qualityScore.toFixed(1),
      outputPerformance: outputPerformance,
      issueResponse: issueResponse,
      qualitySystems: qualitySystemsScore
    }));
  };

  // Handle compliance toggle changes
  const handleComplianceChange = (field) => {
    setComplianceData(prev => ({ ...prev, [field]: !prev[field] }));
    // Recalculate quality systems score
    setTimeout(() => {
      const activeCount = Object.values({ ...complianceData, [field]: !complianceData[field] }).filter(v => v === true).length;
      const newScore = (activeCount / 5) * 10;
      setMetrics(prev => ({
        ...prev,
        qualitySystems: Math.round(newScore * 10) / 10,
        qualityScore: (metrics.outputPerformance + metrics.issueResponse + newScore).toFixed(1)
      }));
    }, 0);
  };

  // Chart data for Quality Score Gauge
  const qualityScoreData = {
    datasets: [{
      data: [metrics.qualityScore, 20 - metrics.qualityScore],
      backgroundColor: ['#8b5cf6', '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  // Line chart data for Rejection Trend
  const rejectionTrendData = {
    labels: metrics.monthlyTrend.map(item => {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${months[item.entry_month - 1]} ${item.entry_year}`;
    }).reverse(),
    datasets: [
      {
        label: 'Rejection Rate (%)',
        data: metrics.monthlyTrend.map(item => item.rejection_rate_percent).reverse(),
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#ef4444',
        pointBorderColor: '#fff',
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      tooltip: {
        callbacks: {
          label: (context) => `${context.raw}%`
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 10,
        grid: {
          color: '#e2e8f0'
        },
        title: {
          display: true,
          text: 'Rejection Rate (%)'
        }
      }
    }
  };

  // Radar chart data for Quality Stability Breakdown
  const radarData = {
    labels: ['Output Performance', 'Issue Response', 'Quality Systems'],
    datasets: [
      {
        label: 'Current Score',
        data: [metrics.outputPerformance, metrics.issueResponse, metrics.qualitySystems],
        backgroundColor: 'rgba(139, 92, 246, 0.2)',
        borderColor: '#8b5cf6',
        borderWidth: 2,
        pointBackgroundColor: '#8b5cf6',
        pointBorderColor: '#fff',
        pointRadius: 5,
        pointHoverRadius: 7
      },
      {
        label: 'Target (Perfect)',
        data: [10, 10, 10],
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderColor: '#10b981',
        borderWidth: 2,
        borderDash: [5, 5],
        pointRadius: 0
      }
    ]
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: {
        beginAtZero: true,
        max: 10,
        ticks: {
          stepSize: 2,
          backdropColor: 'transparent'
        },
        grid: {
          color: '#e2e8f0'
        }
      }
    },
    plugins: {
      tooltip: {
        callbacks: {
          label: (context) => `${context.dataset.label}: ${context.raw}/10`
        }
      }
    }
  };

  // Bar chart data for Quality Stability Breakdown
  const breakdownData = {
    labels: ['Output Performance', 'Issue Response', 'Quality Systems'],
    datasets: [{
      label: 'Score',
      data: [metrics.outputPerformance, metrics.issueResponse, metrics.qualitySystems],
      backgroundColor: ['#10b981', '#3b82f6', '#8b5cf6'],
      borderRadius: 8,
      barPercentage: 0.5
    }]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        callbacks: {
          label: (context) => `${context.raw}/10`
        }
      }
    },
    scales: {
      y: {
        max: 10,
        beginAtZero: true,
        grid: {
          color: '#e2e8f0'
        }
      }
    }
  };

  const getMonthName = (month) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1];
  };

  const downloadReport = () => {
    const reportData = {
      period: `${getMonthName(selectedMonth)} ${selectedYear}`,
      metrics: metrics,
      details: {
        quality: qualityData,
        compliance: complianceData
      }
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quality_control_report_${selectedYear}_${selectedMonth}.json`;
    a.click();
  };

  const qualityScorePercentage = (metrics.qualityScore / 20) * 100;

  // Get score color
  const getScoreColor = (score, maxScore) => {
    const percentage = (score / maxScore) * 100;
    if (percentage >= 80) return 'text-emerald-600';
    if (percentage >= 60) return 'text-sky-600';
    if (percentage >= 40) return 'text-amber-600';
    return 'text-rose-600';
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-purple-600">Quality Analytics</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Quality Control Report</h1>
            <p className="mt-1 text-sm text-slate-500">
              Data for {getMonthName(selectedMonth)} {selectedYear}
            </p>
          </div>
          <div className="flex gap-3">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/10"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                <option key={month} value={month}>{getMonthName(month)}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/10"
            >
              {[2023, 2024, 2025, 2026].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            <button
              onClick={downloadReport}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple-500/20"
            >
              <Download size={18} />
              Download Excel
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-purple-500"></div>
          </div>
        ) : (
          <>
            {/* Score Cards */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
              {/* Quality Score */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-600"></div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Quality Score (OEM)</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{metrics.qualityScore}<span className="text-lg text-slate-400">/20</span></p>
                  </div>
                  <div className="rounded-2xl bg-purple-500/10 p-3 text-purple-600">
                    <Shield size={28} />
                  </div>
                </div>
                <div className="relative h-28">
                  <Doughnut data={qualityScoreData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-2xl font-bold ${getScoreColor(metrics.qualityScore, 20)}`}>
                      {Math.round(qualityScorePercentage)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Rejection Rate */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-500 to-rose-600"></div>
                <div className="text-center">
                  <p className="text-sm font-medium text-slate-500 mb-3">Rejection Rate</p>
                  <p className={`text-3xl font-bold ${metrics.rejectionRate === '0.00' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {metrics.rejectionRate}%
                  </p>
                  <div className="mt-3 p-3 bg-slate-50 rounded-xl">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Defect Ratio</span>
                      <span className="font-semibold">{metrics.defectRatio}%</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-3">From Quality Entry Form</p>
                </div>
              </div>

              {/* Complaints */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-600"></div>
                <div className="text-center">
                  <p className="text-sm font-medium text-slate-500 mb-3">Customer Complaints</p>
                  <p className={`text-3xl font-bold ${metrics.complaints === 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {metrics.complaints}
                  </p>
                  <div className="mt-3 flex justify-center gap-2">
                    {metrics.complaints === 0 ? (
                      <div className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs">
                        <CheckCircle size={12} />
                        No complaints this period
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs">
                        <AlertCircle size={12} />
                        {metrics.complaints} complaint(s) received
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Rejection Trend Chart */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Rejection Trend</h2>
                  <p className="mt-1 text-sm text-slate-500">Monthly rejection rate progression</p>
                </div>
                <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                  <TrendingUp size={18} />
                </div>
              </div>
              <div className="h-80">
                <Line data={rejectionTrendData} options={lineOptions} />
              </div>
            </div>

            {/* Quality Stability Breakdown - Radar Chart */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Quality Stability Radar</h2>
                    <p className="mt-1 text-sm text-slate-500">Multi-dimensional quality assessment</p>
                  </div>
                  <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                    <Activity size={18} />
                  </div>
                </div>
                <div className="h-96">
                  <Radar data={radarData} options={radarOptions} />
                </div>
              </div>

              {/* Quality Stability Breakdown - Bar Chart */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Quality Stability Breakdown</h2>
                    <p className="mt-1 text-sm text-slate-500">Component scores contributing to overall quality</p>
                  </div>
                  <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                    <BarChart3 size={18} />
                  </div>
                </div>
                <div className="h-96">
                  <Bar data={breakdownData} options={chartOptions} />
                </div>
              </div>
            </div>

            {/* Quality Systems Compliance */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-4">Quality Systems Health</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className={`rounded-xl border p-4 transition-all cursor-pointer ${complianceData.sopAvailable ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}`}
                     onClick={() => handleComplianceChange('sopAvailable')}>
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${complianceData.sopAvailable ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <FileText size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-700">SOP Available</p>
                      <p className="text-xs text-slate-500">Standard Operating Procedures</p>
                    </div>
                    {complianceData.sopAvailable && <CheckCircle size={18} className="text-emerald-500" />}
                  </div>
                </div>

                <div className={`rounded-xl border p-4 transition-all cursor-pointer ${complianceData.internalAudit ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}`}
                     onClick={() => handleComplianceChange('internalAudit')}>
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${complianceData.internalAudit ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <ClipboardCheck size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-700">Internal Audit</p>
                      <p className="text-xs text-slate-500">Regular quality audits</p>
                    </div>
                    {complianceData.internalAudit && <CheckCircle size={18} className="text-emerald-500" />}
                  </div>
                </div>

                <div className={`rounded-xl border p-4 transition-all cursor-pointer ${complianceData.documentSystem ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}`}
                     onClick={() => handleComplianceChange('documentSystem')}>
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${complianceData.documentSystem ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <BookOpen size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-700">Document Control</p>
                      <p className="text-xs text-slate-500">Document management system</p>
                    </div>
                    {complianceData.documentSystem && <CheckCircle size={18} className="text-emerald-500" />}
                  </div>
                </div>

                <div className={`rounded-xl border p-4 transition-all cursor-pointer ${complianceData.calibrationSystem ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}`}
                     onClick={() => handleComplianceChange('calibrationSystem')}>
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${complianceData.calibrationSystem ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <Target size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-700">Calibration System</p>
                      <p className="text-xs text-slate-500">Equipment calibration tracking</p>
                    </div>
                    {complianceData.calibrationSystem && <CheckCircle size={18} className="text-emerald-500" />}
                  </div>
                </div>

                <div className={`rounded-xl border p-4 transition-all cursor-pointer ${complianceData.trainingProgram ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white'}`}
                     onClick={() => handleComplianceChange('trainingProgram')}>
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${complianceData.trainingProgram ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      <Award size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-700">Training Program</p>
                      <p className="text-xs text-slate-500">Employee quality training</p>
                    </div>
                    {complianceData.trainingProgram && <CheckCircle size={18} className="text-emerald-500" />}
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-purple-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-purple-800">Quality Systems Score</p>
                    <p className="text-xs text-purple-600">Based on active compliance systems</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-purple-700">{metrics.qualitySystems}<span className="text-sm">/10</span></p>
                    <p className="text-xs text-purple-600">{Math.round((metrics.qualitySystems / 10) * 100)}% Complete</p>
                  </div>
                </div>
                <div className="mt-2 h-2 bg-purple-200 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-600 rounded-full transition-all" style={{ width: `${(metrics.qualitySystems / 10) * 100}%` }}></div>
                </div>
              </div>
            </div>

            {/* Detailed Metrics Table */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-4">Detailed Quality Metrics</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield size={16} className="text-purple-500" />
                    <p className="text-sm font-medium text-slate-600">Total Production</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{qualityData?.total_production_quantity?.toLocaleString() || 0}</p>
                  <p className="text-xs text-slate-500 mt-1">From Quality Entry Form</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle size={16} className="text-red-500" />
                    <p className="text-sm font-medium text-slate-600">Rejected Quantity</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{qualityData?.rejected_quantity?.toLocaleString() || 0}</p>
                  <p className="text-xs text-slate-500 mt-1">From Quality Entry Form</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp size={16} className="text-amber-500" />
                    <p className="text-sm font-medium text-slate-600">Reworked Quantity</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{qualityData?.reworked_quantity?.toLocaleString() || 0}</p>
                  <p className="text-xs text-slate-500 mt-1">From Quality Entry Form</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Star size={16} className="text-emerald-500" />
                    <p className="text-sm font-medium text-slate-600">Traceability System</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {qualityData?.is_traceability_system ? (
                      <>
                        <CheckCircle size={18} className="text-emerald-500" />
                        <span className="text-sm font-medium text-emerald-600">Active</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle size={18} className="text-amber-500" />
                        <span className="text-sm font-medium text-amber-600">Not Active</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">From Quality Entry Form</p>
                </div>
              </div>
            </div>

            {/* Scoring Logic Explanation */}
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-slate-50 to-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Scoring Logic Breakdown</h2>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <ThumbsUp size={18} className="text-emerald-600" />
                    <h3 className="font-semibold text-slate-900">Output Performance</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.outputPerformance}/10</p>
                  <p className="text-xs text-slate-500">Based on rejection rate and rework quantity</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">Penalized by: Rejection Rate & Rework Quantity</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <ClipboardCheck size={18} className="text-blue-600" />
                    <h3 className="font-semibold text-slate-900">Issue Response</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.issueResponse}/10</p>
                  <p className="text-xs text-slate-500">Based on customer complaints count</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">Perfect score when complaints = 0</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield size={18} className="text-purple-600" />
                    <h3 className="font-semibold text-slate-900">Quality Systems</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.qualitySystems}/10</p>
                  <p className="text-xs text-slate-500">Based on active compliance systems</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">Each active system adds 2 points</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-purple-50 rounded-xl">
                <p className="text-sm text-purple-800 font-semibold"> Quality Score (OEM) = Output Performance + Issue Response + Quality Systems</p>
                <p className="text-xs text-purple-600 mt-1">Maximum possible score: 20 points (10 + 10 + 10)</p>
                <p className="text-xs text-purple-600 mt-1">Current: {metrics.outputPerformance} + {metrics.issueResponse} + {metrics.qualitySystems} = {metrics.qualityScore}</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default QualityControlDashboard;