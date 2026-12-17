import { useState, useEffect } from "react";
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Utensils,
  Bike,
  Building2,
  RefreshCw,
  Cpu
} from "lucide-react";
import { api } from "../../services/api";

export default function AdminAiDashboardSection({ aiMetrics, onRefresh }) {
  const [modelMetrics, setModelMetrics] = useState(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  const fetchModelMetrics = () => {
    setLoadingMetrics(true);
    api.predictions.getMetrics()
      .then((data) => {
        if (data) setModelMetrics(data);
      })
      .catch((err) => console.warn("Could not load real model metrics:", err))
      .finally(() => setLoadingMetrics(false));
  };

  useEffect(() => {
    fetchModelMetrics();
  }, []);

  const handleRefreshAll = () => {
    fetchModelMetrics();
    if (onRefresh) onRefresh();
  };

  const flaggedDonations = aiMetrics?.flaggedDonationsCount || 0;
  const flaggedUsers = aiMetrics?.flaggedUsersCount || 0;
  const modelVersion = modelMetrics?.modelVersion || "SMILE_RIDGE_REGRESSION_V1";
  const metricsType = modelMetrics?.metricsType || (modelMetrics?.modelStatus === "DEMO_BOOTSTRAP" ? "DEMO_METRICS" : null);
  const rSquared = modelMetrics?.rSquared != null ? `${Math.round(modelMetrics.rSquared * 1000) / 10}%` : "Pending Data";
  const maeKg = modelMetrics?.maeKg != null ? `${modelMetrics.maeKg} kg` : "Pending Data";
  const rmseKg = modelMetrics?.rmseKg != null ? `${modelMetrics.rmseKg} kg` : "Pending Data";
  const sampleSize = modelMetrics?.trainingSampleSize ?? 0;

  return (
    <div className="space-y-6" id="admin-ai-dashboard-section">
      {/* Top AI Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-emerald-700/50">
        <div>
          <h3 className="text-base font-black tracking-tight flex items-center gap-2 text-emerald-300">
            <Sparkles className="w-5 h-5 text-emerald-400" /> FoodBridge Surplus ML & Analytics Engine
          </h3>
          <p className="text-xs text-emerald-100/80 mt-0.5">
            Server-side regression model evaluating surplus leftover quantities, safe transit routing, and food inspection protocols.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 bg-emerald-950/80 border border-emerald-600/80 rounded-xl text-xs font-bold text-emerald-300 font-mono flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-emerald-400" />
            Active Model: {modelVersion}
          </span>
          <button
            onClick={handleRefreshAll}
            disabled={loadingMetrics}
            className="p-2 bg-emerald-950/60 hover:bg-emerald-800 rounded-xl text-emerald-200 transition-all cursor-pointer disabled:opacity-50"
            title="Refresh ML metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loadingMetrics ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* AI Scorecard Grid - Honest Verified Metrics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Model Fit (R²)</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{rSquared}</p>
          <span className="text-[10px] text-emerald-600 font-bold block">
            {metricsType ? `[${metricsType}] ` : ""}Trained on {sampleSize} {metricsType === "DEMO_METRICS" ? "synthetic baseline" : "empirical"} records
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Mean Abs Error (MAE)</span>
            <Utensils className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{maeKg}</p>
          <span className="text-[10px] text-teal-600 font-bold block">Average Surplus Variance</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Root Mean Sq Err (RMSE)</span>
            <ShieldCheck className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-3xl font-black text-slate-900">{rmseKg}</p>
          <span className="text-[10px] text-blue-600 font-bold block">Residual Standard Deviation</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Safety Protocol</span>
            <Bike className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">RULE_BASED</p>
          <span className="text-[10px] text-purple-600 font-bold block">Inspected Handover Verification</span>
        </div>
      </div>

      {/* AI Intervention Metrics */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> Safety Interventions & Review Queue
          </h4>

          <div className="space-y-3">
            <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200/80 flex justify-between items-center">
              <div>
                <h5 className="font-bold text-slate-900 text-xs">Flagged Food Surplus Lots</h5>
                <p className="text-[11px] text-slate-600">Danger-zone temperature or critical review needed</p>
              </div>
              <span className="text-2xl font-black text-amber-800">{flaggedDonations}</span>
            </div>

            <div className="p-4 bg-rose-50/80 rounded-2xl border border-rose-200/80 flex justify-between items-center">
              <div>
                <h5 className="font-bold text-slate-900 text-xs">Flagged User Accounts</h5>
                <p className="text-[11px] text-slate-600">Pending administrative verification or review</p>
              </div>
              <span className="text-2xl font-black text-rose-800">{flaggedUsers}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" /> Model Features & Coefficients
          </h4>

          <div className="space-y-2 font-mono text-xs">
            {modelMetrics?.featureCoefficients ? (
              Object.entries(modelMetrics.featureCoefficients).map(([k, v]) => (
                <div key={k} className="flex justify-between py-1 border-b border-slate-100 text-[11px]">
                  <span className="text-slate-600">{k}</span>
                  <span className="font-bold text-slate-900">{typeof v === "number" ? v.toFixed(3) : v}</span>
                </div>
              ))
            ) : (
              <div className="text-xs text-slate-400 py-4 text-center font-sans">
                Features: quantityPreparedKg, guestCount, eventType (Wedding/Corporate/Fest), mealType, isWeekend
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
