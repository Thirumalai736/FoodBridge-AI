import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { api } from "../services/api";
import { ArrowLeft, KeyRound, RefreshCw, ShieldAlert, CheckCircle2, Clock } from "lucide-react";
export default function OTPVerificationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { value, method, username, maskedDestination } = location.state || {
    value: "",
    maskedDestination: "",
    method: "email",
    username: ""
  };
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [timeLeft, setTimeLeft] = useState(300);
  const [isExpired, setIsExpired] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!value) {
      navigate("/forgot-password");
      return;
    }
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1e3);
    return () => clearInterval(interval);
  }, [value, navigate]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otp.trim()) return;
    if (isExpired) {
      setError("OTP has expired. Please request a new OTP.");
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await api.auth.verifyOtp(value, otp);
      if (response.success && response.resetToken) {
        setSuccessMessage("OTP successfully verified! Redirecting to password reset...");
        setTimeout(() => {
          navigate("/reset-password", {
            state: {
              resetToken: response.resetToken,
              username
            }
          });
        }, 1500);
      }
    } catch (err) {
      setError(err.message || "Invalid OTP code entered.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await api.auth.resendOtp(value, method);
      if (response.success) {
        setSuccessMessage(response.message || "A new verification security OTP has been sent!");
        setTimeLeft(300);
        setIsExpired(false);
        setResendCooldown(30);
        setOtp("");
      }
    } catch (err) {
      setError(err.message || "Failed to resend verification OTP.");
    } finally {
      setLoading(false);
    }
  };

  const displayDestination = maskedDestination || value;

  return <div className="min-h-[80vh] flex flex-col items-center justify-center py-16 px-4 bg-[#F8FAFC]" id="otp-verification-container">
      <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: "easeOut" }}
    className="w-full max-w-lg bg-white border border-slate-200/80 rounded-3xl p-8 sm:p-10 shadow-xl shadow-slate-100/50"
  >
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1 rounded-full text-xs font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>Identity Verification</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight font-sans">Verify OTP</h2>
          <p className="text-slate-500 text-sm max-w-xs mx-auto leading-relaxed">
            Please enter the 6-digit security verification code sent to your registered <span className="font-semibold text-slate-800">{method === "email" ? "Email Address" : "Mobile Phone"}</span>:
            <span className="block font-bold text-indigo-600 mt-1 break-all">{displayDestination}</span>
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

        {successMessage && <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="mb-6 bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs p-4 rounded-xl font-medium flex items-center gap-2.5"
  >
            <CheckCircle2 className="w-4.5 h-4.5 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </motion.div>}

        <form onSubmit={handleVerify} className="space-y-6">
          {
    /* OTP Code Input */
  }
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Verification Code (6 Digits)</label>
              
              {
    /* Countdown timer display */
  }
              <div className={`flex items-center gap-1.5 text-xs font-bold ${isExpired ? "text-rose-600" : "text-amber-600"}`}>
                <Clock className="w-3.5 h-3.5 animate-pulse" />
                <span>{isExpired ? "Expired" : formatTime(timeLeft)}</span>
              </div>
            </div>
            
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <KeyRound className="w-4 h-4" />
              </div>
              <input
    type="text"
    required
    maxLength={6}
    value={otp}
    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
    placeholder="0 0 0 0 0 0"
    disabled={isExpired}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-center tracking-[0.5em] text-lg font-bold focus:border-primary focus:bg-white focus:outline-none transition-all placeholder:text-slate-300 font-mono text-slate-800"
  />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {
    /* Resend Action Button */
  }
            <button
              type="button"
              onClick={handleResend}
              disabled={loading || resendCooldown > 0}
              className="py-3 px-4 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>{resendCooldown > 0 ? `Resend (${resendCooldown}s)` : "Resend OTP"}</span>
            </button>

            {
    /* Verify Action Button */
  }
            <button
    type="submit"
    disabled={loading || otp.length < 6 || isExpired}
    className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all text-center cursor-pointer shadow-md shadow-emerald-600/10 flex items-center justify-center gap-1.5 disabled:opacity-50"
  >
              {loading ? "Verifying..." : "Verify Code"}
            </button>
          </div>
        </form>

        {
    /* Back navigation footer link */
  }
        <div className="border-t border-slate-100 mt-8 pt-6 text-center">
          <button
    onClick={() => navigate("/forgot-password")}
    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
  >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Try different recovery method</span>
          </button>
        </div>
      </motion.div>
    </div>;
}
