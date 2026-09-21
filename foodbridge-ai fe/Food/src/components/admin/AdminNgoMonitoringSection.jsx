import { useState, useEffect } from "react";
import {
  Building2,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Clock,
  History,
  Archive,
  UserCheck,
  UserX,
  FileText
} from "lucide-react";
import { api } from "../../services/api";

export default function AdminNgoMonitoringSection({ ngoData, pendingNgos = [], onApproveNgo, onNgoAction, onRefresh }) {
  const [reviewList, setReviewList] = useState([]);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [selectedNgoHistory, setSelectedNgoHistory] = useState([]);
  const [actionType, setActionType] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const loadReviewData = async () => {
    try {
      const data = await api.admin.getNgoReviewList();
      if (Array.isArray(data)) {
        setReviewList(data);
      }
    } catch (err) {
      console.warn("Could not load NGO review list from backend:", err);
    }
  };

  useEffect(() => {
    loadReviewData();
  }, []);

  const handleRefreshAll = () => {
    loadReviewData();
    if (onRefresh) onRefresh();
  };

  const handleOpenReviewModal = async (ngo, initialAction = "") => {
    setSelectedNgo(ngo);
    setActionType(initialAction);
    setActionReason("");
    setMessage(null);
    setError(null);
    setHistoryLoading(true);
    try {
      const history = await api.admin.getNgoReviewHistory(ngo.id);
      setSelectedNgoHistory(Array.isArray(history) ? history : (ngo.auditHistory || []));
    } catch {
      setSelectedNgoHistory(ngo.auditHistory || []);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleExecuteAction = async () => {
    if (!selectedNgo || !actionType) return;
    if (!actionReason.trim()) {
      setError("An administrative audit reason is required for this action.");
      return;
    }
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      await api.admin.updateNgoVerificationStatus(selectedNgo.id, actionType, actionReason.trim());
      setMessage(`Action ${actionType} completed successfully.`);
      setTimeout(() => {
        setSelectedNgo(null);
        setActionReason("");
        setActionType("");
        setMessage(null);
        handleRefreshAll();
      }, 1200);
    } catch (err) {
      setError(err?.data?.message || err?.message || "Failed to update NGO verification status.");
    } finally {
      setLoading(false);
    }
  };

  // Merge reviewList with prop fallbacks if reviewList is empty
  const displayNgos = reviewList.length > 0 ? reviewList : (ngoData?.ngos || []).map(n => ({
    id: n.id,
    ngoName: n.ngoName || n.organizationName || "Community NGO",
    contactPerson: n.contactPerson || n.username || "Representative",
    phone: n.phone || "Not Provided",
    email: n.email || "Not Provided",
    address: n.address || "Not Provided",
    registrationNumber: n.registrationNumber || null,
    certificateUrl: n.certificateUrl || null,
    createdAt: n.createdAt || new Date().toISOString(),
    accountStatus: n.accountStatus || n.status || "ACTIVE",
    ngoVerificationStatus: n.ngoVerificationStatus || (n.status === "ACTIVE" ? "VERIFIED" : "PENDING"),
    totalClaimed: n.totalClaimed || n.claimedCount || 0,
    auditHistory: []
  }));

  const filteredNgos = displayNgos.filter(n => {
    const vStatus = (n.ngoVerificationStatus || "PENDING").toUpperCase();
    if (statusFilter !== "ALL" && vStatus !== statusFilter) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = (n.ngoName || "").toLowerCase().includes(q);
      const matchPerson = (n.contactPerson || "").toLowerCase().includes(q);
      const matchEmail = (n.email || "").toLowerCase().includes(q);
      const matchReg = (n.registrationNumber || "").toLowerCase().includes(q);
      if (!matchName && !matchPerson && !matchEmail && !matchReg) return false;
    }
    return true;
  });

  const totalCount = displayNgos.length;
  const pendingCount = displayNgos.filter(n => (n.ngoVerificationStatus || "PENDING").toUpperCase() === "PENDING").length;
  const verifiedCount = displayNgos.filter(n => (n.ngoVerificationStatus || "").toUpperCase() === "VERIFIED").length;
  const suspendedCount = displayNgos.filter(n => (n.ngoVerificationStatus || "").toUpperCase() === "SUSPENDED").length;
  const rejectedCount = displayNgos.filter(n => (n.ngoVerificationStatus || "").toUpperCase() === "REJECTED").length;

  return (
    <div className="space-y-6" id="admin-ngo-monitoring-section">
      {/* Top Banner & Refresh */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-3xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" /> NGO Verification & Compliance Governance
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Review community NGO credentials, manage authorization states, and audit claim access.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefreshAll}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Records
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div
          onClick={() => setStatusFilter("ALL")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "ALL" ? "bg-slate-900 text-white border-slate-900 shadow-3xs" : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${statusFilter === "ALL" ? "text-slate-300" : "text-slate-400"}`}>
            Total Registered
          </span>
          <span className="text-2xl font-black block mt-1">{totalCount}</span>
        </div>

        <div
          onClick={() => setStatusFilter("PENDING")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "PENDING" ? "bg-amber-500 text-white border-amber-600 shadow-3xs" : "bg-amber-50/60 border-amber-200 hover:border-amber-300"
          }`}
        >
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${statusFilter === "PENDING" ? "text-amber-100" : "text-amber-700"}`}>
            Pending Review
          </span>
          <span className={`text-2xl font-black block mt-1 ${statusFilter === "PENDING" ? "text-white" : "text-amber-900"}`}>{pendingCount}</span>
        </div>

        <div
          onClick={() => setStatusFilter("VERIFIED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "VERIFIED" ? "bg-emerald-600 text-white border-emerald-700 shadow-3xs" : "bg-emerald-50/60 border-emerald-200 hover:border-emerald-300"
          }`}
        >
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${statusFilter === "VERIFIED" ? "text-emerald-100" : "text-emerald-700"}`}>
            Verified NGOs
          </span>
          <span className={`text-2xl font-black block mt-1 ${statusFilter === "VERIFIED" ? "text-white" : "text-emerald-900"}`}>{verifiedCount}</span>
        </div>

        <div
          onClick={() => setStatusFilter("SUSPENDED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "SUSPENDED" ? "bg-orange-600 text-white border-orange-700 shadow-3xs" : "bg-orange-50/60 border-orange-200 hover:border-orange-300"
          }`}
        >
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${statusFilter === "SUSPENDED" ? "text-orange-100" : "text-orange-700"}`}>
            Suspended
          </span>
          <span className={`text-2xl font-black block mt-1 ${statusFilter === "SUSPENDED" ? "text-white" : "text-orange-900"}`}>{suspendedCount}</span>
        </div>

        <div
          onClick={() => setStatusFilter("REJECTED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "REJECTED" ? "bg-rose-600 text-white border-rose-700 shadow-3xs" : "bg-rose-50/60 border-rose-200 hover:border-rose-300"
          }`}
        >
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${statusFilter === "REJECTED" ? "text-rose-100" : "text-rose-700"}`}>
            Rejected
          </span>
          <span className={`text-2xl font-black block mt-1 ${statusFilter === "REJECTED" ? "text-white" : "text-rose-900"}`}>{rejectedCount}</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-3xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by NGO, contact, reg no..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {["ALL", "PENDING", "VERIFIED", "SUSPENDED", "REJECTED"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                statusFilter === st ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main NGO Review Table */}
      <div className="bg-white border border-slate-200 rounded-3xl shadow-3xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 font-bold text-slate-900 text-xs flex justify-between items-center">
          <span>Community NGO Review Directory ({filteredNgos.length})</span>
          <span className="text-[11px] text-slate-400 font-normal">Active Governance Roster</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <th className="py-3.5 px-4">NGO Name & Registered</th>
                <th className="py-3.5 px-4">Authorized Contact</th>
                <th className="py-3.5 px-4">Reg No.</th>
                <th className="py-3.5 px-4">Certificate</th>
                <th className="py-3.5 px-4">Address</th>
                <th className="py-3.5 px-4">Claims</th>
                <th className="py-3.5 px-4">Verification Status</th>
                <th className="py-3.5 px-4 text-center">Administrative Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
              {filteredNgos.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 text-xs font-semibold">
                    No community NGOs matching the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredNgos.map((n) => {
                  const vStatus = (n.ngoVerificationStatus || "PENDING").toUpperCase();
                  const regDate = n.createdAt ? new Date(n.createdAt).toLocaleDateString() : "Recent";
                  return (
                    <tr key={n.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 text-sm">{n.ngoName}</div>
                        <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 text-slate-400" /> Joined {regDate}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{n.contactPerson || "Not Provided"}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{n.email}</div>
                        {n.phone && <div className="text-[10px] text-slate-500 font-mono">{n.phone}</div>}
                      </td>

                      <td className="py-3.5 px-4 font-mono">
                        {n.registrationNumber ? (
                          <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-bold text-[11px] border border-slate-200">
                            {n.registrationNumber}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Not Provided</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {n.certificateUrl ? (
                          <a
                            href={n.certificateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 font-bold underline"
                          >
                            <FileText className="w-3.5 h-3.5" /> View Doc <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Not Uploaded</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-[200px]">
                        <p className="text-[11px] text-slate-600 truncate" title={n.address}>
                          {n.address || "Not Provided"}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                        {n.totalClaimed || 0} lots
                      </td>

                      <td className="py-3.5 px-4">
                        {vStatus === "VERIFIED" ? (
                          <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> VERIFIED
                          </span>
                        ) : vStatus === "SUSPENDED" ? (
                          <span className="bg-orange-100 text-orange-800 border border-orange-200 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-orange-600" /> SUSPENDED
                          </span>
                        ) : vStatus === "REJECTED" ? (
                          <span className="bg-rose-100 text-rose-800 border border-rose-200 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono inline-flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3 text-rose-600" /> REJECTED
                          </span>
                        ) : (
                          <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase font-mono inline-flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 text-amber-600" /> PENDING
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => handleOpenReviewModal(n, "")}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-bold cursor-pointer transition-all shadow-3xs"
                          >
                            Review & Actions
                          </button>

                          {vStatus === "PENDING" && (
                            <>
                              <button
                                onClick={() => handleOpenReviewModal(n, "VERIFY")}
                                className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
                              >
                                Verify
                              </button>
                              <button
                                onClick={() => handleOpenReviewModal(n, "REJECT")}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {vStatus === "VERIFIED" && (
                            <button
                              onClick={() => handleOpenReviewModal(n, "SUSPEND")}
                              className="px-2 py-1 bg-orange-50 hover:bg-orange-100 text-orange-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
                            >
                              Suspend
                            </button>
                          )}

                          {(vStatus === "SUSPENDED" || vStatus === "REJECTED") && (
                            <button
                              onClick={() => handleOpenReviewModal(n, vStatus === "SUSPENDED" ? "RESTORE_VERIFIED" : "RESTORE_PENDING")}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
                            >
                              Restore
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comprehensive Action & Audit Trail Modal */}
      {selectedNgo && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-4 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" /> Admin NGO Review & Decision Console
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Audit credentials, review decision history, and update authorization status.</p>
              </div>
              <button
                onClick={() => setSelectedNgo(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            {/* NGO Snapshot */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
              <div className="flex justify-between items-start">
                <div>
                  <h5 className="font-bold text-slate-900 text-base">{selectedNgo.ngoName}</h5>
                  <p className="text-[11px] text-slate-500 font-mono">ID: #{selectedNgo.id} • {selectedNgo.email}</p>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold font-mono uppercase bg-slate-200 text-slate-800">
                    Status: {selectedNgo.ngoVerificationStatus || "PENDING"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Authorized Person:</span>
                  <span className="font-semibold text-slate-800">{selectedNgo.contactPerson || "Not Provided"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Phone:</span>
                  <span className="font-semibold font-mono text-slate-800">{selectedNgo.phone || "Not Provided"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Registration Number:</span>
                  <span className="font-semibold font-mono text-slate-800">{selectedNgo.registrationNumber || "Not Provided"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Certificate Document:</span>
                  {selectedNgo.certificateUrl ? (
                    <a
                      href={selectedNgo.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-bold underline inline-flex items-center gap-1"
                    >
                      View Certificate <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-slate-400 italic">Not Uploaded</span>
                  )}
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 block">Depot Address:</span>
                  <span className="text-slate-800">{selectedNgo.address || "Not Provided"}</span>
                </div>
              </div>
            </div>

            {/* Audit Trail Section */}
            <div className="space-y-2">
              <h5 className="font-bold text-xs uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-blue-600" /> Review History & Audit Trail
              </h5>
              {historyLoading ? (
                <div className="p-3 text-center text-xs text-slate-400">Loading audit history...</div>
              ) : selectedNgoHistory.length === 0 ? (
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-center text-[11px] text-slate-400 italic">
                  No prior administrative audit logs recorded for this NGO.
                </div>
              ) : (
                <div className="max-h-36 overflow-y-auto space-y-2 pr-1">
                  {selectedNgoHistory.map((h, idx) => (
                    <div key={h.id || idx} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-[11px] space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">
                          {h.action || "STATUS_CHANGE"}: <span className="font-mono text-blue-700">{h.previousStatus || "N/A"} → {h.newStatus}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {h.timestamp ? new Date(h.timestamp).toLocaleString() : "Recent"}
                        </span>
                      </div>
                      <p className="text-slate-600 text-[11px]">
                        <span className="text-slate-400">Reason:</span> &ldquo;{h.reason || "No reason documented"}&rdquo;
                      </p>
                      <div className="text-[10px] text-slate-400">
                        Admin: <strong className="text-slate-600">{h.adminUsername || "Admin"}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Selector */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-800 block">Select Administrative Decision Action</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setActionType("VERIFY")}
                  className={`p-2.5 rounded-xl text-xs font-bold border text-left transition-all cursor-pointer flex items-center gap-1.5 ${
                    actionType === "VERIFY" ? "bg-emerald-600 text-white border-emerald-700 shadow-3xs" : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0" /> Verify NGO
                </button>

                <button
                  type="button"
                  onClick={() => setActionType("REJECT")}
                  className={`p-2.5 rounded-xl text-xs font-bold border text-left transition-all cursor-pointer flex items-center gap-1.5 ${
                    actionType === "REJECT" ? "bg-rose-600 text-white border-rose-700 shadow-3xs" : "bg-white text-slate-700 border-slate-200 hover:bg-rose-50"
                  }`}
                >
                  <UserX className="w-3.5 h-3.5 shrink-0" /> Reject
                </button>

                <button
                  type="button"
                  onClick={() => setActionType("SUSPEND")}
                  className={`p-2.5 rounded-xl text-xs font-bold border text-left transition-all cursor-pointer flex items-center gap-1.5 ${
                    actionType === "SUSPEND" ? "bg-orange-600 text-white border-orange-700 shadow-3xs" : "bg-white text-slate-700 border-slate-200 hover:bg-orange-50"
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Suspend
                </button>

                <button
                  type="button"
                  onClick={() => setActionType("RESTORE_PENDING")}
                  className={`p-2.5 rounded-xl text-xs font-bold border text-left transition-all cursor-pointer flex items-center gap-1.5 ${
                    actionType === "RESTORE_PENDING" ? "bg-amber-600 text-white border-amber-700 shadow-3xs" : "bg-white text-slate-700 border-slate-200 hover:bg-amber-50"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" /> Restore Pending
                </button>

                <button
                  type="button"
                  onClick={() => setActionType("RESTORE_VERIFIED")}
                  className={`p-2.5 rounded-xl text-xs font-bold border text-left transition-all cursor-pointer flex items-center gap-1.5 ${
                    actionType === "RESTORE_VERIFIED" ? "bg-blue-600 text-white border-blue-700 shadow-3xs" : "bg-white text-slate-700 border-slate-200 hover:bg-blue-50"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Restore Verified
                </button>

                <button
                  type="button"
                  onClick={() => setActionType("ARCHIVE")}
                  className={`p-2.5 rounded-xl text-xs font-bold border text-left transition-all cursor-pointer flex items-center gap-1.5 ${
                    actionType === "ARCHIVE" ? "bg-slate-800 text-white border-slate-900 shadow-3xs" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Archive className="w-3.5 h-3.5 shrink-0" /> Archive Account
                </button>
              </div>
            </div>

            {/* Audit Reason Input (Mandatory) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex justify-between">
                <span>Administrative Audit Reason (Required)</span>
                <span className="text-[10px] text-slate-400 font-normal">Logged to permanent review history</span>
              </label>
              <textarea
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="State the audit justification, verified document ref, or non-compliance rationale..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 font-medium"
                rows={3}
              />
            </div>

            {/* Notifications and Alerts */}
            {message && (
              <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> {message}
              </div>
            )}
            {error && (
              <div className="p-3 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" /> {error}
              </div>
            )}

            {/* Dialog Footer Actions */}
            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedNgo(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteAction}
                disabled={loading || !actionType}
                className={`flex-1 py-2.5 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-3xs ${
                  actionType === "VERIFY" || actionType === "RESTORE_VERIFIED"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : actionType === "REJECT"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : actionType === "SUSPEND"
                    ? "bg-orange-600 hover:bg-orange-700"
                    : "bg-blue-600 hover:bg-blue-700"
                } disabled:bg-slate-300 disabled:cursor-not-allowed`}
              >
                {loading ? "Processing..." : actionType ? `Execute ${actionType}` : "Select an Action"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
