import { useState, useEffect, useRef } from "react";
import { Play, Pause, RefreshCw, Send, Compass } from "lucide-react";
export default function LiveTrackingTelemetryPanel({
  pickup,
  onUpdateTracking
}) {
  const donorLat = pickup.donorLat ?? null;
  const donorLon = pickup.donorLon ?? null;
  const ngoLat = pickup.ngoLat ?? null;
  const ngoLon = pickup.ngoLon ?? null;
  const startLat = pickup.startLat ?? donorLat;
  const startLon = pickup.startLon ?? donorLon;
  const [currentStatus, setCurrentStatus] = useState("Assigned");
  const [lat, setLat] = useState(pickup.volunteerLiveLat || startLat || 0);
  const [lon, setLon] = useState(pickup.volunteerLiveLon || startLon || 0);
  const [speed, setSpeed] = useState(pickup.speed || 0);
  const [distanceRemaining, setDistanceRemaining] = useState(pickup.distanceRemaining || 0);
  const [eta, setEta] = useState(pickup.eta || "Calculating...");
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const watchIdRef = useRef(null);
  const [manualLat, setManualLat] = useState("");
  const [manualLon, setManualLon] = useState("");
  const [manualStatus, setManualStatus] = useState("Travelling to Donor");
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return parseFloat((R * c).toFixed(2));
  };
  useEffect(() => {
    if (isBroadcasting) {
      if (!("geolocation" in navigator)) {
        alert("Geolocation is not supported by your browser.");
        setIsBroadcasting(false);
        return;
      }
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const nextLat = pos.coords.latitude;
          const nextLon = pos.coords.longitude;
          let nextSpeed = 0;
          if (pos.coords.speed != null && !isNaN(pos.coords.speed)) {
            nextSpeed = Math.round(pos.coords.speed * 3.6);
          }
          const isEnRouteNgo = pickup.pickupStatus === "PICKED_UP" || pickup.status === "PICKED_UP" || pickup.status === "IN_TRANSIT";
          const targetLat = isEnRouteNgo ? ngoLat : donorLat;
          const targetLon = isEnRouteNgo ? ngoLon : donorLon;
          let dist = 0;
          if (targetLat != null && targetLon != null) {
            dist = calculateDistance(nextLat, nextLon, targetLat, targetLon);
          }
          const activeSpeed = nextSpeed > 0 ? nextSpeed : 30;
          const calculatedMinutes = dist > 0 ? Math.round(dist / activeSpeed * 60) : 0;
          const nextEta = dist > 0.05 ? `${Math.max(1, calculatedMinutes)} mins` : "Arrived";
          const nextStatus = isEnRouteNgo ? "IN_TRANSIT" : "EN_ROUTE_TO_DONOR";

          setLat(nextLat);
          setLon(nextLon);
          setCurrentStatus(nextStatus);
          setSpeed(nextSpeed);
          setDistanceRemaining(dist);
          setEta(nextEta);

          onUpdateTracking({
            latitude: nextLat,
            longitude: nextLon,
            trackingStatus: nextStatus,
            speed: nextSpeed,
            distanceRemaining: dist,
            eta: nextEta
          });
        },
        (err) => {
          console.warn("GPS watch error:", err);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 3000 }
      );
    } else {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    }
    return () => {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isBroadcasting, donorLat, donorLon, ngoLat, ngoLon, pickup.pickupStatus, pickup.status]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const parsedLat = parseFloat(manualLat);
    const parsedLon = parseFloat(manualLon);
    if (isNaN(parsedLat) || isNaN(parsedLon)) {
      alert("Please enter valid decimal coordinates.");
      return;
    }
    let targetLat = manualStatus === "Travelling to Donor" ? donorLat : ngoLat;
    let targetLon = manualStatus === "Travelling to Donor" ? donorLon : ngoLon;
    let dist = 0;
    if (targetLat != null && targetLon != null) {
      dist = calculateDistance(parsedLat, parsedLon, targetLat, targetLon);
    }
    const realSpeed = speed > 0 ? speed : 0;
    const activeSpeed = realSpeed > 0 ? realSpeed : 25;
    const calculatedMinutes = dist > 0 ? Math.max(1, Math.round(dist / activeSpeed * 60)) : 0;
    const finalEta = dist > 0.05 ? `${calculatedMinutes} mins` : "Arrived";
    setLat(parsedLat);
    setLon(parsedLon);
    setCurrentStatus(manualStatus);
    setDistanceRemaining(dist);
    setEta(finalEta);
    await onUpdateTracking({
      latitude: parsedLat,
      longitude: parsedLon,
      trackingStatus: manualStatus,
      speed: realSpeed,
      distanceRemaining: dist,
      eta: finalEta
    });
    setManualLat("");
    setManualLon("");
  };
  const handleReset = () => {
    setIsBroadcasting(false);
    setLat(startLat);
    setLon(startLon);
    setCurrentStatus("Assigned");
    setSpeed(0);
    setDistanceRemaining(0);
    setEta("Calculating...");
    onUpdateTracking({
      latitude: startLat,
      longitude: startLon,
      trackingStatus: "Assigned",
      speed: 0,
      distanceRemaining: 0,
      eta: "Calculating..."
    });
  };
  const getSvgCoordinates = (clat, clon) => {
    const latitudes = [startLat, donorLat, ngoLat, lat];
    const longitudes = [startLon, donorLon, ngoLon, lon];
    const minLat = Math.min(...latitudes) - 5e-3;
    const maxLat = Math.max(...latitudes) + 5e-3;
    const minLon = Math.min(...longitudes) - 5e-3;
    const maxLon = Math.max(...longitudes) + 5e-3;
    const width = 320;
    const height = 180;
    const latRange = maxLat - minLat || 0.01;
    const lonRange = maxLon - minLon || 0.01;
    const x = (clon - minLon) / lonRange * width;
    const y = height - (clat - minLat) / latRange * height;
    return { x: Math.round(x), y: Math.round(y) };
  };
  const startCoord = getSvgCoordinates(startLat, startLon);
  const donorCoord = getSvgCoordinates(donorLat, donorLon);
  const ngoCoord = getSvgCoordinates(ngoLat, ngoLon);
  const currentCoord = getSvgCoordinates(lat, lon);
  return <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 space-y-4" id={`gps-tracking-${pickup.id}`}>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800 pb-3">
        <div>
          <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono font-bold px-2 py-0.5 rounded-full uppercase">
            Active GPS Broadcast
          </span>
          <h4 className="font-black text-xs text-white uppercase tracking-wider flex items-center gap-1.5 mt-1">
            <Compass className={`w-4 h-4 text-emerald-500 ${isBroadcasting ? "animate-spin" : ""}`} /> 
            Live Courier Dispatch Center
          </h4>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setIsBroadcasting(!isBroadcasting)}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer shadow-3xs ${isBroadcasting ? "bg-amber-600 hover:bg-amber-700 text-white" : "bg-emerald-600 hover:bg-emerald-700 text-white"}`}
          >
            {isBroadcasting ? <>
                <Pause className="w-3.5 h-3.5 fill-white" /> Pause GPS Broadcast
              </> : <>
                <Play className="w-3.5 h-3.5 fill-white" /> Start Live GPS Broadcast
              </>}
          </button>

          <button
            onClick={handleReset}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer transition-all"
            title="Reset Telemetry"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {
    /* SVG Map Projection */
  }
      <div className="relative bg-slate-950 border border-slate-800/80 rounded-xl overflow-hidden h-[180px] flex items-center justify-center">
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 320 180" preserveAspectRatio="none">
          {
    /* Grid lines */
  }
          <g stroke="#1E293B" strokeWidth="0.5" strokeDasharray="3,3">
            <line x1="40" y1="0" x2="40" y2="180" />
            <line x1="80" y1="0" x2="80" y2="180" />
            <line x1="120" y1="0" x2="120" y2="180" />
            <line x1="160" y1="0" x2="160" y2="180" />
            <line x1="200" y1="0" x2="200" y2="180" />
            <line x1="240" y1="0" x2="240" y2="180" />
            <line x1="280" y1="0" x2="280" y2="180" />
            <line x1="0" y1="30" x2="320" y2="30" />
            <line x1="0" y1="60" x2="320" y2="60" />
            <line x1="0" y1="90" x2="320" y2="90" />
            <line x1="0" y1="120" x2="320" y2="120" />
            <line x1="0" y1="150" x2="320" y2="150" />
          </g>

          {
    /* Route Line */
  }
          <path
    d={`M ${startCoord.x} ${startCoord.y} L ${donorCoord.x} ${donorCoord.y} L ${ngoCoord.x} ${ngoCoord.y}`}
    fill="none"
    stroke="#475569"
    strokeWidth="2.5"
    strokeDasharray="4,4"
  />

          {
    /* Active travel completed path */
  }
          {currentStatus === "Travelling to Donor" && <line
    x1={startCoord.x}
    y1={startCoord.y}
    x2={currentCoord.x}
    y2={currentCoord.y}
    stroke="#10B981"
    strokeWidth="2.5"
  />}

          {(currentStatus === "Food Picked Up" || currentStatus === "Travelling to NGO" || currentStatus === "Delivered") && <>
              <line
    x1={startCoord.x}
    y1={startCoord.y}
    x2={donorCoord.x}
    y2={donorCoord.y}
    stroke="#10B981"
    strokeWidth="2.5"
  />
              {currentStatus === "Travelling to NGO" && <line
    x1={donorCoord.x}
    y1={donorCoord.y}
    x2={currentCoord.x}
    y2={currentCoord.y}
    stroke="#3B82F6"
    strokeWidth="2.5"
  />}
              {currentStatus === "Delivered" && <line
    x1={donorCoord.x}
    y1={donorCoord.y}
    x2={ngoCoord.x}
    y2={ngoCoord.y}
    stroke="#3B82F6"
    strokeWidth="2.5"
  />}
            </>}

          {
    /* Dispatch Base Maker */
  }
          <circle cx={startCoord.x} cy={startCoord.y} r="5" fill="#64748B" />

          {
    /* Donor Target Marker */
  }
          <g transform={`translate(${donorCoord.x}, ${donorCoord.y})`}>
            <circle cx="0" cy="0" r="6" fill="#10B981" className="animate-ping" />
            <circle cx="0" cy="0" r="5" fill="#059669" />
          </g>

          {
    /* NGO Shelter Target Marker */
  }
          <g transform={`translate(${ngoCoord.x}, ${ngoCoord.y})`}>
            <circle cx="0" cy="0" r="6" fill="#3B82F6" className="animate-ping" />
            <circle cx="0" cy="0" r="5" fill="#2563EB" />
          </g>

          {
    /* Courier Active Rider Marker */
  }
          <g transform={`translate(${currentCoord.x}, ${currentCoord.y})`}>
            <rect x="-4" y="-4" width="8" height="8" rx="2" fill="#E2E8F0" stroke="#EF4444" strokeWidth="2" />
          </g>
        </svg>

        {
    /* Floating map labels */
  }
        <div className="absolute left-2 top-2 bg-slate-900/80 border border-slate-800 text-[8px] font-mono font-bold text-slate-400 px-1.5 py-0.5 rounded">
          COURIER RADAR MAP
        </div>
        <div className="absolute right-2 top-2 flex gap-1 text-[8.5px] font-mono font-bold">
          <span className="bg-emerald-950 border border-emerald-800 text-emerald-400 px-1.5 py-0.5 rounded">Donor</span>
          <span className="bg-blue-950 border border-blue-900 text-blue-400 px-1.5 py-0.5 rounded">NGO Shelter</span>
        </div>
        
        {
    /* Dynamic coordinate readout */
  }
        <div className="absolute bottom-2 left-2 bg-slate-950/90 border border-slate-800 text-[8.5px] font-mono px-2 py-0.5 rounded flex gap-2">
          <span className="text-slate-450">LAT: <span className="text-white font-extrabold">{lat.toFixed(5)}</span></span>
          <span className="text-slate-450">LON: <span className="text-white font-extrabold">{lon.toFixed(5)}</span></span>
        </div>
      </div>

      {
    /* Telemetry Metrics Grid */
  }
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-950 border border-slate-800/60 p-3 rounded-xl">
          <span className="block text-[8px] text-slate-450 font-bold uppercase tracking-wider">Speedometer</span>
          <span className="text-sm font-black text-white font-mono flex items-center gap-1 mt-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
            {speed} <span className="text-[10px] text-slate-400">km/h</span>
          </span>
        </div>

        <div className="bg-slate-950 border border-slate-800/60 p-3 rounded-xl">
          <span className="block text-[8px] text-slate-450 font-bold uppercase tracking-wider">Remaining Distance</span>
          <span className="text-sm font-black text-white font-mono flex items-center gap-1 mt-0.5">
            {distanceRemaining} <span className="text-[10px] text-slate-400">KM</span>
          </span>
        </div>

        <div className="bg-slate-950 border border-slate-800/60 p-3 rounded-xl">
          <span className="block text-[8px] text-slate-450 font-bold uppercase tracking-wider">Estimated ETA</span>
          <span className="text-sm font-black text-white font-mono flex items-center gap-1 mt-0.5">
            {eta}
          </span>
        </div>

        <div className="bg-slate-950 border border-slate-800/60 p-3 rounded-xl">
          <span className="block text-[8px] text-slate-450 font-bold uppercase tracking-wider">Dispatch Status</span>
          <span className="text-xs font-black text-emerald-400 uppercase tracking-wide block mt-1.5">
            {currentStatus}
          </span>
        </div>
      </div>

      {
    /* GPS Manual Coordinates Overwrite Form */
  }
      <details className="bg-slate-950 border border-slate-800/50 rounded-xl overflow-hidden transition-all">
        <summary className="px-4 py-2.5 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider cursor-pointer hover:bg-slate-800/30 list-none flex justify-between items-center select-none">
          <span>🛠️ Manual GPS Coordinates Overwrite</span>
          <span className="text-[9px] text-slate-500 font-mono">click to open</span>
        </summary>
        <form onSubmit={handleManualSubmit} className="p-4 border-t border-slate-800 grid sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-450 uppercase">Latitude</label>
            <input
    type="text"
    required
    value={manualLat}
    onChange={(e) => setManualLat(e.target.value)}
    placeholder="e.g. 12.9716"
    className="w-full bg-slate-900 border border-slate-800 text-white rounded px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-emerald-600"
  />
          </div>

          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-450 uppercase">Longitude</label>
            <input
    type="text"
    required
    value={manualLon}
    onChange={(e) => setManualLon(e.target.value)}
    placeholder="e.g. 77.5946"
    className="w-full bg-slate-900 border border-slate-800 text-white rounded px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-emerald-600"
  />
          </div>

          <div className="space-y-1">
            <label className="block text-[9px] font-bold text-slate-450 uppercase">Status</label>
            <div className="flex gap-1.5">
              <select
    value={manualStatus}
    onChange={(e) => setManualStatus(e.target.value)}
    className="flex-1 bg-slate-900 border border-slate-800 text-white rounded px-2 py-1 text-[11px] font-bold focus:outline-none focus:border-emerald-600"
  >
                <option value="Travelling to Donor">Travelling to Donor</option>
                <option value="Food Picked Up">Food Picked Up</option>
                <option value="Travelling to NGO">Travelling to NGO</option>
                <option value="Delivered">Delivered</option>
              </select>
              <button
    type="submit"
    className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded cursor-pointer transition-all shrink-0"
    title="Send override coordinates"
  >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
      </details>
    </div>;
}
