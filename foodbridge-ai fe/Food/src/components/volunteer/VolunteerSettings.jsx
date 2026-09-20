import { useState, useEffect } from "react";
import { Settings, User, Bell, Key, LogOut, CheckCircle2, AlertTriangle, Eye, EyeOff, Camera, Upload } from "lucide-react";
import { useAppDispatch } from "../../store";
import { logout, updateUserPartial } from "../../store";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { processProfileImage } from "../../utils/imageCropper";
import VolunteerSelfieModal from "./VolunteerSelfieModal";

export default function VolunteerSettings({ user, onProfileUpdated }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleType, setVehicleType] = useState("TWO_WHEELER");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [address, setAddress] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [profilePhoto, setProfilePhoto] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showSelfieModal, setShowSelfieModal] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const getInitials = (name) => {
    if (!name) return "V";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  useEffect(() => {
    let isMounted = true;
    async function fetchProfile() {
      try {
        const data = await api.profile.getDetails();
        if (!isMounted) return;
        const p = data.profile || {};
        const u = data.user || {};
        setFullName(data.fullName || p.fullName || data.username || u.username || user?.fullName || "");
        setEmail(data.email || u.email || user?.email || "");
        setPhone(data.phone || p.phone || u.phone || user?.phone || "");
        setVehicleType(data.vehicleType || p.vehicleType || "TWO_WHEELER");
        setVehicleNumber(data.vehicleNumber || p.vehicleNumber || p.vehicle_number || "");
        setAddress(data.address || p.address || "");
        setIsAvailable(p.isAvailable ?? true);
        const photo = p.profilePhotoUrl || p.profileImage || p.profile_photo_url || p.profile_image || p.imageUrl || p.selfieFile || u.profilePhoto || "";
        setProfilePhoto(photo);
        const prefs = u.notificationPreferences || {};
        setEmailNotifications(prefs.email ?? true);
        setSmsNotifications(prefs.sms ?? true);
        setPushNotifications(prefs.push ?? true);
      } catch (err) {
        if (isMounted) setFeedback({ type: "error", message: err.message || "Failed to load profile settings." });
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFeedback(null);
    try {
      const croppedDataUrl = await processProfileImage(file, { maxSizeMB: 5, targetSizePx: 400, quality: 0.85 });
      setProfilePhoto(croppedDataUrl);
      await api.profile.update({ profilePhoto: croppedDataUrl });
      dispatch(updateUserPartial({ profilePhoto: croppedDataUrl }));
      setFeedback({
        type: "success",
        message: "Profile picture updated and saved successfully!"
      });
      if (onProfileUpdated) onProfileUpdated();
    } catch (err) {
      setFeedback({ type: "error", message: err.message || "Profile image processing failed." });
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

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
        vehicleType,
        vehicleNumber,
        address,
        isAvailable,
        profilePhoto: profilePhoto || void 0,
        profile_photo_url: profilePhoto || void 0,
        profile_image: profilePhoto || void 0,
        notificationPreferences: {
          email: emailNotifications,
          sms: smsNotifications,
          push: pushNotifications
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
        phone,
        address,
        vehicleType,
        vehicleNumber,
        isAvailable,
        profilePhoto
      }));
      let successMsg = "Profile settings updated successfully! Dashboard refreshed.";

      if (isChangingPassword) {
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        successMsg += " Password changed successfully.";
      }

      setFeedback({
        type: "success",
        message: successMsg
      });

      if (onProfileUpdated) {
        onProfileUpdated();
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
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest font-mono">Retrieving volunteer profile...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" id="volunteer-settings-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-600 animate-spin" style={{ animationDuration: "8s" }} /> Volunteer Profile
            {(user?.status === "ACTIVE" || user?.status === "VERIFIED" || user?.status === undefined) ? (
              <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> ✓ Verified Member
              </span>
            ) : (
              <span className="bg-amber-100 text-amber-800 border border-amber-200 text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Verification Pending
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage your real account details, upload profile picture, vehicle specs, and contact preferences.</p>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-bold font-mono ${feedback.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
          {feedback.type === "success" ? <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" /> : <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left column fields */}
        <div className="lg:col-span-8 space-y-6">
          {/* PROFILE PICTURE UPLOAD CARD */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
              <Camera className="w-4 h-4 text-emerald-600" /> Profile Picture
            </h4>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="relative shrink-0">
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt={fullName || "Volunteer"}
                    className="w-24 h-24 rounded-2xl object-cover border-2 border-emerald-500 shadow-md"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center font-black text-2xl border-2 border-emerald-200 shadow-md">
                    {getInitials(fullName || user?.username || "Volunteer")}
                  </div>
                )}
              </div>

              <div className="space-y-2 text-center sm:text-left flex-1">
                <div>
                  <h5 className="text-sm font-bold text-slate-800">Upload Profile Photo</h5>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Supports JPG, JPEG, PNG or WEBP (Max 5 MB). Image will automatically be cropped to a square.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSelfieModal(true)}
                    className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition-all shadow-xs"
                  >
                    <Camera className="w-3.5 h-3.5" /> Take Selfie / Photo
                  </button>

                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs transition-all shadow-xs">
                    {uploadingPhoto ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5 text-slate-700" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Processing...
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5 text-slate-600" /> Choose File
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      onChange={handlePhotoUpload}
                      disabled={uploadingPhoto}
                      className="hidden"
                    />
                  </label>

                  {profilePhoto && (
                    <button
                      type="button"
                      onClick={() => setProfilePhoto("")}
                      className="px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* PERSONAL & VEHICLE DETAILS */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
              <User className="w-4 h-4 text-emerald-600" /> Personal & Dispatch Details
            </h4>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide flex items-center justify-between">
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
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide">Phone Number</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide">Primary Delivery Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. 123 Green Avenue, Indiranagar, Bengaluru"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide">Vehicle Type</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white cursor-pointer"
                >
                  <option value="BICYCLE">Bicycle (Eco cargo)</option>
                  <option value="TWO_WHEELER">Two-Wheeler (Motorbike)</option>
                  <option value="THREE_WHEELER">Three-Wheeler (Auto payload)</option>
                  <option value="FOUR_WHEELER">Four-Wheeler (Electric Van)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide">Vehicle Registration Number</label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="e.g. KA-01-AB-1234"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 accent-emerald-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700">Currently Available for Dispatch Duty (Online)</span>
              </label>
            </div>
          </div>

          {/* Secure Password Update Section */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 space-y-4 shadow-3xs">
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5 border-b pb-2">
              <Key className="w-4 h-4 text-emerald-600" /> Secure Password Change
            </h4>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-1 relative">
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide">Current Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none focus:border-emerald-500 focus:bg-white"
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
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide">New Password</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none focus:border-emerald-500 focus:bg-white"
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
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wide">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono focus:outline-none focus:border-emerald-500 focus:bg-white"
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
              <Bell className="w-4 h-4 text-emerald-600" /> Notification Preferences
            </h4>

            <div className="space-y-3 font-semibold text-xs text-slate-700">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 w-4 h-4 rounded shrink-0 cursor-pointer"
                />
                <div>
                  <span>Email Notifications</span>
                  <p className="text-[10px] text-slate-400 font-normal">Receive detailed pickup receipts directly in your inbox.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={smsNotifications}
                  onChange={(e) => setSmsNotifications(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 w-4 h-4 rounded shrink-0 cursor-pointer"
                />
                <div>
                  <span>SMS Dispatches</span>
                  <p className="text-[10px] text-slate-400 font-normal">Receive mobile text alerts when assigned high-priority food donations.</p>
                </div>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pushNotifications}
                  onChange={(e) => setPushNotifications(e.target.checked)}
                  className="mt-0.5 accent-emerald-600 w-4 h-4 rounded shrink-0 cursor-pointer"
                />
                <div>
                  <span>Active Beep Alerts</span>
                  <p className="text-[10px] text-slate-400 font-normal">Get instant browser ping notifications for nearby surplus listings.</p>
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
                  Saving Volunteer Settings...
                </>
              ) : (
                "Save Volunteer Settings"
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

      <VolunteerSelfieModal
        isOpen={showSelfieModal}
        onClose={() => setShowSelfieModal(false)}
        currentPhotoUrl={profilePhoto}
        onPhotoSaved={(newPhotoUrl) => {
          setProfilePhoto(newPhotoUrl);
          dispatch(updateUserPartial({ profilePhoto: newPhotoUrl }));
          if (onProfileUpdated) onProfileUpdated();
        }}
      />
    </div>
  );
}
