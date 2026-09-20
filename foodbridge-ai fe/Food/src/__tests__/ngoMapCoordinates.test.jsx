import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import L from "leaflet";
import NgoMap, {
  normalizeCoordinates,
  isValidCoordinate,
  DEFAULT_FALLBACK_COORDS
} from "../components/NgoMap";

describe("NgoMap Coordinate Normalization & Leaflet Marker Safety", () => {
  let markerSpy;
  let mapSetViewSpy;

  beforeEach(() => {
    // Spy on Leaflet methods
    markerSpy = vi.spyOn(L, "marker");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe("Helper Functions", () => {
    it("exports the canonical fallback coordinates { lat: 12.9784, lng: 77.6408 }", () => {
      expect(DEFAULT_FALLBACK_COORDS).toEqual({ lat: 12.9784, lng: 77.6408 });
    });

    it("validates coordinate boundaries correctly with isValidCoordinate", () => {
      expect(isValidCoordinate(12.9784, 77.6408)).toBe(true);
      expect(isValidCoordinate(0, 0)).toBe(true);
      expect(isValidCoordinate(-90, -180)).toBe(true);
      expect(isValidCoordinate(90, 180)).toBe(true);

      // Out of bounds
      expect(isValidCoordinate(91, 77)).toBe(false);
      expect(isValidCoordinate(-91, 77)).toBe(false);
      expect(isValidCoordinate(12, 181)).toBe(false);
      expect(isValidCoordinate(12, -181)).toBe(false);

      // Non-finite / non-numbers
      expect(isValidCoordinate(NaN, 77)).toBe(false);
      expect(isValidCoordinate(12, Infinity)).toBe(false);
      expect(isValidCoordinate(undefined, 77)).toBe(false);
      expect(isValidCoordinate(null, 77)).toBe(false);
      expect(isValidCoordinate("12", "77")).toBe(false);
    });

    it("normalizes backend NGO format { latitude, longitude }", () => {
      const result = normalizeCoordinates({ latitude: 12.9716, longitude: 77.5946 });
      expect(result).toEqual({ lat: 12.9716, lng: 77.5946 });
    });

    it("normalizes legacy NGO format { lat, lon }", () => {
      const result = normalizeCoordinates({ lat: 13.0827, lon: 80.2707 });
      expect(result).toEqual({ lat: 13.0827, lng: 80.2707 });
    });

    it("normalizes alternate property names { lat, lng }", () => {
      const result = normalizeCoordinates({ lat: 11.0168, lng: 76.9558 });
      expect(result).toEqual({ lat: 11.0168, lng: 76.9558 });
    });

    it("converts valid numeric strings to numbers", () => {
      const result = normalizeCoordinates({ latitude: "12.9716", longitude: "77.5946" });
      expect(result).toEqual({ lat: 12.9716, lng: 77.5946 });
      expect(typeof result.lat).toBe("number");
      expect(typeof result.lng).toBe("number");
    });

    it("returns null for null, undefined, or empty objects", () => {
      expect(normalizeCoordinates(null)).toBeNull();
      expect(normalizeCoordinates(undefined)).toBeNull();
      expect(normalizeCoordinates({})).toBeNull();
    });

    it("returns null when coordinates are null or undefined", () => {
      expect(normalizeCoordinates({ latitude: null, longitude: null })).toBeNull();
      expect(normalizeCoordinates({ lat: undefined, lon: undefined })).toBeNull();
      expect(normalizeCoordinates({ latitude: 12.97, longitude: null })).toBeNull();
    });

    it("returns null for non-numeric or NaN coordinate values", () => {
      expect(normalizeCoordinates({ latitude: "not-a-number", longitude: "invalid" })).toBeNull();
      expect(normalizeCoordinates({ lat: NaN, lon: 77.59 })).toBeNull();
    });
  });

  describe("NgoMap Component Rendering", () => {
    it("renders without crashing when ngos array is empty or undefined", () => {
      const { container } = render(<NgoMap />);
      expect(container.querySelector("#osm-ngo-matching-map")).toBeTruthy();
    });

    it("renders without throwing 'Invalid LatLng object' when backend returns latitude and longitude", () => {
      const ngosFromBackend = [
        {
          id: 1,
          ngoName: "Akshaya Patra Foundation",
          latitude: 12.9716,
          longitude: 77.5946,
          isApproved: true,
          address: "Rajajinagar, Bengaluru",
          capacityKg: 500,
          contactPhone: "+91 9876543210"
        },
        {
          id: 2,
          ngoName: "Robin Hood Army Hub",
          latitude: 12.9279,
          longitude: 77.6271,
          isApproved: true,
          address: "Koramangala, Bengaluru",
          capacityKg: 250,
          contactPhone: "+91 9876543211"
        }
      ];

      expect(() => {
        render(
          <NgoMap
            ngos={ngosFromBackend}
            donorCoords={{ lat: 12.9784, lng: 77.6408 }}
            donorName="Test Donor"
          />
        );
      }).not.toThrow();

      // Check marker positions passed to L.marker: none should have undefined or NaN
      const markerCalls = markerSpy.mock.calls;
      expect(markerCalls.length).toBeGreaterThanOrEqual(2);
      markerCalls.forEach(([coords]) => {
        const [lat, lng] = coords;
        expect(Number.isFinite(lat)).toBe(true);
        expect(Number.isFinite(lng)).toBe(true);
        expect(lat).not.toBeUndefined();
        expect(lng).not.toBeUndefined();
      });
    });

    it("skips invalid NGO records without throwing any runtime error", () => {
      const mixedNgos = [
        {
          id: 1,
          ngoName: "Valid Shelter",
          latitude: 13.0827,
          longitude: 80.2707,
          isApproved: true
        },
        {
          id: 2,
          ngoName: "Missing Coords Shelter",
          isApproved: false
        },
        {
          id: 3,
          ngoName: "Null Coords Shelter",
          latitude: null,
          longitude: null,
          isApproved: true
        },
        {
          id: 4,
          ngoName: "NaN Coords Shelter",
          latitude: "invalid",
          longitude: "bad",
          isApproved: true
        }
      ];

      expect(() => {
        render(<NgoMap ngos={mixedNgos} donorCoords={null} />);
      }).not.toThrow();

      // Only the valid NGO (id: 1) should have a marker created
      const markerCalls = markerSpy.mock.calls;
      expect(markerCalls.length).toBe(1);
      expect(markerCalls[0][0]).toEqual([13.0827, 80.2707]);
    });

    it("safely falls back when donorCoords has invalid or undefined fields", () => {
      expect(() => {
        render(
          <NgoMap
            ngos={[]}
            donorCoords={{ lat: undefined, lng: undefined }}
          />
        );
      }).not.toThrow();

      // No donor marker should be created with invalid coords
      const markerCalls = markerSpy.mock.calls;
      expect(markerCalls.length).toBe(0);
    });

    it("renders donor marker when valid donorCoords are provided", () => {
      render(
        <NgoMap
          ngos={[]}
          donorCoords={{ latitude: 12.9784, longitude: 77.6408 }}
          donorName="My Warehouse"
        />
      );

      const markerCalls = markerSpy.mock.calls;
      expect(markerCalls.length).toBe(1);
      expect(markerCalls[0][0]).toEqual([12.9784, 77.6408]);
    });
  });
});
