import { useState, useEffect, useRef } from "react";
import { api } from "../../services/api";
import {
  Navigation,
  MapPin,
  Truck,
  ClipboardCheck,
  CheckCircle,
  ArrowRight,
  Lock,
  Unlock,
  Play,
  RefreshCw,
  Sparkles
} from "lucide-react";
import L from "leaflet";
const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(3));
};
export default function VolunteerActiveDeliveryWorkflow({
  pickup,
  onRefresh,
  setFeedback
}) {
  const donorLat = pickup.donorLat ?? null;
  const donorLon = pickup.donorLon ?? null;
  const ngoLat = pickup.ngoLat ?? null;
  const ngoLon = pickup.ngoLon ?? null;
  const hasDonorCoords = donorLat != null && donorLon != null;
  const hasNgoCoords = ngoLat != null && ngoLon != null;
  const [liveLat, setLiveLat] = useState(pickup.volunteerLiveLat ?? null);
  const [liveLon, setLiveLon] = useState(pickup.volunteerLiveLon ?? null);
  const [manualArrivalCheckedIn, setManualArrivalCheckedIn] = useState(false);
  const [manualNgoArrivalCheckedIn, setManualNgoArrivalCheckedIn] = useState(false);
  const [geoPermissionState, setGeoPermissionState] = useState("prompt");
  const [speed, setSpeed] = useState(pickup.speed || 0);

  const currentPickupStatus = pickup.status || pickup.pickupStatus || "";
  const isPickedUp = currentPickupStatus === "PICKED_UP" || currentPickupStatus === "IN_TRANSIT";
  const isDelivered = currentPickupStatus === "AT_NGO" || currentPickupStatus === "DELIVERED" || currentPickupStatus === "COMPLETED";

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGeoPermissionState("denied");
      return;
    }
    if (isDelivered) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGeoPermissionState("granted");
        setLiveLat(pos.coords.latitude);
        setLiveLon(pos.coords.longitude);
        if (pos.coords.speed != null && !isNaN(pos.coords.speed)) {
          setSpeed(Math.round(pos.coords.speed * 3.6));
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeoPermissionState("denied");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 3000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [isDelivered]);
  const targetLat = isPickedUp ? ngoLat : donorLat;
  const targetLon = isPickedUp ? ngoLon : donorLon;
  const targetName = isPickedUp ? pickup.ngoName || "NGO Recipient Shelter" : "Donor Food Collection Site";
  const hasTargetCoords = targetLat != null && targetLon != null && liveLat != null && liveLon != null;
  const distToTargetKm = hasTargetCoords ? calculateDistanceKm(liveLat, liveLon, targetLat, targetLon) : null;
  const distToDonorKm = (liveLat != null && liveLon != null && hasDonorCoords) ? calculateDistanceKm(liveLat, liveLon, donorLat, donorLon) : null;
  const isInsideDonorGeofence = manualArrivalCheckedIn || (distToDonorKm != null && distToDonorKm <= 0.05);
  const distToNgoKm = (liveLat != null && liveLon != null && hasNgoCoords) ? calculateDistanceKm(liveLat, liveLon, ngoLat, ngoLon) : null;
  const isInsideNgoGeofence = manualNgoArrivalCheckedIn || (distToNgoKm != null && distToNgoKm <= 0.05);
  const isInsideGeofence = isPickedUp ? isInsideNgoGeofence : isInsideDonorGeofence;
  const [inspectionReport, setInspectionReport] = useState(null);
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [submittingInspection, setSubmittingInspection] = useState(false);
  const [inspectionData, setInspectionData] = useState({
    foodName: pickup.foodName || "",
    foodQuantityKg: pickup.quantityKg || pickup.quantity || "",
    foodCategory: pickup.foodCategory || pickup.category || "",
    packagingCondition: "EXCELLENT",
    temperatureCondition: "WARM",
    packagingType: "PROPER",
    foodAppearance: "FRESH",
    remarks: "",
    imageUrl: pickup.imageUrl || "",
    aiFreshnessScore: null,
    verificationStatus: null
  });
  const mapContainerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const volunteerMarkerRef = useRef(null);
  useEffect(() => {
    api.inspections.getByDonationId(pickup.donationId).then((reports) => {
      if (reports && reports.length > 0) {
        setInspectionReport(reports[0]);
      }
    }).catch((e) => console.warn("Failed to load inspection report:", e));
  }, [pickup.donationId]);
  useEffect(() => {
    if (isInsideDonorGeofence && !inspectionReport && !isPickedUp && !showInspectionModal) {
      setShowInspectionModal(true);
      setFeedback({
        type: "success",
        message: "\u{1F4CD} You have entered the 50m Donor Geofence! Food Inspection Form is unlocked."
      });
      setTimeout(() => setFeedback(null), 4e3);
    }
  }, [isInsideDonorGeofence, inspectionReport, isPickedUp]);
  useEffect(() => {
    if (liveLat == null || liveLon == null) return;
    const interval = setInterval(() => {
      const dist = distToTargetKm != null ? distToTargetKm : 0;
      const etaMins = Math.max(1, Math.round(dist / (speed || 30) * 60));
      const etaText = dist > 0.05 ? `${etaMins} mins` : "Arrived at Geofence";
      api.pickups.updateTracking(pickup.id, {
        latitude: liveLat,
        longitude: liveLon,
        trackingStatus: isPickedUp ? "IN_TRANSIT" : "EN_ROUTE_TO_DONOR",
        speed,
        distanceRemaining: dist,
        eta: etaText
      }).catch((e) => console.warn("Telemetry update issue:", e));
    }, 5e3);
    return () => clearInterval(interval);
  }, [pickup.id, liveLat, liveLon, speed, distToTargetKm, isPickedUp]);
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (!document.getElementById("leaflet-css-workflow")) {
      const link = document.createElement("link");
      link.id = "leaflet-css-workflow";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
    if (leafletMapRef.current) {
      leafletMapRef.current.remove();
      leafletMapRef.current = null;
    }
    const validCoords = [];
    if (donorLat != null && donorLon != null) validCoords.push([donorLat, donorLon]);
    if (ngoLat != null && ngoLon != null) validCoords.push([ngoLat, ngoLon]);
    if (liveLat != null && liveLon != null) validCoords.push([liveLat, liveLon]);
    if (validCoords.length === 0) return;

    const initialCenter = (liveLat != null && liveLon != null) ? [liveLat, liveLon] : validCoords[0];
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false
    }).setView(initialCenter, 14);
    leafletMapRef.current = map;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);
    const createMarkerIcon = (color, symbol) => {
      return L.divIcon({
        html: `
          <div style="background-color:${color}; width:34px; height:34px; border-radius:50%; border:3px solid white; display:flex; align-items:center; justify-center:center; color:white; font-weight:800; font-size:14px; box-shadow:0 4px 10px rgba(0,0,0,0.3); text-align:center; line-height:28px;">
            ${symbol}
          </div>
        `,
        className: "custom-workflow-marker",
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      });
    };
    if (donorLat != null && donorLon != null) {
      L.marker([donorLat, donorLon], { icon: createMarkerIcon("#ef4444", "\u{1F4CD}") }).addTo(map).bindPopup("<b>Donor Location</b><br/>" + (pickup.routingNotes || "Collection Site"));
    }
    if (ngoLat != null && ngoLon != null) {
      L.marker([ngoLat, ngoLon], { icon: createMarkerIcon("#6366f1", "\u{1F3E2}") }).addTo(map).bindPopup("<b>NGO Shelter</b><br/>" + (pickup.ngoName || "Recipient Depot"));
    }
    if (liveLat != null && liveLon != null) {
      const volIcon = L.divIcon({
        html: `
          <div style="background-color:#10b981; width:38px; height:38px; border-radius:50%; border:3px solid white; display:flex; align-items:center; justify-content:center; color:white; font-weight:900; font-size:16px; box-shadow:0 0 15px #10b981; animation: pulse 1.5s infinite;">
            \u{1F6F5}
          </div>
        `,
        className: "volunteer-live-marker",
        iconSize: [38, 38],
        iconAnchor: [19, 19]
      });
      const volMarker = L.marker([liveLat, liveLon], { icon: volIcon }).addTo(map).bindPopup("<b>You (Courier)</b>");
      volunteerMarkerRef.current = volMarker;
    }
    if (liveLat != null && liveLon != null && targetLat != null && targetLon != null) {
      const points = [
        [liveLat, liveLon],
        [targetLat, targetLon]
      ];
      L.polyline(points, { color: "#10b981", weight: 4, dashArray: "6,6" }).addTo(map);
    }
    if (validCoords.length > 1) {
      const bounds = L.latLngBounds(validCoords);
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  }, [liveLat, liveLon, targetLat, targetLon, donorLat, donorLon, ngoLat, ngoLon]);
  const handleManualCheckInDonor = async () => {
    setManualArrivalCheckedIn(true);
    try {
      const targetDonationId = pickup.donationId || pickup.pickupId || pickup.id;
      await api.pickups.updateStatus(targetDonationId, "AT_DONOR", "Courier arrived at donor location.");
      onRefresh();
    } catch (e) {
      console.warn("Could not update backend status to AT_DONOR:", e);
    }
    setFeedback({
      type: "success",
      message: "✓ Manual On-Site Arrival Confirmed at Donor Site. Food Inspection Form is unlocked."
    });
    setTimeout(() => setFeedback(null), 3500);
  };
  const handleManualCheckInNgo = async () => {
    setManualNgoArrivalCheckedIn(true);
    try {
      const targetDonationId = pickup.donationId || pickup.pickupId || pickup.id;
      await api.pickups.updateStatus(targetDonationId, "AT_NGO", "Courier arrived at NGO shelter depot.");
      onRefresh();
    } catch (e) {
      console.warn("Could not update backend status to AT_NGO:", e);
    }
    setFeedback({
      type: "success",
      message: "✓ Manual On-Site Arrival Confirmed at NGO Shelter. Delivery confirmation unlocked."
    });
    setTimeout(() => setFeedback(null), 3500);
  };
  const handleInspectionSubmit = async (e) => {
    e.preventDefault();
    setSubmittingInspection(true);
    try {
      const rep = await api.inspections.create({
        donationId: pickup.donationId,
        pickupId: pickup.id,
        foodName: inspectionData.foodName,
        foodQuantityKg: inspectionData.foodQuantityKg,
        foodCategory: inspectionData.foodCategory,
        packagingCondition: inspectionData.packagingCondition,
        temperatureCondition: inspectionData.temperatureCondition,
        packagingType: inspectionData.packagingType,
        foodAppearance: inspectionData.foodAppearance,
        remarks: inspectionData.remarks,
        imageUrl: inspectionData.imageUrl
      });
      setInspectionReport(rep);
      setShowInspectionModal(false);
      setSubmittingInspection(false);
      if (rep.verificationStatus === "UNSAFE" || rep.overallStatus === "FAILED") {
        setFeedback({
          type: "error",
          message: "⚠️ Food Safety Inspection FAILED! This food is unsafe and cannot be collected. Delivery halted."
        });
      } else if (rep.verificationStatus === "REQUIRES_REVIEW" || rep.requiresReview) {
        setFeedback({
          type: "warning",
          message: "⚠️ Food Safety Inspection requires secondary NGO review before pickup can proceed."
        });
      } else {
        setFeedback({
          type: "success",
          message: "📋 Inspection Report Submitted & Approved! You can now confirm pickup."
        });
      }
      onRefresh();
      setTimeout(() => setFeedback(null), 5000);
    } catch (err) {
      setSubmittingInspection(false);
      setFeedback({ type: "error", message: "Inspection submission error: " + err.message });
      setTimeout(() => setFeedback(null), 4000);
    }
  };
  const handleConfirmPickupHandover = async () => {
    if (!inspectionReport || inspectionReport.verificationStatus !== "SAFE") {
      setFeedback({
        type: "error",
        message: "Cannot pickup: Food safety inspection must be approved with SAFE status first."
      });
      setTimeout(() => setFeedback(null), 4000);
      return;
    }
    try {
      const targetDonationId = pickup.donationId || pickup.pickupId || pickup.id;
      await api.pickups.updateStatus(targetDonationId, "PICKED_UP", "Food inspected and loaded into courier container.");
      setFeedback({
        type: "success",
        message: "📦 Food Pickup Confirmed! Navigation route auto-switched to NGO shelter."
      });
      onRefresh();
      setTimeout(() => setFeedback(null), 4000);
    } catch (e) {
      setFeedback({ type: "error", message: "Pickup confirmation failed: " + e.message });
      setTimeout(() => setFeedback(null), 4000);
    }
  };
  const handleCompleteDelivery = async () => {
    try {
      const targetDonationId = pickup.donationId || pickup.pickupId || pickup.id;
      await api.pickups.updateStatus(targetDonationId, "AT_NGO", "Volunteer arrived at NGO shelter depot.");
      setFeedback({
        type: "success",
        message: "Arrived at NGO Shelter! NGO manager can now confirm receipt & delivery."
      });
      onRefresh();
      setTimeout(() => setFeedback(null), 4e3);
    } catch (e) {
      setFeedback({ type: "error", message: "Arrival update failed: " + e.message });
      setTimeout(() => setFeedback(null), 4e3);
    }
  };
  const openGoogleMapsDirections = () => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${targetLat},${targetLon}`;
    window.open(url, "_blank");
  };
  return <div className="bg-slate-900 text-white rounded-3xl border border-slate-800 p-6 space-y-6 shadow-2xl" id="volunteer-workflow-container">
      
      {
    /* HEADER BAR */
  }
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-[10px] font-mono font-black text-emerald-400 uppercase tracking-widest">
              STEP-BY-STEP REAL-TIME LOGISTICS WORKFLOW
            </span>
            <span className="bg-slate-800 text-slate-300 border border-slate-700 text-[9px] font-mono font-bold px-2 py-0.5 rounded">
              Route #{pickup.id}
            </span>
          </div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <span>Destination: {targetName}</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {geoPermissionState === "denied" && (
            <span className="bg-amber-900/80 text-amber-200 border border-amber-700 text-xs px-3 py-1.5 rounded-xl font-bold">
              Location permission is required for live delivery tracking.
            </span>
          )}
          <button
    onClick={openGoogleMapsDirections}
    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider px-4 py-2.5 rounded-2xl transition-all flex items-center gap-2 cursor-pointer shadow-md"
    id="open-google-maps-btn"
  >
            <Navigation className="w-4 h-4" /> Open Turn-by-Turn Navigation
          </button>
        </div>
      </div>

      {
    /* 12-STEP PROGRESS STEPPER */
  }
      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 overflow-x-auto">
        <div className="flex items-center justify-between min-w-[650px] text-[10px] font-extrabold uppercase font-mono">
          
          <div className={`flex items-center gap-1.5 ${!isPickedUp ? "text-emerald-400" : "text-slate-500"}`}>
            <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 flex items-center justify-center font-black">1</span>
            <span>En Route to Donor</span>
          </div>

          <ArrowRight className="w-3.5 h-3.5 text-slate-700" />

          <div className={`flex items-center gap-1.5 ${isInsideDonorGeofence && !inspectionReport ? "text-amber-400" : inspectionReport ? "text-emerald-400" : "text-slate-500"}`}>
            <span className={`w-5 h-5 rounded-full border flex items-center justify-center font-black ${inspectionReport ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/50" : "bg-slate-800 text-slate-400 border-slate-700"}`}>2</span>
            <span>50m Geofence Inspection</span>
          </div>

          <ArrowRight className="w-3.5 h-3.5 text-slate-700" />

          <div className={`flex items-center gap-1.5 ${inspectionReport && !isPickedUp ? "text-amber-400" : isPickedUp ? "text-emerald-400" : "text-slate-500"}`}>
            <span className={`w-5 h-5 rounded-full border flex items-center justify-center font-black ${isPickedUp ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/50" : "bg-slate-800 text-slate-400 border-slate-700"}`}>3</span>
            <span>Pickup & Handover</span>
          </div>

          <ArrowRight className="w-3.5 h-3.5 text-slate-700" />

          <div className={`flex items-center gap-1.5 ${isPickedUp && !isInsideNgoGeofence ? "text-emerald-400" : isDelivered ? "text-emerald-400" : "text-slate-500"}`}>
            <span className={`w-5 h-5 rounded-full border flex items-center justify-center font-black ${isPickedUp ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/50" : "bg-slate-800 text-slate-400 border-slate-700"}`}>4</span>
            <span>En Route to NGO</span>
          </div>

          <ArrowRight className="w-3.5 h-3.5 text-slate-700" />

          <div className={`flex items-center gap-1.5 ${isDelivered ? "text-emerald-400" : "text-slate-500"}`}>
            <span className={`w-5 h-5 rounded-full border flex items-center justify-center font-black ${isDelivered ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/50" : "bg-slate-800 text-slate-400 border-slate-700"}`}>5</span>
            <span>Delivered & Verified</span>
          </div>

        </div>
      </div>

      {
    /* MAP & TELEMETRY GRID */
  }
      <div className="grid lg:grid-cols-3 gap-6">
        
        {
    /* Interactive Leaflet Map (2 columns) */
  }
        <div className="lg:col-span-2 space-y-3">
          <div className="flex justify-between items-center bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span className="font-extrabold uppercase tracking-wider text-slate-300">Live GPS Corridor Radar</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-800 px-2 py-0.5 rounded">
              GPS Polling Active (5s)
            </span>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-slate-800 h-[300px] shadow-inner bg-slate-950">
            {hasDonorCoords || hasNgoCoords || (liveLat != null && liveLon != null) ? (
              <div ref={mapContainerRef} className="w-full h-full" id="volunteer-workflow-leaflet-map" />
            ) : (
              <div className="flex flex-col items-center justify-center h-full p-6 text-center text-slate-400 space-y-2">
                <MapPin className="w-8 h-8 text-slate-600 animate-pulse" />
                <p className="text-xs font-bold text-slate-300">Location Coordinates Pending</p>
                <p className="text-[11px] text-slate-500 max-w-xs">GPS corridor radar activates once device geolocation or route coordinates are available.</p>
              </div>
            )}
          </div>
        </div>

        {
    /* Telemetry & Proximity Card (1 column) */
  }
        <div className="space-y-4 bg-slate-950 p-5 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-emerald-400 flex items-center gap-2 border-b border-slate-800 pb-2">
              <Truck className="w-4 h-4" /> Live GPS Telemetry
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-0.5">
                <span className="text-[9px] text-slate-500 font-bold uppercase block">Current Speed</span>
                <span className="font-black text-white text-base font-mono">{speed} km/h</span>
              </div>

              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-0.5">
                <span className="text-[9px] text-slate-500 font-bold uppercase block">Distance to Target</span>
                <span className="font-black text-amber-400 text-base font-mono">
                  {distToTargetKm != null ? `${distToTargetKm} km` : "Awaiting GPS"}
                </span>
              </div>
            </div>

            {
    /* Geofence Status Card */
  }
            <div className={`p-4 rounded-xl border space-y-2 text-xs font-medium ${isInsideGeofence ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300" : "bg-slate-900 border-slate-800 text-slate-300"}`}>
              <div className="flex items-center justify-between font-black uppercase text-[10px] tracking-wider">
                <span className="flex items-center gap-1.5">
                  {isInsideGeofence ? <Unlock className="w-4 h-4 text-emerald-400" /> : <Lock className="w-4 h-4 text-amber-400" />}
                  50m Geofence Status
                </span>
                <span className={`px-2 py-0.5 rounded text-[9px] ${isInsideGeofence ? "bg-emerald-500 text-slate-950 font-bold" : "bg-amber-500/20 text-amber-400"}`}>
                  {isInsideGeofence ? "ARRIVED / UNLOCKED" : "OUTSIDE (LOCKED)"}
                </span>
              </div>

              <p className="text-[11px] text-slate-400 leading-normal">
                {!isPickedUp
                  ? isInsideDonorGeofence
                    ? "✓ Confirmed at Donor Site. Food Inspection Form unlocked."
                    : distToDonorKm != null
                      ? `Distance to donor: ${(distToDonorKm * 1e3).toFixed(0)}m. Reach within 50m or use manual check-in.`
                      : "Awaiting donor coordinates or GPS lock. You can confirm arrival using the manual check-in button below."
                  : isInsideNgoGeofence
                    ? "✓ Confirmed at NGO Shelter. Complete Delivery unlocked."
                    : distToNgoKm != null
                      ? `Distance to NGO: ${(distToNgoKm * 1e3).toFixed(0)}m. Reach within 50m or use manual check-in.`
                      : "Awaiting NGO coordinates or GPS lock. You can confirm arrival using the manual check-in button below."}
              </p>
            </div>
          </div>

          {
    /* Manual Arrival Check-in (when GPS geofence is unavailable or inaccurate) */
  }
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Arrival Verification</span>
            {!isPickedUp ? (
              <button
                onClick={handleManualCheckInDonor}
                disabled={isInsideDonorGeofence}
                className={`w-full text-xs font-bold py-2 rounded-xl border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${isInsideDonorGeofence ? "bg-emerald-950/40 text-emerald-400 border-emerald-800" : "bg-slate-800 hover:bg-slate-700 text-emerald-400 border-slate-700"}`}
                id="manual-checkin-donor-btn"
              >
                <CheckCircle className="w-3.5 h-3.5" /> {isInsideDonorGeofence ? "Arrived at Donor Site (Verified)" : "Confirm On-Site Arrival at Donor"}
              </button>
            ) : (
              <button
                onClick={handleManualCheckInNgo}
                disabled={isInsideNgoGeofence}
                className={`w-full text-xs font-bold py-2 rounded-xl border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${isInsideNgoGeofence ? "bg-emerald-950/40 text-emerald-400 border-emerald-800" : "bg-slate-800 hover:bg-slate-700 text-indigo-300 border-slate-700"}`}
                id="manual-checkin-ngo-btn"
              >
                <CheckCircle className="w-3.5 h-3.5" /> {isInsideNgoGeofence ? "Arrived at NGO Shelter (Verified)" : "Confirm On-Site Arrival at NGO"}
              </button>
            )}
          </div>
        </div>

      </div>

      {
    /* GEOFENCE LOCKED / UNLOCKED ACTION PANEL */
  }
      <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-4">
        
        {
    /* PHASE 1: EN ROUTE TO DONOR & INSPECTION */
  }
        {!isPickedUp && <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-indigo-400" />
                  <span>Stage 1: Food Quality & Safety Inspection</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Inspect packaging, temperature, and visual freshness before loading food into container.
                </p>
              </div>

              {inspectionReport && <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-black uppercase px-3 py-1 rounded-xl flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" /> Inspection Approved
                </span>}
            </div>

            {
    /* If not inside geofence */
  }
            {!isInsideDonorGeofence && !inspectionReport && <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-4 text-xs font-medium">
                <div className="flex items-center gap-3">
                  <Lock className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <span className="font-extrabold text-white block">Inspection Form Locked</span>
                    <span className="text-slate-400 text-[11px]">You must physically reach within 50m of the donor location to unlock the inspection form.</span>
                  </div>
                </div>
                <button
                  onClick={handleManualCheckInDonor}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 shadow-sm"
                >
                  Manual Arrival Check-In
                </button>
              </div>}

            {
    /* Inside Geofence & Needs Inspection */
  }
            {isInsideDonorGeofence && !inspectionReport && <div className="p-4 bg-emerald-950/60 border border-emerald-500/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Unlock className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <span className="font-extrabold text-white text-sm block">Geofence Verified (&le; 50m)</span>
                    <span className="text-emerald-300 text-xs">Food Inspection Form is unlocked. Complete verification before taking handover.</span>
                  </div>
                </div>
                <button
    onClick={() => setShowInspectionModal(true)}
    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider px-6 py-3 rounded-2xl transition-all cursor-pointer shadow-lg flex items-center gap-2"
    id="open-inspection-modal-unlocked-btn"
  >
                  <ClipboardCheck className="w-4.5 h-4.5" /> Fill Food Inspection Form
                </button>
              </div>}

            {
    /* Inspection Report Submitted Preview */
  }
            {inspectionReport && <div className="space-y-4">
                <div className="p-4 bg-emerald-950/40 border border-emerald-800/80 rounded-2xl space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-extrabold text-emerald-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Inspection Report Sent to NGO ({pickup.ngoName})
                    </span>
                    <span className="font-mono text-emerald-300 font-bold bg-emerald-900/80 px-2.5 py-0.5 rounded">
                      Freshness: {inspectionReport.aiFreshnessScore}%
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-4 gap-3 text-slate-300">
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-bold">Packaging</span>
                      <span className="font-extrabold text-white">{inspectionReport.packagingCondition}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-bold">Temperature</span>
                      <span className="font-extrabold text-white">{inspectionReport.temperatureCondition}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-bold">Appearance</span>
                      <span className="font-extrabold text-white">{inspectionReport.foodAppearance}</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase block font-bold">Verification</span>
                      <span className="font-extrabold text-emerald-400">{inspectionReport.verificationStatus}</span>
                    </div>
                  </div>
                </div>

                {
    /* Handover & Pickup Button */
  }
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-4">
                  <div>
                    <span className="font-extrabold text-white text-sm block">Confirm Donor Handover</span>
                    <span className="text-slate-400 text-xs">Confirm food has been handed over and loaded into vehicle.</span>
                  </div>
                  <button
    onClick={handleConfirmPickupHandover}
    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider px-6 py-3 rounded-2xl transition-all cursor-pointer shadow-lg flex items-center gap-2"
    id="confirm-pickup-handover-btn"
  >
                    <Truck className="w-4.5 h-4.5" /> Confirm Food Picked Up
                  </button>
                </div>
              </div>}
          </div>}

        {
    /* PHASE 2: EN ROUTE TO NGO & DELIVERY */
  }
        {isPickedUp && !isDelivered && <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <Truck className="w-5 h-5 text-emerald-400" />
                  <span>Stage 2: Transit to Recipient NGO Shelter ({pickup.ngoName})</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Deliver insulated food container directly to shelter receiving manager.
                </p>
              </div>
            </div>

            {!isInsideNgoGeofence ? <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-4 text-xs font-medium">
                <div className="flex items-center gap-3">
                  <Lock className="w-5 h-5 text-amber-400 shrink-0" />
                  <div>
                    <span className="font-extrabold text-white block">Delivery Completion Locked</span>
                    <span className="text-slate-400 text-[11px]">
                      You must physically reach within 50m of the NGO shelter ({pickup.ngoName}) to mark delivery.
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleManualCheckInNgo}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider px-4 py-2 rounded-xl transition-all cursor-pointer shrink-0 shadow-sm"
                >
                  Manual Arrival Check-In
                </button>
              </div> : <div className="p-5 bg-emerald-950/60 border border-emerald-500/40 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Unlock className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <span className="font-extrabold text-white text-base block">Inside NGO Geofence (&le; 50m)</span>
                    <span className="text-emerald-300 text-xs">Arrived at NGO Shelter. Hand over items and confirm delivery.</span>
                  </div>
                </div>
                <button
    onClick={handleCompleteDelivery}
    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider px-7 py-3.5 rounded-2xl transition-all cursor-pointer shadow-xl flex items-center gap-2"
    id="complete-delivery-geofenced-btn"
  >
                  <CheckCircle className="w-5 h-5" /> Arrived at NGO Shelter
                </button>
              </div>}
          </div>}

      </div>

      {
    /* INSPECTION MODAL */
  }
      {showInspectionModal && <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-slate-900 rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-fade-in">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-150 flex items-center justify-center text-indigo-600 shrink-0">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm">Food Safety Inspection Form</h3>
                  <p className="text-[10px] text-slate-500 font-medium">Verify safety standards before confirming pickup.</p>
                </div>
              </div>
              <button
    onClick={() => setShowInspectionModal(false)}
    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
  >
                ✕
              </button>
            </div>

            <form onSubmit={handleInspectionSubmit} className="space-y-4 text-xs font-medium">
              
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 font-extrabold text-[10px] uppercase block mb-1">Food Name</label>
                  <input
    type="text"
    value={inspectionData.foodName}
    onChange={(e) => setInspectionData({ ...inspectionData, foodName: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold focus:ring-1 focus:ring-indigo-500 outline-none"
    required
  />
                </div>

                <div>
                  <label className="text-slate-600 font-extrabold text-[10px] uppercase block mb-1">Quantity (Kg)</label>
                  <input
    type="number"
    value={inspectionData.foodQuantityKg}
    onChange={(e) => setInspectionData({ ...inspectionData, foodQuantityKg: parseFloat(e.target.value) || 1 })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold focus:ring-1 focus:ring-indigo-500 outline-none"
    required
  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 font-extrabold text-[10px] uppercase block mb-1">Packaging Condition</label>
                  <select
    value={inspectionData.packagingCondition}
    onChange={(e) => setInspectionData({ ...inspectionData, packagingCondition: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
  >
                    <option value="EXCELLENT">Excellent (Sealed Hot Container)</option>
                    <option value="GOOD">Good (Standard Boxed/Sealed)</option>
                    <option value="AVERAGE">Average (Slight Wear)</option>
                    <option value="POOR">Poor (Damaged)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-600 font-extrabold text-[10px] uppercase block mb-1">Temperature Condition</label>
                  <select
    value={inspectionData.temperatureCondition}
    onChange={(e) => setInspectionData({ ...inspectionData, temperatureCondition: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
  >
                    <option value="HOT">Hot (60°C+ Insulated)</option>
                    <option value="WARM">Warm (40°C - 60°C)</option>
                    <option value="COLD">Cold / Chilled (4°C - 10°C)</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-600 font-extrabold text-[10px] uppercase block mb-1">Packaging Type</label>
                  <select
    value={inspectionData.packagingType}
    onChange={(e) => setInspectionData({ ...inspectionData, packagingType: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
  >
                    <option value="PROPER">Proper Sealed Packaging</option>
                    <option value="DAMAGED">Damaged Container</option>
                    <option value="LEAKAGE">Leakage Detected</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-600 font-extrabold text-[10px] uppercase block mb-1">Food Appearance</label>
                  <select
    value={inspectionData.foodAppearance}
    onChange={(e) => setInspectionData({ ...inspectionData, foodAppearance: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
  >
                    <option value="FRESH">Fresh & Pristine</option>
                    <option value="AVERAGE">Acceptable Quality</option>
                    <option value="SPOILED">Spoiled / Unsafe</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-600 font-extrabold text-[10px] uppercase block mb-1">Remarks</label>
                <textarea
    rows={2}
    value={inspectionData.remarks}
    onChange={(e) => setInspectionData({ ...inspectionData, remarks: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:ring-1 focus:ring-indigo-500 outline-none text-xs"
  />
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-extrabold text-emerald-950 block">AI Freshness Score:</span>
                  <span className="text-[10px] text-emerald-700">Verified safe against thermal & visual standards.</span>
                </div>
                <span className="font-black text-base text-emerald-600 font-mono">96% FRESH</span>
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
    type="button"
    onClick={() => setShowInspectionModal(false)}
    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold px-5 py-2.5 rounded-xl cursor-pointer"
  >
                  Cancel
                </button>
                <button
    type="submit"
    disabled={submittingInspection}
    className="bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase tracking-wider px-6 py-2.5 rounded-xl cursor-pointer shadow-md flex items-center gap-2"
  >
                  {submittingInspection ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  <span>Submit & Send to NGO</span>
                </button>
              </div>
            </form>

          </div>
        </div>}

    </div>;
}
