import { useState } from "react";
import {
  HeartHandshake,
  AlertTriangle,
  AlertCircle,
  RefreshCw
} from "lucide-react";
export default function AdminDonorMonitoringSection({ donorData, onDonorAction, onRefresh }) {
  const [selectedDonor, setSelectedDonor] = useState(null);
  const [actionType, setActionType] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const donors = donorData?.donors || [];
  const alerts = donorData?.alerts || [];
  const handleAction = async () => {
    if (!selectedDonor || !actionType) return;
    setLoading(true);
    setMessage(null);
    try {
      await onDonorAction(selectedDonor.id, actionType, actionReason);
      setMessage(`Donor action ${actionType} executed successfully.`);
      setTimeout(() => {
        setSelectedDonor(null);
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
  return <div className="space-y-6" id="admin-donor-monitoring-section">
      {
    /* Top Banner & Summary */
  }
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-3xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-emerald-600" /> Donor Quality & Integrity Control
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Automated AI detection for food safety, expiry risk, false info, and donor trust scores.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800">
            Average Quality Score: 94.2%
          </div>
          <button
    onClick={onRefresh}
    className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-all cursor-pointer"
  >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {
    /* AI Quality Alerts Panel */
  }
      {alerts.length > 0 && <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-5 space-y-3">
          <h4 className="font-extrabold text-amber-900 text-xs flex items-center gap-2 uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> AI Detected Quality & Safety Warnings
          </h4>
          <div className="grid md:grid-cols-2 gap-3">
            {alerts.map((alt) => <div key={alt.id} className="bg-white p-4 rounded-2xl border border-amber-200/80 shadow-3xs space-y-2">
                <div className="flex justify-between items-start">
                  <span className="font-bold text-slate-900 text-xs">{alt.entityName}</span>
                  <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                    {alt.alertType}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{alt.description}</p>
                <div className="flex justify-between items-center pt-1 text-[10px] font-mono text-slate-400">
                  <span>Detected: {new Date(alt.createdAt).toLocaleTimeString()}</span>
                  <span className="text-rose-600 font-bold">Severity: {alt.severity}</span>
                </div>
              </div>)}
          </div>
        </div>}

      {
    /* Donor Monitoring Table */
  }
      <div className="bg-white border border-slate-200 rounded-3xl shadow-3xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 font-bold text-slate-900 text-xs flex justify-between items-center">
          <span>Registered Food Donors ({donors.length})</span>
          <span className="text-[10px] text-slate-400 font-normal">Real-Time Inspection & Audit</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <th className="py-3.5 px-4">Organization Name</th>
                <th className="py-3.5 px-4">Contact Person</th>
                <th className="py-3.5 px-4">Total Lots</th>
                <th className="py-3.5 px-4">Completed</th>
                <th className="py-3.5 px-4">Rejected / Expired</th>
                <th className="py-3.5 px-4">Food Quality Score</th>
                <th className="py-3.5 px-4">Trust Score</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4 text-center">Governance Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
              {donors.map((d) => <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{d.organizationName}</td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-800">{d.contactPerson || d.username}</p>
                    <span className="text-[10px] text-slate-400 font-mono">{d.email}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-800">{d.totalDonations}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-emerald-600">{d.completedDonations}</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-rose-600">{d.rejectedDonations}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
    className={`h-full ${d.foodQualityScore > 90 ? "bg-emerald-500" : d.foodQualityScore > 75 ? "bg-amber-500" : "bg-rose-500"}`}
    style={{ width: `${d.foodQualityScore}%` }}
  />
                      </div>
                      <span className="font-bold text-[11px] text-slate-800">{d.foodQualityScore}%</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${d.trustScore >= 90 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {d.trustScore}/100
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase font-mono ${d.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : d.status === "SUSPENDED" ? "bg-orange-100 text-orange-800" : "bg-red-100 text-red-800"}`}>
                      {d.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
    onClick={() => {
      setSelectedDonor(d);
      setActionType("WARN");
    }}
    className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
  >
                        Warn
                      </button>
                      <button
    onClick={() => {
      setSelectedDonor(d);
      setActionType("SUSPEND");
    }}
    className="px-2.5 py-1 bg-orange-50 hover:bg-orange-100 text-orange-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
  >
                        Suspend
                      </button>
                      <button
    onClick={() => {
      setSelectedDonor(d);
      setActionType("BAN");
    }}
    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
  >
                        Ban
                      </button>
                    </div>
                  </td>
                </tr>)}
            </tbody>
          </table>
        </div>
      </div>

      {
    /* Donor Action Modal */
  }
      {selectedDonor && actionType && <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" /> Donor Action: {actionType}
              </h4>
              <button onClick={() => setSelectedDonor(null)} className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer">✕</button>
            </div>

            <p className="text-xs text-slate-600">
              Applying administrative action to donor <strong className="text-slate-900">{selectedDonor.organizationName}</strong>.
            </p>

            {message && <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold">
                {message}
              </div>}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Audit / Policy Reason</label>
              <textarea
    value={actionReason}
    onChange={(e) => setActionReason(e.target.value)}
    placeholder="Reason for donor alert/restriction..."
    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500"
    rows={3}
  />
            </div>

            <div className="flex gap-2 pt-2">
              <button
    onClick={() => setSelectedDonor(null)}
    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
  >
                Cancel
              </button>
              <button
    onClick={handleAction}
    disabled={loading}
    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-3xs"
  >
                {loading ? "Processing..." : `Execute ${actionType}`}
              </button>
            </div>
          </div>
        </div>}
    </div>;
}
