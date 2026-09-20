import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import DonorDashboard from "../pages/DonorDashboard";
import { api } from "../services/api";

// Mock api service calls
vi.mock("../services/api", () => ({
  api: {
    donations: {
      getByDonor: vi.fn(),
      create: vi.fn(),
    },
    predictions: {
      analyzeSurplusPatterns: vi.fn().mockResolvedValue({}),
      predictSurplus: vi.fn().mockResolvedValue({}),
    },
    profile: {
      getDetails: vi.fn().mockResolvedValue({}),
    },
    ngos: {
      getAll: vi.fn().mockResolvedValue([]),
    },
    notifications: {
      getAll: vi.fn().mockResolvedValue([]),
      markAllRead: vi.fn().mockResolvedValue({}),
      markRead: vi.fn().mockResolvedValue({}),
    },
  },
}));

// Mock leaflet / map components to avoid canvas/DOM errors in jsdom
vi.mock("../components/NgoMap", () => ({
  default: () => <div data-testid="mock-ngo-map">NgoMap</div>,
}));
vi.mock("../components/DonorVolunteerTracking", () => ({
  default: () => <div data-testid="mock-volunteer-tracking">DonorVolunteerTracking</div>,
}));

vi.mock("recharts", async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    ResponsiveContainer: ({ children }) => (
      <div style={{ width: 500, height: 300 }}>{children}</div>
    ),
  };
});

// Polyfill ResizeObserver for recharts in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

function createDonorTestStore(initialDonations = []) {
  const authSlice = createSlice({
    name: "auth",
    initialState: {
      user: {
        id: "donor-test-id",
        profileId: "donor-test-id",
        role: "DONOR",
        fullName: "Green Catering Ltd",
        email: "greencatering@example.com",
        status: "ACTIVE",
      },
      token: "mock-donor-jwt-token",
      loading: false,
      error: null,
      initializing: false,
    },
    reducers: {
      updateUserPartial: (state, action) => {
        state.user = { ...state.user, ...action.payload };
      },
      logout: (state) => {
        state.user = null;
        state.token = null;
      },
    },
  });

  const donationsSlice = createSlice({
    name: "donations",
    initialState: {
      availableDonations: [],
      donorHistory: initialDonations,
      selectedDonationDetail: null,
      activeRecommendations: [],
      analytics: null,
      loading: false,
      error: null,
    },
    reducers: {
      setLoading: (state, action) => {
        state.loading = action.payload;
      },
      setDonorHistory: (state, action) => {
        state.donorHistory = action.payload;
      },
      setError: (state, action) => {
        state.error = action.payload;
      },
    },
  });

  const chatbotSlice = createSlice({
    name: "chatbot",
    initialState: {
      messages: [],
      loading: false,
      isOpen: false,
    },
    reducers: {},
  });

  const pickupsSlice = createSlice({
    name: "pickups",
    initialState: {
      assignedPickups: [],
      allPickups: [],
      loading: false,
      error: null,
    },
    reducers: {},
  });

  const adminSlice = createSlice({
    name: "admin",
    initialState: {
      usersList: [],
      pendingNgos: [],
      loading: false,
      error: null,
    },
    reducers: {},
  });

  return configureStore({
    reducer: {
      auth: authSlice.reducer,
      donations: donationsSlice.reducer,
      chatbot: chatbotSlice.reducer,
      pickups: pickupsSlice.reducer,
      admin: adminSlice.reducer,
    },
  });
}

describe("Donor Impact Tab ('My Impact')", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("renders correctly when donorHistory is empty without runtime exceptions and displays fallback messages", async () => {
    api.donations.getByDonor.mockResolvedValue([]);
    const store = createDonorTestStore([]);

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route path="/donor" element={<DonorDashboard />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    // Open "My Impact" tab
    const myImpactBtn = screen.getByRole("button", { name: /my impact/i });
    expect(myImpactBtn).toBeDefined();
    fireEvent.click(myImpactBtn);

    // Verify "My Impact" header appears
    expect(await screen.findByRole("heading", { name: /my impact/i, level: 1 })).toBeDefined();

    // Verify empty state messages appear
    expect(screen.getByText("No donation category data available.")).toBeDefined();
    expect(screen.getByText("No donation trend data available.")).toBeDefined();

    // Verify metric cards show zero-state metrics
    expect(screen.getByText("0 meals")).toBeDefined();
    expect(screen.getByText("0 Tons")).toBeDefined();
    expect(screen.getByText("0%")).toBeDefined();
  });

  it("renders correctly when donorHistory has donation data", async () => {
    const mockDonations = [
      {
        id: "DON-101",
        foodName: "Surplus Rice and Curry",
        quantityKg: 40,
        category: "COOKED_FOOD",
        status: "COMPLETED",
        createdAt: new Date().toISOString(),
      },
      {
        id: "DON-102",
        foodName: "Fresh Bread Loaves",
        quantityKg: 20,
        category: "BAKERY",
        status: "COMPLETED",
        createdAt: new Date().toISOString(),
      },
    ];

    api.donations.getByDonor.mockResolvedValue(mockDonations);
    const store = createDonorTestStore(mockDonations);

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route path="/donor" element={<DonorDashboard />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    // Open "My Impact" tab
    const myImpactBtn = screen.getByRole("button", { name: /my impact/i });
    fireEvent.click(myImpactBtn);

    // Verify "My Impact" header
    expect(await screen.findByRole("heading", { name: /my impact/i, level: 1 })).toBeDefined();

    // Total food saved = 40 + 20 = 60 kg -> 60 * 2.5 = 150 meals
    expect(screen.getByText("150 meals")).toBeDefined();

    // Empty state messages should NOT be rendered
    expect(screen.queryByText("No donation category data available.")).toBeNull();
    expect(screen.queryByText("No donation trend data available.")).toBeNull();

    // Chart section titles should be present
    expect(screen.getByText("Catering surplus segment breakdown")).toBeDefined();
    expect(screen.getByText("CO2 Prevention Growth (KG Equivalent)")).toBeDefined();
  });
});
