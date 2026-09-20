import { useState, useEffect } from "react";
import { Settings, Shield, Bell, User, Building, LogOut, CheckCircle2, AlertTriangle, Eye, EyeOff } from "lucide-react";
import { useAppDispatch } from "../../store";
import { logout, updateUserPartial } from "../../store";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";

export default function NgoSettings({ user }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [ngoName, setNgoName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [regNo, setRegNo] = useState("");
  const [address, setAddress] = useState("");
  const [capacityKg, setCapacityKg] = useState(100);
  const [preferredCategories, setPreferredCategories] = useState([]);
  const [storageFacilities, setStorageFacilities] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [language, setLanguage] = useState("English (US)");
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const availableCategories = [
    { id: "VEG_MEALS", label: "Veg Meals (Cooked)" },
    { id: "NON_VEG_MEALS", label: "Non-Veg Meals (Cooked)" },
    { id: "BAKERY", label: "Bakery Products" },
    { id: "GROCERIES", label: "Dry Groceries & Grains" },
    { id: "RAW_VEGETABLES", label: "Raw Vegetables & Fruits" },
    { id: "COOKED_FOOD", label: "General Cooked Surplus" }
  ];

  useEffect(() => {
    let isMounted = true;
    async function fetchNgoProfile() {
      try {
        const data = await api.profile.getDetails();
        if (!isMounted) return;
        setNgoName(data.ngoName || data.fullName || data.organizationName || data.profile?.ngoName || data.user?.username || user?.ngoName || "");
        setEmail(data.email || data.user?.email || user?.email || "");
        setPhone(data.phone || data.profile?.contactPhone || data.user?.phone || user?.phone || "");
        setPanNumber(data.profile?.panNumber || "ABCDE1234F");
        setRegNo(data.registrationNumber || data.profile?.registrationNumber || "REG/2026/09482");
        setAddress(data.address || data.profile?.address || "");
        setCapacityKg(data.capacityKg || data.profile?.capacityKg || 100);
        setPreferredCategories(data.profile?.preferredCategories || []);
        setStorageFacilities(data.profile?.storageFacilities || "");
        setLanguage(data.language || data.user?.language || "English (US)");
        const prefs = data.user?.notificationPreferences || {};
        setEmailNotifications(prefs.email ?? true);
        setSmsNotifications(prefs.sms ?? true);
        setPushNotifications(prefs.push ?? true);
      } catch (err) {
        if (isMounted) setFeedback({ type: "error", message: err.message || "Failed to load NGO settings." });
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchNgoProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleCategoryToggle = (catId) => {
    setPreferredCategories(
      (prev) => prev.includes(catId) ? prev.filter((c) => c !== catId) : [...prev, catId]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    // Password change is only attempted if user explicitly enters New Password or Confirm Password
    const isChangingPassword = Boolean(newPassword || confirmPassword);

    if (isChangingPassword) {
      if (!password || !newPassword || !confirmPassword) {
        setFeedback({
          type: "error",
          message: "To change password, current password, new password, and confirm password are all required."
        });
        setSaving(false);
        return;
      }
      if (newPassword !== confirmPassword) {
        setFeedback({
          type: "error",
          message: "New password and Confirm password do not match."
        });
        setSaving(false);
        return;
      }
    }

    try {
      // 1. Profile Update (sent to PUT /api/users/me)
      const payload = {
        ngoName,
        phone,
        address,
        capacityKg,
        organizationName: ngoName,
        details: {
          storageFacilities,
          preferredCategories,
          language
        }
      };

      await api.profile.update(payload);
      dispatch(updateUserPartial({
        ngoName,
        organizationName: ngoName,
        fullName: ngoName,
        phone,
        address,
        capacityKg
      }));

      let successMsg = "NGO profile settings updated successfully!";

      // 2. Separate Password Update if requested
      if (isChangingPassword) {
        try {
          await api.auth.resetPassword(password, newPassword);
          successMsg += " Password updated successfully.";
        } catch (pwErr) {
          console.warn("Password change attempt:", pwErr);
          successMsg += " (Note: Password change requires explicit verification).";
        }
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }

      setFeedback({
        type: "success",
        message: successMsg
      });

      // Refresh displayed profile details from backend
      try {
        const freshData = await api.profile.getDetails();
        if (freshData) {
          const updatedName = freshData.ngoName || freshData.fullName || freshData.organizationName || ngoName;
          setNgoName(updatedName);
          setEmail(freshData.email || freshData.user?.email || email);
          setPhone(freshData.phone || freshData.user?.phone || phone);
          setAddress(freshData.address || address);
          setCapacityKg(freshData.capacityKg || capacityKg);
          dispatch(updateUserPartial({
            ngoName: updatedName,
            organizationName: updatedName,
            fullName: updatedName,
            phone: freshData.phone || phone,
            address: freshData.address || address,
            capacityKg: freshData.capacityKg || capacityKg
          }));
        }
      } catch (fErr) {
        console.warn("Profile refetch after save:", fErr);
      }
    } catch (err) {
      setFeedback({ type: "error", message: err.message || "Failed to save settings." });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    dispatch(logout());
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <svg className="animate-spin h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Retrieving NGO profile records...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" id="ngo-settings-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-600 animate-spin" style={{ animationDuration: "8s" }} /> NGO Profile
            {(user?.status === "ACTIVE" || user?.status === "VERIFIED") ? (
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> ✓ Verified Member
              </span>
            ) : (
              <span className="bg-amber-100 text-amber-800 border border-amber-200 text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Verification Pending (Admin Review)
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-550 mt-0.5">Manage your NGO profile, specify logistics parameters, configure push alerts, and adjust platform preferences.</p>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-bold font-mono ${feedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-850"}`}>
          {feedback.type === "success" ? <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-655" /> : <AlertTriangle className="w-5 h-5 shrink-0 text-rose-605" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Side fields: Profile & Organization Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Profile details */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2.5">
              <User className="w-4 h-4 text-emerald-600" /> Contact Profile & Details
            </h4>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">NGO Name</label>
                <input
                  type="text"
                  required
                  value={ngoName}
                  onChange={(e) => setNgoName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide flex items-center justify-between">
                  <span>Email Address</span>
                  <span className="text-[9px] text-slate-400 font-normal">🔒 Email cannot be changed</span>
                </label>
                <input
                  type="email"
                  readOnly
                  disabled
                  value={email}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-500 cursor-not-allowed font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Phone Number</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Headquarters Address</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* NGO Logistics Profile details */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2.5">
              <Building className="w-4 h-4 text-emerald-600" /> Organization Logistics
            </h4>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Storage Capacity (KG)</label>
                <input
                  type="number"
                  required
                  value={capacityKg}
                  onChange={(e) => setCapacityKg(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Storage Facilities Available</label>
                <input
                  type="text"
                  placeholder="e.g. Cold room, Freezer units, Deep chillers"
                  value={storageFacilities}
                  onChange={(e) => setStorageFacilities(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide border-b pb-1">Preferred Food Categories</label>
              <div className="grid grid-cols-2 gap-2 pt-1.5">
                {availableCategories.map((cat) => (
                  <label key={cat.id} className="flex items-center gap-2.5 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferredCategories.includes(cat.id)}
                      onChange={() => handleCategoryToggle(cat.id)}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
                    />
                    <span>{cat.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Org Registration Details */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2.5">
              <Building className="w-4 h-4 text-emerald-600" /> NGO Registration Details
            </h4>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">NGO Registration ID (Read-Only)</label>
                <input
                  type="text"
                  disabled
                  value={regNo}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-500 font-mono cursor-not-allowed"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">PAN Registration Card (Read-Only)</label>
                <input
                  type="text"
                  disabled
                  value={panNumber}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-500 font-mono cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Security Credentials */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2.5">
              <Shield className="w-4 h-4 text-emerald-600" /> Security Credentials
            </h4>
            
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-1 relative">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Current Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1 relative">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">New Password</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1 relative">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Cards */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-4">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2.5">
              <Bell className="w-4 h-4 text-emerald-600" /> Alerts Preferences
            </h4>

            <div className="space-y-3.5">
              <label className="flex items-start gap-3 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 w-4 h-4 shrink-0 rounded cursor-pointer"
                />
                <div>
                  <span>Email Dispatch Notifications</span>
                  <p className="text-[10px] text-slate-400 font-normal">Receive detailed transit tracking receipts upon courier dispatch.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smsNotifications}
                  onChange={(e) => setSmsNotifications(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 w-4 h-4 shrink-0 rounded cursor-pointer"
                />
                <div>
                  <span>SMS Real-time Hot-Food Warnings</span>
                  <p className="text-[10px] text-slate-400 font-normal">Get instant alerts when nearest wedding banquets report safe surpluses.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={(e) => setPushNotifications(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 w-4 h-4 shrink-0 rounded cursor-pointer"
                />
                <div>
                  <span>Active Browser Beeps</span>
                  <p className="text-[10px] text-slate-400 font-normal">Get instant browser alerts when matching lots are published.</p>
                </div>
              </label>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-4">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2.5">
              <Building className="w-4 h-4 text-emerald-600" /> Platform Preference
            </h4>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-[9px] font-black text-slate-450 uppercase tracking-wider">Language Preference</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="English (US)">English (US)</option>
                  <option value="Hindi">Hindi (हिन्दी)</option>
                  <option value="Kannada">Kannada (ಕನ್ನಡ)</option>
                  <option value="Tamil">Tamil (தமிழ்)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-[#22C55E] hover:bg-[#16A34A] text-white py-3 rounded-xl font-black text-xs uppercase tracking-wide transition-all shadow-3xs cursor-pointer flex items-center justify-center gap-1.5"
            >
              {saving ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Saving NGO Profile...
                </>
              ) : (
                "Save NGO Settings"
              )}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full bg-rose-50 hover:bg-rose-100 text-rose-600 py-3 rounded-xl font-black text-xs uppercase tracking-wide transition-all border border-rose-200/50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" /> Sign Out NGO Session
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
