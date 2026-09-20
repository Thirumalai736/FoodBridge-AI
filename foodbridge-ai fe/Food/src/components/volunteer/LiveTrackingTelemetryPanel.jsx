import { useState, useEffect, useRef } from "react";
import { Play, Pause, RefreshCw, Send, Compass } from "lucide-react";
export default function LiveTrackingTelemetryPanel({
  pickup,
  onUpdateTracking
}) {
  const donorLat = pickup.donorLat || 12.9716;
  const donorLon = pickup.donorLon || 77.5946;
  const ngoLat = pickup.ngoLat || 12.982;
  const ngoLon = pickup.ngoLon || 77.61;
  const startLat = pickup.startLat || donorLat - 0.0116;
  const startLon = pickup.startLon || donorLon - 96e-4;
  const [currentStatus, setCurrentStatus] = useState("Assigned");
  const [lat, setLat] = useState(pickup.volunteerLiveLat || startLat);
  const [lon, setLon] = useState(pickup.volunteerLiveLon || startLon);
  const [speed, setSpeed] = useState(pickup.speed || 0);
  const [distanceRemaining, setDistanceRemaining] = useState(pickup.distanceRemaining || 0);
  const [eta, setEta] = useState(pickup.eta || "Calculating...");
  const [isSimulating, setIsSimulating] = useState(false);
  const [simStep, setSimStep] = useState(0);
  const timerRef = useRef(null);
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
    if (isSimulating) {
      timerRef.current = setInterval(() => {
        setSimStep((prevStep) => {
          const nextStep = prevStep + 1;
          let nextLat = lat;
          let nextLon = lon;
          let nextStatus = currentStatus;
          let nextSpeed = 40 + Math.round(Math.random() * 15 - 7);
          if (nextStep <= 6) {
            nextStatus = "Travelling to Donor";
            const ratio = nextStep / 6;
            nextLat = startLat + (donorLat - startLat) * ratio;
            nextLon = startLon + (donorLon - startLon) * ratio;
          } else if (nextStep <= 9) {
            nextStatus = "Food Picked Up";
            nextLat = donorLat;
            nextLon = donorLon;
            nextSpeed = 0;
          } else if (nextStep <= 16) {
            nextStatus = "Travelling to NGO";
            const ratio = (nextStep - 10) / 6;
            nextLat = donorLat + (ngoLat - donorLat) * ratio;
            nextLon = donorLon + (ngoLon - donorLon) * ratio;
          } else {
            nextStatus = "Delivered";
            nextLat = ngoLat;
            nextLon = ngoLon;
            nextSpeed = 0;
            setIsSimulating(false);
          }
          let dist = 0;
          if (nextStatus === "Travelling to Donor") {
            dist = calculateDistance(nextLat, nextLon, donorLat, donorLon);
          } else {
            dist = calculateDistance(nextLat, nextLon, ngoLat, ngoLon);
          }
          const calculatedMinutes = dist > 0 ? Math.round(dist / (nextSpeed || 30) * 60) : 0;
          const nextEta = dist > 0 ? `${Math.max(1, calculatedMinutes)} mins` : "Arrived";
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
          return nextStep;
        });
      }, 5e3);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isSimulating, lat, lon, currentStatus]);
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
    const dist = calculateDistance(parsedLat, parsedLon, targetLat, targetLon);
    const mockSpeed = 35;
    const calculatedMinutes = Math.max(1, Math.round(dist / mockSpeed * 60));
    const finalEta = `${calculatedMinutes} mins`;
    setLat(parsedLat);
    setLon(parsedLon);
    setCurrentStatus(manualStatus);
    setSpeed(mockSpeed);
    setDistanceRemaining(dist);
    setEta(finalEta);
    await onUpdateTracking({
      latitude: parsedLat,
      longitude: parsedLon,
      trackingStatus: manualStatus,
      speed: mockSpeed,
      distanceRemaining: dist,
      eta: finalEta
    });
    setManualLat("");
    setManualLon("");
    alert("Manual GPS coordinate override pushed successfully!");
  };
  const handleReset = () => {
    setIsSimulating(false);
    setSimStep(0);
    setLat(startLat);
    setLon(startLon);
    setCurrentStatus("Assigned");
    setSpeed(0);
    setDistanceRemaining(2.4);
    setEta("10 mins");
    onUpdateTracking({
      latitude: startLat,
      longitude: startLon,
      trackingStatus: "Assigned",
      speed: 0,
      distanceRemaining: 2.4,
      eta: "10 mins"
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
            <Compass className={`w-4 h-4 text-emerald-500 ${isSimulating ? "animate-spin" : ""}`} /> 
            Live Courier Dispatch Center
          </h4>
        </div>

        <div className="flex gap-2">
          <button
    onClick={() => setIsSimulating(!isSimulating)}
    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer shadow-3xs ${isSimulating ? "bg-amber-600 hover:bg-amber-700 text-white" : "bg-emerald-600 hover:bg-emerald-700 text-white"}`}
  >
            {isSimulating ? <>
                <Pause className="w-3.5 h-3.5 fill-white" /> Pause Telemetry
              </> : <>
                <Play className="w-3.5 h-3.5 fill-white" /> Start Broadcast (5s interval)
              </>}
          </button>

          <button
    onClick={handleReset}
    className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer transition-all"
    title="Reset Simulation"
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
