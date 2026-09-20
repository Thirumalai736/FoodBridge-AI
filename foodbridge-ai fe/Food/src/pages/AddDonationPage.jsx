import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAppSelector, useAppDispatch, addDonationToHistory } from "../store";
import { api } from "../services/api";
import {
  ArrowLeft,
  ClipboardList,
  Info,
  Camera,
  Video,
  VideoOff,
  RotateCcw,
  UploadCloud,
  CheckCircle2,
  Trash2,
  Sparkles,
  MapPin,
  AlertCircle,
  BrainCircuit,
  ShieldCheck,
  AlertTriangle
} from "lucide-react";
import RegistrationMapPicker from "../components/RegistrationMapPicker";
const COMMON_SUGGESTIONS = [
  // Biryanis & Rice
  { name: "Chicken Biryani", unit: "KG", category: "NON_VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Veg Biryani", unit: "KG", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Mutton Biryani", unit: "KG", category: "NON_VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Egg Biryani", unit: "KG", category: "NON_VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Fried Rice", unit: "KG", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Plain Cooked Rice", unit: "KG", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Pulao / Jeera Rice", unit: "KG", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  // Idlis & Breakfast items
  { name: "Idly", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Idli", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Mini Idli", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Dosa", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Vada / Medu Vada", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Poori", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Upma / Pongal", unit: "KG", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  // Breads & Rotis
  { name: "Chapati", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Roti", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Parotta", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Naan / Butter Naan", unit: "Pieces", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  // Curries & Dal
  { name: "Paneer Butter Masala", unit: "KG", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Chicken Curry", unit: "KG", category: "NON_VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Mixed Veg Curry", unit: "KG", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Dal / Dal Makhani", unit: "KG", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Sambar", unit: "Litres", category: "VEG_MEALS", foodType: "COOKED_MEAL" },
  { name: "Rasam / Soup", unit: "Litres", category: "COOKED_FOOD", foodType: "COOKED_MEAL" },
  // Liquids & Drinks
  { name: "Milk", unit: "Litres", category: "GROCERIES", foodType: "PACKAGED_BEVERAGE" },
  { name: "Buttermilk", unit: "Litres", category: "VEG_MEALS", foodType: "PACKAGED_BEVERAGE" },
  { name: "Fruit Juice", unit: "Litres", category: "VEG_MEALS", foodType: "PACKAGED_BEVERAGE" },
  { name: "Drinking Water", unit: "Litres", category: "GROCERIES", foodType: "PACKAGED_BEVERAGE" },
  // Bakery & Snacks
  { name: "Samosa", unit: "Pieces", category: "BAKERY", foodType: "SNACKS_BAKERY" },
  { name: "Cutlet / Burger", unit: "Pieces", category: "BAKERY", foodType: "SNACKS_BAKERY" },
  { name: "Sandwich", unit: "Pieces", category: "BAKERY", foodType: "SNACKS_BAKERY" },
  { name: "Bread Loaf", unit: "Pieces", category: "BAKERY", foodType: "SNACKS_BAKERY" },
  { name: "Muffin / Cake Slice", unit: "Pieces", category: "BAKERY", foodType: "SNACKS_BAKERY" },
  { name: "Sweets / Gulab Jamun", unit: "Pieces", category: "BAKERY", foodType: "SNACKS_BAKERY" },
  // Packets
  { name: "Biscuit Packets", unit: "Packets", category: "GROCERIES", foodType: "PACKAGED_SNACK" },
  { name: "Snack / Chips Packets", unit: "Packets", category: "GROCERIES", foodType: "PACKAGED_SNACK" },
  { name: "Ready-to-eat Food Packets", unit: "Packets", category: "GROCERIES", foodType: "PACKAGED_SNACK" }
];
const WEIGHT_KEYWORDS = ["biryani", "rice", "pulao", "noodle", "pasta", "upma", "pongal", "khichdi", "curry", "gravy", "dal", "sambar", "salad", "halwa"];
const PIECE_KEYWORDS = ["idly", "idli", "dosa", "chapati", "roti", "poori", "parotta", "naan", "samosa", "vada", "cutlet", "burger", "sandwich", "pizza", "muffin", "banana", "apple", "orange", "loaf", "egg", "sweet", "jamun", "laddu", "cookie", "bun", "pastry", "cake"];
const VOLUME_KEYWORDS = ["milk", "juice", "buttermilk", "soup", "rasam", "oil", "water", "beverage", "drink", "tea", "coffee"];
const PACKET_KEYWORDS = ["packet", "pack", "chips", "biscuit", "snack"];
function classifyFoodUnit(name) {
  const normalized = name.toLowerCase().trim();
  if (!normalized) return null;
  const directMatch = COMMON_SUGGESTIONS.find((s) => s.name.toLowerCase() === normalized);
  if (directMatch) return directMatch.unit;
  if (PACKET_KEYWORDS.some((k) => normalized.includes(k))) return "Packets";
  if (VOLUME_KEYWORDS.some((k) => normalized.includes(k))) return "Litres";
  if (PIECE_KEYWORDS.some((k) => normalized.includes(k))) return "Pieces";
  if (WEIGHT_KEYWORDS.some((k) => normalized.includes(k))) return "KG";
  return null;
}
function validateQuantityValue(unit, valueStr) {
  if (!valueStr || !valueStr.trim()) return "Please enter food quantity.";
  const val = parseFloat(valueStr);
  if (isNaN(val)) return "Please enter a valid numerical quantity.";
  if (val <= 0) return "Quantity must be greater than 0.";
  if (!unit) return "Please select a quantity unit.";
  switch (unit) {
    case "KG":
      if (val < 0.1) return "Quantity must be at least 0.1 KG.";
      if (val > 500) return "Quantity cannot exceed 500 KG.";
      break;
    case "Pieces":
      if (val < 1) return "Quantity must be at least 1 piece.";
      if (val > 1e4) return "Quantity cannot exceed 10,000 pieces.";
      if (!Number.isInteger(val)) return "Quantity of pieces must be a whole number.";
      break;
    case "Litres":
      if (val < 0.1) return "Quantity must be at least 0.1 Litre.";
      if (val > 1e3) return "Quantity cannot exceed 1000 Litres.";
      break;
    case "Packets":
      if (val < 1) return "Quantity must be at least 1 packet.";
      if (val > 5e3) return "Quantity cannot exceed 5000 packets.";
      if (!Number.isInteger(val)) return "Quantity of packets must be a whole number.";
      break;
  }
  return null;
}
export default function AddDonationPage() {
  const { user } = useAppSelector((state) => state.auth);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  useEffect(() => {
    const cleanRole = (user?.role || "").toUpperCase().replace(/^ROLE_/, "");
    if (!user || (cleanRole !== "DONOR" && cleanRole !== "ADMIN")) {
      navigate("/login");
    }
  }, [user, navigate]);
  const [foodName, setFoodName] = useState("");
  const [category, setCategory] = useState("");
  const [foodType, setFoodType] = useState("");
  const [mealType, setMealType] = useState("");
  const [packagingType, setPackagingType] = useState("");
  const [foodCondition, setFoodCondition] = useState("");
  const [quantityKg, setQuantityKg] = useState("");
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [isManualUnit, setIsManualUnit] = useState(false);
  const [numberOfMeals, setNumberOfMeals] = useState("");
  const [preparedTime, setPreparedTime] = useState("");
  const [expiryTime, setExpiryTime] = useState("");
  const [storageCondition, setStorageCondition] = useState("");
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [tempCelsius, setTempCelsius] = useState("");
  const [phLevel, setPhLevel] = useState("");
  const [odorGrade, setOdorGrade] = useState("");
  const [visualGrade, setVisualGrade] = useState("");
  const [safetyNotes, setSafetyNotes] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [eventType, setEventType] = useState("");
  const [guestsCount, setGuestsCount] = useState("");
  const [quantityPrepared, setQuantityPrepared] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [analyzingAI, setAnalyzingAI] = useState(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState(null);
  const [analysisError, setAnalysisError] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const initialMapLocation = useMemo(() => {
    const lVal = parseFloat(lat);
    const lnVal = parseFloat(lon);
    if (!isNaN(lVal) && !isNaN(lnVal) && pickupAddress) {
      return {
        latitude: lVal,
        longitude: lnVal,
        formattedAddress: pickupAddress,
        streetAddress: pickupAddress,
        area: "",
        city: "",
        district: "",
        state: "",
        country: "",
        pincode: ""
      };
    }
    return null;
  }, []);
  useEffect(() => {
    if (quantityKg !== "") {
      const err = validateQuantityValue(selectedUnit, quantityKg);
      setFieldErrors((prev) => ({
        ...prev,
        quantityKg: err || void 0,
        selectedUnit: selectedUnit ? void 0 : quantityKg ? "Please select a quantity unit." : prev.selectedUnit
      }));
    } else {
      setFieldErrors((prev) => ({ ...prev, quantityKg: void 0 }));
    }
  }, [quantityKg, selectedUnit]);
  const startCamera = async () => {
    setCameraError(null);
    setIsCameraActive(true);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false
      });
      streamRef.current = stream;
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch((err) => console.error("Video play failed:", err));
        }
      }, 100);
    } catch (err) {
      setCameraError("Could not access camera. Please grant camera permission or use file upload.");
      setIsCameraActive(false);
    }
  };
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };
  const capturePhoto = () => {
    if (!videoRef.current) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        setImageUrl(canvas.toDataURL("image/jpeg", 0.85));
        stopCamera();
      }
    } catch (err) {
      setCameraError("Failed to capture snapshot. Try again or upload file.");
    }
  };
  const applySamplePhoto = () => {
    setImageUrl("https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=600");
    stopCamera();
  };
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result);
        stopCamera();
      };
      reader.readAsDataURL(file);
    }
  };
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);
  const handleGeoAutofill = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(pos.coords.latitude.toFixed(6));
          setLon(pos.coords.longitude.toFixed(6));
          if (!pickupAddress) {
            setPickupAddress(`GPS Location (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
            setFieldErrors((prev) => ({ ...prev, pickupAddress: void 0 }));
          }
        },
        (err) => {
          alert("Failed to fetch GPS coordinates: " + err.message + ". Please select location on the map.");
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };
  const handleAIAnalysis = async () => {
    setAnalysisError("");
    const missing = [];
    if (!foodName.trim()) missing.push("Food Name");
    if (!category) missing.push("Category");
    if (!preparedTime) missing.push("Preparation Time");
    if (!storageCondition.trim()) missing.push("Storage Condition");

    if (missing.length > 0) {
      setAnalysisError(`Please specify ${missing.join(", ")} before assessing food safety.`);
      return;
    }

    setAnalyzingAI(true);
    try {
      const parts = preparedTime.split("T");
      const result = await api.donations.analyzeAi({
        foodName: foodName.trim(),
        category,
        preparationDate: parts[0] || "",
        preparationTime: parts[1] || "",
        preparedTime,
        storageCondition: storageCondition.trim(),
        imageUrl: imageUrl || void 0
      });
      setAiAnalysisResult(result);
      if (result && result.estimatedSafeUntil) {
        const dObj = new Date(result.estimatedSafeUntil);
        const pad = (n) => String(n).padStart(2, "0");
        if (!isNaN(dObj.getTime())) {
          const formatted = `${dObj.getFullYear()}-${pad(dObj.getMonth() + 1)}-${pad(dObj.getDate())}T${pad(dObj.getHours())}:${pad(dObj.getMinutes())}`;
          setExpiryTime(formatted);
        }
      }
    } catch (err) {
      setAnalysisError(err.message || "Food safety assessment failed. Please check inputs and try again.");
    } finally {
      setAnalyzingAI(false);
    }
  };

  const normalizedSafety = useMemo(() => {
    if (!aiAnalysisResult) return null;

    // Safe normalization handling both canonical and legacy fields
    const rawFreshness = aiAnalysisResult.freshnessScore ?? aiAnalysisResult.aiFreshnessScore;
    const rawConfidence = aiAnalysisResult.confidenceScore ?? aiAnalysisResult.aiConfidence ?? null;
    const rawSafeWindow = aiAnalysisResult.safeWindowHours ?? aiAnalysisResult.shelfLifeHours ?? aiAnalysisResult.remainingSafeHours;
    const rawRecommendation = aiAnalysisResult.recommendation ?? aiAnalysisResult.remarks;
    const assessmentType = aiAnalysisResult.assessmentType ?? "RULE_BASED_SAFETY_ENGINE";
    const safetyStatus = aiAnalysisResult.safetyStatus ?? "SAFE";

    const freshnessDisplay = (rawFreshness !== undefined && rawFreshness !== null && !isNaN(Number(rawFreshness)))
      ? `${Number(rawFreshness)}%`
      : "Not available";

    let confidenceDisplay = "Not available";
    if (rawConfidence !== undefined && rawConfidence !== null && !isNaN(Number(rawConfidence))) {
      confidenceDisplay = `${Number(rawConfidence)}%`;
    } else if (assessmentType === "RULE_BASED_SAFETY_ENGINE" || rawConfidence === null) {
      confidenceDisplay = "Not applicable — rule-based assessment";
    }

    const safeWindowDisplay = (rawSafeWindow !== undefined && rawSafeWindow !== null && !isNaN(Number(rawSafeWindow)))
      ? `${Number(rawSafeWindow)} hrs`
      : "Not available";

    const recommendationDisplay = (rawRecommendation && typeof rawRecommendation === "string" && rawRecommendation.trim().length > 0)
      ? rawRecommendation.trim()
      : "Not available";

    const assessmentTypeLabel = assessmentType === "VISION_MODEL"
      ? "Vision Model Assessment"
      : assessmentType === "ML_MODEL"
      ? "ML Model Assessment"
      : "Rule-Based Safety Engine";

    return {
      safetyStatus,
      freshnessScore: rawFreshness,
      confidenceScore: rawConfidence,
      safeWindowHours: rawSafeWindow,
      recommendation: rawRecommendation,
      freshnessDisplay,
      confidenceDisplay,
      safeWindowDisplay,
      recommendationDisplay,
      assessmentType,
      assessmentTypeLabel,
      reasons: Array.isArray(aiAnalysisResult.reasons) ? aiAnalysisResult.reasons : []
    };
  }, [aiAnalysisResult]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    const errors = {};
    if (!foodName.trim()) {
      errors.foodName = "Please enter food item / menu details.";
    }
    if (!category) {
      errors.category = "Please select a food category.";
    }
    if (!foodType) {
      errors.foodType = "Please select a food type.";
    }
    if (!mealType) {
      errors.mealType = "Please select a meal type.";
    }
    if (!packagingType) {
      errors.packagingType = "Please select a packaging type.";
    }
    if (!foodCondition) {
      errors.foodCondition = "Please select a food condition.";
    }
    if (!quantityKg || quantityKg.trim() === "") {
      errors.quantityKg = "Please enter food quantity.";
    } else {
      const qNum = parseFloat(quantityKg);
      if (isNaN(qNum) || qNum <= 0) {
        errors.quantityKg = "Quantity must be greater than 0.";
      }
    }
    if (!selectedUnit) {
      errors.selectedUnit = "Please select a quantity unit.";
    } else if (quantityKg) {
      const qErr = validateQuantityValue(selectedUnit, quantityKg);
      if (qErr) errors.quantityKg = qErr;
    }
    if (!preparedTime || preparedTime.trim() === "") {
      errors.preparedTime = "Please select a valid preparation date and time.";
    } else {
      const pDate = new Date(preparedTime);
      if (isNaN(pDate.getTime())) {
        errors.preparedTime = "Please select a valid preparation date and time.";
      }
    }
    if (!storageCondition.trim()) {
      errors.storageCondition = "Please specify storage condition details.";
    }
    if (!pickupAddress.trim() || !lat || !lon || isNaN(parseFloat(lat)) || isNaN(parseFloat(lon))) {
      errors.pickupAddress = "Please select a pickup location.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstErrMsg = Object.values(errors)[0];
      setErrorMessage(firstErrMsg || "Please complete all mandatory required fields before submitting.");
      const el = document.getElementById("add-donation-wrapper");
      if (el) el.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setSaving(true);
    try {
      const parsedQty = parseFloat(quantityKg);
      const payload = {
        donorId: user?.id || user?.profileId,
        donorName: user?.fullName || user?.name || user?.username || "Donor",
        foodName: foodName.trim(),
        category,
        foodType,
        mealType,
        packagingType,
        foodCondition,
        quantityKg: parsedQty,
        unit: selectedUnit,
        numberOfMeals: parseInt(numberOfMeals) || (selectedUnit === "Pieces" ? Math.round(parsedQty) : Math.round(parsedQty * 2.5)),
        preparedTime: preparedTime || new Date().toISOString(),
        expiryTime: expiryTime || new Date(Date.now() + 12 * 3600 * 1e3).toISOString(),
        storageCondition: storageCondition.trim(),
        pickupAddress: pickupAddress.trim(),
        lat: parseFloat(lat),
        lon: parseFloat(lon),
        tempCelsius: tempCelsius ? parseFloat(tempCelsius) : void 0,
        phLevel: phLevel ? parseFloat(phLevel) : void 0,
        odorGrade: odorGrade ? parseInt(odorGrade) : void 0,
        visualAppearanceGrade: visualGrade ? parseInt(visualGrade) : void 0,
        safetyNotes: safetyNotes.trim() || void 0,
        imageUrl: imageUrl || void 0,
        freshnessScore: normalizedSafety?.freshnessScore,
        aiFreshnessScore: normalizedSafety?.freshnessScore,
        confidenceScore: normalizedSafety?.confidenceScore,
        aiConfidence: normalizedSafety?.confidenceScore,
        safeWindowHours: normalizedSafety?.safeWindowHours,
        recommendation: normalizedSafety?.recommendation,
        safetyStatus: normalizedSafety?.safetyStatus,
        assessmentType: normalizedSafety?.assessmentType,
        estimatedSafeUntil: aiAnalysisResult?.estimatedSafeUntil,
        aiInputs: {
          eventType: eventType || "HOSTEL_MEAL",
          guestsCount: parseInt(guestsCount) || 50,
          quantityPrepared: parseFloat(quantityPrepared) || parsedQty * 1.5,
          dayOfWeek: dayOfWeek || "MONDAY"
        }
      };
      const result = await api.donations.create(payload);
      const createdDonation = result?.donation || result?.data || result;
      if (createdDonation) {
        dispatch(addDonationToHistory(createdDonation));
      }
      navigate("/donor");
    } catch (err) {
      setErrorMessage(err.message || "Failed to submit food donation.");
    } finally {
      setSaving(false);
    }
  };
  return <div className="max-w-4xl mx-auto px-4 py-8 space-y-6" id="add-donation-wrapper">
      {
    /* Navigation Header */
  }
      <div>
        <button
    type="button"
    onClick={() => navigate("/donor")}
    className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
  >
          <ArrowLeft className="w-4 h-4" /> Back to Donor Dashboard
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" id="surplus-register-form">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-6 shadow-xs">
          
          <div className="border-b pb-5 border-slate-100 space-y-1">
            <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono px-2.5 py-0.5 rounded-full uppercase font-bold inline-block">
              Donor Registration Portal
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <ClipboardList className="w-7 h-7 text-emerald-600" /> Register Surplus Food Lot
            </h1>
            <p className="text-slate-500 text-xs font-normal">
              Enter your surplus food details. All fields marked with <span className="text-rose-500 font-bold">*</span> are required.
            </p>
          </div>

          {errorMessage && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3.5 rounded-xl font-medium flex items-center gap-2" id="form-error-banner">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>}

          {
    /* Section 1: Food Logistics info */
  }
          <div className="space-y-4">
            <h2 className="text-[11px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-3 bg-emerald-600 rounded-full inline-block" />
              <span>1. Mandatory Food Item & Surplus Details</span>
            </h2>

            <div className="grid sm:grid-cols-12 gap-4">
              {
    /* Food Item Name Input */
  }
              <div className="sm:col-span-8 space-y-1 relative" id="food-items-autocomplete-container">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Food Item / Menu Name <span className="text-rose-500">*</span>
                </label>
                <input
    type="text"
    value={foodName}
    onChange={(e) => {
      const value = e.target.value;
      setFoodName(value);
      setFieldErrors((prev) => ({ ...prev, foodName: void 0 }));
      if (!isManualUnit && !selectedUnit && value.trim()) {
        const detected = classifyFoodUnit(value);
        if (detected) {
          setSelectedUnit(detected);
        }
      }
    }}
    onFocus={() => setShowSuggestions(true)}
    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
    placeholder="e.g. Idly, Chapati, Chicken Biryani, Paneer Curry"
    className={`w-full bg-slate-50 border ${fieldErrors.foodName ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:bg-white transition-all font-medium placeholder:text-slate-400`}
  />

                {fieldErrors.foodName && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.foodName}
                  </p>}

                {
    /* Suggestions Autocomplete */
  }
                {showSuggestions && foodName.trim().length >= 1 && <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {COMMON_SUGGESTIONS.filter(
    (item) => item.name.toLowerCase().includes(foodName.toLowerCase().trim())
  ).slice(0, 6).map((suggestion) => <button
    key={suggestion.name}
    type="button"
    onClick={() => {
      setFoodName(suggestion.name);
      setCategory(suggestion.category);
      setFoodType(suggestion.foodType);
      setSelectedUnit(suggestion.unit);
      setIsManualUnit(true);
      setShowSuggestions(false);
      setFieldErrors((prev) => ({ ...prev, foodName: void 0, category: void 0, foodType: void 0, selectedUnit: void 0 }));
    }}
    className="w-full text-left px-4 py-2.5 text-xs hover:bg-slate-50 transition-colors flex items-center justify-between cursor-pointer"
  >
                          <span className="font-semibold text-slate-800">{suggestion.name}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[9px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-mono font-bold uppercase">
                              {suggestion.category.replace("_", " ")}
                            </span>
                            <span className="text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-mono font-bold uppercase">
                              {suggestion.unit}
                            </span>
                          </div>
                        </button>)}
                  </div>}
              </div>

              {
    /* Food Category Dropdown */
  }
              <div className="sm:col-span-4 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Food Category <span className="text-rose-500">*</span>
                </label>
                <select
    value={category}
    onChange={(e) => {
      setCategory(e.target.value);
      setFieldErrors((prev) => ({ ...prev, category: void 0 }));
    }}
    className={`w-full bg-slate-50 border ${fieldErrors.category ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-slate-800 font-semibold`}
  >
                  <option value="" disabled>-- Select Category --</option>
                  <option value="VEG_MEALS">Vegetarian Meals</option>
                  <option value="NON_VEG_MEALS">Non-Vegetarian Meals</option>
                  <option value="BAKERY">Bakery Items</option>
                  <option value="GROCERIES">Dry Groceries</option>
                  <option value="RAW_VEGETABLES">Raw Ingredients</option>
                  <option value="COOKED_FOOD">Cooked Bulk Food</option>
                </select>

                {fieldErrors.category && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.category}
                  </p>}
              </div>
            </div>

            {
    /* Food Type & Meal Type */
  }
            <div className="grid sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Food Type <span className="text-rose-500">*</span>
                </label>
                <select
    value={foodType}
    onChange={(e) => {
      setFoodType(e.target.value);
      setFieldErrors((prev) => ({ ...prev, foodType: void 0 }));
    }}
    className={`w-full bg-slate-50 border ${fieldErrors.foodType ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-slate-800 font-semibold`}
  >
                  <option value="" disabled>-- Select Food Type --</option>
                  <option value="COOKED_MEAL">Prepared / Cooked Meal</option>
                  <option value="RAW_INGREDIENT">Raw Uncooked Ingredients</option>
                  <option value="PACKAGED_SNACK">Packaged Snacks & Confectionery</option>
                  <option value="SNACKS_BAKERY">Fresh Bakery Items</option>
                  <option value="PACKAGED_BEVERAGE">Liquid Beverage / Dairy</option>
                </select>
                {fieldErrors.foodType && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.foodType}
                  </p>}
              </div>

              <div className="sm:col-span-6 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Meal Type <span className="text-rose-500">*</span>
                </label>
                <select
    value={mealType}
    onChange={(e) => {
      setMealType(e.target.value);
      setFieldErrors((prev) => ({ ...prev, mealType: void 0 }));
    }}
    className={`w-full bg-slate-50 border ${fieldErrors.mealType ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-slate-800 font-semibold`}
  >
                  <option value="" disabled>-- Select Meal Type --</option>
                  <option value="BREAKFAST">Breakfast</option>
                  <option value="LUNCH">Lunch</option>
                  <option value="DINNER">Dinner</option>
                  <option value="HIGH_TEA_SNACK">High Tea / Evening Snack</option>
                  <option value="BULK_BANQUET">Bulk Event Banquet</option>
                </select>
                {fieldErrors.mealType && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.mealType}
                  </p>}
              </div>
            </div>

            {
    /* Packaging Type & Food Condition */
  }
            <div className="grid sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Packaging Type <span className="text-rose-500">*</span>
                </label>
                <select
    value={packagingType}
    onChange={(e) => {
      setPackagingType(e.target.value);
      setFieldErrors((prev) => ({ ...prev, packagingType: void 0 }));
    }}
    className={`w-full bg-slate-50 border ${fieldErrors.packagingType ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-slate-800 font-semibold`}
  >
                  <option value="" disabled>-- Select Packaging Type --</option>
                  <option value="SEALED_CONTAINERS">Sealed Food Containers</option>
                  <option value="FOIL_TRAYS">Foil Tray Packaging</option>
                  <option value="INSULATED_BOX">Thermal Insulated Boxes</option>
                  <option value="INDIVIDUAL_PACKETS">Individual Sealed Packets</option>
                  <option value="BULK_CATERING_TRAYS">Bulk Catering Stainless Trays</option>
                </select>
                {fieldErrors.packagingType && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.packagingType}
                  </p>}
              </div>

              <div className="sm:col-span-6 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Food Condition <span className="text-rose-500">*</span>
                </label>
                <select
    value={foodCondition}
    onChange={(e) => {
      setFoodCondition(e.target.value);
      setFieldErrors((prev) => ({ ...prev, foodCondition: void 0 }));
    }}
    className={`w-full bg-slate-50 border ${fieldErrors.foodCondition ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-slate-800 font-semibold`}
  >
                  <option value="" disabled>-- Select Food Condition --</option>
                  <option value="FRESHLY_PREPARED_HOT">Freshly Prepared Hot</option>
                  <option value="FRESHLY_CHILLED">Freshly Chilled / Refrigerated</option>
                  <option value="AMBIENT_SEALED">Ambient Sealed</option>
                  <option value="SHELF_STABLE">Shelf Stable Dry</option>
                </select>
                {fieldErrors.foodCondition && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.foodCondition}
                  </p>}
              </div>
            </div>

            {
    /* Quantity Input & Unit Selector */
  }
            <div className="grid sm:grid-cols-12 gap-4">
              {
    /* Quantity Input */
  }
              <div className="sm:col-span-6 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Quantity <span className="text-rose-500">*</span> {selectedUnit && <span className="text-emerald-700 font-extrabold font-mono">({selectedUnit})</span>}
                </label>
                <input
    type="number"
    step={selectedUnit === "Pieces" || selectedUnit === "Packets" ? "1" : "0.1"}
    value={quantityKg}
    onChange={(e) => {
      setQuantityKg(e.target.value);
      setFieldErrors((prev) => ({ ...prev, quantityKg: void 0 }));
    }}
    placeholder={selectedUnit === "Pieces" ? "e.g. 50 (Pieces)" : selectedUnit === "KG" ? "e.g. 15 (KG)" : selectedUnit === "Litres" ? "e.g. 10 (Litres)" : selectedUnit === "Packets" ? "e.g. 20 (Packets)" : "Enter numerical quantity (must be > 0)"}
    className={`w-full bg-slate-50 border ${fieldErrors.quantityKg ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none font-mono focus:bg-white transition-all`}
  />

                {fieldErrors.quantityKg && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.quantityKg}
                  </p>}
              </div>

              {
    /* Measurement Unit Selector */
  }
              <div className="sm:col-span-6 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Quantity Unit <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                  {["KG", "Pieces", "Litres", "Packets"].map((unitOption) => <button
    key={unitOption}
    type="button"
    onClick={() => {
      setSelectedUnit(unitOption);
      setIsManualUnit(true);
      setFieldErrors((prev) => ({ ...prev, selectedUnit: void 0 }));
    }}
    className={`py-2 px-1 rounded-xl text-xs font-bold font-mono text-center transition-all cursor-pointer border ${selectedUnit === unitOption ? "bg-emerald-600 text-white border-emerald-600 shadow-xs" : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"}`}
  >
                      {unitOption}
                    </button>)}
                </div>

                {fieldErrors.selectedUnit && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.selectedUnit}
                  </p>}
              </div>
            </div>

            {
    /* Prep Time & Storage Condition */
  }
            <div className="grid sm:grid-cols-12 gap-4">
              <div className="sm:col-span-5 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Preparation Date & Time <span className="text-rose-500">*</span>
                </label>
                <input
    type="datetime-local"
    value={preparedTime}
    onChange={(e) => {
      setPreparedTime(e.target.value);
      setFieldErrors((prev) => ({ ...prev, preparedTime: void 0 }));
    }}
    className={`w-full bg-slate-50 border ${fieldErrors.preparedTime ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none text-slate-700 font-mono`}
  />
                {fieldErrors.preparedTime && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.preparedTime}
                  </p>}
              </div>

              <div className="sm:col-span-7 space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Storage Condition <span className="text-rose-500">*</span>
                </label>
                <input
    type="text"
    value={storageCondition}
    onChange={(e) => {
      setStorageCondition(e.target.value);
      setFieldErrors((prev) => ({ ...prev, storageCondition: void 0 }));
    }}
    placeholder="e.g. Hot Insulated Containers (65°C+), Cold Refrigerated (0-4°C)"
    className={`w-full bg-slate-50 border ${fieldErrors.storageCondition ? "border-rose-400 focus:border-rose-500" : "border-slate-200 focus:border-emerald-500"} rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:bg-white font-medium`}
  />
                {fieldErrors.storageCondition && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.storageCondition}
                  </p>}
                {
    /* Fast Fill Chips */
  }
                <div className="flex flex-wrap gap-1 mt-1">
                  {[
    "Hot Insulated Container (65\xB0C+)",
    "Refrigerated Storage (0-4\xB0C)",
    "Ambient Room Temp (Sealed Box)",
    "Shelf-Stable Dry Storage"
  ].map((chip) => <button
    key={chip}
    type="button"
    onClick={() => {
      setStorageCondition(chip);
      setFieldErrors((prev) => ({ ...prev, storageCondition: void 0 }));
    }}
    className={`text-[9px] px-2 py-1 rounded-md font-bold border transition-all cursor-pointer ${storageCondition === chip ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"}`}
  >
                      {chip}
                    </button>)}
                </div>
              </div>
            </div>
          </div>

          {
    /* Section 2: Pickup Location */
  }
          <div className="space-y-4 border-t pt-5 border-slate-100">
            <div className="flex justify-between items-center">
              <h2 className="text-[11px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>2. Pickup Location Details</span> <span className="text-rose-500 font-bold">*</span>
              </h2>
              <button
    type="button"
    onClick={handleGeoAutofill}
    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all"
  >
                <MapPin className="w-3 h-3 text-emerald-600" /> Use Current GPS Location
              </button>
            </div>

            <div className="space-y-3">
              <RegistrationMapPicker
    initialFields={initialMapLocation}
    onLocationConfirm={(fields) => {
      setLat(fields.latitude.toString());
      setLon(fields.longitude.toString());
      setPickupAddress(fields.formattedAddress);
      setFieldErrors((prev) => ({ ...prev, pickupAddress: void 0 }));
    }}
    onLocationReset={() => {
      setLat("");
      setLon("");
      setPickupAddress("");
    }}
  />

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">
                  Pickup Address (Autofilled from Map) <span className="text-rose-500">*</span>
                </label>
                <input
    type="text"
    readOnly
    value={pickupAddress}
    placeholder="Click/pin your pickup location on the interactive map above"
    className={`w-full bg-slate-100 border ${fieldErrors.pickupAddress ? "border-rose-400" : "border-slate-200"} rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800`}
  />
                {fieldErrors.pickupAddress && <p className="text-[10px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {fieldErrors.pickupAddress}
                  </p>}
              </div>
            </div>
          </div>

          {
    /* Section 3: Quality Verification Photo & AI Assessment */
  }
          <div className="space-y-4 border-t pt-5 border-slate-100">
            <h2 className="text-[11px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-emerald-600" />
              <span>3. Food Quality Verification Photo & AI Assessment</span>
            </h2>

            {
    /* Photo Capture Area */
  }
            <div className="max-w-md mx-auto">
              {cameraError && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-[11px] p-3 rounded-xl font-medium mb-3 flex items-center gap-2">
                  <Info className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>{cameraError}</span>
                </div>}

              {isCameraActive ? <div className="relative w-full bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-inner flex flex-col items-center">
                  <video ref={videoRef} playsInline muted className="w-full h-[240px] object-cover scale-x-[-1]" />
                  <div className="absolute top-3 left-3 bg-rose-600 text-white text-[9px] font-mono uppercase tracking-widest font-black px-2 py-0.5 rounded animate-pulse">
                    Live Preview
                  </div>
                  <div className="p-3 w-full bg-slate-900 border-t border-slate-800 flex gap-2 justify-center">
                    <button
    type="button"
    onClick={capturePhoto}
    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
  >
                      <Camera className="w-3.5 h-3.5" /> Snap Photo
                    </button>
                    <button
    type="button"
    onClick={stopCamera}
    className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
  >
                      <VideoOff className="w-3.5 h-3.5" /> Cancel
                    </button>
                  </div>
                </div> : imageUrl ? <div className="relative w-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                  <img src={imageUrl} alt="Verified surplus food lot" className="w-full h-[240px] object-cover" />
                  <div className="absolute top-3 left-3 bg-emerald-600 text-white text-[9px] font-bold px-2 py-1 rounded-md tracking-wider uppercase flex items-center gap-1 shadow-xs">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Image Attached
                  </div>
                  <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
                    <span className="text-[10px] text-slate-500 font-medium">Ready for NGO audit</span>
                    <div className="flex gap-1.5">
                      <button
    type="button"
    onClick={startCamera}
    className="bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1 transition-all cursor-pointer"
  >
                        <RotateCcw className="w-3 h-3" /> Retake
                      </button>
                      <button
    type="button"
    onClick={() => setImageUrl("")}
    className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-100 font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1 transition-all cursor-pointer"
  >
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    </div>
                  </div>
                </div> : <div className="border-2 border-dashed border-slate-200 bg-slate-50 rounded-2xl p-5 text-center flex flex-col items-center justify-center space-y-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-800">Verification Photo (Optional)</p>
                    <p className="text-[10px] text-slate-400 max-w-xs mx-auto leading-normal">
                      Attach a photo to allow recipient NGOs to verify visual quality.
                    </p>
                  </div>
                  <div className="flex gap-2 w-full pt-1">
                    <button
    type="button"
    onClick={startCamera}
    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
  >
                      <Video className="w-3.5 h-3.5" /> Start Camera
                    </button>
                    <label className="flex-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-extrabold text-xs px-3 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-3xs text-center">
                      <UploadCloud className="w-3.5 h-3.5 text-slate-400" /> Upload File
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                  <button
    type="button"
    onClick={applySamplePhoto}
    className="text-[10px] font-bold text-slate-500 hover:text-emerald-700 underline cursor-pointer"
  >
                    🧪 Auto-Generate Sample Food Photo
                  </button>
                </div>}
            </div>

            {/* Food Safety & Freshness Assessment Section */}
            <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-emerald-100 pb-3">
                <div>
                  <h3 className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Food Safety & Freshness Assessment
                  </h3>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Rule-based assessment of preparation time and storage parameters to evaluate safe shelf-life.
                  </p>
                </div>
                
                <button
                  type="button"
                  onClick={handleAIAnalysis}
                  disabled={analyzingAI}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-black text-[10px] uppercase tracking-wider px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  {analyzingAI ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Assessing...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" /> Assess Food Safety & Freshness
                    </>
                  )}
                </button>
              </div>

              {analysisError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{analysisError}</span>
                </div>
              )}

              {normalizedSafety && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      normalizedSafety.safetyStatus === "SAFE"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : normalizedSafety.safetyStatus === "REVIEW_REQUIRED"
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : "bg-rose-100 text-rose-800 border-rose-200"
                    }`}>
                      Status: {normalizedSafety.safetyStatus}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono font-medium">
                      Method: {normalizedSafety.assessmentTypeLabel}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="bg-white border border-emerald-100 p-2.5 rounded-xl text-center">
                      <span className="block text-[9px] text-slate-400 font-bold uppercase">Freshness</span>
                      <span className="text-sm font-black text-emerald-700 font-mono">{normalizedSafety.freshnessDisplay}</span>
                    </div>
                    <div className="bg-white border border-emerald-100 p-2.5 rounded-xl text-center">
                      <span className="block text-[9px] text-slate-400 font-bold uppercase">Confidence</span>
                      <span className="text-xs sm:text-sm font-black text-blue-700 font-mono block truncate" title={normalizedSafety.confidenceDisplay}>
                        {normalizedSafety.confidenceDisplay}
                      </span>
                    </div>
                    <div className="bg-white border border-emerald-100 p-2.5 rounded-xl text-center">
                      <span className="block text-[9px] text-slate-400 font-bold uppercase">Safe Window</span>
                      <span className="text-sm font-black text-indigo-700 font-mono">{normalizedSafety.safeWindowDisplay}</span>
                    </div>
                  </div>

                  <div className="bg-white border border-emerald-100 rounded-xl p-3 text-xs space-y-1.5">
                    <p className="text-slate-700 font-medium">
                      <strong>Recommendation:</strong> {normalizedSafety.recommendationDisplay}
                    </p>
                    {normalizedSafety.reasons.length > 0 && (
                      <ul className="text-[11px] text-slate-500 list-disc list-inside space-y-0.5 pt-1 border-t border-slate-100">
                        {normalizedSafety.reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {
    /* Section 4: Optional Venue Details for AI Model */
  }
          <div className="space-y-4 border-t pt-5 border-slate-100">
            <h2 className="text-[11px] uppercase font-black text-slate-500 tracking-wider flex items-center gap-1.5">
              <BrainCircuit className="w-4 h-4 text-slate-400" />
              <span>4. Optional: Venue Footfall Details for AI Surplus Model</span>
            </h2>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">Event Venue Type</label>
                <select
    value={eventType}
    onChange={(e) => setEventType(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none text-slate-800 font-semibold"
  >
                  <option value="">-- Select Venue Type --</option>
                  <option value="HOSTEL_MEAL">Hostel Food Mess</option>
                  <option value="BUFFET">Restaurant Buffet</option>
                  <option value="WEDDING">Wedding Banquet</option>
                  <option value="COLLEGE_FEST">College Festival</option>
                  <option value="CORPORATE_DINNER">Corporate Seminar</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">Attending Guests</label>
                <input
    type="number"
    value={guestsCount}
    onChange={(e) => setGuestsCount(e.target.value)}
    placeholder="e.g. 100"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none font-mono"
  />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wide">Day of Week</label>
                <select
    value={dayOfWeek}
    onChange={(e) => setDayOfWeek(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none text-slate-800 font-semibold"
  >
                  <option value="">-- Select Day --</option>
                  {["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"].map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
          </div>

          {
    /* Form Actions */
  }
          <div className="border-t border-slate-100 pt-5 flex justify-end gap-2.5">
            <button
    type="button"
    onClick={() => navigate("/donor")}
    className="bg-white border border-slate-200 rounded-xl px-4 py-2 font-semibold text-xs text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
  >
              Cancel
            </button>
            <button
    type="submit"
    disabled={saving}
    id="verify-publish-submit-btn"
    className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
  >
              {saving ? "Registering Surplus Lot..." : "VERIFY SAFETY & PUBLISH LISTING"}
            </button>
          </div>

        </div>
      </form>
    </div>;
}
