import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Map as MapIcon, Sparkles, AlertCircle } from "lucide-react";
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from "@vis.gl/react-google-maps";
const GOOGLE_MAPS_KEY =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_MAPS_API_KEY) ||
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_GOOGLE_MAPS_PLATFORM_KEY) ||
  (typeof process !== "undefined" && process.env?.GOOGLE_MAPS_PLATFORM_KEY) ||
  (typeof globalThis !== "undefined" && globalThis.GOOGLE_MAPS_PLATFORM_KEY) ||
  "";
const hasValidKey = Boolean(GOOGLE_MAPS_KEY) && GOOGLE_MAPS_KEY !== "YOUR_API_KEY" && GOOGLE_MAPS_KEY.trim() !== "";
export default function NgoMap({
  ngos = [],
  recommendedNgos = [],
  donorCoords = null,
  donorName = "Your Location"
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
  const mapContainerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [showDonorInfo, setShowDonorInfo] = useState(false);
  useEffect(() => {
    if (mapEngine === "osm" && !document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }
  }, [mapEngine]);
  useEffect(() => {
    if (mapEngine !== "osm" || !mapContainerRef.current) return;
    if (leafletMapRef.current) {
      leafletMapRef.current.remove();
      leafletMapRef.current = null;
    }
    const firstNgoWithCoords = (ngos || []).find(n => (n.lat != null || n.latitude != null) && (n.lon != null || n.longitude != null));
    const ngoCenterLat = firstNgoWithCoords ? (firstNgoWithCoords.lat ?? firstNgoWithCoords.latitude) : 20.5937;
    const ngoCenterLng = firstNgoWithCoords ? (firstNgoWithCoords.lon ?? firstNgoWithCoords.longitude) : 78.9629;
    const centerLat = (donorCoords && donorCoords.lat != null) ? donorCoords.lat : ngoCenterLat;
    const centerLng = (donorCoords && donorCoords.lng != null) ? donorCoords.lng : ngoCenterLng;
    const initialZoom = (donorCoords && donorCoords.lat != null) ? 13 : 11;

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false
    }).setView([centerLat, centerLng], initialZoom);
    leafletMapRef.current = map;
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);
    const recommendedIds2 = new Set(recommendedNgos.map((n) => n.ngoId));
    const createCustomIcon = (bgColor, glyph, isBig) => {
      const size = isBig ? 36 : 30;
      const html = `
        <div class="flex items-center justify-center rounded-full text-white shadow-md border-2 border-white transition-all duration-200 hover:scale-115 cursor-pointer" 
             style="background-color: ${bgColor}; width: ${size}px; height: ${size}px;">
          <span style="font-size: ${isBig ? "15px" : "11px"}; font-weight: 800; font-family: system-ui, sans-serif;">${glyph}</span>
        </div>
      `;
      return L.divIcon({
        html,
        className: "custom-leaflet-marker-wrapper",
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -size / 2]
      });
    };
    const donorIcon = createCustomIcon("#ef4444", "\u2605", true);
    const donorPopupHtml = `
      <div style="font-family: system-ui, sans-serif; padding: 4px; min-width: 150px; color: #1e293b;">
        <div style="font-weight: 800; font-size: 13px; margin-bottom: 2px; color: #0f172a;">
          \u{1F4CD} ${donorName}
        </div>
        <div style="font-size: 10px; color: #64748b; font-weight: 600;">Your Donation Dispatch Hub</div>
      </div>
    `;
    if (donorCoords && donorCoords.lat != null && donorCoords.lng != null) {
      L.marker([donorCoords.lat, donorCoords.lng], { icon: donorIcon }).addTo(map).bindPopup(donorPopupHtml);
    }
    ngos.forEach((ngo) => {
      const isRecommended = recommendedIds2.has(ngo.id);
      let color = "#10b981";
      let glyph = "\u2713";
      if (isRecommended) {
        color = "#6366f1";
        glyph = "\u2726";
      } else if (!ngo.isApproved) {
        color = "#f59e0b";
        glyph = "\u23F3";
      }
      const icon = createCustomIcon(color, glyph, isRecommended);
      const badgeHtml = ngo.isApproved ? `<span style="background-color: #dcfce7; color: #15803d; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; border: 1px solid #bbf7d0;">Verified Food Bank</span>` : `<span style="background-color: #fef3c7; color: #d97706; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; border: 1px solid #fde68a;">Approval Pending</span>`;
      const recommendationBadge = isRecommended ? `<div style="background-color: #e0e7ff; color: #4338ca; font-size: 9.5px; font-weight: 700; padding: 5px 8px; border-radius: 6px; margin-top: 6px; border: 1px solid #c7d2fe; display: flex; align-items: center; gap: 4px;">
             \u2728 Ideal Proximity Match
           </div>` : "";
      const popupContent = `
        <div style="font-family: system-ui, -apple-system, sans-serif; width: 220px; padding: 2px; color: #334155;">
          <div style="font-weight: 800; font-size: 12.5px; color: #0f172a; margin-bottom: 6px; line-height: 1.2;">
            ${ngo.ngoName}
          </div>
          <div style="margin-bottom: 8px;">
            ${badgeHtml}
          </div>
          <div style="font-size: 11px; margin-bottom: 6px; line-height: 1.4;">
            <strong style="color: #475569;">Address:</strong> ${ngo.address}
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 10px; margin-bottom: 4px;">
            <div style="background-color: #f8fafc; padding: 4px 6px; border-radius: 4px; border: 1px solid #e2e8f0; text-align: center;">
              <span style="color: #94a3b8; font-size: 8px; text-transform: uppercase; display: block; font-weight: 600;">Capacity</span>
              <strong style="color: #1e293b;">${ngo.capacityKg} KG</strong>
            </div>
            <div style="background-color: #f8fafc; padding: 4px 6px; border-radius: 4px; border: 1px solid #e2e8f0; text-align: center;">
              <span style="color: #94a3b8; font-size: 8px; text-transform: uppercase; display: block; font-weight: 600;">Contact</span>
              <strong style="color: #1e293b;">${ngo.contactPhone}</strong>
            </div>
          </div>
          ${recommendationBadge}
        </div>
      `;
      L.marker([ngo.lat, ngo.lon], { icon }).addTo(map).bindPopup(popupContent);
    });
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, [donorCoords, ngos, recommendedNgos, donorName, mapEngine]);
  const recommendedIds = new Set(recommendedNgos.map((n) => n.ngoId));
  return <div className="w-full rounded-2xl overflow-hidden border border-slate-200 shadow-3xs bg-slate-50 relative flex flex-col">
      {
    /* Map Engine Selector Header */
  }
      <div className="bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between z-20 shrink-0">
        <div className="flex items-center gap-2">
          <MapIcon className="w-4 h-4 text-emerald-600" />
          <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
            Interactive Proximity Mapping
          </span>
        </div>
        
        {
    /* Selector pills */
  }
        {(hasValidKey || import.meta.env?.DEV) && (
          <div className="flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200">
            <button
              onClick={() => setMapEngine("osm")}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${mapEngine === "osm" ? "bg-white text-slate-850 shadow-3xs" : "text-slate-500 hover:text-slate-800"}`}
            >
              OpenStreetMap
            </button>
            <button
              onClick={() => setMapEngine("google")}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 ${mapEngine === "google" ? "bg-emerald-600 text-white shadow-3xs" : "text-slate-500 hover:text-slate-800"}`}
            >
              Google Maps
              <Sparkles className={`w-3 h-3 ${mapEngine === "google" ? "text-amber-300 animate-pulse" : "text-emerald-500"}`} />
            </button>
          </div>
        )}
      </div>

      {mapEngine === "osm" || !hasValidKey ? (
        <div className="relative">
          <div ref={mapContainerRef} className="w-full h-[400px] z-10" id="osm-ngo-matching-map" />

          <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-xs border border-slate-200/80 rounded-xl p-3 shadow-xs text-[10px] text-slate-600 font-sans flex flex-col gap-2 pointer-events-none z-1000">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
              <span className="font-bold text-slate-700">Donor Location (Star)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#6366f1]" />
              <span className="font-bold text-slate-700">Recommended Match</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
              <span className="font-bold text-slate-700">Verified Registered Food Bank</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
              <span className="font-bold text-slate-700">Approval Pending Outlet</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative h-[400px] w-full bg-slate-100 flex flex-col">
          <APIProvider apiKey={GOOGLE_MAPS_KEY} version="weekly">
              <Map
        defaultCenter={{
          lat: donorCoords?.lat ?? 20.5937,
          lng: donorCoords?.lng ?? 78.9629
        }}
        defaultZoom={donorCoords?.lat ? 13 : 11}
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
        style={{ width: "100%", height: "100%" }}
        disableDefaultUI={true}
        zoomControl={true}
      >
        {donorCoords && donorCoords.lat != null && donorCoords.lng != null && (
          <AdvancedMarker
            position={{ lat: donorCoords.lat, lng: donorCoords.lng }}
            onClick={() => setShowDonorInfo(true)}
          >
            <Pin background="#ef4444" glyphColor="#ffffff" scale={1.2}>
              ★
            </Pin>
          </AdvancedMarker>
        )}

        {showDonorInfo && donorCoords && donorCoords.lat != null && (
          <InfoWindow
            position={{ lat: donorCoords.lat, lng: donorCoords.lng }}
            onCloseClick={() => setShowDonorInfo(false)}
          >
                    <div className="p-1 font-sans text-xs">
                      <strong className="text-slate-900 block">📍 {donorName}</strong>
                      <span className="text-slate-400 font-medium">Your surplus collection point.</span>
                    </div>
                  </InfoWindow>
        )}

                {
        /* NGO Advanced Markers */
      }
                {ngos.map((ngo) => {
        const isRecommended = recommendedIds.has(ngo.id);
        let pinColor = "#10b981";
        let glyphChar = "\u2713";
        if (isRecommended) {
          pinColor = "#6366f1";
          glyphChar = "\u2726";
        } else if (!ngo.isApproved) {
          pinColor = "#f59e0b";
          glyphChar = "\u23F3";
        }
        return <AdvancedMarker
          key={ngo.id}
          position={{ lat: ngo.lat, lng: ngo.lon }}
          onClick={() => setSelectedNgo(ngo)}
        >
                      <Pin background={pinColor} glyphColor="#ffffff">
                        {glyphChar}
                      </Pin>
                    </AdvancedMarker>;
      })}

                {
        /* Active NGO Info Window */
      }
                {selectedNgo && <InfoWindow
        position={{ lat: selectedNgo.lat, lng: selectedNgo.lon }}
        onCloseClick={() => setSelectedNgo(null)}
      >
                    <div className="font-sans p-1 max-w-[200px] text-slate-700 text-xs space-y-2">
                      <h4 className="font-extrabold text-slate-900 leading-tight">{selectedNgo.ngoName}</h4>
                      <div className="flex items-center gap-1.5">
                        {selectedNgo.isApproved ? <span className="bg-emerald-50 text-emerald-700 text-[8px] font-bold px-1.5 py-0.5 rounded border border-emerald-200">Verified</span> : <span className="bg-amber-50 text-amber-700 text-[8px] font-bold px-1.5 py-0.5 rounded border border-amber-200">Pending</span>}
                        {recommendedIds.has(selectedNgo.id) && <span className="bg-indigo-50 text-indigo-700 text-[8px] font-black px-1.5 py-0.5 rounded border border-indigo-200 uppercase">Proximity Match</span>}
                      </div>
                      <p className="text-[10px] text-slate-500 leading-snug">{selectedNgo.address}</p>
                      <div className="grid grid-cols-2 gap-2 text-[9px] pt-1.5 border-t border-slate-100">
                        <div>
                          <span className="text-slate-400 block font-bold uppercase">Capacity</span>
                          <strong className="text-slate-800">{selectedNgo.capacityKg} KG</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-bold uppercase">Contact</span>
                          <strong className="text-slate-800">{selectedNgo.contactPhone}</strong>
                        </div>
                      </div>
                    </div>
                  </InfoWindow>}
              </Map>
            </APIProvider>
          </div>
        )}
    </div>;
}
