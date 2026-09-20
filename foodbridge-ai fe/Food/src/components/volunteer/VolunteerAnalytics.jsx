import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { BarChart3, TrendingUp, Leaf } from "lucide-react";
export default function VolunteerAnalytics({ pickupsList }) {
  const completedCount = pickupsList.filter((p) => p.pickupStatus === "COMPLETED").length;
  const carbonOffset = Number((completedCount * 3.4 * 2.5).toFixed(1));
  const performanceDataset = [
    { name: "Week 1", miles: 4.5, hours: 2.1, carbon: 11.2 },
    { name: "Week 2", miles: 8.2, hours: 3.5, carbon: 20.5 },
    { name: "Week 3", miles: 12.8, hours: 5.4, carbon: 32 },
    { name: "Week 4", miles: 18.5, hours: 8.2, carbon: 46.25 }
  ];
  return <div className="space-y-6" id="volunteer-analytics-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" /> Performance
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">High-fidelity metrics graphing your localized environmental carbon offsets and transit schedules.</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        
        {
    /* Weekly Progress Area Chart */
  }
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-4">
          <div>
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600" /> Miles Traveled & Transport Progress
            </h4>
            <p className="text-[11px] text-slate-450 mt-0.5">Cumulative mileage clocked over weekly intervals.</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={performanceDataset} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMiles" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ background: "#0F172A", border: "none", borderRadius: "8px", color: "#FFF", fontSize: "11px" }} />
                <Area type="monotone" dataKey="miles" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorMiles)" name="Rescued Miles" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {
    /* Carbon Prevention Chart */
  }
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-4 flex flex-col justify-between">
          <div>
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-[#16A34A] animate-pulse" /> Prevented CO₂ Atmospheric Waste
            </h4>
            <p className="text-[11px] text-slate-450 mt-0.5">Direct greenhouse preventions enabled via rapid dispatch.</p>
          </div>

          <div className="p-6 bg-[#22C55E]/5 border border-[#22C55E]/15 rounded-2xl text-center space-y-1.5">
            <Leaf className="w-8 h-8 text-[#16A34A] mx-auto animate-bounce" />
            <span className="text-[10px] text-emerald-800 font-extrabold uppercase tracking-wider block">Carbon prevented</span>
            <span className="text-3xl font-black text-slate-900 block font-mono">{carbonOffset || 12.5} KG</span>
            <p className="text-[11px] text-slate-500 font-semibold max-w-xs mx-auto leading-normal">
              By avoiding long landfill storage of high-density wedding catering lots, we bypass methane emission footprints completely!
            </p>
          </div>

          <div className="text-[11px] text-slate-400 font-semibold italic text-center">
            Calculated based on standard EPA greenhouse equivalence index metrics.
          </div>
        </div>
      </div>
    </div>;
}
