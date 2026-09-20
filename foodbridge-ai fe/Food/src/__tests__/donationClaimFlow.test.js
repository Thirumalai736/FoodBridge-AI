import { describe, it, expect, vi, beforeEach } from "vitest";
import api from "../services/api";

describe("Donation Claim Flow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem("foodbridge_token", "mock-ngo-token");
    localStorage.setItem("foodbridge_user", JSON.stringify({ id: 10, role: "NGO", status: "ACTIVE" }));
  });

  it("successfully claims an available donation and updates status to NGO_ACCEPTED", async () => {
    const mockResponse = {
      id: 501,
      foodName: "Surplus Buffet Meals",
      status: "NGO_ACCEPTED",
      claimedNgoId: 10,
      claimedNgoName: "Care Food Bank"
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(mockResponse)
    });

    const result = await api.pickups.claim(501, 10, new Date().toISOString(), "Priority rescue");

    expect(fetchSpy).toHaveBeenCalled();
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toContain("/api/donations/501/status");
    expect(options.method).toBe("PATCH");
    expect(JSON.parse(options.body)).toEqual({
      status: "NGO_ACCEPTED",
      userId: 10,
      remarks: "Priority rescue"
    });
    expect(result.status).toBe("NGO_ACCEPTED");
  });

  it("handles 409 Conflict when a donation is claimed concurrently by another NGO", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: false,
      status: 409,
      text: async () => JSON.stringify({
        message: "Donation has already been claimed by another NGO or is no longer available"
      })
    });

    await expect(
      api.pickups.claim(501, 10, new Date().toISOString(), "Claim attempt")
    ).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining("already been claimed")
    });
  });
});