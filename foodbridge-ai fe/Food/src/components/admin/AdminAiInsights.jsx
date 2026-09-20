import { Sparkles, ShieldCheck, Activity } from "lucide-react";
import { ResponsiveContainer, BarChart as ReBarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
export default function AdminAiInsights() {
  const modelMetrics = [
    { label: "Quantity Unit Classifier Acc", score: "99.2%", status: "OPTIMIZED" },
    { label: "Route Congestion Matrix Acc", score: "97.4%", status: "OPTIMIZED" },
    { label: "Expiry Forecast Precision", score: "96.8%", status: "CALIBRATED" },
    { label: "Depot Load Match Optimizer", score: "98.5%", status: "OPTIMIZED" }
  ];
  const accuracyData = [
    { name: "Unit Classifier", accuracy: 99.2 },
    { name: "Route Congestion", accuracy: 97.4 },
    { name: "Expiry Forecast", accuracy: 96.8 },
    { name: "Depot Optimizer", accuracy: 98.5 }
  ];
  return <div className="space-y-6" id="admin-ai-insights-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600 animate-pulse" /> Platform AI Diagnostics
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Audit classifier accuracy, coordinate neural network dispatch metrics, and monitor model calibration logs.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {
    /* Model summary bar chart */
  }
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs lg:col-span-8 space-y-4">
          <div>
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-600" /> Neural Classifier Accuracy (%)
            </h4>
            <p className="text-[11px] text-slate-450 mt-0.5">Accuracy scores mapped across localized predictive models.</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ReBarChart data={accuracyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} domain={[90, 100]} />
                <Tooltip contentStyle={{ background: "#0F172A", border: "none", borderRadius: "8px", color: "#FFF", fontSize: "11px" }} />
                <Bar dataKey="accuracy" fill="#10B981" radius={[4, 4, 0, 0]} name="Accuracy (%)" />
              </ReBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {
    /* Model telemetry parameters */
  }
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs lg:col-span-4 space-y-4">
          <div>
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 animate-pulse" /> Model Integrity Telemetry
            </h4>
            <p className="text-[11px] text-slate-450 mt-0.5">Real-time status of deep learning classifiers.</p>
          </div>

          <div className="divide-y divide-slate-100 font-semibold text-xs text-slate-700">
            {modelMetrics.map((m) => <div key={m.label} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                <div>
                  <span className="font-bold text-slate-900 block">{m.label}</span>
                  <span className="text-[9px] text-slate-400 font-mono">Precision score</span>
                </div>
                <div className="text-right">
                  <span className="font-black text-xs text-emerald-600 block">{m.score}</span>
                  <span className="text-[9px] text-emerald-500 font-bold uppercase font-mono">{m.status}</span>
                </div>
              </div>)}
          </div>
        </div>
      </div>
    </div>;
}
