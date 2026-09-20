import { useState } from "react";
import {
  Building2,
  AlertTriangle,
  AlertCircle,
  RefreshCw
} from "lucide-react";
export default function AdminNgoMonitoringSection({ ngoData, pendingNgos = [], onApproveNgo, onNgoAction, onRefresh }) {
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [actionType, setActionType] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [rejectFutureReg, setRejectFutureReg] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const ngos = ngoData?.ngos || [];
  const alerts = ngoData?.alerts || [];
  const handleAction = async () => {
    if (!selectedNgo || !actionType) return;
    setLoading(true);
    setMessage(null);
    try {
      await onNgoAction(selectedNgo.id, actionType, actionReason, rejectFutureReg);
      setMessage(`NGO governance action ${actionType} completed.`);
      setTimeout(() => {
        setSelectedNgo(null);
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
  return <div className="space-y-6" id="admin-ngo-monitoring-section">
      {
    /* Top Banner */
  }
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-3xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" /> NGO Compliance & Distribution Governance
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Automated detection for fake claims, unconfirmed receipts, suspicious handling, and credential bans.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-blue-800">
            Average Distribution Score: 95.8%
          </div>
          <button onClick={onRefresh} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-all cursor-pointer">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {
    /* Pending NGO Registration Approvals Queue */
  }
      {pendingNgos && pendingNgos.length > 0 && <div className="bg-amber-50/80 border border-amber-200 rounded-3xl p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h4 className="font-extrabold text-amber-900 text-xs flex items-center gap-2 uppercase tracking-wider">
              <AlertCircle className="w-4 h-4 text-amber-600" /> Pending NGO Registrations Awaiting Approval ({pendingNgos.length})
            </h4>
            <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
              ACTION REQUIRED
            </span>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {pendingNgos.map((ngo) => <div key={ngo.id} className="bg-white p-4 rounded-2xl border border-amber-200/80 shadow-3xs space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-slate-900 text-sm">
                      {ngo.organizationName || ngo.ngoName || ngo.name || ngo.fullName || ngo.username || `NGO #${ngo.id}`}
                    </span>
                    <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase">
                      {ngo.status || "PENDING"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">{ngo.email}</p>
                  <div className="bg-slate-50 p-2.5 rounded-xl text-[11px] text-slate-600 space-y-1 font-medium">
                    <div className="flex justify-between">
                      <span>Reg Number:</span>
                      <span className="font-mono text-slate-900 font-bold">{ngo.registrationNumber || "N/A"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Authorized Person:</span>
                      <span className="text-slate-900">{ngo.authorizedPersonName || ngo.fullName || ngo.contactPerson || "N/A"}</span>
                    </div>
                    {ngo.phone && <div className="flex justify-between">
                        <span>Phone:</span>
                        <span className="font-mono text-slate-900">{ngo.phone}</span>
                      </div>}
                  </div>
                </div>
                {onApproveNgo && <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => onApproveNgo(ngo.id, "REJECT")}
                      className="flex-1 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold rounded-xl transition-all cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => onApproveNgo(ngo.id, "APPROVE")}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-xl transition-all cursor-pointer shadow-3xs"
                    >
                      Approve NGO
                    </button>
                  </div>}
              </div>)}
          </div>
        </div>}

      {
    /* AI Compliance Alerts */
  }
      {alerts.length > 0 && <div className="bg-blue-50/70 border border-blue-200 rounded-3xl p-5 space-y-3">
          <h4 className="font-extrabold text-blue-900 text-xs flex items-center gap-2 uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4 text-blue-600" /> AI Detected NGO Compliance Flags
          </h4>
          <div className="grid md:grid-cols-2 gap-3">
            {alerts.map((alt) => <div key={alt.id} className="bg-white p-4 rounded-2xl border border-blue-200/80 shadow-3xs space-y-2">
                <div className="flex justify-between items-start">
                  <span className="font-bold text-slate-900 text-xs">{alt.entityName}</span>
                  <span className="bg-rose-100 text-rose-800 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase">
                    {alt.alertType}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{alt.description}</p>
                <div className="flex justify-between items-center pt-1 text-[10px] font-mono text-slate-400">
                  <span>Detected: {new Date(alt.createdAt).toLocaleTimeString()}</span>
                  <span className="text-blue-600 font-bold">Severity: {alt.severity}</span>
                </div>
              </div>)}
          </div>
        </div>}

      {
    /* NGO Roster Table */
  }
      <div className="bg-white border border-slate-200 rounded-3xl shadow-3xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 font-bold text-slate-900 text-xs flex justify-between items-center">
          <span>Registered NGO Canteens & Distribution Hubs ({ngos.length})</span>
          <span className="text-[10px] text-slate-400 font-normal">Real-Time Verification</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <th className="py-3.5 px-4">NGO Name</th>
                <th className="py-3.5 px-4">Reg Number</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Total Claimed</th>
                <th className="py-3.5 px-4">Distribution Efficiency</th>
                <th className="py-3.5 px-4">Trust Score</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Governance Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
              {ngos.map((n) => <tr key={n.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-slate-900">{n.ngoName}</td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">{n.registrationNumber}</td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-800">{n.contactPerson || n.username}</p>
                    <span className="text-[10px] text-slate-400 font-mono">{n.email}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-800">{n.totalClaimed} lots</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
    className="h-full bg-blue-500"
    style={{ width: `${n.distributionEfficiency || 92}%` }}
  />
                      </div>
                      <span className="font-bold text-[11px] text-slate-800">{n.distributionEfficiency || 92}%</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${n.trustScore >= 90 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {n.trustScore}/100
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase font-mono ${n.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : n.status === "SUSPENDED" ? "bg-orange-100 text-orange-800" : "bg-red-100 text-red-800"}`}>
                      {n.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
    onClick={() => {
      setSelectedNgo(n);
      setActionType("WARN");
    }}
    className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
  >
                        Warn
                      </button>
                      <button
    onClick={() => {
      setSelectedNgo(n);
      setActionType("SUSPEND");
    }}
    className="px-2.5 py-1 bg-orange-50 hover:bg-orange-100 text-orange-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
  >
                        Suspend
                      </button>
                      <button
    onClick={() => {
      setSelectedNgo(n);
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
    /* NGO Action Modal */
  }
      {selectedNgo && actionType && <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-blue-600" /> NGO Governance Action: {actionType}
              </h4>
              <button onClick={() => setSelectedNgo(null)} className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer">✕</button>
            </div>

            <p className="text-xs text-slate-600">
              Applying administrative action to NGO <strong className="text-slate-900">{selectedNgo.ngoName}</strong>.
            </p>

            {message && <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold">
                {message}
              </div>}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Audit / Compliance Reason</label>
              <textarea
    value={actionReason}
    onChange={(e) => setActionReason(e.target.value)}
    placeholder="Enter audit compliance reason..."
    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
    rows={3}
  />
            </div>

            {actionType === "BAN" && <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <input
    type="checkbox"
    id="rejectFutureReg"
    checked={rejectFutureReg}
    onChange={(e) => setRejectFutureReg(e.target.checked)}
    className="rounded text-blue-600 focus:ring-blue-500"
  />
                <label htmlFor="rejectFutureReg" className="text-xs font-bold text-slate-800 cursor-pointer">
                  Block future registrations using Registration No ({selectedNgo.registrationNumber})
                </label>
              </div>}

            <div className="flex gap-2 pt-2">
              <button
    onClick={() => setSelectedNgo(null)}
    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
  >
                Cancel
              </button>
              <button
    onClick={handleAction}
    disabled={loading}
    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-3xs"
  >
                {loading ? "Processing..." : `Execute ${actionType}`}
              </button>
            </div>
          </div>
        </div>}
    </div>;
}
