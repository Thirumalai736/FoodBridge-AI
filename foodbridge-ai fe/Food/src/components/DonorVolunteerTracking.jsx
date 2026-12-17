import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import NgoMap from "./NgoMap";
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
  Plus
} from "lucide-react";
export default function DonorVolunteerTracking({ donorHistory }) {
  const safeHistory = Array.isArray(donorHistory) ? donorHistory : [];
  const activeDonations = safeHistory.filter(
    (d) => d && d.status !== "COMPLETED" && d.status !== "CANCELLED"
  );
  const [selectedDonationId, setSelectedDonationId] = useState(
    activeDonations.length > 0 ? activeDonations[0]?.id : null
  );
  useEffect(() => {
    if (activeDonations.length > 0 && (!selectedDonationId || !activeDonations.some((d) => d?.id === selectedDonationId))) {
      setSelectedDonationId(activeDonations[0]?.id);
    }
  }, [donorHistory]);
  const activeDonation = activeDonations.find((d) => d?.id === selectedDonationId) || activeDonations[0];
  const [donationDetail, setDonationDetail] = useState(null);
  const [assignedVolunteer, setAssignedVolunteer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [mapFocus, setMapFocus] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [telemetryTick, setTelemetryTick] = useState(0);
  const [volunteerCoords, setVolunteerCoords] = useState(null);
  const [trackingData, setTrackingData] = useState(null);
  const [trackingError, setTrackingError] = useState(null);

  const fetchDetail = async () => {
    if (!selectedDonationId) return;
    try {
      setTrackingError(null);
      const detail = await api.donations.getById(selectedDonationId);
      setDonationDetail(detail);

      try {
        const trackInfo = await api.donations.getTracking(selectedDonationId);
        if (trackInfo) {
          setTrackingData(trackInfo);
          if (trackInfo.volunteer) {
            setAssignedVolunteer(trackInfo.volunteer);
          }
          if (trackInfo.latestLocation && trackInfo.latestLocation.latitude != null && trackInfo.latestLocation.longitude != null) {
            setVolunteerCoords({
              lat: trackInfo.latestLocation.latitude,
              lng: trackInfo.latestLocation.longitude,
              stale: Boolean(trackInfo.latestLocation.stale),
              isLive: Boolean(trackInfo.latestLocation.isLive),
              label: trackInfo.latestLocation.label || (trackInfo.latestLocation.stale ? "Last known profile location" : "Live GPS telemetry")
            });
          } else if (trackInfo.volunteer && trackInfo.volunteer.latitude != null && trackInfo.volunteer.longitude != null) {
            setVolunteerCoords({
              lat: trackInfo.volunteer.latitude,
              lng: trackInfo.volunteer.longitude,
              stale: true,
              isLive: false,
              label: "Last known profile location"
            });
          } else {
            setVolunteerCoords(null);
          }
        }
      } catch (e) {
        console.warn("Failed to fetch donation tracking info:", e);
      }

      const volId = detail.assignedVolunteerId || detail.pickup?.volunteerId || detail.volunteerId;
      if (volId && !assignedVolunteer) {
        try {
          const vProfile = await api.volunteers.getById(volId);
          if (vProfile) {
            setAssignedVolunteer(vProfile);
          }
        } catch (e) {
          console.warn("Failed to fetch volunteer profile details:", e);
        }
      }
    } catch (e) {
      setTrackingError("Unable to load delivery tracking.");
    }
  };

  useEffect(() => {
    fetchDetail();
    
    if (donationDetail && (donationDetail.status === "COMPLETED" || donationDetail.status === "CANCELLED")) {
      return;
    }

    const interval = setInterval(() => {
      fetchDetail();
      setTelemetryTick((prev) => prev + 1);
    }, 5e3);
    return () => {
      clearInterval(interval);
    };
  }, [selectedDonationId, donationDetail?.status]);

  useEffect(() => {
    if (!donationDetail) return;
    const status = donationDetail.status;
    const nowStr = (new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const newNotes = [];
    newNotes.push({ id: "1", time: nowStr, text: "Donation record created and published on FoodBridge AI Network.", icon: "check" });
    if (donationDetail.claimedNgoName || donationDetail.ngoName || status !== "CREATED") {
      newNotes.push({ id: "2", time: nowStr, text: `NGO "${donationDetail.claimedNgoName || donationDetail.ngoName || "Partner NGO"}" accepted food surplus.`, icon: "ngo" });
    }
    const hasVol = Boolean(assignedVolunteer || donationDetail.assignedVolunteerId || donationDetail.volunteerName || trackingData?.volunteer?.name);
    if (hasVol) {
      newNotes.push({ id: "3", time: nowStr, text: `Volunteer ${trackingData?.volunteer?.name || assignedVolunteer?.fullName || donationDetail.volunteerName || "Assigned Courier"} assigned to your donation pickup.`, icon: "vol" });
    }
    if (status === "EN_ROUTE_TO_DONOR" || status === "AT_DONOR") {
      newNotes.push({ id: "4", time: nowStr, text: "Volunteer is travelling to your pickup location.", icon: "travel" });
    }
    if (status === "AT_DONOR") {
      newNotes.push({ id: "5", time: nowStr, text: "Volunteer arrived at pickup location.", icon: "arrived" });
    }
    if (status === "PICKED_UP" || status === "IN_TRANSIT") {
      newNotes.push({ id: "6", time: nowStr, text: "Food picked up and verified safe.", icon: "pickup" });
      newNotes.push({ id: "7", time: nowStr, text: "Volunteer is travelling to NGO shelter depot.", icon: "transit" });
    }
    if (status === "DELIVERED" || status === "COMPLETED") {
      newNotes.push({ id: "8", time: nowStr, text: "Donation delivered successfully to NGO kitchen!", icon: "delivered" });
    }
    setNotifications(newNotes);
  }, [telemetryTick, donationDetail, assignedVolunteer, trackingData]);

  if (trackingError) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center max-w-lg mx-auto shadow-xs space-y-4 my-8">
        <h2 className="text-xl font-black text-slate-900">{trackingError}</h2>
        <button
          onClick={fetchDetail}
          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider px-6 py-3 rounded-2xl cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (activeDonations.length === 0) {
    return <div className="space-y-6" id="tab-volunteers-panel">
        <div className="pb-6 border-b border-slate-200">
          <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-2">
            Live Courier Tracking
          </span>
          <h1 className="text-3xl font-black text-slate-950 tracking-tight">Volunteer Tracking</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
            Monitor real-time courier dispatch, live GPS navigation, and delivery status updates.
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
              You do not have any active donations.
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium max-w-md mx-auto leading-relaxed">
              Donate food to start tracking an assigned volunteer courier live on Google Maps in real-time.
            </p>
          </div>
          <div className="pt-2">
            <Link
      to="/donor/add-donation"
      className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs uppercase tracking-wider font-extrabold px-6 py-3.5 rounded-2xl shadow-xs hover:shadow transition-all cursor-pointer"
    >
              <Plus className="w-4 h-4" />
              <span>Donate Food Now</span>
            </Link>
          </div>
        </div>
      </div>;
  }
  const currentDonation = donationDetail || activeDonation;
  const isVolAssigned = Boolean(
    trackingData?.volunteer?.name || currentDonation.assignedVolunteerId || currentDonation.volunteerName || currentDonation.pickup?.volunteerId || currentDonation.pickup?.volunteerName
  ) && currentDonation.status !== "PENDING" && currentDonation.status !== "PENDING_AI_MATCH" && currentDonation.status !== "WAITING_FOR_VOLUNTEER";
  const timelineSteps = [
    { id: 1, label: "Donation Created", key: "CREATED" },
    { id: 2, label: "NGO Accepted", key: "NGO_ACCEPTED" },
    { id: 3, label: "Volunteer Assigned", key: "VOLUNTEER_ASSIGNED" },
    { id: 4, label: "Volunteer Accepted", key: "VOLUNTEER_ACCEPTED" },
    { id: 5, label: "Travelling to Donor", key: "TRAVELLING_TO_DONOR" },
    { id: 6, label: "Arrived at Donor", key: "ARRIVED_AT_DONOR" },
    { id: 7, label: "Food Picked Up", key: "FOOD_PICKED_UP" },
    { id: 8, label: "Travelling to NGO", key: "TRAVELLING_TO_NGO" },
    { id: 9, label: "Delivered to NGO", key: "DELIVERED" },
    { id: 10, label: "Completed", key: "COMPLETED" }
  ];
  const getTimelineStepIndex = () => {
    const st = (currentDonation.status || "").toUpperCase();
    if (st === "COMPLETED") return 10;
    if (st === "DELIVERED") return 9;
    if (st === "IN_TRANSIT" || st === "AT_NGO") return 8;
    if (st === "PICKED_UP") return 7;
    if (st === "AT_DONOR") return 6;
    if (st === "EN_ROUTE_TO_DONOR") return 5;
    if (st === "VOLUNTEER_ACCEPTED") return 4;
    if (isVolAssigned || st === "VOLUNTEER_ASSIGNED") return 3;
    if (currentDonation.ngoName || currentDonation.claimedByNgoId || currentDonation.claimedNgoName || st === "NGO_ACCEPTED" || st === "CLAIMED_BY_NGO" || st === "WAITING_FOR_VOLUNTEER") return 2;
    return 1;
  };
  const currentStepIdx = getTimelineStepIndex();
  const volunteerName = trackingData?.volunteer?.name || assignedVolunteer?.fullName || currentDonation.volunteerName || currentDonation.pickup?.volunteerName || "Assigned Volunteer";
  const isPhoneAuthorized = Boolean(trackingData?.volunteer?.phoneAvailable && trackingData?.volunteer?.phone);
  const volunteerPhone = isPhoneAuthorized ? trackingData.volunteer.phone : (isVolAssigned ? "Phone hidden until courier accepts" : "N/A");
  const volunteerVehicle = trackingData?.volunteer?.vehicleType || assignedVolunteer?.vehicleType || "Standard";
  const volunteerVehicleNo = trackingData?.volunteer?.vehicleNumber || assignedVolunteer?.vehicleNumber || "Not Assigned";
  const volunteerRating = assignedVolunteer?.rating || 5.0;
  const volunteerTrust = trackingData?.volunteer?.trustScore || assignedVolunteer?.trustScore || 100;
  const volunteerDeliveries = assignedVolunteer?.completedDeliveries || 0;
  const volunteerPhoto = assignedVolunteer?.profilePhotoUrl || assignedVolunteer?.imageUrl || null;
  const donorLat = currentDonation.pickup?.donorLat || currentDonation.latitude || currentDonation.lat;
  const donorLon = currentDonation.pickup?.donorLon || currentDonation.longitude || currentDonation.lon;
  const ngoLat = currentDonation.pickup?.ngoLat || currentDonation.ngoLat;
  const ngoLon = currentDonation.pickup?.ngoLon || currentDonation.ngoLon;
  return <div className="space-y-8" id="tab-volunteers-panel">
      
      {
    /* Top Header & Active Donation Selector */
  }
      <div className="pb-6 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full text-xs font-semibold text-emerald-800 mb-2">
            <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
            <span>Real-time GPS Volunteer Tracking</span>
          </div>
          <h1 className="text-3xl font-black text-slate-950 tracking-tight">Volunteer Tracking</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
            Monitor assigned courier dispatch, live Google Maps route navigation, and delivery milestones.
          </p>
        </div>

        {
    /* Active Donations Switcher */
  }
        {activeDonations.length > 1 && <div className="flex items-center gap-2 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80">
            <span className="text-[10px] uppercase font-bold text-slate-500 px-2 font-mono">Select Lot:</span>
            {activeDonations.map((d) => <button
    key={d.id}
    onClick={() => setSelectedDonationId(d.id)}
    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${d.id === selectedDonationId ? "bg-white text-slate-900 shadow-2xs border border-slate-200/80" : "text-slate-600 hover:text-slate-900"}`}
  >
                #{d.id} • {d.foodName.substring(0, 14)}
              </button>)}
          </div>}
      </div>

      {
    /* Active Donation Header Bar */
  }
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-slate-400 font-bold uppercase">
                {currentDonation?.id ? (String(currentDonation.id).startsWith("DON-") || String(currentDonation.id).startsWith("#") ? String(currentDonation.id) : `#FB-${currentDonation.id}`) : "#FB-DONATION"}
              </span>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {(currentDonation?.category || currentDonation?.foodCategory || "General Food").replace(/_/g, " ")}
              </span>
            </div>
            <h2 className="text-base font-black text-slate-900">{currentDonation.foodName}</h2>
            <p className="text-xs text-slate-500 font-medium">
              {currentDonation.quantityKg} KG • Pickup: <span className="text-slate-800">{currentDonation.pickupAddress}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-slate-500">Destination NGO:</span>
          <span className="text-xs font-extrabold text-slate-900 bg-slate-50 border border-slate-200 px-3 py-1 rounded-xl">
            {currentDonation.ngoName || "Matching Nearby NGO..."}
          </span>
        </div>
      </div>

      {
    /* CONDITION 1: BEFORE VOLUNTEER IS ASSIGNED */
  }
      {!isVolAssigned ? <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-3xl p-8 sm:p-12 text-center shadow-xs space-y-6 relative overflow-hidden">
            {
    /* Top green accent line */
  }
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 via-emerald-500 to-teal-500" />
            
            {
    /* Radar Sweep Animation */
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
                Searching nearby volunteers... Our FoodBridge AI dispatch algorithm is currently notifying verified logistics volunteers within your radius.
              </p>
            </div>

            {
    /* Progress / Status metrics */
  }
            <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto pt-2">
              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block mb-1">Donation Status</span>
                <span className="text-xs font-black text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full inline-block">
                  {(currentDonation?.status || "PENDING").replace(/_/g, " ")}
                </span>
              </div>

              <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-extrabold text-slate-400 block mb-1">Current AI Matching Status</span>
                <span className="text-xs font-extrabold text-slate-800 block">
                  AI Matching Algorithm Active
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
    /* Subtle animated bar */
  }
            <div className="w-full max-w-md mx-auto bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full animate-pulse w-2/3 mx-auto" />
            </div>
          </div>
        </div> : (
    /* CONDITION 2: AFTER A VOLUNTEER ACCEPTS / IS ASSIGNED */
    <div className="space-y-8">
          
          {
      /* ASSIGNED VOLUNTEER DASHBOARD CARD */
    }
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden transition-all duration-200">
            {
      /* Top green accent bar */
    }
            <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />

            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              
              {
      /* Left: Volunteer Profile Info */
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
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white text-[10px]" title="Online Courier">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
                      Assigned Courier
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
      /* Right: Volunteer Status & Quick Metrics */
    }
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full lg:w-auto shrink-0 bg-slate-50/80 p-4 rounded-2xl border border-slate-200/60">
                <div className="space-y-0.5 pr-4 border-r border-slate-200/80">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Current Status</span>
                  <span className="text-xs font-black text-emerald-700 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {currentDonation.status === "PICKED_UP" || currentDonation.status === "IN_TRANSIT" ? "In Transit to NGO" : "En Route to Pickup"}
                  </span>
                </div>

                <div className="space-y-0.5 px-4 border-r border-slate-200/80">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Estimated Arrival</span>
                  <span className="text-sm font-black text-slate-900 font-mono">
                    {trackingData?.estimatedArrival || trackingData?.eta || currentDonation.pickup?.eta || "ETA unavailable"}
                  </span>
                </div>

                <div className="space-y-0.5 pl-2">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Distance Remaining</span>
                  <span className="text-sm font-black text-slate-900 font-mono">
                    {trackingData?.distanceRemainingKm != null ? `${Number(trackingData.distanceRemainingKm).toFixed(1)} KM` : (currentDonation.pickup?.distanceRemaining != null ? `${currentDonation.pickup.distanceRemaining} KM` : "Calculating...")}
                  </span>
                </div>
              </div>

            </div>

            {
      /* VOLUNTEER ACTIONS BAR */
    }
            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {isPhoneAuthorized ? (
                  <a
                    href={`tel:${volunteerPhone}`}
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow-2xs transition-all cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Volunteer</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-500 border border-slate-200 text-xs font-medium px-3.5 py-2.5 rounded-xl font-mono">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isVolAssigned ? "Phone hidden until courier accepts" : "Phone unavailable"}</span>
                  </span>
                )}

                <button
      type="button"
      onClick={() => setShowDetailsModal(true)}
      className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer"
    >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>View Details</span>
                </button>

                <button
      type="button"
      onClick={() => {
        const el = document.getElementById("google-map-tracker");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }}
      className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-2xs"
    >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Track Live</span>
                </button>
              </div>

              <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-800 border border-amber-200/80 px-3 py-1.5 rounded-xl text-xs font-extrabold">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Estimated Arrival: 12 Minutes</span>
              </div>
            </div>
          </div>

          {
      /* LIVE TRACKING GOOGLE MAPS SECTION */
    }
          <div id="google-map-tracker" className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                    Live GPS Telemetry (Google Maps)
                  </h3>
                </div>
                <p className="text-xs text-slate-500 font-medium">
                  Showing Donor Pickup Point, Live Moving Volunteer, and NGO Destination Route
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full font-bold flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 text-emerald-600 animate-spin" /> Auto-updates every 5s
                </span>
              </div>
            </div>

            {
      /* Embedded Google Maps Canvas */
    }
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-inner h-[380px] sm:h-[440px]">
              <NgoMap
      ngos={[{
        id: currentDonation.claimedByNgoId || 1,
        userId: currentDonation.claimedByNgoId || 10,
        ngoName: currentDonation.ngoName || currentDonation.claimedNgoName || "Partner NGO",
        contactPhone: currentDonation.ngoPhone || "Contact in Dispatch",
        address: currentDonation.dropoffAddress || "NGO Delivery Hub",
        capacityKg: currentDonation.quantityKg || 500,
        preferredCategories: ["COOKED_FOOD"],
        isApproved: true,
        registrationNumber: "NGO-VERIFIED",
        lat: ngoLat,
        lon: ngoLon
      }]}
      donorCoords={{ lat: donorLat, lng: donorLon }}
      donorName={`Donor Pickup: ${currentDonation.foodName}`}
      volunteerCoords={volunteerCoords}
      volunteerName={volunteerName}
    />

              {
      /* Floating Overlay Card on Map */
    }
              <div className="absolute top-4 left-4 z-10 bg-white/95 backdrop-blur-md border border-slate-200 p-3.5 rounded-2xl shadow-md max-w-xs space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                  <span className="flex items-center gap-1.5 text-emerald-700">
                    <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                    Live Route Monitored
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Live 5s</span>
                </div>
                <div className="text-[11px] text-slate-600 space-y-1 font-medium">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="truncate">Donor: {currentDonation.pickupAddress}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                    <span className="truncate">
                      Volunteer: {volunteerName} ({volunteerCoords ? (volunteerCoords.label || (volunteerCoords.isLive ? "Live GPS" : "Last known profile location")) : "Location not shared yet"})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
                    <span className="truncate">NGO: {currentDonation.ngoName || currentDonation.claimedNgoName || "Partner NGO"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {
      /* STATUS TIMELINE SECTION */
    }
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                  Delivery Status Timeline
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Lifecycle milestones for Donation #{currentDonation.id}
                </p>
              </div>
              <span className="text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full font-mono">
                Step {currentStepIdx} of {timelineSteps.length} Active
              </span>
            </div>

            {
      /* Step Timeline Horizontal/Grid */
    }
            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
              {timelineSteps.map((s) => {
                const isPassed = s.id < currentStepIdx;
                const isCurrent = s.id === currentStepIdx;
                const milestone = (trackingData?.timeline || []).find(
                  (m) => m && m.status && (
                    m.status.toUpperCase() === s.key ||
                    (s.key === "TRAVELLING_TO_DONOR" && m.status.toUpperCase() === "EN_ROUTE_TO_DONOR") ||
                    (s.key === "ARRIVED_AT_DONOR" && m.status.toUpperCase() === "AT_DONOR") ||
                    (s.key === "FOOD_PICKED_UP" && m.status.toUpperCase() === "PICKED_UP") ||
                    (s.key === "TRAVELLING_TO_NGO" && m.status.toUpperCase() === "IN_TRANSIT")
                  )
                );
                const stepTimestamp = milestone?.timestamp
                  ? new Date(milestone.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : (isPassed ? "Timestamp unavailable" : null);

                return (
                  <div
                    key={s.id}
                    className={`p-3 rounded-2xl border transition-all text-center space-y-1.5 relative ${isCurrent ? "bg-emerald-50/80 border-emerald-500 shadow-2xs" : isPassed ? "bg-slate-50/80 border-slate-200/80" : "bg-slate-50/40 border-slate-100 opacity-60"}`}
                  >
                    <div className="flex items-center justify-center">
                      {isPassed ? (
                        <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : isCurrent ? (
                        <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs animate-bounce shadow-3xs">
                          <span className="font-extrabold text-[11px]">{s.id}</span>
                        </div>
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-xs font-bold font-mono">
                          {s.id}
                        </div>
                      )}
                    </div>
                    <p
                      className={`text-[11px] font-extrabold leading-tight ${isCurrent ? "text-emerald-900" : isPassed ? "text-slate-900" : "text-slate-400"}`}
                    >
                      {s.label}
                    </p>
                    {stepTimestamp && (
                      <span className="text-[9px] font-mono text-slate-500 block">
                        {stepTimestamp}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {
      /* REAL-TIME NOTIFICATIONS FEED SECTION */
    }
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
            <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                  Real-time Courier Notifications
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Live Sync</span>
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
    /* VIEW DETAILS MODAL */
  }
      {showDetailsModal && currentDonation && <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-xl space-y-5 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">
                Donation Details #{currentDonation.id}
              </h3>
              <button
    type="button"
    onClick={() => setShowDetailsModal(false)}
    className="text-slate-400 hover:text-slate-700 font-bold text-sm cursor-pointer p-1"
  >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100 font-medium">
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Food Name</span>
                  <span className="font-bold text-slate-900">{currentDonation.foodName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Category</span>
                  <span className="font-bold text-slate-900">{currentDonation.category}</span>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Quantity</span>
                  <span className="font-bold text-slate-900">{currentDonation.quantityKg} KG</span>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Storage</span>
                  <span className="font-bold text-slate-900">{currentDonation.storageCondition || "Room Temperature"}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Pickup Address</span>
                <p className="font-medium text-slate-800">{currentDonation.pickupAddress}</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Assigned Volunteer</span>
                <p className="font-bold text-slate-900">{volunteerName} ({volunteerPhone})</p>
                <p className="text-[11px] text-slate-500">{volunteerVehicle} • {volunteerVehicleNo}</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
    type="button"
    onClick={() => setShowDetailsModal(false)}
    className="bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl cursor-pointer"
  >
                Close
              </button>
            </div>
          </div>
        </div>}

    </div>;
}
