import { describe, it, expect, vi, beforeEach } from "vitest";
import api from "../services/api";
import { store } from "../store";

describe("API Error Handling", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("handles 401 Unauthorized by clearing credentials and rejecting with 401", async () => {
    localStorage.setItem("foodbridge_token", "expired-token-123");
    localStorage.setItem("foodbridge_user", JSON.stringify({ id: 1, role: "DONOR" }));

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ message: "JWT token has expired or is invalid" })
    });

    await expect(api.donations.getAll()).rejects.toMatchObject({
      status: 401,
      message: "JWT token has expired or is invalid"
    });

    expect(localStorage.getItem("foodbridge_token")).toBeNull();
    expect(localStorage.getItem("foodbridge_user")).toBeNull();
    expect(store.getState().auth.token).toBeNull();
  });

  it("clears stale token on public root page without forcing redirect to /login", async () => {
    localStorage.setItem("foodbridge_token", "stale-invalid-token");
    localStorage.setItem("foodbridge_user", JSON.stringify({ id: 5, role: "DONOR" }));

    // Set location pathname to "/"
    window.history.pushState({}, "Landing", "/");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ message: "Unauthorized" })
    });

    await expect(api.metrics.getAnalytics()).rejects.toMatchObject({
      status: 401
    });

    // Stale credentials cleared
    expect(localStorage.getItem("foodbridge_token")).toBeNull();
    expect(localStorage.getItem("foodbridge_user")).toBeNull();
    expect(store.getState().auth.token).toBeNull();

    // Browser location remains on "/" and does not redirect to "/login"
    expect(window.location.pathname).toBe("/");
  });

  it("handles 403 Forbidden with descriptive access denied message without clearing token", async () => {
    localStorage.setItem("foodbridge_token", "donor-token");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: async () => JSON.stringify({ message: "Access denied: Role lacks required authority" })
    });

    await expect(api.admin.getUsers()).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining("Access denied")
    });

    // Valid session token must NOT be cleared by normal 403
    expect(localStorage.getItem("foodbridge_token")).toBe("donor-token");
  });

  it("clears credentials when 403 indicates explicit account suspension", async () => {
    localStorage.setItem("foodbridge_token", "suspended-token");
    localStorage.setItem("foodbridge_user", JSON.stringify({ id: 10, role: "DONOR" }));

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: async () => JSON.stringify({ message: "Account status is SUSPENDED. Please contact administrator." })
    });

    await expect(api.donations.getAll()).rejects.toMatchObject({
      status: 403
    });

    expect(localStorage.getItem("foodbridge_token")).toBeNull();
    expect(localStorage.getItem("foodbridge_user")).toBeNull();
  });

  it("successfully stores token and user upon login", async () => {
    const mockToken = "header." + btoa(JSON.stringify({ userId: 4, sub: "donor@test.org", role: "DONOR", status: "ACTIVE" })) + ".sig";

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        token: mockToken,
        user: { id: 4, email: "donor@test.org", role: "DONOR", status: "ACTIVE" }
      })
    });

    const res = await api.auth.login("donor@test.org", "Password@123");

    expect(res.token).toBe(mockToken);
    expect(res.user.role).toBe("DONOR");
    expect(localStorage.getItem("foodbridge_token")).toBe(mockToken);
    expect(JSON.parse(localStorage.getItem("foodbridge_user")).email).toBe("donor@test.org");
  });

  it("decodes user from JWT payload when backend returns token without user object", async () => {
    const payload = { userId: 7, sub: "volunteer@foodbridge.org", role: "VOLUNTEER", status: "ACTIVE" };
    const mockToken = "eyJhbGciOiJIUzI1NiJ9." + btoa(JSON.stringify(payload)) + ".mockSignature";

    // First call to /api/auth/login
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ token: mockToken })
      })
      // Optional call to /api/users/me fails gracefully
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        text: async () => JSON.stringify({ message: "Not found" })
      });

    const res = await api.auth.login("volunteer@foodbridge.org", "Password@123");

    expect(res.token).toBe(mockToken);
    expect(res.user).toBeDefined();
    expect(res.user.role).toBe("VOLUNTEER");
    expect(res.user.id).toBe(7);
  });

  it("handles 409 Conflict for concurrent resource claims", async () => {
    localStorage.setItem("foodbridge_token", "ngo-token");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 409,
      text: async () => JSON.stringify({ message: "Donation is no longer in CREATED status" })
    });

    await expect(
      api.donations.updateStatus(101, "NGO_ACCEPTED", 5, "Claiming donation")
    ).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining("no longer in CREATED status")
    });
  });
});