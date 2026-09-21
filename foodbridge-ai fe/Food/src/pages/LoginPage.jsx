import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAppDispatch, useAppSelector, loginStart, loginSuccess, loginFailure, clearAuthError } from "../store";
import { api } from "../services/api";
import { normalizeRole, getRoleDashboardPath } from "../utils/role";
import { Info, ShieldCheck, User, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { motion } from "motion/react";
export default function LoginPage() {
  const [emailOrMobile, setEmailOrMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const hasNavigatedRef = useRef(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error, token, user } = useAppSelector((state) => state.auth);
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (token && user && !hasNavigatedRef.current) {
      const target = getRoleDashboardPath(user);
      if (target && target !== "/") {
        hasNavigatedRef.current = true;
        if (import.meta.env.DEV) {
          console.log(`[Auth Diagnostic] Already authenticated, redirecting to ${target} (Role: ${normalizeRole(user.role)}, Status: ${user.status || "ACTIVE"})`);
        }
        navigate(target, { replace: true });
      }
    }
  }, [token, user, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const val = emailOrMobile.trim();
    if (!val || !password) return;
    const isEmail = val.includes("@");
    const isNumeric = /^\d+$/.test(val);

    if (isEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(val)) {
        dispatch(loginFailure("Please enter a valid email address."));
        return;
      }
    } else if (isNumeric) {
      if (val.length !== 10) {
        dispatch(loginFailure("Mobile number must contain exactly 10 digits."));
        return;
      }
    } else {
      // Valid username format
      if (val.length < 3) {
        dispatch(loginFailure("Username must be at least 3 characters long."));
        return;
      }
    }
    dispatch(loginStart());
    try {
      const data = await api.auth.login(val, password);
      if (!data?.token || !data?.user) {
        throw new Error("Invalid response from auth service: missing token or user profile.");
      }
      const role = normalizeRole(data.user?.role || data.role);
      const status = (data.user?.status || data.user?.accountStatus || "ACTIVE").trim().toUpperCase();
      const targetPath = getRoleDashboardPath(role);

      if (import.meta.env.DEV) {
        console.log(`[Auth Diagnostic] Login success - Normalized Role: ${role}, Status: ${status}, Selected Dashboard: ${targetPath}`);
      }

      hasNavigatedRef.current = true;
      dispatch(loginSuccess({ user: data.user, token: data.token }));
      navigate(targetPath, { replace: true });
    } catch (err) {
      dispatch(loginFailure(err.message || "Invalid credentials"));
    }
  };
  const handleForgotPassword = (e) => {
    e.preventDefault();
    navigate("/forgot-password");
  };
  return <div className="min-h-[80vh] flex items-center justify-center py-16 px-4 bg-[#F8FAFC]" id="login-container">
      <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: "easeOut" }}
    className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-3xl shadow-xl shadow-slate-100/40 p-8 sm:p-12 space-y-8"
    id="auth-card"
  >
        {
    /* Branding & Welcome Header */
  }
        <div className="flex flex-col items-center text-center space-y-4" id="login-branding">
          <motion.div
    initial={{ scale: 0.8 }}
    animate={{ scale: 1 }}
    transition={{ delay: 0.1, type: "spring", stiffness: 100 }}
    className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-150 flex items-center justify-center shadow-xs"
  >
            <svg className="w-8 h-8 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </motion.div>
          
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-100 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>National SIH Core Portal</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Welcome Back</h1>
            <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
              Sign in to continue reducing food waste through AI-powered redistribution.
            </p>
          </div>
        </div>

        {
    /* Error Notification Banner */
  }
        {error && <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="bg-red-50 border border-red-200 text-red-800 text-xs p-4 rounded-xl font-medium flex items-center gap-2.5"
    id="error-banner"
  >
            <Info className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </motion.div>}

        {
    /* Main Login Form */
  }
        <form onSubmit={handleLogin} className="space-y-6" id="login-form">
          
          {
    /* Email or Mobile Number Field */
  }
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Email or Mobile Number</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </div>
              <input
    type="text"
    required
    value={emailOrMobile}
    onChange={(e) => setEmailOrMobile(e.target.value)}
    placeholder="Enter your registered email or mobile number"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 font-medium text-slate-800"
  />
            </div>
          </div>

          {
    /* Password Field */
  }
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
    type={showPassword ? "text" : "password"}
    required
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    placeholder="••••••••"
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-11 py-3.5 text-sm focus:border-primary focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 font-mono text-slate-800"
  />
              <button
    type="button"
    onClick={() => setShowPassword(!showPassword)}
    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
  >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {
    /* Remember Me & Forgot Password Row */
  }
          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 text-slate-600 cursor-pointer font-medium select-none">
              <input
    type="checkbox"
    checked={rememberMe}
    onChange={(e) => setRememberMe(e.target.checked)}
    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 bg-slate-50 cursor-pointer"
  />
              <span>Remember me</span>
            </label>
            <button
    type="button"
    onClick={handleForgotPassword}
    className="text-emerald-600 font-semibold hover:text-emerald-700 hover:underline cursor-pointer"
  >
              Forgot password?
            </button>
          </div>

          {
    /* Submit Access Button */
  }
          <motion.button
    type="submit"
    disabled={loading}
    whileHover={{ scale: 1.01 }}
    whileTap={{ scale: 0.99 }}
    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all text-center cursor-pointer shadow-md shadow-emerald-600/10 flex items-center justify-center gap-2"
  >
            {loading ? <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Handshaking core system...
              </span> : <>
                <span>Access Secure Portal</span>
                <ArrowRight className="w-4 h-4" />
              </>}
          </motion.button>
        </form>

        {
    /* Footer / Registration Link */
  }
        <div className="text-xs text-slate-400 border-t border-slate-100 pt-6 text-center">
          New platform participant?{" "}
          <Link to="/register" className="text-emerald-600 font-bold hover:text-emerald-700 hover:underline">
            Register profiles here
          </Link>
        </div>
      </motion.div>
    </div>;
}
