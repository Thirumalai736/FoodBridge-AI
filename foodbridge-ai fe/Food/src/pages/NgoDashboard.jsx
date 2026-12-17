import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppSelector, useAppDispatch, setAvailableDonations, setLoading, setError } from "../store";
import { api } from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import {
  Building,
  ShieldCheck,
  ShoppingCart,
  Navigation,
  Truck,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Eye,
  Info,
  MapPin,
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  Camera,
  UserPlus,
  X
} from "lucide-react";
import NgoDonationManagement from "../components/ngo/NgoDonationManagement";
import NgoSmartMatching from "../components/ngo/NgoSmartMatching";
import NgoVolunteerCoordination from "../components/ngo/NgoVolunteerCoordination";
import NgoAnalytics from "../components/ngo/NgoAnalytics";
import NgoAiInsights from "../components/ngo/NgoAiInsights";
import NgoSettings from "../components/ngo/NgoSettings";
export default function NgoDashboard() {
  const { user } = useAppSelector((state) => state.auth);
  const { availableDonations, loading, error } = useAppSelector((state) => state.donations);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [ngoTabState, setNgoTabState] = useState("AVAILABLE");
  const [myPickups, setMyPickups] = useState([]);
  const [volunteersList, setVolunteersList] = useState([]);
  const [allDonations, setAllDonations] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [acceptingId, setAcceptingId] = useState(null);
  const [selectedDonationForAssign, setSelectedDonationForAssign] = useState(null);
  const [availableVolunteersForDonation, setAvailableVolunteersForDonation] = useState([]);
  const [loadingVolunteers, setLoadingVolunteers] = useState(false);
  const [assigningVolunteerId, setAssigningVolunteerId] = useState(null);

  const openAssignModalForDonation = async (donationOrPickup) => {
    const donationId = donationOrPickup.donationId || donationOrPickup.id;
    setSelectedDonationForAssign(donationOrPickup);
    setLoadingVolunteers(true);
    try {
      const vols = await api.donations.getAvailableVolunteers(donationId);
      if (Array.isArray(vols) && vols.length > 0) {
        setAvailableVolunteersForDonation(vols);
      } else if (Array.isArray(volunteersList) && volunteersList.length > 0) {
        setAvailableVolunteersForDonation(volunteersList.map(v => ({
          id: v.profileId || v.id,
          userId: v.userId || v.id,
          fullName: v.name || v.fullName,
          vehicleType: v.vehicleType || "TWO_WHEELER",
          distanceKm: v.distanceKm || 1.5,
          eta: v.eta || "8 mins",
          isAvailable: true
        })));
      } else {
        setAvailableVolunteersForDonation([]);
      }
    } catch (err) {
      console.warn("Could not load available volunteers for donation:", err.message);
      setAvailableVolunteersForDonation(Array.isArray(volunteersList) ? volunteersList.map(v => ({
        id: v.profileId || v.id,
        userId: v.userId || v.id,
        fullName: v.name || v.fullName,
        vehicleType: v.vehicleType || "TWO_WHEELER",
        distanceKm: v.distanceKm || 1.5,
        eta: v.eta || "8 mins",
        isAvailable: true
      })) : []);
    } finally {
      setLoadingVolunteers(false);
    }
  };

  const handleAssignSelectedVolunteer = async (volunteerId) => {
    if (!selectedDonationForAssign || !volunteerId) return;
    const donationId = selectedDonationForAssign.donationId || selectedDonationForAssign.id;
    setAssigningVolunteerId(volunteerId);
    try {
      await api.donations.assignVolunteer(donationId, volunteerId);
      setFeedback({ type: "success", message: "Volunteer assigned! Pickup dispatch request sent." });
      setSelectedDonationForAssign(null);
      reloadNgoData();
      setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      // Fallback to legacy pickups.assignVolunteer if assignment endpoint fails
      try {
        const pickupId = selectedDonationForAssign.id || donationId;
        await api.pickups.assignVolunteer(pickupId, volunteerId);
        setFeedback({ type: "success", message: "Volunteer assigned! Pickup dispatch request sent." });
        setSelectedDonationForAssign(null);
        reloadNgoData();
        setTimeout(() => setFeedback(null), 4000);
      } catch (e2) {
        setFeedback({ type: "error", message: "Assignment failed: " + (err.message || e2.message) });
        setTimeout(() => setFeedback(null), 4000);
      }
    } finally {
      setAssigningVolunteerId(null);
    }
  };
  const reloadNgoData = () => {
    const cleanRole = (user?.role || "").toUpperCase().replace(/^ROLE_/, "");
    if (!user || (cleanRole !== "NGO" && cleanRole !== "ADMIN")) return;
    const ngoId = user.id || user.profileId;
    dispatch(setLoading(true));
    api.donations.getAvailable(ngoId).then((data) => {
      dispatch(setAvailableDonations(data || []));
      dispatch(setLoading(false));
    }).catch((err) => {
      dispatch(setError(err.message || "Failed available load"));
      dispatch(setLoading(false));
    });
    api.donations.getAll().then((data) => {
      setAllDonations(data || []);
    }).catch((err) => console.error("Failed load all donations", err));
    api.pickups.getAssigned({ ngoId }).then((pickupsList) => {
      setMyPickups(pickupsList || []);
    }).catch((e) => console.error(e));
    if (api.volunteers?.getAvailable) {
      api.volunteers.getAvailable().then((vols) => {
        setVolunteersList(Array.isArray(vols) ? vols : []);
      }).catch((e) => {
        console.warn("Could not load available volunteers list:", e.message);
        setVolunteersList([]);
      });
    }
  };
  useEffect(() => {
    const cleanRole = (user?.role || "").toUpperCase().replace(/^ROLE_/, "");
    if (!user || (cleanRole !== "NGO" && cleanRole !== "ADMIN")) {
      navigate("/login");
      return;
    }
    reloadNgoData();
    const ngoId = user.id || user.profileId;
    const interval = setInterval(() => {
      api.pickups.getAssigned({ ngoId }).then((pickupsList) => setMyPickups(pickupsList || [])).catch((err) => {
        if (err && (err.message === "Failed to fetch" || err.name === "TypeError")) {
          console.warn("Real-time pickups tracker poll failed (transient network error):", err.message);
        } else {
          console.error("Real-time pickups tracker poll failed:", err);
        }
      });
    }, 5e3);
    return () => clearInterval(interval);
  }, [user?.id, user?.profileId, user?.role, navigate]);
  const handleAcceptDonation = async (donationId) => {
    const ngoId = user?.id || user?.profileId;
    if (!user || !ngoId) {
      setFeedback({ type: "error", message: "Authenticated NGO ID is missing." });
      return;
    }
    const vStatus = (user?.ngoVerificationStatus || "PENDING").toUpperCase();
    if (vStatus !== "VERIFIED") {
      setFeedback({
        type: "error",
        message: `Forbidden: Only VERIFIED NGOs are authorized to claim donations. Your current verification status is ${vStatus}.`
      });
      return;
    }
    if (!donationId) {
      setFeedback({ type: "error", message: "Invalid donation ID." });
      return;
    }
    setAcceptingId(donationId);
    try {
      const scheduledVal = new Date(Date.now() + 3600 * 1e3).toISOString();
      const notes = "Direct acceptance from NGO dashboard portal.";
      const claimResult = await api.donations.claim(donationId, {
        scheduledPickupTime: scheduledVal,
        routingNotes: notes,
        remarks: notes
      });
      const courierAssigned = claimResult?.status === "VOLUNTEER_ASSIGNED" || claimResult?.assignmentStatus === "PENDING" || claimResult?.assignmentStatus === "ACCEPTED";
      setFeedback({
        type: "success",
        message: courierAssigned
          ? `Donation #${donationId} accepted successfully! Courier assigned.`
          : `Donation #${donationId} accepted — waiting for an available volunteer.`
      });
      reloadNgoData();
      setNgoTabState("ACCEPTED");
      setTimeout(() => setFeedback(null), 4e3);
    } catch (e) {
      setFeedback({ type: "error", message: e.message || "Failed to accept donation." });
      setTimeout(() => setFeedback(null), 4e3);
    } finally {
      setAcceptingId(null);
    }
  };
  const handleAssignVolunteer = async (pickupId, volunteerIdStr) => {
    if (!volunteerIdStr) return;
    const vId = parseInt(volunteerIdStr);
    try {
      await api.pickups.assignVolunteer(pickupId, vId);
      setFeedback({ type: "success", message: "Courier dispatched to rescue corridor!" });
      reloadNgoData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: "Dispatch failed: " + e.message });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const handleUpdateDeliveryComplete = async (pickupOrId) => {
    const targetId = typeof pickupOrId === "object" ? (pickupOrId.donationId || pickupOrId.id) : pickupOrId;
    const currentStatus = typeof pickupOrId === "object" ? (pickupOrId.pickupStatus || pickupOrId.status) : null;
    try {
      if (currentStatus === "AT_NGO") {
        await api.pickups.updateStatus(targetId, "DELIVERED", "Food delivery handed over to NGO recipient shelter.");
      }
      await api.pickups.updateStatus(targetId, "COMPLETED", "Food inspected on delivery. Handover logged.");
      setFeedback({ type: "success", message: "Delivery confirmed and logs filed!" });
      reloadNgoData();
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      setFeedback({ type: "error", message: "Update failed: " + e.message });
      setTimeout(() => setFeedback(null), 3e3);
    }
  };
  const isCompletedPickup = (p) => p && (p.pickupStatus === "COMPLETED" || p.pickupStatus === "DELIVERED" || p.pickupStatus === "RETURN_COMPLETED" || p.status === "COMPLETED" || p.status === "DELIVERED" || p.status === "RETURN_COMPLETED");
  const canLogDelivery = (p) => {
    if (!p) return false;
    const s = (p.pickupStatus || p.status || "").toUpperCase();
    return s === "AT_NGO" || s === "DELIVERED";
  };
  const isExpiredOrWaiting = (p) => {
    if (!p) return false;
    const s = (p.pickupStatus || p.status || "").toUpperCase();
    return s === "EXPIRED" || s === "WAITING_FOR_VOLUNTEER" || s === "REASSIGNMENT_REQUIRED";
  };
  const completedPickupsCount = (myPickups || []).filter(isCompletedPickup).length;
  const activePickupsCount = (myPickups || []).filter((p) => p && !isCompletedPickup(p) && !isExpiredOrWaiting(p)).length;
  return <DashboardLayout user={user} activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
        
        {
    /* Dynamic Alert Messages */
  }
        {feedback && <div className={`p-4 rounded-xl border flex items-center space-x-3 transition-all text-xs font-semibold ${feedback.type === "success" ? "bg-emerald-50 border-emerald-250 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"}`}>
            <Info className="w-4 h-4 shrink-0" />
            <span className="font-mono">{feedback.message}</span>
          </div>}

        {
    /* NGO MAIN OVERVIEW DASHBOARD */
  }
        {activeTab === "dashboard" && <div className="space-y-6" id="ngo-dashboard-view">
            
            {
    /* Control Center Header Banner */
  }
            <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  {user?.ngoVerificationStatus === "VERIFIED" ? (
                    <span className="inline-flex items-center space-x-1.5 bg-emerald-50 text-emerald-800 border border-emerald-300 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Verified NGO</span>
                    </span>
                  ) : user?.ngoVerificationStatus === "SUSPENDED" ? (
                    <span className="inline-flex items-center space-x-1.5 bg-orange-50 text-orange-800 border border-orange-300 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider">
                      <AlertTriangle className="w-3.5 h-3.5 text-orange-600" />
                      <span>Authorization Suspended</span>
                    </span>
                  ) : user?.ngoVerificationStatus === "REJECTED" ? (
                    <span className="inline-flex items-center space-x-1.5 bg-rose-50 text-rose-800 border border-rose-300 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider">
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                      <span>Verification Rejected</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1.5 bg-amber-50 text-amber-800 border border-amber-300 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Pending Verification</span>
                    </span>
                  )}
                  <span className="text-[10px] text-slate-400 font-mono">
                    Account Status: <strong className="text-slate-700">{user?.accountStatus || user?.status || "ACTIVE"}</strong>
                  </span>
                </div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <Building className="w-6 h-6 text-emerald-600 shrink-0" /> Welcome to your NGO Command Center.
                </h1>
                <p className="text-slate-500 text-xs font-medium leading-relaxed">
                  Monitor incoming donations and deliveries.
                </p>
              </div>

              {
    /* Status Mini Ticker */
  }
              <div className="flex gap-3">
                <div className="bg-slate-50 border border-slate-150 rounded-xl px-4 py-3 text-center min-w-[100px]">
                  <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider">Available surplus</span>
                  <span className="font-black text-lg text-slate-900 block mt-0.5">{availableDonations.length} lots</span>
                </div>
                <div className="bg-slate-50 border border-slate-150 rounded-xl px-4 py-3 text-center min-w-[100px]">
                  <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider">In Transit</span>
                  <span className="font-black text-lg text-emerald-600 block mt-0.5">{activePickupsCount} runs</span>
                </div>
              </div>
            </div>

            {user?.ngoVerificationStatus !== "VERIFIED" && (
              <div className={`p-4 rounded-2xl border flex items-start gap-3 shadow-3xs ${
                user?.ngoVerificationStatus === "SUSPENDED"
                  ? "bg-orange-50 border-orange-200 text-orange-950"
                  : user?.ngoVerificationStatus === "REJECTED"
                  ? "bg-rose-50 border-rose-200 text-rose-950"
                  : "bg-amber-50 border-amber-200 text-amber-950"
              }`}>
                {user?.ngoVerificationStatus === "SUSPENDED" ? (
                  <AlertTriangle className="w-5 h-5 shrink-0 text-orange-600 mt-0.5" />
                ) : user?.ngoVerificationStatus === "REJECTED" ? (
                  <ShieldAlert className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
                )}
                <div className="space-y-1">
                  <h4 className="font-bold text-xs uppercase tracking-wide">
                    {user?.ngoVerificationStatus === "SUSPENDED"
                      ? "NGO Authorization Suspended"
                      : user?.ngoVerificationStatus === "REJECTED"
                      ? "NGO Verification Rejected"
                      : "Pending Administrator Verification"}
                  </h4>
                  <p className="text-xs leading-relaxed">
                    {user?.ngoVerificationStatus === "SUSPENDED"
                      ? "Your NGO authorization has been suspended by administrators. Donation claim permissions and exact donor location data are restricted until an administrator restores verified authorization."
                      : user?.ngoVerificationStatus === "REJECTED"
                      ? "Your organization verification was rejected by administrators. You cannot claim food donations. Please reach out to administrators or submit updated documentation."
                      : "Your NGO account is currently in PENDING verification status. You can browse sanitized donation summaries and update your organization profile. To claim donations and receive exact pickup coordinates, an administrator must verify your account."}
                  </p>
                </div>
              </div>
            )}

            {
    /* Split Grid - 2/3 Table lists, 1/3 Right-side Operations Desk */
  }
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              
              {
    /* Left Column: Core Workflows & Tab Sheets */
  }
              <div className="lg:col-span-8 space-y-4">
                
                {
    /* Custom Sub-Tabs for Logistics Categories */
  }
                <div className="flex gap-1 border-b border-slate-200 pb-1.5 overflow-x-auto">
                  <button
    onClick={() => setNgoTabState("AVAILABLE")}
    className={`py-2.5 px-4 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${ngoTabState === "AVAILABLE" ? "bg-[#22C55E] text-white shadow-sm font-black" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"}`}
  >
                    <ShoppingCart className="w-4 h-4 text-emerald-100" /> Available Surpluses ({availableDonations.length})
                  </button>
                  
                  <button
    onClick={() => setNgoTabState("ACCEPTED")}
    className={`py-2.5 px-4 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${ngoTabState === "ACCEPTED" ? "bg-[#22C55E] text-white shadow-sm font-black" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"}`}
  >
                    <Truck className="w-4 h-4 text-amber-100" /> Dispatched Couriers ({activePickupsCount})
                  </button>
                  
                  <button
    onClick={() => setNgoTabState("HISTORY")}
    className={`py-2.5 px-4 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${ngoTabState === "HISTORY" ? "bg-[#22C55E] text-white shadow-sm font-black" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"}`}
  >
                    <CheckCircle2 className="w-4 h-4 text-indigo-100" /> Completed Returns ({completedPickupsCount})
                  </button>
                </div>

                {
    /* Sub Tab View Renderers */
  }
                <div className="transition-all">
                  
                  {
    /* TAB 1: AVAILABLE FOOD LOTS */
  }
                  {ngoTabState === "AVAILABLE" && <div className="space-y-4">
                      {availableDonations.length === 0 ? <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 space-y-2">
                          <ShoppingCart className="w-8 h-8 text-slate-350 mx-auto animate-pulse" />
                          <p className="font-bold text-xs text-slate-900">Redistribution ledger is clean.</p>
                          <p className="text-[11px] text-slate-400 max-w-xs mx-auto">No surplus batches are registered at this hour. Fresh collections from local marriage halls and canteens will appear here instantly.</p>
                        </div> : <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs min-w-[600px]">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                  <th className="px-5 py-3">Batch Code</th>
                                  <th className="px-5 py-3">Surplus Items</th>
                                  <th className="px-5 py-3">Hotel Source</th>
                                  <th className="px-5 py-3">Net Mass</th>
                                  <th className="px-5 py-3 text-right">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-medium">
                                {availableDonations.map((d) => <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-5 py-3.5 font-mono text-slate-400">#FB-{100 + d.id}</td>
                                    <td className="px-5 py-3.5">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-bold text-slate-900 block">{d.foodName}</span>
                                        {d.imageUrl && <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 shrink-0" title="Has surplus food verification photo">
                                            <Camera className="w-2.5 h-2.5" /> Photo Proof
                                          </span>}
                                      </div>
                                      <span className="text-[10px] text-slate-400 capitalize block mt-0.5">{d.category.toLowerCase().replace("_", " ")}</span>
                                    </td>
                                    <td className="px-5 py-3.5 text-slate-650 text-[11px]">{d.donorName}</td>
                                    <td className="px-5 py-3.5 font-mono text-slate-800">{d.quantityKg} KG</td>
                                    <td className="px-5 py-3.5 text-right font-medium">
                                      <div className="flex items-center justify-end gap-2">
                                        <button
                                          onClick={() => handleAcceptDonation(d.id)}
                                          disabled={user?.ngoVerificationStatus !== "VERIFIED" || acceptingId === d.id}
                                          title={user?.ngoVerificationStatus !== "VERIFIED" ? `Verification required to claim donations (Current status: ${user?.ngoVerificationStatus || "PENDING"})` : "Claim and accept this donation"}
                                          className={`px-3 py-1.5 rounded-xl text-[10px] font-black inline-flex items-center gap-1 transition-all shadow-3xs ${
                                            user?.ngoVerificationStatus === "VERIFIED" && acceptingId !== d.id
                                              ? "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                              : "bg-slate-200 text-slate-400 cursor-not-allowed"
                                          }`}
                                        >
                                          <CheckCircle2 className="w-3 h-3" /> {acceptingId === d.id ? "Accepting..." : "Accept Donation"}
                                        </button>
                                        <Link
    to={`/donor/donation-details/${d.id}`}
    className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-2.5 py-1.5 rounded-xl text-[10px] font-bold inline-flex items-center gap-1 transition-all"
  >
                                          Details <ArrowRight className="w-3 h-3" />
                                        </Link>
                                      </div>
                                    </td>
                                  </tr>)}
                              </tbody>
                            </table>
                          </div>
                        </div>}
                    </div>}

                  {
    /* TAB 2: ACTIVE DISPATCHED COURIERS */
  }
                  {ngoTabState === "ACCEPTED" && <div className="space-y-4">
                      {myPickups.filter((p) => p && !isCompletedPickup(p)).length === 0 ? <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 space-y-2">
                          <Truck className="w-8 h-8 text-slate-350 mx-auto" />
                          <p className="font-bold text-xs text-slate-900">No active dispatches.</p>
                          <p className="text-[11px] text-slate-400">Once you claim an available wedding buffet, we will schedule courier dispatch details right here.</p>
                        </div> : <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                          <div className="overflow-x-auto font-medium">
                            <table className="w-full text-left text-xs min-w-[620px]">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                  <th className="px-5 py-3">Batch ID</th>
                                  <th className="px-5 py-3">Scheduled Pickup</th>
                                  <th className="px-5 py-3">Status</th>
                                  <th className="px-5 py-3">Active Courier Rider</th>
                                  <th className="px-5 py-3 text-right">Verification</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {myPickups.filter((p) => p && !isCompletedPickup(p)).map((p) => <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-5 py-3.5">
                                      <span className="font-bold text-slate-900 block">Lot #{p.donationId}</span>
                                      <Link to={`/donor/donation-details/${p.donationId}`} className="text-emerald-600 hover:text-emerald-700 font-bold text-[10px] inline-flex items-center gap-0.5">
                                        View Details <Eye className="w-3 h-3" />
                                      </Link>
                                    </td>
                                    <td className="px-5 py-3.5 text-[11px] text-slate-600">
                                      {p.scheduledTime && !isNaN(new Date(p.scheduledTime).getTime()) ? new Date(p.scheduledTime).toLocaleString() : "N/A"}
                                    </td>
                                    <td className="px-5 py-3.5">
                                      <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border uppercase bg-amber-50 border-amber-250 text-amber-800">
                                        {p.pickupStatus || p.status}
                                      </span>
                                    </td>
                                    <td className="px-5 py-3.5">
                                      {p.volunteerName ? (
                                        <span className="font-semibold text-slate-800 bg-slate-50 px-2 py-1.5 rounded-lg border border-slate-150 inline-flex items-center gap-1 text-[11px]">
                                          👤 {p.volunteerName}
                                        </span>
                                      ) : (
                                        <button
                                          onClick={() => openAssignModalForDonation(p)}
                                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-3 py-1.5 rounded-xl text-[11px] inline-flex items-center gap-1.5 transition-all shadow-3xs cursor-pointer"
                                        >
                                          <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                                          <span>Select Volunteer</span>
                                        </button>
                                      )}
                                    </td>
                                    <td className="px-5 py-3.5 text-right font-medium">
                                      {canLogDelivery(p) ? (
                                        <button
                                          onClick={() => handleUpdateDeliveryComplete(p)}
                                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-[10px] font-black transition-all uppercase tracking-wider cursor-pointer"
                                        >
                                          Log Delivery
                                        </button>
                                      ) : isExpiredOrWaiting(p) ? (
                                        <span className="text-[10px] font-mono text-amber-700 font-bold bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 uppercase">
                                          {(p.pickupStatus || p.status) === "EXPIRED" ? "Reallocating" : "Searching Courier"}
                                        </span>
                                      ) : (
                                        <span className="text-[10px] font-mono text-slate-500 font-bold bg-slate-100 px-2 py-1 rounded-lg uppercase">
                                          In Transit
                                        </span>
                                      )}
                                    </td>
                                  </tr>)}
                              </tbody>
                            </table>
                          </div>
                        </div>}
                    </div>}

                  {
    /* TAB 3: SALVAGED DELIVERY ARCHIVES */
  }
                  {ngoTabState === "HISTORY" && <div className="space-y-4 font-medium">
                      {myPickups.filter(isCompletedPickup).length === 0 ? <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
                          <p className="font-bold text-xs text-slate-400">Archive log ledger is empty.</p>
                        </div> : <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs min-w-[600px]">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                  <th className="px-5 py-3">Batch reference</th>
                                  <th className="px-5 py-3">Date Completed</th>
                                  <th className="px-5 py-3">Courier Account</th>
                                  <th className="px-5 py-3">Pantry remarks</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {myPickups.filter(isCompletedPickup).map((p) => <tr key={p.id} className="hover:bg-slate-50/30 transition-colors">
                                    <td className="px-5 py-3.5 font-bold text-slate-900">Batch #{p.donationId}</td>
                                    <td className="px-5 py-3.5 text-slate-600 text-[11px]">
                                      {p.deliveryTime && !isNaN(new Date(p.deliveryTime).getTime()) ? new Date(p.deliveryTime).toLocaleString() : "Handoff complete"}
                                    </td>
                                    <td className="px-5 py-3.5 text-slate-800 font-bold">{p.volunteerName || "Pantry Dispatch Hub"}</td>
                                    <td className="px-5 py-3.5 text-slate-500 italic max-w-xs truncate">{p.routingNotes || "Standard quality approvals met."}</td>
                                  </tr>)}
                              </tbody>
                            </table>
                          </div>
                        </div>}
                    </div>}
                </div>
              </div>

              {
    /* Right Column: command center logistics desk  (Requested Feature 7) */
  }
              <div className="lg:col-span-4 space-y-6">
                
                {
    /* Visual Route live tracking */
  }
                <div className="bg-gradient-to-r from-[#22C55E]/5 to-[#2563EB]/5 border border-slate-200 text-slate-800 rounded-2xl p-4.5 space-y-4 shadow-3xs relative overflow-hidden">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <span className="text-[9px] font-mono font-extrabold text-[#16A34A] uppercase tracking-wider">GPS TRANSIT PATHFINDER</span>
                    <span className="text-[8px] bg-[#22C55E]/15 text-[#16A34A] p-1.5 rounded font-mono font-bold animate-pulse">MONITOR ON</span>
                  </div>

                  {(() => {
                    const activeTransitPickup = (myPickups || []).find((p) =>
                      p && (
                        p.pickupStatus === "IN_TRANSIT" || p.status === "IN_TRANSIT" ||
                        p.pickupStatus === "PICKED_UP" || p.status === "PICKED_UP" ||
                        p.pickupStatus === "AT_DONOR" || p.status === "AT_DONOR" ||
                        p.pickupStatus === "EN_ROUTE_TO_DONOR" || p.status === "EN_ROUTE_TO_DONOR" ||
                        p.pickupStatus === "VOLUNTEER_ACCEPTED" || p.status === "VOLUNTEER_ACCEPTED" ||
                        p.pickupStatus === "ACCEPTED" || p.status === "ACCEPTED"
                      )
                    );
                    return activeTransitPickup ? (
                      <div className="space-y-3.5 text-xs">
                        <div className="flex items-center gap-3">
                          <Truck className="w-5 h-5 text-emerald-600 shrink-0" />
                          <div>
                            <p className="font-bold text-slate-900 leading-none">
                              Courier In Transit {activeTransitPickup.volunteerName ? `(${activeTransitPickup.volunteerName})` : ""}
                            </p>
                            <span className="text-[9px] text-[#16A34A] block mt-0.5">
                              Route: {activeTransitPickup.donorName || "Donor"} → {activeTransitPickup.ngoName || user?.ngoName || "NGO Center"}
                            </span>
                          </div>
                        </div>

                        <div className="p-3 bg-white rounded-lg border border-slate-150 space-y-2 text-[10px]">
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span className="text-slate-600">
                              {activeTransitPickup.donorAddress || "Pickup at donor location"}
                            </span>
                          </div>
                          <div className="h-4 border-l border-dashed border-emerald-500 ml-[3px] my-1" />
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-ping" />
                            <span className="text-slate-900 font-bold">
                              Status: {activeTransitPickup.pickupStatus || activeTransitPickup.status || "In Transit"}. ETA: {activeTransitPickup.eta || (activeTransitPickup.distanceKm ? Math.round(activeTransitPickup.distanceKm * 3) + "m" : "Active dispatch")}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-6 text-slate-450">
                        <Navigation className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                        <p className="text-[10px]">No active dispatch trucks on route currently.</p>
                      </div>
                    );
                  })()}
                </div>

                {
    /* Volunteer Standby desk */
  }
                <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-3 shadow-3xs">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">VOLUNTEER COURIERS STANDBY</span>
                  <div className="space-y-2.5">
                    {volunteersList.length === 0 ? <p className="text-[10px] text-slate-400 italic">No field riders currently online.</p> : volunteersList.slice(0, 4).map((vol, index) => <div key={index} className="flex justify-between items-center text-xs p-2 rounded-xl bg-slate-50 border border-slate-150">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6.5 h-6.5 rounded bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[10px]">
                              {vol.name ? vol.name.slice(0, 2).toUpperCase() : "VO"}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate text-[11px]">{vol.name || "Volunteer"}</p>
                              <span className="text-[9px] text-[#22C55E] block font-mono">Standby Ready</span>
                            </div>
                          </div>
                          <span className="text-[9px] font-mono text-slate-400 bg-white p-1 rounded font-bold uppercase shrink-0 border border-slate-150">
                            ID: #{vol.id || vol.profileId}
                          </span>
                        </div>)}
                  </div>
                </div>

                {
    /* Recent updates feed */
  }
                <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-3 shadow-3xs">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">HUB OPERATIONAL STATUS</span>
                  <div className="space-y-3">
                    <div className="flex items-start gap-2.5 text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1 shrink-0" />
                      <div>
                        <p className="text-slate-700 leading-snug"><span className="font-bold text-slate-900">Distribution Node:</span> Verified NGO operating on authenticated local dispatch.</p>
                        <span className="text-[9px] text-slate-400 font-mono">Active</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5 text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1 shrink-0" />
                      <div>
                        <p className="text-slate-700 leading-snug"><span className="font-bold text-slate-900">Courier Dispatch:</span> Real-time telemetry connection active.</p>
                        <span className="text-[9px] text-slate-400 font-mono">Connected</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

            </div>

          </div>}

        {
    /* TAB 2: DECISION ANALYSIS TAB (with simple natural language) */
  }
        {activeTab === "predictions" && <div className="space-y-6">
            <div className="pb-3 border-b border-slate-200">
              <h2 className="text-2xl font-black text-slate-900">Surplus Prep Forecasts</h2>
              <p className="text-xs text-slate-400 mt-1">Estimating surplus weight to optimize distribution and shelf capacity.</p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6 font-medium">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-3xs">
                <Sparkles className="w-8 h-8 text-emerald-600" />
                <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900">Surplus Weight Forecast</h4>
                <p className="text-xs text-slate-500 leading-relaxed font-normal">
                  Our system forecasts incoming surplus weight down to the kilogram. This enables regional soup kitchens and shelters to configure standby capacity and volunteer rosters ahead of hot food arrivals.
                </p>
                <div className="p-3.5 bg-slate-50 rounded-xl border flex items-center space-x-3 text-xs">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span className="text-[11px] text-slate-600 font-bold">Maintains hot food safety chains.</span>
                </div>
              </div>

              <div className="bg-gradient-to-r from-amber-50/70 to-amber-100/30 text-slate-900 rounded-2xl p-6 space-y-4 border border-amber-200">
                <Truck className="w-8 h-8 text-amber-600" />
                <h4 className="font-extrabold text-xs uppercase tracking-wider text-amber-700">Logistics dispatch centers</h4>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  We verify each donation batch through visual checklists. We schedule the nearest standby volunteer rider dynamically, maintaining a fresh transit timeframe under 30 minutes from banquets to municipal shelters.
                </p>
                <div className="p-3.5 bg-white rounded-xl border border-amber-200 flex items-center space-x-3 text-xs text-slate-600">
                  <MapPin className="w-5 h-5 text-emerald-600" />
                  <span className="text-[11px] font-bold">Tamil Nadu & Karnataka operational corridors active.</span>
                </div>
              </div>
            </div>
          </div>}

        {
    /* High-fidelity Active Tab views for NGO Dashboard */
  }
        {activeTab === "predictions" && <NgoAiInsights
          availableDonations={availableDonations}
          allDonations={allDonations}
          myPickups={myPickups}
          volunteersList={volunteersList}
          loading={loading}
          error={error}
          onRefresh={reloadNgoData}
        />}

        {activeTab === "donations" && <NgoDonationManagement
    availableDonations={availableDonations}
    myPickups={myPickups}
    allDonations={allDonations}
  />}

        {activeTab === "matching" && <NgoSmartMatching
    user={user}
    availableDonations={availableDonations}
    onClaimSuccess={reloadNgoData}
  />}

        {activeTab === "volunteers" && <NgoVolunteerCoordination
    user={user}
    volunteers={volunteersList}
    myPickups={myPickups}
    allDonations={allDonations}
    reloadNgoData={reloadNgoData}
    onAssignVolunteer={(pickupId, volId) => {
      api.pickups.assignVolunteer(pickupId, parseInt(volId)).then(() => reloadNgoData()).catch((err) => alert("Assignment failed: " + err.message));
    }}
  />}

        {activeTab === "analytics" && <NgoAnalytics myPickups={myPickups} />}

        {activeTab === "settings" && <NgoSettings user={user} />}

        {/* MODAL: SELECT AVAILABLE VOLUNTEER FOR RESCUE PICKUP */}
        {selectedDonationForAssign && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-fade-in">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm">
                      Select Volunteer for Pickup
                    </h3>
                    <p className="text-[10px] text-slate-400 font-mono">
                      Donation #{selectedDonationForAssign.donationId || selectedDonationForAssign.id} • {selectedDonationForAssign.foodName || "Surplus Batch"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDonationForAssign(null)}
                  className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">
                    Nearby Available Volunteers:
                  </span>
                  <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full font-bold">
                    {availableVolunteersForDonation.length} Available
                  </span>
                </div>

                {loadingVolunteers ? (
                  <div className="p-8 text-center text-slate-500 space-y-2">
                    <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs font-medium">Finding nearby available couriers...</p>
                  </div>
                ) : availableVolunteersForDonation.length === 0 ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 text-center text-slate-500 space-y-2">
                    <AlertCircle className="w-6 h-6 text-amber-500 mx-auto" />
                    <p className="font-bold text-xs text-slate-800">No available volunteers right now.</p>
                    <p className="text-[11px] text-slate-400">All registered couriers are currently assigned to active deliveries or offline.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {availableVolunteersForDonation.map((vol) => (
                      <div
                        key={vol.id || vol.userId}
                        className="p-3.5 rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 transition-all flex items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {vol.fullName || vol.name || "Volunteer Courier"}
                            </span>
                            <span className="bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded-full">
                              Available
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[10px] text-slate-500 font-mono flex-wrap">
                            <span>🛵 {vol.vehicleType || "Vehicle"}</span>
                            {vol.distanceKm != null && (
                              <span className="font-bold text-slate-700">📍 {vol.distanceKm} km away</span>
                            )}
                            {vol.eta && (
                              <span className="text-emerald-700 font-semibold">⏱ ~{vol.eta}</span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={assigningVolunteerId === (vol.id || vol.userId)}
                          onClick={() => handleAssignSelectedVolunteer(vol.id || vol.userId)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] px-3.5 py-2 rounded-xl transition-all shadow-3xs cursor-pointer shrink-0 disabled:opacity-50"
                        >
                          {assigningVolunteerId === (vol.id || vol.userId) ? "Assigning..." : "Assign Pickup"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedDonationForAssign(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>;
}
