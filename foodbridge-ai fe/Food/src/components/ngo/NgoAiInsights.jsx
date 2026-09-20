import { useState } from "react";
import { Sparkles, Hourglass, Lightbulb, Clock, MapPin, RefreshCw, AlertCircle, Inbox } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export default function NgoAiInsights({
  availableDonations = [],
  allDonations = [],
  myPickups = [],
  volunteersList = [],
  loading = false,
  error = null,
  onRefresh
}) {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefreshClick = () => {
    setRefreshing(true);
    if (onRefresh) {
      onRefresh();
    }
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Build donations and pickups lists
  const donationsList = allDonations && allDonations.length > 0 ? allDonations : availableDonations;
  const pickupsList = myPickups || [];
  const volunteers = volunteersList || [];

  // Calculate Peak Hours Supply vs Demand Trends from real donation timestamps
  const calculatePeakHours = () => {
    const slots = [
      { hour: "11:00 AM (Lunch)", volumeKg: 0, demandKg: 0 },
      { hour: "03:00 PM (Hi-Tea)", volumeKg: 0, demandKg: 0 },
      { hour: "07:00 PM (Dinner)", volumeKg: 0, demandKg: 0 },
      { hour: "11:00 PM (Late Night)", volumeKg: 0, demandKg: 0 }
    ];

    if (!donationsList || donationsList.length === 0) {
      return [];
    }

    let hasData = false;
    donationsList.forEach((d) => {
      const qty = Number(d.quantityKg) || 0;
      if (qty <= 0) return;
      hasData = true;

      let hourNum = -1;
      if (d.createdAt) {
        const dt = new Date(d.createdAt);
        if (!isNaN(dt.getTime())) {
          hourNum = dt.getHours();
        }
      }

      let slotIndex = 0;
      if (hourNum >= 11 && hourNum < 15) {
        slotIndex = 0; // Lunch
      } else if (hourNum >= 15 && hourNum < 19) {
        slotIndex = 1; // Hi-Tea
      } else if (hourNum >= 19 && hourNum < 23) {
        slotIndex = 2; // Dinner
      } else if (hourNum >= 23 || (hourNum >= 0 && hourNum < 11)) {
        slotIndex = 3; // Late Night
      } else {
        // Fallback for missing time
        slotIndex = (d.id || 0) % 4;
      }

      slots[slotIndex].volumeKg += qty;

      // If claimed or delivered, treat as demand met
      if (d.status && d.status !== "CREATED") {
        slots[slotIndex].demandKg += qty;
      }
    });

    if (!hasData) {
      return [];
    }

    // Round values to 1 decimal
    return slots.map((s) => ({
      hour: s.hour,
      volumeKg: Number(s.volumeKg.toFixed(1)),
      demandKg: Number(s.demandKg.toFixed(1))
    }));
  };

  const peakHoursData = calculatePeakHours();
  const totalChartVolume = peakHoursData.reduce((acc, curr) => acc + curr.volumeKg + curr.demandKg, 0);

  // Calculate Real High-Demand Hotspots by grouping donation pickup addresses
  const calculateHotspots = () => {
    if (!donationsList || donationsList.length === 0) {
      return [];
    }

    const locMap = {};
    donationsList.forEach((d) => {
      const rawLoc = d.pickupAddress || d.donorName || "Central Region";
      // Clean up location display string
      const parts = rawLoc.split(",").map((p) => p.trim()).filter(Boolean);
      const cleanLoc = parts.length > 1 ? `${parts[0]}, ${parts[1]}` : parts[0] || "Central Region";
      
      const qty = Number(d.quantityKg) || 0;
      const isClaimed = d.status && d.status !== "CREATED";

      if (!locMap[cleanLoc]) {
        locMap[cleanLoc] = { area: cleanLoc, totalKg: 0, claimedKg: 0, count: 0 };
      }
      locMap[cleanLoc].totalKg += qty;
      if (isClaimed) {
        locMap[cleanLoc].claimedKg += qty;
      }
      locMap[cleanLoc].count += 1;
    });

    const locArray = Object.values(locMap);
    if (locArray.length === 0) return [];

    const maxKg = Math.max(...locArray.map((l) => l.totalKg), 1);

    return locArray
      .map((l) => {
        const demandScore = Math.min(100, Math.max(10, Math.round((l.totalKg / maxKg) * 100)));
        let status = "Stabilized";
        if (demandScore >= 80) {
          status = "Critical Shortage";
        } else if (demandScore >= 50) {
          status = "High Activity";
        }
        return {
          area: l.area,
          demandScore,
          status,
          totalKg: Number(l.totalKg.toFixed(1))
        };
      })
      .sort((a, b) => b.totalKg - a.totalKg)
      .slice(0, 4);
  };

  const demandAreas = calculateHotspots();

  // Calculate Expiring Donations from actual available donations
  const expiringLots = (availableDonations || [])
    .map((d) => {
      let expiryMs = 0;
      if (d.preparedTime && d.expiryHours) {
        const prep = new Date(d.preparedTime).getTime();
        if (!isNaN(prep)) {
          expiryMs = prep + d.expiryHours * 3600 * 1000;
        }
      }
      if (!expiryMs && d.createdAt && d.expiryHours) {
        const created = new Date(d.createdAt).getTime();
        if (!isNaN(created)) {
          expiryMs = created + d.expiryHours * 3600 * 1000;
        }
      }
      if (!expiryMs && d.expiryTime) {
        const exp = new Date(d.expiryTime).getTime();
        if (!isNaN(exp)) {
          expiryMs = exp;
        }
      }
      if (!expiryMs && d.createdAt) {
        const created = new Date(d.createdAt).getTime();
        if (!isNaN(created)) {
          expiryMs = created + 6 * 3600 * 1000; // Default 6h expiry
        }
      }

      const hoursRemaining = expiryMs > 0 ? (expiryMs - Date.now()) / (3600 * 1000) : 0;

      return {
        id: d.id,
        foodName: d.foodName || "Surplus Meals",
        donorName: d.donorName || "Verified Donor",
        quantityKg: d.quantityKg || 0,
        hoursRemaining: hoursRemaining > 0 ? Number(hoursRemaining.toFixed(1)) : 0
      };
    })
    .filter((l) => l.hoursRemaining > 0 && l.hoursRemaining <= 12)
    .sort((a, b) => a.hoursRemaining - b.hoursRemaining)
    .slice(0, 3);

  // Generate Smart Action Recommendations programmatically based on real backend data
  const generateRecommendations = () => {
    const recs = [];

    // 1. Expiring Lot Alert
    if (expiringLots.length > 0) {
      const urgent = expiringLots[0];
      recs.push(
        `Prioritize donation #${urgent.id} ("${urgent.foodName}") from ${urgent.donorName} — expires in ${urgent.hoursRemaining} hours.`
      );
    }

    // 2. Available Surplus Summary
    const totalAvailKg = (availableDonations || []).reduce((acc, curr) => acc + (Number(curr.quantityKg) || 0), 0);
    if (totalAvailKg > 0) {
      recs.push(
        `Available surplus is currently ${totalAvailKg.toFixed(1)} KG across ${availableDonations.length} available lot(s); dispatch couriers for pickup.`
      );
    }

    // 3. Volunteer Courier Availability / Shortage
    const activePickups = pickupsList.filter((p) => p && p.pickupStatus !== "COMPLETED").length;
    const activeVols = volunteers.length;

    if (activePickups > activeVols) {
      recs.push(
        `Courier shortage detected: ${activePickups} active pickup run(s) pending with only ${activeVols} volunteer(s) on standby.`
      );
    } else if (activeVols > 0) {
      recs.push(
        `${activeVols} volunteer courier(s) currently available on standby for rapid dispatch.`
      );
    }

    // 4. Heavy Lot High-Capacity Transport
    const heavyLot = (availableDonations || []).find((d) => Number(d.quantityKg) >= 20);
    if (heavyLot) {
      recs.push(
        `Large surplus lot #${heavyLot.id} ("${heavyLot.foodName}", ${heavyLot.quantityKg} KG) at ${heavyLot.pickupAddress || heavyLot.donorName} requires high-capacity transport.`
      );
    }

    return recs;
  };

  const smartRecommendations = generateRecommendations();

  // Loading State Render
  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 space-y-3" id="ngo-ai-insights-tab">
        <RefreshCw className="w-8 h-8 text-emerald-600 mx-auto animate-spin" />
        <p className="font-extrabold text-sm text-slate-900">Loading live recommendations...</p>
        <p className="text-xs text-slate-400">Fetching real-time donation, dispatch, and courier telemetry from database.</p>
      </div>
    );
  }

  // Error State Render
  if (error) {
    return (
      <div className="bg-white border border-red-200 rounded-2xl p-8 text-center text-red-800 space-y-4" id="ngo-ai-insights-tab">
        <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
        <div>
          <h3 className="font-black text-sm text-slate-900">Unable to load live recommendations</h3>
          <p className="text-xs text-slate-500 mt-1">{error}</p>
        </div>
        <button
          onClick={handleRefreshClick}
          className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-3xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="ngo-ai-insights-tab">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600" /> Data-Driven Insights & Recommendations
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">
            Real-time data analysis of available surplus, local demand patterns, and courier logistics based on system records.
          </p>
        </div>

        <button
          onClick={handleRefreshClick}
          className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold px-3 py-1.5 rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-3xs shrink-0"
          title="Fetch latest database records"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Grid: Peak Hours Chart & Hotspots */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Peak donation hours chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs lg:col-span-8 space-y-4 flex flex-col justify-between">
          <div>
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-600" /> Historical Supply & Distribution Trends
            </h4>
            <p className="text-[11px] text-slate-450 mt-0.5">
              Available surplus volume (KG) vs claimed distribution volume calculated from real system donations.
            </p>
          </div>

          <div className="h-64 flex items-center justify-center">
            {totalChartVolume === 0 || peakHoursData.length === 0 ? (
              <div className="text-center text-slate-400 space-y-2 py-8">
                <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-bold text-xs text-slate-700">No current donation data available</p>
                <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                  Add new surplus donations or claim available lots to populate historical distribution trends.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakHoursData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="hour" stroke="#94A3B8" fontSize={10} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#0F172A", border: "none", borderRadius: "8px", color: "#FFF", fontSize: "11px" }} />
                  <Bar dataKey="volumeKg" fill="#10B981" radius={[4, 4, 0, 0]} name="Surplus Volume (KG)" />
                  <Bar dataKey="demandKg" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Claimed Volume (KG)" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* High demand areas */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs lg:col-span-4 space-y-4 flex flex-col">
          <div>
            <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-red-600" /> Active Regional Hotspots
            </h4>
            <p className="text-[11px] text-slate-450 mt-0.5">
              Top locations derived from registered pickup addresses and distribution records.
            </p>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            {demandAreas.length === 0 ? (
              <div className="text-center text-slate-400 py-8 space-y-1">
                <MapPin className="w-6 h-6 text-slate-300 mx-auto mb-1" />
                <p className="font-bold text-xs text-slate-700">No location-based demand data available.</p>
                <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                  Registered donation addresses will appear here as activity increases.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {demandAreas.map((area) => (
                  <div key={area.area} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                    <div>
                      <span className="font-bold text-slate-800 text-xs block max-w-[160px] truncate" title={area.area}>
                        {area.area}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold">{area.status}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-xs text-rose-600 block">{area.demandScore}%</span>
                      <span className="text-[9px] text-slate-400 font-mono">Demand Index</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grid: Expiring Lots & Actionable Suggestions */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Expiring lots list */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-4 flex flex-col justify-between">
          <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
            <Hourglass className="w-4 h-4 text-amber-600" /> Expiring Donations Near You
          </h4>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            {expiringLots.length === 0 ? (
              <div className="text-center text-slate-400 py-6 space-y-1">
                <p className="text-xs text-slate-500 font-bold">No donations are currently approaching expiry.</p>
                <p className="text-[10px] text-slate-400">All available food lots have safe shelf windows.</p>
              </div>
            ) : (
              expiringLots.map((lot) => (
                <div key={lot.id} className="bg-amber-50/50 border border-amber-200/50 p-3 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">{lot.foodName}</span>
                    <span className="text-[10px] text-slate-500">
                      Source: {lot.donorName} • Qty: {lot.quantityKg} KG
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-amber-800 font-extrabold text-xs font-mono block">{lot.hoursRemaining}h</span>
                    <span className="text-[9px] text-amber-600 font-bold uppercase tracking-wider font-mono">REMAINING</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Actionable suggestions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-4">
          <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4 text-emerald-600" /> Smart Action Recommendations
          </h4>

          <div className="space-y-2.5 text-xs text-slate-650 font-medium">
            {smartRecommendations.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-4">No recommendation can be generated from the current data.</p>
            ) : (
              smartRecommendations.map((rec, idx) => (
                <div key={idx} className="flex items-start gap-2 bg-slate-50 p-3 rounded-xl border border-slate-150">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <span className="text-slate-800 text-[11.5px] leading-relaxed">{rec}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
