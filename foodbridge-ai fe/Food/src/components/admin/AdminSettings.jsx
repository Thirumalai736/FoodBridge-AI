import { useState, useEffect } from "react";
import { Settings, User, Shield, Key, LogOut, CheckCircle2, Server, AlertTriangle, Eye, EyeOff } from "lucide-react";
import { useAppDispatch } from "../../store";
import { logout, updateUserPartial } from "../../store";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";

export default function AdminSettings({ user }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [maxDistance, setMaxDistance] = useState(5);
  const [tempThreshold, setTempThreshold] = useState(60);
  const [strictSsl, setStrictSsl] = useState(true);
  const [autoBlock, setAutoBlock] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchAdminProfile() {
      try {
        const data = await api.profile.getDetails();
        if (!isMounted) return;
        setFullName(data.fullName || data.username || data.user?.username || user?.fullName || "System Administrator");
        setEmail(data.email || data.user?.email || user?.email || "");
        setPhone(data.phone || data.user?.phone || user?.phone || "9999999999");
      } catch (err) {
        if (isMounted) setFeedback({ type: "error", message: err.message || "Failed to load admin profile." });
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchAdminProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    // Password change is only attempted if user explicitly types into New Password or Confirm Password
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
      const payload = {
        fullName,
        phone,
        globalRules: {
          maxDistance,
          tempThreshold,
          strictSsl,
          autoBlock
        }
      };

      if (isChangingPassword) {
        payload.password = password;
        payload.newPassword = newPassword;
        payload.confirmPassword = confirmPassword;
      }

      await api.profile.update(payload);
      dispatch(updateUserPartial({
        fullName,
        name: fullName,
        phone
      }));
      let successMsg = "Administrative profile settings updated successfully!";

      if (isChangingPassword) {
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        successMsg += " Password updated successfully.";
      }

      setFeedback({
        type: "success",
        message: successMsg
      });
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
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Initializing Administrative Console...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" id="admin-settings-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-600 animate-spin" style={{ animationDuration: "8s" }} /> System Settings
            {(user?.status === "ACTIVE" || user?.status === "VERIFIED" || user?.status === undefined) && (
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> ✓ Verified Member
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-550 mt-0.5">Configure platform routing thresholds, control API credential tokens, and manage administrative settings.</p>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-bold font-mono ${feedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-850"}`}>
          {feedback.type === "success" ? <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-650" /> : <AlertTriangle className="w-5 h-5 shrink-0 text-rose-605" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left column fields */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
              <User className="w-4 h-4 text-emerald-600" /> Administrative Identity
            </h4>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Admin Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide flex items-center justify-between">
                  <span>System Email</span>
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
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
              <Server className="w-4 h-4 text-emerald-600" /> Global Dispatch Rules
            </h4>

            <div className="grid md:grid-cols-2 gap-4 font-semibold text-xs text-slate-700">
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Max dispatch distance (miles)</label>
                <input
                  type="number"
                  value={maxDistance}
                  onChange={(e) => setMaxDistance(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-450 uppercase tracking-wide">Critical temperature threshold (°C)</label>
                <input
                  type="number"
                  value={tempThreshold}
                  onChange={(e) => setTempThreshold(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Administrative Password Update */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
              <Key className="w-4 h-4 text-emerald-600" /> Administrative Password Update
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

        {/* Right column fields */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-4">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
              <Shield className="w-4 h-4 text-emerald-600" /> Platform Security
            </h4>

            <div className="space-y-3 font-semibold text-xs text-slate-700">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={strictSsl}
                  onChange={(e) => setStrictSsl(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 w-4 h-4 rounded shrink-0 cursor-pointer"
                />
                <div>
                  <span>Strict SSL Audits</span>
                  <p className="text-[10px] text-slate-400 font-normal">Require end-to-end device sensor signatures for container seal validation.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoBlock}
                  onChange={(e) => setAutoBlock(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 w-4 h-4 rounded shrink-0 cursor-pointer"
                />
                <div>
                  <span>Auto-block Suspicious IPs</span>
                  <p className="text-[10px] text-slate-400 font-normal">Isolate requests showing abnormal geofencing telemetry coordinates.</p>
                </div>
              </label>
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
                  Saving Root Config...
                </>
              ) : (
                "Save Administration Settings"
              )}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full bg-rose-50 hover:bg-rose-100 text-rose-600 py-3 rounded-xl font-black text-xs uppercase tracking-wide transition-all border border-rose-200/50 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-4 h-4" /> Sign Out Session
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
