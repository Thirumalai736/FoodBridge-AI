import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import NgoDashboard from "../pages/NgoDashboard";
import { api } from "../services/api";

// Mock api
const { mockApi } = vi.hoisted(() => {
  const m = {
    donations: {
      getAvailable: vi.fn(),
      getAll: vi.fn(),
      claim: vi.fn(),
      getAvailableVolunteers: vi.fn(),
      assignVolunteer: vi.fn(),
      updateStatus: vi.fn()
    },
    pickups: {
      getAssigned: vi.fn(),
      assignVolunteer: vi.fn(),
      updateStatus: vi.fn()
    },
    volunteers: {
      getAvailable: vi.fn()
    },
    notifications: {
      getAll: vi.fn().mockResolvedValue([])
    }
  };
  return { mockApi: m };
});

vi.mock("../services/api", () => ({
  __esModule: true,
  default: mockApi,
  api: mockApi
}));

function createTestStore() {
  const authSlice = createSlice({
    name: "auth",
    initialState: {
      user: {
        id: 301,
        role: "NGO",
        ngoName: "Hope Shelter Foundation",
        accountStatus: "ACTIVE",
        ngoVerificationStatus: "VERIFIED"
      },
      token: "mock-ngo-jwt-token"
    },
    reducers: {}
  });

  const donationsSlice = createSlice({
    name: "donations",
    initialState: {
      availableDonations: [
        {
          id: 701,
          foodName: "Veg Biryani & Gravy",
          category: "COOKED_FOOD",
          donorName: "Royal Palace Hall",
          quantityKg: 35.0,
          pickupAddress: "Anna Nagar, Chennai"
        }
      ],
      loading: false,
      error: null
    },
    reducers: {
      setAvailableDonations: (state, action) => {
        state.availableDonations = action.payload;
      },
      setLoading: (state, action) => {
        state.loading = action.payload;
      },
      setError: (state, action) => {
        state.error = action.payload;
      }
    }
  });

  return configureStore({
    reducer: {
      auth: authSlice.reducer,
      donations: donationsSlice.reducer
    }
  });
}

describe("Role-based Volunteer Selection and Handover Workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem(
      "foodbridge_user",
      JSON.stringify({
        id: 301,
        role: "NGO",
        ngoName: "Hope Shelter Foundation",
        accountStatus: "ACTIVE",
        ngoVerificationStatus: "VERIFIED"
      })
    );
    localStorage.setItem("foodbridge_token", "mock-ngo-jwt-token");

    api.donations.getAvailable.mockResolvedValue([
      {
        id: 701,
        foodName: "Veg Biryani & Gravy",
        category: "COOKED_FOOD",
        donorName: "Royal Palace Hall",
        quantityKg: 35.0,
        pickupAddress: "Anna Nagar, Chennai"
      }
    ]);
    api.donations.getAll.mockResolvedValue([]);
    api.donations.claim.mockResolvedValue({
      id: 701,
      status: "NGO_ACCEPTED",
      claimedNgoId: 301,
      claimedNgoName: "Hope Shelter Foundation"
    });
    api.donations.getAvailableVolunteers.mockResolvedValue([
      {
        id: 401,
        userId: 401,
        fullName: "Ravi Kumar (Speedy Courier)",
        vehicleType: "MOTORCYCLE",
        distanceKm: 2.1,
        eta: "11 mins",
        isAvailable: true
      }
    ]);
    api.donations.assignVolunteer.mockResolvedValue({
      id: 701,
      status: "VOLUNTEER_ASSIGNED"
    });
    api.donations.updateStatus.mockResolvedValue({ status: "DELIVERED" });
    api.pickups.getAssigned.mockResolvedValue([
      {
        id: 901,
        donationId: 701,
        pickupStatus: "NGO_ACCEPTED",
        status: "NGO_ACCEPTED",
        volunteerName: null,
        foodName: "Veg Biryani & Gravy",
        scheduledTime: new Date(Date.now() + 3600000).toISOString()
      }
    ]);
    api.pickups.assignVolunteer.mockResolvedValue({ id: 901, status: "PENDING" });
    api.pickups.updateStatus.mockResolvedValue({ status: "DELIVERED" });
    api.volunteers.getAvailable.mockResolvedValue([
      { id: 401, profileId: 401, name: "Ravi Kumar" }
    ]);
  });

  it("renders 'Select Volunteer' button for accepted donation and opens assignment modal", async () => {
    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter>
          <NgoDashboard />
        </MemoryRouter>
      </Provider>
    );

    // Switch to Dispatched Couriers tab
    const dispatchedTab = await screen.findByRole("button", { name: /Dispatched Couriers/i });
    fireEvent.click(dispatchedTab);

    // Verify Select Volunteer button is present and click it
    const selectVolBtn = await screen.findByRole("button", { name: /Select Volunteer/i });
    expect(selectVolBtn).toBeDefined();
    fireEvent.click(selectVolBtn);

    // Verify API call for available volunteers
    await waitFor(() => {
      expect(api.donations.getAvailableVolunteers).toHaveBeenCalledWith(701);
    });

    // Expect modal to appear with available courier
    await waitFor(() => {
      expect(screen.getByText(/Select Volunteer for Pickup/i)).toBeDefined();
      expect(screen.getAllByText(/Ravi Kumar/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/2.1 km away/i)).toBeDefined();
    });

    // Click Assign Pickup
    const assignBtn = await screen.findByRole("button", { name: /Assign Pickup/i });
    fireEvent.click(assignBtn);

    await waitFor(() => {
      expect(api.donations.assignVolunteer).toHaveBeenCalledWith(701, 401);
    });
  });
});
