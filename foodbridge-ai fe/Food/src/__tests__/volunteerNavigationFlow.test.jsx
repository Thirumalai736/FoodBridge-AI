import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import ProtectedRoute from "../components/security/ProtectedRoute";
import Navbar from "../components/Navbar";
import LoginPage from "../pages/LoginPage";
import VolunteerDashboard from "../pages/VolunteerDashboard";
import { api } from "../services/api";
import { normalizeRole, getRoleDashboardPath, ROLE_DASHBOARDS } from "../utils/role";

// Helper to create store
function createMockStore(authState) {
  const mockAuthSlice = createSlice({
    name: "auth",
    initialState: {
      user: null,
      token: null,
      loading: false,
      error: null,
      initializing: false,
      ...authState
    },
    reducers: {
      loginStart(state) {
        state.loading = true;
      },
      loginSuccess(state, action) {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      },
      loginFailure(state, action) {
        state.loading = false;
        state.error = action.payload;
      },
      clearAuthError(state) {
        state.error = null;
      }
    }
  });

  return configureStore({
    reducer: {
      auth: mockAuthSlice.reducer
    }
  });
}

describe("Volunteer Login and Portal Navigation Flow", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    if (typeof window !== "undefined") {
      window.IntersectionObserver = vi.fn().mockImplementation(() => ({
        observe: vi.fn(),
        unobserve: vi.fn(),
        disconnect: vi.fn()
      }));
      window.scrollTo = vi.fn();
    }
  });

  it("shared role normalizer trims, converts to uppercase and strips ROLE_ prefix", () => {
    expect(normalizeRole("volunteer")).toBe("VOLUNTEER");
    expect(normalizeRole("  ROLE_VOLUNTEER  ")).toBe("VOLUNTEER");
    expect(normalizeRole("VOLUNTEER")).toBe("VOLUNTEER");
    expect(normalizeRole("role_donor")).toBe("DONOR");
    expect(normalizeRole("ROLE_NGO")).toBe("NGO");
    expect(normalizeRole("ROLE_ADMIN")).toBe("ADMIN");
    expect(normalizeRole({ role: "ROLE_VOLUNTEER" })).toBe("VOLUNTEER");
    expect(normalizeRole({ user: { role: "VOLUNTEER" } })).toBe("VOLUNTEER");
  });

  it("role-dashboard mapping maps canonical roles to correct dashboard paths", () => {
    expect(ROLE_DASHBOARDS.DONOR).toBe("/donor");
    expect(ROLE_DASHBOARDS.NGO).toBe("/ngo");
    expect(ROLE_DASHBOARDS.VOLUNTEER).toBe("/volunteer/dashboard");
    expect(ROLE_DASHBOARDS.ADMIN).toBe("/admin/dashboard");
    expect(getRoleDashboardPath("VOLUNTEER")).toBe("/volunteer/dashboard");
    expect(getRoleDashboardPath("ROLE_VOLUNTEER")).toBe("/volunteer/dashboard");
    expect(getRoleDashboardPath("DONOR")).toBe("/donor");
    expect(getRoleDashboardPath("NGO")).toBe("/ngo");
    expect(getRoleDashboardPath("ADMIN")).toBe("/admin/dashboard");
  });

  it("1. VOLUNTEER login navigates to /volunteer/dashboard", async () => {
    const mockUser = { id: 10, username: "vol_hero", role: "VOLUNTEER", status: "ACTIVE" };
    vi.spyOn(api.auth, "login").mockResolvedValueOnce({
      token: "vol-jwt-token-123",
      user: mockUser
    });

    const store = createMockStore({});

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/volunteer/dashboard" element={<div data-testid="vol-dashboard">Volunteer Dashboard</div>} />
            <Route path="/" element={<div data-testid="landing-page">Landing Page</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByPlaceholderText(/registered email or mobile/i), {
      target: { value: "vol_hero@foodbridge.org" }
    });
    fireEvent.change(screen.getByPlaceholderText(/••••••••/i), {
      target: { value: "SecretPass123!" }
    });
    fireEvent.click(screen.getByRole("button", { name: /access secure portal/i }));

    await waitFor(() => {
      expect(screen.getByTestId("vol-dashboard")).toBeDefined();
    });
    expect(screen.queryByTestId("landing-page")).toBeNull();
  });

  it("2. ROLE_VOLUNTEER login navigates to /volunteer/dashboard", async () => {
    const mockUser = { id: 11, username: "prefixed_vol", role: "ROLE_VOLUNTEER", status: "ACTIVE" };
    vi.spyOn(api.auth, "login").mockResolvedValueOnce({
      token: "prefixed-jwt-token-456",
      user: mockUser
    });

    const store = createMockStore({});

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/volunteer/dashboard" element={<div data-testid="vol-dashboard">Volunteer Dashboard</div>} />
            <Route path="/" element={<div data-testid="landing-page">Landing Page</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByPlaceholderText(/registered email or mobile/i), {
      target: { value: "prefixed_vol@foodbridge.org" }
    });
    fireEvent.change(screen.getByPlaceholderText(/••••••••/i), {
      target: { value: "SecretPass123!" }
    });
    fireEvent.click(screen.getByRole("button", { name: /access secure portal/i }));

    await waitFor(() => {
      expect(screen.getByTestId("vol-dashboard")).toBeDefined();
    });
    expect(screen.queryByTestId("landing-page")).toBeNull();
  });

  it("3. Clicking Volunteer Portal in Navbar opens the dashboard", () => {
    const store = createMockStore({
      user: { id: 12, name: "Sam Volunteer", role: "VOLUNTEER", status: "ACTIVE" },
      token: "valid-vol-token"
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/"]}>
          <Navbar />
          <Routes>
            <Route path="/" element={<div>Home View</div>} />
            <Route path="/volunteer/dashboard" element={<div data-testid="vol-dashboard">Volunteer Dashboard Opened</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    const portalLink = screen.getByRole("link", { name: /volunteer portal/i });
    expect(portalLink.getAttribute("href")).toBe("/volunteer/dashboard");
    fireEvent.click(portalLink);

    expect(screen.getByTestId("vol-dashboard")).toBeDefined();
  });

  it("4. Refreshing /volunteer/dashboard preserves the authenticated session", () => {
    const persistedUser = { id: 15, name: "Persisted Vol", role: "VOLUNTEER", status: "ACTIVE" };
    const persistedToken = "persisted-jwt-token";

    localStorage.setItem("foodbridge_user", JSON.stringify(persistedUser));
    localStorage.setItem("foodbridge_token", persistedToken);

    const store = createMockStore({
      user: persistedUser,
      token: persistedToken,
      initializing: false
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/volunteer/dashboard"]}>
          <Routes>
            <Route
              path="/volunteer/dashboard"
              element={
                <ProtectedRoute allowedRoles={["VOLUNTEER", "ADMIN"]}>
                  <div data-testid="vol-dashboard-retained">Volunteer Mission Control</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div>Login Page</div>} />
            <Route path="/" element={<div>Landing Page</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("vol-dashboard-retained")).toBeDefined();
    expect(screen.queryByText("Login Page")).toBeNull();
    expect(screen.queryByText("Landing Page")).toBeNull();
  });

  it("5. A valid volunteer is not redirected to '/'", () => {
    const store = createMockStore({
      user: { id: 20, role: "VOLUNTEER", status: "ACTIVE" },
      token: "vol-token"
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/volunteer/dashboard"]}>
          <Routes>
            <Route
              path="/volunteer/dashboard"
              element={
                <ProtectedRoute allowedRoles={["VOLUNTEER", "ADMIN"]}>
                  <div data-testid="vol-content">Authorized Volunteer Space</div>
                </ProtectedRoute>
              }
            />
            <Route path="/" element={<div data-testid="landing">Landing Page</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("vol-content")).toBeDefined();
    expect(screen.queryByTestId("landing")).toBeNull();
  });

  it("6. API profile failure renders an error state without leaving the dashboard", async () => {
    vi.spyOn(api.volunteers, "getProfileMe").mockRejectedValue(new Error("Network profile unavailable"));
    vi.spyOn(api.pickups, "getAssigned").mockRejectedValue(new Error("Pickups unavailable"));
    vi.spyOn(api.volunteerAssignments, "getMyPending").mockRejectedValue(new Error("Pending unavailable"));

    const store = createMockStore({
      user: { id: 25, name: "Offline Vol", role: "VOLUNTEER", status: "ACTIVE" },
      token: "offline-vol-token"
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/volunteer/dashboard"]}>
          <Routes>
            <Route
              path="/volunteer/dashboard"
              element={
                <ProtectedRoute allowedRoles={["VOLUNTEER", "ADMIN"]}>
                  <VolunteerDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="/" element={<div data-testid="root-landing">Landing</div>} />
            <Route path="/login" element={<div data-testid="login">Login</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    // Profile error message should be displayed with retry button
    await waitFor(() => {
      expect(screen.getByText(/Network profile unavailable/i)).toBeDefined();
    });

    // Confirms dashboard remains open without redirecting to "/" or "/login"
    expect(screen.getByRole("button", { name: /retry/i })).toBeDefined();
    expect(screen.queryByTestId("root-landing")).toBeNull();
    expect(screen.queryByTestId("login")).toBeNull();
  });

  it("7. DONOR, NGO, and ADMIN routing continues working", () => {
    const roles = [
      { role: "DONOR", path: "/donor", allowed: ["DONOR", "ADMIN"], label: "Donor Screen" },
      { role: "NGO", path: "/ngo", allowed: ["NGO", "ADMIN"], label: "NGO Screen" },
      { role: "ADMIN", path: "/admin/dashboard", allowed: ["ADMIN"], label: "Admin Screen" }
    ];

    for (const testRole of roles) {
      const store = createMockStore({
        user: { id: 100, role: testRole.role, status: "ACTIVE" },
        token: `token-${testRole.role}`
      });

      const { unmount } = render(
        <Provider store={store}>
          <MemoryRouter initialEntries={[testRole.path]}>
            <Routes>
              <Route
                path={testRole.path}
                element={
                  <ProtectedRoute allowedRoles={testRole.allowed}>
                    <div data-testid={`content-${testRole.role}`}>{testRole.label}</div>
                  </ProtectedRoute>
                }
              />
              <Route path="/" element={<div>Root</div>} />
              <Route path="/login" element={<div>Login</div>} />
            </Routes>
          </MemoryRouter>
        </Provider>
      );

      expect(screen.getByTestId(`content-${testRole.role}`)).toBeDefined();
      expect(screen.getByText(testRole.label)).toBeDefined();
      unmount();
    }
  });
});
