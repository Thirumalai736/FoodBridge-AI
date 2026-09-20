import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import AddDonationPage from "../pages/AddDonationPage";
import { api } from "../services/api";

// Mock api
vi.mock("../services/api", () => ({
  api: {
    donations: {
      analyzeAi: vi.fn(),
      create: vi.fn(),
    },
    notifications: {
      getAll: vi.fn().mockResolvedValue([]),
    },
  },
}));

// Mock RegistrationMapPicker to prevent canvas/maps issues in jsdom
vi.mock("../components/RegistrationMapPicker", () => ({
  default: () => <div data-testid="mock-map-picker">RegistrationMapPicker</div>,
}));

function createTestStore() {
  const authSlice = createSlice({
    name: "auth",
    initialState: {
      user: {
        id: "donor-42",
        role: "DONOR",
        fullName: "Premier Catering",
        email: "caterer@example.com",
      },
      token: "mock-jwt-token",
    },
    reducers: {},
  });

  const donationsSlice = createSlice({
    name: "donations",
    initialState: {
      donorHistory: [],
    },
    reducers: {
      addDonationToHistory: (state, action) => {
        state.donorHistory.unshift(action.payload);
      },
    },
  });

  return configureStore({
    reducer: {
      auth: authSlice.reducer,
      donations: donationsSlice.reducer,
    },
  });
}

function fillFormInputs() {
  const foodNameInput = screen.getByPlaceholderText(/e\.g\. idly, chapati, chicken biryani/i);
  fireEvent.change(foodNameInput, { target: { value: "Vegetable Biryani" } });

  // Select category
  const categorySelect = screen.getByDisplayValue("-- Select Category --");
  fireEvent.change(categorySelect, { target: { value: "VEG_MEALS" } });

  // Storage condition
  const storageInput = screen.getByPlaceholderText(/e\.g\. hot insulated containers/i);
  fireEvent.change(storageInput, { target: { value: "Refrigerated Storage (0-4°C)" } });

  // Preparation time
  const prepTimeInput = document.querySelector('input[type="datetime-local"]');
  fireEvent.change(prepTimeInput, { target: { value: "2026-09-20T12:00" } });
}

