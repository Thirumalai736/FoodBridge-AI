import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { api } from "../services/api";
import { Mail, Phone, ArrowLeft, ArrowRight, ShieldAlert, Sparkles } from "lucide-react";
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [method, setMethod] = useState("email");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const handleSubmit = async (e) => {
    e.preventDefault();
    const val = value.trim();
    if (!val) return;
    setError(null);
    if (method === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(val)) {
        setError("Invalid email format.");
        return;
      }
    } else {
      const isNumeric = /^\d+$/.test(val);
      if (!isNumeric || val.length !== 10) {
        setError("Mobile number must contain exactly 10 digits and only numeric characters.");
        return;
      }
    }
    setLoading(true);
    try {
      const response = await api.auth.forgotPassword(method, val);

      if (response.success) {
        navigate("/verify-otp", {
          state: {
            value: response.emailOrMobile || val,
            maskedDestination: response.maskedDestination || val,
            method,
            username: response.username
          }
        });
      } else {
        setError(response.message || "Something went wrong. Please check your credentials.");
      }
    } catch (err) {
      setError(err.message || "No account found with this email or mobile number.");
    } finally {
      setLoading(false);
    }
  };
  return <div className="min-h-[80vh] flex items-center justify-center py-16 px-4 bg-[#F8FAFC]" id="forgot-password-container">
      <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: "easeOut" }}
    className="w-full max-w-lg bg-white border border-slate-200/80 rounded-3xl p-8 sm:p-10 shadow-xl shadow-slate-100/50"
  >
        {
    /* Logo and Branding header */
  }
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100/80 px-3 py-1 rounded-full text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Secure Password Recovery</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Forgot Password?</h2>
          <p className="text-slate-500 text-sm max-w-xs mx-auto leading-relaxed">
            Select your preferred recovery method to receive a single-use secure OTP code.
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {
    /* Method Chooser Segmented Control */
  }
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Recovery Method</label>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1 rounded-xl border border-slate-200/50">
              <button
    type="button"
    onClick={() => {
      setMethod("email");
      setValue("");
      setError(null);
    }}
    className={`py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${method === "email" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
  >
                <Mail className="w-4 h-4" />
                <span>Registered Email</span>
              </button>
              <button
    type="button"
    onClick={() => {
      setMethod("mobile");
      setValue("");
      setError(null);
    }}
    className={`py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${method === "mobile" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
  >
                <Phone className="w-4 h-4" />
                <span>Registered Mobile</span>
              </button>
            </div>
          </div>

          {
    /* Value Field */
  }
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              {method === "email" ? "Registered Email Address" : "Registered Mobile Number"}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                {method === "email" ? <Mail className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
              </div>
              <input
    type={method === "email" ? "email" : "tel"}
    required
    value={value}
    onChange={(e) => setValue(e.target.value)}
    placeholder={method === "email" ? "name@organization.com" : "+91 XXXXX XXXXX"}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 font-medium text-slate-800"
  />
            </div>
          </div>

          {
    /* Submit Action Button */
  }
          <motion.button
    type="submit"
    disabled={loading}
    whileHover={{ scale: 1.01 }}
    whileTap={{ scale: 0.99 }}
    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all text-center cursor-pointer shadow-md shadow-emerald-600/10 flex items-center justify-center gap-2 mt-2"
  >
            {loading ? <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Generating OTP Security Key...
              </span> : <>
                <span>Send Security OTP</span>
                <ArrowRight className="w-4 h-4" />
              </>}
          </motion.button>
        </form>

        {
    /* Back to Login Footer */
  }
        <div className="border-t border-slate-100 mt-8 pt-6 text-center">
          <button
    onClick={() => navigate("/login")}
    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
  >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Login Page</span>
          </button>
        </div>
      </motion.div>
    </div>;
}
