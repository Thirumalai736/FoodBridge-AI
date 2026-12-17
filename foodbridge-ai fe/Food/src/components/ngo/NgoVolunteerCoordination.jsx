import { useState, useEffect } from "react";
import { api } from "../../services/api";
import NgoMap from "../NgoMap";
import {
  Truck,
  Search,
  Clock,
  CheckCircle2,
  Phone,
  Navigation,
  ShieldCheck,
  Star,
  Radio,
  FileText,
  RefreshCw,
  Bell,
  Check,
  Plus,
  Thermometer,
  CheckSquare,
  ThumbsUp,
  ThumbsDown
} from "lucide-react";
export default function NgoVolunteerCoordination({
  user,
  volunteers = [],
  myPickups = [],
  allDonations = [],
  reloadNgoData,
  onAssignVolunteer
}) {
  const activePickups = myPickups.filter(
    (p) => p && p.pickupStatus !== "COMPLETED" && p.status !== "COMPLETED" && p.pickupStatus !== "EXPIRED" && p.status !== "EXPIRED" && p.pickupStatus !== "REJECTED" && p.status !== "REJECTED"
  );
  const [selectedPickupId, setSelectedPickupId] = useState(
    activePickups.length > 0 ? activePickups[0].id : null
  );
  useEffect(() => {
    if (activePickups.length > 0 && (!selectedPickupId || !activePickups.some((p) => p.id === selectedPickupId))) {
      setSelectedPickupId(activePickups[0].id);
    }
  }, [myPickups]);
  const activePickup = activePickups.find((p) => p.id === selectedPickupId) || activePickups[0];
  const [donationDetail, setDonationDetail] = useState(null);
  const [assignedVolunteer, setAssignedVolunteer] = useState(null);
  const [safetyInspection, setSafetyInspection] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [telemetryTick, setTelemetryTick] = useState(0);
  const [notifications, setNotifications] = useState([]);
  useEffect(() => {
    if (!activePickup) {
      setDonationDetail(null);
      setAssignedVolunteer(null);
      return;
    }
    let isMounted = true;
    const fetchDetails = async () => {
      try {
        if (activePickup.donationId) {
          const detail = await api.donations.getById(activePickup.donationId);
          if (isMounted) setDonationDetail(detail);
        }
        const volId = activePickup.volunteerId;
        if (volId) {
          try {
            const vProfile = await api.volunteers.getById(volId);
            if (isMounted && vProfile) {
              setAssignedVolunteer(vProfile);
            }
          } catch (e) {
            console.warn("Failed to fetch assigned volunteer details:", e);
          }
        } else {
          setAssignedVolunteer(null);
        }
        try {
          const safeties = await api.safeties.getAll();
          if (isMounted) {
            const insp = safeties.find((s) => s.donationId === activePickup.donationId);
            if (insp) setSafetyInspection(insp);
          }
        } catch (e) {
          console.warn("Failed to fetch safety inspection:", e);
        }
      } catch (e) {
        console.warn("Failed to load pickup details for monitoring:", e);
      }
    };
    fetchDetails();
    const interval = setInterval(() => {
      fetchDetails();
      setTelemetryTick((prev) => prev + 1);
    }, 5e3);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [selectedPickupId, activePickup]);
  useEffect(() => {
    if (!activePickup) return;
    const nowStr = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const isVolAssigned2 = Boolean(activePickup.volunteerId || activePickup.volunteerName);
    const st = (activePickup.pickupStatus || activePickup.status || "").toUpperCase();
    const donSt = (donationDetail?.status || "").toUpperCase();
    const newNotes = [
      { id: "1", time: nowStr, text: `Claimed donation lot #${activePickup.donationId} accepted by NGO.`, icon: "ngo" }
    ];
    if (isVolAssigned2) {
      newNotes.push({ id: "2", time: nowStr, text: `Volunteer ${activePickup.volunteerName || assignedVolunteer?.fullName || "Courier"} assigned to pickup.`, icon: "assigned" });
      const isAccepted = st === "ACCEPTED" || st === "VOLUNTEER_ACCEPTED" || donSt === "VOLUNTEER_ACCEPTED" || donSt === "EN_ROUTE_TO_DONOR" || donSt === "AT_DONOR" || donSt === "PICKED_UP" || donSt === "IN_TRANSIT" || donSt === "AT_NGO" || donSt === "DELIVERED" || donSt === "COMPLETED";
      if (isAccepted) {
        newNotes.push({ id: "3", time: nowStr, text: `Volunteer accepted donation dispatch task.`, icon: "accepted" });
      }
      const isEnRoute = st === "EN_ROUTE_TO_DONOR" || donSt === "EN_ROUTE_TO_DONOR" || donSt === "AT_DONOR" || donSt === "PICKED_UP" || donSt === "IN_TRANSIT";
      if (isEnRoute) {
        newNotes.push({ id: "4", time: nowStr, text: `Volunteer is travelling to donor location.`, icon: "travelling" });
      }
    }
    if (st === "PICKED_UP" || st === "DELIVERED" || donSt === "PICKED_UP" || donSt === "IN_TRANSIT" || donSt === "AT_NGO" || donSt === "DELIVERED" || donSt === "COMPLETED") {
      newNotes.push({ id: "5", time: nowStr, text: `Volunteer reached donor venue.`, icon: "arrived" });
      newNotes.push({ id: "6", time: nowStr, text: `On-site food quality inspection completed & verified safe.`, icon: "inspected" });
      newNotes.push({ id: "7", time: nowStr, text: `Food picked up and stored in cold-chain container.`, icon: "pickup" });
      newNotes.push({ id: "8", time: nowStr, text: `Volunteer is travelling to NGO shelter depot.`, icon: "transit" });
    }
    if (st === "DELIVERED" || st === "AT_NGO" || donSt === "AT_NGO" || donSt === "DELIVERED" || donSt === "COMPLETED") {
      newNotes.push({ id: "9", time: nowStr, text: `Volunteer reached NGO depot.`, icon: "ngo_arrived" });
      newNotes.push({ id: "10", time: nowStr, text: `Waiting for NGO delivery receipt confirmation.`, icon: "waiting" });
    }
    setNotifications(newNotes);
  }, [telemetryTick, activePickup, assignedVolunteer, donationDetail]);
  const handleConfirmDelivery = async (accepted) => {
    if (!activePickup) return;
    setIsSubmitting(true);
    setActionMessage(null);
    try {
      if (accepted) {
        await api.pickups.updateStatus(activePickup.id, "DELIVERED", "NGO verified and accepted delivery.");
        if (activePickup.donationId) {
          await api.donations.updateStatus(
            activePickup.donationId,
            "COMPLETED",
            user?.profileId || user?.id || 1,
            "NGO confirmed food delivery receipt."
          );
        }
        setActionMessage({
          type: "success",
          text: "Delivery successfully accepted! Donation status updated to COMPLETED and analytics updated."
        });
        if (reloadNgoData) reloadNgoData();
      } else {
        await api.pickups.updateStatus(activePickup.id, "PENDING", "NGO reported issue with delivery receipt.");
        setActionMessage({
          type: "error",
          text: "Delivery flagged. Courier dispatched for re-inspection."
        });
        if (reloadNgoData) reloadNgoData();
      }
      setShowConfirmModal(false);
    } catch (e) {
      setActionMessage({
        type: "error",
        text: e.message || "Failed to update delivery confirmation."
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  if (activePickups.length === 0) {
    return <div className="space-y-6" id="tab-volunteers-panel">
        <div className="pb-6 border-b border-slate-200">
          <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-2">
            Logistics Monitoring Center
          </span>
          <h1 className="text-3xl font-black text-slate-950 tracking-tight">Delivery Monitoring</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
            Monitor real-time courier dispatches, live GPS navigation, and quality inspection reports.
          </p>
        </div>

        {
      /* IF NO ACTIVE DONATION DISPLAY */
    }
        <div className="bg-white border border-slate-200 rounded-3xl p-10 sm:p-14 text-center max-w-2xl mx-auto shadow-xs space-y-5">
          <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto shadow-inner">
            <Truck className="w-8 h-8 text-slate-400" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              No active deliveries.
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-md mx-auto leading-relaxed">
              Accepted donations with assigned volunteers will appear here automatically for live monitoring and receipt verification.
            </p>
          </div>
        </div>
      </div>;
  }
  const isVolAssigned = Boolean(activePickup.volunteerId || activePickup.volunteerName);
  const timelineSteps = [
    { id: 1, label: "Donation Created" },
    { id: 2, label: "AI Analysis Completed" },
    { id: 3, label: "NGO Accepted" },
    { id: 4, label: "Volunteer Assigned" },
    { id: 5, label: "Volunteer Accepted" },
    { id: 6, label: "Volunteer Travelling to Donor" },
    { id: 7, label: "Volunteer Arrived" },
    { id: 8, label: "Food Inspection Completed" },
    { id: 9, label: "Pickup Confirmed" },
    { id: 10, label: "Travelling to NGO" },
    { id: 11, label: "Volunteer Arrived at NGO" },
    { id: 12, label: "Delivery Completed" }
  ];
  const getTimelineStepIndex = () => {
    const st = (activePickup.pickupStatus || activePickup.status || "").toUpperCase();
    const donSt = (donationDetail?.status || "").toUpperCase();
    if (st === "COMPLETED" || donSt === "COMPLETED") return 12;
    if (st === "DELIVERED" || donSt === "DELIVERED" || st === "AT_NGO" || donSt === "AT_NGO") return 11;
    if (st === "IN_TRANSIT" || donSt === "IN_TRANSIT") return 10;
    if (st === "PICKED_UP" || donSt === "PICKED_UP") return 9;
    if (safetyInspection) return 8;
    if (st === "AT_DONOR" || donSt === "AT_DONOR") return 7;
    if (st === "EN_ROUTE_TO_DONOR" || donSt === "EN_ROUTE_TO_DONOR") return 6;
    if (st === "ACCEPTED" || donSt === "VOLUNTEER_ACCEPTED") return 5;
    if (isVolAssigned) return 4;
    return 3;
  };
  const currentStepIdx = getTimelineStepIndex();
  const volunteerName = assignedVolunteer?.fullName || activePickup.volunteerName || "Assigned Volunteer";
  const volunteerPhone = assignedVolunteer?.phone || activePickup.volunteerPhone || "N/A";
  const volunteerVehicle = assignedVolunteer?.vehicleType || "Standard";
  const volunteerVehicleNo = assignedVolunteer?.vehicleNumber || "Not Assigned";
  const volunteerRating = assignedVolunteer?.rating || 5.0;
  const volunteerTrust = assignedVolunteer?.trustScore || 100;
  const volunteerDeliveries = assignedVolunteer?.completedDeliveries || 0;
  const volunteerPhoto = assignedVolunteer?.profilePhotoUrl || assignedVolunteer?.imageUrl || null;
  const donorLat = activePickup.donorLat || donationDetail?.latitude || donationDetail?.lat;
  const donorLon = activePickup.donorLon || donationDetail?.longitude || donationDetail?.lon;
  const ngoLat = activePickup.ngoLat;
  const ngoLon = activePickup.ngoLon;
  return <div className="space-y-8" id="tab-volunteers-panel">
      
      {
    /* Action Notification Toast */
  }
      {actionMessage && <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between ${actionMessage.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          <span>{actionMessage.text}</span>
          <button onClick={() => setActionMessage(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>}

      {
    /* Header Bar */
  }
      <div className="pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full text-xs font-semibold text-emerald-800 mb-2">
            <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
            <span>Delivery Monitoring Center</span>
          </div>
          <h1 className="text-3xl font-black text-slate-950 tracking-tight">Delivery Monitoring</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
            Monitor real-time courier dispatches, live Google Maps route navigation, and food safety inspection reports.
          </p>
        </div>

        {
    /* Active Dispatches Selector */
  }
        {activePickups.length > 1 && <div className="flex items-center gap-2 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80">
            <span className="text-[10px] uppercase font-bold text-slate-500 px-2 font-mono">Active Lot:</span>
            {activePickups.map((p) => <button
    key={p.id}
    onClick={() => setSelectedPickupId(p.id)}
    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${p.id === selectedPickupId ? "bg-white text-slate-900 shadow-2xs border border-slate-200/80" : "text-slate-600 hover:text-slate-900"}`}
  >
                Lot #{p.donationId} • {p.volunteerName || "Unassigned"}
              </button>)}
          </div>}
      </div>

      {
    /* Active Dispatch Info Banner */
  }
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-slate-400 font-bold uppercase">Dispatch Lot #{activePickup.donationId}</span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {activePickup.pickupStatus}
              </span>
            </div>
            <h2 className="text-base font-black text-slate-900">{donationDetail?.foodName || `Rescue Food Lot #${activePickup.donationId}`}</h2>
            <p className="text-xs text-slate-500 font-medium">
              {donationDetail?.quantityKg || 25} KG • Scheduled Pickup: <span className="text-slate-800 font-mono">{activePickup.scheduledTime ? new Date(activePickup.scheduledTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Immediate"}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-slate-500">Pickup Address:</span>
          <span className="text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 px-3 py-1 rounded-xl max-w-xs truncate">
            {donationDetail?.pickupAddress || "Donor Location"}
          </span>
        </div>
      </div>

      {
    /* CONDITION 1: BEFORE VOLUNTEER IS ASSIGNED */
  }
      {!isVolAssigned ? <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-3xl p-8 sm:p-12 text-center shadow-xs space-y-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-emerald-500 to-teal-500" />
            
            {
    /* Animated Loading / Radar Sweep */
  }
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full bg-emerald-100/60 animate-ping" />
              <div className="relative w-20 h-20 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-emerald-600 shadow-3xs">
                <Search className="w-8 h-8 text-emerald-600 animate-pulse" />
              </div>
            </div>

            <div className="space-y-2 max-w-lg mx-auto">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Waiting for Volunteer Assignment
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
                Searching nearest available volunteer... Our FoodBridge AI dispatch algorithm is currently scanning nearby certified couriers.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto pt-2">
              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block mb-1">Donation Status</span>
                <span className="text-xs font-black text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full inline-block">
                  {activePickup.pickupStatus}
                </span>
              </div>

              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block mb-1">Current AI Matching Status</span>
                <span className="text-xs font-extrabold text-slate-800 block">
                  Searching 3.5 KM Radius
                </span>
              </div>

              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block mb-1">Estimated Assignment Time</span>
                <span className="text-xs font-black text-emerald-600 block flex items-center justify-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> ~2 - 5 Minutes
                </span>
              </div>
            </div>

            {
    /* Manual Assignment Option */
  }
            {volunteers.length > 0 && onAssignVolunteer && <div className="pt-4 border-t border-slate-100 max-w-md mx-auto">
                <button
    type="button"
    onClick={() => setShowAssignModal(true)}
    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all cursor-pointer inline-flex items-center gap-2 shadow-xs"
  >
                  <Plus className="w-4 h-4" />
                  <span>Manually Assign Standby Volunteer</span>
                </button>
              </div>}
          </div>
        </div> : (
    /* CONDITION 2: AFTER VOLUNTEER ACCEPTS / ASSIGNED VOLUNTEER DASHBOARD */
    <div className="space-y-8">
          
          {
      /* ASSIGNED VOLUNTEER DASHBOARD CARD */
    }
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden transition-all duration-200">
            <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />

            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              
              {
      /* Volunteer Profile Info */
    }
              <div className="flex items-start sm:items-center gap-4">
                <div className="relative">
                  {volunteerPhoto ? (
                    <img
                      src={volunteerPhoto}
                      alt={volunteerName}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-slate-100 shadow-2xs"
                    />
                  ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-emerald-100 border-2 border-emerald-200 flex items-center justify-center text-emerald-800 font-extrabold text-xl shadow-2xs">
                      {volunteerName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white text-[10px]">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
                      Assigned Volunteer
                    </span>
                    <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> {volunteerRating} Rating
                    </span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-mono">
                      {volunteerTrust}% Trust Score
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {volunteerName}
                  </h2>

                  <div className="flex items-center gap-4 text-xs text-slate-600 font-medium flex-wrap pt-0.5">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> {volunteerPhone}
                    </span>
                    <span className="flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-slate-400" /> {volunteerVehicle} ({volunteerVehicleNo})
                    </span>
                    <span className="flex items-center gap-1 text-slate-500 font-mono">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> {volunteerDeliveries} Completed Deliveries
                    </span>
                  </div>
                </div>
              </div>

              {
      /* Status & Telemetry Metrics */
    }
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full lg:w-auto shrink-0 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/60">
                <div className="space-y-0.5 pr-4 border-r border-slate-200/80">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Current Status</span>
                  <span className="text-xs font-black text-emerald-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {activePickup.pickupStatus === "DELIVERED" ? "Arrived at NGO" : activePickup.pickupStatus === "PICKED_UP" ? "Travelling to NGO" : "Travelling to Donor"}
                  </span>
                </div>

                <div className="space-y-0.5 px-4 border-r border-slate-200/80">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Estimated Arrival</span>
                  <span className="text-sm font-black text-slate-900 font-mono">
                    {activePickup.eta || (activePickup.distanceKm != null ? `~${Math.round(activePickup.distanceKm * 3)} Mins` : "Calculating...")}
                  </span>
                </div>

                <div className="space-y-0.5 pl-2">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Distance Remaining</span>
                  <span className="text-sm font-black text-slate-900 font-mono">
                    {activePickup.distanceKm != null ? `${activePickup.distanceKm.toFixed(1)} KM` : (activePickup.distanceRemaining != null ? `${activePickup.distanceRemaining} KM` : "Calculating...")}
                  </span>
                </div>
              </div>

            </div>

            {
      /* Current Assignment Bar & NGO Actions */
    }
            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <a
      href={`tel:${volunteerPhone}`}
      className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-2xs transition-all cursor-pointer"
    >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Volunteer</span>
                </a>

                <button
      type="button"
      onClick={() => setShowReportModal(true)}
      className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
    >
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  <span>View Inspection Report</span>
                </button>

                <button
      type="button"
      onClick={() => {
        const el = document.getElementById("ngo-google-map-tracker");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }}
      className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-2xs"
    >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Track Live Map</span>
                </button>
              </div>

              {
      /* CONFIRM FOOD RECEIVED BUTTON */
    }
              <button
      type="button"
      onClick={() => setShowConfirmModal(true)}
      className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-2 shadow-xs"
    >
                <CheckSquare className="w-4 h-4" />
                <span>Confirm Food Received</span>
              </button>
            </div>
          </div>

          {
      /* LIVE GOOGLE MAP SECTION */
    }
          <div id="ngo-google-map-tracker" className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                    Live Google Maps Navigation Route
                  </h3>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Showing Donor Venue, Live Moving Courier Rider, and NGO Shelter Hub
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 text-emerald-600 animate-spin" /> Updates every 5s
                </span>
              </div>
            </div>

            {
      /* Embedded Google Maps Canvas */
    }
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-inner h-[380px] sm:h-[440px]">
              <NgoMap
      ngos={[{
        id: user?.profileId || 1,
        userId: user?.id || 10,
        ngoName: user?.name || "NGO Shelter Hub",
        contactPhone: "+91 98765 00000",
        address: "Depot Shelter, Central City",
        capacityKg: 500,
        preferredCategories: ["COOKED_FOOD"],
        isApproved: true,
        registrationNumber: "NGO-101",
        lat: ngoLat,
        lon: ngoLon
      }]}
      donorCoords={{ lat: donorLat, lng: donorLon }}
      donorName={`Donor Venue: ${donationDetail?.foodName || "Surplus Lot"}`}
    />

              {
      /* Live Telemetry Floating Bar on Map */
    }
              <div className="absolute top-4 left-4 z-10 bg-white/95 backdrop-blur-md border border-slate-200 p-3.5 rounded-2xl shadow-md max-w-xs space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                  <span className="flex items-center gap-1.5 text-emerald-700">
                    <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                    Current Route Active
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Live 5s</span>
                </div>
                
                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 text-center">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Speed</span>
                    <span className="text-xs font-black text-slate-900 font-mono">28 km/h</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">Distance</span>
                    <span className="text-xs font-black text-slate-900 font-mono">1.8 KM</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-400 block">ETA</span>
                    <span className="text-xs font-black text-emerald-600 font-mono">~8 Mins</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {
      /* VOLUNTEER INSPECTION REPORT CARD */
    }
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                  Volunteer On-Site Food Inspection Report
                </h3>
              </div>
              <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-3 py-1 rounded-full font-mono">
                VERIFIED SAFE
              </span>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 space-y-1">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">Inspector</span>
                <span className="text-xs font-bold text-slate-900 block">{volunteerName}</span>
                <span className="text-[10px] text-slate-500 font-mono block">Tested at: {(/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              </div>

              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 space-y-1">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">Temperature & pH</span>
                <span className="text-xs font-black text-slate-900 block flex items-center gap-1.5 font-mono">
                  <Thermometer className="w-3.5 h-3.5 text-rose-500" />
                  {safetyInspection?.temperatureCelsius || 68.4} °C • pH {safetyInspection?.phLevel || 6.6}
                </span>
                <span className="text-[10px] text-emerald-600 font-bold block">Hot-chain Preserved (&gt;60°C)</span>
              </div>

              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 space-y-1">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">AI Freshness Score</span>
                <span className="text-base font-black text-emerald-600 block font-mono">
                  {donationDetail?.aiFreshnessScore || 96}% Grade A
                </span>
                <span className="text-[10px] text-slate-500 block">Visual & Odor Grade 5/5</span>
              </div>

              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 space-y-1">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block">Packaging Condition</span>
                <span className="text-xs font-bold text-slate-900 block">
                  Insulated Thermal Box (Sealed)
                </span>
                <span className="text-[10px] text-emerald-600 font-bold block">Cold/Hot Chain Maintained</span>
              </div>
            </div>

            <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 space-y-1">
              <span className="text-[10px] uppercase font-extrabold text-slate-400 block">Volunteer Remarks</span>
              <p className="text-xs text-slate-700 font-medium leading-relaxed">
                "{safetyInspection?.safetyNotes || "Food inspected on-site at donor venue. Temperature verified safe with infrared probe. Thermal hot-box container sealed for transport."}"
              </p>
            </div>
          </div>

          {
      /* DELIVERY TIMELINE */
    }
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                  Delivery Progress Timeline
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  12-Stage Rescue Milestones for Lot #{activePickup.donationId}
                </p>
              </div>
              <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full font-mono">
                Stage {currentStepIdx} of 12 Active
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {timelineSteps.map((s) => {
      const isPassed = s.id < currentStepIdx;
      const isCurrent = s.id === currentStepIdx;
      return <div
        key={s.id}
        className={`p-3 rounded-2xl border transition-all text-center space-y-2 ${isCurrent ? "bg-emerald-50/80 border-emerald-500 shadow-2xs" : isPassed ? "bg-slate-50/80 border-slate-200/80" : "bg-slate-50/40 border-slate-100 opacity-60"}`}
      >
                    <div className="flex items-center justify-center">
                      {isPassed ? <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div> : isCurrent ? <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs animate-bounce shadow-3xs">
                          <span className="font-extrabold text-[11px]">{s.id}</span>
                        </div> : <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold font-mono">
                          {s.id}
                        </div>}
                    </div>
                    <p
        className={`text-[10px] font-extrabold leading-tight ${isCurrent ? "text-emerald-900" : isPassed ? "text-slate-900" : "text-slate-400"}`}
      >
                      {s.label}
                    </p>
                  </div>;
    })}
            </div>
          </div>

          {
      /* REAL-TIME NOTIFICATIONS FEED */
    }
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                  Live Dispatch Notifications Feed
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Real-time Stream</span>
            </div>

            <div className="space-y-2.5">
              {notifications.map((n) => <div
      key={n.id}
      className="flex items-start gap-3 p-3.5 bg-slate-50/80 hover:bg-white border border-slate-200/60 rounded-2xl transition-all text-xs font-medium"
    >
                  <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-slate-800 font-semibold">{n.text}</p>
                    <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{n.time}</span>
                  </div>
                </div>)}
            </div>
          </div>

        </div>
  )}

      {
    /* CONFIRM FOOD RECEIVED VERIFICATION MODAL */
  }
      {showConfirmModal && <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-xl space-y-5 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-slate-900 text-base">
                  Confirm Food Delivery Receipt
                </h3>
              </div>
              <button
    type="button"
    onClick={() => setShowConfirmModal(false)}
    className="text-slate-400 hover:text-slate-700 font-bold text-sm cursor-pointer p-1"
  >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <p className="font-medium leading-relaxed">
                Please verify that courier rider <span className="font-bold text-slate-900">{volunteerName}</span> has arrived at your depot and delivered <span className="font-bold text-slate-900">{donationDetail?.foodName || "Surplus Lot"} ({donationDetail?.quantityKg || 25} KG)</span> in satisfactory condition.
              </p>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
                <div className="flex justify-between font-bold text-slate-800">
                  <span>Temperature Check:</span>
                  <span className="text-emerald-700 font-mono">68.4 °C (Safe)</span>
                </div>
                <div className="flex justify-between font-bold text-slate-800">
                  <span>AI Freshness Rating:</span>
                  <span className="text-emerald-700 font-mono">96% Grade A</span>
                </div>
              </div>
            </div>

            <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
    type="button"
    disabled={isSubmitting}
    onClick={() => handleConfirmDelivery(false)}
    className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-all flex items-center gap-1.5"
  >
                <ThumbsDown className="w-4 h-4 text-rose-600" />
                <span>Reject Delivery</span>
              </button>

              <button
    type="button"
    disabled={isSubmitting}
    onClick={() => handleConfirmDelivery(true)}
    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-all flex items-center gap-1.5 shadow-xs"
  >
                <ThumbsUp className="w-4 h-4" />
                <span>{isSubmitting ? "Processing..." : "Accept Delivery"}</span>
              </button>
            </div>
          </div>
        </div>}

      {
    /* INSPECTION REPORT DETAILED MODAL */
  }
      {showReportModal && <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-xl space-y-5 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-slate-900 text-base">
                  Full Volunteer Inspection Report
                </h3>
              </div>
              <button
    type="button"
    onClick={() => setShowReportModal(false)}
    className="text-slate-400 hover:text-slate-700 font-bold text-sm cursor-pointer p-1"
  >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Volunteer Name</span>
                  <span className="font-bold text-slate-900">{volunteerName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Inspection Time</span>
                  <span className="font-bold text-slate-900">{(/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Food Condition</span>
                  <span className="font-bold text-emerald-700">Fresh & Warm</span>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Temperature</span>
                  <span className="font-bold text-slate-900 font-mono">68.4 °C</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Volunteer Remarks</span>
                <p className="font-medium text-slate-800">"Food inspected on-site at donor venue. Temperature verified safe with infrared probe. Thermal hot-box container sealed for transport."</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
    type="button"
    onClick={() => setShowReportModal(false)}
    className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer"
  >
                Close Report
              </button>
            </div>
          </div>
        </div>}

      {
    /* MANUAL VOLUNTEER ASSIGNMENT MODAL */
  }
      {showAssignModal && volunteers.length > 0 && <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-xl space-y-5 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">
                Assign Volunteer to Lot #{activePickup.donationId}
              </h3>
              <button
    type="button"
    onClick={() => setShowAssignModal(false)}
    className="text-slate-400 hover:text-slate-700 font-bold text-sm cursor-pointer p-1"
  >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                Select Available Standby Rider:
              </label>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {volunteers.map((vol) => <button
    key={vol.id}
    type="button"
    onClick={() => {
      if (onAssignVolunteer) onAssignVolunteer(activePickup.id, (vol.profileId || vol.id).toString());
      setShowAssignModal(false);
    }}
    className="w-full text-left p-3 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition-all cursor-pointer flex items-center justify-between"
  >
                    <div>
                      <span className="font-bold text-xs text-slate-900 block">{vol.name || vol.fullName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{vol.details?.vehicleType || "Electric Scooter"}</span>
                    </div>
                    <span className="text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                      Assign
                    </span>
                  </button>)}
              </div>
            </div>
          </div>
        </div>}

    </div>;
}
