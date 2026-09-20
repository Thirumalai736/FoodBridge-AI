import { useState } from "react";
import { ClipboardCheck, Truck, Navigation, CheckCircle, ShieldCheck } from "lucide-react";
import LiveTrackingTelemetryPanel from "./LiveTrackingTelemetryPanel";
import { api } from "../../services/api";
export default function VolunteerDonationManagement({
  pickupsList,
  onCommenceTransit,
  onCompleteDelivery
}) {
  const [activeSegment, setActiveSegment] = useState("ACTIVE");
  const [transitChecks, setTransitChecks] = useState({});
  const handleCheckToggle = (pickupId, key) => {
    setTransitChecks((prev) => {
      const current = prev[pickupId] || { tempChecked: false, sealedInsulated: false, weightAudited: false };
      return {
        ...prev,
        [pickupId]: {
          ...current,
          [key]: !current[key]
        }
      };
    });
  };
  const activePickups = pickupsList.filter((p) => p.pickupStatus !== "COMPLETED");
  const pastPickups = pickupsList.filter((p) => p.pickupStatus === "COMPLETED");
  return <div className="space-y-6" id="volunteer-logistics-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-600" /> My Deliveries
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Commence transit, complete food safety checks, and log deliveries to community kitchens.</p>
        </div>

        <div className="bg-slate-100 p-1 rounded-xl flex border border-slate-200/50">
          <button
    onClick={() => setActiveSegment("ACTIVE")}
    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${activeSegment === "ACTIVE" ? "bg-white text-slate-900 shadow-3xs" : "text-slate-500 hover:text-slate-900"}`}
  >
            Assigned Pickups ({activePickups.length})
          </button>
          <button
    onClick={() => setActiveSegment("COMPLETED")}
    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${activeSegment === "COMPLETED" ? "bg-white text-slate-900 shadow-3xs" : "text-slate-500 hover:text-slate-900"}`}
  >
            Completed Runs ({pastPickups.length})
          </button>
        </div>
      </div>

      {activeSegment === "ACTIVE" && <div className="space-y-4">
          {activePickups.length === 0 ? <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-slate-400 space-y-2 max-w-md mx-auto my-6">
              <Truck className="w-10 h-10 text-slate-350 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">All cleared!</h4>
              <p className="text-xs text-slate-400">You have no active pending pickups. Go to the "Nearby Postings" tab to self-assign open surplus lots.</p>
            </div> : activePickups.map((p) => {
    const checks = transitChecks[p.id] || { tempChecked: false, sealedInsulated: false, weightAudited: false };
    const isReady = checks.tempChecked && checks.sealedInsulated && checks.weightAudited;
    return <div key={p.id} className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-3xs space-y-5">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-emerald-50 text-emerald-800 border border-emerald-150 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                          Lot #{p.donationId}
                        </span>
                        <h3 className="font-black text-slate-950 text-sm">Rescuing for: {p.ngoName || "Not provided"}</h3>
                      </div>
                      <p className="text-xs text-slate-500 font-semibold mt-1 flex items-center gap-1.5">
                        Donor: <span className="text-slate-800">{p.donorName || "Not provided"}</span> • Scheduled Time: <span className="text-slate-700">{p.scheduledTime && !isNaN(new Date(p.scheduledTime).getTime()) ? new Date(p.scheduledTime).toLocaleString() : "Not provided"}</span>
                      </p>
                    </div>

                    <span className="px-2.5 py-1 rounded-xl text-[10px] font-mono font-black border uppercase bg-blue-50 border-blue-200 text-[#2563EB]">
                      Status: {p.pickupStatus}
                    </span>
                  </div>

                  {
      /* Safety Audit Checklist Card */
    }
                  <div className="grid md:grid-cols-2 gap-6 items-start">
                    <div className="space-y-3.5 bg-slate-50 border border-slate-200/50 p-4 rounded-2xl">
                      <h4 className="font-extrabold text-[10px] text-slate-450 uppercase tracking-wider flex items-center gap-1.5 border-b pb-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 animate-pulse" /> Critical Food Safety Audit Checklist
                      </h4>
                      
                      <div className="space-y-2.5">
                        <label className="flex items-center gap-3 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
      type="checkbox"
      checked={checks.tempChecked}
      onChange={() => handleCheckToggle(p.id, "tempChecked")}
      className="accent-emerald-600 w-4 h-4 rounded"
    />
                          <span>Insulated hot holding verified (65°C+)</span>
                        </label>
                        <label className="flex items-center gap-3 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
      type="checkbox"
      checked={checks.sealedInsulated}
      onChange={() => handleCheckToggle(p.id, "sealedInsulated")}
      className="accent-emerald-600 w-4 h-4 rounded"
    />
                          <span>Cargo sealed and sanitarily packed</span>
                        </label>
                        <label className="flex items-center gap-3 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
      type="checkbox"
      checked={checks.weightAudited}
      onChange={() => handleCheckToggle(p.id, "weightAudited")}
      className="accent-emerald-600 w-4 h-4 rounded"
    />
                          <span>Quantity and visual moisture verified</span>
                        </label>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="text-xs font-semibold text-slate-700 space-y-1 bg-slate-50 border border-slate-200/50 p-4 rounded-2xl">
                        <div className="flex justify-between border-b pb-1.5 mb-1.5">
                          <span className="text-[10px] text-slate-400 font-extrabold uppercase">Destination Info</span>
                          <span className="text-[9px] text-emerald-600 font-mono font-bold">Route Map Active</span>
                        </div>
                        <div className="flex items-start gap-1">
                          <span className="text-slate-800">Dispatch Notes: <span className="font-medium text-slate-500">{p.routingNotes || p.notes || "Not provided"}</span></span>
                        </div>
                      </div>

                      {
      /* Control Actions */
    }
                      <div className="flex gap-2">
                        {(p.pickupStatus === "PENDING" || p.pickupStatus === "ACCEPTED") && <button
      onClick={() => onCommenceTransit(p.id)}
      disabled={!isReady}
      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-black text-xs uppercase tracking-wide transition-all shadow-3xs disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5"
    >
                            <Navigation className="w-4 h-4" /> Commence Transit
                          </button>}

                        {p.pickupStatus === "PICKED_UP" && <button
      onClick={() => onCompleteDelivery(p.id)}
      className="w-full bg-[#22C55E] hover:bg-[#16A34A] text-white py-3 rounded-xl font-black text-xs uppercase tracking-wide transition-all shadow-3xs cursor-pointer flex items-center justify-center gap-1.5"
    >
                            <CheckCircle className="w-4 h-4" /> Complete Delivery Handover
                          </button>}
                      </div>
                      
                      {!isReady && (p.pickupStatus === "PENDING" || p.pickupStatus === "ACCEPTED") && <p className="text-[10px] text-amber-600 font-bold font-mono text-center">
                          ⚠️ Complete the safety checklist to enable transit path.
                        </p>}
                    </div>
                  </div>

                  {
      /* Feature 1: Live Volunteer GPS Telemetry Simulator & Compass */
    }
                  {(p.pickupStatus === "PICKED_UP" || p.pickupStatus === "ACCEPTED" || p.pickupStatus === "PENDING") && <div className="border-t border-slate-100 pt-5 mt-4">
                      <LiveTrackingTelemetryPanel
      pickup={p}
      onUpdateTracking={async (data) => {
        try {
          await api.pickups.updateTracking(p.id, data);
        } catch (err) {
          console.error("Failed to broadcast telemetry update:", err);
        }
      }}
    />
                    </div>}
                </div>;
  })}
        </div>}

      {activeSegment === "COMPLETED" && <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[600px] font-medium">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  <th className="px-5 py-3">Lot ID</th>
                  <th className="px-5 py-3">NGO Recipient</th>
                  <th className="px-5 py-3">Completed Date</th>
                  <th className="px-5 py-3">Handover Proof</th>
                  <th className="px-5 py-3 text-right">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pastPickups.length === 0 ? <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      No completed run history logs logged yet.
                    </td>
                  </tr> : pastPickups.map((p) => <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-slate-400">#FB-{100 + p.id}</td>
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-slate-900 block">{p.ngoName || "Not provided"}</span>
                        <span className="text-[10px] text-slate-400 mt-0.5 block">Donor source: {p.donorName || "Not provided"}</span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {p.scheduledTime && !isNaN(new Date(p.scheduledTime).getTime()) ? new Date(p.scheduledTime).toLocaleDateString() : "N/A"}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border uppercase bg-emerald-50 border-emerald-200 text-emerald-700">
                          COMPLETED
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="text-[10px] text-slate-400 font-bold uppercase font-mono">Verified Safe</span>
                      </td>
                    </tr>)}
              </tbody>
            </table>
          </div>
        </div>}
    </div>;
}
