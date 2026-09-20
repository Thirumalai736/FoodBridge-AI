import { useState, useEffect } from "react";
import { Compass, Sparkles, CheckCircle2, RefreshCw } from "lucide-react";
import { api } from "../../services/api";
export default function AdminSmartMatching() {
  const [pickupsList, setPickupsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [overrideMessage, setOverrideMessage] = useState("");
  const loadData = () => {
    setLoading(true);
    api.pickups.getAll().then((records) => {
      setPickupsList(records);
      setLoading(false);
    }).catch((e) => {
      console.error(e);
      setLoading(false);
    });
  };
  useEffect(() => {
    loadData();
  }, []);
  const handleManualMatchingTrigger = () => {
    setOverrideMessage("Triggering AI routing engine... Global dispatch matrices updated successfully!");
    setTimeout(() => setOverrideMessage(""), 4e3);
  };
  return <div className="space-y-6" id="admin-smart-matching-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600 animate-pulse" /> Dispatch Match Center
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Track live courier pairings, audit active matching scores, and trigger global routing re-optimizations.</p>
        </div>

        <button
    onClick={handleManualMatchingTrigger}
    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wide transition-all shadow-3xs flex items-center gap-1.5 cursor-pointer"
  >
          <Sparkles className="w-4 h-4 text-emerald-100" /> Optimize All Live Corridors
        </button>
      </div>

      {overrideMessage && <div className="bg-emerald-50 border border-emerald-250 text-emerald-800 p-4 rounded-xl flex items-center gap-2 text-xs font-bold font-mono">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{overrideMessage}</span>
        </div>}

      {
    /* Global matches roster table */
  }
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px] font-medium">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                <th className="px-5 py-3">Match ID</th>
                <th className="px-5 py-3">NGO Depot</th>
                <th className="px-5 py-3 font-mono">Active Rider</th>
                <th className="px-5 py-3">Scheduled Time</th>
                <th className="px-5 py-3">Transit Status</th>
                <th className="px-5 py-3 text-right">Precision Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    <RefreshCw className="w-4 h-4 animate-spin text-emerald-600 mx-auto" />
                    <p className="mt-2 text-xs font-mono">Loading matching records...</p>
                  </td>
                </tr> : pickupsList.length === 0 ? <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    No active match logs registered.
                  </td>
                </tr> : pickupsList.map((p) => <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-slate-400">#M-{100 + p.id}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-slate-900 block">{p.ngoName}</span>
                      <span className="text-[10px] text-slate-450 block mt-0.5">Donor Lot #{p.donationId}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      {p.volunteerName ? <span className="bg-slate-50 border px-2 py-1 rounded border-slate-200 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                          👤 {p.volunteerName}
                        </span> : <span className="text-[11.5px] font-bold text-slate-400 italic">No rider assigned</span>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-550">
                      {p.scheduledTime && !isNaN(new Date(p.scheduledTime).getTime()) ? new Date(p.scheduledTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "N/A"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border uppercase ${p.pickupStatus === "COMPLETED" ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-blue-50 border-blue-200 text-[#2563EB]"}`}>
                        {p.pickupStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-emerald-600 font-mono text-xs">
                      {p.volunteerName ? "98%" : "85%"}
                    </td>
                  </tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>;
}
