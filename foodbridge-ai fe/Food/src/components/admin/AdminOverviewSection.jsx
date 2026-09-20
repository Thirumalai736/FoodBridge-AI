import { useState } from "react";
import {
  Users,
  HeartHandshake,
  Building2,
  Bike,
  PackageCheck,
  Truck,
  Clock,
  Scale,
  Utensils,
  AlertTriangle,
  UserX,
  Activity,
  BarChart2,
  TrendingUp
} from "lucide-react";
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  AreaChart,
  Area
} from "recharts";
export default function AdminOverviewSection({ analytics, usersList, globalDonations }) {
  const [timeframe, setTimeframe] = useState("MONTHLY");
  const totalUsers = usersList.length;
  const totalDonors = usersList.filter((u) => u.role === "DONOR").length;
  const totalNgos = usersList.filter((u) => u.role === "NGO").length;
  const totalVolunteers = usersList.filter((u) => u.role === "VOLUNTEER").length;
  const totalActiveDonations = globalDonations.filter((d) => d.status === "PENDING" || d.status === "CLAIMED" || d.status === "IN_TRANSIT" || d.status === "ASSIGNED" || d.status === "PICKED_UP").length;
  const totalCompletedDonations = globalDonations.filter((d) => d.status === "COMPLETED" || d.status === "DELIVERED").length;
  const totalPendingDonations = globalDonations.filter((d) => d.status === "PENDING" || d.status === "CREATED").length;
  const totalFoodSavedKg = analytics?.totalSurplusRescuedKg ?? globalDonations.filter((d) => d.status === "COMPLETED" || d.status === "DELIVERED").reduce((acc, curr) => acc + (curr.quantityKg || 0), 0);
  const totalMealsServed = analytics?.totalMealsServed ?? Math.round(totalFoodSavedKg * 2.5);
  const aiFlaggedUsers = usersList.filter((u) => u.trustScore != null && u.trustScore < 60).length;
  const suspendedAccounts = usersList.filter((u) => u.status === "SUSPENDED" || u.status === "BANNED" || u.status === "REJECTED").length;
  const onlineUsers = usersList.filter((u) => u.status === "ACTIVE").length;
  // Real dynamic daily data (last 7 days)
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const now = new Date();
  const dailyData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    const dayLabel = daysOfWeek[d.getDay()];
    const dateStr = d.toISOString().split("T")[0];
    const matchingDonations = globalDonations.filter((don) => {
      if (!don.createdAt) return false;
      return don.createdAt.startsWith(dateStr);
    });
    const completedDonations = matchingDonations.filter((don) => don.status === "COMPLETED" || don.status === "DELIVERED");
    const savedKg = completedDonations.reduce((sum, don) => sum + (don.quantityKg || 0), 0);
    return {
      label: dayLabel,
      donations: matchingDonations.length,
      completed: completedDonations.length,
      savedKg
    };
  });

  // Real dynamic weekly data (last 4 weeks)
  const weeklyData = [1, 2, 3, 4].map((w, idx) => {
    const startOffset = (4 - idx) * 7;
    const endOffset = (3 - idx) * 7;
    const start = new Date(now.getTime() - startOffset * 24 * 60 * 60 * 1000);
    const end = new Date(now.getTime() - endOffset * 24 * 60 * 60 * 1000);
    const matching = globalDonations.filter((don) => {
      if (!don.createdAt) return false;
      const t = new Date(don.createdAt).getTime();
      return t >= start.getTime() && t < end.getTime();
    });
    const completed = matching.filter((don) => don.status === "COMPLETED" || don.status === "DELIVERED");
    const savedKg = completed.reduce((sum, don) => sum + (don.quantityKg || 0), 0);
    return {
      label: `Week ${w}`,
      donations: matching.length,
      completed: completed.length,
      savedKg
    };
  });

  // Real dynamic monthly data
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyData = analytics?.monthlyDonations && analytics.monthlyDonations.length > 0
    ? analytics.monthlyDonations
    : Array.from({ length: 6 }, (_, idx) => {
        const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
        const mLabel = monthNames[d.getMonth()];
        const y = d.getFullYear();
        const m = d.getMonth();
        const matching = globalDonations.filter((don) => {
          if (!don.createdAt) return false;
          const dt = new Date(don.createdAt);
          return dt.getFullYear() === y && dt.getMonth() === m;
        });
        const completed = matching.filter((don) => don.status === "COMPLETED" || don.status === "DELIVERED");
        const savedKg = completed.reduce((sum, don) => sum + (don.quantityKg || 0), 0);
        return {
          month: mLabel,
          donated: matching.length,
          saved: completed.length,
          meals: Math.round(savedKg * 2.5)
        };
      });

  const currentChartData = timeframe === "DAILY" ? dailyData : timeframe === "WEEKLY" ? weeklyData : monthlyData;

  // Real dynamic user trends data
  const userTrendsData = Array.from({ length: 6 }, (_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1);
    const mLabel = monthNames[d.getMonth()];
    const y = d.getFullYear();
    const m = d.getMonth();
    const usersUpTo = usersList.filter((u) => {
      if (!u.createdAt && !u.registrationDate) return true;
      const dt = new Date(u.createdAt || u.registrationDate);
      return !isNaN(dt.getTime()) ? dt <= new Date(y, m + 1, 0) : true;
    });
    return {
      month: mLabel,
      Donors: usersUpTo.filter((u) => u.role === "DONOR").length,
      NGOs: usersUpTo.filter((u) => u.role === "NGO").length,
      Volunteers: usersUpTo.filter((u) => u.role === "VOLUNTEER").length
    };
  });

  // Real volunteer performance from globalDonations & usersList
  const volunteerMap = {};
  globalDonations.forEach((d) => {
    const vName = d.volunteerName || d.assignedVolunteerName;
    if (!vName) return;
    if (!volunteerMap[vName]) {
      volunteerMap[vName] = { name: vName, completed: 0, total: 0 };
    }
    volunteerMap[vName].total++;
    if (d.status === "COMPLETED" || d.status === "DELIVERED") {
      volunteerMap[vName].completed++;
    }
  });
  if (Object.keys(volunteerMap).length === 0) {
    usersList.filter((u) => u.role === "VOLUNTEER").forEach((u) => {
      const name = u.name || u.fullName || u.username;
      if (name && !volunteerMap[name]) {
        volunteerMap[name] = { name, completed: u.completedDeliveries || 0, total: u.completedDeliveries || 0 };
      }
    });
  }
  const volunteerPerformance = Object.values(volunteerMap).map((v) => ({
    name: v.name,
    completed: v.completed,
    onTimeRate: v.total > 0 ? Math.round((v.completed / v.total) * 100) : 100,
    avgDelayMins: 0
  })).slice(0, 5);

  // Real NGO redistribution impact from globalDonations & usersList
  const ngoMap = {};
  globalDonations.forEach((d) => {
    const nName = d.claimedNgoName || d.ngoName;
    if (!nName) return;
    if (!ngoMap[nName]) {
      ngoMap[nName] = { name: nName, claimedKg: 0, count: 0 };
    }
    ngoMap[nName].claimedKg += (d.quantityKg || 0);
    ngoMap[nName].count++;
  });
  if (Object.keys(ngoMap).length === 0) {
    usersList.filter((u) => u.role === "NGO").forEach((u) => {
      const name = u.name || u.ngoName || u.organizationName || u.username;
      if (name && !ngoMap[name]) {
        ngoMap[name] = { name, claimedKg: 0, count: 0 };
      }
    });
  }
  const ngoPerformance = Object.values(ngoMap).map((n) => ({
    name: n.name,
    claimedKg: Math.round(n.claimedKg),
    mealsServed: Math.round(n.claimedKg * 2.5),
    responseScore: n.count > 0 ? 100 : 0
  })).slice(0, 5);

  const roleDistribution = [
    { name: "Donors", value: totalDonors, color: "#10B981" },
    { name: "NGOs", value: totalNgos, color: "#3B82F6" },
    { name: "Volunteers", value: totalVolunteers, color: "#8B5CF6" },
    { name: "Admins", value: usersList.filter((u) => u.role === "ADMIN").length || 1, color: "#F59E0B" }
  ];
  return <div className="space-y-8" id="admin-overview-section">
      {
    /* 12 Dashboard Summary Cards */
  }
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" /> Executive System Metrics
            </h3>
            <p className="text-xs text-slate-500">Real-time telemetry across all platform operational nodes.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            System Live Monitor
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-emerald-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Users</span>
              <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalUsers}</p>
            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5 mt-1">
              <TrendingUp className="w-3 h-3" /> {onlineUsers} active accounts
            </span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-emerald-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Donors</span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <HeartHandshake className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalDonors}</p>
            <span className="text-[10px] text-slate-400 font-semibold mt-1 block">Hotels, Messes, Caterers</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-blue-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total NGOs</span>
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalNgos}</p>
            <span className="text-[10px] text-blue-600 font-bold mt-1 block">Verified Canteens</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-purple-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Volunteers</span>
              <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                <Bike className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalVolunteers}</p>
            <span className="text-[10px] text-purple-600 font-bold mt-1 block">Active Couriers</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-amber-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Lots</span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalActiveDonations}</p>
            <span className="text-[10px] text-amber-600 font-bold mt-1 block">Claimed / In-Transit</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-emerald-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Completed</span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <PackageCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalCompletedDonations}</p>
            <span className="text-[10px] text-emerald-600 font-bold mt-1 block">100% Verified Runs</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-slate-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending</span>
              <div className="p-2 rounded-xl bg-slate-100 text-slate-600">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalPendingDonations}</p>
            <span className="text-[10px] text-slate-400 font-semibold mt-1 block">Awaiting Match</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-teal-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Food Saved</span>
              <div className="p-2 rounded-xl bg-teal-50 text-teal-600">
                <Scale className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalFoodSavedKg.toLocaleString()} kg</p>
            <span className="text-[10px] text-teal-600 font-bold mt-1 block">Landfill Diverted</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-indigo-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Meals Served</span>
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <Utensils className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{totalMealsServed.toLocaleString()}</p>
            <span className="text-[10px] text-indigo-600 font-bold mt-1 block">Direct Impact</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-rose-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">AI Flagged</span>
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{aiFlaggedUsers}</p>
            <span className="text-[10px] text-rose-600 font-bold mt-1 block">Requires Review</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-red-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Suspended</span>
              <div className="p-2 rounded-xl bg-red-50 text-red-600">
                <UserX className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{suspendedAccounts}</p>
            <span className="text-[10px] text-red-600 font-bold mt-1 block">Banned / Restrained</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-3xs hover:border-emerald-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Online Users</span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{onlineUsers}</p>
            <span className="text-[10px] text-emerald-600 font-bold mt-1 block">Active Sessions</span>
          </div>
        </div>
      </div>

      {
    /* Interactive Display Charts Section */
  }
      <div className="grid lg:grid-cols-2 gap-6">
        {
    /* Donation Volume Trends Chart */
  }
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <h4 className="font-black text-slate-900 text-sm tracking-tight flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-emerald-600" /> Food Rescue & Redistribution Volume
              </h4>
              <p className="text-xs text-slate-500">Surplus lots created vs completed meals redistributed over time.</p>
            </div>
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
              {["DAILY", "WEEKLY", "MONTHLY"].map((tf) => <button
    key={tf}
    onClick={() => setTimeframe(tf)}
    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${timeframe === tf ? "bg-white text-slate-900 shadow-3xs" : "text-slate-500 hover:text-slate-900"}`}
  >
                  {tf}
                </button>)}
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={currentChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorDonations" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey={timeframe === "MONTHLY" ? "month" : "label"} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }} />
                <Area type="monotone" dataKey={timeframe === "MONTHLY" ? "donated" : "donations"} name="Surplus Lots" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorDonations)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {
    /* User Registration Trends Chart */
  }
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-black text-slate-900 text-sm tracking-tight flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" /> User Registration Trends
              </h4>
              <p className="text-xs text-slate-500">Cumulative platform onboarding across Donors, NGOs, and Volunteers.</p>
            </div>
            <span className="text-xs font-bold text-slate-400 font-mono">Q1-Q2 2026</span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userTrendsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e2e8f0", fontSize: "12px" }} />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                <Line type="monotone" dataKey="Donors" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="NGOs" stroke="#3B82F6" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="Volunteers" stroke="#8B5CF6" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {
    /* Volunteer vs NGO Performance Cards Grid */
  }
      <div className="grid lg:grid-cols-2 gap-6">
        {
    /* Volunteer Performance */
  }
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-black text-slate-900 text-sm tracking-tight flex items-center gap-2">
                <Bike className="w-4 h-4 text-purple-600" /> Volunteer Transit Performance
              </h4>
              <p className="text-xs text-slate-500">On-time delivery percentages and delay metrics.</p>
            </div>
            <span className="bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full text-xs font-bold border border-purple-200">
              {volunteerPerformance.length} Couriers Active
            </span>
          </div>

          <div className="space-y-3">
            {volunteerPerformance.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center font-medium">No volunteer transit runs recorded yet.</p>
            ) : (
              volunteerPerformance.map((vol, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-200/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center">
                      #{idx + 1}
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-900 text-xs">{vol.name}</h5>
                      <span className="text-[10px] text-slate-400 font-medium">{vol.completed} completed runs</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-emerald-600 block">{vol.onTimeRate}% Success</span>
                    <span className="text-[10px] text-slate-400">{vol.completed} deliveries</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {
    /* NGO Redistribution Performance */
  }
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-black text-slate-900 text-sm tracking-tight flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" /> NGO Redistribution Impact
              </h4>
              <p className="text-xs text-slate-500">Claimed volume and meal distribution throughput.</p>
            </div>
            <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full text-xs font-bold border border-blue-200">
              {ngoPerformance.length} Pantries Active
            </span>
          </div>

          <div className="space-y-3">
            {ngoPerformance.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center font-medium">No NGO redistribution records recorded yet.</p>
            ) : (
              ngoPerformance.map((ngo, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-200/60 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                      #{idx + 1}
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-900 text-xs">{ngo.name}</h5>
                      <span className="text-[10px] text-slate-400 font-medium">{ngo.claimedKg} kg claimed</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-indigo-600 block">{ngo.mealsServed} Meals</span>
                    <span className="text-[10px] text-slate-400">Score: {ngo.responseScore}/100</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>;
}
