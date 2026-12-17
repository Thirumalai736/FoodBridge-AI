import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAppSelector, useAppDispatch, setSelectedDonationDetail, setActiveRecommendations, setLoading, setError } from "../store";
import { api } from "../services/api";
import { ArrowLeft, Award, AlertTriangle, ShieldAlert, Phone, CheckCircle, Navigation, User, Calendar, Activity } from "lucide-react";
const safeDate = (val) => {
  if (!val) return "N/A";
  const d = new Date(val);
  return isNaN(d.getTime()) ? "N/A" : d.toLocaleString();
};
export default function DonationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { selectedDonationDetail, activeRecommendations, loading, error } = useAppSelector((state) => state.donations);
  const [claimScheduledTime, setClaimScheduledTime] = useState("");
  const [claimNotes, setClaimNotes] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [claimSuccessMessage, setClaimSuccessMessage] = useState(null);
  useEffect(() => {
    if (!id) return;
    const donationId = parseInt(id);
    dispatch(setLoading(true));
    dispatch(setError(null));

    api.donations.getById(donationId)
      .then((data) => {
        dispatch(setSelectedDonationDetail(data));
        dispatch(setLoading(false));

        if (data) {
          api.recommendations.get(data.category, data.quantityKg, data.pickupAddress)
            .then((ngos) => {
              dispatch(setActiveRecommendations(ngos));
            })
            .catch((recErr) => {
              console.warn("Auxiliary recommendations fetch error (non-fatal):", recErr);
            });
        }
      })
      .catch((err) => {
        let msg = "Unable to load donation details.";
        if (err.status === 404) {
          msg = "Donation not found.";
        } else if (err.status === 401 || err.status === 403) {
          msg = "Your session has expired. Please log in again.";
        } else if (err.message && err.message !== "Failed to fetch") {
          msg = err.message;
        }
        dispatch(setError(msg));
        dispatch(setLoading(false));
      });

    const interval = setInterval(() => {
      api.donations.getById(donationId)
        .then((data) => {
          dispatch(setSelectedDonationDetail(data));
        })
        .catch((err) => console.warn("Background telemetry update failed:", err));
    }, 4000);

    return () => clearInterval(interval);
  }, [id, dispatch]);
  const handleNgoClaim = async () => {
    const cleanRole = (user?.role || "").toUpperCase().replace(/^ROLE_/, "");
    if (!user || (cleanRole !== "NGO" && cleanRole !== "ADMIN") || !id) return;
    setClaiming(true);
    setClaimSuccessMessage(null);
    try {
      const scheduledVal = claimScheduledTime || new Date(Date.now() + 3600 * 1e3).toISOString();
      const notes = claimNotes || `Self pick up. Target direct transit to pantry base.`;
      const pickupResult = await api.donations.claim(parseInt(id), {
        scheduledPickupTime: scheduledVal,
        routingNotes: notes,
        remarks: notes
      });
      const courierAssigned = pickupResult?.status === "VOLUNTEER_ASSIGNED" || pickupResult?.assignmentStatus === "PENDING" || pickupResult?.assignmentStatus === "ACCEPTED";
      const vName = pickupResult?.volunteerName || (pickupResult?.volunteer?.name) || "Courier Courier";
      setClaimSuccessMessage(
        courierAssigned
          ? `NGO claim successful - Courier Dispatched! Assigned Volunteer: ${vName}`
          : `Donation accepted — waiting for an available volunteer.`
      );
      const updated = await api.donations.getById(parseInt(id));
      dispatch(setSelectedDonationDetail(updated));
    } catch (e) {
      alert(e.message || "Claim failed.");
    } finally {
      setClaiming(false);
    }
  };
  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-slate-400 font-medium font-mono">Retrieving high-precision relational schemas and sensor indices...</p>
      </div>;
  }
  if (error || !selectedDonationDetail) {
    return <div className="max-w-xl mx-auto p-12 text-center space-y-6">
        <div className="bg-rose-50 border border-rose-100 text-rose-800 text-xs p-4 rounded-xl font-medium flex items-center justify-center gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error || "Donation record not found."}</span>
        </div>
        <button
      onClick={() => navigate(-1)}
      className="bg-white border border-slate-200 rounded-xl px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
    >
          Go Back
        </button>
      </div>;
  }
  const d = selectedDonationDetail;
  const safety = d.safety;
  const prediction = d.prediction;
  const trackingLogs = d.tracking || [];
  const pickup = d.pickup;
  const donorLat = (pickup && pickup.donorLat) || d.latitude || d.lat || null;
  const donorLon = (pickup && pickup.donorLon) || d.longitude || d.lon || null;
  const ngoLat = (pickup && pickup.ngoLat) || null;
  const ngoLon = (pickup && pickup.ngoLon) || null;
  const startLat = (pickup && pickup.startLat) || donorLat;
  const startLon = (pickup && pickup.startLon) || donorLon;
  const currentLat = (pickup && pickup.volunteerLiveLat) || startLat;
  const currentLon = (pickup && pickup.volunteerLiveLon) || startLon;
  const hasRadarCoords = donorLat != null && donorLon != null && ngoLat != null && ngoLon != null;
  const getSvgCoordinates = (clat, clon) => {
    if (!hasRadarCoords || clat == null || clon == null) return { x: 160, y: 90 };
    const latitudes = [startLat, donorLat, ngoLat, currentLat].filter((v) => v != null);
    const longitudes = [startLon, donorLon, ngoLon, currentLon].filter((v) => v != null);
    const minLat = Math.min(...latitudes) - 5e-3;
    const maxLat = Math.max(...latitudes) + 5e-3;
    const minLon = Math.min(...longitudes) - 5e-3;
    const maxLon = Math.max(...longitudes) + 5e-3;
    const width = 320;
    const height = 180;
    const latRange = maxLat - minLat || 0.01;
    const lonRange = maxLon - minLon || 0.01;
    const x = (clon - minLon) / lonRange * width;
    const y = height - (clat - minLat) / latRange * height;
    return { x: Math.round(x), y: Math.round(y) };
  };
  const startCoord = getSvgCoordinates(startLat, startLon);
  const donorCoord = getSvgCoordinates(donorLat, donorLon);
  const ngoCoord = getSvgCoordinates(ngoLat, ngoLon);
  const currentCoord = getSvgCoordinates(currentLat, currentLon);
  return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8" id="details-page-viewport">
      {
    /* Back controls */
  }
      <div>
        <button
    onClick={() => navigate(-1)}
    className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
  >
          <ArrowLeft className="w-4 h-4" /> Back to Prior Panel
        </button>
      </div>

      {claimSuccessMessage && <div className="bg-emerald-50 border-2 border-emerald-300 text-emerald-900 rounded-2xl p-4 flex items-start gap-3 shadow-md animate-fade-in" id="claim-success-banner">
          <CheckCircle className="w-6 h-6 text-emerald-650 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-black uppercase tracking-wider text-emerald-950">Success</h3>
            <p className="text-xs font-bold text-emerald-800">{claimSuccessMessage}</p>
          </div>
        </div>}

      {
    /* Main Title Banner with status badge */
  }
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm" id="details-header-banner">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 bg-emerald-50 text-emerald-800 border border-emerald-100 px-2.5 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5" />
            <span>Relational Batch Registered #FB-B-{1e3 + d.id}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">{d.foodName}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400 font-medium">
            <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-slate-350" /> Donor: <b className="text-slate-700 font-semibold">{d.donorName}</b></span>
            <span className="text-slate-200">•</span>
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-slate-350" /> Listed: {safeDate(d.createdAt)}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 p-3 rounded-2xl shrink-0">
          <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Transport Status:</span>
          <span className={`px-2.5 py-1 rounded-lg text-xs uppercase font-extrabold border ${d.status === "PENDING" ? "bg-amber-50 border-amber-200 text-amber-800" : d.status === "ACCEPTED" ? "bg-sky-50 border-sky-150 text-sky-800" : d.status === "PICKED_UP" ? "bg-indigo-50 border-indigo-150 text-indigo-800" : d.status === "COMPLETED" ? "bg-emerald-50 border-emerald-150 text-emerald-850" : "bg-rose-50 border-rose-150 text-rose-800"}`}>
            {d.status}
          </span>
        </div>
      </div>

      {
    /* Two Column details structure */
  }
      <div className="grid lg:grid-cols-12 gap-8" id="details-split-body">
        
        {
    /* Left 8 Columns: Core telemetry */
  }
        <div className="lg:col-span-8 space-y-8">
          
          {
    /* Feature 1: Real-Time Live Volunteer Transit Radar Map */
  }
          {pickup && <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 text-slate-100 shadow-xl" id="details-transit-radar">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping inline-block" />
                  <h3 className="font-black text-xs uppercase tracking-wider text-white">
                    🚚 Live Volunteer Transit Radar
                  </h3>
                </div>
                <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono font-bold px-2.5 py-0.5 rounded-full uppercase">
                  Connected
                </span>
              </div>

              {
    /* Map Canvas */
  }
              {hasRadarCoords ? (
                <div className="relative bg-slate-950 border border-slate-800/80 rounded-2xl overflow-hidden h-[180px] flex items-center justify-center">
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 180" preserveAspectRatio="none">
                    {/* Grid lines */}
                    <g stroke="#1E293B" strokeWidth="0.5" strokeDasharray="3,3">
                      <line x1="40" y1="0" x2="40" y2="180" />
                      <line x1="80" y1="0" x2="80" y2="180" />
                      <line x1="120" y1="0" x2="120" y2="180" />
                      <line x1="160" y1="0" x2="160" y2="180" />
                      <line x1="200" y1="0" x2="200" y2="180" />
                      <line x1="240" y1="0" x2="240" y2="180" />
                      <line x1="280" y1="0" x2="280" y2="180" />
                      <line x1="0" y1="30" x2="320" y2="30" />
                      <line x1="0" y1="60" x2="320" y2="60" />
                      <line x1="0" y1="90" x2="320" y2="90" />
                      <line x1="0" y1="120" x2="320" y2="120" />
                      <line x1="0" y1="150" x2="320" y2="150" />
                    </g>

                    {/* Route Paths */}
                    <path
                      d={`M ${startCoord.x} ${startCoord.y} L ${donorCoord.x} ${donorCoord.y} L ${ngoCoord.x} ${ngoCoord.y}`}
                      fill="none"
                      stroke="#475569"
                      strokeWidth="2.5"
                      strokeDasharray="4,4"
                    />

                    {/* Active completed paths */}
                    {pickup.trackingStatus === "Travelling to Donor" && (
                      <line
                        x1={startCoord.x}
                        y1={startCoord.y}
                        x2={currentCoord.x}
                        y2={currentCoord.y}
                        stroke="#10B981"
                        strokeWidth="2.5"
                      />
                    )}

                    {(pickup.trackingStatus === "Food Picked Up" || pickup.trackingStatus === "Travelling to NGO" || pickup.trackingStatus === "Delivered") && (
                      <>
                        <line
                          x1={startCoord.x}
                          y1={startCoord.y}
                          x2={donorCoord.x}
                          y2={donorCoord.y}
                          stroke="#10B981"
                          strokeWidth="2.5"
                        />
                        {pickup.trackingStatus === "Travelling to NGO" && (
                          <line
                            x1={donorCoord.x}
                            y1={donorCoord.y}
                            x2={currentCoord.x}
                            y2={currentCoord.y}
                            stroke="#3B82F6"
                            strokeWidth="2.5"
                          />
                        )}
                        {pickup.trackingStatus === "Delivered" && (
                          <line
                            x1={donorCoord.x}
                            y1={donorCoord.y}
                            x2={ngoCoord.x}
                            y2={ngoCoord.y}
                            stroke="#3B82F6"
                            strokeWidth="2.5"
                          />
                        )}
                      </>
                    )}

                    {/* Base Station Marker */}
                    <circle cx={startCoord.x} cy={startCoord.y} r="5" fill="#64748B" />

                    {/* Donor Marker */}
                    <g transform={`translate(${donorCoord.x}, ${donorCoord.y})`}>
                      <circle cx="0" cy="0" r="6" fill="#10B981" className="animate-ping" />
                      <circle cx="0" cy="0" r="5" fill="#059669" />
                    </g>

                    {/* NGO Marker */}
                    <g transform={`translate(${ngoCoord.x}, ${ngoCoord.y})`}>
                      <circle cx="0" cy="0" r="6" fill="#3B82F6" className="animate-ping" />
                      <circle cx="0" cy="0" r="5" fill="#2563EB" />
                    </g>

                    {/* Courier Marker */}
                    <g transform={`translate(${currentCoord.x}, ${currentCoord.y})`}>
                      <rect x="-4" y="-4" width="8" height="8" rx="2" fill="#E2E8F0" stroke="#EF4444" strokeWidth="2" />
                    </g>
                  </svg>

                  {/* Floating Labels */}
                  <div className="absolute left-3 top-3 bg-slate-900/85 border border-slate-800 text-[8px] font-mono font-bold text-slate-400 px-1.5 py-0.5 rounded">
                    GPS BROADCAST TELEMETRY
                  </div>
                  <div className="absolute right-3 top-3 flex gap-1 text-[8.5px] font-mono font-bold">
                    <span className="bg-emerald-950 border border-emerald-800 text-emerald-400 px-1.5 py-0.5 rounded">Donor</span>
                    <span className="bg-blue-950 border border-blue-900 text-blue-400 px-1.5 py-0.5 rounded">NGO Shelter</span>
                  </div>

                  <div className="absolute bottom-3 left-3 bg-slate-950/90 border border-slate-800 text-[8.5px] font-mono px-2 py-0.5 rounded flex gap-2">
                    <span className="text-slate-400">LAT: <span className="text-white font-extrabold">{pickup.volunteerLiveLat != null ? pickup.volunteerLiveLat.toFixed(5) : "Awaiting Signal"}</span></span>
                    <span className="text-slate-400 font-mono">|</span>
                    <span className="text-slate-400">LON: <span className="text-white font-extrabold">{pickup.volunteerLiveLon != null ? pickup.volunteerLiveLon.toFixed(5) : "Awaiting Signal"}</span></span>
                  </div>
                </div>
              ) : (
                <div className="relative bg-slate-950 border border-slate-800/80 rounded-2xl overflow-hidden h-[180px] flex items-center justify-center p-6 text-center">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-300">Transit Radar Standby</p>
                    <p className="text-[10px] text-slate-500 max-w-xs">GPS corridor radar visual activates once courier GPS and delivery destination are registered.</p>
                  </div>
                </div>
              )}

              {
    /* Live metrics info */
  }
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950 border border-slate-800/60 p-3 rounded-xl">
                  <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wider">Live Speed</span>
                  <span className="text-xs font-black text-white font-mono block mt-0.5">
                    {pickup.speed || 0} km/h
                  </span>
                </div>
                <div className="bg-slate-950 border border-slate-800/60 p-3 rounded-xl">
                  <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wider">Distance Left</span>
                  <span className="text-xs font-black text-white font-mono block mt-0.5">
                    {pickup.distanceRemaining !== void 0 ? `${pickup.distanceRemaining} KM` : "Calculating..."}
                  </span>
                </div>
                <div className="bg-slate-950 border border-slate-800/60 p-3 rounded-xl">
                  <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wider">Transit ETA</span>
                  <span className="text-xs font-black text-white font-mono block mt-0.5">
                    {pickup.eta || "Calculating..."}
                  </span>
                </div>
                <div className="bg-slate-950 border border-slate-800/60 p-3 rounded-xl">
                  <span className="block text-[8px] text-slate-400 font-bold uppercase tracking-wider">Transit Stage</span>
                  <span className="text-xs font-black text-emerald-400 uppercase tracking-wide block mt-0.5 truncate">
                    {pickup.trackingStatus || "In Dispatch"}
                  </span>
                </div>
              </div>

              {
    /* Assigned volunteer badge info */
  }
              <div className="bg-slate-950 border border-slate-800/65 rounded-xl p-3 flex items-center justify-between text-xs font-bold text-slate-350">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-500" />
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase block leading-none mb-0.5">Assigned Deliverer</span>
                    <span className="text-white font-black">{pickup.volunteerName || "Verified Professional Courier"}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>+1 (555) 902-8172</span>
                </div>
              </div>
            </div>}
          
          {
    /* Subsection 1: USER ENTERED DETAILS (Source of Truth) */
  }
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6" id="details-particulars-box">
            <div className="border-b pb-3 border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-3.5 bg-emerald-600 rounded-full inline-block" />
                <span>User Entered Details (Donor Source of Truth)</span>
              </h3>
              <span className="text-[9px] bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded font-mono font-bold uppercase">
                Donor Verification Record
              </span>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-6 text-xs leading-relaxed">
              <div className="space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/70">
                <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide">Food Item / Menu Name</span>
                <span className="text-slate-900 font-black text-base block">{d.foodName}</span>
              </div>

              <div className="space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/70">
                <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide">Registered Surplus Quantity</span>
                <span className="text-emerald-600 font-black text-base block">{d.quantityKg} {d.unit || "KG"}</span>
              </div>
              
              <div className="space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/70">
                <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide">Food Category</span>
                <span className="text-slate-800 font-extrabold text-sm block">{d.category ? d.category.replace(/_/g, " ") : "Cooked Food"}</span>
              </div>

              <div className="space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/70">
                <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide">Meal Type</span>
                <span className="text-slate-800 font-extrabold text-sm block">{d.mealType ? d.mealType.replace(/_/g, " ") : "Not Specified"}</span>
              </div>

              {d.foodType && <div className="space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/70">
                  <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide">Food Type</span>
                  <span className="text-slate-800 font-extrabold text-xs block">{d.foodType.replace(/_/g, " ")}</span>
                </div>}

              {d.packagingType && <div className="space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/70">
                  <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide">Packaging Type</span>
                  <span className="text-slate-800 font-extrabold text-xs block">{d.packagingType.replace(/_/g, " ")}</span>
                </div>}

              {d.foodCondition && <div className="space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/70">
                  <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide">Food Condition</span>
                  <span className="text-slate-800 font-extrabold text-xs block">{d.foodCondition.replace(/_/g, " ")}</span>
                </div>}

              <div className="space-y-1 bg-slate-50/50 p-4 rounded-xl border border-slate-100/70">
                <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide">Preparation Date & Time</span>
                <span className="text-slate-800 font-bold block">{safeDate(d.preparedTime)}</span>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide mb-1 block">Storage Condition & Packaging Details:</span>
                <span className="text-slate-700 bg-slate-50 border border-slate-150 p-4 rounded-2xl block text-xs font-semibold leading-normal">{d.storageCondition}</span>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide mb-1 block">Pickup Address Location:</span>
                <span className="text-slate-700 bg-slate-50 border border-slate-150 p-4 rounded-2xl block text-xs font-semibold leading-normal">{d.pickupAddress}</span>
              </div>

              {d.imageUrl && <div className="sm:col-span-2 space-y-1.5 pt-2">
                  <span className="text-slate-400 font-extrabold uppercase text-[10px] tracking-wide mb-1 block">Surplus Food Quality Verification Photo</span>
                  <div className="relative border border-slate-200 rounded-2xl overflow-hidden bg-slate-50 max-h-[320px] flex items-center justify-center shadow-2xs group">
                    <img
    src={d.imageUrl}
    alt="Surplus Food Verification"
    className="object-cover w-full max-h-[320px] transition-transform duration-300 group-hover:scale-[1.01]"
    referrerPolicy="no-referrer"
  />
                    <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-xs text-white text-[9px] font-bold px-2.5 py-1 rounded-md tracking-wider uppercase">
                      Visual Proof Verified
                    </div>
                  </div>
                </div>}
            </div>
          </div>



          {
    /* Subsection 3: AI ANALYSIS (Derived Information) */
  }
          {prediction && <div className="bg-emerald-950 border border-emerald-800/80 rounded-3xl p-6 sm:p-8 space-y-6 text-slate-100 shadow-lg" id="details-prediction-metrics">
              <div className="flex items-center justify-between border-b border-emerald-800/60 pb-3">
                <h3 className="font-black text-emerald-400 text-xs uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-400" />
                  <span>AI Analysis & Derived Surplus Model</span>
                </h3>
                <span className="text-[9px] bg-emerald-900/90 text-emerald-300 border border-emerald-700 px-2 py-0.5 rounded font-mono font-bold uppercase">
                  ⚡ Prototype ML Prediction
                </span>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 text-center">
                <div className="border border-emerald-800/60 rounded-2xl p-4 bg-slate-900/60 flex flex-col justify-between">
                  <span className="text-[9px] text-slate-400 block font-bold uppercase tracking-wider mb-1">Predicted Leftover</span>
                  <span className="text-2xl font-black text-emerald-400 block font-mono">{prediction.predictedLeftoverKg} {d.unit || "KG"}</span>
                  <span className="text-[9px] text-slate-500 mt-2 block border-t border-slate-800 pt-1">Derived surplus estimate</span>
                </div>

                <div className="border border-emerald-800/60 rounded-2xl p-4 bg-slate-900/60 flex flex-col justify-between">
                  <span className="text-[9px] text-slate-400 block font-bold uppercase tracking-wider mb-1">Waste Risk Rating</span>
                  <span className="text-2xl font-black block text-amber-400 font-mono">{prediction.wasteRiskScore}%</span>
                  <span className="text-[9px] text-slate-500 mt-2 block border-t border-slate-800 pt-1">Calculated risk ratio</span>
                </div>

                <div className="border border-emerald-800/60 rounded-2xl p-4 bg-slate-900/60 flex flex-col justify-between">
                  <span className="text-[9px] text-slate-400 block font-bold uppercase tracking-wider mb-1">AI Confidence Index</span>
                  <span className="text-base font-black block text-blue-400 font-mono">
                    {prediction.confidenceScore != null ? `${prediction.confidenceScore}%` : "Not available — rule-based fallback"}
                  </span>
                  <span className="text-[9px] text-slate-500 mt-2 block border-t border-slate-800 pt-1">Model confidence rating</span>
                </div>
              </div>

              <div className="bg-slate-900/90 p-4 rounded-2xl border border-emerald-900 text-xs text-slate-300 leading-normal font-mono space-y-1">
                <span className="font-bold text-emerald-400 block uppercase tracking-wider text-[9px]">Model Parameters & Prototype Disclaimer:</span>
                <p className="text-[10px] text-slate-400">
                  Event Venue: <strong className="text-slate-200">{prediction.eventType}</strong> | Guest Attendance: <strong className="text-slate-200">{prediction.guestsCount} diners</strong> | Prepared Baseline: <strong className="text-slate-200">{prediction.quantityPreparedKg} {d.unit || "KG"}</strong>
                </p>
                <p className="text-[9.5px] text-slate-400 italic pt-1 border-t border-slate-800">
                  * Note: AI estimates are derived indicators pre-trained on synthetic food waste benchmarks for decision support. Donor food inputs remain the immutable source of truth.
                </p>
              </div>
            </div>}

        </div>

        {
    /* Right Sidebar Column: NGOs matches OR Claim Actions OR tracking Stepper */
  }
        <div className="lg:col-span-4 space-y-8">
          
          {
    /* Stepper Milestones Logs */
  }
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6" id="details-transit-tracking">
            <h3 className="font-black text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-3.5 bg-[#22C55E] justify-start rounded-full inline-block" />
              <span>Transit Checkpoint Logs</span>
            </h3>
            
            {trackingLogs.length === 0 ? <p className="text-xs text-slate-400 text-center py-6 block">Preparing logistics stepper channels...</p> : <div className="space-y-6 relative pl-1">
                {trackingLogs.map((log, index) => <div key={log.id} className="flex gap-4 text-xs leading-normal">
                    <div className="flex flex-col items-center shrink-0">
                      <span className="w-5 h-5 rounded-full bg-[#22C55E] text-white flex items-center justify-center font-bold text-[9px]">
                        {index + 1}
                      </span>
                      {index < trackingLogs.length - 1 && <span className="w-0.5 h-10 bg-slate-150 block mt-1" />}
                    </div>
                    <div className="space-y-1">
                      <span className="font-extrabold text-slate-800 uppercase text-[10px] tracking-wider block">{(log.checkpointStatus || "UPDATE").replace(/_/g, " ")}</span>
                      <p className="text-slate-500 text-[11px] leading-relaxed">{log.remarks}</p>
                      <span className="text-[10px] text-slate-400 font-mono block">{safeDate(log.loggedAt)}</span>
                    </div>
                  </div>)}
              </div>}
          </div>

          {
    /* NGO portal matching blocks or direct actions */
  }
          {user?.role === "NGO" && (d.status === "CREATED" || d.status === "PENDING" || d.status === "MATCHED" || d.status === "NOTIFIED" || d.status === "PENDING_AI_MATCH") && <div className="bg-white border border-indigo-150 rounded-3xl p-6 sm:p-8 space-y-5" id="ngo-claim-module">
              <span className="bg-indigo-50 text-indigo-750 border border-indigo-100 text-[9px] font-black uppercase px-2.5 py-1 rounded-md tracking-wider inline-block">
                NGO Claim Segment
              </span>
              <h3 className="font-extrabold text-slate-900 text-sm">Retrieve Donation Listing</h3>
              <p className="text-xs text-slate-400 leading-normal">
                Specify scheduled arrival period to dispatch your transport vehicle.
              </p>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="block text-slate-500 font-bold mb-1">Target Retrieval Slot</label>
                  <input
    type="datetime-local"
    required
    value={claimScheduledTime}
    onChange={(e) => setClaimScheduledTime(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:border-indigo-550"
  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-slate-500 font-bold mb-1">Logistical Notes</label>
                  <input
    type="text"
    value={claimNotes}
    onChange={(e) => setClaimNotes(e.target.value)}
    placeholder="Provide container sizes, volunteer dispatches..."
    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
  />
                </div>

                <button
    type="button"
    onClick={handleNgoClaim}
    disabled={claiming}
    className="w-full bg-[#22C55E] hover:bg-[#16A34A] text-white py-3.5 rounded-xl font-bold tracking-wider uppercase text-xs transition-all shadow-sm cursor-pointer"
  >
                  {claiming ? "Claiming listings..." : "Confirm Secure Pickup"}
                </button>
              </div>
            </div>}

          {
    /* NGO Recommendation listings for Donors */
  }
          {activeRecommendations.length > 0 && (d.status === "CREATED" || d.status === "PENDING" || d.status === "PENDING_AI_MATCH") && <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-3xs" id="donor-recommendation-block">
              <div className="space-y-1 border-b pb-3 border-slate-150">
                <span className="bg-blue-50 text-blue-800 border border-blue-100 text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wide inline-block font-mono">
                  Smart Match Optimization
                </span>
                <h3 className="font-black text-slate-900 text-sm uppercase tracking-wide">Approved NGOs Nearby</h3>
                <p className="text-[11px] text-slate-400 leading-snug">Closest approved NGOs based on depot capacities and spatial coordinates.</p>
              </div>

              <div className="space-y-4 font-sans">
                {activeRecommendations.map((ngo, idx) => <div key={ngo.ngoId} className="border border-slate-100 rounded-2xl p-4 bg-slate-50/30 space-y-3 text-xs hover:border-secondary transition-colors">
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-black text-slate-800 text-sm block max-w-[70%] truncate" title={ngo.ngoName}>
                        {ngo.ngoName}
                      </span>
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 px-2 py-0.5 rounded text-[9px] font-mono leading-none flex items-center gap-0.5 shrink-0">
                        {ngo.score}% match
                      </span>
                    </div>

                    <div className="grid grid-cols-2 text-slate-400 text-[11px] pb-1 border-b border-dashed border-slate-100 gap-y-1">
                      <span>Proximity: <b className="text-slate-700">{ngo.distanceKm} KM</b></span>
                      <span>Depot Cap: <b className="text-slate-700">{ngo.capacityKg} KG</b></span>
                      {ngo.predictionConfidence && <span className="col-span-2 text-[10.5px]">Prediction Confidence: <b className="text-emerald-700 font-mono">{ngo.predictionConfidence}%</b></span>}
                    </div>

                    <p className="text-slate-500 text-[11px] leading-relaxed flex items-start gap-1">
                      <Navigation className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> 
                      <span className="block">{ngo.address}</span>
                    </p>

                    <div className="flex justify-between items-center gap-1.5 pt-1 text-[10px] text-slate-400 font-mono border-t border-slate-100/60 mt-2">
                      <div className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-450" /> {ngo.phone}
                      </div>
                    </div>

                    {ngo.recommendationReason && <div className="bg-emerald-50/30 text-slate-600 p-2.5 rounded-xl border border-emerald-100/50 mt-2 text-[10px] leading-normal">
                        <span className="font-extrabold text-emerald-800">Recommendation Reason:</span> {ngo.recommendationReason}
                      </div>}
                  </div>)}
              </div>
            </div>}

        </div>

      </div>
    </div>;
}
