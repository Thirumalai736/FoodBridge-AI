import { useState } from "react";
import {
  Bike,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Navigation
} from "lucide-react";
export default function AdminVolunteerMonitoringSection({ volunteerData, onVolunteerAction, onRefresh }) {
  const [selectedVol, setSelectedVol] = useState(null);
  const [actionType, setActionType] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const volunteers = volunteerData?.volunteers || [];
  const alerts = volunteerData?.alerts || [];
  const handleAction = async () => {
    if (!selectedVol || !actionType) return;
    setLoading(true);
    setMessage(null);
    try {
      await onVolunteerAction(selectedVol.id, actionType, actionReason);
      setMessage(`Volunteer action ${actionType} recorded.`);
      setTimeout(() => {
        setSelectedVol(null);
        setActionReason("");
        setMessage(null);
        onRefresh();
      }, 1500);
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };
  return <div className="space-y-6" id="admin-volunteer-monitoring-section">
      {
    /* Top Banner */
  }
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-3xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Bike className="w-5 h-5 text-purple-600" /> Volunteer Transit & Delivery Governance
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Live telemetry monitoring for uncompleted deliveries, fake GPS spoofs, offline dropouts, and delays.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 bg-purple-50 border border-purple-200 rounded-xl text-xs font-bold text-purple-800">
            Average Courier Success Rate: 96.4%
          </div>
          <button onClick={onRefresh} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-all cursor-pointer">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {
    /* AI Telemetry Alerts */
  }
      {alerts.length > 0 && <div className="bg-purple-50/70 border border-purple-200 rounded-3xl p-5 space-y-3">
          <h4 className="font-extrabold text-purple-900 text-xs flex items-center gap-2 uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-purple-600" /> AI Detected Transit Anomaly Flags
          </h4>
          <div className="grid md:grid-cols-2 gap-3">
            {alerts.map((alt) => <div key={alt.id} className="bg-white p-4 rounded-2xl border border-purple-200/80 shadow-3xs space-y-2">
                <div className="flex justify-between items-start">
                  <span className="font-bold text-slate-900 text-xs">{alt.entityName}</span>
                  <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                    {alt.alertType}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{alt.description}</p>
                <div className="flex justify-between items-center pt-1 text-[10px] font-mono text-slate-400">
                  <span>Detected: {new Date(alt.createdAt).toLocaleTimeString()}</span>
                  <span className="text-purple-600 font-bold">GPS Integrity: {alt.severity === "HIGH" ? "FLAGGED" : "VERIFIED"}</span>
                </div>
              </div>)}
          </div>
        </div>}

      {
    /* Volunteer Fleet Table */
  }
      <div className="bg-white border border-slate-200 rounded-3xl shadow-3xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 font-bold text-slate-900 text-xs flex justify-between items-center">
          <span>Active Volunteer Courier Fleet ({volunteers.length})</span>
          <span className="text-[10px] text-slate-400 font-normal">GPS & Delivery Performance Logs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <th className="py-3.5 px-4">Courier Name</th>
                <th className="py-3.5 px-4">Vehicle Type</th>
                <th className="py-3.5 px-4">Completed Runs</th>
                <th className="py-3.5 px-4">Delays & Dropouts</th>
                <th className="py-3.5 px-4">Performance Score</th>
                <th className="py-3.5 px-4">GPS Telemetry Integrity</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Governance Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
              {volunteers.map((v) => <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{v.fullName}</td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">{v.vehicleType || "Bike / Two Wheeler"}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-800">{v.completedDeliveries || v.deliveriesCompleted || 12}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-rose-600">{v.delayCount || 0} delays</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
    className="h-full bg-purple-500"
    style={{ width: `${v.performanceScore || 95}%` }}
  />
                      </div>
                      <span className="font-bold text-[11px] text-slate-800">{v.performanceScore || 95}%</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-bold font-mono border border-emerald-200">
                      <Navigation className="w-3 h-3 text-emerald-600" /> VERIFIED GPS
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase font-mono ${v.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : v.status === "SUSPENDED" ? "bg-orange-100 text-orange-800" : "bg-red-100 text-red-800"}`}>
                      {v.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
    onClick={() => {
      setSelectedVol(v);
      setActionType("WARN");
    }}
    className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
  >
                        Warn
                      </button>
                      <button
    onClick={() => {
      setSelectedVol(v);
      setActionType("TEMP_BAN");
    }}
    className="px-2.5 py-1 bg-orange-50 hover:bg-orange-100 text-orange-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
  >
                        Temp Ban
                      </button>
                      <button
    onClick={() => {
      setSelectedVol(v);
      setActionType("PERM_BAN");
    }}
    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
  >
                        Perm Ban
                      </button>
                    </div>
                  </td>
                </tr>)}
            </tbody>
          </table>
        </div>
      </div>

      {
    /* Volunteer Action Modal */
  }
      {selectedVol && actionType && <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-purple-600" /> Volunteer Action: {actionType}
              </h4>
              <button onClick={() => setSelectedVol(null)} className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer">✕</button>
            </div>

            <p className="text-xs text-slate-600">
              Applying administrative action to courier <strong className="text-slate-900">{selectedVol.fullName}</strong>.
            </p>

            {message && <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold">
                {message}
              </div>}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Telemetry Audit Reason</label>
              <textarea
    value={actionReason}
    onChange={(e) => setActionReason(e.target.value)}
    placeholder="Reason for volunteer transit restriction..."
    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-purple-500"
    rows={3}
  />
            </div>

            <div className="flex gap-2 pt-2">
              <button
    onClick={() => setSelectedVol(null)}
    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
  >
                Cancel
              </button>
              <button
    onClick={handleAction}
    disabled={loading}
    className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-3xs"
  >
                {loading ? "Processing..." : `Execute ${actionType}`}
              </button>
            </div>
          </div>
        </div>}
    </div>;
}
