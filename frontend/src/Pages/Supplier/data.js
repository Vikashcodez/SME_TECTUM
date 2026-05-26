export const MASTER_SUPPLIERS_INIT = [
  { id: 1, name: "Apex Materials Inc.", gstin: "27AADCA1234F1ZP", contact: "Rahul Sharma", phone: "+91 98112 34567", email: "rahul@apexmaterials.com", address: "42 Industrial Estate, Sector 12", city: "Mumbai", state: "Maharashtra", country: "India", created: "10 Jan 2026" },
  { id: 2, name: "GreenPath Logistics", gstin: "29BBDCB5678G2ZQ", contact: "Priya Nair", phone: "+91 98451 67890", email: "priya@greenpath.in", address: "88 Logistics Park, Whitefield", city: "Bengaluru", state: "Karnataka", country: "India", created: "15 Jan 2026" },
  { id: 3, name: "TechForge Components", gstin: "24AADCT9012H3ZR", contact: "Amit Patel", phone: "+91 97123 45678", email: "amit@techforge.com", address: "15 GIDC Industrial Area", city: "Ahmedabad", state: "Gujarat", country: "India", created: "22 Feb 2026" },
  { id: 4, name: "NovaChem Supplies", gstin: "33AABCN3456I4ZS", contact: "Deepa Krishnan", phone: "+91 98765 12345", email: "deepa@novachem.com", address: "7 Chem Park, T Nagar", city: "Chennai", state: "Tamil Nadu", country: "India", created: "08 Mar 2026" },
  { id: 5, name: "Ironclad Metals Ltd.", gstin: "06AABDI7890J5ZT", contact: "Vikram Singh", phone: "+91 96543 21098", email: "vikram@ironclad.in", address: "23 Metal Hub, RIICO", city: "Jaipur", state: "Rajasthan", country: "India", created: "14 Apr 2026" },
];

