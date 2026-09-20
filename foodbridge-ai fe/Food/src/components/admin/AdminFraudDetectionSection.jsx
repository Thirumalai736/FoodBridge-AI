import { useState } from "react";
import {
  ShieldAlert,
  CheckCircle,
  RefreshCw,
  FileImage,
  Copy,
  MapPin,
  KeyRound
} from "lucide-react";
export default function AdminFraudDetectionSection({ alerts, onResolveAlert, onRefresh }) {
  const [filterType, setFilterType] = useState("ALL");
  const [loadingId, setLoadingId] = useState(null);
  const filteredAlerts = alerts.filter((a) => {
    if (filterType === "ALL") return true;
    if (filterType === "IMAGE") return a.type === "IMAGE_SPOOF" || a.title?.includes("Image");
    if (filterType === "DUPLICATE") return a.type === "DUPLICATE_POST" || a.title?.includes("Duplicate");
    if (filterType === "GPS") return a.type === "GPS_SPOOF" || a.title?.includes("GPS");
    if (filterType === "LOGIN") return a.type === "SUSPICIOUS_LOGIN" || a.title?.includes("Login");
    return true;
  });
  const handleResolve = async (id) => {
    setLoadingId(id);
    try {
      await onResolveAlert(id, "RESOLVED");
      onRefresh();
    } catch (e) {
      console.error("Resolve fraud alert error", e);
    } finally {
      setLoadingId(null);
    }
  };
  return <div className="space-y-6" id="admin-fraud-detection-section">
      {
    /* Top Banner */
  }
      <div className="bg-rose-950 text-white p-6 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-rose-800/50">
        <div>
          <h3 className="text-base font-black tracking-tight flex items-center gap-2 text-rose-200">
            <ShieldAlert className="w-5 h-5 text-rose-400" /> Neural AI Fraud & Security Countermeasures
          </h3>
          <p className="text-xs text-rose-200/80 mt-0.5">Real-time deep learning detection for image spoofs, fake GPS telemetry, duplicate claims, and credential stuffing.</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 bg-rose-900/80 border border-rose-700/80 rounded-xl text-xs font-bold text-rose-200 font-mono">
            Active Threat Score: LOW (0.02%)
          </span>
          <button onClick={onRefresh} className="p-2 bg-rose-900/60 hover:bg-rose-800 rounded-xl text-rose-200 transition-all cursor-pointer">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {
    /* Filter Chips */
  }
      <div className="flex flex-wrap items-center gap-2">
        <button
    onClick={() => setFilterType("ALL")}
    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${filterType === "ALL" ? "bg-slate-900 text-white shadow-3xs" : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
  >
          All Security Alerts ({alerts.length})
        </button>
        <button
    onClick={() => setFilterType("IMAGE")}
    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${filterType === "IMAGE" ? "bg-rose-600 text-white shadow-3xs" : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
  >
          <FileImage className="w-3.5 h-3.5" /> Stock / AI Image Detection
        </button>
        <button
    onClick={() => setFilterType("DUPLICATE")}
    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${filterType === "DUPLICATE" ? "bg-amber-600 text-white shadow-3xs" : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
  >
          <Copy className="w-3.5 h-3.5" /> Duplicate Postings
        </button>
        <button
    onClick={() => setFilterType("GPS")}
    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${filterType === "GPS" ? "bg-purple-600 text-white shadow-3xs" : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
  >
          <MapPin className="w-3.5 h-3.5" /> Fake GPS Telemetry
        </button>
        <button
    onClick={() => setFilterType("LOGIN")}
    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${filterType === "LOGIN" ? "bg-blue-600 text-white shadow-3xs" : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"}`}
  >
          <KeyRound className="w-3.5 h-3.5" /> Failed Logins / IP Switches
        </button>
      </div>

      {
    /* Fraud Alerts Feed */
  }
      <div className="grid md:grid-cols-2 gap-4">
        {filteredAlerts.length === 0 ? <div className="col-span-2 bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 space-y-2">
            <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" />
            <h4 className="font-bold text-slate-800 text-sm">No Fraud Anomalies Detected</h4>
            <p className="text-xs text-slate-400">The platform neural fraud detection engine is clean and running securely.</p>
          </div> : filteredAlerts.map((alt) => <div key={alt.id} className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-3 flex flex-col justify-between hover:border-slate-300 transition-all">
              <div className="space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-rose-50 text-rose-600 font-bold">
                      <ShieldAlert className="w-4 h-4" />
                    </span>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-xs">{alt.title}</h4>
                      <span className="text-[10px] text-slate-400 font-mono">{alt.entityType} • ID: #{alt.entityId}</span>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-black uppercase ${alt.status === "OPEN" ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"}`}>
                    {alt.status}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  {alt.description}
                </p>

                <div className="flex flex-wrap justify-between items-center text-[10px] font-mono text-slate-400 pt-1">
                  <span>Confidence: <strong className="text-rose-600 font-bold">{alt.confidenceScore}%</strong></span>
                  <span>Triggered: {new Date(alt.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>

              {alt.status === "OPEN" && <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button
    onClick={() => handleResolve(alt.id)}
    disabled={loadingId === alt.id}
    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl text-xs font-bold transition-all shadow-3xs cursor-pointer flex items-center justify-center gap-1"
  >
                    <CheckCircle className="w-3.5 h-3.5" /> Resolve Threat
                  </button>
                </div>}
            </div>)}
      </div>
    </div>;
}
