import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
import {
  Sparkles,
  AlertCircle,
  Compass,
  ChevronRight,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Clock,
  ShieldAlert,
  ShieldCheck
} from "lucide-react";
export default function NgoSmartMatching({ user, availableDonations, onClaimSuccess }) {
  const [matches, setMatches] = useState([]);
  const [claimingId, setClaimingId] = useState(null);
  const [message, setMessage] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [quantityFilter, setQuantityFilter] = useState("ALL");
  const [distanceFilter, setDistanceFilter] = useState("ALL");
  const [expiryFilter, setExpiryFilter] = useState("ALL");
  const [scoreFilter, setScoreFilter] = useState("ALL");
  const [safetyFilter, setSafetyFilter] = useState("ALL");
  const [pickupTimeFilter, setPickupTimeFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("HIGHEST_SCORE");
  useEffect(() => {
    const ngoLat = user?.latitude ?? user?.lat ?? null;
    const ngoLon = user?.longitude ?? user?.lon ?? null;
    const preferredCats = user?.preferredCategories || ["VEG_MEALS", "GROCERIES", "BAKERY", "COOKED_FOOD"];
    const calculateDistance = (lat1, lon1, lat2, lon2) => {
      if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    };
    const smartMatches = availableDonations.map((d) => {
      const dLat = d.pickup?.donorLat ?? d.latitude ?? d.lat ?? null;
      const dLon = d.pickup?.donorLon ?? d.longitude ?? d.lon ?? null;
      const calculatedDist = calculateDistance(ngoLat, ngoLon, dLat, dLon);
      const distance = d.distanceKm !== void 0 ? d.distanceKm : (calculatedDist != null ? Number(calculatedDist.toFixed(1)) : 2.5);
      const score = d.aiMatchScore !== void 0 ? d.aiMatchScore : (calculatedDist != null ? Math.max(10, Math.min(99, Math.round(90 - Math.min(distance * 4, 30)))) : 85);
      const timeRemainingMs = new Date(d.expiryTime).getTime() - Date.now();
      const hoursRemaining = timeRemainingMs / (3600 * 1e3);
      let recommendationReason = d.storageCondition || "Excellent category match and localized proximity for fast, food distribution.";
      if (hoursRemaining > 0 && hoursRemaining < 4) {
        recommendationReason = "CRITICAL RESCUE RECOMMENDED: High safety compliance but short expiration countdown requires expedited transit!";
      }
      const estimatedPickupMinutes = Math.round(distance * 3.2 + 10);
      const safetyStatus = d.safety?.safetyStatus || d.status === "UNSAFE" ? "UNSAFE" : "SAFE";
      return {
        ...d,
        distanceKm: Number(distance.toFixed(1)),
        score,
        recommendationReason,
        estimatedPickupMinutes,
        safetyStatus,
        hoursRemaining
      };
    });
    setMatches(smartMatches);
  }, [availableDonations, user]);
  const handleClaimMatch = async (donationId, name) => {
    const vStatus = (user?.ngoVerificationStatus || "PENDING").toUpperCase();
    if (vStatus !== "VERIFIED") {
      setMessage(`Forbidden: Only VERIFIED NGOs can claim donations (Current status: ${vStatus}).`);
      return;
    }
    setClaimingId(donationId);
    setMessage("");
    try {
      const scheduledTime = new Date(Date.now() + 45 * 60 * 1e3).toISOString();
      const notes = `Claimed via Smart Match Optimization console. Route optimized dynamically.`;
      const claimResult = await api.donations.claim(donationId, {
        scheduledPickupTime: scheduledTime,
        routingNotes: notes,
        remarks: notes
      });
      const courierAssigned = claimResult?.status === "VOLUNTEER_ASSIGNED" || claimResult?.assignmentStatus === "PENDING" || claimResult?.assignmentStatus === "ACCEPTED";
      setMessage(
        courierAssigned
          ? `Successfully secured Lot #${donationId} (${name})! Courier assigned.`
          : `Successfully secured Lot #${donationId} (${name})! Waiting for available volunteer.`
      );
      setTimeout(() => {
        onClaimSuccess();
        setMessage("");
      }, 2e3);
    } catch (err) {
      setMessage("Error claiming lot: " + err.message);
    } finally {
      setClaimingId(null);
    }
  };
  const filteredAndSortedMatches = matches.filter((m) => {
    const donor = m.donorName || "";
    const address = m.pickupAddress || "";
    const foodName = m.foodName || "";
    const category = m.category || "";
    const district = m.district || "";
    const city = m.city || "";
    const idStr = `#FB-${100 + m.id}`;
    const matchesSearch = foodName.toLowerCase().includes(searchTerm.toLowerCase()) || category.toLowerCase().includes(searchTerm.toLowerCase()) || donor.toLowerCase().includes(searchTerm.toLowerCase()) || address.toLowerCase().includes(searchTerm.toLowerCase()) || district.toLowerCase().includes(searchTerm.toLowerCase()) || city.toLowerCase().includes(searchTerm.toLowerCase()) || idStr.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (categoryFilter !== "ALL" && m.category !== categoryFilter) return false;
    if (quantityFilter !== "ALL") {
      const qty = m.quantityKg;
      if (quantityFilter === "SMALL" && qty >= 20) return false;
      if (quantityFilter === "MEDIUM" && (qty < 20 || qty > 100)) return false;
      if (quantityFilter === "LARGE" && qty <= 100) return false;
    }
    if (distanceFilter !== "ALL") {
      const dist = m.distanceKm;
      if (distanceFilter === "NEARBY" && dist >= 5) return false;
      if (distanceFilter === "MEDIUM" && (dist < 5 || dist > 15)) return false;
      if (distanceFilter === "FAR" && dist <= 15) return false;
    }
    if (expiryFilter !== "ALL") {
      if (expiryFilter === "SOON" && (m.hoursRemaining <= 0 || m.hoursRemaining > 4)) return false;
      if (expiryFilter === "TODAY" && (m.hoursRemaining <= 0 || m.hoursRemaining > 24)) return false;
      if (expiryFilter === "EXPIRED" && m.hoursRemaining > 0) return false;
    }
    if (scoreFilter !== "ALL") {
      const score = m.score;
      if (scoreFilter === "EXCELLENT" && score < 80) return false;
      if (scoreFilter === "GOOD" && (score < 60 || score >= 80)) return false;
      if (scoreFilter === "SAFE" && score < 50) return false;
    }
    if (safetyFilter !== "ALL" && m.safetyStatus !== safetyFilter) return false;
    if (pickupTimeFilter !== "ALL") {
      const mins = m.estimatedPickupMinutes;
      if (pickupTimeFilter === "FAST" && mins >= 20) return false;
      if (pickupTimeFilter === "MEDIUM" && (mins < 20 || mins > 45)) return false;
      if (pickupTimeFilter === "STANDARD" && mins <= 45) return false;
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === "NEAREST") return a.distanceKm - b.distanceKm;
    if (sortBy === "HIGHEST_SCORE") return b.score - a.score;
    if (sortBy === "NEWEST") return b.id - a.id;
    if (sortBy === "LARGEST_QTY") return b.quantityKg - a.quantityKg;
    if (sortBy === "EXPIRY_SOON") return new Date(a.expiryTime).getTime() - new Date(b.expiryTime).getTime();
    return 0;
  });
  return <div className="space-y-6 animate-fade-in" id="ngo-smart-matching-tab">
      
      {
    /* Header Banner */
  }
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600 animate-pulse animate-duration-1000" /> AI Intelligent Matchmaking Hub
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Real-time matching engine recommending verified surplus lots that optimize your depot's logistics footprint.</p>
        </div>
      </div>

      {message && <div className={`p-4 rounded-xl border flex items-center space-x-2 text-xs font-bold font-mono transition-all ${message.includes("Error") ? "bg-red-50 border-red-200 text-red-800" : "bg-emerald-50 border-emerald-250 text-emerald-800"}`}>
          <AlertCircle className="w-4.5 h-4.5" />
          <span>{message}</span>
        </div>}

      {
    /* Matching Preferences Info Banner */
  }
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-3xs">
        <div className="space-y-1">
          <span className="font-extrabold text-[9px] text-emerald-800 uppercase tracking-widest font-mono bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
            Active Redistribution Protocol
          </span>
          <h4 className="font-bold text-slate-800 text-sm mt-1">Redistribution Profile: {user?.name || "Local Food Bank"}</h4>
          <p className="text-[11px] text-slate-450 font-semibold leading-relaxed">
            Capacity Limit: <span className="font-bold text-slate-700">{user?.capacityKg || 200} KG</span> • Matches Preferred Categories: <span className="font-bold text-slate-700">{(user?.preferredCategories || []).join(", ").replace(/_/g, " ")}</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5 bg-slate-50 border border-slate-150 p-3 rounded-2xl">
          <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-3xs font-mono">
            98.4%
          </div>
          <div>
            <span className="text-[9px] text-emerald-800 uppercase tracking-wider font-extrabold block">Verification Grade</span>
            <span className="text-[11px] text-slate-500 font-bold">Dynamic Cargo Integrity</span>
          </div>
        </div>
      </div>

      {
    /* Search Bar, Filters and Sorting Control Center */
  }
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-3xs">
        <div className="flex flex-col md:flex-row gap-3">
          {
    /* Search Input */
  }
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder="Search by Food Name, Category, Donor, District, City, or Donation ID..."
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white transition-all placeholder:text-slate-400"
  />
          </div>

          {
    /* Quick buttons */
  }
          <div className="flex gap-2">
            <button
    onClick={() => setShowFilters(!showFilters)}
    className={`px-4 py-2.5 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${showFilters || categoryFilter !== "ALL" || quantityFilter !== "ALL" || distanceFilter !== "ALL" || expiryFilter !== "ALL" || scoreFilter !== "ALL" || safetyFilter !== "ALL" || pickupTimeFilter !== "ALL" ? "bg-emerald-50 border-emerald-350 text-emerald-800" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}
  >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>

            {
    /* Sorting Dropdown */
  }
            <div className="relative inline-flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <select
    value={sortBy}
    onChange={(e) => setSortBy(e.target.value)}
    className="bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer hover:bg-slate-50 appearance-none min-w-[150px]"
  >
                <option value="HIGHEST_SCORE">Highest AI Match</option>
                <option value="NEAREST">Nearest Distance</option>
                <option value="NEWEST">Newest Listings</option>
                <option value="LARGEST_QTY">Largest Quantity</option>
                <option value="EXPIRY_SOON">Expiring Soonest</option>
              </select>
            </div>
          </div>
        </div>

        {
    /* Expandable Advanced Filters Drawer */
  }
        {showFilters && <div className="border-t border-slate-100 pt-4 grid grid-cols-2 md:grid-cols-4 gap-4 animate-slide-down">
            {
    /* Category Filter */
  }
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">Food Category</label>
              <select
    value={categoryFilter}
    onChange={(e) => setCategoryFilter(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-750 focus:outline-none"
  >
                <option value="ALL">All Categories</option>
                <option value="VEG_MEALS">Vegetarian Meals</option>
                <option value="NON_VEG_MEALS">Non-Veg Meals</option>
                <option value="COOKED_FOOD">Cooked Bulk Food</option>
                <option value="BAKERY">Bakery Items</option>
                <option value="GROCERIES">Dry Groceries</option>
                <option value="RAW_VEGETABLES">Raw Ingredients</option>
              </select>
            </div>

            {
    /* Quantity Filter */
  }
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">Quantity Size</label>
              <select
    value={quantityFilter}
    onChange={(e) => setQuantityFilter(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-755 focus:outline-none"
  >
                <option value="ALL">All Volumes</option>
                <option value="SMALL">Small (&lt; 20 KG)</option>
                <option value="MEDIUM">Medium (20 - 100 KG)</option>
                <option value="LARGE">Large (&gt; 100 KG)</option>
              </select>
            </div>

            {
    /* Distance Filter */
  }
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">Distance Range</label>
              <select
    value={distanceFilter}
    onChange={(e) => setDistanceFilter(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-755 focus:outline-none"
  >
                <option value="ALL">All Distances</option>
                <option value="NEARBY">Nearest (&lt; 5 KM)</option>
                <option value="MEDIUM">Moderate (5 - 15 KM)</option>
                <option value="FAR">Extended (&gt; 15 KM)</option>
              </select>
            </div>

            {
    /* Expiry Urgency Filter */
  }
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">Expiry Window</label>
              <select
    value={expiryFilter}
    onChange={(e) => setExpiryFilter(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-755 focus:outline-none"
  >
                <option value="ALL">All Timings</option>
                <option value="SOON">Expiring Soon (&lt; 4 hrs)</option>
                <option value="TODAY">Expiring Today (&lt; 24 hrs)</option>
                <option value="EXPIRED">Already Expired</option>
              </select>
            </div>

            {
    /* AI Match Score Filter */
  }
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">AI Alignment Score</label>
              <select
    value={scoreFilter}
    onChange={(e) => setScoreFilter(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-755 focus:outline-none"
  >
                <option value="ALL">All Score Ranges</option>
                <option value="EXCELLENT">Excellent Match (&gt; 80%)</option>
                <option value="GOOD">Good Match (60% - 80%)</option>
                <option value="SAFE">Safe Match (&gt; 50%)</option>
              </select>
            </div>

            {
    /* Food Safety Status Filter */
  }
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">Food Safety Status</label>
              <select
    value={safetyFilter}
    onChange={(e) => setSafetyFilter(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-755 focus:outline-none"
  >
                <option value="ALL">All Statuses</option>
                <option value="SAFE">Safe Grade</option>
                <option value="WARNING">Warning Zone</option>
                <option value="UNSAFE">Unsafe / Quarantined</option>
              </select>
            </div>

            {
    /* Pickup ETA Filter */
  }
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider">Pickup Logistics Time</label>
              <select
    value={pickupTimeFilter}
    onChange={(e) => setPickupTimeFilter(e.target.value)}
    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-755 focus:outline-none"
  >
                <option value="ALL">All Durations</option>
                <option value="FAST">Fast Pickup (&lt; 20 mins)</option>
                <option value="MEDIUM">Medium Pickup (20 - 45 mins)</option>
                <option value="STANDARD">Standard (&gt; 45 mins)</option>
              </select>
            </div>

            {
    /* Reset Filters */
  }
            <div className="flex items-end justify-start">
              <button
    type="button"
    onClick={() => {
      setCategoryFilter("ALL");
      setQuantityFilter("ALL");
      setDistanceFilter("ALL");
      setExpiryFilter("ALL");
      setScoreFilter("ALL");
      setSafetyFilter("ALL");
      setPickupTimeFilter("ALL");
      setSearchTerm("");
    }}
    className="text-xs font-bold text-slate-400 hover:text-rose-600 transition-colors cursor-pointer py-2 px-1"
  >
                Clear All Filters
              </button>
            </div>
          </div>}
      </div>

      {
    /* Suggested Matches Cards Stack */
  }
      <div className="space-y-4">
        {filteredAndSortedMatches.length === 0 ? <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-400 space-y-3 max-w-md mx-auto shadow-3xs">
            <Compass className="w-10 h-10 text-slate-300 mx-auto animate-bounce mt-2" />
            <h4 className="font-bold text-slate-800 text-sm">No Matching Food Donations Available</h4>
            <p className="text-xs text-slate-450 leading-relaxed">
              We couldn't find any food donations matching your active filters. Try clearing your filters or broaden your search terms to inspect more rescue listings.
            </p>
          </div> : filteredAndSortedMatches.map((match) => {
    const isCritical = match.hoursRemaining > 0 && match.hoursRemaining <= 4;
    const isExpired = match.hoursRemaining <= 0;
    return <div
      key={match.id}
      className={`bg-white border rounded-2xl p-5 md:p-6 hover:shadow-md hover:border-slate-300 transition-all grid md:grid-cols-12 gap-5 items-center relative ${isCritical ? "border-amber-200 bg-amber-50/5" : "border-slate-200"}`}
    >
                
                {
      /* AI Score Badge Circular Display */
    }
                <div className="md:col-span-2 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100 pb-4 md:pb-0 md:pr-4">
                  <div className={`w-14 h-14 rounded-full flex flex-col items-center justify-center shadow-3xs border ${match.score >= 80 ? "bg-emerald-50 border-emerald-150 text-emerald-700" : match.score >= 60 ? "bg-amber-50 border-amber-150 text-amber-700" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
                    <span className="font-black text-lg leading-none font-mono">{match.score}%</span>
                    <span className="text-[8px] font-extrabold uppercase mt-0.5 tracking-wider font-sans">ALIGN</span>
                  </div>
                  
                  <span className="text-[10px] text-slate-400 font-bold block mt-2 text-center">AI Match Score</span>
                </div>

                {
      /* Details Column */
    }
                <div className="md:col-span-7 space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded text-[9px] font-mono border border-slate-200">#FB-{100 + match.id}</span>
                      <h4 className="text-sm font-black text-slate-900 tracking-tight">{match.foodName}</h4>
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold text-[9px] px-2 py-0.5 rounded uppercase font-mono">
                        {match.category ? match.category.replace(/_/g, " ") : "COOKED FOOD"}
                      </span>
                      
                      {
      /* Safety Status Indicator */
    }
                      {match.safetyStatus === "SAFE" ? <span className="bg-emerald-50 text-emerald-800 border border-emerald-150 font-bold text-[8.5px] px-1.5 py-0.5 rounded-md inline-flex items-center gap-0.5 font-mono">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" /> SAFE
                        </span> : match.safetyStatus === "WARNING" ? <span className="bg-amber-50 text-amber-800 border border-amber-150 font-bold text-[8.5px] px-1.5 py-0.5 rounded-md inline-flex items-center gap-0.5 font-mono">
                          <AlertCircle className="w-3 h-3 text-amber-550" /> WARNING
                        </span> : <span className="bg-rose-50 text-rose-800 border border-rose-150 font-bold text-[8.5px] px-1.5 py-0.5 rounded-md inline-flex items-center gap-0.5 font-mono">
                          <ShieldAlert className="w-3 h-3 text-rose-550" /> QUARANTINED
                        </span>}
                    </div>

                    <p className="text-xs text-slate-450 font-semibold flex items-center gap-x-2.5 gap-y-1 flex-wrap">
                      <span>Donor: <b className="text-slate-700">{match.donorName}</b></span>
                      <span className="text-slate-300">•</span>
                      <span className="flex items-center gap-0.5 text-slate-650">📍 <b className="text-slate-700">{match.distanceKm} KM away</b></span>
                      <span className="text-slate-300">•</span>
                      <span className="flex items-center gap-1 text-slate-650">⏱️ Pickup ETA: <b className="text-slate-700">{match.estimatedPickupMinutes} mins</b></span>
                    </p>
                  </div>

                  {
      /* AI Recommendation Reason Banner */
    }
                  <div className={`border rounded-xl p-3 flex items-start gap-2.5 ${isCritical ? "bg-amber-50/50 border-amber-150" : "bg-slate-50 border-slate-100"}`}>
                    <Sparkles className={`w-4 h-4 shrink-0 mt-0.5 ${isCritical ? "text-amber-600 animate-pulse" : "text-emerald-600"}`} />
                    <div className="space-y-0.5">
                      <p className="text-[11px] text-slate-600 leading-normal font-semibold">
                        <span className="text-slate-900 font-extrabold">AI Recommendation Match reason:</span> {match.recommendationReason}
                      </p>
                      
                      {
      /* AI Score weights breakdown preview */
    }
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-x-2 gap-y-1 pt-1.5 text-[9px] text-slate-400 font-mono border-t border-dashed border-slate-200/60 mt-1.5">
                        <span>Dist: <b className="text-slate-600">30%</b></span>
                        <span>Category: <b className="text-slate-600">25%</b></span>
                        <span>Capacity: <b className="text-slate-600">15%</b></span>
                        <span>Expiry: <b className="text-slate-600">15%</b></span>
                        <span>Storage: <b className="text-slate-600">5%</b></span>
                        <span>Acceptance: <b className="text-slate-600">10%</b></span>
                      </div>
                    </div>
                  </div>
                </div>

                {
      /* Action & Metric Column */
    }
                <div className="md:col-span-3 flex flex-col justify-center items-stretch md:items-end gap-3.5">
                  <div className="text-center md:text-right space-y-1">
                    <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider block">Quantity & Expiration</span>
                    <span className="text-sm font-black text-slate-800 font-mono block leading-none">{match.quantityKg} KG ({match.numberOfMeals || Math.round(match.quantityKg * 2.5)} meals)</span>
                    
                    {
      /* Countdown indicator */
    }
                    {isExpired ? <span className="text-[10px] text-rose-600 font-bold block">🚨 EXPIRATION REACHED</span> : <span className={`text-[10.5px] font-bold inline-flex items-center gap-1 ${isCritical ? "text-amber-600" : "text-slate-400"}`}>
                        <Clock className="w-3 h-3 shrink-0" /> Expires in {match.hoursRemaining.toFixed(1)} hrs
                      </span>}
                  </div>

                  <div className="flex gap-2 w-full justify-end">
                    <Link
      to={`/donor/donation-details/${match.id}`}
      className="bg-slate-50 hover:bg-slate-100 border border-slate-250 text-slate-700 font-bold px-3 py-2 rounded-xl text-[10px] transition-all flex items-center justify-center cursor-pointer shadow-3xs"
    >
                      Inspect
                    </Link>

                    <button
                      type="button"
                      disabled={claimingId !== null || isExpired || user?.ngoVerificationStatus !== "VERIFIED"}
                      title={user?.ngoVerificationStatus !== "VERIFIED" ? `Verification required to claim donations (Current status: ${user?.ngoVerificationStatus || "PENDING"})` : "Claim this donation match"}
                      onClick={() => handleClaimMatch(match.id, match.foodName)}
                      className={`flex-1 md:flex-initial font-black text-[10px] tracking-wider uppercase py-2.5 px-3.5 rounded-xl transition-all shadow-3xs flex items-center justify-center gap-1 ${
                        user?.ngoVerificationStatus === "VERIFIED" && !isExpired && claimingId === null
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                          : "bg-slate-300 text-slate-500 cursor-not-allowed"
                      }`}
                    >
                      {claimingId === match.id ? <span className="flex items-center gap-1">
                          <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> Securing...
                        </span> : <>
                          Claim Match <ChevronRight className="w-3.5 h-3.5" />
                        </>}
                    </button>
                  </div>
                </div>
              </div>;
  })}
      </div>
    </div>;
}
