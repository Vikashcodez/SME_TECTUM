import React, { useContext, useState, useEffect } from 'react';
import { 
  Download, 
  TrendingUp, 
  TrendingDown,
  CheckCircle,
  AlertCircle,
  Package,
  Truck,
  Gauge,
  Calendar,
  BarChart3,
  Shield,
  AlertTriangle,
  Warehouse,
  ShoppingBag,
  Clock,
  Link,
  Globe,
  Factory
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

const hasAlternateSupplier = (supplier) =>
  supplier?.alternate_available ?? supplier?.alternate_suppliers_available ?? false;

const InventorySupplyChainDashboard = () => {
  const { user } = useContext(AuthContext);
  const companyId = user?.company_id ?? user?.companyId ?? null;
  
  const [loading, setLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Data states
  const [inventoryData, setInventoryData] = useState(null);
  const [supplierData, setSupplierData] = useState(null);
  const [deliveryData, setDeliveryData] = useState(null);
  const [suppliersList, setSuppliersList] = useState([]);
  
  // Calculated metrics
  const [metrics, setMetrics] = useState({
    supplyChainScore: 0,
    singleDependencyPercent: 0,
    bufferDays: 0,
    supplyDependencyScore: 0,
    bufferStrategyScore: 0,
    supplyContinuityScore: 0,
    inventoryTurnover: 0,
    avgLeadTime: 0
  });

  // Fetch all data
  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Fetch Inventory Data
      const inventoryRes = await fetch(`${BaseUrl}/inventory-supply?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const inventoryDataJson = await inventoryRes.json();
      if (inventoryDataJson.success && inventoryDataJson.data.length > 0) {
        setInventoryData(inventoryDataJson.data[0]);
      } else {
        setInventoryData(null);
      }

      // Fetch Suppliers Data
      const supplierRes = await fetch(`${BaseUrl}/supplier-master/company/${companyId}`);
      const supplierDataJson = await supplierRes.json();
      if (supplierDataJson.success) {
        setSuppliersList(supplierDataJson.data || []);
        setSupplierData(supplierDataJson);
      }

      // Fetch Delivery Data for lead time
      const deliveryRes = await fetch(`${BaseUrl}/monthly-delivery?company_id=${companyId}&entry_year=${selectedYear}&entry_month=${selectedMonth}`);
      const deliveryDataJson = await deliveryRes.json();
      if (deliveryDataJson.success && deliveryDataJson.data.length > 0) {
        setDeliveryData(deliveryDataJson.data[0]);
      } else {
        setDeliveryData(null);
      }
    } catch (error) {
      console.error('Error fetching supply chain data:', error);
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
  }, [inventoryData, supplierData, deliveryData, suppliersList]);

  const calculateAllMetrics = () => {
    // 1. Single Dependency % (0-100%)
    // Percentage of suppliers without alternatives
    let singleDependencyPercent = 0;
    if (suppliersList && suppliersList.length > 0) {
      const suppliersWithoutAlternatives = suppliersList.filter(s => !hasAlternateSupplier(s));
      singleDependencyPercent = (suppliersWithoutAlternatives.length / suppliersList.length) * 100;
    }
    singleDependencyPercent = Math.round(singleDependencyPercent * 10) / 10;

    // 2. Buffer Days
    // Formula: Closing Stock / Average Daily Consumption
    let bufferDays = 0;
    let avgLeadTime = 0;
    
    if (inventoryData) {
      const closingStock = inventoryData.raw_material_closing_stock || 0;
      const materialUsed = inventoryData.raw_material_used || 0;
      
      if (materialUsed > 0) {
        // Average daily consumption (30 days month)
        const dailyConsumption = materialUsed / 30;
        if (dailyConsumption > 0) {
          bufferDays = closingStock / dailyConsumption;
          bufferDays = Math.floor(bufferDays);
        }
      }
    }

    // Get lead time from delivery data
    if (deliveryData) {
      avgLeadTime = deliveryData.average_lead_time_days || 0;
    }

    // 3. Supply Dependency Score (0-10)
    // Based on single dependency percentage (lower is better)
    let supplyDependencyScore = 10 - (singleDependencyPercent / 10);
    supplyDependencyScore = Math.max(0, Math.min(10, supplyDependencyScore));
    supplyDependencyScore = Math.round(supplyDependencyScore * 10) / 10;

    // 4. Buffer Strategy Score (0-10)
    // Based on buffer days (more is better, max 30 days for full score)
    let bufferStrategyScore = Math.min(10, bufferDays / 3);
    bufferStrategyScore = Math.round(bufferStrategyScore * 10) / 10;

    // 5. Supply Continuity Score (0-10)
    // Based on lead time variability and supplier concentration
    let supplyContinuityScore = 8; // Default moderate score
    if (avgLeadTime > 0) {
      // Lower lead time is better
      const leadTimeScore = Math.max(0, 10 - (avgLeadTime / 10));
      supplyContinuityScore = Math.min(10, (leadTimeScore + 8) / 2);
    }
    supplyContinuityScore = Math.round(supplyContinuityScore * 10) / 10;

    // 6. Inventory Turnover
    let inventoryTurnover = 0;
    if (inventoryData) {
      const avgInventory = (inventoryData.raw_material_opening_stock + inventoryData.raw_material_closing_stock) / 2;
      if (avgInventory > 0 && inventoryData.raw_material_used > 0) {
        inventoryTurnover = inventoryData.raw_material_used / avgInventory;
      }
    }
    inventoryTurnover = Math.round(inventoryTurnover * 100) / 100;

    // 7. Overall Supply Chain Score (0-15)
    const supplyChainScoreRaw = supplyDependencyScore + bufferStrategyScore + supplyContinuityScore;
    // Fix floating point bug with .toFixed(1)
    const supplyChainScore = parseFloat(supplyChainScoreRaw.toFixed(1));

    setMetrics({
      supplyChainScore: supplyChainScore,
      singleDependencyPercent: singleDependencyPercent,
      bufferDays: bufferDays,
      supplyDependencyScore: supplyDependencyScore,
      bufferStrategyScore: bufferStrategyScore,
      supplyContinuityScore: supplyContinuityScore,
      inventoryTurnover: inventoryTurnover,
      avgLeadTime: avgLeadTime
    });
  };

  // Chart data for Supply Chain Score Gauge
  const supplyChainScoreData = {
    datasets: [{
      data: [metrics.supplyChainScore, 15 - metrics.supplyChainScore],
      backgroundColor: ['#f59e0b', '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  // Buffer Days Gauge Data
  const bufferDaysData = {
    datasets: [{
      data: [Math.min(30, metrics.bufferDays), 30 - Math.min(30, metrics.bufferDays)],
      backgroundColor: ['#3b82f6', '#e2e8f0'],
      borderWidth: 0,
      cutout: '70%',
      borderRadius: 10
    }]
  };

  // Bar chart data for breakdown
  const breakdownData = {
    labels: ['Supply Dependency', 'Buffer Strategy', 'Supply Continuity'],
    datasets: [{
      label: 'Score',
      data: [metrics.supplyDependencyScore, metrics.bufferStrategyScore, metrics.supplyContinuityScore],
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

  const getScoreColor = (score, maxScore) => {
    const percentage = (score / maxScore) * 100;
    if (percentage >= 70) return 'text-emerald-600';
    if (percentage >= 50) return 'text-amber-600';
    return 'text-rose-600';
  };

  const getRiskLevel = (dependencyPercent) => {
    if (dependencyPercent === 0) return { text: 'Diversified', color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle };
    if (dependencyPercent <= 30) return { text: 'Low Risk', color: 'text-sky-600', bg: 'bg-sky-100', icon: Shield };
    if (dependencyPercent <= 60) return { text: 'Medium Risk', color: 'text-amber-600', bg: 'bg-amber-100', icon: AlertTriangle };
    return { text: 'High Risk', color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertCircle };
  };

  const downloadReport = () => {
    const reportData = {
      period: `${getMonthName(selectedMonth)} ${selectedYear}`,
      metrics: metrics,
      details: {
        inventory: inventoryData,
        suppliers: suppliersList,
        delivery: deliveryData
      },
      supplierCount: suppliersList.length,
      suppliersWithAlternatives: suppliersList.filter((s) => hasAlternateSupplier(s)).length
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `supply_chain_report_${selectedYear}_${selectedMonth}.json`;
    a.click();
  };

  const supplyChainPercentage = (metrics.supplyChainScore / 15) * 100;
  const riskLevel = getRiskLevel(metrics.singleDependencyPercent);
  const RiskIcon = riskLevel.icon;

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">Supply Chain Analytics</p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Inventory & Supply Chain Report</h1>
            <p className="mt-1 text-sm text-slate-500">
              Data for {getMonthName(selectedMonth)} {selectedYear}
            </p>
          </div>
          <div className="flex gap-3">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                <option key={month} value={month}>{getMonthName(month)}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
            >
              {[2023, 2024, 2025, 2026].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            <button
              onClick={downloadReport}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-500/20"
            >
              <Download size={18} />
              Download Excel
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-amber-500"></div>
          </div>
        ) : (
          <>
            {/* Score Cards */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Supply Chain Score */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-600"></div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Supply Chain Score</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">
                      {metrics.supplyChainScore}<span className="text-lg text-slate-400">/15</span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-amber-500/10 p-3 text-amber-600">
                    <Package size={28} />
                  </div>
                </div>
                <div className="relative h-28">
                  <Doughnut data={supplyChainScoreData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-2xl font-bold ${getScoreColor(metrics.supplyChainScore, 15)}`}>
                      {Math.round(supplyChainPercentage)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Single Dependency % */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-600"></div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Single Dependency</p>
                    <p className={`text-3xl font-bold mt-1 ${metrics.singleDependencyPercent === 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {metrics.singleDependencyPercent}%
                    </p>
                  </div>
                  <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                    <Link size={28} />
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${riskLevel.bg} ${riskLevel.color}`}>
                    <RiskIcon size={14} />
                    <span className="text-xs font-medium">{riskLevel.text}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {suppliersList.length} total supplier(s)
                  </p>
                </div>
                <p className="text-xs text-slate-500 mt-3">From Supplier Entry Form</p>
              </div>

              {/* Buffer Days */}
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-blue-600"></div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">Buffer Days</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">
                      {metrics.bufferDays}<span className="text-lg text-slate-400"> days</span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
                    <Clock size={28} />
                  </div>
                </div>
                <div className="relative h-24">
                  <Doughnut data={bufferDaysData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xl font-bold text-sky-600">{Math.min(30, metrics.bufferDays)}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-3 text-center">Based on closing stock / daily consumption</p>
              </div>
            </div>

            {/* Supply Chain Resilience Breakdown */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Supply Chain Resilience Breakdown</h2>
                  <p className="mt-1 text-sm text-slate-500">Component scores contributing to overall supply chain health</p>
                </div>
                <div className="rounded-xl bg-slate-100 p-2 text-slate-500">
                  <BarChart3 size={18} />
                </div>
              </div>
              <div className="h-80">
                <Bar data={breakdownData} options={chartOptions} />
              </div>
            </div>

            {/* Detailed Metrics Grid */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Warehouse size={18} className="text-slate-500" />
                  <p className="text-sm font-medium text-slate-600">Inventory Turnover</p>
                </div>
                <p className="text-2xl font-bold text-slate-900">{metrics.inventoryTurnover}</p>
                <p className="text-xs text-slate-500 mt-1">Times inventory cycles per month</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Truck size={18} className="text-slate-500" />
                  <p className="text-sm font-medium text-slate-600">Avg Lead Time</p>
                </div>
                <p className="text-2xl font-bold text-slate-900">{metrics.avgLeadTime} days</p>
                <p className="text-xs text-slate-500 mt-1">From Delivery Performance</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <ShoppingBag size={18} className="text-slate-500" />
                  <p className="text-sm font-medium text-slate-600">Closing Stock</p>
                </div>
                <p className="text-2xl font-bold text-slate-900">{inventoryData?.raw_material_closing_stock?.toLocaleString() || 0}</p>
                <p className="text-xs text-slate-500 mt-1">Raw material inventory</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Globe size={18} className="text-slate-500" />
                  <p className="text-sm font-medium text-slate-600">Supplier Diversity</p>
                </div>
                <p className="text-2xl font-bold text-slate-900">{suppliersList.filter((s) => hasAlternateSupplier(s)).length}</p>
                <p className="text-xs text-slate-500 mt-1">Suppliers with alternatives</p>
              </div>
            </div>

            {/* Supplier List Table */}
            {suppliersList.length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-4">Supplier Risk Assessment</h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50/80">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Supplier Name</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Material</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Alternatives Available</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">Risk Level</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {suppliersList.slice(0, 5).map((supplier, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="px-4 py-3 text-sm text-slate-700">{supplier.name || 'Supplier ' + (idx + 1)}</td>
                          <td className="px-4 py-3 text-sm text-slate-600">{supplier.material_type || 'Raw Materials'}</td>
                          <td className="px-4 py-3">
                            {hasAlternateSupplier(supplier) ? (
                              <span className="inline-flex items-center gap-1 text-emerald-600 text-sm">
                                <CheckCircle size={14} />
                                Yes
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-600 text-sm">
                                <AlertCircle size={14} />
                                No
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {hasAlternateSupplier(supplier) ? (
                              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-700">Low Risk</span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-1 text-xs text-rose-700">High Risk</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Scoring Logic Explanation */}
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-r from-slate-50 to-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 mb-3">Scoring Logic Breakdown</h2>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Link size={18} className="text-emerald-600" />
                    <h3 className="font-semibold text-slate-900">Supply Dependency</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.supplyDependencyScore}/10</p>
                  <p className="text-xs text-slate-500">Based on suppliers with alternatives</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">Single Dependency: {metrics.singleDependencyPercent}%</p>
                    <p className="text-xs text-slate-500 mt-1">Lower dependency = higher score</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock size={18} className="text-blue-600" />
                    <h3 className="font-semibold text-slate-900">Buffer Strategy</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.bufferStrategyScore}/10</p>
                  <p className="text-xs text-slate-500">Based on buffer days of inventory</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">Buffer Days: {metrics.bufferDays} days</p>
                    <p className="text-xs text-slate-500 mt-1">Target: 30+ days for full score</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield size={18} className="text-purple-600" />
                    <h3 className="font-semibold text-slate-900">Supply Continuity</h3>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">Score: {metrics.supplyContinuityScore}/10</p>
                  <p className="text-xs text-slate-500">Based on lead time and supplier concentration</p>
                  <div className="mt-2 p-2 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">Avg Lead Time: {metrics.avgLeadTime} days</p>
                    <p className="text-xs text-slate-500 mt-1">Lower lead time = higher score</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-amber-50 rounded-xl">
                <p className="text-sm text-amber-800 font-semibold">📊 Supply Chain Score = Supply Dependency + Buffer Strategy + Supply Continuity</p>
                <p className="text-xs text-amber-600 mt-1">Maximum possible score: 15 points (5 + 5 + 5)</p>
                <p className="text-xs text-amber-600 mt-1">
                  Current: {metrics.supplyDependencyScore} + {metrics.bufferStrategyScore} + {metrics.supplyContinuityScore} = {metrics.supplyChainScore}
                </p>
              </div>
              <div className="mt-3 p-2 bg-slate-100 rounded-lg">
                <p className="text-xs text-slate-600 font-mono">
                  💡 Note: Score formatted with .toFixed(1) to fix floating-point display issues
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default InventorySupplyChainDashboard;