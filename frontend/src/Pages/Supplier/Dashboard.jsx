import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Layout from '../../components/layout/Layout';
import { useAuth } from '../../context/AuthContext';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  RadarChart, PolarGrid, PolarAngleAxis, Radar
} from "recharts";
import { scoreColor, riskBg, statusPill, CATEGORY_ICONS, healthBarColor, riskDot } from "./data";

const BaseUrl = import.meta.env.VITE_API_URL;

// --- Professional SVG Icons (Replacing Emojis) ---
const IconReport = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>;
const IconStar = () => <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>;
const IconLink = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>;
const IconHealth = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>;
const IconAlert = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>;
const IconTable = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>;

// --- Components ---
function GaugeCanvas({ value }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h - 8, radius = 50;
    
    ctx.clearRect(0, 0, w, h);
    
    // Background track
    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI, 2 * Math.PI, false);
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#f3f4f6";
    ctx.lineCap = "round";
    ctx.stroke();
    
    // Value track
    const angle = Math.PI + (value / 10) * Math.PI;
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    if (value >= 7) { grad.addColorStop(0, "#34d399"); grad.addColorStop(1, "#10b981"); }
    else if (value >= 5) { grad.addColorStop(0, "#fbbf24"); grad.addColorStop(1, "#f59e0b"); }
    else { grad.addColorStop(0, "#f87171"); grad.addColorStop(1, "#ef4444"); }
    
    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI, angle, false);
    ctx.lineWidth = 10;
    ctx.strokeStyle = grad;
    ctx.lineCap = "round";
    ctx.stroke();
    
    // Text
    ctx.fillStyle = "#111827";
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(value.toFixed(1), cx, cy - 8);
    
    ctx.fillStyle = "#9ca3af";
    ctx.font = '500 10px system-ui, -apple-system, sans-serif';
    ctx.fillText("out of 10", cx, cy + 6);
  }, [value]);
  
  return <canvas ref={ref} width={130} height={75} />;
}

function ScoreRing({ score }) {
  const circumference = 2 * Math.PI * 36;
  const offset = circumference * (1 - score / 10);
  const strokeColor = score >= 7 ? "#10b981" : score >= 5 ? "#f59e0b" : "#ef4444";
  
  return (
    <div className="relative w-20 h-20 flex-shrink-0">
      <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90">
        <circle cx="40" cy="40" r="36" fill="none" stroke="#f3f4f6" strokeWidth="6" />
        <circle cx="40" cy="40" r="36" fill="none" stroke={strokeColor} strokeWidth="6" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} style={{ transition: "stroke-dashoffset 0.5s ease, stroke 0.5s ease" }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-bold text-lg text-gray-900">{score.toFixed(1)}</span>
    </div>
  );
}

function CategoryCard({ name, value }) {
  const barColor = value >= 7 ? "bg-emerald-500" : value >= 5 ? "bg-amber-400" : "bg-red-500";
  const iconBg = value >= 7 ? "bg-emerald-50 text-emerald-600" : value >= 5 ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600";
  
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all duration-200">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{name}</span>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${iconBg}`}>
          {CATEGORY_ICONS[name]}
        </span>
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-3">
        {value.toFixed(1)}<span className="text-sm font-medium text-gray-400 ml-1">/10</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${barColor} transition-all duration-500`} style={{ width: `${value * 10}%` }} />
      </div>
    </div>
  );
}

function HealthBar({ label, value, color }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-medium text-gray-600 w-24">{label}</span>
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${healthBarColor[color]} transition-all duration-500`} style={{ width: `${value * 10}%` }} />
      </div>
      <span className="text-xs font-bold text-gray-800 w-8 text-right">{value.toFixed(1)}</span>
    </div>
  );
}

