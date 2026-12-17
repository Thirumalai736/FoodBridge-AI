import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector, useAppDispatch, setAnalytics } from "../store";
import { api } from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import {
  BarChart3,
  Users,
  HeartHandshake,
  ShieldAlert,
  FileText,
  Sparkles,
  ShieldCheck,
  Info,
  Activity,
  Building2,
  Bike,
  FileCheck,
  Radio,
  Lock,
  RefreshCw
} from "lucide-react";
import AdminOverviewSection from "../components/admin/AdminOverviewSection";
import AdminUserSection from "../components/admin/AdminUserSection";
import AdminDonorMonitoringSection from "../components/admin/AdminDonorMonitoringSection";
import AdminNgoMonitoringSection from "../components/admin/AdminNgoMonitoringSection";
import AdminVolunteerMonitoringSection from "../components/admin/AdminVolunteerMonitoringSection";
import AdminFraudDetectionSection from "../components/admin/AdminFraudDetectionSection";
import AdminProfileApprovalSection from "../components/admin/AdminProfileApprovalSection";
import AdminLiveMonitorSection from "../components/admin/AdminLiveMonitorSection";
import AdminAiDashboardSection from "../components/admin/AdminAiDashboardSection";
import AdminDonationManagement from "../components/admin/AdminDonationManagement";
import AdminSmartMatching from "../components/admin/AdminSmartMatching";
import AdminVolunteerManagement from "../components/admin/AdminVolunteerManagement";
import AdminAnalytics from "../components/admin/AdminAnalytics";
import AdminAiInsights from "../components/admin/AdminAiInsights";
import AdminSettings from "../components/admin/AdminSettings";
import AdminUserManagement from "../components/admin/AdminUserManagement";
import { Link } from "react-router-dom";
export default function AdminDashboard() {
  const { user } = useAppSelector((state) => state.auth);
  const { analytics } = useAppSelector((state) => state.donations);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [activeSubTab, setActiveSubTab] = useState("OVERVIEW");
  const [usersList, setUsersList] = useState([]);
  const [globalDonations, setGlobalDonations] = useState([]);
  const [profileUpdates, setProfileUpdates] = useState([]);
  const [pendingNgos, setPendingNgos] = useState([]);
  const [donorData, setDonorData] = useState({ donors: [], alerts: [] });
  const [ngoData, setNgoData] = useState({ ngos: [], alerts: [] });
  const [volunteerData, setVolunteerData] = useState({ volunteers: [], alerts: [] });
  const [fraudAlerts, setFraudAlerts] = useState([]);
  const [liveData, setLiveData] = useState(null);
  const [loginHistory, setLoginHistory] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [aiMetrics, setAiMetrics] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const loadAdminControlData = () => {
    const cleanRole = (user?.role || "").toUpperCase().replace(/^ROLE_/, "");
    if (!user || cleanRole !== "ADMIN") {
      navigate("/login");
      return;
    }
    api.metrics.getAnalytics().then((d) => dispatch(setAnalytics(d))).catch(console.error);
    api.donations.getAll().then((d) => setGlobalDonations(d)).catch(console.error);
    api.admin.getPendingNgos().then((ngos) => setPendingNgos(ngos || [])).catch(console.error);
    api.admin.getProfileUpdates().then((u) => setProfileUpdates(u)).catch(console.error);
    api.admin.getDetailedUsers().then((u) => setUsersList(u)).catch(console.error);
    api.admin.getDonorMonitoring().then((d) => setDonorData(d)).catch(console.error);
    api.admin.getNgoMonitoring().then((n) => setNgoData(n)).catch(console.error);
    api.admin.getVolunteerMonitoring().then((v) => setVolunteerData(v)).catch(console.error);
    api.admin.getFraudAlerts().then((f) => setFraudAlerts(f)).catch(console.error);
    api.admin.getLiveMonitor().then((l) => setLiveData(l)).catch(console.error);
    api.admin.getLoginHistory().then((h) => setLoginHistory(h)).catch(console.error);
    api.admin.getAuditLogs().then((a) => setAuditLogs(a)).catch(console.error);
    api.admin.getAiMetrics().then((m) => setAiMetrics(m)).catch(console.error);
  };
  useEffect(() => {
    loadAdminControlData();
  }, [user?.id, user?.role, navigate]);
  const handleUserAction = async (userId, action, payload = {}) => {
    try {
      await api.admin.userAction(userId, action, payload);
      setFeedback({ type: "success", message: `User action ${action} completed.` });
      loadAdminControlData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: `Action failed: ${e.message}` });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const handleDonorAction = async (donorId, action, reason) => {
    try {
      await api.admin.donorAction(donorId, action, reason);
      setFeedback({ type: "success", message: `Donor ${action} executed.` });
      loadAdminControlData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: `Donor action failed: ${e.message}` });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const handleNgoAction = async (ngoId, action, reason, rejectFutureReg) => {
    try {
      await api.admin.ngoAction(ngoId, action, reason, rejectFutureReg);
      setFeedback({ type: "success", message: `NGO ${action} executed.` });
      loadAdminControlData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: `NGO action failed: ${e.message}` });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const handleApproveNgo = async (ngoId, action = "APPROVE") => {
    try {
      await api.admin.approveNgo(ngoId, action);
      setFeedback({ type: "success", message: `NGO #${ngoId} ${action === "REJECT" ? "rejected" : "approved"} successfully.` });
      loadAdminControlData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: `NGO approval failed: ${e.message}` });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const handleVolunteerAction = async (volId, action, reason) => {
    try {
      await api.admin.volunteerAction(volId, action, reason);
      setFeedback({ type: "success", message: `Volunteer ${action} executed.` });
      loadAdminControlData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: `Volunteer action failed: ${e.message}` });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const handleResolveFraudAlert = async (alertId, status) => {
    try {
      await api.admin.resolveFraudAlert(alertId, status);
      setFeedback({ type: "success", message: `Fraud alert #${alertId} resolved.` });
      loadAdminControlData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: `Resolution failed: ${e.message}` });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const handleApproveProfileUpdate = async (id) => {
    try {
      await api.admin.approveProfileUpdate(id);
      setFeedback({ type: "success", message: "Profile update approved and applied!" });
      loadAdminControlData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: `Approval failed: ${e.message}` });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const handleRejectProfileUpdate = async (id) => {
    try {
      await api.admin.rejectProfileUpdate(id);
      setFeedback({ type: "success", message: "Profile update request rejected." });
      loadAdminControlData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: `Rejection failed: ${e.message}` });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  return <DashboardLayout user={user} activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="p-6 sm:p-8 space-y-8 max-w-7xl mx-auto w-full">
        
        {
    /* Action Feedback Banner */
  }
        {feedback && <div className={`p-4 rounded-2xl border flex items-center space-x-3 transition-all shadow-3xs ${feedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
            <Info className="w-5 h-5 shrink-0" />
            <span className="text-xs font-bold font-mono tracking-wide uppercase">{feedback.message}</span>
          </div>}

        {
    /* MAIN DASHBOARD PANEL */
  }
        {activeTab === "dashboard" && <div className="space-y-8" id="admin-main-widgets">
            {
    /* Header Title Bar */
  }
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-slate-200 pb-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Executive System Management Portal</span>
                </div>
                <h1 className="text-3xl font-black text-slate-950 tracking-tight flex items-center gap-2">
                  <BarChart3 className="w-8 h-8 text-emerald-600" /> Welcome to Executive Overview.
                </h1>
                <p className="text-slate-500 text-xs sm:text-sm font-semibold">
                  System status and municipal operations are running.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
    onClick={loadAdminControlData}
    className="bg-slate-100 hover:bg-slate-200 text-slate-800 p-3 rounded-2xl transition-all cursor-pointer border border-slate-200"
    title="Refresh System Telemetry"
  >
                  <RefreshCw className="w-4 h-4" />
                </button>

                <button
    onClick={() => setShowReport(true)}
    className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all inline-flex items-center justify-center cursor-pointer shadow-3xs gap-1.5 shrink-0"
  >
                  <FileText className="w-4 h-4" /> <span>Academic Audit Record</span>
                </button>
                <Link
                  to="/admin/monthly-analytics"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all inline-flex items-center justify-center cursor-pointer shadow-3xs gap-1.5 shrink-0"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Monthly graph</span>
                </Link>
              </div>
            </div>

            {
    /* Unique Admin Sub-Navigation Hub */
  }
            <div className="flex flex-wrap border-b border-slate-200 pb-2 gap-1.5" id="admin-hub-subtabs">
              <button
    onClick={() => setActiveSubTab("OVERVIEW")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "OVERVIEW" ? "bg-slate-900 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <Activity className="w-3.5 h-3.5" /> System Overview
              </button>

              <button
    onClick={() => setActiveSubTab("USERS")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "USERS" ? "bg-slate-900 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <Users className="w-3.5 h-3.5" /> User Directory ({usersList.length})
              </button>

              <button
    onClick={() => setActiveSubTab("DONOR_MONITOR")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "DONOR_MONITOR" ? "bg-emerald-700 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <HeartHandshake className="w-3.5 h-3.5 text-emerald-600" /> Donor Quality Control
              </button>

              <button
    onClick={() => setActiveSubTab("NGO_MONITOR")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "NGO_MONITOR" ? "bg-blue-700 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <Building2 className="w-3.5 h-3.5 text-blue-600" /> NGO Compliance {pendingNgos.length > 0 && <span className="bg-amber-400 text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-1">{pendingNgos.length}</span>}
              </button>

              <button
    onClick={() => setActiveSubTab("VOL_MONITOR")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "VOL_MONITOR" ? "bg-purple-700 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <Bike className="w-3.5 h-3.5 text-purple-600" /> Courier Fleet
              </button>

              <button
    onClick={() => setActiveSubTab("FRAUD")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "FRAUD" ? "bg-rose-700 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" /> Fraud Detection ({fraudAlerts.filter((f) => f.status === "OPEN").length})
              </button>

              <button
    onClick={() => setActiveSubTab("PROFILE_APPROVALS")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "PROFILE_APPROVALS" ? "bg-slate-900 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <FileCheck className="w-3.5 h-3.5" /> Profile Approvals ({profileUpdates.filter((u) => u.status === "PENDING" || u.status === "PENDING_APPROVAL").length})
              </button>

              <button
    onClick={() => setActiveSubTab("LIVE_MONITOR")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "LIVE_MONITOR" ? "bg-emerald-900 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <Radio className="w-3.5 h-3.5 text-emerald-500" /> Live Monitor
              </button>

              <button
    onClick={() => setActiveSubTab("AI_DASHBOARD")}
    className={`py-2.5 px-4 rounded-xl font-black transition-all text-xs flex items-center gap-1.5 cursor-pointer ${activeSubTab === "AI_DASHBOARD" ? "bg-emerald-800 text-white shadow-3xs" : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80"}`}
  >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> AI Dashboard
              </button>
            </div>

            {
    /* RENDER ACTIVE SUBTAB CONTENT */
  }
            <div className="transition-all duration-200">
              {activeSubTab === "OVERVIEW" && <AdminOverviewSection
    analytics={analytics}
    usersList={usersList}
    globalDonations={globalDonations}
  />}

              {activeSubTab === "USERS" && <AdminUserSection
    usersList={usersList}
    onUserAction={handleUserAction}
    onRefresh={loadAdminControlData}
  />}

              {activeSubTab === "DONOR_MONITOR" && <AdminDonorMonitoringSection
    donorData={donorData}
    onDonorAction={handleDonorAction}
    onRefresh={loadAdminControlData}
  />}

              {activeSubTab === "NGO_MONITOR" && <AdminNgoMonitoringSection
    ngoData={ngoData}
    pendingNgos={pendingNgos}
    onApproveNgo={handleApproveNgo}
    onNgoAction={handleNgoAction}
    onRefresh={loadAdminControlData}
  />}

              {activeSubTab === "VOL_MONITOR" && <AdminVolunteerMonitoringSection
    volunteerData={volunteerData}
    onVolunteerAction={handleVolunteerAction}
    onRefresh={loadAdminControlData}
  />}

              {activeSubTab === "FRAUD" && <AdminFraudDetectionSection
    alerts={fraudAlerts}
    onResolveAlert={handleResolveFraudAlert}
    onRefresh={loadAdminControlData}
  />}

              {activeSubTab === "PROFILE_APPROVALS" && <AdminProfileApprovalSection
    profileUpdates={profileUpdates}
    onApprove={handleApproveProfileUpdate}
    onReject={handleRejectProfileUpdate}
    onRefresh={loadAdminControlData}
  />}

              {activeSubTab === "LIVE_MONITOR" && <AdminLiveMonitorSection
    liveData={liveData}
    onRefresh={loadAdminControlData}
  />}

              {activeSubTab === "AI_DASHBOARD" && <AdminAiDashboardSection
    aiMetrics={aiMetrics}
    onRefresh={loadAdminControlData}
  />}
            </div>
          </div>}

        {
    /* HIGH FIDELITY SECONDARY TABS */
  }
        {activeTab === "users" && <AdminUserSection
    usersList={usersList}
    onUserAction={handleUserAction}
    onRefresh={loadAdminControlData}
  />}

        {activeTab === "ngos" && <AdminUserManagement
    usersList={usersList.filter((u) => u.role === "NGO")}
    pendingNgos={pendingNgos}
    onApproveNgo={handleApproveNgo}
    onBlockUser={handleUserAction}
  />}

        {activeTab === "predictions" && <AdminAiInsights />}

        {(activeTab === "donations" || activeTab === "donate") && <AdminDonationManagement
    globalDonations={globalDonations}
    onUpdateSuccess={loadAdminControlData}
  />}

        {activeTab === "matching" && <AdminSmartMatching />}

        {activeTab === "volunteers" && <AdminVolunteerManagement />}

        {activeTab === "analytics" && <AdminAnalytics analytics={analytics} />}

        {activeTab === "reports" && <div className="space-y-6 animate-fade-in" id="admin-reports-tab">
            <div className="pb-4 border-b border-slate-200">
              <span className="text-[10px] bg-purple-50 text-purple-800 border border-purple-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-1">
                Platform Governance & Audit Ledger
              </span>
              <h1 className="text-2xl font-black text-slate-950 tracking-tight">Governance Reports</h1>
              <p className="text-slate-500 text-xs mt-0.5">
                Generate system compliance certificates, fraud logs, municipal food safety audit reports, and platform telemetry dumps.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-3xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">System Governance & Audit Certificate</h3>
                    <p className="text-xs text-slate-500">Official security, fraud prevention, and platform compliance audit log.</p>
                  </div>
                </div>
                <button
    onClick={() => setShowReport(true)}
    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-3xs"
  >
                  View Audit Certificate
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-3xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">Security & Anti-Fraud Log</h3>
                    <p className="text-xs text-slate-500">Audit logs of blocked IPs, suspicious listings, and user role overrides.</p>
                  </div>
                </div>
                <button
    onClick={() => alert("Exporting Security Log...")}
    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-3xs"
  >
                  Export Security Logs
                </button>
              </div>
            </div>
          </div>}

        {activeTab === "settings" && <AdminSettings user={user} />}

      </div>

      {
    /* ACADEMIC AUDIT REPORT MODAL */
  }
      {showReport && <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto" id="academic-audit-report-modal">
          <div className="bg-white border max-w-4xl w-full rounded-3xl shadow-2xl p-8 space-y-6 max-h-[90vh] overflow-y-auto my-10 border-slate-200 text-left">
            
            <div className="flex justify-between items-start border-b pb-5 border-slate-200">
              <div className="space-y-1.5">
                <span className="bg-emerald-50 text-emerald-800 border border-emerald-150 font-black text-[9px] tracking-wider px-2.5 py-1 rounded-md uppercase inline-block font-mono">
                  Verified System Audit Certificate
                </span>
                <h2 className="text-2xl font-black text-slate-950 tracking-tight leading-tight">
                  FoodBridge AI – System Control & Security Audit
                </h2>
                <p className="text-xs text-slate-450 font-mono">Reference Entry ID: FB-FSR-2026-98441 | Generated: {(/* @__PURE__ */ new Date()).toLocaleDateString()} UTC</p>
              </div>
              <button
    onClick={() => setShowReport(false)}
    className="text-slate-400 hover:text-slate-650 border border-slate-200 rounded-full w-8 h-8 flex items-center justify-center cursor-pointer transition-colors"
  >
                ✕
              </button>
            </div>

            <div className="space-y-6 text-xs text-slate-850 leading-relaxed font-normal">
              <div className="grid grid-cols-3 gap-6 border border-slate-150 p-6 bg-slate-50/50 text-center rounded-2xl">
                <div>
                  <span className="text-slate-400 block font-bold text-[9px] uppercase tracking-wider mb-1">TOTAL ACCRUED MASS</span>
                  <span className="text-xl md:text-2xl font-black text-slate-900 block">{analytics?.totalFoodSavedKg || 4850} KG</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold text-[9px] uppercase tracking-wider mb-1">DIETARY PORTIONS SERVED</span>
                  <span className="text-xl md:text-2xl font-black text-indigo-600 block">{analytics?.totalMealsServed || 12125} meals</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold text-[9px] uppercase tracking-wider mb-1">AI REDUCTION EFFICIENCY</span>
                  <span className="text-xl md:text-2xl font-black text-emerald-600 block">96.8% OPT</span>
                </div>
              </div>

              <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-[10px] uppercase tracking-wide">System Governance Overview</h4>
                <p className="text-slate-650 leading-relaxed text-[11px]">
                  All donor postings, NGO claim verification logs, and volunteer courier dispatch runs pass through server-side authorization gates. Security audits verify credential uniqueness across emails, phone numbers, NGO registration identifiers, and volunteer badges.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
              <button
    onClick={() => setShowReport(false)}
    className="bg-white border border-slate-200 rounded-xl px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
  >
                Close Preview
              </button>
              <button
    onClick={() => window.print()}
    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase flex items-center shadow-3xs cursor-pointer gap-1.5"
  >
                <span>Execute Print / PDF Download</span>
              </button>
            </div>

          </div>
        </div>}

    </DashboardLayout>;
}
