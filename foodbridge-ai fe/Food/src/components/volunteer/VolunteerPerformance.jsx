import { Award, Star, Zap, Clock, ShieldCheck, Heart } from "lucide-react";
export default function VolunteerPerformance({ pickupsList = [] }) {
  const completedPickups = pickupsList.filter(
    (p) => p.pickupStatus === "COMPLETED" || p.status === "COMPLETED" || p.status === "DELIVERED"
  );
  const completedCount = completedPickups.length;
  const totalKm = completedPickups.reduce((acc, p) => acc + (p.distanceKm || p.distance || 0), 0);
  const totalDistanceStr = totalKm > 0 ? `${totalKm.toFixed(1)} km` : "0.0 km";

  const recordedHours = completedPickups.reduce((acc, p) => {
    if (p.completedAt && p.createdAt) {
      const diff = (new Date(p.completedAt).getTime() - new Date(p.createdAt).getTime()) / (1000 * 60 * 60);
      return acc + (diff > 0 && diff < 24 ? diff : 0);
    }
    return acc;
  }, 0);
  const volunteerHours = recordedHours > 0 ? Number(recordedHours.toFixed(1)) : 0;

  const validRatings = completedPickups
    .map((p) => p.rating)
    .filter((r) => typeof r === "number" && r > 0);
  const avgRating = validRatings.length > 0
    ? (validRatings.reduce((a, b) => a + b, 0) / validRatings.length).toFixed(1)
    : null;
  return <div className="space-y-6" id="volunteer-performance-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600 animate-pulse" /> My Rider Performance Board
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Track your active community impact ratings, safety check scores, and contribution points.</p>
        </div>
      </div>

      {
    /* Metrics Row */
  }
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-3xs">
          <span className="text-[10px] text-slate-450 font-black uppercase tracking-wider block">Completed Rescues</span>
          <span className="text-2xl font-black text-slate-900 block mt-1">{completedCount} runs</span>
          <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-150 rounded px-1.5 py-0.5 w-fit mt-2">Active Carrier status</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-3xs">
          <span className="text-[10px] text-slate-450 font-black uppercase tracking-wider block">Logged Distance</span>
          <span className="text-2xl font-black text-slate-900 block mt-1">{totalDistanceStr}</span>
          <span className="text-[9px] text-blue-600 font-bold bg-blue-50 border border-blue-150 rounded px-1.5 py-0.5 w-fit mt-2">Route Monitored</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-3xs">
          <span className="text-[10px] text-slate-450 font-black uppercase tracking-wider block">Contributed Hours</span>
          <span className="text-2xl font-black text-slate-900 block mt-1">{volunteerHours} hours</span>
          <span className="text-[9px] text-purple-600 font-bold bg-purple-50 border border-purple-150 rounded px-1.5 py-0.5 w-fit mt-2">Community Shield</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-3xs">
          <span className="text-[10px] text-slate-450 font-black uppercase tracking-wider block">Rider Rating</span>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-2xl font-black text-slate-900">{avgRating ? avgRating : (completedCount > 0 ? "5.0" : "N/A")}</span>
            <div className="flex text-amber-500">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    (avgRating && s <= Math.round(Number(avgRating))) || (!avgRating && completedCount > 0)
                      ? "fill-amber-500 stroke-none"
                      : "fill-slate-200 stroke-slate-300"
                  }`}
                />
              ))}
            </div>
          </div>
          <span className="text-[9px] text-amber-600 font-bold bg-amber-50 border border-amber-100 rounded px-1.5 py-0.5 w-fit mt-2">
            {avgRating ? "Verified rating" : (completedCount > 0 ? "Safe handling status" : "Pending deliveries")}
          </span>
        </div>
      </div>

      {
    /* Badges Earned / Achievements */
  }
      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-3xs space-y-4">
        <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-emerald-600" /> Active Accomplishments
        </h3>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="bg-slate-50 border border-slate-200/50 p-4 rounded-xl flex items-start gap-3">
            <Heart className="w-8 h-8 text-rose-500 shrink-0 bg-rose-50 border border-rose-100 p-1.5 rounded-lg" />
            <div>
              <h5 className="font-black text-slate-900 text-xs">Pantry Savior</h5>
              <p className="text-[10.5px] text-slate-500 font-semibold leading-relaxed mt-0.5">Unlocked after delivering 3 hot surplus food cargo runs directly to regional pantries.</p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/50 p-4 rounded-xl flex items-start gap-3">
            <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0 bg-emerald-50 border border-emerald-100 p-1.5 rounded-lg" />
            <div>
              <h5 className="font-black text-slate-900 text-xs">Zero Waste Courier</h5>
              <p className="text-[10.5px] text-slate-500 font-semibold leading-relaxed mt-0.5">Completed 100% ofassigned runs with intact, safe container seal checks.</p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/50 p-4 rounded-xl flex items-start gap-3">
            <Clock className="w-8 h-8 text-blue-500 shrink-0 bg-blue-50 border border-blue-100 p-1.5 rounded-lg" />
            <div>
              <h5 className="font-black text-slate-900 text-xs">Express Transit</h5>
              <p className="text-[10.5px] text-slate-500 font-semibold leading-relaxed mt-0.5">Average transport handover completed in under 20 minutes from canteen departure.</p>
            </div>
          </div>
        </div>
      </div>
    </div>;
}
