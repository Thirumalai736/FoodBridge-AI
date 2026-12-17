import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RegisterPage from "../pages/RegisterPage";
import NgoDashboard from "../pages/NgoDashboard";
import AdminNgoMonitoringSection from "../components/admin/AdminNgoMonitoringSection";
import { api } from "../services/api";

// Mock Redux store hooks
const mockDispatch = vi.fn();
let mockAuthState = {
  user: {
    id: 201,
    role: "NGO",
    ngoName: "Community Food Pantry",
    accountStatus: "ACTIVE",
    ngoVerificationStatus: "PENDING"
  }
};
let mockDonationsState = {
  availableDonations: [
    {
      id: 501,
      foodName: "Cooked Rice & Dal",
      category: "COOKED_FOOD",
      donorName: "Hotel Grand",
      quantityKg: 25.0,
      pickupAddress: "Bengaluru Central"
    }
  ],
  loading: false,
  error: null
};

vi.mock("../store", () => ({
  useAppSelector: (selector) => {
    const state = {
      auth: mockAuthState,
      donations: mockDonationsState
    };
    return selector(state);
  },
  useAppDispatch: () => mockDispatch,
  setAvailableDonations: vi.fn(),
  setLoading: vi.fn(),
  setError: vi.fn()
}));

// Mock API service
vi.mock("../services/api", () => ({
  api: {
    auth: {
      register: vi.fn(),
    },
    donations: {
      getAvailable: vi.fn().mockResolvedValue([]),
      getAll: vi.fn().mockResolvedValue([]),
    },
    pickups: {
      getAssigned: vi.fn().mockResolvedValue([]),
      claim: vi.fn(),
    },
    notifications: {
      getAll: vi.fn().mockResolvedValue([]),
    },
    volunteers: {
      getAvailable: vi.fn().mockResolvedValue([]),
    },
    admin: {
      getUsers: vi.fn().mockResolvedValue([]),
      getNgoReviewList: vi.fn().mockResolvedValue([]),
      getNgoReviewHistory: vi.fn().mockResolvedValue([]),
      updateNgoVerificationStatus: vi.fn().mockResolvedValue({ success: true }),
    },
  },
}));

// Mock interactive map picker
vi.mock("../components/RegistrationMapPicker", () => ({
  default: ({ onLocationConfirm }) => (
    <div data-testid="mock-map-picker">
      <button
        type="button"
        data-testid="mock-set-location"
        onClick={() =>
          onLocationConfirm({
            latitude: 12.9716,
            longitude: 77.5946,
            streetAddress: "123 Community St",
            area: "Central",
            city: "Bengaluru",
            district: "Bengaluru Urban",
            state: "Karnataka",
            country: "India",
            pincode: "560001",
            formattedAddress: "123 Community St, Bengaluru, Karnataka",
          })
        }
      >
        Set Location
      </button>
    </div>
  ),
}));

vi.mock("../components/volunteer/VolunteerSelfieModal", () => ({
  default: () => null,
}));

