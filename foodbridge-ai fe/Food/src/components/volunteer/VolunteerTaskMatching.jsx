import { useState, useEffect } from "react";
import { api } from "../../services/api";
import { Compass, CheckCircle2, ChevronRight } from "lucide-react";
export default function VolunteerTaskMatching({
  user,
  availableDonations,
  gpsLat,
  gpsLon,
  onSelfAssignSuccess
}) {
  const [unassignedPickups, setUnassignedPickups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [assigningId, setAssigningId] = useState(null);
  const [message, setMessage] = useState("");
  const getDistanceInMiles = (lat1, lon1, lat2, lon2) => {
    const R = 3958.8;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };
  useEffect(() => {
    api.pickups.getAll().then((records) => {
      const unassigned = records.filter((p) => !p.volunteerId && p.pickupStatus !== "COMPLETED");
      setUnassignedPickups(unassigned);
    }).catch((e) => console.error("Error loading unassigned pickups", e));
  }, [availableDonations]);
  const handleSelfAssign = async (pickupId) => {
    setAssigningId(pickupId);
    setMessage("");
    try {
      await api.pickups.assignVolunteer(pickupId, user.profileId);
      setMessage("Mission accepted successfully! Route details updated inside your logistics panel.");
      setTimeout(() => {
        onSelfAssignSuccess();
        setMessage("");
      }, 2e3);
    } catch (err) {
      setMessage("Error assigning mission: " + err.message);
    } finally {
      setAssigningId(null);
    }
  };
  return <div className="space-y-6" id="volunteer-matching-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600 animate-pulse" /> Pickup Requests
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Claim active food rescue dispatches nearby or coordinate open municipal deliveries.</p>
        </div>
      </div>

      {message && <div className="bg-slate-900 border border-emerald-500 text-emerald-400 p-4 rounded-xl flex items-center gap-2 text-xs font-bold font-mono">
          <CheckCircle2 className="w-4 h-4" />
          <span>{message}</span>
        </div>}

      {
    /* Grid displaying open tasks */
  }
      <div className="space-y-4">
        <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-400">Available Logistics Missions</h3>
        
        {unassignedPickups.length === 0 ? <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-slate-400 space-y-2 max-w-md mx-auto my-6">
            <Compass className="w-10 h-10 text-slate-350 mx-auto" />
            <h4 className="font-bold text-slate-800 text-sm">No Open Missions</h4>
            <p className="text-xs text-slate-450">All registered NGO depots are currently matched with active courier riders. Check back shortly as banquets post new surplus batches.</p>
          </div> : <div className="space-y-4">
            {unassignedPickups.map((p) => {
              const targetLat = p.donorLat ?? p.latitude ?? p.lat;
              const targetLon = p.donorLon ?? p.longitude ?? p.lon;
              const distanceText = (gpsLat && gpsLon && targetLat && targetLon)
                ? `${getDistanceInMiles(gpsLat, gpsLon, targetLat, targetLon).toFixed(1)} miles away`
                : (p.distanceKm != null ? `${(p.distanceKm * 0.621371).toFixed(1)} miles away` : "Distance pending");
              return <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 hover:shadow-sm hover:border-slate-300 transition-all flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 relative"
              >
                            <div className="space-y-2.5 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded text-[9px] font-mono">Mission #{p.id}</span>
                                <h4 className="font-black text-slate-900 text-sm">Rescue for: {p.ngoName}</h4>
                                <span className="bg-emerald-50 text-emerald-700 font-bold text-[9px] px-2 py-0.5 rounded uppercase font-mono border border-emerald-150">
                                  {p.pickupStatus}
                                </span>
                              </div>

                              <div className="grid sm:grid-cols-2 gap-2 text-xs font-semibold text-slate-600">
                                <div>
                                  <span className="text-[10px] text-slate-450 uppercase block font-mono">Donor Facility</span>
                                  <span className="text-slate-800">{p.donorName || "Not provided"}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 uppercase block font-mono">Distance proximity</span>
                                  <span className="text-emerald-600">{distanceText}</span>
                                </div>
                              </div>
                  </div>

                  <div className="flex flex-col justify-center items-stretch md:items-end gap-2 shrink-0 md:border-l md:border-slate-100 md:pl-6">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block tracking-wider text-center md:text-right">Estimated Ride</span>
                    <span className="text-xs font-black text-slate-800 text-center md:text-right">{p.eta || "Not provided"}</span>
                    
                    <button
      onClick={() => handleSelfAssign(p.id)}
      disabled={assigningId !== null}
      className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase tracking-wide py-2.5 px-4 rounded-xl transition-all shadow-3xs cursor-pointer flex items-center justify-center gap-1"
    >
                      {assigningId === p.id ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <>
                          Accept Logistics Mission <ChevronRight className="w-3.5 h-3.5" />
                        </>}
                    </button>
                  </div>
                </div>;
  })}
          </div>}
      </div>
    </div>;
}
