import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Search, Navigation, AlertCircle, RefreshCw } from "lucide-react";
import { APIProvider, Map, AdvancedMarker, Pin, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
const GOOGLE_MAPS_KEY =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_MAPS_API_KEY) ||
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_MAPS_PLATFORM_KEY) ||
  (typeof process !== "undefined" && process.env?.GOOGLE_MAPS_PLATFORM_KEY) ||
  (typeof globalThis !== "undefined" && globalThis.GOOGLE_MAPS_PLATFORM_KEY) ||
  "";
const hasValidKey = Boolean(GOOGLE_MAPS_KEY) && GOOGLE_MAPS_KEY !== "YOUR_API_KEY" && GOOGLE_MAPS_KEY.trim() !== "";
function parseGoogleAddress(components, lat, lng, formattedAddress) {
  let streetNumber = "";
  let route = "";
  let area = "";
  let city = "";
  let district = "";
  let state = "";
  let country = "";
  let pincode = "";
  components.forEach((comp) => {
    const types = comp.types;
    if (types.includes("street_number")) {
      streetNumber = comp.long_name;
    } else if (types.includes("route")) {
      route = comp.long_name;
    } else if (types.includes("sublocality_level_1") || types.includes("sublocality") || types.includes("neighborhood") || types.includes("suburb")) {
      if (!area) area = comp.long_name;
    } else if (types.includes("locality")) {
      city = comp.long_name;
    } else if (types.includes("administrative_area_level_2")) {
      district = comp.long_name;
    } else if (types.includes("administrative_area_level_1")) {
      state = comp.long_name;
    } else if (types.includes("country")) {
      country = comp.long_name;
    } else if (types.includes("postal_code")) {
      pincode = comp.long_name;
    }
  });
  const streetParts = [streetNumber, route].filter(Boolean);
  const streetAddress = streetParts.length > 0 ? streetParts.join(", ") : area || "Selected Location";
  return {
    latitude: lat,
    longitude: lng,
    streetAddress,
    area: area || city,
    city: city || district || "Coimbatore",
    district: district || city || "Coimbatore",
    state: state || "Tamil Nadu",
    country: country || "India",
    pincode,
    formattedAddress
  };
}
export default function RegistrationMapPicker({
  onLocationConfirm,
  onLocationReset,
  initialFields = null
}) {
  const [mapEngine, setMapEngine] = useState(hasValidKey ? "google" : "osm");
  useEffect(() => {
    const originalAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      console.warn("Google Maps authentication failure detected. Auto-switching to OpenStreetMap.");
      setMapEngine("osm");
      if (originalAuthFailure) {
        originalAuthFailure();
      }
    };
    const originalConsoleError = console.error;
    console.error = (...args) => {
      const msg = args.map((arg) => String(arg)).join(" ");
      if (msg.includes("billing") || msg.includes("Billing") || msg.includes("Geocoding Service") || msg.includes("ApiNotActivatedMapError") || msg.includes("Google Maps JavaScript API error") || msg.includes("enable Billing") || msg.includes("gmp-get-started")) {
        console.warn("Google Maps API error or missing billing detected. Auto-switching to OpenStreetMap fallback.");
        setMapEngine("osm");
        return;
      }
      originalConsoleError.apply(console, args);
    };
    const originalConsoleWarn = console.warn;
    console.warn = (...args) => {
      const msg = args.map((arg) => String(arg)).join(" ");
      if (msg.includes("billing") || msg.includes("Billing") || msg.includes("Geocoding Service") || msg.includes("ApiNotActivatedMapError") || msg.includes("enable Billing") || msg.includes("gmp-get-started")) {
        setMapEngine("osm");
        return;
      }
      originalConsoleWarn.apply(console, args);
    };
    return () => {
      window.gm_authFailure = originalAuthFailure;
      console.error = originalConsoleError;
      console.warn = originalConsoleWarn;
    };
  }, []);
  return <div className="space-y-4" id="registration-map-picker-container">
      {import.meta.env?.DEV && (
        <div className="flex items-center justify-between text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-200/60 font-sans">
          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <span className={`w-2 h-2 rounded-full ${mapEngine === "google" ? "bg-emerald-500 animate-pulse" : "bg-blue-500"}`} />
            <span>Map Engine: <strong className="capitalize">{mapEngine === "google" ? "Google Maps" : "OpenStreetMap"}</strong></span>
          </div>
          {hasValidKey && <button
            type="button"
            onClick={() => setMapEngine((prev) => prev === "google" ? "osm" : "google")}
            className="text-[10px] text-primary hover:underline font-extrabold uppercase tracking-wider cursor-pointer"
          >
            Switch to {mapEngine === "google" ? "OSM" : "Google"}
          </button>}
        </div>
      )}

      {mapEngine === "google" && hasValidKey ? <APIProvider apiKey={GOOGLE_MAPS_KEY} version="weekly">
          <GoogleMapPickerInner
            onLocationConfirm={onLocationConfirm}
            onLocationReset={onLocationReset}
            initialFields={initialFields}
            onGoogleFailure={() => setMapEngine("osm")}
          />
        </APIProvider> : <OSMMapPickerInner
          onLocationConfirm={onLocationConfirm}
          onLocationReset={onLocationReset}
          initialFields={initialFields}
          googleFallbackMsg={!hasValidKey && import.meta.env?.DEV ? "Google Maps API key not set. Running in OpenStreetMap fallback mode." : void 0}
        />}
    </div>;
}
function GoogleMapPickerInner({
  onLocationConfirm,
  onLocationReset,
  initialFields = null,
  onGoogleFailure
}) {
  const map = useMap();
  const placesLib = useMapsLibrary("places");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLocating, setIsLocating] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [error, setError] = useState(null);
  const [markerCoords, setMarkerCoords] = useState({
    lat: 11.0168,
    lng: 76.9558
  });
  const [addressDetails, setAddressDetails] = useState({});
  const [isConfirmed, setIsConfirmed] = useState(false);
  const autocompleteInputRef = useRef(null);
  const [autocomplete, setAutocomplete] = useState(null);
  useEffect(() => {
    if (initialFields) {
      setMarkerCoords({ lat: initialFields.latitude, lng: initialFields.longitude });
      setAddressDetails(initialFields);
      setSearchQuery(initialFields.formattedAddress);
      setIsConfirmed(true);
    }
  }, [initialFields]);
  useEffect(() => {
    if (!placesLib || !autocompleteInputRef.current) return;
    const instance = new placesLib.Autocomplete(autocompleteInputRef.current, {
      fields: ["geometry", "formatted_address", "address_components", "name"]
    });
    setAutocomplete(instance);
  }, [placesLib]);
  useEffect(() => {
    if (!autocomplete) return;
    const listener = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      if (place.geometry && place.geometry.location) {
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        const formattedAddress = place.formatted_address || place.name || "";
        const addressComponents = place.address_components || [];
        const fields = parseGoogleAddress(addressComponents, lat, lng, formattedAddress);
        setAddressDetails(fields);
        setMarkerCoords({ lat, lng });
        setSearchQuery(formattedAddress);
        setError(null);
        if (map) {
          map.setCenter({ lat, lng });
          map.setZoom(16);
        }
      }
    });
    return () => {
      if (typeof window !== "undefined" && window.google?.maps?.event && listener) {
        try {
          window.google.maps.event.removeListener(listener);
        } catch (e) {
          console.warn("Error cleaning up place autocomplete listener:", e);
        }
      }
    };
  }, [autocomplete, map]);
  const performReverseGeocode = (lat, lng) => {
    setIsReverseGeocoding(true);
    setError(null);
    try {
      if (typeof window === "undefined" || !window.google?.maps?.Geocoder) {
        throw new Error("Google Maps Geocoder is not loaded yet.");
      }
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        setIsReverseGeocoding(false);
        if (status === "OK" && results?.[0]) {
          const result = results[0];
          const fields = parseGoogleAddress(
            result.address_components,
            lat,
            lng,
            result.formatted_address
          );
          setAddressDetails(fields);
          setSearchQuery(result.formatted_address);
        } else {
          console.warn("Google Reverse geocoding failed with status:", status);
          if (status === "REQUEST_DENIED" || status === "OVER_QUERY_LIMIT" || status === "UNKNOWN_ERROR" || status === "ERROR") {
            setError("Google Geocoding service is unavailable (billing, restriction, or quota issue). Switching to OpenStreetMap fallback mode...");
            setTimeout(() => {
              onGoogleFailure?.();
            }, 1e3);
          } else {
            setError("Unable to resolve precise address for coordinates. You can still confirm and proceed.");
          }
        }
      });
    } catch (e) {
      console.warn("Failed to invoke Google Geocoder:", e);
      setIsReverseGeocoding(false);
      setError("Google Geocoding service error. Switching to OpenStreetMap fallback mode...");
      setTimeout(() => {
        onGoogleFailure?.();
      }, 1e3);
    }
  };
  useEffect(() => {
    if (map && !initialFields && !addressDetails.formattedAddress) {
      performReverseGeocode(markerCoords.lat, markerCoords.lng);
    }
  }, [map]);
  const handleGPSLocation = () => {
    setIsLocating(true);
    setError(null);
    if (!navigator.geolocation) {
      setError("HTML5 Geolocation is not supported by your browser.");
      setIsLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setMarkerCoords({ lat, lng });
        if (map) {
          map.setCenter({ lat, lng });
          map.setZoom(16);
        }
        performReverseGeocode(lat, lng);
        setIsLocating(false);
      },
      (err) => {
        console.warn("GPS Permission Denied / Error:", err);
        setError("Location permission denied or GPS unavailable. Please type your address in the search box.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8e3 }
    );
  };
  const handleConfirm = () => {
    if (!addressDetails.formattedAddress) {
      const fallback = {
        latitude: markerCoords.lat,
        longitude: markerCoords.lng,
        streetAddress: addressDetails.streetAddress || "Selected Pinpoint",
        area: addressDetails.area || "Surplus Zone",
        city: addressDetails.city || "Coimbatore",
        district: addressDetails.district || "Coimbatore",
        state: addressDetails.state || "Tamil Nadu",
        country: addressDetails.country || "India",
        pincode: addressDetails.pincode || "",
        formattedAddress: `${addressDetails.streetAddress || "Selected Location"}, ${addressDetails.city || "Coimbatore"}`
      };
      setAddressDetails(fallback);
      onLocationConfirm(fallback);
    } else {
      onLocationConfirm(addressDetails);
    }
    setIsConfirmed(true);
  };
  const handleChangeLocation = () => {
    setIsConfirmed(false);
    onLocationReset();
  };
  return <div className="space-y-4">
      {!isConfirmed ? <div className="space-y-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-3xs font-sans">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">📍</span>
              Select Location (Google Maps)
            </span>
            <button
    type="button"
    onClick={handleGPSLocation}
    disabled={isLocating}
    className="px-3.5 py-2 rounded-xl text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/50 hover:bg-emerald-100 transition-all inline-flex items-center gap-1 cursor-pointer self-start shadow-3xs"
  >
              <Navigation className={`w-3.5 h-3.5 ${isLocating ? "animate-spin text-emerald-500" : ""}`} />
              {isLocating ? "Detecting GPS..." : "\u{1F4CD} Use Current Location"}
            </button>
          </div>

          {
    /* Autocomplete Search input */
  }
          <div className="relative">
            <input
    ref={autocompleteInputRef}
    type="text"
    placeholder="Search address, hotel, school, landmark, NGO..."
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white transition-all text-slate-850 font-semibold"
  />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </div>

          {error && <div className="p-3 bg-rose-50 border border-rose-100 text-rose-800 text-xs rounded-xl font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>}

          {
    /* Map canvas */
  }
          <div className="relative rounded-xl overflow-hidden border border-slate-150 h-[240px] sm:h-[300px] w-full bg-slate-50">
            <Map
    defaultCenter={markerCoords}
    defaultZoom={15}
    center={markerCoords}
    mapId="DEMO_MAP_ID"
    onClick={(e) => {
      let lat = null;
      let lng = null;
      if (e.detail?.latLng) {
        lat = e.detail.latLng.lat;
        lng = e.detail.latLng.lng;
      } else if (e.latLng) {
        lat = e.latLng.lat();
        lng = e.latLng.lng();
      }
      if (lat !== null && lng !== null) {
        setMarkerCoords({ lat, lng });
        performReverseGeocode(lat, lng);
      }
    }}
    internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
    style={{ width: "100%", height: "100%" }}
    gestureHandling="greedy"
    disableDefaultUI={true}
  >
              <AdvancedMarker
    position={markerCoords}
    draggable={true}
    onDragEnd={(e) => {
      const latLng = e.latLng;
      if (latLng) {
        const lat = latLng.lat();
        const lng = latLng.lng();
        setMarkerCoords({ lat, lng });
        performReverseGeocode(lat, lng);
      }
    }}
  >
                <Pin background="#059669" glyphColor="#fff" />
              </AdvancedMarker>
            </Map>

            {isReverseGeocoding && <div className="absolute inset-0 bg-white/70 backdrop-blur-3xs z-50 flex items-center justify-center">
                <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 text-[10px] font-mono tracking-wider uppercase font-bold flex items-center gap-2 shadow-lg">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  Reverse Geocoding Coordinates...
                </div>
              </div>}
          </div>

          {
    /* Live geocoded address preview */
  }
          {addressDetails.formattedAddress && <div className="p-3 bg-slate-50/70 border border-slate-150 rounded-xl text-[11px] space-y-1 text-slate-600 font-sans">
              <div className="font-extrabold text-slate-850 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Pinpoint Address Preview:</span>
              </div>
              <p className="line-clamp-2 text-slate-500 font-semibold">{addressDetails.formattedAddress}</p>
              <div className="flex gap-4 font-mono text-[9px] pt-1 text-slate-400">
                <span>LAT: {markerCoords.lat.toFixed(5)}</span>
                <span>LON: {markerCoords.lng.toFixed(5)}</span>
              </div>
            </div>}

          <button
    type="button"
    onClick={handleConfirm}
    className="w-full bg-emerald-600 hover:bg-emerald-750 text-white py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer text-center shadow-3xs"
  >
            Confirm Location
          </button>
        </div> : (
    /* Selected Location Display Block */
    <div className="bg-emerald-50/20 border border-emerald-150 rounded-2xl p-5 space-y-4 animate-scale-up" id="confirmed-address-display">
          <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-850 flex items-center gap-1.5">
              <span className="p-1 rounded-lg bg-emerald-100 text-emerald-700">✓</span>
              📍 Selected Address
            </span>
            <button
      type="button"
      onClick={handleChangeLocation}
      className="px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
    >
              Change Location
            </button>
          </div>

          <div className="space-y-3 font-sans">
            <div className="text-sm font-black text-slate-900 leading-snug">
              {addressDetails.city || "Coimbatore"},<br />
              {addressDetails.state || "Tamil Nadu"},<br />
              {addressDetails.country || "India"}
            </div>

            {addressDetails.formattedAddress && <p className="text-xs text-slate-500 font-medium">
                <strong className="text-slate-700">Address:</strong> {addressDetails.formattedAddress}
              </p>}

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Latitude</span>
                <p className="text-xs font-mono font-bold text-slate-800">{markerCoords.lat.toFixed(5)}</p>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Longitude</span>
                <p className="text-xs font-mono font-bold text-slate-800">{markerCoords.lng.toFixed(5)}</p>
              </div>
            </div>
          </div>
        </div>
  )}
    </div>;
}
function OSMMapPickerInner({
  onLocationConfirm,
  onLocationReset,
  initialFields = null,
  googleFallbackMsg
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [error, setError] = useState(null);
  const [markerCoords, setMarkerCoords] = useState({
    lat: 11.0168,
    lng: 76.9558
  });
  const [addressDetails, setAddressDetails] = useState({});
  const [isConfirmed, setIsConfirmed] = useState(false);
  const mapContainerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const leafletMarkerRef = useRef(null);
  useEffect(() => {
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
  }, []);
  useEffect(() => {
    if (initialFields) {
      setMarkerCoords({ lat: initialFields.latitude, lng: initialFields.longitude });
      setAddressDetails(initialFields);
      setSearchQuery(initialFields.formattedAddress);
      setIsConfirmed(true);
    }
  }, [initialFields]);
  const reverseGeocodeOSM = async (lat, lng, updateDetailsOnly = false) => {
    setIsReverseGeocoding(true);
    setError(null);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            "Accept-Language": "en"
          }
        }
      );
      if (!response.ok) throw new Error("OSM Geocoding service error.");
      const data = await response.json();
      if (data && data.address) {
        const addr = data.address;
        const streetAddress = [
          addr.house_number,
          addr.road,
          addr.pedestrian,
          addr.suburb
        ].filter(Boolean).join(", ") || data.display_name.split(",").slice(0, 2).join(",");
        const area = addr.neighbourhood || addr.suburb || addr.residential || addr.quarter || "";
        const city = addr.city || addr.town || addr.village || addr.municipality || "";
        const district = addr.county || addr.state_district || city || "";
        const state = addr.state || "";
        const country = addr.country || "";
        const pincode = addr.postcode || "";
        const fields = {
          latitude: lat,
          longitude: lng,
          streetAddress,
          area,
          city,
          district,
          state,
          country,
          pincode,
          formattedAddress: data.display_name
        };
        setAddressDetails(fields);
        setSearchQuery(data.display_name);
        if (!updateDetailsOnly) {
          setMarkerCoords({ lat, lng });
        }
      } else {
        throw new Error("No address found for these coordinates.");
      }
    } catch (err) {
      console.warn("OSM Reverse Geocoding failed:", err);
      setError("Unable to resolve coordinates to address. You can still confirm pinpoint.");
    } finally {
      setIsReverseGeocoding(false);
    }
  };
  const searchAddressOSM = async (query) => {
    if (!query.trim()) return;
    setIsSearching(true);
    setError(null);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&addressdetails=1`,
        {
          headers: {
            "Accept-Language": "en"
          }
        }
      );
      if (!response.ok) throw new Error("Nominatim service failure.");
      const results = await response.json();
      if (results && results.length > 0) {
        const result = results[0];
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);
        const addr = result.address;
        const streetAddress = [
          addr.house_number,
          addr.road,
          addr.pedestrian,
          addr.suburb
        ].filter(Boolean).join(", ") || result.display_name.split(",").slice(0, 2).join(",");
        const area = addr.neighbourhood || addr.suburb || addr.residential || addr.quarter || "";
        const city = addr.city || addr.town || addr.village || addr.municipality || "";
        const district = addr.county || addr.state_district || city || "";
        const state = addr.state || "";
        const country = addr.country || "";
        const pincode = addr.postcode || "";
        const fields = {
          latitude: lat,
          longitude: lng,
          streetAddress,
          area,
          city,
          district,
          state,
          country,
          pincode,
          formattedAddress: result.display_name
        };
        setAddressDetails(fields);
        setMarkerCoords({ lat, lng });
        setSearchQuery(result.display_name);
        if (leafletMapRef.current) {
          leafletMapRef.current.setView([lat, lng], 15);
        }
        if (leafletMarkerRef.current) {
          leafletMarkerRef.current.setLatLng([lat, lng]);
        }
      } else {
        setError("Location search returned no results. Please type more generic location name.");
      }
    } catch (err) {
      console.error("OSM forward geocode failed:", err);
      setError("Location search service is currently offline. Please adjust pin manually.");
    } finally {
      setIsSearching(false);
    }
  };
  const handleGPSLocationOSM = () => {
    setIsLocating(true);
    setError(null);
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      setIsLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setMarkerCoords({ lat, lng });
        reverseGeocodeOSM(lat, lng);
        if (leafletMapRef.current) {
          leafletMapRef.current.setView([lat, lng], 15);
        }
        if (leafletMarkerRef.current) {
          leafletMarkerRef.current.setLatLng([lat, lng]);
        }
        setIsLocating(false);
      },
      (err) => {
        console.warn("OSM GPS error:", err);
        setError("GPS Coordinates unavailable or permission denied. Please search manually.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8e3 }
    );
  };
  useEffect(() => {
    if (isConfirmed || !mapContainerRef.current) return;
    if (leafletMapRef.current) {
      leafletMapRef.current.remove();
      leafletMapRef.current = null;
    }
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false
    }).setView([markerCoords.lat, markerCoords.lng], 13);
    leafletMapRef.current = map;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);
    const customIcon = L.divIcon({
      html: `
        <div class="flex items-center justify-center rounded-full bg-blue-600 text-white shadow-lg border-2 border-white animate-pulse" 
             style="width: 32px; height: 32px;">
          <span style="font-size: 16px; font-weight: bold;">\u{1F4CD}</span>
        </div>
      `,
      className: "custom-picker-marker",
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });
    const marker = L.marker([markerCoords.lat, markerCoords.lng], {
      icon: customIcon,
      draggable: true
    }).addTo(map);
    leafletMarkerRef.current = marker;
    reverseGeocodeOSM(markerCoords.lat, markerCoords.lng, true);
    map.on("click", (e) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      setMarkerCoords({ lat, lng });
      reverseGeocodeOSM(lat, lng);
    });
    marker.on("dragend", () => {
      const position = marker.getLatLng();
      setMarkerCoords({ lat: position.lat, lng: position.lng });
      reverseGeocodeOSM(position.lat, position.lng);
    });
    setTimeout(() => {
      if (leafletMapRef.current) {
        leafletMapRef.current.invalidateSize();
      }
    }, 200);
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
        leafletMarkerRef.current = null;
      }
    };
  }, [isConfirmed]);
  const handleConfirm = () => {
    if (!addressDetails.formattedAddress) {
      const fallback = {
        latitude: markerCoords.lat,
        longitude: markerCoords.lng,
        streetAddress: addressDetails.streetAddress || "Selected Pinpoint",
        area: addressDetails.area || "Surplus Zone",
        city: addressDetails.city || "Coimbatore",
        district: addressDetails.district || "Coimbatore",
        state: addressDetails.state || "Tamil Nadu",
        country: addressDetails.country || "India",
        pincode: addressDetails.pincode || "",
        formattedAddress: `${addressDetails.streetAddress || "Selected Location"}, ${addressDetails.city || "Coimbatore"}`
      };
      setAddressDetails(fallback);
      onLocationConfirm(fallback);
    } else {
      onLocationConfirm(addressDetails);
    }
    setIsConfirmed(true);
  };
  const handleChangeLocation = () => {
    setIsConfirmed(false);
    onLocationReset();
  };
  return <div className="space-y-4">
      {googleFallbackMsg && !isConfirmed && <div className="p-3 bg-blue-50/50 border border-blue-100 text-[10.5px] text-blue-800 rounded-xl font-medium flex items-center gap-2 font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" />
          <span>{googleFallbackMsg}</span>
        </div>}

      {!isConfirmed ? <div className="space-y-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-3xs font-sans">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">📍</span>
              Select Location (OSM Fallback)
            </span>
            <button
    type="button"
    onClick={handleGPSLocationOSM}
    disabled={isLocating}
    className="px-3.5 py-2 rounded-xl text-[10px] font-extrabold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/50 hover:bg-blue-100 transition-all inline-flex items-center gap-1 cursor-pointer self-start shadow-3xs"
  >
              <Navigation className={`w-3.5 h-3.5 ${isLocating ? "animate-spin text-blue-500" : ""}`} />
              {isLocating ? "Detecting GPS..." : "\u{1F4CD} Use Current Location"}
            </button>
          </div>

          {
    /* OSM Address Search input */
  }
          <div className="flex gap-2">
            <div className="relative flex-grow">
              <input
    type="text"
    placeholder="Search Location... (e.g., Anna Nagar Chennai)"
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
    onKeyDown={(e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        searchAddressOSM(searchQuery);
      }
    }}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-slate-800 font-semibold"
  />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
    type="button"
    onClick={() => searchAddressOSM(searchQuery)}
    disabled={isSearching}
    className="bg-slate-900 hover:bg-slate-850 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shrink-0 transition-all cursor-pointer"
  >
              {isSearching ? "Searching..." : "Search"}
            </button>
          </div>

          {error && <div className="p-2.5 bg-rose-50 border border-rose-100 text-rose-800 text-[10.5px] rounded-lg font-medium flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>}

          {
    /* Map canvas */
  }
          <div className="relative rounded-xl overflow-hidden border border-slate-150 h-[240px] sm:h-[300px] w-full bg-slate-50">
            <div ref={mapContainerRef} className="w-full h-full" id="map-picker-canvas" />
            
            {isReverseGeocoding && <div className="absolute inset-0 bg-white/70 backdrop-blur-3xs z-50 flex items-center justify-center">
                <div className="bg-slate-900 text-white rounded-xl px-4 py-2.5 text-[10px] font-mono tracking-wider uppercase font-bold flex items-center gap-2 shadow-lg">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                  Resolving Geocode Coordinates...
                </div>
              </div>}
          </div>

          {
    /* Live geocoded address preview */
  }
          {addressDetails.formattedAddress && <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl text-[11px] space-y-1 text-slate-600 font-sans">
              <div className="font-extrabold text-slate-850">📍 Pinpoint Address preview:</div>
              <p className="line-clamp-2 text-slate-500 font-medium">{addressDetails.formattedAddress}</p>
              <div className="flex gap-4 font-mono text-[9px] pt-1.5 text-slate-400">
                <span>LAT: {markerCoords.lat.toFixed(5)}</span>
                <span>LON: {markerCoords.lng.toFixed(5)}</span>
              </div>
            </div>}

          <button
    type="button"
    onClick={handleConfirm}
    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer text-center shadow-3xs"
  >
            Confirm Location
          </button>
        </div> : (
    /* Selected Location Display Block */
    <div className="bg-blue-50/10 border border-blue-150 rounded-2xl p-5 space-y-4 animate-scale-up" id="confirmed-address-display">
          <div className="flex items-center justify-between border-b border-blue-100 pb-3">
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-850 flex items-center gap-1.5">
              <span className="p-1 rounded-lg bg-blue-100 text-blue-700 font-sans">✓</span>
              📍 Selected Address
            </span>
            <button
      type="button"
      onClick={handleChangeLocation}
      className="px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
    >
              Change Location
            </button>
          </div>

          <div className="space-y-3 font-sans">
            <div className="text-sm font-black text-slate-900 leading-snug">
              {addressDetails.city || "Coimbatore"},<br />
              {addressDetails.state || "Tamil Nadu"},<br />
              {addressDetails.country || "India"}
            </div>

            {addressDetails.formattedAddress && <p className="text-xs text-slate-500 font-medium">
                <strong className="text-slate-700">Address:</strong> {addressDetails.formattedAddress}
              </p>}

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase font-sans">Latitude</span>
                <p className="text-xs font-mono font-bold text-slate-800">{markerCoords.lat.toFixed(5)}</p>
              </div>
              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase font-sans">Longitude</span>
                <p className="text-xs font-mono font-bold text-slate-800">{markerCoords.lng.toFixed(5)}</p>
              </div>
            </div>
          </div>
        </div>
  )}
    </div>;
}