describe("FoodBridge NGO Registration & Verification Overhaul", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("1. removes mandatory local registry verification, 'Verify NGO' button, and government claims", () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    // Switch to NGO role
    fireEvent.click(screen.getByRole("button", { name: /NGO/i }));

    // Verify community welcoming header
    expect(screen.getByText("NGO Community Partner Registration")).toBeDefined();

    // Verify mandatory 'Verify NGO' button DOES NOT exist
    expect(screen.queryByRole("button", { name: /Verify NGO/i })).toBeNull();
    expect(screen.queryByText("FoodBridge Authorized NGO Registry & Details")).toBeNull();
    expect(screen.queryByText("NGO Government Registry & Details")).toBeNull();
    expect(screen.queryByText(/official government records/i)).toBeNull();

    // Verify registration number and certificate inputs are explicitly marked optional
    expect(screen.getAllByText(/Optional/i).length).toBeGreaterThanOrEqual(2);
  });

  it("2. allows an NGO to register immediately without registration number or certificate", async () => {
    api.auth.register.mockResolvedValueOnce({
      user: { id: 101, username: "communityngo", role: "NGO" },
      token: "mock-jwt-token",
      message: "Registration successful"
    });

    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /NGO/i }));

    // Fill common auth credentials
    fireEvent.change(screen.getByPlaceholderText("e.g. messmanager"), {
      target: { value: "communityngo" }
    });
    fireEvent.change(screen.getByPlaceholderText("name@organization.com"), {
      target: { value: "info@communitypantry.org" }
    });
    fireEvent.change(screen.getByPlaceholderText("Password"), {
      target: { value: "StrongP@ss123" }
    });

    // Fill NGO profile credentials
    fireEvent.change(screen.getByPlaceholderText("e.g. Helping Hands Foundation"), {
      target: { value: "Community Help Hub" }
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. Dr. Ramesh Patel"), {
      target: { value: "Anita Sharma" }
    });
    fireEvent.change(screen.getByPlaceholderText("e.g. 9876543210"), {
      target: { value: "9876543210" }
    });

    // Set interactive location
    fireEvent.click(screen.getByTestId("mock-set-location"));

    // Submit form (without filling optional registrationNumber or certificateUrl)
    const submitBtn = screen.getByRole("button", { name: /Sign Up As NGO/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(api.auth.register).toHaveBeenCalledTimes(1);
    });

    const callPayload = api.auth.register.mock.calls[0][0];
    expect(callPayload.role).toBe("NGO");
    expect(callPayload.email).toBe("info@communitypantry.org");
    expect(callPayload.details.registrationNumber).toBeNull();
    expect(callPayload.details.certificateUrl).toBeNull();
    expect(callPayload.details.ngoName).toBe("Community Help Hub");
  });

  it("3. displays Pending Verification badge and disables donation claiming for PENDING NGOs", () => {
    mockAuthState = {
      user: {
        id: 201,
        role: "NGO",
        ngoName: "Pending Community NGO",
        accountStatus: "ACTIVE",
        ngoVerificationStatus: "PENDING"
      }
    };

    render(
      <MemoryRouter>
        <NgoDashboard />
      </MemoryRouter>
    );

    // Verify Pending Verification badge is displayed
    expect(screen.getByText("Pending Verification")).toBeDefined();

    // Verify explanatory pending banner is displayed
    expect(screen.getByText("Pending Administrator Verification")).toBeDefined();
    expect(
      screen.getByText(/Your NGO account is currently in PENDING verification status/i)
    ).toBeDefined();

    // Verify Accept Donation button is disabled
    const acceptBtn = screen.getByRole("button", { name: /Accept Donation/i });
    expect(acceptBtn.hasAttribute("disabled")).toBe(true);
  });

  it("4. displays Verified NGO badge and enables donation claiming for VERIFIED NGOs", () => {
    mockAuthState = {
      user: {
        id: 202,
        role: "NGO",
        ngoName: "Verified Food NGO",
        accountStatus: "ACTIVE",
        ngoVerificationStatus: "VERIFIED"
      }
    };

    render(
      <MemoryRouter>
        <NgoDashboard />
      </MemoryRouter>
    );

    // Verify Verified NGO badge is displayed
    expect(screen.getByText("Verified NGO")).toBeDefined();

    // Verify Accept Donation button is enabled
    const acceptBtn = screen.getByRole("button", { name: /Accept Donation/i });
    expect(acceptBtn.hasAttribute("disabled")).toBe(false);
  });

  it("5. renders Admin NGO review directory with full metadata, certificate links, and action execution", async () => {
    const mockNgos = [
      {
        id: 301,
        ngoName: "Helping Hands Org",
        contactPerson: "Dr. Suresh",
        phone: "9876543210",
        email: "suresh@helpinghands.org",
        address: "77 Park Street, Bengaluru",
        registrationNumber: "NGO-10001",
        certificateUrl: "https://example.org/cert1.pdf",
        createdAt: "2026-09-01T10:00:00",
        accountStatus: "ACTIVE",
        ngoVerificationStatus: "PENDING",
        totalClaimed: 0,
        auditHistory: []
      }
    ];

    api.admin.getNgoReviewList.mockResolvedValueOnce(mockNgos);

    render(
      <AdminNgoMonitoringSection
        ngoData={{ ngos: mockNgos }}
        onRefresh={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Helping Hands Org")).toBeDefined();
    });

    expect(screen.getByText("NGO-10001")).toBeDefined();
    expect(screen.getByText("View Doc")).toBeDefined();

    // Open Review & Actions modal
    const reviewBtn = screen.getByRole("button", { name: /Review & Actions/i });
    fireEvent.click(reviewBtn);

    expect(screen.getByText("Admin NGO Review & Decision Console")).toBeDefined();
    expect(screen.getByText("Review History & Audit Trail")).toBeDefined();

    // Select VERIFY action
    const verifyActionBtn = screen.getByRole("button", { name: /Verify NGO/i });
    fireEvent.click(verifyActionBtn);

    // Enter audit reason
    const reasonInput = screen.getByPlaceholderText(/State the audit justification/i);
    fireEvent.change(reasonInput, {
      target: { value: "Verified valid state registration certificate" }
    });

    // Execute action
    const executeBtn = screen.getByRole("button", { name: /Execute VERIFY/i });
    fireEvent.click(executeBtn);

    await waitFor(() => {
      expect(api.admin.updateNgoVerificationStatus).toHaveBeenCalledWith(
        301,
        "VERIFY",
        "Verified valid state registration certificate"
      );
    });
  });
});
