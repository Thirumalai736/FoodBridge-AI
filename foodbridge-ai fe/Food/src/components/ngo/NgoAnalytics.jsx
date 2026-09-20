import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { BarChart3, TrendingUp, Leaf, Activity } from "lucide-react";
export default function NgoAnalytics({ myPickups }) {
  const totalRescues = myPickups.filter((p) => p.pickupStatus === "COMPLETED").length;
  const activeRescues = myPickups.filter((p) => p.pickupStatus !== "COMPLETED").length;
  const mealsSaved = totalRescues * 45 + activeRescues * 12;
  const weightRescuedKg = totalRescues * 18.5 + activeRescues * 5;
  const co2OffsetKg = Number((weightRescuedKg * 2.5).toFixed(1));
  const trendData = [
    { name: "Jan", donated: 110, saved: 85, meals: 210 },
    { name: "Feb", donated: 140, saved: 120, meals: 300 },
    { name: "Mar", donated: 185, saved: 155, meals: 380 },
    { name: "Apr", donated: 220, saved: 190, meals: 475 },
    { name: "May", donated: 290, saved: 260, meals: 650 },
    { name: "Jun", donated: 340, saved: 310, meals: 775 }
  ];
  const categoryDistribution = [
    { name: "Vegetarian Meals", value: 45 },
    { name: "Non-Veg Meals", value: 20 },
    { name: "Bakery", value: 15 },
    { name: "Groceries", value: 12 },
    { name: "Raw Grains", value: 8 }
  ];
  const COLORS = ["#10B981", "#EF4444", "#F59E0B", "#3B82F6", "#8B5CF6"];
  return <div className="space-y-6" id="ngo-analytics-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" /> NGO Performance
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">High-fidelity visualization tracking carbon prevention, portions served, and rescue efficiency metrics.</p>
        </div>
      </div>

      {
    /* Analytics Bento Grid */
  }
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-150 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-emerald-600 animate-pulse" />
          </div>
          <div>
            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest font-mono">Total Food Rescued</span>
            <h4 className="text-xl font-black text-slate-900 block mt-0.5">{weightRescuedKg || 120.5} KG</h4>
            <span className="text-[10px] text-emerald-600 font-semibold block leading-tight mt-0.5">▲ 14.5% vs last month</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-150 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest font-mono">Meals Distributed</span>
            <h4 className="text-xl font-black text-slate-900 block mt-0.5">{mealsSaved || 301} portions</h4>
            <span className="text-[10px] text-blue-600 font-semibold block leading-tight mt-0.5">Active food bank coverage</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4 col-span-2 md:col-span-1">
          <div className="w-12 h-12 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/20 flex items-center justify-center shrink-0">
            <Leaf className="w-5 h-5 text-[#16A34A]" />
          </div>
          <div>
            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest font-mono">CO₂ Waste Prevented</span>
            <h4 className="text-xl font-black text-slate-900 block mt-0.5">{co2OffsetKg || 301.2} KG</h4>
            <span className="text-[10px] text-[#16A34A] font-semibold block leading-tight mt-0.5">Zero-emission rescue routes</span>
          </div>
        </div>
      </div>

      {
    /* Dynamic Recharts Grid */
  }
      <div className="grid lg:grid-cols-12 gap-6">
        {
    /* Trend Area Chart */
  }
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs lg:col-span-8">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900">Rescue Portions Over Time</h4>
              <p className="text-[11px] text-slate-450 mt-0.5">Monthly summary showing volume trend of meals saved.</p>
            </div>
            <span className="bg-slate-50 border border-slate-150 text-slate-500 font-mono text-[9px] font-bold px-2 py-0.5 rounded uppercase">
              2026 Season
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSaved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ background: "#0F172A", border: "none", borderRadius: "8px", color: "#FFF", fontSize: "11px" }} />
                <Area type="monotone" dataKey="saved" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorSaved)" name="Food Saved (KG)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {
    /* Category breakdown Pie Chart */
  }
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs lg:col-span-4 flex flex-col justify-between">
          <div>
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900">Food Type Breakdown</h4>
            <p className="text-[11px] text-slate-450 mt-0.5">Distribution of rescued food categories.</p>
          </div>

          <div className="h-44 my-4 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
    data={categoryDistribution}
    cx="50%"
    cy="50%"
    innerRadius={50}
    outerRadius={70}
    paddingAngle={3}
    dataKey="value"
  >
                  {categoryDistribution.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(value) => `${value}%`} contentStyle={{ background: "#0F172A", border: "none", borderRadius: "8px", color: "#FFF", fontSize: "11px" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute text-center">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase font-mono tracking-wider block">Portions</span>
              <span className="text-xl font-black text-slate-900 block leading-none mt-0.5">{totalRescues} lots</span>
            </div>
          </div>

          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {categoryDistribution.map((entry, idx) => <div key={entry.name} className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span>{entry.name}</span>
                </div>
                <span className="font-mono text-slate-800">{entry.value}%</span>
              </div>)}
          </div>
        </div>
      </div>
    </div>;
}
