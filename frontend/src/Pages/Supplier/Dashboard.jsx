import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from "recharts";
import { SUPPLIERS, scoreColor, riskBg, statusPill, CATEGORY_ICONS, healthBarColor, riskDot } from "./data";

// Components inside Dashboard
function GaugeCanvas({ value }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h - 6, radius = 52;
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI, 2 * Math.PI, false);
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineCap = "round";
    ctx.stroke();
    const angle = Math.PI + (value / 10) * Math.PI;
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    if (value >= 7) { grad.addColorStop(0, "#22c55e"); grad.addColorStop(1, "#16a34a"); }
    else if (value >= 5) { grad.addColorStop(0, "#fbbf24"); grad.addColorStop(1, "#f59e0b"); }
    else { grad.addColorStop(0, "#f87171"); grad.addColorStop(1, "#ef4444"); }
    ctx.beginPath();
    ctx.arc(cx, cy, radius, Math.PI, angle, false);
    ctx.lineWidth = 11;
    ctx.strokeStyle = grad;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.fillStyle = "#1f2937";
    ctx.font = 'bold 17px "DM Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(value.toFixed(1), cx, cy - 6);
    ctx.fillStyle = "#9ca3af";
    ctx.font = '10px "DM Sans", sans-serif';
    ctx.fillText("out of 10", cx, cy + 8);
  }, [value]);
  return <canvas ref={ref} width={130} height={75} />;
}

function ScoreRing({ score }) {
  const circumference = 2 * Math.PI * 36;
  const offset = circumference * (1 - score / 10);
  return (
    <div className="relative w-20 h-20 flex-shrink-0">
      <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90">
        <circle cx="40" cy="40" r="36" fill="none" stroke="#e5e7eb" strokeWidth="6" />
        <circle cx="40" cy="40" r="36" fill="none" stroke="#22c55e" strokeWidth="6" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-bold text-lg text-gray-900">{score.toFixed(1)}</span>
    </div>
  );
}

function CategoryCard({ name, value }) {
  const barColor = value >= 7 ? "bg-emerald-500" : value >= 5 ? "bg-amber-400" : "bg-red-500";
  const iconBg = value >= 7 ? "bg-emerald-100 text-emerald-700" : value >= 5 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-600";
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-gray-500">{name}</span>
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${iconBg}`}>{CATEGORY_ICONS[name]}</span>
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-2">{value.toFixed(1)}<span className="text-sm text-gray-400">/10</span></div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${value * 10}%` }} />
      </div>
    </div>
  );
}

