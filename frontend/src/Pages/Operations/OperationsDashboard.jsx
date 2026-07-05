import React, { useContext, useState, useEffect } from 'react';
import { 
  Download, 
  TrendingUp, 
  TrendingDown,
  CheckCircle,
  AlertCircle,
  Package,
  Truck,
  Factory,
  BarChart3,
  Gauge,
  Calendar,
  Clock,
  ArrowUp,
  ArrowDown,
  PieChart,
  FileText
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

const OperationsDashboard = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Data states
  const [productionData, setProductionData] = useState(null);
  const [deliveryData, setDeliveryData] = useState(null);
  const [qualityData, setQualityData] = useState(null);
  const [inventoryData, setInventoryData] = useState(null);
  
  // Calculated metrics
  const [metrics, setMetrics] = useState({
    capacityUtilization: 0,
    onTimeDelivery: 0,
    rejectionRate: 0,
    inventoryTurnover: 0,
    stockCoverageDays: 0,
    productionEfficiencyScore: 0,
    planningExecutionScore: 0,
    operationalScore: 0
  });

  // Fetch all data
  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Fetch Production Data
      const productionRes = await fetch(`${BaseUrl}/monthly-production?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const productionDataJson = await productionRes.json();
      if (productionDataJson.success && productionDataJson.data.length > 0) {
        setProductionData(productionDataJson.data[0]);
      }

      // Fetch Delivery Data
      const deliveryRes = await fetch(`${BaseUrl}/monthly-delivery?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const deliveryDataJson = await deliveryRes.json();
      if (deliveryDataJson.success && deliveryDataJson.data.length > 0) {
        setDeliveryData(deliveryDataJson.data[0]);
      }

      // Fetch Quality Data
      const qualityRes = await fetch(`${BaseUrl}/monthly-quality?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const qualityDataJson = await qualityRes.json();
      if (qualityDataJson.success && qualityDataJson.data.length > 0) {
        setQualityData(qualityDataJson.data[0]);
      }

      // Fetch Inventory Data
      const inventoryRes = await fetch(`${BaseUrl}/inventory-supply?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const inventoryDataJson = await inventoryRes.json();
      if (inventoryDataJson.success && inventoryDataJson.data.length > 0) {
        setInventoryData(inventoryDataJson.data[0]);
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
  }, [productionData, deliveryData, qualityData, inventoryData]);

  const calculateAllMetrics = () => {
    // 1. Capacity Utilization
    const capacityUtilization = productionData?.capacity_utilization || 0;
    
    // 2. On-Time Delivery
    const onTimeDelivery = deliveryData?.on_time_delivery_percent || 0;
    
    // 3. Rejection Rate
    const rejectionRate = qualityData?.rejection_rate_percent || 0;
    
    // 4. Inventory Turnover
    let inventoryTurnover = 0;
    if (inventoryData) {
      const avgInventory = (inventoryData.raw_material_opening_stock + inventoryData.raw_material_closing_stock) / 2;
      if (avgInventory > 0 && inventoryData.raw_material_used > 0) {
        inventoryTurnover = inventoryData.raw_material_used / avgInventory;
      }
    }
    
    // 5. Stock Coverage Days
    let stockCoverageDays = 0;
    if (inventoryData && inventoryData.raw_material_used > 0) {
      const dailyConsumption = inventoryData.raw_material_used / 30; // Assuming 30 days month
      if (dailyConsumption > 0) {
        stockCoverageDays = inventoryData.raw_material_closing_stock / dailyConsumption;
      }
    }
    
    // 6. Production & Efficiency Score (0-10)
    // Weight: Capacity Utilization (70%) + Rejection Rate (30%)
    let productionEfficiencyScore = 0;
    const capacityScore = Math.min(10, (capacityUtilization / 100) * 10);
    const rejectionScore = Math.min(10, ((100 - rejectionRate) / 100) * 10);
    productionEfficiencyScore = (capacityScore * 0.7) + (rejectionScore * 0.3);
    productionEfficiencyScore = Math.round(productionEfficiencyScore * 10) / 10;
    
    // 7. Planning & Execution Score (0-10)
    // Weight: On-Time Delivery (60%) + Machine Downtime (40%)
    let planningExecutionScore = 0;
    const deliveryScore = Math.min(10, (onTimeDelivery / 100) * 10);
    const downtimeScore = productionData?.machine_downtime_hours ? 
      Math.max(0, 10 - (productionData.machine_downtime_hours / 10)) : 10;
    planningExecutionScore = (deliveryScore * 0.6) + (downtimeScore * 0.4);
    planningExecutionScore = Math.round(planningExecutionScore * 10) / 10;
    
    // 8. Operational Score (0-20)
    const operationalScore = productionEfficiencyScore + planningExecutionScore;
    
    setMetrics({
      capacityUtilization: parseFloat(capacityUtilization).toFixed(1),
      onTimeDelivery: parseFloat(onTimeDelivery).toFixed(1),
      rejectionRate: parseFloat(rejectionRate).toFixed(2),
      inventoryTurnover: parseFloat(inventoryTurnover).toFixed(2),
      stockCoverageDays: Math.floor(stockCoverageDays),
      productionEfficiencyScore,
      planningExecutionScore,
      operationalScore: parseFloat(operationalScore).toFixed(1)
    });
  };

  // Chart data for Doughnut
  const getScoreColor = (score, maxScore) => {
    const percentage = (score / maxScore) * 100;
    if (percentage >= 80) return '#10b981';
    if (percentage >= 60) return '#f59e0b';
    return '#ef4444';
  };

  const operationalScoreData = {
    datasets: [{
      data: [metrics.operationalScore, 20 - metrics.operationalScore],
      backgroundColor: [getScoreColor(metrics.operationalScore, 20), '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  const efficiencyScoreData = {
    datasets: [{
      data: [metrics.productionEfficiencyScore, 10 - metrics.productionEfficiencyScore],
      backgroundColor: [getScoreColor(metrics.productionEfficiencyScore, 10), '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  const planningScoreData = {
    datasets: [{
      data: [metrics.planningExecutionScore, 10 - metrics.planningExecutionScore],
      backgroundColor: [getScoreColor(metrics.planningExecutionScore, 10), '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  // Bar chart data for breakdown
  const breakdownData = {
    labels: ['Production & Efficiency', 'Planning & Execution'],
    datasets: [{
      label: 'Score',
      data: [metrics.productionEfficiencyScore, metrics.planningExecutionScore],
      backgroundColor: ['#14b8a6', '#10b981'],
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

  // Download Excel/Report
  const downloadReport = () => {
    const reportData = {
      period: `${getMonthName(selectedMonth)} ${selectedYear}`,
      metrics: metrics,
      details: {
        production: productionData,
        delivery: deliveryData,
        quality: qualityData,
        inventory: inventoryData
      }
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `operations_report_${selectedYear}_${selectedMonth}.json`;
    a.click();
  };

  const operationalScorePercentage = (metrics.operationalScore / 20) * 100;

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-600">Performance Analytics</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Operations Performance Report</h1>
            <p className="mt-1 text-sm text-slate-500">Real-time monitoring of production efficiency, quality, and supply chain metrics</p>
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

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-teal-500"></div>
          </div>
        ) : (
          <>
            {/* Score Cards */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Operational Score */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 to-emerald-500"></div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Operational Score</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{metrics.operationalScore}<span className="text-lg text-slate-400">/20</span></p>
                  </div>
                  <div className="rounded-2xl bg-teal-500/10 p-3 text-teal-600">
                    <Gauge size={28} />
                  </div>
                </div>
                <div className="relative h-24">
                  <Doughnut data={operationalScoreData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-2xl font-bold ${operationalScorePercentage >= 50 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {Math.round(operationalScorePercentage)}%
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-3 text-center">Overall operational effectiveness</p>
              </div>

              {/* Production & Efficiency Score */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600"></div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Production & Efficiency</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{metrics.productionEfficiencyScore}<span className="text-lg text-slate-400">/10</span></p>
                  </div>
                  <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
                    <Factory size={28} />
                  </div>
                </div>
                <div className="relative h-24">
                  <Doughnut data={efficiencyScoreData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-bold text-sky-600">{metrics.productionEfficiencyScore}</span>
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Capacity Util:</span>
                    <span className="font-medium">{metrics.capacityUtilization}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Rejection Rate:</span>
                    <span className="font-medium">{metrics.rejectionRate}%</span>
                  </div>
                </div>
              </div>

              {/* Planning & Execution Score */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-600"></div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Planning & Execution</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{metrics.planningExecutionScore}<span className="text-lg text-slate-400">/10</span></p>
                  </div>
                  <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                    <Calendar size={28} />
                  </div>
                </div>
                <div className="relative h-24">
                  <Doughnut data={planningScoreData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-bold text-amber-600">{metrics.planningExecutionScore}</span>
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">On-Time Delivery:</span>
                    <span className="font-medium">{metrics.onTimeDelivery}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Downtime Hours:</span>
                    <span className="font-medium">{productionData?.machine_downtime_hours || 0} hrs</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Breakdown Bar Chart */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Performance Breakdown</h2>
                  <p className="mt-1 text-sm text-slate-500">Production & Efficiency vs Planning & Execution</p>
                </div>
                <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                  <BarChart3 size={18} />
                </div>
              </div>
              <div className="h-64">
                <Bar data={breakdownData} options={chartOptions} />
              </div>
            </div>

            {/* Detailed Metrics Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-slate-500">On-Time Delivery</p>
                  <Truck size={20} className={metrics.onTimeDelivery >= 80 ? 'text-emerald-500' : 'text-amber-500'} />
                </div>
                <p className={`text-2xl font-bold ${metrics.onTimeDelivery >= 80 ? 'text-emerald-600' : metrics.onTimeDelivery >= 50 ? 'text-amber-600' : 'text-rose-600'}`}>
                  {metrics.onTimeDelivery}%
                </p>
                <p className="text-xs text-slate-500 mt-2">From Delivery Performance</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-slate-500">Rejection Rate</p>
                  <AlertCircle size={20} className={metrics.rejectionRate <= 5 ? 'text-emerald-500' : 'text-rose-500'} />
                </div>
                <p className={`text-2xl font-bold ${metrics.rejectionRate <= 5 ? 'text-emerald-600' : metrics.rejectionRate <= 10 ? 'text-amber-600' : 'text-rose-600'}`}>
                  {metrics.rejectionRate}%
                </p>
                <p className="text-xs text-slate-500 mt-2">From Quality Control</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-slate-500">Inventory Turnover</p>
                  <Package size={20} className="text-slate-500" />
                </div>
                <p className="text-2xl font-bold text-slate-900">{metrics.inventoryTurnover}</p>
                <p className="text-xs text-slate-500 mt-2">Times inventory cycles per month</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-slate-500">Stock Coverage</p>
                  <Clock size={20} className="text-slate-500" />
                </div>
                <p className="text-2xl font-bold text-slate-900">{metrics.stockCoverageDays} days</p>
                <p className="text-xs text-slate-500 mt-2">Without replenishment</p>
              </div>
            </div>

            {/* Metric-by-Metric Breakdown */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-4">Metric-by-Metric Breakdown</h2>
              <div className="space-y-6">
                {/* Capacity Utilization */}
                <div className="border-b border-slate-100 pb-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">1. Capacity Utilization</h3>
                      <p className="text-sm text-slate-500 mt-1">How much of your factory's installed capability is actively being used to manufacture goods.</p>
                      <p className="text-xs text-slate-400 mt-1">Formula: (Actual Production / Installed Capacity) × 100</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-slate-900">{metrics.capacityUtilization}%</p>
                      <div className="w-32 h-2 bg-slate-200 rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all" style={{ width: `${Math.min(100, metrics.capacityUtilization)}%` }}></div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-4 text-xs">
                    <span className="text-slate-500">Source: Production Entry</span>
                    <span className="text-slate-500">Fields: installedCapacity, actualProduction</span>
                  </div>
                </div>

                {/* On-Time Delivery */}
                <div className="border-b border-slate-100 pb-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">2. On-Time Delivery</h3>
                      <p className="text-sm text-slate-500 mt-1">Your reliability in meeting customer ship dates.</p>
                      <p className="text-xs text-slate-400 mt-1">Formula: (On-Time Orders / Total Orders) × 100</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-slate-900">{metrics.onTimeDelivery}%</p>
                      <div className="w-32 h-2 bg-slate-200 rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-sky-500 to-blue-500 rounded-full transition-all" style={{ width: `${metrics.onTimeDelivery}%` }}></div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-4 text-xs">
                    <span className="text-slate-500">Source: Delivery Performance</span>
                    <span className="text-slate-500">Fields: totalOrders, onTimeOrders</span>
                  </div>
                </div>

                {/* Rejection Rate */}
                <div className="border-b border-slate-100 pb-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">3. Rejection Rate</h3>
                      <p className="text-sm text-slate-500 mt-1">Manufacturing quality and defect control.</p>
                      <p className="text-xs text-slate-400 mt-1">Formula: (Rejected Quantity / Total Production) × 100</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-slate-900">{metrics.rejectionRate}%</p>
                      <div className="w-32 h-2 bg-slate-200 rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all" style={{ width: `${Math.min(100, metrics.rejectionRate * 2)}%` }}></div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-4 text-xs">
                    <span className="text-slate-500">Source: Quality Control</span>
                    <span className="text-slate-500">Fields: totalProductionQuantity, rejectedQuantity</span>
                  </div>
                </div>

                {/* Inventory Metrics */}
                <div className="pb-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">4. Inventory Turnover & Stock Coverage</h3>
                      <p className="text-sm text-slate-500 mt-1">How efficiently material moves through your warehouse, and how long current inventory will last.</p>
                      <p className="text-xs text-slate-400 mt-1">Turnover: Raw Material Used / Avg Stock | Coverage: Closing Stock / Daily Consumption</p>
                    </div>
                    <div className="text-right">
                      <div className="mb-2">
                        <p className="text-sm text-slate-500">Turnover Ratio</p>
                        <p className="text-xl font-bold text-slate-900">{metrics.inventoryTurnover}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Coverage Days</p>
                        <p className="text-xl font-bold text-slate-900">{metrics.stockCoverageDays} days</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-4 text-xs">
                    <span className="text-slate-500">Source: Inventory & Supply</span>
                    <span className="text-slate-500">Fields: rmOpening, rmUsed, rmClosing</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Scoring Logic Explanation */}
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-slate-50 to-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Operational Scoring Logic</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Factory size={18} className="text-sky-600" />
                    <h3 className="font-semibold text-slate-900">Production & Efficiency Score</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Generated by combining:</p>
                  <ul className="text-sm text-slate-600 space-y-1 ml-4">
                    <li>• Capacity Utilization (70% weight)</li>
                    <li>• Rejection Rate (30% weight)</li>
                  </ul>
                  <div className="mt-3 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Current Score: <span className="font-bold text-slate-900">{metrics.productionEfficiencyScore}/10</span></p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar size={18} className="text-amber-600" />
                    <h3 className="font-semibold text-slate-900">Planning & Execution Score</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Generated by combining:</p>
                  <ul className="text-sm text-slate-600 space-y-1 ml-4">
                    <li>• On-Time Delivery (60% weight)</li>
                    <li>• Machine Downtime / Delays (40% weight)</li>
                  </ul>
                  <div className="mt-3 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-500">Current Score: <span className="font-bold text-slate-900">{metrics.planningExecutionScore}/10</span></p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default OperationsDashboard;