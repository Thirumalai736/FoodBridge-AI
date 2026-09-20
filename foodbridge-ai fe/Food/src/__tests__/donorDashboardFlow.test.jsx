import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import DonorDashboard from "../pages/DonorDashboard";
import AddDonationPage from "../pages/AddDonationPage";
import ErrorBoundary from "../components/common/ErrorBoundary";
import chatbotReducer from "../components/chatbot/chatbotSlice";
import { api } from "../services/api";
import {
  authSlice,
  donationsSlice,
  pickupsSlice,
  adminSlice,
  addDonationToHistory,
  setDonorHistory
} from "../store";

// Mock api service calls
vi.mock("../services/api", () => ({
  api: {
    donations: {
      getByDonor: vi.fn(),
      create: vi.fn(),
      getById: vi.fn(),
      getTracking: vi.fn(),
    },
    predictions: {
      analyzeSurplusPatterns: vi.fn().mockResolvedValue({}),
      predict: vi.fn().mockResolvedValue({}),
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

// Mock Leaflet and child tracking components to avoid DOM/canvas issues in jsdom
vi.mock("../components/NgoMap", () => ({
  default: () => <div data-testid="mock-ngo-map">NgoMap</div>,
}));

vi.mock("../components/DonorVolunteerTracking", () => ({
  default: () => <div data-testid="mock-volunteer-tracking">DonorVolunteerTracking</div>,
}));

vi.mock("../components/RegistrationMapPicker", () => ({
  default: ({ onLocationConfirm }) => (
    <div data-testid="mock-map-picker">
      <button
        type="button"
        onClick={() => {
          if (onLocationConfirm) {
            onLocationConfirm({
              latitude: 12.9716,
              longitude: 77.5946,
              formattedAddress: "Bengaluru Tech Park, MG Road",
            });
          }
        }}
      >
        Select Location
      </button>
    </div>
  ),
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

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

function createRealStore(preloadedState = {}) {
  return configureStore({
    reducer: {
      auth: authSlice.reducer,
      donations: donationsSlice.reducer,
      pickups: pickupsSlice.reducer,
      admin: adminSlice.reducer,
      chatbot: chatbotReducer,
    },
    preloadedState: {
      auth: {
        user: {
          id: 10,
          profileId: 10,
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
      ...preloadedState,
    },
  });
}

describe("Donor Dashboard & Donation Submission Flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem("foodbridge_token", "mock-donor-jwt-token");
    localStorage.setItem(
      "foodbridge_user",
      JSON.stringify({
        id: 10,
        profileId: 10,
        role: "DONOR",
        fullName: "Green Catering Ltd",
      })
    );
  });

  it("renders empty donation list on /donor without crashing or blank screen", async () => {
    api.donations.getByDonor.mockResolvedValue([]);

    const store = createRealStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route path="/donor" element={<DonorDashboard />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/welcome back!/i)).toBeTruthy();
    });

    expect(screen.getByText(/No Active Donations/i)).toBeTruthy();
    expect(screen.getByText(/Food Saved/i)).toBeTruthy();
  });

  it("renders newly created donation containing null/missing optional fields without crashing", async () => {
    const donationWithNulls = {
      id: "DON-1774194723145-0",
      donorId: 10,
      foodName: "Veg Biryani Batch",
      category: null,
      foodType: null,
      status: null,
      quantityKg: null,
      ngoName: null,
      volunteerName: null,
      pickupAddress: "42 MG Road, Bengaluru",
      createdAt: null,
    };

    api.donations.getByDonor.mockResolvedValue([donationWithNulls]);

    const store = createRealStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route path="/donor" element={<DonorDashboard />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText("Veg Biryani Batch")).toBeTruthy();
    });

    // Check safe category fallback
    expect(screen.getByText(/0\.0 KG • general food/i)).toBeTruthy();
    // Check safe status fallback
    expect(screen.getByText("PENDING")).toBeTruthy();
    // Check safe donation ID format
    expect(screen.getByText("#DON-1774194723145-0")).toBeTruthy();
  });

  it("renders error state with retry button when donation history API fails", async () => {
    api.donations.getByDonor.mockRejectedValueOnce(new Error("Network connection timed out"));

    const store = createRealStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor"]}>
          <Routes>
            <Route path="/donor" element={<DonorDashboard />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeTruthy();
    });

    expect(screen.getByText(/Network connection timed out/i)).toBeTruthy();
    const retryBtn = screen.getByRole("button", { name: /retry/i });
    expect(retryBtn).toBeTruthy();

    // When retry clicked, it attempts to fetch again
    api.donations.getByDonor.mockResolvedValueOnce([]);
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(api.donations.getByDonor).toHaveBeenCalledTimes(2);
    });
  });

  it("deduplicates donations in Redux store so newly submitted donations appear exactly once", () => {
    const store = createRealStore();

    // 1. Initial donation added
    store.dispatch(
      addDonationToHistory({
        id: 101,
        foodName: "Paneer Butter Masala",
        quantityKg: 15,
        status: "CREATED",
      })
    );

    expect(store.getState().donations.donorHistory).toHaveLength(1);

    // 2. Fetch resolves with the same donation
    store.dispatch(
      setDonorHistory([
        {
          id: 101,
          foodName: "Paneer Butter Masala",
          quantityKg: 15,
          status: "CREATED",
        },
      ])
    );

    expect(store.getState().donations.donorHistory).toHaveLength(1);

    // 3. Adding the same donation updates it without duplicate entry
    store.dispatch(
      addDonationToHistory({
        id: 101,
        foodName: "Paneer Butter Masala",
        quantityKg: 18,
        status: "ACCEPTED",
      })
    );

    const history = store.getState().donations.donorHistory;
    expect(history).toHaveLength(1);
    expect(history[0].quantityKg).toBe(18);
    expect(history[0].status).toBe("ACCEPTED");
  });

  it("navigates to /donor and preserves submission data when donation form is submitted", async () => {
    const createdDonation = {
      id: 202,
      donorId: 10,
      foodName: "Excess Catering Meals",
      category: "COOKED_FOOD",
      foodType: "VEG",
      mealType: "LUNCH",
      packagingType: "TRAYS",
      foodCondition: "FRESH",
      quantityKg: 25.0,
      unit: "KG",
      pickupAddress: "Bengaluru Tech Park, MG Road",
      status: "CREATED",
    };

    api.donations.create.mockResolvedValueOnce(createdDonation);
    api.donations.getByDonor.mockResolvedValue([createdDonation]);

    const store = createRealStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add-donation"]}>
          <Routes>
            <Route path="/donor/add-donation" element={<AddDonationPage />} />
            <Route path="/donor" element={<DonorDashboard />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    // 1. Trigger location select from map picker
    const selectLocationBtn = screen.getByRole("button", { name: /select location/i });
    fireEvent.click(selectLocationBtn);

    // 2. Fill required foodName
    const foodNameInput = screen.getByPlaceholderText(/e\.g\. idly, chapati, chicken biryani/i);
    fireEvent.change(foodNameInput, { target: { value: "Excess Catering Meals" } });

    // 3. Category
    const categorySelect = screen.getByDisplayValue("-- Select Category --");
    fireEvent.change(categorySelect, { target: { value: "VEG_MEALS" } });

    // 4. Food type
    const foodTypeSelect = screen.getByDisplayValue("-- Select Food Type --");
    fireEvent.change(foodTypeSelect, { target: { value: "COOKED_MEAL" } });

    // 5. Meal type
    const mealTypeSelect = screen.getByDisplayValue("-- Select Meal Type --");
    fireEvent.change(mealTypeSelect, { target: { value: "LUNCH" } });

    // 6. Packaging type
    const packagingSelect = screen.getByDisplayValue("-- Select Packaging Type --");
    fireEvent.change(packagingSelect, { target: { value: "FOIL_TRAYS" } });

    // 7. Food condition
    const conditionSelect = screen.getByDisplayValue("-- Select Food Condition --");
    fireEvent.change(conditionSelect, { target: { value: "FRESHLY_PREPARED_HOT" } });

    // 8. Unit
    const unitKgBtn = screen.getByRole("button", { name: "KG" });
    fireEvent.click(unitKgBtn);

    // 9. Quantity
    const qtyInput = document.querySelector('input[type="number"]');
    fireEvent.change(qtyInput, { target: { value: "25" } });

    // 10. Preparation time
    const prepTimeInput = document.querySelector('input[type="datetime-local"]');
    if (prepTimeInput) {
      fireEvent.change(prepTimeInput, { target: { value: "2026-09-20T12:00" } });
    }

    // 11. Storage condition
    const storageInput = screen.getByPlaceholderText(/e\.g\. hot insulated containers/i);
    fireEvent.change(storageInput, { target: { value: "Hot Insulated Container (65°C+)" } });

    // Submit the donation form
    const submitBtn = screen.getByRole("button", { name: /VERIFY SAFETY & PUBLISH LISTING/i });
    fireEvent.click(submitBtn);

    // Verify navigation to /donor and render without blank screen
    await waitFor(() => {
      expect(screen.getByText(/welcome back!/i)).toBeTruthy();
    });

    expect(screen.getByText("Excess Catering Meals")).toBeTruthy();
  });

  it("ErrorBoundary catches runtime errors in child components and displays recovery UI instead of blank white page", () => {
    const CrashingComponent = () => {
      throw new Error("Simulated unexpected crash in child component");
    };

    // Suppress console.error in this specific test
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <CrashingComponent />
      </ErrorBoundary>
    );

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText(/something went wrong/i)).toBeTruthy();
    expect(screen.getByText(/Simulated unexpected crash in child component/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /reload page/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /return to dashboard/i })).toBeTruthy();

    consoleSpy.mockRestore();
  });
});
