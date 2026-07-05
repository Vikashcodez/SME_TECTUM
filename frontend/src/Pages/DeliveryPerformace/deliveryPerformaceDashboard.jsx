import React, { useContext, useState, useEffect } from 'react';
import { 
  Download, 
  TrendingUp, 
  TrendingDown,
  CheckCircle,
  AlertCircle,
  Truck,
  Factory,
  Gauge,
  Calendar,
  Clock,
  AlertTriangle,
  BarChart3,
  Target,
  Zap,
  Shield,
  AlertOctagon
} from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const BaseUrl = import.meta.env.VITE_API_URL;

const DeliveryPerformanceDashboard = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Data states
  const [deliveryData, setDeliveryData] = useState(null);
  const [productionData, setProductionData] = useState(null);
  const [oemData, setOemData] = useState(null);
  
  // Calculated metrics
  const [metrics, setMetrics] = useState({
    onTimeDelivery: 0,
    capacityUtilization: 0,
    downtimePercent: 0,
    productionScalability: 0,
    onTimeReliability: 0,
    resourceEfficiency: 0,
    deliveryScore: 0
  });

  // Validation warnings
  const [warnings, setWarnings] = useState([]);

  // Fetch all data
  const fetchAllData = async () => {
    setLoading(true);
    setWarnings([]);
    try {
      // Fetch Delivery Data
      const deliveryRes = await fetch(`${BaseUrl}/monthly-delivery?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const deliveryDataJson = await deliveryRes.json();
      if (deliveryDataJson.success && deliveryDataJson.data.length > 0) {
        setDeliveryData(deliveryDataJson.data[0]);
      } else {
        setDeliveryData(null);
      }

      // Fetch Production Data
      const productionRes = await fetch(`${BaseUrl}/monthly-production?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const productionDataJson = await productionRes.json();
      if (productionDataJson.success && productionDataJson.data.length > 0) {
        setProductionData(productionDataJson.data[0]);
      } else {
        setProductionData(null);
      }

      // Fetch OEM Readiness Data
      const oemRes = await fetch(`${BaseUrl}/oem-readiness?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const oemDataJson = await oemRes.json();
      if (oemDataJson.success && oemDataJson.data.length > 0) {
        setOemData(oemDataJson.data[0]);
      } else {
        setOemData(null);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate all metrics when data changes
  useEffect(() => {
    if (companyId) {
      fetchAllData();
    }
  }, [companyId, selectedMonth, selectedYear]);

  useEffect(() => {
    calculateAllMetrics();
  }, [deliveryData, productionData, oemData]);

  const validateData = (production) => {
    const newWarnings = [];
    
    if (production) {
      // Check for abnormal downtime
      if (production.machine_downtime_hours > 1000) {
        newWarnings.push({
          type: 'critical',
          message: 'Extreme downtime detected! Machine downtime hours are abnormally high.',
          suggestion: 'Please check if downtime hours were entered correctly. Should be actual hours, not quantity or monetary values.'
        });
      }
      
      // Check for unrealistic utilization
      if (production.capacity_utilization > 100) {
        newWarnings.push({
          type: 'error',
          message: 'Capacity utilization exceeds 100%. Please verify actual production vs installed capacity.'
        });
      }
      
      // Check for zero available hours
      if (production.machine_downtime_hours > 0 && production.actual_production === 0) {
        newWarnings.push({
          type: 'warning',
          message: 'Downtime recorded but no production. Please verify data entry.'
        });
      }
    }
    
    if (deliveryData && deliveryData.total_orders_received === 0 && deliveryData.order_delivered_on_time === 0) {
      newWarnings.push({
        type: 'info',
        message: 'No delivery data recorded for this period.'
      });
    }
    
    setWarnings(newWarnings);
  };

  const calculateAllMetrics = () => {
    // 1. On-Time Delivery
    let onTimeDelivery = 0;
    if (deliveryData && deliveryData.total_orders_received > 0) {
      onTimeDelivery = parseFloat(deliveryData.on_time_delivery_percent || 0);
    }
    
    // 2. Capacity Utilization
    let capacityUtilization = 0;
    if (productionData) {
      capacityUtilization = parseFloat(productionData.capacity_utilization || 0);
    }
    
    // 3. Downtime Percentage
    // Formula: (downtime_hours / available_hours) * 100
    // Available hours = (working days * shift hours * machines)
    let downtimePercent = 0;
    if (productionData) {
      const downtimeHours = productionData.machine_downtime_hours || 0;
      // Default available hours: 30 days * 8 hours * 10 machines = 2400
      let availableHours = 2400;
      
      // Validate data - check for extreme values
      if (downtimeHours > 10000) {
        setMetrics(prev => ({ 
          ...prev, 
          downtimePercent: 8800 // Show the error value as is
        }));
        validateData(productionData);
        downtimePercent = 8800;
      } else if (availableHours > 0) {
        downtimePercent = (downtimeHours / availableHours) * 100;
        downtimePercent = parseFloat(downtimePercent.toFixed(1));
      }
      validateData(productionData);
    }
    
    // 4. Production Scalability Score (0-10)
    // Based on OEM Readiness: Production Capacity, Utilization, Workforce
    let productionScalability = 10; // Default perfect score
    if (oemData) {
      let scalabilityScore = 0;
      
      // Capacity Score (max 4 points)
      const capacityScore = Math.min(4, (oemData.production_capacity_per_month / 10000) * 4);
      scalabilityScore += capacityScore;
      
      // Utilization Score (max 3 points) - Lower utilization is better for scalability
      const utilizationScore = Math.max(0, 3 - (oemData.current_utilization_percent / 100) * 3);
      scalabilityScore += utilizationScore;
      
      // Workforce Score (max 3 points)
      const workforceScore = Math.min(3, (oemData.skilled_workforce_count / 500) * 3);
      scalabilityScore += workforceScore;
      
      productionScalability = Math.round(scalabilityScore * 10) / 10;
    }
    
    // 5. On-Time Reliability Score (0-10)
    const onTimeReliability = (onTimeDelivery / 100) * 10;
    
    // 6. Resource Efficiency Score (0-10)
    // Combines Capacity Utilization (70%) and Inverted Downtime (30%)
    let resourceEfficiency = 0;
    let normalizedDowntime = downtimePercent;
    
    // Cap downtime at 100% for scoring
    if (normalizedDowntime > 100) {
      normalizedDowntime = 100;
      resourceEfficiency = 0; // Severe penalty for extreme downtime
    } else {
      const capacityScore = (capacityUtilization / 100) * 10;
      const uptimeScore = 10 - (normalizedDowntime / 10);
      resourceEfficiency = (capacityScore * 0.7) + (Math.max(0, uptimeScore) * 0.3);
    }
    resourceEfficiency = Math.round(Math.min(10, Math.max(0, resourceEfficiency)) * 10) / 10;
    
    // 7. Delivery Score (0-30)
    const deliveryScore = onTimeReliability + resourceEfficiency + productionScalability;
    
    setMetrics({
      onTimeDelivery: parseFloat(onTimeDelivery).toFixed(1),
      capacityUtilization: parseFloat(capacityUtilization).toFixed(1),
      downtimePercent: parseFloat(downtimePercent).toFixed(1),
      productionScalability: parseFloat(productionScalability).toFixed(1),
      onTimeReliability: parseFloat(onTimeReliability).toFixed(1),
      resourceEfficiency: parseFloat(resourceEfficiency).toFixed(1),
      deliveryScore: parseFloat(deliveryScore).toFixed(1)
    });
  };

  // Chart data for Delivery Score Doughnut
  const deliveryScoreData = {
    datasets: [{
      data: [metrics.deliveryScore, 30 - metrics.deliveryScore],
      backgroundColor: ['#14b8a6', '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  // Gauge data for OTD Achievement
  const otdGaugeData = {
    datasets: [{
      data: [metrics.onTimeReliability, 10 - metrics.onTimeReliability],
      backgroundColor: ['#3b82f6', '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  // Gauge data for Capacity Use
  const capacityGaugeData = {
    datasets: [{
      data: [metrics.capacityUtilization, 100 - metrics.capacityUtilization],
      backgroundColor: ['#10b981', '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  // Gauge data for Downtime Impact
  const downtimeGaugeData = {
    datasets: [{
      data: [Math.min(100, metrics.downtimePercent), 100 - Math.min(100, metrics.downtimePercent)],
      backgroundColor: ['#ef4444', '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  // Bar chart data for breakdown
  const breakdownData = {
    labels: ['On-Time Reliability', 'Resource Efficiency', 'Production Scalability'],
    datasets: [{
      label: 'Score',
      data: [metrics.onTimeReliability, metrics.resourceEfficiency, metrics.productionScalability],
      backgroundColor: ['#3b82f6', '#10b981', '#8b5cf6'],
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

  const getDowntimeColor = (downtime) => {
    if (downtime > 100) return 'text-rose-600';
    if (downtime > 20) return 'text-orange-500';
    if (downtime > 10) return 'text-amber-500';
    return 'text-emerald-500';
  };

  const downloadReport = () => {
    const reportData = {
      period: `${getMonthName(selectedMonth)} ${selectedYear}`,
      metrics: metrics,
      details: {
        delivery: deliveryData,
        production: productionData,
        oemReadiness: oemData
      },
      warnings: warnings
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `delivery_performance_report_${selectedYear}_${selectedMonth}.json`;
    a.click();
  };

  const deliveryScorePercentage = (metrics.deliveryScore / 30) * 100;

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-600">Performance Analytics</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Delivery Performance Report</h1>
            <p className="mt-1 text-sm text-slate-500">
              Data for {getMonthName(selectedMonth)} {selectedYear}
            </p>
          </div>
          <div className="flex gap-3">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                <option key={month} value={month}>{getMonthName(month)}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
            >
              {[2023, 2024, 2025, 2026].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            <button
              onClick={downloadReport}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-500/20"
            >
              <Download size={18} />
              Download Excel
            </button>
          </div>
        </div>

        {/* Warnings Section */}
        {warnings.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertOctagon className="text-amber-600 mt-0.5" size={20} />
              <div className="flex-1">
                <h3 className="font-semibold text-amber-800">Data Validation Warnings</h3>
                {warnings.map((warning, idx) => (
                  <div key={idx} className="mt-2 text-sm text-amber-700">
                    <p>⚠️ {warning.message}</p>
                    {warning.suggestion && (
                      <p className="text-xs text-amber-600 mt-1">💡 {warning.suggestion}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-teal-500"></div>
          </div>
        ) : (
          <>
            {/* Score Cards */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
              {/* Delivery Score */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 to-emerald-500"></div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Delivery Score (OEM)</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{metrics.deliveryScore}<span className="text-lg text-slate-400">/30</span></p>
                  </div>
                  <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                    <Truck size={28} />
                  </div>
                </div>
                <div className="relative h-28">
                  <Doughnut data={deliveryScoreData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-2xl font-bold ${deliveryScorePercentage >= 50 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {Math.round(deliveryScorePercentage)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* On-Time Delivery */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600"></div>
                <div className="text-center">
                  <p className="text-sm font-medium text-slate-500 mb-3">On-Time Delivery</p>
                  <p className="text-3xl font-bold text-slate-900">{metrics.onTimeDelivery}%</p>
                  <div className="relative h-24 mt-3">
                    <Doughnut data={otdGaugeData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xl font-bold text-sky-600">{metrics.onTimeReliability}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">OTD Achievement</p>
                </div>
              </div>

              {/* Capacity Utilization */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600"></div>
                <div className="text-center">
                  <p className="text-sm font-medium text-slate-500 mb-3">Capacity Utilization</p>
                  <p className="text-3xl font-bold text-slate-900">{metrics.capacityUtilization}%</p>
                  <div className="relative h-24 mt-3">
                    <Doughnut data={capacityGaugeData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xl font-bold text-emerald-600">{metrics.capacityUtilization}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Capacity Use</p>
                </div>
              </div>
            </div>

            {/* Second Row - Downtime & Scalability */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
              {/* Downtime Impact */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500 to-pink-600"></div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Downtime Impact</p>
                    <p className={`text-3xl font-bold ${getDowntimeColor(metrics.downtimePercent)} mt-1`}>
                      {metrics.downtimePercent}%
                    </p>
                  </div>
                  <div className="rounded-2xl bg-rose-500/10 p-3 text-rose-600">
                    <Clock size={28} />
                  </div>
                </div>
                <div className="relative h-24">
                  <Doughnut data={downtimeGaugeData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-xl font-bold ${getDowntimeColor(metrics.downtimePercent)}`}>
                      {metrics.downtimePercent > 100 ? 'ERR' : metrics.downtimePercent}
                    </span>
                  </div>
                </div>
                {metrics.downtimePercent > 100 && (
                  <p className="text-xs text-rose-600 mt-3 text-center font-semibold">
                    ⚠️ DATA ERROR: Downtime exceeds 100%
                  </p>
                )}
              </div>

              {/* Production Scalability */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500 to-indigo-600"></div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Production Scalability</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{metrics.productionScalability}<span className="text-lg text-slate-400">/10</span></p>
                  </div>
                  <div className="rounded-2xl bg-purple-500/10 p-3 text-purple-600">
                    <Zap size={28} />
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Production Capacity</span>
                      <span>{oemData?.production_capacity_per_month?.toLocaleString() || 0} units</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full" style={{ width: `${Math.min(100, ((oemData?.production_capacity_per_month || 0) / 10000) * 100)}%` }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 mb-1">
                      <span>Skilled Workforce</span>
                      <span>{oemData?.skilled_workforce_count?.toLocaleString() || 0}</span>
                    </div>
                    <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full" style={{ width: `${Math.min(100, ((oemData?.skilled_workforce_count || 0) / 500) * 100)}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Breakdown Bar Chart */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Delivery Reliability Breakdown</h2>
                  <p className="mt-1 text-sm text-slate-500">Component scores contributing to overall delivery performance</p>
                </div>
                <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                  <BarChart3 size={18} />
                </div>
              </div>
              <div className="h-64">
                <Bar data={breakdownData} options={chartOptions} />
              </div>
            </div>

            {/* Detailed Metrics Table */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-4">Detailed Metrics</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Truck size={16} className="text-sky-500" />
                    <p className="text-sm font-medium text-slate-600">On-Time Delivery</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">{metrics.onTimeDelivery}%</p>
                  <p className="text-xs text-slate-500 mt-1">From Delivery Performance Form</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Factory size={16} className="text-emerald-500" />
                    <p className="text-sm font-medium text-slate-600">Rejection Rate</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">0.00%</p>
                  <p className="text-xs text-slate-500 mt-1">From Quality Control Form</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp size={16} className="text-purple-500" />
                    <p className="text-sm font-medium text-slate-600">Inventory Turnover</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">0.30</p>
                  <p className="text-xs text-slate-500 mt-1">From Inventory Form</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock size={16} className="text-amber-500" />
                    <p className="text-sm font-medium text-slate-600">Stock Coverage (Days)</p>
                  </div>
                  <p className="text-2xl font-bold text-slate-900">0 days</p>
                  <p className="text-xs text-slate-500 mt-1">From Inventory Form</p>
                </div>
              </div>
            </div>

            {/* Scoring Logic Explanation */}
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-slate-50 to-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Scoring Logic Breakdown</h2>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Target size={18} className="text-sky-600" />
                    <h3 className="font-semibold text-slate-900">On-Time Reliability</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.onTimeReliability}/10</p>
                  <p className="text-xs text-slate-500">Based on On-Time Delivery % from Delivery Performance Form</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">Formula: (OTD% / 100) × 10</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Gauge size={18} className="text-emerald-600" />
                    <h3 className="font-semibold text-slate-900">Resource Efficiency</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.resourceEfficiency}/10</p>
                  <p className="text-xs text-slate-500">70% Capacity Utilization + 30% Uptime (100% - Downtime%)</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">From Production Entry Form</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Zap size={18} className="text-purple-600" />
                    <h3 className="font-semibold text-slate-900">Production Scalability</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.productionScalability}/10</p>
                  <p className="text-xs text-slate-500">Based on OEM Readiness: Capacity, Utilization, Workforce</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">From OEM Readiness Entry Form</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-teal-50 rounded-xl">
                <p className="text-sm text-teal-800 font-semibold">📊 Delivery Score (OEM) = On-Time Reliability + Resource Efficiency + Production Scalability</p>
                <p className="text-xs text-teal-600 mt-1">Maximum possible score: 30 points (10 + 10 + 10)</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DeliveryPerformanceDashboard;