export const SUPPLIERS = [
  {
    name: "Apex Materials Inc.", score: 7.9, dep: 23, health: 7.9, scoreDelta: 0.4,
    categories: { Sourcing: 8.2, Safety: 7.8, Operational: 8.5, Service: 6.9, Financial: 8.8, Stability: 7.1 },
    healthBars: [{ label: "Lead Time", value: 8.5, color: "green" }, { label: "Quality", value: 9.0, color: "green" }, { label: "Delivery", value: 7.2, color: "amber" }, { label: "Resilience", value: 6.8, color: "green" }],
    risks: [{ name: "Geographic Concentration", desc: "Single-region dependency: 34%", level: "low" }, { name: "Raw Material Availability", desc: "Critical material lead time: 18 days", level: "medium" }, { name: "Regulatory Compliance", desc: "All certifications current", level: "low" }, { name: "Sub-supplier Visibility", desc: "Tier-2 visibility: 62% mapped", level: "medium" }, { name: "Transportation Disruption", desc: "Alternate routes available: 3", level: "low" }],
    trend: [{ month: "Dec 25", score: 6.8 }, { month: "Jan 26", score: 7.1 }, { month: "Feb 26", score: 7.4 }, { month: "Mar 26", score: 7.2 }, { month: "Apr 26", score: 7.5 }, { month: "May 26", score: 7.9 }],
    riskLevel: "Moderate", status: "Excellent",
  },
  {
    name: "GreenPath Logistics", score: 8.4, dep: 15, health: 8.6, scoreDelta: 0.6,
    categories: { Sourcing: 9.0, Safety: 8.5, Operational: 8.8, Service: 7.9, Financial: 9.1, Stability: 8.3 },
    healthBars: [{ label: "Lead Time", value: 9.2, color: "green" }, { label: "Quality", value: 8.8, color: "green" }, { label: "Delivery", value: 8.5, color: "green" }, { label: "Resilience", value: 7.9, color: "green" }],
    risks: [{ name: "Geographic Concentration", desc: "Multi-region: well distributed", level: "low" }, { name: "Raw Material Availability", desc: "Stable supply, 8-day lead time", level: "low" }, { name: "Regulatory Compliance", desc: "Exceeds compliance standards", level: "low" }, { name: "Sub-supplier Visibility", desc: "Tier-2 visibility: 89% mapped", level: "low" }, { name: "Transportation Disruption", desc: "Alternate routes available: 6", level: "low" }],
    trend: [{ month: "Dec 25", score: 7.6 }, { month: "Jan 26", score: 7.8 }, { month: "Feb 26", score: 8.0 }, { month: "Mar 26", score: 8.1 }, { month: "Apr 26", score: 8.3 }, { month: "May 26", score: 8.4 }],
    riskLevel: "Low", status: "Excellent",
  },
  {
    name: "TechForge Components", score: 6.2, dep: 41, health: 5.8, scoreDelta: -0.3,
    categories: { Sourcing: 5.8, Safety: 6.5, Operational: 7.0, Service: 5.2, Financial: 6.8, Stability: 5.5 },
    healthBars: [{ label: "Lead Time", value: 5.5, color: "amber" }, { label: "Quality", value: 7.0, color: "green" }, { label: "Delivery", value: 4.8, color: "red" }, { label: "Resilience", value: 5.2, color: "amber" }],
    risks: [{ name: "Geographic Concentration", desc: "Single-region dependency: 78%", level: "high" }, { name: "Raw Material Availability", desc: "Critical material lead time: 32 days", level: "high" }, { name: "Regulatory Compliance", desc: "1 certification pending renewal", level: "medium" }, { name: "Sub-supplier Visibility", desc: "Tier-2 visibility: 28% mapped", level: "high" }, { name: "Transportation Disruption", desc: "Alternate routes available: 1", level: "medium" }],
    trend: [{ month: "Dec 25", score: 7.1 }, { month: "Jan 26", score: 6.8 }, { month: "Feb 26", score: 6.5 }, { month: "Mar 26", score: 6.4 }, { month: "Apr 26", score: 6.5 }, { month: "May 26", score: 6.2 }],
    riskLevel: "High", status: "Moderate",
  },
  {
    name: "NovaChem Supplies", score: 7.1, dep: 28, health: 7.0, scoreDelta: 0.1,
    categories: { Sourcing: 7.5, Safety: 7.2, Operational: 7.8, Service: 6.5, Financial: 7.0, Stability: 6.8 },
    healthBars: [{ label: "Lead Time", value: 7.2, color: "green" }, { label: "Quality", value: 7.5, color: "green" }, { label: "Delivery", value: 6.8, color: "amber" }, { label: "Resilience", value: 6.5, color: "amber" }],
    risks: [{ name: "Geographic Concentration", desc: "Single-region dependency: 52%", level: "medium" }, { name: "Raw Material Availability", desc: "Critical material lead time: 21 days", level: "medium" }, { name: "Regulatory Compliance", desc: "All certifications current", level: "low" }, { name: "Sub-supplier Visibility", desc: "Tier-2 visibility: 55% mapped", level: "medium" }, { name: "Transportation Disruption", desc: "Alternate routes available: 2", level: "low" }],
    trend: [{ month: "Dec 25", score: 6.5 }, { month: "Jan 26", score: 6.8 }, { month: "Feb 26", score: 6.9 }, { month: "Mar 26", score: 7.0 }, { month: "Apr 26", score: 7.0 }, { month: "May 26", score: 7.1 }],
    riskLevel: "Moderate", status: "Good",
  },
  {
    name: "Ironclad Metals Ltd.", score: 5.4, dep: 56, health: 4.9, scoreDelta: -0.8,
    categories: { Sourcing: 4.8, Safety: 5.5, Operational: 6.0, Service: 4.2, Financial: 5.8, Stability: 5.0 },
    healthBars: [{ label: "Lead Time", value: 4.5, color: "red" }, { label: "Quality", value: 6.0, color: "amber" }, { label: "Delivery", value: 3.8, color: "red" }, { label: "Resilience", value: 4.2, color: "red" }],
    risks: [{ name: "Geographic Concentration", desc: "Single-region dependency: 89%", level: "high" }, { name: "Raw Material Availability", desc: "Critical material lead time: 45 days", level: "high" }, { name: "Regulatory Compliance", desc: "2 certifications expired", level: "high" }, { name: "Sub-supplier Visibility", desc: "Tier-2 visibility: 12% mapped", level: "high" }, { name: "Transportation Disruption", desc: "No alternate routes available", level: "high" }],
    trend: [{ month: "Dec 25", score: 6.8 }, { month: "Jan 26", score: 6.4 }, { month: "Feb 26", score: 6.0 }, { month: "Mar 26", score: 5.8 }, { month: "Apr 26", score: 5.6 }, { month: "May 26", score: 5.4 }],
    riskLevel: "High", status: "Poor",
  },
];

export const scoreColor = (v) => v >= 7 ? "text-emerald-600" : v >= 5 ? "text-amber-500" : "text-red-500";
export const riskBg = { low: "bg-emerald-100 text-emerald-700", medium: "bg-amber-100 text-amber-700", high: "bg-red-100 text-red-600" };
export const riskDot = { low: "bg-emerald-500", medium: "bg-amber-500", high: "bg-red-500" };
export const statusPill = { Excellent: "bg-emerald-100 text-emerald-700", Good: "bg-teal-100 text-teal-700", Moderate: "bg-amber-100 text-amber-700", Poor: "bg-red-100 text-red-600" };
export const healthBarColor = { green: "bg-emerald-500", amber: "bg-amber-400", red: "bg-red-500" };
export const CATEGORY_ICONS = { Sourcing: "🔍", Safety: "🛡️", Operational: "⚙️", Service: "🎧", Financial: "💰", Stability: "🏛️" };