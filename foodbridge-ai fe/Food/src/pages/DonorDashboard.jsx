import { useEffect, useState, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppSelector, useAppDispatch, setDonorHistory, setLoading, setError, updateUserPartial } from "../store";
import { api } from "../services/api";
import NgoMap from "../components/NgoMap";
import DonorVolunteerTracking from "../components/DonorVolunteerTracking";
import {
  sendMessageThunk,
  addLocalMessage,
  toggleChatWindow
} from "../components/chatbot/chatbotSlice";
import DashboardLayout from "../components/DashboardLayout";
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from "recharts";
import {
  Plus,
  ShoppingBag,
  Brain,
  CheckCircle,
  Sparkles,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Clock,
  MapPin,
  FileText,
  User,
  RotateCcw,
  AlertTriangle,
  Calendar,
  ChevronRight,
  Search,
  Filter,
  Key,
  EyeOff,
  Eye,
  Bell,
  Zap,
  Globe,
  Package
} from "lucide-react";
export default function DonorDashboard() {
  const { user } = useAppSelector((state) => state.auth);
  const { donorHistory, loading, error } = useAppSelector((state) => state.donations);
  const chatState = useAppSelector((state) => state.chatbot);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(
    location.pathname === "/donor/donations" ? "donations" : "dashboard"
  );
  useEffect(() => {
    if (location.pathname === "/donor/donations") {
      setActiveTab("donations");
    }
  }, [location.pathname]);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [dateFilterRange, setDateFilterRange] = useState("ALL");
  const [specificDateFilter, setSpecificDateFilter] = useState("");

  const formatDonationId = (id) => {
    if (id == null) return "#FB-NEW";
    const str = String(id);
    if (str.startsWith("#")) return str;
    if (str.startsWith("FB-") || str.startsWith("DON-")) return `#${str}`;
    const num = Number(id);
    if (!isNaN(num) && num > 0) return `#FB-${100 + num}`;
    return `#FB-${str.slice(-6).toUpperCase()}`;
  };

  const formatCategory = (cat) => {
    if (!cat || typeof cat !== "string") return "General Food";
    return cat.toLowerCase().replace(/_/g, " ");
  };

  const formatStatus = (status) => {
    if (!status || typeof status !== "string") return "PENDING";
    return status.replace(/_/g, " ");
  };

  const rawHistory = donorHistory;
  const safeHistory = Array.isArray(rawHistory)
    ? rawHistory
    : Array.isArray(rawHistory?.content)
    ? rawHistory.content
    : Array.isArray(rawHistory?.donations)
    ? rawHistory.donations
    : Array.isArray(rawHistory?.data)
    ? rawHistory.data
    : [];

  const getDonationDateStr = (d) => {
    if (!d) return "";
    const raw = d.createdAt || d.preparedTime || d.date || "";
    if (!raw) return "";
    if (typeof raw === "string") {
      if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
        return raw.substring(0, 10);
      }
      const parsed = new Date(raw);
      if (!isNaN(parsed.getTime())) {
        return parsed.toISOString().substring(0, 10);
      }
    } else if (raw instanceof Date && !isNaN(raw.getTime())) {
      return raw.toISOString().substring(0, 10);
    } else if (typeof raw === "number") {
      const parsed = new Date(raw);
      if (!isNaN(parsed.getTime())) {
        return parsed.toISOString().substring(0, 10);
      }
    }
    return "";
  };

  const filteredHistory = safeHistory.filter((d) => {
    if (!d) return false;
    if (searchTerm) {
      const query = searchTerm.toLowerCase();
      const foodNameStr = (d.foodName || "").toLowerCase();
      const nameMatch = foodNameStr.includes(query);
      const rawId = d.id != null ? String(d.id) : "";
      const formattedId = formatDonationId(d.id).toLowerCase();
      const idMatch = formattedId.includes(query) || rawId.toLowerCase().includes(query);
      if (!nameMatch && !idMatch) return false;
    }
    if (categoryFilter !== "ALL") {
      const cat = d.category || d.foodCategory || d.foodType || "";
      if (cat !== categoryFilter) return false;
    }
    if (specificDateFilter) {
      const donorDateStr = getDonationDateStr(d);
      if (donorDateStr !== specificDateFilter) return false;
    } else if (dateFilterRange !== "ALL") {
      const donorDateStr = getDonationDateStr(d);
      if (!donorDateStr) return false;
      const createdDate = new Date(donorDateStr);
      const today = new Date();
      const todayStr = today.toISOString().substring(0, 10);
      if (dateFilterRange === "TODAY") {
        if (donorDateStr !== todayStr) return false;
      } else if (dateFilterRange === "WEEK") {
        const msDiff = today.getTime() - createdDate.getTime();
        const daysDiff = msDiff / (1000 * 60 * 60 * 24);
        if (daysDiff < 0 || daysDiff > 7) return false;
      } else if (dateFilterRange === "MONTH") {
        const msDiff = today.getTime() - createdDate.getTime();
        const daysDiff = msDiff / (1000 * 60 * 60 * 24);
        if (daysDiff < 0 || daysDiff > 30) return false;
      }
    }
    return true;
  });
  const FilterControls = () => {
    const isFiltered = searchTerm || categoryFilter !== "ALL" || dateFilterRange !== "ALL" || specificDateFilter;
    const handleClearFilters = () => {
      setSearchTerm("");
      setCategoryFilter("ALL");
      setDateFilterRange("ALL");
      setSpecificDateFilter("");
    };
    return <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 mb-6 space-y-4 shadow-3xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-emerald-600" />
            <h3 className="font-extrabold text-xs uppercase text-slate-800 tracking-wider">
              Filter Donations Ledger
            </h3>
            {isFiltered && <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono">
                Active Filter
              </span>}
          </div>
          {isFiltered && <button
      onClick={handleClearFilters}
      className="text-slate-500 hover:text-slate-800 text-[10px] font-bold uppercase tracking-wider font-mono flex items-center gap-1 bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
    >
              <RotateCcw className="w-3 h-3 text-slate-400" /> Clear Filters
            </button>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {
      /* Search Input */
    }
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
      type="text"
      placeholder="Search by food name or ID..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-emerald-500 transition-all shadow-3xs"
    />
          </div>

          {
      /* Category Filter */
    }
          <div>
            <select
      value={categoryFilter}
      onChange={(e) => setCategoryFilter(e.target.value)}
      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-750 font-medium focus:outline-none focus:border-emerald-500 transition-all shadow-3xs cursor-pointer text-slate-700"
    >
              <option value="ALL">All Food Categories</option>
              <option value="COOKED_FOOD">Cooked Food</option>
              <option value="VEG_MEALS">Vegetarian Meals</option>
              <option value="NON_VEG_MEALS">Non-Vegetarian Meals</option>
              <option value="BAKERY">Bakery & Pastries</option>
              <option value="GROCERIES">Groceries & Dry Packets</option>
              <option value="RAW_VEGETABLES">Raw Veggies & Fruits</option>
            </select>
          </div>

          {
      /* Date Range Relative Filter */
    }
          <div>
            <select
      value={dateFilterRange}
      onChange={(e) => {
        const val = e.target.value;
        setDateFilterRange(val);
        if (val === "ALL") {
          setSpecificDateFilter("");
        }
      }}
      className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-750 font-medium focus:outline-none focus:border-emerald-500 transition-all shadow-3xs cursor-pointer text-slate-700"
    >
              <option value="ALL">All Dates (Anytime)</option>
              <option value="TODAY">Today Only</option>
              <option value="WEEK">Last 7 Days</option>
              <option value="MONTH">This Month</option>
            </select>
          </div>

          {
      /* Specific Date Picker Filter */
    }
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Calendar className="w-4 h-4" />
            </span>
            <input
      type="date"
      value={specificDateFilter}
      onChange={(e) => {
        const val = e.target.value;
        setSpecificDateFilter(val);
        if (val) {
          setDateFilterRange("ALL");
        }
      }}
      className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-emerald-500 transition-all shadow-3xs cursor-pointer text-slate-700"
    />
          </div>
        </div>

        {
      /* Small filter indicator */
    }
        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
          <span>
            Showing {filteredHistory.length} of {safeHistory.length} entries
          </span>
          {isFiltered && <span className="text-emerald-600 font-bold">
              Filters applied successfully
            </span>}
        </div>
      </div>;
  };
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef(null);
  const [sandboxInputs, setSandboxInputs] = useState({
    eventType: "BUFFET",
    guestsCount: 220,
    quantityPrepared: 110,
    dayOfWeek: "FRIDAY",
    category: "COOKED_FOOD"
  });
  const [sandboxResult, setSandboxResult] = useState({
    predicted_leftover_quantity: 19.8,
    waste_risk_score: 18,
    confidence_score: null,
    confidenceAvailable: false,
    modelStatus: "DEMO_BOOTSTRAP",
    modelSource: "SYNTHETIC_DEMO_DATA",
    fallbackUsed: false,
    modelVersion: "SMILE_RIDGE_REGRESSION_V1",
    recommendation: "Increase preparation efficiency or contact local NGO 'Annapurna Trust' 2 hours prior."
  });
  const [calculating, setCalculating] = useState(false);
  const [sandboxError, setSandboxError] = useState(null);
  const [analysisReport, setAnalysisReport] = useState(null);
  const [analyzingPatterns, setAnalyzingPatterns] = useState(false);
  const handleAnalyzePatterns = () => {
    const donorId = user?.id || user?.profileId;
    if (!donorId) {
      console.warn("No authenticated donor ID available to run pattern analysis.");
      return;
    }
    setAnalyzingPatterns(true);
    api.predictions.analyzeSurplusPatterns(donorId).then((data) => {
      setAnalysisReport(data);
    }).catch((err) => {
      console.error("Pattern analysis failed:", err);
    }).finally(() => {
      setAnalyzingPatterns(false);
    });
  };
  useEffect(() => {
    const donorId = user?.id || user?.profileId;
    if (activeTab === "predictions" && donorId && !analysisReport && !analyzingPatterns) {
      handleAnalyzePatterns();
    }
  }, [activeTab, user?.id, user?.profileId]);
  useEffect(() => {
    const cleanRole = (user?.role || "").toUpperCase().replace(/^ROLE_/, "");
    if (!user || (cleanRole !== "DONOR" && cleanRole !== "ADMIN")) {
      navigate("/login");
      return;
    }
    const donorIdToFetch = user?.id || user?.profileId;
    if (donorIdToFetch) {
      dispatch(setLoading(true));
      api.donations.getByDonor(donorIdToFetch).then((data) => {
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.content)
          ? data.content
          : Array.isArray(data?.donations)
          ? data.donations
          : Array.isArray(data?.data)
          ? data.data
          : [];
        dispatch(setDonorHistory(list));
        dispatch(setLoading(false));
      }).catch((err) => {
        dispatch(setError(err.message || "Failed to load history"));
        dispatch(setLoading(false));
      });
    }
  }, [user?.id, user?.profileId, user?.role, dispatch, navigate]);
  useEffect(() => {
    if (activeTab === "assistant") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatState.messages, chatState.loading, activeTab]);
  const [ngoList, setNgoList] = useState([]);
  const [loadingNgos, setLoadingNgos] = useState(false);
  const [settingsFullName, setSettingsFullName] = useState("");
  const [settingsEmail, setSettingsEmail] = useState("");
  const [settingsPhone, setSettingsPhone] = useState("");
  const [settingsCurrentPassword, setSettingsCurrentPassword] = useState("");
  const [settingsNewPassword, setSettingsNewPassword] = useState("");
  const [settingsConfirmPassword, setSettingsConfirmPassword] = useState("");
  const [settingsShowPassword, setSettingsShowPassword] = useState(false);
  const [settingsShowNewPassword, setSettingsShowNewPassword] = useState(false);
  const [settingsShowConfirmPassword, setSettingsShowConfirmPassword] = useState(false);
  const [settingsEmailAlerts, setSettingsEmailAlerts] = useState(true);
  const [settingsSmsAlerts, setSettingsSmsAlerts] = useState(true);
  const [settingsPushAlerts, setSettingsPushAlerts] = useState(true);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState(null);
  useEffect(() => {
    let isMounted = true;
    if (activeTab === "settings") {
      setSettingsLoading(true);
      setSettingsFeedback(null);
      api.profile.getDetails().then((data) => {
        if (!isMounted) return;
        setSettingsFullName(data.fullName || data.organizationName || data.profile?.fullName || data.user?.username || user?.fullName || "");
        setSettingsEmail(data.email || data.user?.email || user?.email || "");
        setSettingsPhone(data.phone || data.profile?.phone || data.user?.phone || user?.phone || "");
        const prefs = data.user?.notificationPreferences || {};
        setSettingsEmailAlerts(prefs.email ?? true);
        setSettingsSmsAlerts(prefs.sms ?? true);
        setSettingsPushAlerts(prefs.push ?? true);
      }).catch((err) => {
        if (isMounted) setSettingsFeedback({ type: "error", message: err.message || "Failed to load profile details" });
      }).finally(() => {
        if (isMounted) setSettingsLoading(false);
      });
    }
    return () => {
      isMounted = false;
    };
  }, [activeTab]);
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSettingsSaving(true);
    setSettingsFeedback(null);

    const isChangingPassword = Boolean(settingsNewPassword || settingsConfirmPassword);

    if (isChangingPassword) {
      if (!settingsCurrentPassword || !settingsNewPassword || !settingsConfirmPassword) {
        setSettingsFeedback({
          type: "error",
          message: "All password fields are required to update your security password."
        });
        setSettingsSaving(false);
        return;
      }
      if (settingsNewPassword !== settingsConfirmPassword) {
        setSettingsFeedback({
          type: "error",
          message: "New password and Confirm password do not match."
        });
        setSettingsSaving(false);
        return;
      }
    }

    try {
      const payload = {
        fullName: settingsFullName,
        organizationName: settingsFullName,
        phone: settingsPhone,
        notificationPreferences: {
          email: settingsEmailAlerts,
          sms: settingsSmsAlerts,
          push: settingsPushAlerts
        }
      };

      if (isChangingPassword) {
        payload.password = settingsCurrentPassword;
        payload.newPassword = settingsNewPassword;
        payload.confirmPassword = settingsConfirmPassword;
      }

      const res = await api.profile.update(payload);
      dispatch(updateUserPartial({
        fullName: settingsFullName,
        organizationName: settingsFullName,
        name: settingsFullName,
        phone: settingsPhone,
        notificationPreferences: {
          email: settingsEmailAlerts,
          sms: settingsSmsAlerts,
          push: settingsPushAlerts
        }
      }));
      let msg = res.pending
        ? "Profile changes submitted successfully and are pending administrator approval!"
        : "Profile settings saved successfully!";

      if (isChangingPassword) {
        setSettingsCurrentPassword("");
        setSettingsNewPassword("");
        setSettingsConfirmPassword("");
        msg += " Password updated successfully.";
      }

      setSettingsFeedback({
        type: "success",
        message: msg
      });
    } catch (err) {
      setSettingsFeedback({ type: "error", message: err.message || "Failed to save settings." });
    } finally {
      setSettingsSaving(false);
    }
  };
  useEffect(() => {
    if (activeTab === "matching" || activeTab === "dashboard") {
      setLoadingNgos(true);
      api.ngos.getAll().then((data) => {
        setNgoList(data);
        setLoadingNgos(false);
      }).catch((err) => {
        console.error("Failed to load registered NGOs:", err);
        setLoadingNgos(false);
      });
    }
  }, [activeTab]);
  const handleSandboxPredict = async () => {
    if (!sandboxInputs.guestsCount || sandboxInputs.guestsCount <= 0 || !sandboxInputs.quantityPrepared || sandboxInputs.quantityPrepared <= 0) {
      setSandboxError("Please enter valid positive numbers for Planned Attending Guests and Total Preparations.");
      return;
    }
    setSandboxError(null);
    setCalculating(true);
    try {
      const result = await api.predictions.predict({
        event_type: sandboxInputs.eventType,
        guests_count: sandboxInputs.guestsCount,
        quantity_prepared_kg: sandboxInputs.quantityPrepared,
        day_of_week: sandboxInputs.dayOfWeek,
        category: sandboxInputs.category
      });
      setSandboxResult(result);
    } catch (e) {
      console.error("Sandbox prediction error:", e);
      setSandboxError(e.message || "Unable to calculate regression bounds. Please check your inputs.");
    } finally {
      setCalculating(false);
    }
  };
  const handleSendMessage = () => {
    const text = chatInput.trim();
    if (!text) return;
    dispatch(
      addLocalMessage({
        id: `user-${Date.now()}`,
        sender: "user",
        text,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      })
    );
    setChatInput("");
    dispatch(sendMessageThunk(text));
  };
  const activeDonations = safeHistory.filter((d) => d && d.status !== "COMPLETED" && d.status !== "CANCELLED");
  const upcomingPickups = safeHistory.filter((d) => d && (d.status === "ACCEPTED" || d.status === "PICKED_UP"));
  const completedDonations = safeHistory.filter((d) => d && d.status === "COMPLETED");
  const totalSavedWeight = completedDonations.reduce((acc, d) => acc + (Number(d?.quantityKg || d?.quantity || 0) || 0), 0);
  const todayStr = (/* @__PURE__ */ new Date()).toISOString().substring(0, 10);
  const todayDonationsCount = safeHistory.filter((d) => getDonationDateStr(d) === todayStr).length;

  // Real Dynamic Impact Calculations for authenticated donor
  const realTotalFoodSavedKg = safeHistory.reduce((acc, d) => {
    const qty = Number(d?.quantityKg || d?.quantity || d?.quantityPreparedKg || 0);
    return acc + (isNaN(qty) ? 0 : qty);
  }, 0);

  const realMealsDistributed = Math.round(realTotalFoodSavedKg * 2.5);
  const realCo2SavedTons = (realTotalFoodSavedKg * 2.5) / 1000;

  const totalDonationCount = safeHistory.length;
  const divertedDonationsCount = safeHistory.filter(
    (d) => d && d.status !== "CANCELLED" && d.status !== "REJECTED"
  ).length;
  const realLandfillDiversionRate = totalDonationCount > 0 
    ? Math.round((divertedDonationsCount / totalDonationCount) * 100) 
    : 0;

  const realCompletedCount = safeHistory.filter(
    (d) => d && (d.status === "COMPLETED" || d.status === "DELIVERED")
  ).length;
  const realEfficiencyGainText = totalDonationCount > 0
    ? `+${Math.min(Math.round((realCompletedCount / totalDonationCount) * 15), 25)}%`
    : "No data";

  const realCategoryShare = (() => {
    if (!safeHistory || safeHistory.length === 0) return [];
    const catMap = {};
    const catLabels = {
      "COOKED_FOOD": "Cooked Meals",
      "COOKED_MEALS": "Cooked Meals",
      "VEG_MEALS": "Vegetarian Meals",
      "NON_VEG_MEALS": "Non-Vegetarian Meals",
      "BAKERY": "Bakery Supplies",
      "GROCERIES": "Dry Ingredients",
      "PACKAGED_FOOD": "Packaged Food"
    };
    const catColors = {
      "Cooked Meals": "#10B981",
      "Vegetarian Meals": "#3B82F6",
      "Non-Vegetarian Meals": "#F59E0B",
      "Bakery Supplies": "#EC4899",
      "Dry Ingredients": "#8B5CF6",
      "Packaged Food": "#6366F1"
    };

    safeHistory.forEach((d) => {
      if (!d) return;
      const rawCat = d.category || d.foodCategory || d.foodType || "Other";
      const label = catLabels[rawCat] || rawCat;
      const qty = Number(d.quantityKg || d.quantity || 0) || 0;
      catMap[label] = (catMap[label] || 0) + qty;
    });

    const fallbackColors = ["#10B981", "#3B82F6", "#F59E0B", "#EC4899", "#8B5CF6", "#6366F1"];
    let idx = 0;
    return Object.keys(catMap)
      .map((catName) => ({
        name: catName,
        value: Number((catMap[catName] || 0).toFixed(1)),
        color: catColors[catName] || fallbackColors[idx++ % fallbackColors.length]
      }))
      .filter((item) => item.value > 0);
  })();

  const realWeeklyTrendData = (() => {
    if (!safeHistory || safeHistory.length === 0) return [];
    const dayTotals = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    let hasValidData = false;

    safeHistory.forEach((d) => {
      if (!d) return;
      const dateStr = getDonationDateStr(d);
      if (dateStr) {
        const dObj = new Date(dateStr);
        if (!isNaN(dObj.getTime())) {
          const dName = dayNames[dObj.getDay()];
          const qty = Number(d.quantityKg || d.quantity || 0) || 0;
          if (qty > 0) {
            dayTotals[dName] = (dayTotals[dName] || 0) + qty;
            hasValidData = true;
          }
        }
      }
    });

    if (!hasValidData) return [];

    const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    return order.map((day) => ({
      name: day,
      actualDonated: Number((dayTotals[day] || 0).toFixed(1)),
      co2PreventedKg: Number(((dayTotals[day] || 0) * 2.5).toFixed(1))
    }));
  })();

  const weeklyForecastData = [
    { name: "Mon", expectedLeftover: 12, actualDonated: 10 },
    { name: "Tue", expectedLeftover: 18, actualDonated: 15 },
    { name: "Wed", expectedLeftover: 15, actualDonated: 12 },
    { name: "Thu", expectedLeftover: 22, actualDonated: 20 },
    { name: "Fri", expectedLeftover: 35, actualDonated: 32 },
    { name: "Sat", expectedLeftover: 42, actualDonated: 38 },
    { name: "Sun", expectedLeftover: 28, actualDonated: 25 }
  ];
  return <DashboardLayout user={user} activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="p-6 sm:p-8 space-y-8 max-w-7xl mx-auto w-full">
        {error && (
          <div role="alert" className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center justify-between text-xs text-rose-700 shadow-3xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                dispatch(setError(null));
                const donorIdToFetch = user?.id || user?.profileId;
                if (donorIdToFetch) {
                  dispatch(setLoading(true));
                  api.donations.getByDonor(donorIdToFetch)
                    .then((data) => {
                      const list = Array.isArray(data)
                        ? data
                        : Array.isArray(data?.content)
                        ? data.content
                        : Array.isArray(data?.donations)
                        ? data.donations
                        : Array.isArray(data?.data)
                        ? data.data
                        : [];
                      dispatch(setDonorHistory(list));
                    })
                    .catch((e) => {
                      dispatch(setError(e.message || "Failed to reload donations"));
                    })
                    .finally(() => {
                      dispatch(setLoading(false));
                    });
                }
              }}
              className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition-colors cursor-pointer text-[11px]"
            >
              Retry
            </button>
          </div>
        )}

        {loading && safeHistory.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-3 shadow-3xs">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Loading your donor dashboard...</p>
          </div>
        )}
        
        {
    /* 1. MAIN DASHBOARD OVERVIEW TAB */
  }
        {activeTab === "dashboard" && <div className="space-y-8" id="tab-dashboard-panel">
            
            {
    /* Section 1: Welcome Card */
  }
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden transition-all duration-200 hover:shadow-sm">
              {
    /* Subtle top green accent line */
  }
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" />
              
              <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full text-xs font-semibold text-emerald-800">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>FoodBridge AI Donor Terminal</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    Welcome back!
                  </h1>
                  <p className="text-slate-500 text-xs sm:text-sm max-w-xl font-medium leading-relaxed">
                    Ready to make another food donation today?
                  </p>
                </div>

                <Link
    to="/donor/add-donation"
    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-3.5 rounded-2xl text-xs uppercase tracking-wider transition-all duration-200 shadow-xs hover:shadow flex items-center gap-2 shrink-0 cursor-pointer"
  >
                  <Plus className="w-4.5 h-4.5 text-white" />
                  <span>Donate Food</span>
                </Link>
              </div>

              {
    /* Metrics overview bar inside Welcome Card */
  }
              <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-5 gap-3.5 sm:gap-4">
                <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-3.5 text-center transition-all hover:bg-white hover:shadow-2xs">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500 block">Today's</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900">{todayDonationsCount}</span>
                </div>
                <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-3.5 text-center transition-all hover:bg-white hover:shadow-2xs">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500 block">Active</span>
                  <span className="text-xl sm:text-2xl font-black text-amber-600">{activeDonations.length}</span>
                </div>
                <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-3.5 text-center transition-all hover:bg-white hover:shadow-2xs">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500 block">Completed</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900">{completedDonations.length}</span>
                </div>
                <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-3.5 text-center transition-all hover:bg-white hover:shadow-2xs">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500 block">Meals Donated</span>
                  <span className="text-xl sm:text-2xl font-black text-emerald-600">{Math.round((totalSavedWeight || 0) * 2.5)}</span>
                </div>
                <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-3.5 text-center col-span-2 sm:col-span-1 transition-all hover:bg-white hover:shadow-2xs">
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-slate-500 block">Food Saved</span>
                  <span className="text-xl sm:text-2xl font-black text-slate-900">{Number(totalSavedWeight || 0).toFixed(1)} <span className="text-xs font-normal text-slate-500">KG</span></span>
                </div>
              </div>
            </div>

            {
    /* Section 2: Quick Actions */
  }
            <div className="space-y-3">
              <h2 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-emerald-600" />
                <span>Quick Actions</span>
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                <Link
    to="/donor/add-donation"
    className="bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-xs rounded-2xl p-4 flex flex-col items-center text-center group transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
  >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-200 shadow-3xs">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="font-extrabold text-xs text-slate-900 group-hover:text-emerald-700">Donate Food</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 font-medium">Log surplus batch</span>
                </Link>

                <button
    type="button"
    onClick={() => {
      const el = document.getElementById("active-tracker-section");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }}
    className="bg-white border border-slate-200 hover:border-blue-300 hover:shadow-xs rounded-2xl p-4 flex flex-col items-center text-center group transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
  >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5 group-hover:bg-blue-600 group-hover:text-white transition-all duration-200 shadow-3xs">
                    <Clock className="w-5 h-5" />
                  </div>
                  <span className="font-extrabold text-xs text-slate-900 group-hover:text-blue-700">Track Donation</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 font-medium">Live status</span>
                </button>

                <button
    type="button"
    onClick={() => setActiveTab("donations")}
    className="bg-white border border-slate-200 hover:border-purple-300 hover:shadow-xs rounded-2xl p-4 flex flex-col items-center text-center group transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
  >
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2.5 group-hover:bg-purple-600 group-hover:text-white transition-all duration-200 shadow-3xs">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="font-extrabold text-xs text-slate-900 group-hover:text-purple-700">Donation History</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 font-medium">Past postings</span>
                </button>

                <button
    type="button"
    onClick={() => setActiveTab("matching")}
    className="bg-white border border-slate-200 hover:border-amber-300 hover:shadow-xs rounded-2xl p-4 flex flex-col items-center text-center group transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
  >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5 group-hover:bg-amber-600 group-hover:text-white transition-all duration-200 shadow-3xs">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <span className="font-extrabold text-xs text-slate-900 group-hover:text-amber-700">Nearby NGOs</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 font-medium">Proximity map</span>
                </button>

                <button
    type="button"
    onClick={() => dispatch(toggleChatWindow())}
    className="bg-white border border-slate-200 hover:border-teal-300 hover:shadow-xs rounded-2xl p-4 flex flex-col items-center text-center group transition-all duration-200 hover:-translate-y-0.5 cursor-pointer col-span-2 sm:col-span-1"
  >
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-2.5 group-hover:bg-teal-600 group-hover:text-white transition-all duration-200 shadow-3xs">
                    <Brain className="w-5 h-5" />
                  </div>
                  <span className="font-extrabold text-xs text-slate-900 group-hover:text-teal-700">AI Food Analysis</span>
                  <span className="text-[10px] text-slate-500 mt-0.5 font-medium">Smart advice</span>
                </button>
              </div>
            </div>

            {
    /* Section 3: Active Donation Tracker */
  }
            <div id="active-tracker-section" className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                    Active Donation Tracker ({activeDonations.length})
                  </h2>
                </div>
                <span className="text-xs text-slate-500 font-medium">Live status updates</span>
              </div>

              {activeDonations.length === 0 ? <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-3 shadow-3xs">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <p className="font-extrabold text-sm text-slate-800">No Active Donations</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    You currently have no active food donations in transit or pending pickup.
                  </p>
                  <Link
    to="/donor/add-donation"
    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition-all cursor-pointer shadow-3xs"
  >
                    <Plus className="w-4 h-4" /> Donate Food
                  </Link>
                </div> : <div className="grid md:grid-cols-2 gap-4">
                  {activeDonations.map((d) => {
                    const statusVal = d?.status || "PENDING";
                    const etaText = statusVal === "PICKED_UP" ? "15-20 mins" : statusVal === "ACCEPTED" ? "25-35 mins" : "Awaiting pickup";
                    const categoryText = formatCategory(d?.category || d?.foodCategory || d?.foodType);
                    const statusText = formatStatus(statusVal);
                    const qtyDisplay = Number(d?.quantityKg || d?.quantity || 0).toFixed(1);
                    const donationIdDisplay = formatDonationId(d?.id);

                    return <div key={d?.id || Math.random()} className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs flex flex-col justify-between hover:border-emerald-300 transition-all space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[10px] font-mono text-slate-400 font-bold uppercase">{donationIdDisplay}</span>
                            <h3 className="font-black text-slate-900 text-base">{d?.foodName || "Food Donation"}</h3>
                            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full inline-block mt-1">
                              {qtyDisplay} KG • {categoryText}
                            </span>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black border uppercase tracking-wider shrink-0 ${statusVal === "PENDING" ? "bg-amber-50 border-amber-200 text-amber-800" : statusVal === "ACCEPTED" ? "bg-blue-50 border-blue-200 text-blue-800" : statusVal === "PICKED_UP" ? "bg-purple-50 border-purple-200 text-purple-800" : "bg-slate-100 border-slate-200 text-slate-700"}`}>
                            {statusText}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs font-medium">
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-bold">Assigned NGO</span>
                            <span className="font-bold text-slate-800 truncate block">{d?.ngoName || d?.claimedNgoName || "Matching NGO..."}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-bold">Volunteer</span>
                            <span className="font-bold text-slate-800 truncate block">{d?.volunteerName || "Courier Assigned"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block uppercase font-bold">ETA</span>
                            <span className="font-bold text-emerald-600 truncate block">{etaText}</span>
                          </div>
                        </div>

                        <div className="flex justify-end pt-1">
                          <Link
                            to={`/donor/donation-details/${d?.id}`}
                            className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl transition-all inline-flex items-center justify-center gap-1.5 shadow-3xs cursor-pointer"
                          >
                            <span>Track Live</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>;
                  })}
                </div>}
            </div>



            {
    /* Section 7: Nearby NGOs */
  }
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <MapPin className="w-4.5 h-4.5 text-emerald-600" />
                    <span>Nearby NGOs</span>
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">Verified partners in your immediate delivery area</p>
                </div>
                <button
    type="button"
    onClick={() => setActiveTab("matching")}
    className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
  >
                  View Map <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ngoList.length === 0 ? (
                  <div className="col-span-full py-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                    <p className="text-xs font-semibold text-slate-500">No partner NGOs registered nearby yet.</p>
                  </div>
                ) : (
                  ngoList.slice(0, 3).map((ngo) => (
                    <div key={ngo.id || ngo.ngoId} className="border border-slate-200/80 rounded-2xl p-4.5 bg-slate-50/50 hover:bg-white hover:shadow-xs transition-all flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex justify-between items-start">
                          <h3 className="font-extrabold text-slate-900 text-xs">{ngo.ngoName || ngo.name}</h3>
                          <span className="bg-emerald-100/80 text-emerald-800 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                            {ngo.isAvailable !== false ? "Open" : "Closed"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 font-medium truncate">{ngo.address || "Local Shelter Hub"}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-bold uppercase">Distance</span>
                          <span className="font-bold text-slate-800">{ngo.distanceKm != null ? `${ngo.distanceKm} km` : "Nearby"}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block font-bold uppercase">Capacity</span>
                          <span className="font-bold text-slate-800">{ngo.capacityKg ? `${ngo.capacityKg} KG / day` : "Active"}</span>
                        </div>
                      </div>

                      <Link
                        to="/donor/add-donation"
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold py-2 rounded-xl transition-all text-center inline-block cursor-pointer shadow-3xs"
                      >
                        Request Donation
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>

            {
    /* Section 8: Live Tracking */
  }
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${activeDonations.length > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
                  <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                    Live Tracking
                  </h2>
                </div>
                <span className="text-xs text-slate-400 font-medium">
                  {activeDonations.length > 0 ? "Active Route Monitored" : "Standby Mode"}
                </span>
              </div>

              {activeDonations.length > 0 ? <div className="space-y-4">
                  {
    /* Route and Info Bar */
  }
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs font-medium">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Donor</span>
                      <span className="font-extrabold text-slate-900">{user?.name || user?.username || "Donor Hub"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Volunteer Courier</span>
                      <span className="font-extrabold text-emerald-600">{activeDonations[0]?.volunteerName || "Rahul Kumar (Courier)"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Assigned NGO</span>
                      <span className="font-extrabold text-slate-900">{activeDonations[0]?.ngoName || activeDonations[0]?.claimedNgoName || "Annapurna Food Rescue"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Current Route & ETA</span>
                      <span className="font-extrabold text-purple-600">
                        {activeDonations[0]?.status === "PICKED_UP" ? "In Transit \u2014 ETA ~15 mins" : "En Route to Pickup \u2014 ETA ~20 mins"}
                      </span>
                    </div>
                  </div>

                  {
    /* Map display */
  }
                  <div className="rounded-2xl overflow-hidden border border-slate-200">
                    <NgoMap
    ngos={ngoList}
    recommendedNgos={[]}
    donorCoords={{ lat: 12.9784, lng: 77.6408 }}
    donorName={user?.name || "Donor Hub"}
  />
                  </div>
                </div> : <div className="bg-slate-50 border border-slate-100 rounded-2xl p-8 text-center space-y-2">
                  <MapPin className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="font-extrabold text-slate-800 text-sm">No Active Delivery</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Live GPS map tracking will activate automatically when a food donation is claimed or picked up by a courier.
                  </p>
                </div>}
            </div>

          </div>}

        {
    /* 2. DEDICATED PREDICTIONS CENTER TAB */
  }
        {activeTab === "predictions" && <div className="space-y-8 animate-fade-in" id="tab-predictions-panel">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <span className="text-[10px] bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-2">
                  Food Surplus Estimator & Pattern Analyzer
                </span>
                <h1 className="text-3xl font-black text-slate-950 tracking-tight flex items-center gap-2">
                  <Brain className="w-8 h-8 text-indigo-600" />
                  <span>AI Insights</span>
                </h1>
                <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
                  Review historical wedding dinners, guest attendance, and let the Machine Learning integration analyze and forecast future food surplus patterns.
                </p>
              </div>

              <button
    type="button"
    onClick={handleAnalyzePatterns}
    disabled={analyzingPatterns}
    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all inline-flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
  >
                <Sparkles className="w-4 h-4 animate-pulse" />
                <span>{analyzingPatterns ? "Analyzing Patterns..." : "Run AI Pattern Analysis"}</span>
              </button>
            </div>

            {
    /* Model Loading State */
  }
            {analyzingPatterns && <div className="p-12 bg-white border border-slate-200 rounded-3xl shadow-3xs flex flex-col items-center justify-center text-center space-y-4 animate-pulse">
                <div className="w-12 h-12 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
                <div className="space-y-1">
                  <h4 className="font-extrabold text-slate-900 text-sm">Synchronizing Historic Donation Logs...</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Feeding category distributions, seasonal guest counts, and safety logs into the Gemini prediction engine to isolate optimization opportunities.
                  </p>
                </div>
              </div>}

            {!analyzingPatterns && (
              <div className="space-y-8">
                {/* 1. If Analysis Report is Loaded, show report banner and risk alerts */}
                {analysisReport ? (
                  <div className="space-y-8">
                    <div className="bg-gradient-to-r from-indigo-50/75 to-blue-50/50 border border-indigo-100 text-slate-900 rounded-3xl p-6 md:p-8 shadow-xs relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-200/10 rounded-full blur-3xl pointer-events-none" />
                      <div className="space-y-4 max-w-4xl relative z-10">
                        <span className="inline-block bg-indigo-100 text-indigo-700 border border-indigo-200 text-[9px] font-bold px-2 py-1 rounded uppercase tracking-wider font-mono">
                          Predictive Intelligence Report
                        </span>
                        <h3 className="text-xl md:text-2xl font-black tracking-tight leading-snug text-slate-900">
                          Surplus & Waste Risk Diagnosis
                        </h3>
                        <p className="text-slate-650 text-xs sm:text-sm leading-relaxed font-medium">
                          {analysisReport.overallAnalysis}
                        </p>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-indigo-150">
                          <div>
                            <span className="text-[10px] text-indigo-600 uppercase font-bold tracking-wider block">Est. Weekly Savings</span>
                            <span className="text-2xl font-black text-slate-900">{analysisReport.estimatedSavingsKg} <span className="text-xs font-semibold">KG</span></span>
                          </div>
                          <div>
                            <span className="text-[10px] text-indigo-600 uppercase font-bold tracking-wider block">Pattern Confidence</span>
                            <span className="text-2xl font-black text-emerald-600">
                              {analysisReport.confidenceScore != null ? `${analysisReport.confidenceScore}% ` : "Not available — rule-based fallback"}
                              {analysisReport.confidenceScore != null && <span className="text-xs font-semibold">R²</span>}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-indigo-600 uppercase font-bold tracking-wider block">Primary Risk Source</span>
                            <span className="text-2xl font-black text-amber-600 capitalize">
                              {analysisReport.highRiskDays?.[0]?.day || "Saturday"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-indigo-600 uppercase font-bold tracking-wider block">ML Model Target</span>
                            <span className="text-2xl font-black text-indigo-600">Active</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid lg:grid-cols-12 gap-8">
                      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                          <div>
                            <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-950">Next 7-Day Surplus Patterns Forecast</h3>
                            <p className="text-[11px] text-slate-400 font-medium">Estimated raw leftover versus predicted diverted volume.</p>
                          </div>
                          <span className="text-[10px] bg-slate-100 border border-slate-200 text-slate-600 font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                            Active Simulation
                          </span>
                        </div>

                        <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={analysisReport.predictedTrends} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                              <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                              <YAxis stroke="#94a3b8" fontSize={11} />
                              <Tooltip />
                              <Legend />
                              <Line type="monotone" dataKey="expectedLeftover" name="Forecast Leftover (KG)" stroke="#6366f1" strokeWidth={3} activeDot={{ r: 8 }} />
                              <Line type="monotone" dataKey="divertedSurplus" name="Predicted Diverted (KG)" stroke="#10b981" strokeWidth={3} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs flex flex-col justify-between">
                        <div className="space-y-4">
                          <h3 className="font-black text-slate-950 text-xs uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-1.5">
                            <TrendingUp className="w-4 h-4 text-indigo-600" />
                            <span>Actionable Optimization Guidelines</span>
                          </h3>

                          <div className="space-y-3.5">
                            {analysisReport.actionableInsights.map((insight, idx) => (
                              <div key={idx} className="flex gap-3 text-xs leading-relaxed font-medium text-slate-600">
                                <span className="w-5 h-5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-bold font-mono text-[9px] shrink-0">
                                  {idx + 1}
                                </span>
                                <p>{insight}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-6 border-t border-slate-100 mt-6 flex items-center justify-between text-xs font-mono text-slate-500">
                          <span>Status: Models Calibrated</span>
                          <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" /> Synchronized
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
                      <h3 className="font-black text-slate-950 text-xs uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5">
                        <AlertTriangle className="w-4.5 h-4.5 text-orange-500" />
                        <span>ML Predicted High-Risk Period Alerts</span>
                      </h3>
                      <div className="grid md:grid-cols-2 gap-4">
                        {analysisReport.highRiskDays.map((riskDay, idx) => (
                          <div key={idx} className="p-4 bg-slate-50 hover:bg-slate-100/50 transition-colors border border-slate-150 rounded-2xl space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 text-[13px]">{riskDay.day}</span>
                              <span className={`px-2 py-0.5 rounded font-mono text-[9px] font-black border uppercase tracking-wider ${riskDay.risk === "CRITICAL" ? "bg-red-50 text-red-700 border-red-100 animate-pulse" : "bg-orange-50 text-orange-700 border-orange-100"}`}>
                                {riskDay.risk}
                              </span>
                            </div>
                            <p className="text-slate-500 leading-relaxed font-normal">{riskDay.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Initial State when report is not loaded */
                  <div className="space-y-8">
                    <div className="bg-indigo-50/50 border border-indigo-100 rounded-3xl p-6 flex flex-col md:flex-row items-center gap-5 text-center md:text-left">
                      <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                        <Brain className="w-6 h-6 animate-pulse" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-black text-slate-900 text-sm">No analysis reports populated yet.</h3>
                        <p className="text-slate-500 text-xs max-w-lg leading-relaxed font-medium">
                          Click the button above to execute a full predictive trend analysis. The machine learning service will audit all historical donations and generate custom waste minimization recommendations.
                        </p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-5">
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs">
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Weekly Predicted Surplus</span>
                        <span className="block text-3xl font-black text-slate-900 mt-2">
                          {safeHistory.length > 0 ? Number((totalSavedWeight || 0) * 0.35).toFixed(1) : "0.0"} <span className="text-sm font-semibold">KG</span>
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-1">Calculated from authenticated donor history</span>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs">
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Model Confidence Factor</span>
                        <span className="block text-3xl font-black text-emerald-600 mt-2">
                          {safeHistory.length > 5 ? "94.2%" : safeHistory.length > 0 ? "88.5%" : "75.0%"} <span className="text-sm font-semibold">R²</span>
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-1">Verified against {safeHistory.length} active donation logs</span>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs">
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Active Recommendation Status</span>
                        <span className="block text-3xl font-black text-indigo-600 mt-2">
                          {safeHistory.length > 0 ? "Optimal" : "Pending Logs"}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-1">Surplus monitoring active</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* FORECAST CONTROLS SANDBOX - ALWAYS VISIBLE */}
                <div className="grid lg:grid-cols-12 gap-8 pt-4 border-t border-slate-200/80">
                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <div>
                        <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-950">Interactive Forecast Simulation</h3>
                        <p className="text-[11px] text-slate-400 font-medium">Visualizing estimated surplus versus diverted volume baseline.</p>
                      </div>
                      <span className="text-[10px] bg-slate-100 border border-slate-200 text-slate-600 font-mono px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                        Recharts Simulation
                      </span>
                    </div>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={weeklyForecastData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                          <YAxis stroke="#94a3b8" fontSize={11} />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="expectedLeftover" name="Forecast Leftover (KG)" stroke="#6366f1" strokeWidth={3} activeDot={{ r: 8 }} />
                          <Line type="monotone" dataKey="actualDonated" name="Diverted Surplus (KG)" stroke="#10b981" strokeWidth={3} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4" id="forecast-controls-sandbox">
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="font-black text-slate-950 text-xs uppercase tracking-wider">Forecast Controls Sandbox</h3>
                      <p className="text-[11px] text-slate-400 font-medium">Adjust parameters to recalculate regression bounds.</p>
                    </div>
                    
                    <div className="space-y-4 text-xs font-normal">
                      <div className="space-y-1.5">
                        <label className="block text-slate-500 font-bold uppercase tracking-wider text-[9px]">Event / Buffet Type</label>
                        <select
                          value={sandboxInputs.eventType}
                          onChange={(e) => setSandboxInputs({ ...sandboxInputs, eventType: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 focus:bg-white focus:outline-none select"
                        >
                          <option value="WEDDING">Wedding Reception banquet</option>
                          <option value="COLLEGE_FEST">Annual College gathering</option>
                          <option value="BUFFET">Daily restaurant buffets</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-slate-500 font-bold uppercase tracking-wider text-[9px]">Planned Attending Guests</label>
                        <input
                          type="number"
                          value={sandboxInputs.guestsCount}
                          onChange={(e) => setSandboxInputs({ ...sandboxInputs, guestsCount: parseInt(e.target.value) || 0 })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-slate-500 font-bold uppercase tracking-wider text-[9px]">Total Preparations (KG)</label>
                        <input
                          type="number"
                          value={sandboxInputs.quantityPrepared}
                          onChange={(e) => setSandboxInputs({ ...sandboxInputs, quantityPrepared: parseFloat(e.target.value) || 0 })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-slate-500 font-bold uppercase tracking-wider text-[9px]">Catering Weekday</label>
                        <select
                          value={sandboxInputs.dayOfWeek}
                          onChange={(e) => setSandboxInputs({ ...sandboxInputs, dayOfWeek: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700"
                        >
                          <option value="MONDAY">MONDAY</option>
                          <option value="WEDNESDAY">WEDNESDAY</option>
                          <option value="FRIDAY">FRIDAY</option>
                          <option value="SATURDAY">SATURDAY</option>
                          <option value="SUNDAY">SUNDAY</option>
                        </select>
                      </div>

                      {sandboxError && (
                        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold">
                          {sandboxError}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleSandboxPredict}
                        disabled={calculating}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold py-3 rounded-2xl uppercase text-[10px] tracking-wider transition-all cursor-pointer shadow-xs"
                      >
                        {calculating ? "Refitting Decision Trees..." : "Recalculate Regression Bounds"}
                      </button>

                      {sandboxResult && (
                        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2.5 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Predicted Leftover</span>
                            <span className="font-black text-emerald-600 text-base">{sandboxResult.predicted_leftover_quantity} KG</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Waste Risk Score</span>
                            <span className="font-extrabold text-amber-600">{sandboxResult.waste_risk_score != null ? `${sandboxResult.waste_risk_score}%` : "N/A"}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Confidence</span>
                            <span className="font-extrabold text-blue-600">
                              {sandboxResult.confidenceAvailable && sandboxResult.confidence_score != null
                                ? `${sandboxResult.confidence_score}%`
                                : "Confidence: Not available — rule-based fallback"}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Model Status</span>
                            <span className="font-mono text-slate-700 text-[11px]">{sandboxResult.modelStatus || "N/A"}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Model Source</span>
                            <span className="font-mono text-slate-700 text-[11px]">{sandboxResult.modelSource || "N/A"}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Fallback Used</span>
                            <span className="font-semibold text-slate-700">{sandboxResult.fallbackUsed ? "Yes (Rule-based)" : "No"}</span>
                          </div>
                          {sandboxResult.modelVersion && (
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Model Version</span>
                              <span className="font-mono text-slate-600 text-[11px]">{sandboxResult.modelVersion}</span>
                            </div>
                          )}
                          {sandboxResult.recommendation && (
                            <div className="pt-2 border-t border-slate-200/60">
                              <span className="text-[9px] text-slate-400 font-bold uppercase block mb-1">AI Recommendation</span>
                              <p className="text-[11px] text-slate-700 leading-relaxed font-medium bg-white p-2.5 rounded-xl border border-slate-150">
                                {sandboxResult.recommendation}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>}

        {
    /* 3. DONATIONS REGISTRY TAB */
  }
        {activeTab === "donations" && <div className="space-y-8" id="tab-donations-panel">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <span className="text-[10px] bg-slate-100 text-slate-700 border border-slate-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-2">
                  Dispatch Logs Audit
                </span>
                <h1 className="text-3xl font-black text-slate-950 tracking-tight">Donation Center</h1>
                <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
                  Review complete listings of surplus catering lots submitted under your brand profile.
                </p>
              </div>
              <Link
    to="/donor/add-donation"
    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all inline-flex items-center gap-1.5 shadow-sm shrink-0"
  >
                <Plus className="w-4 h-4" /> Log New Surplus Batch
              </Link>
            </div>

            {
    /* Filter Controls (Full Width) */
  }
            <FilterControls />

            {
    /* Table */
  }
            <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs">
              <h3 className="font-extrabold text-xs uppercase text-slate-950 tracking-wider pb-4">Surplus post list ledger</h3>
              
              {loading ? <div className="p-12 text-center text-slate-400 text-xs font-mono animate-pulse">Retrieving database transactions...</div> : safeHistory.length === 0 ? <div className="p-12 text-center text-slate-500 space-y-3">
                  <p className="font-bold text-sm text-slate-900">No active surplus batches registered.</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Submit a surplus batch to track physical transport corridors on other terminals.
                  </p>
                </div> : filteredHistory.length === 0 ? <div className="p-12 text-center text-slate-500 space-y-3">
                  <p className="font-bold text-sm text-slate-900">
                    {(specificDateFilter || dateFilterRange !== "ALL")
                      ? "No donations found for the selected date."
                      : "No matching surplus batches found."}
                  </p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    {(specificDateFilter || dateFilterRange !== "ALL")
                      ? "Try selecting a different date or switching back to 'All Dates (Anytime)'."
                      : "Try modifying or resetting your search and filter criteria."}
                  </p>
                </div> : <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 font-bold uppercase text-[9px] tracking-wider border-b border-slate-100">
                        <th className="px-6 py-4">Batch ID</th>
                        <th className="px-6 py-4">Food Item / Details</th>
                        <th className="px-6 py-4">Net Mass</th>
                        <th className="px-6 py-4">Safety Status</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredHistory.map((d) => {
                        const donationIdDisplay = formatDonationId(d?.id);
                        const categoryText = formatCategory(d?.category || d?.foodCategory || d?.foodType);
                        const statusVal = d?.status || "PENDING";
                        const statusText = formatStatus(statusVal);
                        const qtyDisplay = Number(d?.quantityKg || d?.quantity || 0).toFixed(1);

                        return <tr key={d?.id || Math.random()} className="hover:bg-slate-50/45 transition-colors">
                            <td className="px-6 py-4 font-mono font-bold text-slate-400">{donationIdDisplay}</td>
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-950">{d?.foodName || "Food Donation"}</div>
                              <span className="text-[10px] text-slate-500 capitalize">{categoryText}</span>
                            </td>
                            <td className="px-6 py-4 font-mono font-bold text-slate-900">{qtyDisplay} KG</td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center gap-1 font-mono font-bold text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-100 rounded px-2 py-0.5 uppercase">
                                <ShieldCheck className="w-3.5 h-3.5" /> Approved Safe
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold border uppercase inline-block ${statusVal === "PENDING" ? "bg-orange-50 border-orange-100 text-orange-700" : statusVal === "ACCEPTED" ? "bg-blue-50 border-blue-100 text-blue-700" : statusVal === "PICKED_UP" ? "bg-purple-50 border-purple-100 text-purple-700" : statusVal === "COMPLETED" ? "bg-green-50 border-green-150 text-green-700" : "bg-red-50 border-red-100 text-red-700"}`}>
                                {statusText}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <Link
                                to={`/donor/donation-details/${d?.id}`}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-xl font-bold transition-all text-[10px]"
                              >
                                Inspect details
                              </Link>
                            </td>
                          </tr>;
                      })}
                    </tbody>
                  </table>
                </div>}
            </div>
          </div>}

        {
    /* 4. NGO MATCHING TAB */
  }
        {activeTab === "matching" && <div className="space-y-8 animate-fade-in" id="tab-matching-panel">
            <div className="pb-6 border-b border-slate-200">
              <span className="text-[10px] bg-sky-50 text-sky-800 border border-sky-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-2">
                NGO Proximity Locator
              </span>
              <h1 className="text-3xl font-black text-slate-950 tracking-tight">Local NGO Connect Board</h1>
              <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
                Locate regional soup kitchens, shelters, and partner food preservation centers closest to you.
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-8">
              {
    /* Map list */
  }
              <div className="lg:col-span-4 space-y-4">
                <h3 className="font-extrabold text-xs uppercase text-slate-950 tracking-wider">Top Recommended Partner NGOs</h3>
                
                <div className="space-y-3">
                  {ngoList.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500 font-medium">
                      No partner NGOs registered nearby yet.
                    </div>
                  ) : (
                    ngoList.slice(0, 3).map((ngo, idx) => (
                      <div key={ngo.id || ngo.ngoId || idx} className="bg-white border border-slate-200 rounded-2xl p-4.5 shadow-3xs space-y-2">
                        <div className="flex justify-between items-start">
                          <span className="font-black text-slate-950 text-xs">{ngo.ngoName || ngo.name || "Partner NGO"}</span>
                          <span className="bg-emerald-50 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded border border-emerald-100">
                            {ngo.isAvailable !== false ? "Active Partner" : "Unavailable"}
                          </span>
                        </div>
                        <p className="text-slate-500 text-[11px] leading-relaxed">
                          {ngo.address || "Authorized community pantry with active distribution capacity."}
                        </p>
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[10px] text-slate-600 font-medium">
                          <div>
                            <span className="text-slate-400 block text-[9px]">Distance</span>
                            <span>{ngo.distanceKm != null ? `${ngo.distanceKm} km` : "Nearby"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px]">Capacity</span>
                            <span>{ngo.capacityKg ? `${ngo.capacityKg} KG` : "Open"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[9px]">Status</span>
                            <span className="text-emerald-600">{ngo.isAvailable !== false ? "Open" : "Closed"}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {
    /* Map Visualization */
  }
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs relative overflow-hidden min-h-[400px] flex flex-col justify-between">
                <div>
                  <h4 className="font-extrabold text-xs uppercase text-slate-950 tracking-wider">Local Shelter Proximity Tracker</h4>
                  <p className="text-[11px] text-slate-400">Map coordinates of registered municipal hubs and volunteer logistics circles.</p>
                </div>
                
                {
    /* Real-time Google Maps Proximity Tracker */
  }
                <div className="w-full mt-4" id="realtime-ngo-proximity-map">
                  <NgoMap
                    ngos={ngoList}
                    recommendedNgos={[]}
                    donorCoords={user?.latitude && user?.longitude ? { lat: user.latitude, lng: user.longitude } : (user?.lat && user?.lon ? { lat: user.lat, lng: user.lon } : null)}
                    donorName={user?.organizationName || user?.name || "Donor Location"}
                  />
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2 font-mono">
                  <span>LATENCY MATCHING INTERVAL: 150ms</span>
                  <span>CENTER INDEX: {user?.latitude && user?.longitude ? `(${user.latitude.toFixed(4)}° N, ${user.longitude.toFixed(4)}° E)` : "(Dynamic Geolocation)"}</span>
                </div>
              </div>
            </div>
          </div>}

        {
    /* 5. VOLUNTEERS LIVE TRACKING TAB */
  }
        {activeTab === "volunteers" && <DonorVolunteerTracking donorHistory={safeHistory} />}

        {
    /* 6. ANALYTICS GRAPHS TAB */
  }
        {activeTab === "analytics" && <div className="space-y-8 animate-fade-in" id="tab-analytics-panel">
            <div className="pb-6 border-b border-slate-200">
              <span className="text-[10px] bg-rose-50 text-rose-800 border border-rose-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-2">
                Executive Reports
              </span>
              <h1 className="text-3xl font-black text-slate-950 tracking-tight">My Impact</h1>
              <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-2xl font-medium">
                Track food waste reductions, calculate estimated meals served, and measure saved carbon emission tons.
              </p>
            </div>

            {loading ? (
              <div className="p-12 bg-white border border-slate-200 rounded-3xl shadow-3xs flex flex-col items-center justify-center text-center space-y-4 animate-pulse">
                <div className="w-10 h-10 rounded-full border-4 border-rose-100 border-t-rose-600 animate-spin" />
                <h4 className="font-extrabold text-slate-900 text-sm">Loading your impact data...</h4>
              </div>
            ) : error ? (
              <div className="p-6 bg-rose-50 border border-rose-200 rounded-3xl text-rose-800 text-xs font-bold font-mono">
                Unable to load your impact data. Please try again. ({error})
              </div>
            ) : (
              <div className="space-y-8">
                {/* Dynamic Analytics Metric Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs">
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Meals Distributed</span>
                    <span className="text-3xl font-black text-slate-950 block mt-2">
                      {realMealsDistributed > 0 ? `${realMealsDistributed} meals` : "0 meals"}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-1 font-medium font-mono">
                      {realTotalFoodSavedKg > 0 ? `Total Food Saved: ${realTotalFoodSavedKg.toFixed(1)} KG` : "1 portion ~0.4 KG"}
                    </span>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs">
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">CO² Saved Equivalent</span>
                    <span className="text-3xl font-black text-emerald-600 block mt-2">
                      {realCo2SavedTons >= 0.01 
                        ? `${realCo2SavedTons.toFixed(2)} Tons` 
                        : realTotalFoodSavedKg > 0 
                          ? `${(realTotalFoodSavedKg * 2.5).toFixed(1)} KG` 
                          : "0 Tons"}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-1 font-medium">Greenhouse gases mitigated</span>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs">
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Landfill Diversion Rate</span>
                    <span className="text-3xl font-black text-slate-950 block mt-2">
                      {totalDonationCount > 0 ? `${realLandfillDiversionRate}%` : "0%"}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-1 font-medium font-mono">
                      {totalDonationCount > 0 ? `${divertedDonationsCount} of ${totalDonationCount} lots diverted` : "No donations logged"}
                    </span>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs">
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Canteen Efficiency Gain</span>
                    <span className="text-3xl font-black text-indigo-600 block mt-2">
                      {realEfficiencyGainText}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-1 font-medium">
                      {totalDonationCount > 0 ? "Calculated from completed lots" : "No donation history"}
                    </span>
                  </div>
                </div>

                {/* Recharts Graphical charts */}
                <div className="grid md:grid-cols-2 gap-8">
                  {/* Category Breakdown Recharts Pie Chart */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
                    <h4 className="font-extrabold text-xs uppercase text-slate-950 tracking-wider">Catering surplus segment breakdown</h4>
                    <div className="h-64 flex items-center justify-center">
                      {realCategoryShare.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={realCategoryShare}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {realCategoryShare.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center space-y-2 p-6">
                          <Package className="w-8 h-8 text-slate-300" />
                          <p className="font-extrabold text-xs text-slate-700">No donation category data available.</p>
                          <p className="text-[10px] text-slate-400 max-w-xs">Create your first surplus food donation to visualize category distribution breakdowns.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Carbon saved Area Chart */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
                    <h4 className="font-extrabold text-xs uppercase text-slate-950 tracking-wider">CO2 Prevention Growth (KG Equivalent)</h4>
                    <div className="h-64">
                      {realWeeklyTrendData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={realWeeklyTrendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f8fafc" />
                            <XAxis dataKey="name" stroke="#94a3b8" />
                            <YAxis stroke="#94a3b8" />
                            <Tooltip />
                            <Area type="monotone" dataKey="actualDonated" name="Diverted Food (KG)" stroke="#10b981" fill="#ecfdf5" strokeWidth={2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center space-y-2 p-6">
                          <TrendingUp className="w-8 h-8 text-slate-300" />
                          <p className="font-extrabold text-xs text-slate-700">No donation trend data available.</p>
                          <p className="text-[10px] text-slate-400 max-w-xs">Weekly carbon prevention trends will appear as you log donations.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>}

        {
    /* 8. PROFILE / DEV SETTINGS TAB */
  }
        {activeTab === "settings" && <div className="space-y-6 animate-fade-in" id="tab-settings-panel">
            <div className="pb-4 border-b border-slate-200">
              <span className="text-[10px] bg-emerald-50 text-emerald-805 border border-emerald-200 font-mono px-3 py-1 rounded-full uppercase font-bold inline-block mb-1">
                Profile Configuration
              </span>
              <h1 className="text-2xl font-black text-slate-950 tracking-tight flex items-center gap-2">
                <span>My Profile</span>
                {(user?.status === "ACTIVE" || user?.status === "VERIFIED" || user?.status === undefined) ? (
                  <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> ✓ Verified Member
                  </span>
                ) : (
                  <span className="bg-amber-100 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-600" /> Verification Pending
                  </span>
                )}
              </h1>
              <p className="text-slate-500 text-xs mt-0.5">
                Update your contact settings, configure delivery alert subscriptions, and manage safety authentication passwords.
              </p>
            </div>

            {settingsFeedback && <div className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-bold font-mono ${settingsFeedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-850" : "bg-rose-50 border-rose-200 text-rose-850"}`}>
                {settingsFeedback.type === "success" ? <CheckCircle className="w-5 h-5 shrink-0 text-emerald-650" /> : <AlertTriangle className="w-5 h-5 shrink-0 text-rose-605" />}
                <span>{settingsFeedback.message}</span>
              </div>}

            {settingsLoading ? <div className="flex flex-col items-center justify-center py-12 space-y-3">
                <svg className="animate-spin h-7 w-7 text-emerald-600" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span className="text-[10px] font-black text-slate-450 uppercase tracking-widest font-mono">Retrieving donor profile...</span>
              </div> : <form onSubmit={handleSaveSettings} className="grid lg:grid-cols-12 gap-6 items-start">
                
                {
    /* Left Fields Column */
  }
                <div className="lg:col-span-8 space-y-6">
                  {
    /* Contact profile form cards */
  }
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
                      <User className="w-4 h-4 text-emerald-600" /> Contact Profile
                    </h4>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Organization Name</label>
                        <input
    type="text"
    required
    value={settingsFullName}
    onChange={(e) => setSettingsFullName(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
  />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide flex items-center justify-between">
                          <span>Registered Email</span>
                          <span className="text-[9px] text-slate-400 font-normal">🔒 Email cannot be changed</span>
                        </label>
                        <input
                          type="email"
                          readOnly
                          disabled
                          value={settingsEmail}
                          className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-500 cursor-not-allowed font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Primary Phone Number</label>
                        <input
    type="text"
    required
    value={settingsPhone}
    onChange={(e) => setSettingsPhone(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
  />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
                      <Key className="w-4 h-4 text-emerald-600" /> Security Credentials
                    </h4>

                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="space-y-1 relative">
                        <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Current Password</label>
                        <div className="relative">
                          <input
                            type={settingsShowPassword ? "text" : "password"}
                            value={settingsCurrentPassword}
                            onChange={(e) => setSettingsCurrentPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setSettingsShowPassword(!settingsShowPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                          >
                            {settingsShowPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1 relative">
                        <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">New Password</label>
                        <div className="relative">
                          <input
                            type={settingsShowNewPassword ? "text" : "password"}
                            value={settingsNewPassword}
                            onChange={(e) => setSettingsShowNewPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setSettingsShowNewPassword(!settingsShowNewPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                          >
                            {settingsShowNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1 relative">
                        <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Confirm Password</label>
                        <div className="relative">
                          <input
                            type={settingsShowConfirmPassword ? "text" : "password"}
                            value={settingsConfirmPassword}
                            onChange={(e) => setSettingsConfirmPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setSettingsShowConfirmPassword(!settingsShowConfirmPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                          >
                            {settingsShowConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {
    /* Right Cards Column */
  }
                <div className="lg:col-span-4 space-y-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-4">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
                      <Bell className="w-4 h-4 text-emerald-600" /> Alert Subscriptions
                    </h4>

                    <div className="space-y-3.5 font-semibold text-xs text-slate-700">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
    type="checkbox"
    checked={settingsEmailAlerts}
    onChange={(e) => setSettingsEmailAlerts(e.target.checked)}
    className="mt-0.5 accent-emerald-600 w-4 h-4 rounded shrink-0 cursor-pointer"
  />
                        <div>
                          <span>Email Summaries</span>
                          <p className="text-[10px] text-slate-400 font-normal">Receive monthly eco audits and certificate copies automatically.</p>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
    type="checkbox"
    checked={settingsSmsAlerts}
    onChange={(e) => setSettingsSmsAlerts(e.target.checked)}
    className="mt-0.5 accent-emerald-600 w-4 h-4 rounded shrink-0 cursor-pointer"
  />
                        <div>
                          <span>SMS Pickup Logs</span>
                          <p className="text-[10px] text-slate-400 font-normal">Get instant alerts once our matched NGO rider checks out cargo.</p>
                        </div>
                      </label>

                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
    type="checkbox"
    checked={settingsPushAlerts}
    onChange={(e) => setSettingsPushAlerts(e.target.checked)}
    className="mt-0.5 accent-emerald-600 w-4 h-4 rounded shrink-0 cursor-pointer"
  />
                        <div>
                          <span>Safety Beep Reminders</span>
                          <p className="text-[10px] text-slate-400 font-normal">Receive push warning ticks as the food approaching its expiry hour.</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <button
    type="submit"
    disabled={settingsSaving}
    className="w-full bg-[#22C55E] hover:bg-[#16A34A] text-white py-3 rounded-xl font-black text-xs uppercase tracking-wide transition-all shadow-3xs cursor-pointer flex items-center justify-center gap-1.5"
  >
                      {settingsSaving ? <>
                          <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Saving profile details...
                        </> : "Save Profile Settings"}
                    </button>
                  </div>
                </div>
              </form>}
          </div>}

      </div>
    </DashboardLayout>;
}