function HealthBar({ label, value, color }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-xs text-gray-500 w-20">{label}</span>
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${healthBarColor[color]}`} style={{ width: `${value * 10}%` }} />
      </div>
      <span className="text-xs font-bold text-gray-700 w-8 text-right">{value.toFixed(1)}</span>
    </div>
  );
}

function RiskItem({ name, desc, level }) {
  return (
    <div className="flex items-center gap-3.5 p-2.5 rounded-lg bg-gray-50 border border-gray-100">
      <span className={`w-2.5 h-2.5 rounded-full ${riskDot[level]}`} />
      <div className="flex-1">
        <div className="text-sm font-semibold text-gray-800">{name}</div>
        <div className="text-xs text-gray-500">{desc}</div>
      </div>
      <span className={`text-xs font-bold px-2 py-0.5 rounded ${riskBg[level]}`}>{level}</span>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 text-white px-3 py-2 rounded-lg text-sm">
      <div className="text-gray-400 text-xs">{label}</div>
      <div className="font-semibold">Score: {payload[0].value.toFixed(1)}</div>
    </div>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const s = SUPPLIERS[selectedIdx];
  const radarData = Object.entries(s.categories).map(([key, val]) => ({ subject: key, value: val }));
  const scoreColor2 = s.score >= 7 ? "#16a34a" : s.score >= 5 ? "#f59e0b" : "#ef4444";

  return (
    <div className="p-6 max-w-screen-xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-gray-200 mb-6">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-500 flex items-center justify-center text-white text-lg">📈</div>
          <div>
            <div className="text-xl font-bold text-gray-900">Supplier Reliability Report</div>
            <div className="text-sm text-gray-500">Comprehensive analysis and risk assessment</div>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate("/hub")} className="bg-gradient-to-br from-teal-600 to-teal-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">+ Add Data</button>
          <button className="bg-gradient-to-br from-emerald-600 to-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">⬇ Download Excel</button>
        </div>
      </div>

      <div className="flex gap-3 mb-6">
        <label className="text-xs font-semibold text-gray-400">Supplier</label>
        <select className="flex-1 max-w-xs px-4 py-2.5 border-2 border-gray-200 rounded-xl" value={selectedIdx} onChange={(e) => setSelectedIdx(Number(e.target.value))}>
          {SUPPLIERS.map((sup, i) => <option key={i} value={i}>{sup.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border p-6">
          <div className="flex justify-between mb-4">
            <span className="text-xs text-gray-500">Supplier Score</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">⭐</span>
          </div>
          <div className="flex items-center gap-5">
            <ScoreRing score={s.score} />
            <div>
              <div className="text-4xl font-bold">{s.score.toFixed(1)}<span className="text-lg text-gray-400">/10</span></div>
              <div className="text-sm text-gray-500">{s.scoreDelta >= 0 ? "↑" : "↓"} {Math.abs(s.scoreDelta).toFixed(1)} vs last month</div>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border p-6">
          <div className="flex justify-between mb-4">
            <span className="text-xs text-gray-500">Dependency %</span>
            <span className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center">🔗</span>
          </div>
          <div className="text-5xl font-bold">{s.dep}<span className="text-2xl text-gray-400">%</span></div>
          <div className="text-sm text-gray-500">Single-source dependency ratio</div>
        </div>
        <div className="bg-white rounded-2xl border p-6">
          <div className="flex justify-between mb-4">
            <span className="text-xs text-gray-500">Supply Chain Health</span>
            <span className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">⛓</span>
          </div>
          <div className={`text-5xl font-bold ${scoreColor(s.health)}`}>{s.health.toFixed(1)}</div>
          <div className="text-sm text-gray-500">Weighted health index</div>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-3 mb-6">
        {Object.entries(s.categories).map(([name, value]) => <CategoryCard key={name} name={name} value={value} />)}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white rounded-2xl border overflow-hidden">
          <div className="flex justify-between px-6 py-4 border-b">
            <span className="font-bold">💓 Supply Chain Health</span>
            <span className={`text-xs px-3 py-1 rounded-full ${s.health >= 7 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{s.health >= 7 ? "Healthy" : "Moderate"}</span>
          </div>
          <div className="p-6">
            <div className="flex gap-6 mb-5">
              <GaugeCanvas value={s.health} />
              <div>
                <div className={`text-5xl font-bold ${scoreColor(s.health)}`}>{s.health.toFixed(1)}</div>
                <div className="text-sm text-gray-500">Composite Health Index</div>
              </div>
            </div>
            <div className="space-y-3">{s.healthBars.map((bar) => <HealthBar key={bar.label} {...bar} />)}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border overflow-hidden">
          <div className="flex justify-between px-6 py-4 border-b">
            <span className="font-bold">⚠️ Sourcing Risk</span>
            <span className={`text-xs px-3 py-1 rounded-full ${s.riskLevel === "Low" ? "bg-emerald-100" : "bg-amber-100"}`}>{s.riskLevel}</span>
          </div>
          <div className="p-6 space-y-2.5">{s.risks.map((r) => <RiskItem key={r.name} {...r} />)}</div>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-4 mb-4">
        <div className="col-span-3 bg-white rounded-2xl border p-4">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={s.trend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis domain={[0, 10]} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="score" stroke={scoreColor2} strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="col-span-2 bg-white rounded-2xl border p-4">
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="subject" />
              <Radar dataKey="value" stroke={scoreColor2} fill={scoreColor2} fillOpacity={0.12} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-2xl border overflow-hidden">
        <div className="px-6 py-4 border-b">
          <span className="font-bold">📋 Supplier Comparison</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>{["Supplier", "Score", "Dependency", "Health", "Risk Level", "Status"].map(h => <th key={h} className="text-left px-5 py-3">{h}</th>)}</tr>
            </thead>
            <tbody>
              {SUPPLIERS.map((sup, i) => (
                <tr key={i} onClick={() => setSelectedIdx(i)} className={`cursor-pointer ${i === selectedIdx ? "bg-emerald-50" : "hover:bg-emerald-50"}`}>
                  <td className="px-5 py-3.5 font-semibold">{sup.name}</td>
                  <td className="px-5 py-3.5 font-bold">{sup.score.toFixed(1)}</td>
                  <td className="px-5 py-3.5">{sup.dep}%</td>
                  <td className={`px-5 py-3.5 font-bold ${scoreColor(sup.health)}`}>{sup.health.toFixed(1)}</td>
                  <td className="px-5 py-3.5"><span className={`text-xs px-2.5 py-1 rounded ${riskBg[sup.riskLevel.toLowerCase()]}`}>{sup.riskLevel}</span></td>
                  <td className="px-5 py-3.5"><span className={`text-xs px-2.5 py-1 rounded-full ${statusPill[sup.status]}`}>{sup.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;