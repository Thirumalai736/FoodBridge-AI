import React from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import VolunteerActiveDeliveryWorkflow from "../components/volunteer/VolunteerActiveDeliveryWorkflow";
import VolunteerDashboard from "../pages/VolunteerDashboard";
import ProtectedRoute from "../components/security/ProtectedRoute";
import { api } from "../services/api";

function createMockStore(authState) {
  const mockAuthSlice = createSlice({
    name: "auth",
    initialState: {
      user: { id: 30, name: "Courier Pro", role: "VOLUNTEER", status: "ACTIVE" },
      token: "mock-token",
      loading: false,
      error: null,
      initializing: false,
      ...authState
    },
    reducers: {}
  });

  return configureStore({
    reducer: {
      auth: mockAuthSlice.reducer
    }
  });
}

describe("VolunteerActiveDeliveryWorkflow Regression Tests", () => {
  let mockWatchPosition;
  let mockClearWatch;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();

    mockWatchPosition = vi.fn().mockReturnValue(12345);
    mockClearWatch = vi.fn();

    // Mock geolocation on navigator
    Object.defineProperty(navigator, "geolocation", {
      value: {
        watchPosition: mockWatchPosition,
        clearWatch: mockClearWatch
      },
      writable: true,
      configurable: true
    });

    // Mock api inspection lookup
    vi.spyOn(api.inspections, "getByDonationId").mockResolvedValue([]);
    vi.spyOn(api.volunteers, "getProfileMe").mockResolvedValue({
      id: 30,
      fullName: "Courier Pro",
      isAvailable: true,
      verificationStatus: "VERIFIED"
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("1. Renders active delivery workflow without throwing TDZ 'Cannot access isDelivered before initialization'", () => {
    const activePickup = {
      id: "pickup-101",
      donationId: "donation-202",
      status: "ASSIGNED",
      pickupStatus: "ASSIGNED",
      foodName: "Fresh Meals 50pk",
      quantityKg: 25,
      donorName: "Grand Central Kitchen",
      donorLat: 13.0827,
      donorLon: 80.2707,
      ngoName: "Hope Shelter",
      ngoLat: 13.0878,
      ngoLon: 80.2785
    };

    expect(() => {
      render(
        <VolunteerActiveDeliveryWorkflow
          pickup={activePickup}
          onRefresh={vi.fn()}
          setFeedback={vi.fn()}
        />
      );
    }).not.toThrow();

    expect(screen.getByText(/STEP-BY-STEP REAL-TIME LOGISTICS WORKFLOW/i)).toBeDefined();
    expect(screen.getByText(/pickup-101/i)).toBeDefined();
  });

  it("2. Verifies isDelivered correctly handles AT_NGO, DELIVERED, and COMPLETED and skips watchPosition", () => {
    const deliveredStatuses = ["AT_NGO", "DELIVERED", "COMPLETED"];

    for (const status of deliveredStatuses) {
      mockWatchPosition.mockClear();

      const deliveredPickup = {
        id: `pickup-${status}`,
        donationId: "donation-delivered",
        status: status,
        pickupStatus: status,
        foodName: "Delivered Pastry",
        quantityKg: 10
      };

      const { unmount } = render(
        <VolunteerActiveDeliveryWorkflow
          pickup={deliveredPickup}
          onRefresh={vi.fn()}
          setFeedback={vi.fn()}
        />
      );

      // Geolocation watch should NOT be called because isDelivered is true
      expect(mockWatchPosition).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("3. Starts geolocation watch when delivery is in-progress and cleans up with clearWatch", () => {
    const inProgressPickup = {
      id: "pickup-in-progress",
      donationId: "donation-in-progress",
      status: "IN_TRANSIT",
      pickupStatus: "IN_TRANSIT",
      foodName: "Warm Soup",
      quantityKg: 15,
      donorLat: 13.08,
      donorLon: 80.27,
      ngoLat: 13.09,
      ngoLon: 80.28
    };

    const { unmount } = render(
      <VolunteerActiveDeliveryWorkflow
        pickup={inProgressPickup}
        onRefresh={vi.fn()}
        setFeedback={vi.fn()}
      />
    );

    expect(mockWatchPosition).toHaveBeenCalled();

    unmount();
    expect(mockClearWatch).toHaveBeenCalledWith(12345);
  });

  it("4. Mounts VolunteerDashboard with an active pickup and renders VolunteerActiveDeliveryWorkflow without error", async () => {
    const activePickup = {
      id: "pickup-live-run",
      donationId: "donation-live-run",
      status: "PICKED_UP",
      pickupStatus: "PICKED_UP",
      foodName: "Sandwiches & Juices",
      quantityKg: 30,
      donorName: "Green Deli",
      donorLat: 13.0827,
      donorLon: 80.2707,
      ngoName: "City Relief",
      ngoLat: 13.0850,
      ngoLon: 80.2750
    };

    vi.spyOn(api.pickups, "getAssigned").mockImplementation(async () => [activePickup]);
    vi.spyOn(api.volunteerAssignments, "getMyPending").mockResolvedValue(null);

    const store = createMockStore({
      user: { id: 30, profileId: 30, name: "Courier Pro", role: "VOLUNTEER", status: "ACTIVE" }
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
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Route #pickup-live-run/i)).toBeDefined();
    });
    expect(screen.getByText(/STEP-BY-STEP REAL-TIME LOGISTICS WORKFLOW/i)).toBeDefined();
  });

  it("5. When active delivery is in progress, availability toggle is disabled and shows DELIVERY IN PROGRESS", async () => {
    const activePickup = {
      id: "pickup-active-123",
      donationId: "donation-123",
      status: "PICKED_UP",
      pickupStatus: "PICKED_UP",
      foodName: "Cooked Meals",
      quantityKg: 20
    };

    vi.spyOn(api.pickups, "getAssigned").mockResolvedValue([activePickup]);
    vi.spyOn(api.volunteerAssignments, "getMyPending").mockResolvedValue(null);
    vi.spyOn(api.volunteers, "getProfileMe").mockResolvedValue({
      id: 30,
      fullName: "Courier Pro",
      isAvailable: false,
      verificationStatus: "VERIFIED"
    });
    const toggleSpy = vi.spyOn(api.volunteers, "toggleAvailability");

    const store = createMockStore({
      user: { id: 30, profileId: 30, name: "Courier Pro", role: "VOLUNTEER", status: "ACTIVE" }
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
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    // Wait for the button to show DELIVERY IN PROGRESS
    await waitFor(() => {
      const toggleBtn = document.getElementById("toggle-availability-btn");
      expect(toggleBtn).toBeDefined();
      expect(toggleBtn.textContent).toContain("DELIVERY IN PROGRESS");
      expect(toggleBtn.disabled).toBe(true);
    });

    // Also header badge shows ON DELIVERY
    expect(screen.getByText(/🟡 ON DELIVERY/i)).toBeDefined();

    // Clicking the disabled button must NOT call api.volunteers.toggleAvailability
    const toggleBtn = document.getElementById("toggle-availability-btn");
    toggleBtn.click();
    expect(toggleSpy).not.toHaveBeenCalled();
  });

  it("6. When no active delivery is in progress, availability toggle is enabled and does not optimistically update on failure", async () => {
    vi.spyOn(api.pickups, "getAssigned").mockResolvedValue([]);
    vi.spyOn(api.volunteerAssignments, "getMyPending").mockResolvedValue(null);
    vi.spyOn(api.volunteers, "getProfileMe").mockResolvedValue({
      id: 30,
      fullName: "Courier Pro",
      isAvailable: false,
      verificationStatus: "VERIFIED"
    });
    vi.spyOn(api.volunteers, "toggleAvailability").mockRejectedValue(
      new Error("Cannot enable availability: Location coordinates must be set first.")
    );

    const store = createMockStore({
      user: { id: 30, profileId: 30, name: "Courier Pro", role: "VOLUNTEER", status: "ACTIVE" }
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
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      const toggleBtn = document.getElementById("toggle-availability-btn");
      expect(toggleBtn).toBeDefined();
      expect(toggleBtn.textContent).toContain("GO ONLINE");
      expect(toggleBtn.disabled).toBe(false);
    });

    const toggleBtn = document.getElementById("toggle-availability-btn");
    toggleBtn.click();

    // Verify error toast appears with real server error and button remains in offline state
    await waitFor(() => {
      expect(screen.getByText(/Cannot enable availability: Location coordinates must be set first./i)).toBeDefined();
    });
    expect(toggleBtn.textContent).toContain("GO ONLINE");
  });
});
