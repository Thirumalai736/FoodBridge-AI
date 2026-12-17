import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { Provider } from "react-redux";
import { store, useAppSelector } from "./store";
import { motion, AnimatePresence } from "motion/react";
import Navbar from "./components/Navbar";
import ChatWidget from "./components/chatbot/ChatWidget";
import ProtectedRoute from "./components/security/ProtectedRoute";
import ErrorBoundary from "./components/common/ErrorBoundary";

const HomePage = lazy(() => import("./pages/HomePage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const FAQPage = lazy(() => import("./pages/FAQPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const OTPVerificationPage = lazy(() => import("./pages/OTPVerificationPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const DonorDashboard = lazy(() => import("./pages/DonorDashboard"));
const AddDonationPage = lazy(() => import("./pages/AddDonationPage"));
const DonationDetailsPage = lazy(() => import("./pages/DonationDetailsPage"));
const NgoDashboard = lazy(() => import("./pages/NgoDashboard"));
const VolunteerDashboard = lazy(() => import("./pages/VolunteerDashboard"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const MonthlyAnalyticsPage = lazy(() => import("./pages/MonthlyAnalyticsPage"));

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-3">
      <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">
        Loading...
      </span>
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const isDashboardRoute = location.pathname.startsWith("/donor") || location.pathname.startsWith("/ngo") || location.pathname.startsWith("/volunteer") || location.pathname.startsWith("/admin");
  const { token, user } = useAppSelector((state) => state.auth);

  return <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-[#111827] font-sans" id="applet-main-frame">
      {
    /* Global Sticky Navigation Header (Public pages only) */
  }
      {!isDashboardRoute && <Navbar />}

      {
    /* Router Outlet Screen */
  }
      <main className="flex-grow flex flex-col">
        <AnimatePresence mode="wait">
          <Suspense fallback={<PageLoader />}>
            <ErrorBoundary>
              <Routes location={location}>
                {
    /* Public Routes */
  }
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/faq" element={<FAQPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/verify-otp" element={<OTPVerificationPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                {
    /* Donor Portal Routes */
  }
                <Route path="/donor" element={
                  <ProtectedRoute allowedRoles={["DONOR", "ADMIN"]}>
                    <DonorDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/donor/donations" element={
                  <ProtectedRoute allowedRoles={["DONOR", "ADMIN"]}>
                    <DonorDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/donor/add-donation" element={
                  <ProtectedRoute allowedRoles={["DONOR", "ADMIN"]}>
                    <AddDonationPage />
                  </ProtectedRoute>
                } />
                <Route path="/donor/donation-details/:id" element={
                  <ProtectedRoute allowedRoles={["DONOR", "NGO", "ADMIN"]}>
                    <DonationDetailsPage />
                  </ProtectedRoute>
                } />

                {
    /* NGO Portal Routes */
  }
                <Route path="/ngo" element={
                  <ProtectedRoute allowedRoles={["NGO", "ADMIN"]}>
                    <NgoDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/ngo/donation-details/:id" element={
                  <ProtectedRoute allowedRoles={["NGO", "ADMIN"]}>
                    <DonationDetailsPage />
                  </ProtectedRoute>
                } />

                {
    /* Volunteer Portal Routes */
  }
                {/* Volunteer Portal Routes */}
                <Route path="/volunteer" element={<Navigate to="/volunteer/dashboard" replace />} />
                <Route path="/volunteer/dashboard" element={
                  <ProtectedRoute allowedRoles={["VOLUNTEER", "ADMIN"]}>
                    <VolunteerDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/volunteer/donation-details/:id" element={
                  <ProtectedRoute allowedRoles={["VOLUNTEER", "ADMIN"]}>
                    <DonationDetailsPage />
                  </ProtectedRoute>
                } />

                {/* Admin Portal Routes */}
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="/admin/dashboard" element={
                  <ProtectedRoute allowedRoles={["ADMIN"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/statistics" element={
                  <ProtectedRoute allowedRoles={["DONOR", "NGO", "VOLUNTEER", "ADMIN"]}>
                    <MonthlyAnalyticsPage />
                  </ProtectedRoute>
                } />
                <Route path="/admin/monthly-analytics" element={
                  <ProtectedRoute allowedRoles={["DONOR", "NGO", "VOLUNTEER", "ADMIN"]}>
                    <MonthlyAnalyticsPage />
                  </ProtectedRoute>
                } />

                {
    /* Wildcard Fallback */
  }
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ErrorBoundary>
          </Suspense>
        </AnimatePresence>
      </main>

      {
    /* Premium Footer Redesign - Stripe / Apple Aesthetic (Public pages only) */
  }
      {!isDashboardRoute && <footer className="bg-white border-t border-[#E5E7EB] py-12 text-[#6B7280] text-xs font-normal" id="global-footer">
          <div className="max-w-7xl mx-auto px-6 sm:px-8 grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="space-y-3.5 col-span-2 md:col-span-1">
              <span className="font-extrabold text-sm text-[#111827] tracking-tight">FoodBridge AI</span>
              <p className="leading-relaxed text-[#6B7280]">
                National scale food waste prediction & logistics routing platform built with advanced machine learning paradigms.
              </p>
              <div className="text-[10px] bg-[#F8FAFC] text-[#6B7280] px-3 py-1 rounded-md border border-[#E5E7EB] w-fit font-mono">
                SIH Evaluation Port • Code: CSE-GVTI-0421
              </div>
            </div>
            <div className="space-y-3">
              <span className="font-bold text-[#111827] block tracking-wide uppercase text-[10px]">Resources</span>
              <ul className="space-y-2">
                <li><Link to="/" className="hover:text-primary transition-all">Home Hub</Link></li>
                <li><Link to="/about" className="hover:text-primary transition-all">About Our Mission</Link></li>
                <li><Link to="/faq" className="hover:text-primary transition-all">FAQ Guide</Link></li>
              </ul>
            </div>
            <div className="space-y-3">
              <span className="font-bold text-[#111827] block tracking-wide uppercase text-[10px]">Ecosystem</span>
              <ul className="space-y-2">
                <li><Link to="/login" className="hover:text-primary transition-all">Donor Login</Link></li>
                <li><Link to="/register" className="hover:text-primary transition-all">NGO Verification Portal</Link></li>
                <li><Link to="/login" className="hover:text-primary transition-all">Volunteer Network</Link></li>
              </ul>
            </div>
            <div className="space-y-3">
              <span className="font-bold text-[#111827] block tracking-wide uppercase text-[10px]">Contact</span>
              <ul className="space-y-2">
                <li><Link to="/contact" className="hover:text-primary transition-all">Support Desk</Link></li>
                <li><span className="block">Govt. Redirection Unit</span></li>
                <li><span className="block font-semibold text-[#111827]">902-180-4210</span></li>
              </ul>
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-6 sm:px-8 mt-12 pt-6 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
            <p>© 2026 <b>FoodBridge AI Inc.</b> All rights reserved.</p>
            <div className="flex gap-4 font-medium">
              <span className="hover:text-[#111827] cursor-pointer">Privacy Charter</span>
              <span className="hover:text-[#111827] cursor-pointer">Logistics Terms</span>
              <span className="hover:text-[#111827] cursor-pointer">ISO Safety Compliance</span>
            </div>
          </div>
        </footer>}

      {
    /* Floating AI Chat Assistant - only rendered for authenticated users */
  }
      {token && user && <ChatWidget />}
    </div>;
}
export default function App() {
  return <Provider store={store}>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </Provider>;
}
