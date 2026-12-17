import { describe, it, expect, vi, beforeEach } from "vitest";
import api from "../services/api";

describe("Donation Claim Flow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem("foodbridge_token", "mock-ngo-token");
    localStorage.setItem(
      "foodbridge_user",
      JSON.stringify({
        id: 10,
        role: "NGO",
        status: "ACTIVE",
        ngoVerificationStatus: "VERIFIED"
      })
    );
  });

  it("successfully claims an available donation via canonical api.donations.claim", async () => {
    const scheduledTime = new Date(Date.now() + 3600 * 1000).toISOString();
    const mockResponse = {
      id: 501,
      foodName: "Surplus Buffet Meals",
      status: "VOLUNTEER_ASSIGNED",
      claimedNgoId: 10,
      claimedNgoName: "Care Food Bank",
      scheduledPickupTime: scheduledTime,
      routingNotes: "Priority rescue loading dock",
      assignmentStatus: "PENDING",
      volunteerName: "John Courier"
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(mockResponse)
    });

    const result = await api.donations.claim(501, {
      scheduledPickupTime: scheduledTime,
      routingNotes: "Priority rescue loading dock",
      remarks: "Priority rescue loading dock"
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toContain("/api/donations/501/claim");
    expect(options.method).toBe("POST");

    const sentBody = JSON.parse(options.body);
    expect(sentBody.scheduledPickupTime).toBe(scheduledTime);
    expect(sentBody.routingNotes).toBe("Priority rescue loading dock");
    expect(sentBody.remarks).toBe("Priority rescue loading dock");
    // Ensure no ngoId or userId is sent or trusted from client request body
    expect(sentBody.ngoId).toBeUndefined();
    expect(sentBody.userId).toBeUndefined();

    expect(result.status).toBe("VOLUNTEER_ASSIGNED");
    expect(result.volunteerName).toBe("John Courier");
  });

  it("api.pickups.claim delegates to POST /api/donations/{id}/claim without trusting ngoId", async () => {
    const scheduledTime = new Date(Date.now() + 3600 * 1000).toISOString();
    const mockResponse = {
      id: 501,
      status: "VOLUNTEER_ASSIGNMENT_PENDING",
      scheduledPickupTime: scheduledTime,
      routingNotes: "Rear dock"
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(mockResponse)
    });

    // Calling legacy or new signature
    const result = await api.pickups.claim(501, {
      scheduledPickupTime: scheduledTime,
      routingNotes: "Rear dock"
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toContain("/api/donations/501/claim");
    expect(options.method).toBe("POST");

    const sentBody = JSON.parse(options.body);
    expect(sentBody.scheduledPickupTime).toBe(scheduledTime);
    expect(sentBody.routingNotes).toBe("Rear dock");
    expect(sentBody.ngoId).toBeUndefined();
    expect(sentBody.userId).toBeUndefined();
    expect(result.status).toBe("VOLUNTEER_ASSIGNMENT_PENDING");
  });

  it("handles 403 Forbidden when a pending NGO attempts to claim", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: async () =>
        JSON.stringify({
          message: "Forbidden: Only VERIFIED NGOs are authorized to claim donations. Current status: PENDING"
        })
    });

    await expect(
      api.donations.claim(501, {
        scheduledPickupTime: new Date(Date.now() + 3600 * 1000).toISOString(),
        routingNotes: "Pending attempt"
      })
    ).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining("Only VERIFIED NGOs")
    });
  });

  it("handles 409 Conflict when a donation is claimed concurrently by another NGO", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 409,
      text: async () =>
        JSON.stringify({
          message: "Donation has already been claimed by another NGO or is no longer available"
        })
    });

    await expect(
      api.donations.claim(501, {
        scheduledPickupTime: new Date(Date.now() + 3600 * 1000).toISOString(),
        routingNotes: "Concurrent claim attempt"
      })
    ).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining("already been claimed")
    });
  });
});