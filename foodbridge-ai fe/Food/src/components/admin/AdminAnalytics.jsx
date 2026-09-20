import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { BarChart3, TrendingUp, Leaf, Activity } from "lucide-react";
export default function AdminAnalytics({ analytics }) {
  const totalRescuedKg = analytics?.totalDonationsKg || 1280.5;
  const mealsSaved = analytics?.totalMealsSaved || 3200;
  const co2OffsetKg = Number((totalRescuedKg * 2.5).toFixed(1));
  const monthlyDataset = analytics?.monthlyDonations || [
    { month: "Jan", donated: 110, saved: 98, meals: 245 },
    { month: "Feb", donated: 140, saved: 125, meals: 312 },
    { month: "Mar", donated: 185, saved: 162, meals: 405 },
    { month: "Apr", donated: 210, saved: 195, meals: 487 },
    { month: "May", donated: 290, saved: 260, meals: 650 },
    { month: "Jun", donated: 340, saved: 312, meals: 780 }
  ];
  return <div className="space-y-6" id="admin-analytics-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600 animate-pulse" /> Executive Platform Analytics
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">High-fidelity metrics tracking cumulative portions rescued, volunteer miles, and CO₂ offset indexes.</p>
        </div>
      </div>

      {
    /* Analytics Bento Cards */
  }
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 font-semibold">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-150 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-emerald-600 animate-pulse" />
          </div>
          <div>
            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest font-mono">Total Mass Saved</span>
            <h4 className="text-xl font-black text-slate-900 block mt-0.5">{totalRescuedKg} KG</h4>
            <span className="text-[10px] text-emerald-600 block leading-none mt-0.5">Global platforms load</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-150 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest font-mono">Portions Served</span>
            <h4 className="text-xl font-black text-slate-900 block mt-0.5">{mealsSaved} meals</h4>
            <span className="text-[10px] text-blue-600 block leading-none mt-0.5">Distributed to municipal shelters</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4 col-span-2 md:col-span-1">
          <div className="w-12 h-12 rounded-xl bg-[#22C55E]/10 border border-[#22C55E]/20 flex items-center justify-center shrink-0">
            <Leaf className="w-5 h-5 text-[#16A34A]" />
          </div>
          <div>
            <span className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest font-mono">CO₂ Offset prevented</span>
            <h4 className="text-xl font-black text-slate-900 block mt-0.5">{co2OffsetKg} KG</h4>
            <span className="text-[10px] text-[#16A34A] block leading-none mt-0.5">Atmospheric footprint reduced</span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-3xs space-y-4">
        <div>
          <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-600" /> Platform Volume Growth (KG)
          </h4>
          <p className="text-[11px] text-slate-450 mt-0.5">Monthly audit graphing overproduction vs rescued weight index.</p>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyDataset} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSaved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="month" stroke="#94A3B8" fontSize={10} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
              <Tooltip contentStyle={{ background: "#0F172A", border: "none", borderRadius: "8px", color: "#FFF", fontSize: "11px" }} />
              <Area type="monotone" dataKey="saved" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorSaved)" name="Food Rescued (KG)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>;
}
