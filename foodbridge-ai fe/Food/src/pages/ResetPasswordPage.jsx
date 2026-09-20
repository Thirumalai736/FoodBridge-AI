import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { api } from "../services/api";
import { Lock, Eye, EyeOff, ShieldAlert, CheckCircle2, ShieldCheck, Check, ArrowRight } from "lucide-react";
export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { resetToken, username } = location.state || { resetToken: "", username: "" };
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const hasMinLength = newPassword.length >= 8;
  const hasUpperCase = /[A-Z]/.test(newPassword);
  const hasLowerCase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecialChar = /[^A-Za-z0-9]/.test(newPassword);
  const criteria = [
    { label: "Minimum 8 characters", met: hasMinLength },
    { label: "At least one uppercase letter (A-Z)", met: hasUpperCase },
    { label: "At least one lowercase letter (a-z)", met: hasLowerCase },
    { label: "At least one number (0-9)", met: hasNumber },
    { label: "At least one special character (@, $, !, etc.)", met: hasSpecialChar }
  ];
  const metCount = criteria.filter((c) => c.met).length;
  let strengthLabel = "Very Weak";
  let strengthColor = "bg-rose-500";
  let strengthTextColor = "text-rose-500";
  if (metCount === 5) {
    strengthLabel = "Excellent / Highly Secure";
    strengthColor = "bg-emerald-500";
    strengthTextColor = "text-emerald-600";
  } else if (metCount >= 3) {
    strengthLabel = "Moderate / Medium";
    strengthColor = "bg-amber-500";
    strengthTextColor = "text-amber-600";
  } else if (metCount > 0) {
    strengthLabel = "Weak";
    strengthColor = "bg-rose-400";
    strengthTextColor = "text-rose-400";
  }
  useEffect(() => {
    if (!resetToken) {
      navigate("/forgot-password");
    }
  }, [resetToken, navigate]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (metCount < 5) {
      setError("Please satisfy all password strength requirements before proceeding.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation password do not match.");
      return;
    }
    setLoading(true);
    try {
      const response = await api.auth.resetPassword(resetToken, newPassword);
      if (response.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate("/login");
        }, 2e3);
      }
    } catch (err) {
      setError(err.message || "Failed to reset password. Session may have expired.");
    } finally {
      setLoading(false);
    }
  };
  return <div className="min-h-[80vh] flex items-center justify-center py-16 px-4 bg-[#F8FAFC]" id="reset-password-container">
      <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: "easeOut" }}
    className="w-full max-w-lg bg-white border border-slate-200/80 rounded-3xl p-8 sm:p-10 shadow-xl shadow-slate-100/50 animate-scale-up"
  >
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1 rounded-full text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Secure Password Reset</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight font-sans">Reset Password</h2>
          <p className="text-slate-500 text-sm max-w-xs mx-auto leading-relaxed">
            Create a secure new password for your account <strong className="text-slate-800">{username || "User"}</strong>.
          </p>
        </div>

        {error && <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="mb-6 bg-rose-50 border border-rose-100 text-rose-800 text-xs p-4 rounded-xl font-medium flex items-center gap-2.5"
  >
            <ShieldAlert className="w-4.5 h-4.5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </motion.div>}

        {success && <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="mb-6 bg-emerald-50 border border-emerald-100 text-emerald-800 text-sm p-5 rounded-xl font-medium flex flex-col items-center gap-2 text-center"
  >
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mb-1" />
            <span className="font-bold text-base">Password Changed Successfully!</span>
            <p className="text-xs text-emerald-600 mt-1">
              Your new credentials have been encrypted and saved. Transferring you to the login gateway...
            </p>
          </motion.div>}

        {!success && <form onSubmit={handleSubmit} className="space-y-6">
            {
    /* New Password input */
  }
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">New Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
    type={showNewPassword ? "text" : "password"}
    required
    value={newPassword}
    onChange={(e) => setNewPassword(e.target.value)}
    placeholder="••••••••"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-11 py-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 font-mono text-slate-800"
  />
                <button
    type="button"
    onClick={() => setShowNewPassword(!showNewPassword)}
    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
  >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {
    /* Confirm Password input */
  }
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Confirm Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
    type={showConfirmPassword ? "text" : "password"}
    required
    value={confirmPassword}
    onChange={(e) => setConfirmPassword(e.target.value)}
    placeholder="••••••••"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-11 py-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 font-mono text-slate-800"
  />
                <button
    type="button"
    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
  >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {
    /* Password Strength Progress indicator */
  }
            {newPassword && <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500">Password Strength:</span>
                  <span className={`font-black ${strengthTextColor}`}>{strengthLabel}</span>
                </div>
                
                {
    /* Visual meter bar segments */
  }
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((index) => <div
    key={index}
    className={`h-1.5 rounded-full transition-all duration-300 ${index <= metCount ? strengthColor : "bg-slate-200"}`}
  />)}
                </div>

                {
    /* Checklist of complexity targets */
  }
                <div className="pt-2 border-t border-slate-200/60 space-y-2">
                  {criteria.map((c, i) => <div key={i} className="flex items-center gap-2 text-xs font-medium">
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-all ${c.met ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 text-transparent"}`}>
                        <Check className="w-2.5 h-2.5 stroke-[4]" />
                      </div>
                      <span className={c.met ? "text-slate-600 line-through decoration-emerald-500/30 font-semibold" : "text-slate-500"}>
                        {c.label}
                      </span>
                    </div>)}
                </div>
              </div>}

            {
    /* Submit Update Action */
  }
            <motion.button
    type="submit"
    disabled={loading || metCount < 5 || !confirmPassword}
    whileHover={{ scale: 1.01 }}
    whileTap={{ scale: 0.99 }}
    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all text-center cursor-pointer shadow-md shadow-emerald-600/10 flex items-center justify-center gap-2 mt-2"
  >
              {loading ? <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Updating Core Credentials...
                </span> : <>
                  <span>Save Secure Password</span>
                  <ArrowRight className="w-4 h-4" />
                </>}
            </motion.button>
          </form>}
      </motion.div>
    </div>;
}
