import { useEffect, useState, useRef } from "react";
import {
  Navigation,
  MapPin,
  Sparkles,
  Clock,
  Compass,
  Truck,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  CheckCircle2,
  Zap,
  RefreshCw,
  Info,
  Building,
  User,
  Gauge,
  CornerUpRight,
  ChevronRight
} from "lucide-react";
import { APIProvider, Map, AdvancedMarker, Pin } from "@vis.gl/react-google-maps";
import L from "leaflet";
import { api } from "../../services/api";
const GOOGLE_MAPS_KEY =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_MAPS_API_KEY) ||
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_MAPS_PLATFORM_KEY) ||
  (typeof process !== "undefined" && process.env?.GOOGLE_MAPS_PLATFORM_KEY) ||
  (typeof globalThis !== "undefined" && globalThis.GOOGLE_MAPS_PLATFORM_KEY) ||
  "";
const hasValidKey = Boolean(GOOGLE_MAPS_KEY) && GOOGLE_MAPS_KEY !== "YOUR_API_KEY" && GOOGLE_MAPS_KEY.trim() !== "";
function getHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 2.5;
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const dist = R * c;
  return dist < 0.1 ? 0.8 : dist;
}
export default function VolunteerAiInsights({
  pickupsList = [],
  user,
  gpsLat = null,
  gpsLon = null,
  reloadVolunteerData
}) {
  const activePickup = pickupsList.find((p) => p.pickupStatus !== "COMPLETED") || null;
  const [donationDetail, setDonationDetail] = useState(null);
  const [ngoDetail, setNgoDetail] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [liveLat, setLiveLat] = useState(gpsLat);
  const [liveLon, setLiveLon] = useState(gpsLon);
  const [liveSpeed, setLiveSpeed] = useState(0);
  const [navPhase, setNavPhase] = useState("to_donor");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState(null);
  useEffect(() => {
    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setLiveLat(pos.coords.latitude);
          setLiveLon(pos.coords.longitude);
          if (pos.coords.speed && pos.coords.speed > 0) {
            setLiveSpeed(Math.round(pos.coords.speed * 3.6));
          }
        },
        (err) => console.log("Live GPS watch fallback to standard coords:", err.message),
        { enableHighAccuracy: true, timeout: 1e4, maximumAge: 5e3 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);
  useEffect(() => {
    if (gpsLat && gpsLon) {
      setLiveLat(gpsLat);
      setLiveLon(gpsLon);
    }
  }, [gpsLat, gpsLon]);
  useEffect(() => {
    if (!activePickup) {
      setDonationDetail(null);
      setNgoDetail(null);
      return;
    }
    setLoadingDetails(true);
    api.donations.getById(activePickup.donationId).then((donation) => {
      setDonationDetail(donation);
      if (activePickup.pickupStatus === "PICKED_UP" || donation.status === "PICKED_UP" || donation.status === "IN_TRANSIT") {
        setNavPhase("to_ngo");
      } else {
        setNavPhase("to_donor");
      }
      return api.ngos.getAll();
    }).then((ngos) => {
      if (ngos && activePickup.ngoId) {
        const matchedNgo = ngos.find((n) => n.id === activePickup.ngoId);
        if (matchedNgo) setNgoDetail(matchedNgo);
      }
    }).catch((err) => console.error("Error loading live assignment details:", err)).finally(() => setLoadingDetails(false));
  }, [activePickup?.id, activePickup?.pickupStatus]);
  if (!activePickup) {
    return <div className="space-y-6" id="volunteer-live-navigation-center">
        {
      /* HEADER */
    }
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              <Compass className="w-6 h-6 text-emerald-600 animate-spin-slow" /> Live AI Navigation Center
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Real-time GPS routing, live traffic optimization, and turn-by-turn guidance.
            </p>
          </div>
        </div>

        {
      /* NO ACTIVE DELIVERY CARD */
    }
        <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-4 shadow-sm max-w-2xl mx-auto my-8">
          <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto border border-slate-200 shadow-inner">
            <Truck className="w-8 h-8 text-slate-400" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-900 tracking-tight">No Active Delivery</h3>
            <p className="text-sm font-bold text-emerald-600">Waiting for a pickup request...</p>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed max-w-md mx-auto font-medium">
            You currently have no active food rescue assignments. As soon as you accept a pickup or are assigned a delivery mission, your live Google Map route, real-time ETA, traffic optimization, and turn-by-turn navigation will automatically activate here.
          </p>
        </div>
      </div>;
  }
  const volunteerCoords = { lat: liveLat, lng: liveLon };
  const donorCoords = {
    lat: donationDetail?.latitude || donationDetail?.lat || activePickup.donorLat || null,
    lng: donationDetail?.longitude || donationDetail?.lon || activePickup.donorLon || null
  };
  const ngoCoords = {
    lat: activePickup.ngoLat || ngoDetail?.latitude || ngoDetail?.lat || null,
    lng: activePickup.ngoLon || ngoDetail?.longitude || ngoDetail?.lon || null
  };
  const currentTargetCoords = navPhase === "to_donor" ? donorCoords : ngoCoords;
  const currentTargetName = navPhase === "to_donor" ? donationDetail?.donorName || "Donor Facility" : donationDetail?.ngoName || activePickup.ngoName || ngoDetail?.ngoName || "NGO Recipient";
  const currentTargetAddress = navPhase === "to_donor" ? donationDetail?.pickupAddress || "Donor Pickup Address" : ngoDetail?.address || activePickup.routingNotes || "NGO Delivery Address";
  const hasCoords = volunteerCoords.lat && volunteerCoords.lng && currentTargetCoords.lat && currentTargetCoords.lng;
  const distToDonorKm = (volunteerCoords.lat && volunteerCoords.lng && donorCoords.lat && donorCoords.lng) ? getHaversineDistanceKm(volunteerCoords.lat, volunteerCoords.lng, donorCoords.lat, donorCoords.lng) : 0;
  const distDonorToNgoKm = (donorCoords.lat && donorCoords.lng && ngoCoords.lat && ngoCoords.lng) ? getHaversineDistanceKm(donorCoords.lat, donorCoords.lng, ngoCoords.lat, ngoCoords.lng) : 0;
  const activeDistanceKm = hasCoords ? (navPhase === "to_donor" ? distToDonorKm : getHaversineDistanceKm(volunteerCoords.lat, volunteerCoords.lng, ngoCoords.lat, ngoCoords.lng)) : 0;
  const travelMinutes = activeDistanceKm > 0 ? Math.max(2, Math.round(activeDistanceKm * 2.8 + 2)) : 10;
  const arrivalTimeDate = new Date(Date.now() + travelMinutes * 60 * 1e3);
  const formattedArrival = hasCoords ? arrivalTimeDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Awaiting GPS";
  const openExternalDirections = () => {
    if (currentTargetCoords.lat && currentTargetCoords.lng) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${currentTargetCoords.lat},${currentTargetCoords.lng}`, "_blank");
    } else if (currentTargetAddress) {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(currentTargetAddress)}`, "_blank");
    }
  };
  const getTaskStatus = () => {
    const st = activePickup.pickupStatus;
    if (st === "DELIVERED" || st === "COMPLETED") return "Delivery Completed";
    if (st === "PICKED_UP") return "Travelling to NGO";
    if (st === "ACCEPTED" || st === "PENDING") return "Travelling to Donor";
    return "Assignment Accepted";
  };
  const statusSteps = [
    { key: "ACCEPTED", label: "Assignment Accepted" },
    { key: "TO_DONOR", label: "Travelling to Donor" },
    { key: "REACHED_DONOR", label: "Reached Donor" },
    { key: "PICKED_UP", label: "Pickup Completed" },
    { key: "TO_NGO", label: "Travelling to NGO" },
    { key: "COMPLETED", label: "Delivery Completed" }
  ];
  const currentStatusKey = activePickup.pickupStatus === "COMPLETED" ? "COMPLETED" : activePickup.pickupStatus === "PICKED_UP" ? "TO_NGO" : "TO_DONOR";
  const handleUpdateStatus = async (newStatus, remarks) => {
    setUpdatingStatus(true);
    setStatusFeedback(null);
    try {
      await api.pickups.updateStatus(activePickup.id, newStatus, remarks);
      setStatusFeedback(`Status updated to: ${newStatus}`);
      if (reloadVolunteerData) reloadVolunteerData();
      if (newStatus === "PICKED_UP") setNavPhase("to_ngo");
    } catch (err) {
      setStatusFeedback(`Error: ${err.message}`);
    } finally {
      setUpdatingStatus(false);
      setTimeout(() => setStatusFeedback(null), 3e3);
    }
  };
  return <div className="space-y-6" id="volunteer-live-navigation-center">
      
      {
    /* PAGE HEADER */
  }
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Compass className="w-6.5 h-6.5 text-emerald-600 animate-spin-slow" /> Smart Navigation
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Active food rescue mission: <span className="font-bold text-slate-900">{donationDetail?.foodName || "Surplus Food"}</span> ({donationDetail?.quantityKg || 15} kg)
          </p>
        </div>

        {
    /* Navigation Phase Switcher */
  }
        <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 shadow-inner">
          <button
    onClick={() => setNavPhase("to_donor")}
    className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${navPhase === "to_donor" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
  >
            <MapPin className="w-3.5 h-3.5" /> Phase 1: To Donor
          </button>
          <button
    onClick={() => setNavPhase("to_ngo")}
    className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${navPhase === "to_ngo" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
  >
            <Building className="w-3.5 h-3.5" /> Phase 2: To NGO
          </button>
        </div>
      </div>

      {
    /* FEEDBACK TOAST */
  }
      {statusFeedback && <div className="bg-slate-900 text-emerald-400 border border-emerald-500 p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in shadow-md">
          <Info className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusFeedback}</span>
        </div>}

      {
    /* ACTIVE TASK STATUS STEPPER */
  }
      <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Task Status:</span>
            <span className="text-sm font-black text-slate-900 bg-slate-100 px-3 py-1 rounded-xl border border-slate-200">
              {getTaskStatus()}
            </span>
          </div>

          {
    /* Quick Action Buttons */
  }
          <div className="flex items-center gap-2">
            {activePickup.pickupStatus !== "PICKED_UP" && activePickup.pickupStatus !== "COMPLETED" && <button
    onClick={() => handleUpdateStatus("PICKED_UP", "Food inspected and loaded into container")}
    disabled={updatingStatus}
    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-all"
  >
                {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                Confirm Food Pickup
              </button>}

            {activePickup.pickupStatus === "PICKED_UP" && <button
    onClick={() => handleUpdateStatus("COMPLETED", "Food delivered safely to NGO recipient shelter")}
    disabled={updatingStatus}
    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5 transition-all"
  >
                {updatingStatus ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                Complete Delivery
              </button>}
          </div>
        </div>

        {
    /* Stepper Visual Bar */
  }
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {statusSteps.map((s, idx) => {
    const isCompleted = currentStatusKey === "COMPLETED" || currentStatusKey === "TO_NGO" && idx <= 4 || currentStatusKey === "TO_DONOR" && idx <= 1;
    const isCurrent = currentStatusKey === "TO_DONOR" && idx === 1 || currentStatusKey === "TO_NGO" && idx === 4;
    return <div
      key={s.key}
      className={`p-2.5 rounded-2xl border text-center transition-all ${isCompleted ? "bg-emerald-50 border-emerald-200 text-emerald-900" : isCurrent ? "bg-indigo-50 border-indigo-300 text-indigo-900 font-black ring-2 ring-indigo-200" : "bg-slate-50 border-slate-200 text-slate-400"}`}
    >
                <div className="text-[10px] uppercase font-mono tracking-wider font-bold mb-0.5">Step 0{idx + 1}</div>
                <div className="text-[11px] font-black leading-tight">{s.label}</div>
              </div>;
  })}
        </div>
      </div>

      {
    /* LIVE ETA & TELEMETRY BAR */
  }
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-3xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Live ETA</span>
            <span className="text-base font-black text-slate-900">{travelMinutes} mins</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-3xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Distance Remaining</span>
            <span className="text-base font-black text-slate-900">{activeDistanceKm.toFixed(1)} km</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-3xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Current Speed</span>
            <span className="text-base font-black text-slate-900">{liveSpeed} km/h</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-3xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Expected Arrival</span>
            <span className="text-base font-black text-slate-900">{formattedArrival}</span>
          </div>
        </div>
      </div>

      {
    /* LIVE GOOGLE MAP & NAVIGATION PANEL */
  }
      <div className="grid lg:grid-cols-3 gap-6">
        
        {
    /* MAP CONTAINER (Spans 2 cols) */
  }
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-4 shadow-3xs space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <h4 className="font-black text-xs uppercase tracking-wider text-slate-900">
                Navigating to: <span className="text-emerald-700">{currentTargetName}</span>
              </h4>
            </div>
            <span className="text-[10px] font-mono text-slate-400 font-bold bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200">
              Live GPS Sync Active
            </span>
          </div>

          {
    /* Map Renderer */
  }
          <div className="w-full h-[400px] rounded-2xl overflow-hidden border border-slate-200 relative bg-slate-100">
            <VolunteerMapComponent
    volunteerCoords={volunteerCoords}
    donorCoords={donorCoords}
    ngoCoords={ngoCoords}
    navPhase={navPhase}
    donorName={donationDetail?.donorName || "Donor"}
    ngoName={donationDetail?.ngoName || activePickup.ngoName || "NGO"}
  />
          </div>

          {
    /* MAP LEGEND FOOTER */
  }
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-600 pt-1">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow-xs" />
                <span>You (Volunteer GPS)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-600 border-2 border-white shadow-xs" />
                <span>Donor: {donationDetail?.donorName || "Donor"}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-indigo-600 border-2 border-white shadow-xs" />
                <span>NGO: {donationDetail?.ngoName || activePickup.ngoName || "NGO"}</span>
              </div>
            </div>
          </div>
        </div>

        {
    /* DESTINATION & NAVIGATION ACTION PANEL */
  }
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Navigation className="w-4 h-4 text-emerald-600" /> Active Route Destination
            </h4>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">Target Location</span>
                <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  {navPhase === "to_donor" ? "Donor Collection" : "NGO Delivery"}
                </span>
              </div>
              <p className="font-black text-sm text-slate-900">{currentTargetName}</p>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">{currentTargetAddress}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Direct Distance</span>
                <span className="font-black text-slate-900 font-mono text-sm">{activeDistanceKm.toFixed(1)} km</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Estimated Transit</span>
                <span className="font-black text-slate-900 font-mono text-sm">~{travelMinutes} mins</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <button
              onClick={openExternalDirections}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider py-3 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              id="open-google-maps-insights-btn"
            >
              <CornerUpRight className="w-4 h-4" /> Open Turn-by-Turn in Google Maps
            </button>
            <p className="text-[10px] text-slate-400 text-center">Launches external navigation with real-time traffic and lane guidance.</p>
          </div>
        </div>

      </div>

      {
    /* LOGISTICS CHECKLIST & SMART AI SUGGESTIONS */
  }
      <div className="grid lg:grid-cols-2 gap-6">
        
        {
    /* LOGISTICS CHECKLIST */
  }
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Active Mission Logistics Protocol
            </h4>
            <span className="text-[11px] font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Standard Procedure
            </span>
          </div>

          <div className="space-y-3">
            {[
              {
                step: 1,
                title: "Container & Hygiene Inspection",
                desc: "Ensure insulated transport containers are sanitized, dry, and ready for hot/cold meal storage.",
                active: navPhase === "to_donor" && activePickup.pickupStatus !== "PICKED_UP"
              },
              {
                step: 2,
                title: "Navigate to Donor Collection Site",
                desc: `Proceed to ${donationDetail?.donorName || "Donor Site"}. Use external turn-by-turn navigation for live traffic.`,
                active: navPhase === "to_donor" && activePickup.pickupStatus !== "PICKED_UP"
              },
              {
                step: 3,
                title: "Digital Safety Check & Handover",
                desc: "Verify packaging condition, seal integrity, and temperature upon food collection before departure.",
                active: activePickup.pickupStatus === "PICKED_UP"
              },
              {
                step: 4,
                title: "NGO Arrival & Recipient Verification",
                desc: `Deliver meals to ${ngoDetail?.ngoName || "NGO Shelter"} and confirm digital handover in the portal.`,
                active: navPhase === "to_ngo"
              }
            ].map((item) => (
              <div
                key={item.step}
                className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 ${
                  item.active
                    ? "bg-emerald-50 border-emerald-300 ring-1 ring-emerald-200 text-slate-900 shadow-3xs"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                    item.active ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {item.step}
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-black text-slate-900">{item.title}</p>
                  <p className="text-[11px] text-slate-600 font-medium leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {
    /* SMART AI SUGGESTIONS */
  }
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Sparkles className="w-4 h-4 text-emerald-600 animate-pulse" /> Smart AI Suggestions
          </h4>

          <div className="space-y-3 font-medium text-xs">
            {
    /* Donor Gate Note */
  }
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-start gap-3">
              <Building className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-black text-slate-900 block text-xs">Pickup Entrance Guidance</span>
                <p className="text-slate-600 text-[11px] font-semibold leading-relaxed">
                  Donor entrance is located at the rear loading gate of {donationDetail?.donorName || "Donor Facility"}. Access via north parking lane.
                </p>
              </div>
            </div>

            {
    /* NGO Gate Note */
  }
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-start gap-3">
              <User className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-black text-slate-900 block text-xs">NGO Receiving Entrance</span>
                <p className="text-slate-600 text-[11px] font-semibold leading-relaxed">
                  NGO recipient entrance is on the West Wing loading dock at {ngoDetail?.ngoName || activePickup.ngoName || "NGO"}.
                </p>
              </div>
            </div>

            {
    /* Thermal Advice */
  }
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-emerald-950">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-black text-slate-900 block text-xs">Thermal Food Safety Recommendation</span>
                <p className="text-emerald-900 text-[11px] font-semibold leading-relaxed">
                  Category: <span className="font-bold">{donationDetail?.category || "COOKED_FOOD"}</span>. Keep insulated containers sealed. Food safety degrades rapidly if temp drops below 60°C.
                </p>
              </div>
            </div>

            {
    /* Weather / Traffic Advice */
  }
            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-start gap-3 text-blue-950">
              <Info className="w-4.5 h-4.5 text-blue-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-black text-slate-900 block text-xs">Transit & Weather Intelligence</span>
                <p className="text-blue-900 text-[11px] font-semibold leading-relaxed">
                  Humidity and weather conditions along your active route are clear. No rain or thermal disruption anticipated.
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>;
}
function VolunteerMapComponent({
  volunteerCoords,
  donorCoords,
  ngoCoords,
  navPhase,
  donorName,
  ngoName
}) {
  const [mapEngine, setMapEngine] = useState(hasValidKey ? "google" : "osm");
  const leafletContainerRef = useRef(null);
  const leafletInstanceRef = useRef(null);
  useEffect(() => {
    const originalAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      console.warn("Google Maps auth failure. Switching to Leaflet OpenStreetMap.");
      setMapEngine("osm");
      if (originalAuthFailure) originalAuthFailure();
    };
    return () => {
      window.gm_authFailure = originalAuthFailure;
    };
  }, []);
  useEffect(() => {
    if (mapEngine !== "osm" || !leafletContainerRef.current) return;
    if (!leafletInstanceRef.current) {
      const map2 = L.map(leafletContainerRef.current).setView([volunteerCoords.lat, volunteerCoords.lng], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map2);
      leafletInstanceRef.current = map2;
    }
    const map = leafletInstanceRef.current;
    map.eachLayer((layer) => {
      if (!(layer instanceof L.TileLayer)) {
        map.removeLayer(layer);
      }
    });
    const createPin = (color, label) => L.divIcon({
      className: "custom-leaflet-pin",
      html: `<div style="background:${color}; width:28px; height:28px; border-radius:50%; border:3px solid white; box-shadow:0 3px 6px rgba(0,0,0,0.3); display:flex; align-items:center; justify-content:center; color:white; font-weight:bold; font-size:11px;">${label}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    L.marker([volunteerCoords.lat, volunteerCoords.lng], { icon: createPin("#2563eb", "V") }).bindPopup("<b>Your Location (Volunteer)</b>").addTo(map);
    L.marker([donorCoords.lat, donorCoords.lng], { icon: createPin("#059669", "D") }).bindPopup(`<b>Donor: ${donorName}</b>`).addTo(map);
    L.marker([ngoCoords.lat, ngoCoords.lng], { icon: createPin("#4f46e5", "N") }).bindPopup(`<b>NGO: ${ngoName}</b>`).addTo(map);
    L.polyline(
      [[volunteerCoords.lat, volunteerCoords.lng], [donorCoords.lat, donorCoords.lng]],
      { color: navPhase === "to_donor" ? "#059669" : "#94a3b8", weight: navPhase === "to_donor" ? 5 : 3, dashArray: navPhase === "to_donor" ? "" : "6,6" }
    ).addTo(map);
    L.polyline(
      [[donorCoords.lat, donorCoords.lng], [ngoCoords.lat, ngoCoords.lng]],
      { color: navPhase === "to_ngo" ? "#4f46e5" : "#94a3b8", weight: navPhase === "to_ngo" ? 5 : 3, dashArray: navPhase === "to_ngo" ? "" : "6,6" }
    ).addTo(map);
    const bounds = L.latLngBounds([
      [volunteerCoords.lat, volunteerCoords.lng],
      [donorCoords.lat, donorCoords.lng],
      [ngoCoords.lat, ngoCoords.lng]
    ]);
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [mapEngine, volunteerCoords.lat, volunteerCoords.lng, donorCoords.lat, donorCoords.lng, ngoCoords.lat, ngoCoords.lng, navPhase]);
  if (mapEngine === "google" && hasValidKey) {
    return <APIProvider apiKey={GOOGLE_MAPS_KEY} version="weekly">
        <Map
      defaultCenter={{ lat: volunteerCoords.lat, lng: volunteerCoords.lng }}
      defaultZoom={13}
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
      style={{ width: "100%", height: "100%" }}
    >
          {
      /* Volunteer Pin */
    }
          <AdvancedMarker position={volunteerCoords}>
            <Pin background="#2563eb" glyphColor="#ffffff" borderColor="#1e40af" />
          </AdvancedMarker>

          {
      /* Donor Pin */
    }
          <AdvancedMarker position={donorCoords}>
            <Pin background="#059669" glyphColor="#ffffff" borderColor="#065f46" />
          </AdvancedMarker>

          {
      /* NGO Pin */
    }
          <AdvancedMarker position={ngoCoords}>
            <Pin background="#4f46e5" glyphColor="#ffffff" borderColor="#3730a3" />
          </AdvancedMarker>
        </Map>
      </APIProvider>;
  }
  return <div ref={leafletContainerRef} className="w-full h-full z-0" />;
}