describe("Food Safety & Freshness Assessment on AddDonationPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows inline error and does not call API when required fields are missing", async () => {
    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add"]}>
          <Routes>
            <Route path="/donor/add" element={<AddDonationPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    const assessBtn = screen.getByRole("button", { name: /assess food safety & freshness/i });
    fireEvent.click(assessBtn);

    expect(await screen.findByText(/please specify.*before assessing food safety/i)).toBeDefined();
    expect(api.donations.analyzeAi).not.toHaveBeenCalled();
  });

  it("displays successful canonical response with rule-based label and no undefined or NaN", async () => {
    const canonicalResponse = {
      safetyStatus: "SAFE",
      freshnessScore: 92,
      confidenceScore: null,
      safeWindowHours: 21.5,
      estimatedSafeUntil: "2026-09-21T12:00:00Z",
      recommendation: "Maintain refrigerated temperature below 4°C until volunteer pickup.",
      assessmentType: "RULE_BASED_SAFETY_ENGINE",
      modelVersion: null,
      reasons: [
        "Prepared within safe threshold with 21.5 hrs remaining.",
        "Chilled temperature storage compliant: maintain internal temperature below 4°C.",
      ],
    };

    api.donations.analyzeAi.mockResolvedValue(canonicalResponse);

    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add"]}>
          <Routes>
            <Route path="/donor/add" element={<AddDonationPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fillFormInputs();

    const assessBtn = screen.getByRole("button", { name: /assess food safety & freshness/i });
    fireEvent.click(assessBtn);

    // Verify status and method label
    expect(await screen.findByText("Status: SAFE")).toBeDefined();
    expect(screen.getByText("Method: Rule-Based Safety Engine")).toBeDefined();

    // Verify metrics
    expect(screen.getByText("92%")).toBeDefined();
    expect(screen.getByText("Not applicable — rule-based assessment")).toBeDefined();
    expect(screen.getByText("21.5 hrs")).toBeDefined();
    expect(screen.getByText(/maintain refrigerated temperature below 4°c/i)).toBeDefined();

    // Verify reasons
    expect(screen.getByText(/prepared within safe threshold with 21\.5 hrs remaining\./i)).toBeDefined();

    // Verify UI has no undefined or NaN
    const cardContent = screen.getByText("Method: Rule-Based Safety Engine").closest(".space-y-4");
    expect(cardContent.textContent).not.toContain("undefined%");
    expect(cardContent.textContent).not.toContain("undefined hrs");
    expect(cardContent.textContent).not.toContain("NaN");
  });

  it("safely normalizes legacy backend responses with obsolete field names", async () => {
    const legacyResponse = {
      safetyStatus: "REVIEW_REQUIRED",
      aiFreshnessScore: 84,
      aiConfidence: 80,
      remainingSafeHours: 3.5,
      remarks: "Expedite transfer to prevent danger zone temperature abuse.",
    };

    api.donations.analyzeAi.mockResolvedValue(legacyResponse);

    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add"]}>
          <Routes>
            <Route path="/donor/add" element={<AddDonationPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fillFormInputs();

    const assessBtn = screen.getByRole("button", { name: /assess food safety & freshness/i });
    fireEvent.click(assessBtn);

    expect(await screen.findByText("Status: REVIEW_REQUIRED")).toBeDefined();
    expect(screen.getByText("84%")).toBeDefined();
    expect(screen.getByText("80%")).toBeDefined();
    expect(screen.getByText("3.5 hrs")).toBeDefined();
    expect(screen.getByText(/expedite transfer to prevent danger zone/i)).toBeDefined();
  });

  it("handles null confidence correctly without displaying '%' alone or 'null%'", async () => {
    const responseWithNullConfidence = {
      safetyStatus: "SAFE",
      freshnessScore: 88,
      confidenceScore: null,
      safeWindowHours: 12,
      recommendation: "Standard food safety guidelines apply.",
      assessmentType: "RULE_BASED_SAFETY_ENGINE",
    };

    api.donations.analyzeAi.mockResolvedValue(responseWithNullConfidence);

    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add"]}>
          <Routes>
            <Route path="/donor/add" element={<AddDonationPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fillFormInputs();

    const assessBtn = screen.getByRole("button", { name: /assess food safety & freshness/i });
    fireEvent.click(assessBtn);

    expect(await screen.findByText("Not applicable — rule-based assessment")).toBeDefined();
    expect(screen.queryByText(/^%$/)).toBeNull();
    expect(screen.queryByText("null%")).toBeNull();
  });

  it("displays 'Not available' when recommendation is missing or blank", async () => {
    const responseWithBlankRec = {
      safetyStatus: "SAFE",
      freshnessScore: 90,
      confidenceScore: null,
      safeWindowHours: 8,
      recommendation: "   ",
      assessmentType: "RULE_BASED_SAFETY_ENGINE",
    };

    api.donations.analyzeAi.mockResolvedValue(responseWithBlankRec);

    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add"]}>
          <Routes>
            <Route path="/donor/add" element={<AddDonationPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fillFormInputs();

    const assessBtn = screen.getByRole("button", { name: /assess food safety & freshness/i });
    fireEvent.click(assessBtn);

    expect(await screen.findByText("Not available")).toBeDefined();
  });

  it("displays inline error banner when the analysis API fails without throwing an alert", async () => {
    api.donations.analyzeAi.mockRejectedValue(new Error("Core safety service connection timeout"));

    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add"]}>
          <Routes>
            <Route path="/donor/add" element={<AddDonationPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fillFormInputs();

    const assessBtn = screen.getByRole("button", { name: /assess food safety & freshness/i });
    fireEvent.click(assessBtn);

    expect(await screen.findByText(/core safety service connection timeout/i)).toBeDefined();
  });

  it("displays genuine vision assessment label when assessmentType is VISION_MODEL", async () => {
    const visionResponse = {
      safetyStatus: "SAFE",
      freshnessScore: 96,
      confidenceScore: 94,
      safeWindowHours: 18,
      estimatedSafeUntil: "2026-09-21T06:00:00Z",
      recommendation: "Computer vision confirmed wholesome texture and absence of discoloration.",
      assessmentType: "VISION_MODEL",
      modelVersion: "FB-FOOD-VISION-v2.0",
      reasons: ["Visual texture verified wholesome", "Zero discoloration detected"],
    };

    api.donations.analyzeAi.mockResolvedValue(visionResponse);

    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add"]}>
          <Routes>
            <Route path="/donor/add" element={<AddDonationPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fillFormInputs();

    const assessBtn = screen.getByRole("button", { name: /assess food safety & freshness/i });
    fireEvent.click(assessBtn);

    expect(await screen.findByText("Method: Vision Model Assessment")).toBeDefined();
    expect(screen.getByText("94%")).toBeDefined();
    expect(screen.getByText(/computer vision confirmed wholesome texture/i)).toBeDefined();
  });

  it("never renders NaN or undefined when backend numerical values are missing or invalid", async () => {
    const invalidNumbersResponse = {
      safetyStatus: "UNSAFE",
      freshnessScore: null,
      confidenceScore: undefined,
      safeWindowHours: "invalid_number",
      recommendation: "Discard immediately.",
      assessmentType: "RULE_BASED_SAFETY_ENGINE",
    };

    api.donations.analyzeAi.mockResolvedValue(invalidNumbersResponse);

    const store = createTestStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/donor/add"]}>
          <Routes>
            <Route path="/donor/add" element={<AddDonationPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>
    );

    fillFormInputs();

    const assessBtn = screen.getByRole("button", { name: /assess food safety & freshness/i });
    fireEvent.click(assessBtn);

    await screen.findByText("Status: UNSAFE");

    const card = screen.getByText("Status: UNSAFE").closest(".space-y-4");
    expect(card.textContent).not.toContain("NaN");
    expect(card.textContent).not.toContain("undefined");
  });
});
