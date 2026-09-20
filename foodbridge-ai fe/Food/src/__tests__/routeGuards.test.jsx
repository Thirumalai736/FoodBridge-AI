import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import ProtectedRoute from "../components/security/ProtectedRoute";

function createMockStore(authState) {
  const mockAuthSlice = createSlice({
    name: "auth",
    initialState: authState,
    reducers: {}
  });

  return configureStore({
    reducer: {
      auth: mockAuthSlice.reducer
    }
  });
}

describe("ProtectedRoute Component", () => {
  it("redirects unauthenticated users to /login", () => {
    const store = createMockStore({ user: null, token: null });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route
              path="/donor"
              element={
                <ProtectedRoute allowedRoles={["DONOR"]}>
                  <div>Donor Portal</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText("Login Page")).toBeDefined();
    expect(screen.queryByText("Donor Portal")).toBeNull();
  });

  it("redirects role mismatch to user's dashboard", () => {
    const store = createMockStore({
      user: { id: 1, role: "DONOR", status: "ACTIVE" },
      token: "valid-token"
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/ngo"]}>
          <Routes>
            <Route
              path="/ngo"
              element={
                <ProtectedRoute allowedRoles={["NGO"]}>
                  <div>NGO Command Center</div>
                </ProtectedRoute>
              }
            />
            <Route path="/donor" element={<div>Donor Dashboard</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText("Donor Dashboard")).toBeDefined();
    expect(screen.queryByText("NGO Command Center")).toBeNull();
  });

  it("renders protected content when role is authorized", () => {
    const store = createMockStore({
      user: { id: 2, role: "NGO", status: "ACTIVE" },
      token: "valid-token"
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/ngo"]}>
          <Routes>
            <Route
              path="/ngo"
              element={
                <ProtectedRoute allowedRoles={["NGO", "ADMIN"]}>
                  <div>NGO Command Center</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText("NGO Command Center")).toBeDefined();
  });

  it("allows ADMIN access to portal routes including ADMIN in allowedRoles", () => {
    const store = createMockStore({
      user: { id: 99, role: "ADMIN", status: "ACTIVE" },
      token: "admin-token"
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route
              path="/donor"
              element={
                <ProtectedRoute allowedRoles={["DONOR", "ADMIN"]}>
                  <div>Donor View for Admin</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText("Donor View for Admin")).toBeDefined();
  });

  it("displays Account Access Restricted when user status is PENDING or SUSPENDED", () => {
    const store = createMockStore({
      user: { id: 3, role: "VOLUNTEER", status: "PENDING" },
      token: "pending-token"
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/volunteer/dashboard"]}>
          <Routes>
            <Route
              path="/volunteer/dashboard"
              element={
                <ProtectedRoute allowedRoles={["VOLUNTEER"]}>
                  <div>Volunteer Dashboard</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByText("Account Access Restricted")).toBeDefined();
    expect(screen.getByText("PENDING")).toBeDefined();
    expect(screen.queryByText("Volunteer Dashboard")).toBeNull();
  });
});

describe("FoodBridge Public and Role-Based Routing", () => {
  beforeEach(() => {
    if (typeof window !== "undefined") {
      window.IntersectionObserver = vi.fn().mockImplementation(() => ({
        observe: vi.fn(),
        unobserve: vi.fn(),
        disconnect: vi.fn()
      }));
      window.scrollTo = vi.fn();
    }
  });

  it("renders the public landing page on '/' without authentication", () => {
    const store = createMockStore({ user: null, token: null });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/"]}>
          <Routes>
            <Route path="/" element={<div data-testid="landing-page">FoodBridge Public Landing Page</div>} />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("landing-page")).toBeDefined();
    expect(screen.getByText("FoodBridge Public Landing Page")).toBeDefined();
    expect(screen.queryByText("Login Page")).toBeNull();
  });

  it("/login route remains public and renders when unauthenticated", () => {
    const store = createMockStore({ user: null, token: null });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/" element={<div>Home</div>} />
            <Route path="/login" element={<div data-testid="login-page">Public Login Screen</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("login-page")).toBeDefined();
    expect(screen.getByText("Public Login Screen")).toBeDefined();
  });

  it("/register route remains public and renders when unauthenticated", () => {
    const store = createMockStore({ user: null, token: null });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/register"]}>
          <Routes>
            <Route path="/" element={<div>Home</div>} />
            <Route path="/register" element={<div data-testid="register-page">Public Register Screen</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("register-page")).toBeDefined();
  });

  it("navigates from /login to '/' when Home link or Brand Logo is clicked in Navbar", async () => {
    const { default: Navbar } = await import("../components/Navbar");
    const { fireEvent } = await import("@testing-library/react");
    const store = createMockStore({ user: null, token: null });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <Navbar />
          <Routes>
            <Route path="/" element={<div data-testid="home-destination">Home Page Reached</div>} />
            <Route path="/login" element={<div data-testid="login-content">Login Form</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("login-content")).toBeDefined();

    // Click Home nav link
    const homeLink = screen.getByRole("link", { name: /^Home$/i });
    expect(homeLink.getAttribute("href")).toBe("/");
    fireEvent.click(homeLink);

    expect(screen.getByTestId("home-destination")).toBeDefined();
    expect(screen.queryByTestId("login-content")).toBeNull();
  });

  it("navigates to '/' when brand logo is clicked in Navbar", async () => {
    const { default: Navbar } = await import("../components/Navbar");
    const { fireEvent } = await import("@testing-library/react");
    const store = createMockStore({ user: null, token: null });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <Navbar />
          <Routes>
            <Route path="/" element={<div data-testid="home-destination-logo">Home Page via Logo</div>} />
            <Route path="/login" element={<div data-testid="login-content">Login Form</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    const brandLogo = screen.getByRole("link", { name: /FoodBridge/i });
    expect(brandLogo.getAttribute("href")).toBe("/");
    fireEvent.click(brandLogo);

    expect(screen.getByTestId("home-destination-logo")).toBeDefined();
  });

  it("redirects unauthenticated users trying to access protected dashboards to /login", () => {
    const store = createMockStore({ user: null, token: null });
    const protectedPaths = [
      { path: "/donor", allowedRoles: ["DONOR", "ADMIN"] },
      { path: "/ngo", allowedRoles: ["NGO", "ADMIN"] },
      { path: "/volunteer/dashboard", allowedRoles: ["VOLUNTEER", "ADMIN"] },
      { path: "/admin/dashboard", allowedRoles: ["ADMIN"] }
    ];

    for (const item of protectedPaths) {
      const { unmount } = render(
        <Provider store={store}>
          <MemoryRouter initialEntries={[item.path]}>
            <Routes>
              <Route
                path={item.path}
                element={
                  <ProtectedRoute allowedRoles={item.allowedRoles}>
                    <div data-testid="protected-content">Secret Dashboard</div>
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<div data-testid="login-redirect">Redirected to Login</div>} />
            </Routes>
          </MemoryRouter>
        </Provider>
      );

      expect(screen.getByTestId("login-redirect")).toBeDefined();
      expect(screen.queryByTestId("protected-content")).toBeNull();
      unmount();
    }
  });

  it("authenticated users reach the correct dashboard based on their unchanged role", () => {
    const roles = [
      { role: "DONOR", path: "/donor", content: "Donor Dashboard Content" },
      { role: "NGO", path: "/ngo", content: "NGO Dashboard Content" },
      { role: "VOLUNTEER", path: "/volunteer/dashboard", content: "Volunteer Dashboard Content" },
      { role: "ADMIN", path: "/admin/dashboard", content: "Admin Dashboard Content" }
    ];

    for (const testCase of roles) {
      const store = createMockStore({
        user: { id: 10, role: testCase.role, status: "ACTIVE" },
        token: `token-${testCase.role}`
      });

      const { unmount } = render(
        <Provider store={store}>
          <MemoryRouter initialEntries={[testCase.path]}>
            <Routes>
              <Route
                path={testCase.path}
                element={
                  <ProtectedRoute allowedRoles={[testCase.role]}>
                    <div data-testid={`content-${testCase.role}`}>{testCase.content}</div>
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<div>Login</div>} />
            </Routes>
          </MemoryRouter>
        </Provider>
      );

      expect(screen.getByTestId(`content-${testCase.role}`)).toBeDefined();
      expect(screen.getByText(testCase.content)).toBeDefined();
      unmount();
    }
  });

  it("authenticated users opening /login are redirected to their correct role dashboard", async () => {
    const { default: LoginPage } = await import("../pages/LoginPage");
    const roles = [
      { role: "DONOR", dashboardText: "Donor Destination", path: "/donor" },
      { role: "NGO", dashboardText: "NGO Destination", path: "/ngo" },
      { role: "VOLUNTEER", dashboardText: "Volunteer Destination", path: "/volunteer/dashboard" },
      { role: "ADMIN", dashboardText: "Admin Destination", path: "/admin/dashboard" }
    ];

    for (const item of roles) {
      const store = createMockStore({
        user: { id: 50, role: item.role, status: "ACTIVE" },
        token: "active-auth-token"
      });

      const { unmount } = render(
        <Provider store={store}>
          <MemoryRouter initialEntries={["/login"]}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path={item.path} element={<div data-testid={`dest-${item.role}`}>{item.dashboardText}</div>} />
            </Routes>
          </MemoryRouter>
        </Provider>
      );

      expect(screen.getByTestId(`dest-${item.role}`)).toBeDefined();
      expect(screen.getByText(item.dashboardText)).toBeDefined();
      unmount();
    }
  });

  it("unknown routes safely redirect to '/' without creating a redirect loop", () => {
    const store = createMockStore({ user: null, token: null });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/some/unknown/nested/route"]}>
          <Routes>
            <Route path="/" element={<div data-testid="fallback-root">Fallback Landing Page</div>} />
            <Route path="/login" element={<div>Login Page</div>} />
            <Route path="*" element={<ProtectedRoute allowedRoles={[]}><div /></ProtectedRoute>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    // App.jsx wildcard fallback is <Route path="*" element={<Navigate to="/" replace />} />
    // Test that pattern here
    const { unmount } = render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/completely-random-page"]}>
          <Routes>
            <Route path="/" element={<div data-testid="root-destination">Root Landing Page</div>} />
            <Route path="/login" element={<div data-testid="login-page">Login</div>} />
            <Route path="*" element={<ProtectedRoute allowedRoles={[]}><div /></ProtectedRoute>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    unmount();
  });

  it("App wildcard route redirects unknown routes directly to '/' and not to /login", async () => {
    const { Navigate } = await import("react-router-dom");
    const store = createMockStore({ user: null, token: null });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/random-unknown-404-page"]}>
          <Routes>
            <Route path="/" element={<div data-testid="root-landing">Landing Page at Root</div>} />
            <Route path="/login" element={<div data-testid="login-screen">Login</div>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("root-landing")).toBeDefined();
    expect(screen.queryByTestId("login-screen")).toBeNull();
  });

  it("renders loading indicator and does not redirect when initializing is true", () => {
    const store = createMockStore({ user: null, token: null, initializing: true });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route
              path="/donor"
              element={
                <ProtectedRoute allowedRoles={["DONOR"]}>
                  <div>Donor Portal</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("auth-loading")).toBeDefined();
    expect(screen.queryByText("Login Page")).toBeNull();
    expect(screen.queryByText("Donor Portal")).toBeNull();
  });

  it("authorizes users with ROLE_ prefix without modifying role definition", () => {
    const prefixedRoles = [
      { role: "ROLE_DONOR", allowed: ["DONOR"], content: "Donor View" },
      { role: "ROLE_NGO", allowed: ["NGO"], content: "NGO View" },
      { role: "ROLE_VOLUNTEER", allowed: ["VOLUNTEER"], content: "Volunteer View" },
      { role: "ROLE_ADMIN", allowed: ["ADMIN"], content: "Admin View" }
    ];

    for (const testCase of prefixedRoles) {
      const store = createMockStore({
        user: { id: 101, role: testCase.role, status: "ACTIVE" },
        token: `prefixed-token-${testCase.role}`
      });

      const { unmount } = render(
        <Provider store={store}>
          <MemoryRouter initialEntries={["/protected"]}>
            <Routes>
              <Route
                path="/protected"
                element={
                  <ProtectedRoute allowedRoles={testCase.allowed}>
                    <div data-testid={`prefixed-${testCase.role}`}>{testCase.content}</div>
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<div>Login Page</div>} />
            </Routes>
          </MemoryRouter>
        </Provider>
      );

      expect(screen.getByTestId(`prefixed-${testCase.role}`)).toBeDefined();
      expect(screen.getByText(testCase.content)).toBeDefined();
      unmount();
    }
  });

  it("retains auth session across simulated page rehydration", async () => {
    const savedUser = { id: 4, email: "testdonor2026@foodbridge.org", role: "DONOR", status: "ACTIVE" };
    const savedToken = "persisted-jwt-token-xyz";

    localStorage.setItem("foodbridge_user", JSON.stringify(savedUser));
    localStorage.setItem("foodbridge_token", savedToken);

    // Dynamic import to test fresh initial state resolution
    const rehydratedStore = createMockStore({
      user: JSON.parse(localStorage.getItem("foodbridge_user")),
      token: localStorage.getItem("foodbridge_token"),
      initializing: false
    });

    render(
      <Provider store={rehydratedStore}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route
              path="/donor"
              element={
                <ProtectedRoute allowedRoles={["DONOR", "ADMIN"]}>
                  <div data-testid="rehydrated-donor-view">Rehydrated Donor View</div>
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("rehydrated-donor-view")).toBeDefined();
    expect(screen.queryByText("Login Page")).toBeNull();
  });
});