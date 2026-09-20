import { useState } from "react";
import {
  FileCheck,
  CheckCircle2,
  XCircle,
  RefreshCw
} from "lucide-react";
export default function AdminProfileApprovalSection({ profileUpdates, onApprove, onReject, onRefresh }) {
  const [loadingId, setLoadingId] = useState(null);
  const [message, setMessage] = useState(null);
  const pendingRequests = profileUpdates.filter((p) => p.status === "PENDING" || p.status === "PENDING_APPROVAL");
  const processedRequests = profileUpdates.filter((p) => p.status !== "PENDING" && p.status !== "PENDING_APPROVAL");
  const handleApprove = async (id) => {
    setLoadingId(id);
    setMessage(null);
    try {
      await onApprove(id);
      setMessage(`Profile update ID #${id} approved successfully.`);
      setTimeout(() => {
        setMessage(null);
        onRefresh();
      }, 1500);
    } catch (e) {
      setMessage(`Error: ${e.message}`);
    } finally {
      setLoadingId(null);
    }
  };
  const handleReject = async (id) => {
    setLoadingId(id);
    setMessage(null);
    try {
      await onReject(id);
      setMessage(`Profile update ID #${id} rejected.`);
      setTimeout(() => {
        setMessage(null);
        onRefresh();
      }, 1500);
    } catch (e) {
      setMessage(`Error: ${e.message}`);
    } finally {
      setLoadingId(null);
    }
  };
  return <div className="space-y-6" id="admin-profile-approval-section">
      {
    /* Top Banner */
  }
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-3xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-emerald-600" /> User Profile Change Verification Portal
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Review, diff, and verify sensitive profile information changes requested by Donors, NGOs, and Volunteers.</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-bold text-amber-800 font-mono">
            Pending Queue: {pendingRequests.length}
          </span>
          <button onClick={onRefresh} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-all cursor-pointer">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {message && <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold shadow-3xs">
          {message}
        </div>}

      {
    /* Pending Requests Cards with Old vs New Diff */
  }
      <div className="space-y-4">
        <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
          Pending Profile Modification Requests ({pendingRequests.length})
        </h4>

        {pendingRequests.length === 0 ? <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h4 className="font-bold text-slate-800 text-sm">All Profile Updates Cleared</h4>
            <p className="text-xs text-slate-400">There are currently no user profile modification requests requiring administrative approval.</p>
          </div> : pendingRequests.map((req) => {
    const oldVals = req.old_values || {};
    const newVals = req.new_values || {};
    return <div key={req.update_id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
                      #{req.user_id}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{req.username || `User ID #${req.user_id}`}</h4>
                      <span className="text-[10px] font-mono text-slate-400">{req.role || "USER"} • Requested {new Date(req.created_at).toLocaleString()}</span>
                    </div>
                  </div>

                  <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase">
                    AWAITING REVIEW
                  </span>
                </div>

                {
      /* Side by Side Old vs New Diff View */
    }
                <div className="grid md:grid-cols-2 gap-4">
                  {
      /* Current / Old Values */
    }
                  <div className="bg-rose-50/50 border border-rose-200/80 rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">Current Profile Record (Before)</span>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      {Object.keys(oldVals).length === 0 ? <p className="text-slate-400 italic">No existing values stored.</p> : Object.entries(oldVals).map(([key, val]) => <div key={key} className="flex justify-between border-b border-rose-100 pb-1">
                            <span className="font-medium text-slate-500 capitalize">{key.replace(/_/g, " ")}:</span>
                            <span className="font-bold text-slate-900 font-mono text-[11px]">{String(val)}</span>
                          </div>)}
                    </div>
                  </div>

                  {
      /* Proposed New Values */
    }
                  <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Requested Modifications (After)</span>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      {Object.keys(newVals).length === 0 ? <p className="text-slate-400 italic">No requested values found.</p> : Object.entries(newVals).map(([key, val]) => <div key={key} className="flex justify-between border-b border-emerald-100 pb-1">
                            <span className="font-medium text-slate-500 capitalize">{key.replace(/_/g, " ")}:</span>
                            <span className="font-bold text-emerald-900 font-mono text-[11px] bg-emerald-100/80 px-1.5 py-0.5 rounded">{String(val)}</span>
                          </div>)}
                    </div>
                  </div>
                </div>

                {
      /* Approve / Reject Action Buttons */
    }
                <div className="flex gap-3 pt-2 justify-end">
                  <button
      onClick={() => handleReject(req.update_id)}
      disabled={loadingId === req.update_id}
      className="px-5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
    >
                    <XCircle className="w-4 h-4" /> Reject Request
                  </button>
                  <button
      onClick={() => handleApprove(req.update_id)}
      disabled={loadingId === req.update_id}
      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-3xs cursor-pointer flex items-center gap-1.5"
    >
                    <CheckCircle2 className="w-4 h-4" /> Approve & Apply Changes
                  </button>
                </div>
              </div>;
  })}
      </div>
    </div>;
}
