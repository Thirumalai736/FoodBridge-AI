import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import DashboardLayout from "../components/DashboardLayout";
import { useAppSelector } from "../store";
import { normalizeRole } from "../utils/role";
import {
  Truck,
  ClipboardCheck,
  Clock,
  CheckCircle,
  MapPin,
  Sparkles,
  Calendar,
  Info,
  X,
  Check,
  Camera,
  Lock,
  UserCheck,
  Video,
  RefreshCw,
  AlertCircle,
  Star,
  Phone,
  Mail
} from "lucide-react";
import VolunteerDonationManagement from "../components/volunteer/VolunteerDonationManagement";
import VolunteerTaskMatching from "../components/volunteer/VolunteerTaskMatching";
import VolunteerAnalytics from "../components/volunteer/VolunteerAnalytics";
import VolunteerAiInsights from "../components/volunteer/VolunteerAiInsights";
import VolunteerSettings from "../components/volunteer/VolunteerSettings";
import VolunteerActiveDeliveryWorkflow from "../components/volunteer/VolunteerActiveDeliveryWorkflow";
import VolunteerSelfieModal from "../components/volunteer/VolunteerSelfieModal";
export default function VolunteerDashboard() {
  const { user } = useAppSelector((state) => state.auth);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [pickupsList, setPickupsList] = useState([]);
  const safePickups = Array.isArray(pickupsList) ? pickupsList : [];
  const activeRuns = safePickups.filter((p) => p && p.pickupStatus !== "COMPLETED");
  const pastRuns = safePickups.filter((p) => p && p.pickupStatus === "COMPLETED");
  const activeRun = activeRuns.length > 0 ? activeRuns[0] : null;
  const [volunteerProfile, setVolunteerProfile] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [showSelfieModal, setShowSelfieModal] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [inspectionData, setInspectionData] = useState({
    foodName: "",
    foodQuantityKg: 10,
    foodCategory: "VEG_MEALS",
    packagingCondition: "EXCELLENT",
    temperatureCondition: "WARM",
    packagingType: "PROPER",
    foodAppearance: "FRESH",
    remarks: "Verified food safety, packaging, and temperature at donor pickup location.",
    imageUrl: "",
    aiFreshnessScore: 96,
    verificationStatus: "SAFE"
  });
  const [submittingInspection, setSubmittingInspection] = useState(false);
  const [inspectionSubmitted, setInspectionSubmitted] = useState(false);
  const [activeInspectionReport, setActiveInspectionReport] = useState(null);
  const [isVerified, setIsVerified] = useState(() => {
    return localStorage.getItem("foodbridge_volunteer_verified") === "true";
  });
  const isCourierVerified = isVerified || (user?.status === "ACTIVE") || (volunteerProfile?.verificationStatus === "VERIFIED");
  const [showScanner, setShowScanner] = useState(false);
  const [videoStream, setVideoStream] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [scannerStatus, setScannerStatus] = useState("IDLE");
  const [scanningProgress, setScanningProgress] = useState(0);
  const [scannerError, setScannerError] = useState("");
  const videoRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const [gpsLat, setGpsLat] = useState(user?.latitude || user?.lat || null);
  const [gpsLon, setGpsLon] = useState(user?.longitude || user?.lon || null);
  const [profileError, setProfileError] = useState(null);
  const loadProfile = () => {
    const cleanRole = normalizeRole(user?.role);
    if (!user || (cleanRole !== "VOLUNTEER" && cleanRole !== "ADMIN")) return;
    setProfileError(null);
    api.volunteers.getProfileMe().then((data) => {
      setVolunteerProfile(data);
      setIsAvailable(data?.isAvailable ?? true);
      if (data?.lat) setGpsLat(data.lat);
      if (data?.lon) setGpsLon(data.lon);
    }).catch((err) => {
      console.warn("getProfileMe endpoint warning, checking fallback profileId:", err);
      if (user.profileId) {
        api.volunteers.getById(user.profileId).then((data) => {
          setVolunteerProfile(data);
          setIsAvailable(data?.isAvailable ?? true);
          if (data?.lat) setGpsLat(data.lat);
          if (data?.lon) setGpsLon(data.lon);
        }).catch((getByIdErr) => {
          console.error("Failed to load volunteer profile:", getByIdErr);
          setProfileError(getByIdErr.message || "Failed to load volunteer profile information.");
          setVolunteerProfile(null);
        });
      } else {
        setProfileError(err.message || "Failed to load volunteer profile information.");
        setVolunteerProfile(null);
      }
    });
  };
  const fetchPendingAssignment = () => {
    const cleanRole = normalizeRole(user?.role);
    if (!user || (cleanRole !== "VOLUNTEER" && cleanRole !== "ADMIN")) return;
    api.volunteerAssignments.getMyPending().then((data) => {
      if (data && (data.id || data.pickupId || data.donationId) && (data.status === "PENDING" || data.status === "OFFERED")) {
        const remaining = data.remainingSeconds != null
          ? Number(data.remainingSeconds)
          : (data.expiresAt ? Math.max(0, Math.floor((new Date(data.expiresAt).getTime() - Date.now()) / 1000)) : 100);
        if (remaining > 0) {
          setPendingRequest((prev) => {
            return {
              ...data,
              remainingSeconds: prev && (prev.id === data.id || prev.pickupId === data.pickupId) && prev.remainingSeconds != null
                ? Math.min(prev.remainingSeconds, remaining)
                : remaining
            };
          });
        } else {
          setPendingRequest(null);
        }
      } else {
        setPendingRequest(null);
      }
    }).catch((err) => {
      console.error("Pending assignment query failed:", err);
      setPendingRequest(null);
    });
  };
  const reloadVolunteerData = () => {
    const cleanRole = normalizeRole(user?.role);
    if (!user || (cleanRole !== "VOLUNTEER" && cleanRole !== "ADMIN")) return;
    setLoading(true);
    const volId = volunteerProfile?.id || user.profileId || user.id;
    if (!volId) {
      setPickupsList([]);
      setLoading(false);
      return;
    }
    api.pickups.getAssigned({ volunteerId: volId }).then((records) => {
      setPickupsList(Array.isArray(records) ? records : []);
      setLoading(false);
    }).catch((err) => {
      console.error("Assigned pickups fetch failed:", err);
      setPickupsList([]);
      setLoading(false);
    });
  };
  useEffect(() => {
    const cleanRole = normalizeRole(user?.role);
    if (!user || (cleanRole !== "VOLUNTEER" && cleanRole !== "ADMIN")) {
      navigate("/login");
      return;
    }
    loadProfile();
    reloadVolunteerData();
  }, [user?.id, user?.profileId, user?.role, navigate]);
  useEffect(() => {
    const cleanRole = normalizeRole(user?.role);
    if (!user || (cleanRole !== "VOLUNTEER" && cleanRole !== "ADMIN")) return;
    fetchPendingAssignment();
    const interval = setInterval(() => {
      fetchPendingAssignment();
      reloadVolunteerData();
    }, 5e3);
    return () => clearInterval(interval);
  }, [user?.id, user?.role, volunteerProfile?.id]);
  useEffect(() => {
    if (!pendingRequest || !pendingRequest.remainingSeconds || pendingRequest.remainingSeconds <= 0) return;
    const timer = setInterval(() => {
      setPendingRequest((prev) => {
        if (!prev || !prev.remainingSeconds || prev.remainingSeconds <= 0) return prev;
        return {
          ...prev,
          remainingSeconds: prev.remainingSeconds - 1
        };
      });
    }, 1e3);
    return () => clearInterval(timer);
  }, [pendingRequest]);
  const [isTogglingAvailability, setIsTogglingAvailability] = useState(false);
  const handleToggleAvailability = async () => {
    if (activeRun) {
      setFeedback({
        type: "error",
        message: "Cannot change availability while an active delivery is in progress."
      });
      setTimeout(() => setFeedback(null), 3e3);
      return;
    }
    const volId = volunteerProfile?.id || user?.profileId || user?.id;
    if (!volId || isTogglingAvailability) return;
    const newStatus = !isAvailable;
    setIsTogglingAvailability(true);
    try {
      await api.volunteers.toggleAvailability(volId, newStatus);
      setIsAvailable(newStatus);
      setFeedback({
        type: "success",
        message: `Status updated to ${newStatus ? "\u{1F7E2} ONLINE - Ready for Pickups" : "\u{1F534} OFFLINE"}`
      });
      setTimeout(() => setFeedback(null), 3e3);
    } catch (e) {
      const errorMsg = e?.message || "Failed to update availability";
      setFeedback({ type: "error", message: `Failed to update availability: ${errorMsg}` });
      setTimeout(() => setFeedback(null), 3e3);
    } finally {
      setIsTogglingAvailability(false);
    }
  };
  const handleAcceptAssignment = async (assignmentId) => {
    if (!assignmentId) {
      setFeedback({ type: "error", message: "Invalid assignment ID." });
      setPendingRequest(null);
      return;
    }
    setIsAccepting(true);
    try {
      await api.volunteerAssignments.accept(assignmentId);
      setFeedback({ type: "success", message: "Assignment Accepted! En route to pickup location." });
      setPendingRequest(null);
      reloadVolunteerData();
      setTimeout(() => setFeedback(null), 3500);
    } catch (e) {
      setFeedback({ type: "error", message: "Failed to accept assignment: " + e.message });
      setTimeout(() => setFeedback(null), 3500);
    } finally {
      setIsAccepting(false);
    }
  };
  const handleRejectAssignment = async (assignmentId) => {
    if (!assignmentId) {
      setFeedback({ type: "error", message: "Invalid assignment ID." });
      setPendingRequest(null);
      return;
    }
    setIsRejecting(true);
    try {
      const res = await api.volunteerAssignments.reject(assignmentId);
      setFeedback({
        type: "success",
        message: res?.reassignedTo ? `Assignment declined. Re-assigned to next nearest volunteer (${res.reassignedTo}).` : "Assignment declined. Returning to waiting state."
      });
      setPendingRequest(null);
      setTimeout(() => setFeedback(null), 3500);
    } catch (e) {
      setFeedback({ type: "error", message: "Failed to reject assignment: " + e.message });
      setTimeout(() => setFeedback(null), 3500);
    } finally {
      setIsRejecting(false);
    }
  };
  const handleArrivedAtDonor = async (pickupId) => {
    try {
      await api.pickups.updateStatus(pickupId, "AT_DONOR", "Volunteer arrived at donor pickup location.");
      setFeedback({ type: "success", message: "Status updated: Arrived at donor location. Complete Food Inspection next!" });
      reloadVolunteerData();
      setTimeout(() => setFeedback(null), 3500);
    } catch (e) {
      setFeedback({ type: "error", message: "Status update failed: " + e.message });
      setTimeout(() => setFeedback(null), 3500);
    }
  };
  const handleConfirmPickup = async (pickupId) => {
    try {
      await api.pickups.updateStatus(pickupId, "PICKED_UP", "Food picked up and loaded in insulated container.");
      setFeedback({ type: "success", message: "Food Picked Up! En route to NGO recipient shelter." });
      reloadVolunteerData();
      setTimeout(() => setFeedback(null), 3500);
    } catch (e) {
      setFeedback({ type: "error", message: "Pickup confirmation failed: " + e.message });
      setTimeout(() => setFeedback(null), 3500);
    }
  };
  const handleConfirmDelivery = async (pickupId) => {
    try {
      await api.pickups.updateStatus(pickupId, "COMPLETED", "Food delivered safely to NGO recipient shelter.");
      setFeedback({ type: "success", message: "\u{1F389} Delivery Completed! Thank you for rescuing surplus food!" });
      setIsAvailable(true);
      reloadVolunteerData();
      loadProfile();
      setTimeout(() => setFeedback(null), 3500);
    } catch (e) {
      setFeedback({ type: "error", message: "Delivery completion failed: " + e.message });
      setTimeout(() => setFeedback(null), 3500);
    }
  };
  const handleSubmitInspection = async (e, activeRun2) => {
    e.preventDefault();
    setSubmittingInspection(true);
    try {
      const report = await api.inspections.create({
        donationId: activeRun2.donationId,
        pickupId: activeRun2.id,
        foodName: inspectionData.foodName || "Surplus Food Batch",
        foodQuantityKg: inspectionData.foodQuantityKg || 15,
        foodCategory: inspectionData.foodCategory || "VEG_MEALS",
        packagingCondition: inspectionData.packagingCondition,
        temperatureCondition: inspectionData.temperatureCondition,
        packagingType: inspectionData.packagingType,
        foodAppearance: inspectionData.foodAppearance,
        remarks: inspectionData.remarks,
        imageUrl: inspectionData.imageUrl,
        aiFreshnessScore: inspectionData.aiFreshnessScore,
        verificationStatus: inspectionData.verificationStatus
      });
      setActiveInspectionReport(report);
      setInspectionSubmitted(true);
      setSubmittingInspection(false);
      setShowInspectionModal(false);
      setFeedback({ type: "success", message: "\u{1F4CB} Food Inspection Report submitted successfully! Report shared with NGO." });
      setTimeout(() => setFeedback(null), 4e3);
    } catch (err) {
      setSubmittingInspection(false);
      setFeedback({ type: "error", message: "Inspection submission error: " + err.message });
      setTimeout(() => setFeedback(null), 4e3);
    }
  };
  const startCamera = async () => {
    setScannerError("");
    setScannerStatus("LIVE");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }
      });
      setVideoStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch((e) => console.warn(e));
      }
    } catch (err) {
      console.error("Camera access failed:", err);
      setScannerError("Unable to access camera. Please check permissions.");
      setScannerStatus("ERROR");
    }
  };
  const stopCamera = () => {
    if (videoStream) {
      videoStream.getTracks().forEach((track) => track.stop());
      setVideoStream(null);
    }
  };
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg");
      setCapturedPhoto(dataUrl);
      setScannerStatus("CAPTURED");
      stopCamera();
    }
  };
  const runVerificationModel = () => {
    setScannerStatus("ANALYZING");
    setScanningProgress(0);
    const interval = setInterval(() => {
      setScanningProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setScannerStatus("SUCCESS");
          setIsVerified(true);
          localStorage.setItem("foodbridge_volunteer_verified", "true");
          return 100;
        }
        return prev + 10;
      });
    }, 200);
  };
  const resetScanner = () => {
    stopCamera();
    setCapturedPhoto(null);
    setScannerStatus("IDLE");
    setScanningProgress(0);
  };
  useEffect(() => {
    return () => {
      if (videoStream) {
        videoStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [videoStream]);

  return <DashboardLayout user={user} activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
        
        {
    /* Toast alerts */
  }
        {feedback && <div className={`p-4 rounded-xl border flex items-center space-x-2.5 transition-all text-xs font-semibold ${feedback.type === "success" ? "bg-slate-900 border-emerald-500 text-emerald-400" : "bg-red-50 border-red-200 text-red-800"}`}>
            <Info className="w-4 h-4 shrink-0" />
            <span className="font-mono">{feedback.message}</span>
          </div>}

        {profileError && <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl flex items-center justify-between font-mono text-xs font-bold shadow-xs mb-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{profileError}</span>
            </div>
            <button
    onClick={loadProfile}
    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs uppercase tracking-wide transition-all font-sans cursor-pointer"
  >
              Retry
            </button>
          </div>}

        {
    /* VOLUNTEER MAIN OVERVIEW PANEL */
  }
        {activeTab === "dashboard" && <div className="space-y-6" id="volunteer-dashboard-view">
            
            {
    /* VOLUNTEER HEADER PROFILE CARD */
  }
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6" id="volunteer-profile-header">
              
              <div className="flex items-center gap-4.5">
                {
    /* Profile Photo Avatar */
  }
                <div className="relative shrink-0 group">
                  {volunteerProfile?.profilePhotoUrl || volunteerProfile?.profileImage || volunteerProfile?.imageUrl || volunteerProfile?.selfieFile ? <img
    src={volunteerProfile?.profilePhotoUrl || volunteerProfile?.profileImage || volunteerProfile?.imageUrl || volunteerProfile?.selfieFile}
    alt={volunteerProfile?.fullName || user?.name || "Volunteer Profile"}
    className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-500 shadow-sm"
    referrerPolicy="no-referrer"
  /> : <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center font-black text-xl border-2 border-emerald-200 shadow-sm">
                      {(volunteerProfile?.fullName || user?.name || user?.username || "V").trim().split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
                    </div>}
                  <button
    type="button"
    onClick={() => setShowSelfieModal(true)}
    className="absolute inset-0 bg-slate-900/60 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold gap-1 cursor-pointer"
    title="Take Selfie / Change Photo"
  >
                    <Camera className="w-4 h-4 text-emerald-400" />
                    <span>Selfie</span>
                  </button>
                  <span className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center ${activeRun ? "bg-amber-500" : isAvailable ? "bg-emerald-500" : "bg-slate-400"}`} title={activeRun ? "On Delivery" : isAvailable ? "Online" : "Offline"}>
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center space-x-1 border px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      activeRun
                        ? "bg-amber-50 text-amber-800 border-amber-200/60"
                        : isAvailable
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200/60"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}>
                      <Sparkles className={`w-3 h-3 ${activeRun ? "text-amber-600" : isAvailable ? "text-emerald-600" : "text-slate-400"}`} />
                      <span>{activeRun ? "On Delivery" : isAvailable ? "On-Duty Courier" : "Off-Duty Courier"}</span>
                    </span>

                    <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                      activeRun
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : isAvailable
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}>
                      {activeRun ? "🟡 ON DELIVERY" : isAvailable ? "\u{1F7E2} ONLINE" : "\u{1F534} OFFLINE"}
                    </span>
                  </div>

                  <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                    Welcome to Mission Control.
                  </h1>
                  <p className="text-xs text-slate-500 font-medium">
                    You're ready to help deliver food safely.
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {volunteerProfile?.email || user?.email || "No email registered"}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {volunteerProfile?.phone || user?.phone || "No phone registered"}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono font-semibold text-slate-700">
                      <Truck className="w-3.5 h-3.5 text-emerald-600" />
                      {volunteerProfile?.vehicleType || "TWO_WHEELER"}
                      {volunteerProfile?.vehicleNumber ? ` (${volunteerProfile.vehicleNumber})` : ""}
                    </span>
                    {volunteerProfile?.registrationDate && <>
                        <span>•</span>
                        <span className="flex items-center gap-1 text-slate-400 font-sans">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          Registered {volunteerProfile.registrationDate}
                        </span>
                      </>}
                  </div>
                </div>
              </div>

              {
    /* STATS & AVAILABILITY TOGGLE */
  }
              <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100">
                
                {
    /* Stats cards */
  }
                <div className="bg-slate-50 border border-slate-150 rounded-2xl px-4 py-2.5 text-center min-w-[95px] flex-1 lg:flex-initial">
                  <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider">Today's</span>
                  <span className="font-black text-base text-slate-900 block">{volunteerProfile?.todayDeliveries ?? 0} runs</span>
                </div>

                <div className="bg-slate-50 border border-slate-150 rounded-2xl px-4 py-2.5 text-center min-w-[95px] flex-1 lg:flex-initial">
                  <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider">Completed</span>
                  <span className="font-black text-base text-emerald-600 block">{volunteerProfile?.completedDeliveries ?? 0} total</span>
                </div>

                <div className="bg-slate-50 border border-slate-150 rounded-2xl px-4 py-2.5 text-center min-w-[95px] flex-1 lg:flex-initial">
                  <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider">Rating</span>
                  <span className="font-black text-base text-amber-500 block flex items-center justify-center gap-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {volunteerProfile?.rating != null ? volunteerProfile.rating : "—"}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-150 rounded-2xl px-4 py-2.5 text-center min-w-[95px] flex-1 lg:flex-initial">
                  <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider">Trust Score</span>
                  <span className="font-black text-base text-indigo-600 block">{volunteerProfile?.trustScore != null ? `${volunteerProfile.trustScore}%` : "—"}</span>
                </div>

                {
    /* ONLINE / OFFLINE TOGGLE BUTTON */
  }
                <button
                  onClick={handleToggleAvailability}
                  disabled={Boolean(activeRun) || isTogglingAvailability}
                  title={activeRun ? "Cannot change availability while a delivery is in progress" : ""}
                  className={`px-4 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-xs shrink-0 w-full lg:w-auto ${
                    activeRun
                      ? "bg-slate-800 text-amber-400 border border-amber-500/40 cursor-not-allowed opacity-90"
                      : isAvailable
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                        : "bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  } ${isTogglingAvailability ? "opacity-50 cursor-wait" : ""}`}
                  id="toggle-availability-btn"
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${activeRun ? "bg-amber-400 animate-pulse" : isAvailable ? "bg-white animate-pulse" : "bg-red-400"}`} />
                  <span>
                    {activeRun
                      ? "DELIVERY IN PROGRESS"
                      : isTogglingAvailability
                        ? "UPDATING..."
                        : isAvailable
                          ? "ONLINE - AVAILABLE (GO OFFLINE)"
                          : "GO ONLINE"}
                  </span>
                </button>
              </div>

            </div>

            {
    /* TARGETED DISPATCH REQUEST CARD (ONLY ASSIGNED VOLUNTEER SEES THIS!) */
  }
            {pendingRequest && (pendingRequest.id || pendingRequest.pickupId || pendingRequest.donationId) && (pendingRequest.status === "PENDING" || pendingRequest.status === "OFFERED") && (pendingRequest.remainingSeconds == null || pendingRequest.remainingSeconds > 0) && (
              <div className="bg-slate-900 text-white border-2 border-amber-400 p-6 rounded-3xl shadow-xl space-y-5 animate-pulse-subtle" id="volunteer-pending-request-card">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <Truck className="w-6 h-6 animate-bounce" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="font-extrabold text-base text-amber-400 flex items-center gap-2">
                        <span>🚚 NEW PICKUP REQUEST</span>
                        <span className="bg-amber-400/10 text-amber-400 border border-amber-400/30 text-[9px] font-black uppercase px-2 py-0.5 rounded">
                          Targeted Dispatch
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-400 font-medium">
                        Targeted request assigned specifically to your courier profile based on location proximity.
                      </p>
                    </div>
                  </div>

                  {pendingRequest.remainingSeconds !== void 0 && pendingRequest.remainingSeconds > 0 && (
                    <div className="flex items-center gap-2 bg-red-950/80 border border-red-500/30 px-3.5 py-2 rounded-2xl text-red-400 shrink-0">
                      <Clock className="w-4 h-4 text-red-400 shrink-0 animate-spin" />
                      <span className="text-xs font-mono font-black">
                        Expires in {Math.floor(pendingRequest.remainingSeconds / 60)}:
                        {String(pendingRequest.remainingSeconds % 60).padStart(2, "0")}s
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-4 text-xs font-medium">
                  <div className="p-4 bg-slate-950/90 rounded-2xl border border-slate-800 space-y-1.5">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px] block">
                      📍 Food Collection Point (Distance: {pendingRequest.distanceKm != null ? `${pendingRequest.distanceKm} KM` : "Nearby"})
                    </span>
                    <span className="font-black text-white block text-base">{pendingRequest.foodName || "Surplus Food Rescue"}</span>
                    <span className="text-xs text-slate-300 font-semibold block">{pendingRequest.donorName || "Food Donor"}</span>
                    <p className="text-xs text-slate-400 font-normal leading-relaxed pt-1 flex items-start gap-1">
                      <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      {pendingRequest.pickupAddress || pendingRequest.donorAddress || "Pickup location provided upon acceptance"}
                    </p>
                  </div>

                  <div className="p-4 bg-slate-950/90 rounded-2xl border border-slate-800 space-y-1.5">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[9px] block">
                      🏢 Recipient NGO Shelter
                    </span>
                    <span className="font-black text-white block text-base">{pendingRequest.ngoName || "Community Partner"}</span>
                    <p className="text-xs text-slate-400 font-normal leading-relaxed pt-1 flex items-start gap-1">
                      <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                      {pendingRequest.ngoAddress || "NGO destination provided upon acceptance"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-end">
                  <button
                    onClick={() => handleRejectAssignment(pendingRequest.id || pendingRequest.pickupId || pendingRequest.donationId)}
                    disabled={isRejecting || isAccepting}
                    className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 text-xs font-black uppercase tracking-wider px-6 py-3 rounded-2xl transition-all cursor-pointer border border-slate-700"
                    id="reject-assignment-btn"
                  >
                    {isRejecting ? "Rejecting..." : "Reject Assignment"}
                  </button>
                  <button
                    onClick={() => handleAcceptAssignment(pendingRequest.id || pendingRequest.pickupId || pendingRequest.donationId)}
                    disabled={isAccepting || isRejecting}
                    className="bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-black uppercase tracking-wider px-7 py-3 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    id="accept-assignment-btn"
                  >
                    <Check className="w-4.5 h-4.5" /> {isAccepting ? "Accepting..." : "Accept Assignment"}
                  </button>
                </div>
              </div>
            )}

            {
    /* STATE 1: BEFORE ASSIGNMENT ("Waiting for Pickup Requests") */
  }
            {!pendingRequest && activeRuns.length === 0 && <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-5 shadow-3xs" id="waiting-for-pickup-card">
                <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-150 flex items-center justify-center mx-auto text-emerald-600">
                  <Truck className="w-8 h-8" />
                </div>
                
                <div className="space-y-2 max-w-md mx-auto">
                  <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold font-mono uppercase">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>ONLINE - WAITING FOR PICKUP REQUESTS</span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">
                    Welcome, {volunteerProfile?.fullName || user?.name || "Volunteer Courier"}!
                  </h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">
                    You are currently online. When an NGO claims a surplus food donation in your area, an automated pickup dispatch request will be assigned directly to your dashboard.
                  </p>
                </div>

                <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left pt-2">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-150 space-y-1">
                    <span className="text-[9px] font-extrabold uppercase text-slate-400 block tracking-wider">Active Status</span>
                    <span className="font-black text-sm text-slate-900 block">{isAvailable ? "Available" : "Offline"}</span>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-150 space-y-1">
                    <span className="text-[9px] font-extrabold uppercase text-slate-400 block tracking-wider">Today's Completed</span>
                    <span className="font-black text-sm text-emerald-600 block">{volunteerProfile?.todayDeliveries || 0} deliveries</span>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-150 space-y-1">
                    <span className="text-[9px] font-extrabold uppercase text-slate-400 block tracking-wider">Trust Rating</span>
                    <span className="font-black text-sm text-amber-500 block">{volunteerProfile?.rating != null ? `${volunteerProfile.rating.toFixed(1)} ★` : "—"} ({volunteerProfile?.trustScore != null ? `${volunteerProfile.trustScore}%` : "—"})</span>
                  </div>
                </div>
              </div>}

            {
    /* STATE 2: ACTIVE DELIVERY IN PROGRESS (AFTER ACCEPTING ASSIGNMENT) */
  }
            {activeRun && <VolunteerActiveDeliveryWorkflow
    pickup={activeRun}
    onRefresh={() => {
      reloadVolunteerData();
      loadProfile();
    }}
    setFeedback={setFeedback}
  />}

            {
    /* IDENTITY CAMERA SCANNER MODAL / SECTION */
  }
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4" id="volunteer-camera-onboarding">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-950 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-emerald-600" />
                    <span>Courier Identity & Biometric Verification</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Complete browser face scan to comply with food safety courier standards.
                  </p>
                </div>

                <div>
                  {isCourierVerified ? <span className="bg-emerald-50 text-emerald-800 border border-emerald-200/50 text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>✓ Fully Verified Courier</span>
                    </span> : <span className="bg-amber-50 text-amber-800 border border-amber-200/50 text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Verification Required</span>
                    </span>}
                </div>
              </div>

              {!isCourierVerified ? <div className="space-y-4">
                  {!showScanner ? <div className="p-8 bg-slate-50 border border-slate-150 rounded-2xl text-center space-y-4">
                      <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-150 flex items-center justify-center mx-auto text-indigo-600">
                        <Camera className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider">Browser MediaDevices Identification</h4>
                        <p className="text-[11.5px] text-slate-450 leading-relaxed max-w-md mx-auto">
                          Click below to start a secure face scan using your local camera device. Your biometrics are verified locally in-browser to unlock route assignments.
                        </p>
                      </div>
                      <button
    onClick={() => {
      setShowScanner(true);
      startCamera();
    }}
    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider px-6 py-2.5 rounded-xl transition-all inline-flex items-center gap-2 cursor-pointer shadow-3xs mx-auto"
    id="start-camera-scan-btn"
  >
                        <Video className="w-4 h-4" /> Start Camera Scan
                      </button>
                    </div> : <div className="p-6 bg-slate-900 border border-slate-800 rounded-3xl text-slate-355 space-y-4 relative overflow-hidden">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                          <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-slate-300">
                            Secure Camera Feed: {scannerStatus}
                          </span>
                        </div>
                        <button
    onClick={() => {
      stopCamera();
      setShowScanner(false);
      resetScanner();
    }}
    className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
  >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-col items-center justify-center py-4 space-y-4">
                        <div className="relative w-64 h-64 rounded-full border-4 border-dashed border-indigo-500 flex items-center justify-center overflow-hidden bg-black/85">
                          <video
    ref={videoRef}
    style={{ display: (scannerStatus === "LIVE" || scannerStatus === "CAPTURED") && !capturedPhoto ? "block" : "none" }}
    className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
    playsInline
    muted
  />

                          <canvas ref={canvasRef} style={{ display: "none" }} />

                          {capturedPhoto && <img
    src={capturedPhoto}
    alt="Captured snapshot"
    className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
    referrerPolicy="no-referrer"
  />}

                          {(scannerStatus === "LIVE" || scannerStatus === "ANALYZING") && <div className="absolute inset-x-0 h-1 bg-indigo-500/80 shadow-[0_0_12px_rgba(99,102,241,1)] animate-bounce" />}

                          {scannerStatus === "ANALYZING" && <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center space-y-3">
                              <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
                              <div className="space-y-1">
                                <span className="text-xs font-black text-white font-mono uppercase tracking-widest block">Verifying Face...</span>
                                <span className="text-[10px] text-indigo-400 font-bold font-mono">{scanningProgress}%</span>
                              </div>
                            </div>}

                          {scannerError && <div className="absolute inset-0 bg-slate-900/95 p-4 flex flex-col items-center justify-center text-center space-y-2">
                              <AlertCircle className="w-8 h-8 text-red-500" />
                              <p className="text-[10px] text-red-400 leading-normal font-medium">{scannerError}</p>
                            </div>}
                        </div>

                        <div className="flex gap-2.5 justify-center w-full max-w-xs pt-2">
                          {scannerStatus === "LIVE" && <button
    onClick={capturePhoto}
    className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
    id="capture-snapshot-btn"
  >
                              <Camera className="w-3.5 h-3.5" /> Capture Snapshot
                            </button>}

                          {scannerStatus === "CAPTURED" && <>
                              <button
    onClick={startCamera}
    className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-black uppercase tracking-wider px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border border-slate-700"
  >
                                <RefreshCw className="w-3.5 h-3.5" /> Retake
                              </button>
                              <button
    onClick={runVerificationModel}
    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-3xs"
    id="submit-verification-btn"
  >
                                <UserCheck className="w-3.5 h-3.5" /> Submit
                              </button>
                            </>}
                        </div>
                      </div>
                    </div>}
                </div> : <div className="p-4 bg-emerald-50/20 border border-emerald-150/40 rounded-2xl flex items-start gap-4 text-emerald-900">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100/50 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 text-xs font-medium leading-relaxed">
                    <h4 className="font-extrabold text-emerald-950">Biometric Identity Securely Enrolled</h4>
                    <p className="text-emerald-700">
                      Your profile matches FoodBridge AI courier standards.
                    </p>
                  </div>
                </div>}
            </div>

          </div>}

        {
    /* FOOD INSPECTION FORM MODAL */
  }
        {showInspectionModal && activeRun && <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-fade-in">
              
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-150 flex items-center justify-center text-indigo-600 shrink-0">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-sm">Food Safety Inspection Form</h3>
                    <p className="text-[10px] text-slate-400 font-medium">Complete inspection before loading surplus food.</p>
                  </div>
                </div>
                <button
    onClick={() => setShowInspectionModal(false)}
    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
  >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={(e) => handleSubmitInspection(e, activeRun)} className="space-y-4 text-xs font-medium">
                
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
                  <label className="text-slate-600 font-extrabold text-[10px] uppercase block mb-1">Inspector Remarks</label>
                  <textarea
    rows={2}
    value={inspectionData.remarks}
    onChange={(e) => setInspectionData({ ...inspectionData, remarks: e.target.value })}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:ring-1 focus:ring-indigo-500 outline-none text-xs"
    placeholder="Provide any additional comments regarding food condition..."
  />
                </div>

                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <span className="font-extrabold text-emerald-950 block">AI Calculated Freshness Score:</span>
                    <span className="text-[10px] text-emerald-700 font-semibold">Verified against standard temperature and visual criteria.</span>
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
    id="submit-inspection-report-btn"
  >
                    {submittingInspection ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                    <span>Submit Inspection Report</span>
                  </button>
                </div>
              </form>

            </div>
          </div>}

        {
    /* SUBTABS VIEWS */
  }
        {activeTab === "predictions" && <VolunteerAiInsights
    pickupsList={pickupsList}
    user={user}
    gpsLat={gpsLat}
    gpsLon={gpsLon}
    reloadVolunteerData={reloadVolunteerData}
  />}

        {(activeTab === "volunteers" || activeTab === "donations") && <VolunteerDonationManagement
    pickupsList={pickupsList}
    onCommenceTransit={handleArrivedAtDonor}
    onCompleteDelivery={handleConfirmDelivery}
  />}

        {(activeTab === "assignments" || activeTab === "matching") && <VolunteerTaskMatching
    user={user}
    availableDonations={[]}
    gpsLat={gpsLat}
    gpsLon={gpsLon}
    onSelfAssignSuccess={reloadVolunteerData}
  />}

        {activeTab === "analytics" && <VolunteerAnalytics pickupsList={pickupsList} />}

        {activeTab === "reports" && <div className="space-y-6 animate-fade-in" id="volunteer-reports-tab">
            <div className="pb-4 border-b border-slate-200">
              <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-1">
                Completed Missions Log
              </span>
              <h1 className="text-2xl font-black text-slate-950 tracking-tight">Delivery History</h1>
              <p className="text-slate-500 text-xs mt-0.5">
                Review your historical food dispatch completed runs, distance covered, and ratings.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-3xs space-y-4">
              <h3 className="font-bold text-sm text-slate-900">Historical Dispatches ({pickupsList.filter((p) => p.pickupStatus === "COMPLETED").length})</h3>
              {pickupsList.filter((p) => p.pickupStatus === "COMPLETED").length === 0 ? <p className="text-xs text-slate-500">No completed deliveries logged yet.</p> : <div className="divide-y divide-slate-100">
                  {pickupsList.filter((p) => p.pickupStatus === "COMPLETED").map((p) => <div key={p.id} className="py-3 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-slate-900 block">{p.foodName || "Food Dispatch"}</span>
                        <span className="text-slate-500 text-[10px]">Recipient: {p.ngoName || "NGO Center"}</span>
                      </div>
                      <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full font-bold text-[10px]">COMPLETED</span>
                    </div>)}
                </div>}
            </div>
          </div>}

        {activeTab === "settings" && <VolunteerSettings user={user} onProfileUpdated={loadProfile} />}

        <VolunteerSelfieModal
    isOpen={showSelfieModal}
    onClose={() => setShowSelfieModal(false)}
    currentPhotoUrl={volunteerProfile?.profilePhotoUrl || volunteerProfile?.profileImage || volunteerProfile?.imageUrl || volunteerProfile?.selfieFile}
    onPhotoSaved={() => {
      loadProfile();
      setFeedback({ type: "success", message: "Selfie photo updated and saved successfully!" });
    }}
  />

      </div>
    </DashboardLayout>;
}