function RiskItem({ name, desc, level }) {
  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-gray-50/70 border border-gray-100 hover:bg-gray-50 transition-colors">
      <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${riskDot[level]}`} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-gray-800">{name}</div>
        <div className="text-xs text-gray-500 truncate">{desc}</div>
      </div>
      <span className={`text-xs font-semibold px-2.5 py-1 rounded-md ${riskBg[level]}`}>{level}</span>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 text-white px-4 py-2.5 rounded-lg shadow-xl text-xs border border-gray-700">
      <div className="text-gray-400 mb-1">{label}</div>
      <div className="font-bold text-sm">Score: {payload[0].value.toFixed(1)}</div>
    </div>
  );
}

const monthLabelMap = {
  1: 'Jan', 2: 'Feb', 3: 'Mar', 4: 'Apr', 5: 'May', 6: 'Jun',
  7: 'Jul', 8: 'Aug', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dec'
};

const safeNumber = (value) => Number.parseFloat(value ?? 0) || 0;

const clampScore = (value) => Math.max(0, Math.min(10, value));

const average = (...values) => {
  const filtered = values.filter((value) => Number.isFinite(value));
  if (filtered.length === 0) return 0;
  return filtered.reduce((sum, value) => sum + value, 0) / filtered.length;
};

const riskLevelFromScore = (score) => {
  if (score >= 7) return 'Low';
  if (score >= 5) return 'Moderate';
  return 'High';
};

const statusFromRaw = (status) => {
  if (!status) return 'Moderate';
  if (status === 'Approved') return 'Excellent';
  if (status === 'Submitted') return 'Good';
  if (status === 'Rejected') return 'Poor';
  return 'Moderate';
};

const buildEntryModel = (entry) => {
  const transactions = entry.transactions || [];
  const onTime = safeNumber(entry.supplier_ontime_delivery_percent);
  const backup = entry.emergency_backup_plan ? 1 : 0;
  const alternate = entry.alternate_suppliers_available ? 1 : 0;
  const importDependency = safeNumber(entry.import_dependency_percent);
  const leadTime = safeNumber(entry.lead_time_variability_days);
  const totalPurchase = safeNumber(entry.total_purchase);
  const creditorAgeing = entry.creditor_ageing || {};
  const ageingTotal = safeNumber(creditorAgeing.total_creditors_payable);
  const paidAmounts = transactions.map((transaction) => safeNumber(transaction.paid_amount));
  const outstandingAmounts = transactions.map((transaction) => safeNumber(transaction.outstanding_amount));
  const paymentRatio = paidAmounts.length > 0
    ? average(...paidAmounts.map((paid, index) => {
        const purchase = safeNumber(transactions[index]?.purchase_value);
        return purchase > 0 ? (paid / purchase) * 10 : 0;
      }))
    : 0;

  const deliveryScore = clampScore(onTime / 10);
  const exposureScore = clampScore(10 - (importDependency / 10));
  const leadTimeScore = clampScore(10 - (leadTime * 1.25));
  const resilienceScore = clampScore(
    (alternate ? 5 : 0) +
    (backup ? 3 : 0) +
    (transactions.length > 1 ? 2 : 1)
  );
  const stabilityScore = clampScore(
    entry.supplier_financial_stability === 'Strong' ? 9.5 :
    entry.supplier_financial_stability === 'Good' ? 8.3 :
    entry.supplier_financial_stability === 'Moderate' ? 6.4 :
    entry.supplier_financial_stability === 'Weak' ? 4.2 : 5.0
  );
  const paymentScore = clampScore(
    entry.payment_discipline === 'On-time' ? 9.0 :
    entry.payment_discipline === 'Advance' ? 8.2 :
    entry.payment_discipline === 'Good' ? 7.8 :
    entry.payment_discipline === 'Delayed' ? 4.3 : 5.6
  );
  const ageingScore = clampScore(
    ageingTotal > 0 && totalPurchase > 0
      ? 10 - Math.min((ageingTotal / totalPurchase) * 12, 10)
      : 6.5
  );

  const score = clampScore(average(
    deliveryScore * 0.25,
    exposureScore * 0.2,
    leadTimeScore * 0.15,
    resilienceScore * 0.15,
    stabilityScore * 0.15,
    paymentScore * 0.1,
    ageingScore * 0.1
  ) * 1.1);

  const health = clampScore(average(
    score,
    deliveryScore,
    exposureScore,
    leadTimeScore,
    resilienceScore,
    stabilityScore,
    paymentScore
  ));

  return {
    id: entry.supplier_entry_id,
    name: `${monthLabelMap[entry.entry_month] || entry.entry_month} ${entry.entry_year}`,
    score,
    dep: importDependency,
    health,
    scoreDelta: 0,
    categories: {
      Sourcing: exposureScore,
      Safety: deliveryScore,
      Operational: leadTimeScore,
      Service: clampScore(average(deliveryScore, resilienceScore)),
      Financial: clampScore(average(paymentScore, ageingScore)),
      Stability: stabilityScore,
    },
    healthBars: [
      { label: 'On-Time Delivery', value: deliveryScore, color: onTime >= 80 ? 'green' : onTime >= 60 ? 'amber' : 'red' },
      { label: 'Import Exposure', value: exposureScore, color: importDependency <= 30 ? 'green' : importDependency <= 60 ? 'amber' : 'red' },
      { label: 'Lead Time', value: leadTimeScore, color: leadTime <= 4 ? 'green' : leadTime <= 8 ? 'amber' : 'red' },
      { label: 'Backup Readiness', value: resilienceScore, color: backup || alternate ? 'green' : 'red' },
    ],
    risks: [
      { name: 'Import Dependency', desc: `${importDependency.toFixed(1)}% import dependency`, level: importDependency >= 70 ? 'high' : importDependency >= 40 ? 'medium' : 'low' },
      { name: 'Lead Time Variability', desc: `${leadTime.toFixed(0)} days variance`, level: leadTime >= 8 ? 'high' : leadTime >= 4 ? 'medium' : 'low' },
      { name: 'Backup Planning', desc: entry.emergency_backup_plan ? 'Emergency backup plan available' : 'No emergency backup plan set', level: entry.emergency_backup_plan ? 'low' : 'high' },
      { name: 'Creditors Payable', desc: `₹ ${ageingTotal.toFixed(2)} outstanding in ageing`, level: ageingTotal >= 1000000 ? 'high' : ageingTotal >= 250000 ? 'medium' : 'low' },
      { name: 'Payment Discipline', desc: entry.payment_discipline || 'Not specified', level: entry.payment_discipline === 'Delayed' ? 'high' : entry.payment_discipline === 'On-time' ? 'low' : 'medium' },
      { name: 'Outstanding Amount', desc: `₹ ${outstandingAmounts.reduce((sum, value) => sum + value, 0).toFixed(2)} total open balance`, level: outstandingAmounts.reduce((sum, value) => sum + value, 0) >= 500000 ? 'high' : outstandingAmounts.reduce((sum, value) => sum + value, 0) >= 100000 ? 'medium' : 'low' },
    ],
    trend: [],
    riskLevel: riskLevelFromScore(score),
    status: statusFromRaw(entry.status),
    raw: entry,
  };
};

// --- Main Dashboard ---
export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const companyId = user?.company_id ?? user?.companyId ?? null;
  const [entries, setEntries] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadEntries = async () => {
      if (!companyId) {
        setEntries([]);
        setError('Company not found for the current user.');
        return;
      }

      try {
        setLoading(true);
        setError('');
        const res = await axios.get(`${BaseUrl}/monthly-supplier-entry/company/${companyId}`);

        if (res?.data?.success) {
          const mapped = (res.data.data || []).map(buildEntryModel);
          mapped.forEach((entry, index) => {
            if (index > 0) {
              const previous = mapped[index - 1];
              entry.scoreDelta = entry.score - previous.score;
            }
          });
          setEntries(mapped);
          setSelectedIdx(0);
        } else {
          setEntries([]);
          setError(res?.data?.message || 'Failed to load monthly entries.');
        }
      } catch (loadError) {
        console.error('Error loading monthly entries:', loadError);
        setEntries([]);
        setError(loadError?.response?.data?.message || 'Failed to load monthly entries.');
      } finally {
        setLoading(false);
      }
    };

    loadEntries();
  }, [companyId]);

  const s = entries[selectedIdx] || {
    name: 'No data',
    score: 0,
    dep: 0,
    health: 0,
    scoreDelta: 0,
    categories: { Sourcing: 0, Safety: 0, Operational: 0, Service: 0, Financial: 0, Stability: 0 },
    healthBars: [],
    risks: [],
    trend: [],
    riskLevel: 'Low',
    status: 'Moderate',
    raw: null,
  };

  const radarData = Object.entries(s.categories || {}).map(([key, val]) => ({ subject: key, value: val }));
  const scoreColor2 = s.score >= 7 ? "#10b981" : s.score >= 5 ? "#f59e0b" : "#ef4444";
  const trendData = useMemo(() => entries.map((entry) => ({
    month: `${monthLabelMap[entry.raw.entry_month] || entry.raw.entry_month} ${String(entry.raw.entry_year).slice(-2)}`,
    score: entry.score,
  })), [entries]);

  return (
    <Layout title="Supplier Dashboard">
      <div className="bg-gray-50/50 max-w-screen-xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-gray-900 flex items-center justify-center text-white shadow-sm">
            <IconReport />
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900 tracking-tight">Supplier Reliability Report</div>
            <div className="text-sm text-gray-500 mt-0.5">Comprehensive analysis and risk assessment</div>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate("/hub")} className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
            + Add Data
          </button>
          <button className="bg-gray-900 text-white hover:bg-gray-800 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-sm">
            Download Excel
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Selector */}
      <div className="flex items-center gap-4 mb-8">
        <label className="text-sm font-semibold text-gray-600">Month</label>
        <select 
          className="flex-1 max-w-xs px-4 py-2.5 border border-gray-300 rounded-xl bg-white text-gray-900 focus:ring-2 focus:ring-offset-1 focus:ring-gray-900 focus:border-gray-900 outline-none transition-all"
          value={selectedIdx} 
          onChange={(e) => setSelectedIdx(Number(e.target.value))}
          disabled={loading || entries.length === 0}
        >
          {loading ? (
            <option>Loading...</option>
          ) : entries.length === 0 ? (
            <option>No entries found</option>
          ) : (
            entries.map((entry, i) => <option key={entry.id} value={i}>{entry.name}</option>)
          )}
        </select>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between mb-5">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Supplier Score</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><IconStar /></span>
          </div>
          <div className="flex items-center gap-5">
            <ScoreRing score={s.score} />
            <div>
              <div className="text-4xl font-bold tracking-tight text-gray-900">
                {s.score.toFixed(1)}<span className="text-lg font-medium text-gray-400">/10</span>
              </div>
              <div className={`text-sm font-medium mt-1 ${s.scoreDelta >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {s.scoreDelta >= 0 ? "↑" : "↓"} {Math.abs(s.scoreDelta).toFixed(1)} vs last month
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between mb-5">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Dependency %</span>
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><IconLink /></span>
          </div>
          <div className="text-5xl font-bold tracking-tight text-gray-900 mb-1">
            {s.dep}<span className="text-2xl font-medium text-gray-400">%</span>
          </div>
          <div className="text-sm text-gray-500 mt-1">Single-source dependency ratio</div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between mb-5">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Supply Chain Health</span>
            <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><IconHealth /></span>
          </div>
          <div className={`text-5xl font-bold tracking-tight ${scoreColor(s.health)} mb-1`}>
            {s.health.toFixed(1)}
          </div>
          <div className="text-sm text-gray-500 mt-1">Weighted health index</div>
        </div>
      </div>

      {/* Categories */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {Object.entries(s.categories).map(([name, value]) => <CategoryCard key={name} name={name} value={value} />)}
      </div>

      {/* Middle Section: Health & Risk */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
            <span className="font-bold text-gray-900 flex items-center gap-2"><IconHealth /> Supply Chain Health</span>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${s.health >= 7 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
              {s.health >= 7 ? "Healthy" : "Moderate"}
            </span>
          </div>
          <div className="p-6">
            <div className="flex gap-6 mb-6">
              <GaugeCanvas value={s.health} />
              <div>
                <div className={`text-5xl font-bold tracking-tight ${scoreColor(s.health)}`}>{s.health.toFixed(1)}</div>
                <div className="text-sm text-gray-500 mt-1">Composite Health Index</div>
              </div>
            </div>
            <div className="space-y-4">{s.healthBars.map((bar) => <HealthBar key={bar.label} {...bar} />)}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
            <span className="font-bold text-gray-900 flex items-center gap-2"><IconAlert /> Sourcing Risk</span>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${s.riskLevel === "Low" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
              {s.riskLevel}
            </span>
          </div>
          <div className="p-6 space-y-3">{s.risks.map((r) => <RiskItem key={r.name} {...r} />)}</div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-8">
        <div className="col-span-1 lg:col-span-3 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="text-sm font-bold text-gray-900 mb-4">Historical Trend</div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trendData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={{ stroke: '#e5e7eb' }} tickLine={false} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="score" stroke={scoreColor2} strokeWidth={2.5} dot={{ r: 4, fill: scoreColor2 }} activeDot={{ r: 6, stroke: "#fff", strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="col-span-1 lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="text-sm font-bold text-gray-900 mb-4">Performance Radar</div>
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid stroke="#e5e7eb" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#6b7280' }} />
              <Radar dataKey="value" stroke={scoreColor2} fill={scoreColor2} fillOpacity={0.15} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
          <IconTable />
          <span className="font-bold text-gray-900">Supplier Comparison</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 border-b border-gray-100">
              <tr>
                {["Supplier", "Score", "Dependency", "Health", "Risk Level", "Status"].map(h => (
                  <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td className="px-6 py-6 text-gray-500" colSpan={6}>Loading monthly entries...</td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td className="px-6 py-6 text-gray-500" colSpan={6}>No monthly entries found for this company.</td>
                </tr>
              ) : entries.map((sup, i) => (
                <tr 
                  key={i} 
                  onClick={() => setSelectedIdx(i)} 
                  className={`cursor-pointer transition-colors ${i === selectedIdx ? "bg-emerald-50/50" : "hover:bg-gray-50"}`}
                >
                  <td className="px-6 py-4 font-semibold text-gray-900">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${i === selectedIdx ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                      {sup.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold text-gray-900">{sup.score.toFixed(1)}</td>
                  <td className="px-6 py-4 text-gray-600">{sup.dep}%</td>
                  <td className={`px-6 py-4 font-bold ${scoreColor(sup.health)}`}>{sup.health.toFixed(1)}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-md ${riskBg[sup.riskLevel.toLowerCase()]}`}>{sup.riskLevel}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusPill[sup.status]}`}>{sup.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </Layout>
  );
}

export default DashboardPage;