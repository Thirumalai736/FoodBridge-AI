import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import VolunteerTaskMatching from "../components/volunteer/VolunteerTaskMatching";
import { api } from "../services/api";

vi.mock("../services/api", () => ({
  api: {
    volunteerAssignments: {
      getMyOffers: vi.fn(),
      accept: vi.fn(),
      reject: vi.fn()
    }
  }
}));

describe("VolunteerTaskMatching Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders empty state truthfully when volunteer has no offers", async () => {
    api.volunteerAssignments.getMyOffers.mockResolvedValue([]);

    render(
      <VolunteerTaskMatching
        user={{ id: 20, profileId: 20, role: "VOLUNTEER" }}
        availableDonations={[]}
        onSelfAssignSuccess={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("No Active Offers Assigned")).toBeDefined();
    });

    expect(
      screen.getByText(/No pickup requests are currently assigned to you/i)
    ).toBeDefined();
    expect(screen.queryByText(/Available Logistics Missions/i)).toBeNull();
  });

  it("renders real offer cards matching VolunteerOfferDTO", async () => {
    const mockOffer = {
      assignmentId: "1790016341110019",
      donationId: "1790012613449001",
      status: "OFFERED",
      foodName: "Fresh Veg Meals",
      foodCategory: "VEG_MEALS",
      quantity: 25,
      quantityUnit: "kg",
      donorName: "Grand Palace Hotel",
      donorAddress: "123 Main Road, Coimbatore",
      ngoName: "Helping Hands NGO",
      ngoAddress: "456 Central Ave, Coimbatore",
      distanceKm: 4.2,
      estimatedRideMinutes: 14,
      scheduledPickupTime: "2026-09-22T10:30:00.000Z"
    };

    api.volunteerAssignments.getMyOffers.mockResolvedValue([mockOffer]);

    render(
      <VolunteerTaskMatching
        user={{ id: 20, profileId: 20, role: "VOLUNTEER" }}
        availableDonations={[]}
        onSelfAssignSuccess={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Assignment #1790016341110019")).toBeDefined();
    });

    expect(screen.getByText("Lot #1790012613449001")).toBeDefined();
    expect(screen.getByText("Rescue: Fresh Veg Meals")).toBeDefined();
    expect(screen.getByText(/Grand Palace Hotel/i)).toBeDefined();
    expect(screen.getByText(/Helping Hands NGO/i)).toBeDefined();
    expect(screen.getByText(/4.2 km away/i)).toBeDefined();
    expect(screen.getByText(/Accept Mission/i)).toBeDefined();
    expect(screen.getByText(/Decline/i)).toBeDefined();
  });

  it("accepts mission using assignmentId when Accept Mission is clicked", async () => {
    const mockOffer = {
      assignmentId: "998877",
      donationId: "554433",
      status: "PENDING",
      foodName: "Breakfast Combo",
      donorName: "City Bakery",
      ngoName: "Care Shelter"
    };

    api.volunteerAssignments.getMyOffers.mockResolvedValue([mockOffer]);
    api.volunteerAssignments.accept.mockResolvedValue({ id: 998877, status: "ACCEPTED" });

    const onSelfAssignSuccess = vi.fn();

    render(
      <VolunteerTaskMatching
        user={{ id: 20, profileId: 20, role: "VOLUNTEER" }}
        availableDonations={[]}
        onSelfAssignSuccess={onSelfAssignSuccess}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Assignment #998877")).toBeDefined();
    });

    const acceptButton = screen.getByText(/Accept Mission/i);
    fireEvent.click(acceptButton);

    await waitFor(() => {
      expect(api.volunteerAssignments.accept).toHaveBeenCalledWith("998877");
      expect(onSelfAssignSuccess).toHaveBeenCalled();
    });
  });

  it("declines mission using assignmentId when Decline is clicked", async () => {
    const mockOffer = {
      assignmentId: "998877",
      donationId: "554433",
      status: "PENDING",
      foodName: "Breakfast Combo"
    };

    api.volunteerAssignments.getMyOffers.mockResolvedValue([mockOffer]);
    api.volunteerAssignments.reject.mockResolvedValue({ id: 998877, status: "REJECTED" });

    const onSelfAssignSuccess = vi.fn();

    render(
      <VolunteerTaskMatching
        user={{ id: 20, profileId: 20, role: "VOLUNTEER" }}
        availableDonations={[]}
        onSelfAssignSuccess={onSelfAssignSuccess}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Assignment #998877")).toBeDefined();
    });

    const declineButton = screen.getByText(/Decline/i);
    fireEvent.click(declineButton);

    await waitFor(() => {
      expect(api.volunteerAssignments.reject).toHaveBeenCalledWith("998877");
      expect(onSelfAssignSuccess).toHaveBeenCalled();
    });
  });
});
