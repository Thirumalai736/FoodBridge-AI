import { Navigate, useLocation } from "react-router-dom";
import { useAppSelector } from "../../store";

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const location = useLocation();
  const { user, token, initializing } = useAppSelector((state) => state.auth);

  if (initializing) {
    return (
      <div data-testid="auth-loading" className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-900" />
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const rawRole = user.role ? String(user.role).trim().toUpperCase() : "";
  const role = rawRole.replace(/^ROLE_/, "");
  const status = user.status ? String(user.status).trim().toUpperCase() : "ACTIVE";

  if (status !== "ACTIVE") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h2 className="text-xl font-black text-slate-900">Account Access Restricted</h2>
          <p className="text-sm text-slate-600">
            Your account status is currently <span className="font-bold">{status}</span>.
            {status === "PENDING" && " An administrator must review and approve your profile before portal access is granted."}
            {status === "SUSPENDED" && " Please contact support to resolve account suspension."}
            {status === "REJECTED" && " Your registration was not approved. Please reach out to support."}
          </p>
          <button
            onClick={() => {
              localStorage.removeItem("foodbridge_token");
              localStorage.removeItem("foodbridge_user");
              window.location.href = "/login";
            }}
            className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  const normalizedAllowedRoles = allowedRoles.map((r) =>
    String(r).trim().toUpperCase().replace(/^ROLE_/, "")
  );

  if (normalizedAllowedRoles.length > 0 && !normalizedAllowedRoles.includes(role)) {
    // Redirect to their own dashboard
    if (role === "DONOR") return <Navigate to="/donor" replace />;
    if (role === "NGO") return <Navigate to="/ngo" replace />;
    if (role === "VOLUNTEER") return <Navigate to="/volunteer/dashboard" replace />;
    if (role === "ADMIN") return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
}
