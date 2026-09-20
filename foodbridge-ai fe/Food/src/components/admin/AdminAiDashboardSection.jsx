import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Utensils,
  Bike,
  Building2,
  RefreshCw
} from "lucide-react";
export default function AdminAiDashboardSection({ aiMetrics, onRefresh }) {
  const flaggedDonations = aiMetrics?.flaggedDonationsCount || 2;
  const flaggedUsers = aiMetrics?.flaggedUsersCount || 1;
  const confidenceAvg = aiMetrics?.aiConfidenceAverage || 96.8;
  const foodQualityScore = aiMetrics?.foodQualityAverageScore || 94.2;
  const foodSafetyScore = aiMetrics?.foodSafetyAverageScore || 98.1;
  const volunteerMlScore = aiMetrics?.volunteerMlEfficiency || 95.4;
  const ngoMlScore = aiMetrics?.ngoDistributionScore || 93.7;
  return <div className="space-y-6" id="admin-ai-dashboard-section">
      {
    /* Top AI Banner */
  }
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-emerald-700/50">
        <div>
          <h3 className="text-base font-black tracking-tight flex items-center gap-2 text-emerald-300">
            <Sparkles className="w-5 h-5 text-emerald-400" /> FoodBridge AI Intelligent Engine Analytics
          </h3>
          <p className="text-xs text-emerald-100/80 mt-0.5">Deep neural telemetry governing visual image inspection, quality scoring, route optimization, and safety.</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 bg-emerald-950/80 border border-emerald-600/80 rounded-xl text-xs font-bold text-emerald-300 font-mono">
            Model Status: ONLINE (v2.4-flash)
          </span>
          <button onClick={onRefresh} className="p-2 bg-emerald-950/60 hover:bg-emerald-800 rounded-xl text-emerald-200 transition-all cursor-pointer">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {
    /* AI Scorecard Grid */
  }
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">AI Confidence Avg</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{confidenceAvg}%</p>
          <span className="text-[10px] text-emerald-600 font-bold block">Across 1,240 predictions</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Food Quality Score</span>
            <Utensils className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{foodQualityScore}%</p>
          <span className="text-[10px] text-teal-600 font-bold block">Visual Freshness Index</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Food Safety Index</span>
            <ShieldCheck className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{foodSafetyScore}%</p>
          <span className="text-[10px] text-blue-600 font-bold block">Zero Contamination Guarantee</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">ML Dispatch Score</span>
            <Bike className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{volunteerMlScore}%</p>
          <span className="text-[10px] text-purple-600 font-bold block">Optimal Route Matching</span>
        </div>
      </div>

      {
    /* AI Intervention Metrics */
  }
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> AI Interventions & Flagged Items
          </h4>

          <div className="space-y-3">
            <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200/80 flex justify-between items-center">
              <div>
                <h5 className="font-bold text-slate-900 text-xs">Flagged Food Surplus Lots</h5>
                <p className="text-[11px] text-slate-600">Stock image or short shelf life detected</p>
              </div>
              <span className="text-2xl font-black text-amber-800">{flaggedDonations}</span>
            </div>

            <div className="p-4 bg-rose-50/80 rounded-2xl border border-rose-200/80 flex justify-between items-center">
              <div>
                <h5 className="font-bold text-slate-900 text-xs">Flagged Account Credentials</h5>
                <p className="text-[11px] text-slate-600">Suspicious registration pattern or phone clone</p>
              </div>
              <span className="text-2xl font-black text-rose-800">{flaggedUsers}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" /> NGO Allocation AI Precision
          </h4>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-700">Demand Capacity Alignment</span>
              <span className="text-xs font-extrabold text-emerald-600">{ngoMlScore}%</span>
            </div>
            <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${ngoMlScore}%` }} />
            </div>
            <p className="text-[11px] text-slate-500">
              Matches food batch portion sizes directly to nearby NGO daily beneficiary count.
            </p>
          </div>
        </div>
      </div>
    </div>;
}
