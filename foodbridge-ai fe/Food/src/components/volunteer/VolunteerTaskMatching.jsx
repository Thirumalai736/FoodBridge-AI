import { useState, useEffect } from "react";
import { api } from "../../services/api";
import { Compass, CheckCircle2, ChevronRight, XCircle, Clock, MapPin, Building, Package } from "lucide-react";

export default function VolunteerTaskMatching({
  user,
  availableDonations,
  gpsLat,
  gpsLon,
  onSelfAssignSuccess
}) {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [message, setMessage] = useState(null);

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const records = await api.volunteerAssignments.getMyOffers();
      setOffers(Array.isArray(records) ? records : []);
    } catch (e) {
      console.error("Error loading volunteer offers:", e);
      setOffers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
    const interval = setInterval(fetchOffers, 8000);
    return () => clearInterval(interval);
  }, [user?.id]);

  const handleAccept = async (assignmentId) => {
    setSubmittingId(assignmentId);
    setMessage(null);
    try {
      await api.volunteerAssignments.accept(assignmentId);
      setMessage({ type: "success", text: "Mission accepted successfully! Route details updated in your active deliveries." });
      await fetchOffers();
      if (onSelfAssignSuccess) {
        onSelfAssignSuccess();
      }
    } catch (err) {
      setMessage({ type: "error", text: "Error accepting mission: " + err.message });
    } finally {
      setSubmittingId(null);
    }
  };

  const handleReject = async (assignmentId) => {
    setSubmittingId(assignmentId);
    setMessage(null);
    try {
      await api.volunteerAssignments.reject(assignmentId);
      setMessage({ type: "info", text: "Mission declined. It will be reallocated to another courier." });
      await fetchOffers();
      if (onSelfAssignSuccess) {
        onSelfAssignSuccess();
      }
    } catch (err) {
      setMessage({ type: "error", text: "Error declining mission: " + err.message });
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6" id="volunteer-matching-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600 animate-pulse" /> Pickup Requests
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Active targeted dispatch offers assigned to you by verified NGO distribution hubs.
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl flex items-center gap-2 text-xs font-bold font-mono border ${
            message.type === "success"
              ? "bg-slate-900 border-emerald-500 text-emerald-400"
              : message.type === "error"
              ? "bg-rose-50 border-rose-300 text-rose-800"
              : "bg-slate-100 border-slate-300 text-slate-800"
          }`}
        >
          {message.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-400">
            Targeted Logistics Missions ({offers.length})
          </h3>
          {loading && <span className="text-[10px] text-slate-400 font-mono">Syncing offers...</span>}
        </div>

        {offers.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-slate-400 space-y-2 max-w-md mx-auto my-6">
            <Compass className="w-10 h-10 text-slate-350 mx-auto" />
            <h4 className="font-bold text-slate-800 text-sm">No Active Offers Assigned</h4>
            <p className="text-xs text-slate-500">
              No pickup requests are currently assigned to you. When an NGO claims a surplus donation and dispatches it to your route, your mission card will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {offers.map((offer) => {
              const distText = offer.distanceKm != null ? `${offer.distanceKm.toFixed(1)} km away` : "Distance calculated on dispatch";
              const estTime = offer.estimatedRideMinutes ? `${offer.estimatedRideMinutes} mins` : (offer.distanceKm ? `${Math.round(offer.distanceKm * 3)} mins` : "Pending");
              const schedTime = offer.scheduledPickupTime ? new Date(offer.scheduledPickupTime).toLocaleString() : "Immediate pickup requested";

              return (
                <div
                  key={offer.assignmentId}
                  className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 hover:shadow-sm hover:border-slate-300 transition-all flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 relative"
                >
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-2.5 py-0.5 rounded text-[10px] font-mono">
                        {`Assignment #${offer.assignmentId}`}
                      </span>
                      {offer.donationId && (
                        <span className="bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded text-[10px] font-mono">
                          {`Lot #${offer.donationId}`}
                        </span>
                      )}
                      <h4 className="font-black text-slate-900 text-base">
                        {`Rescue: ${offer.foodName || "Surplus Food Rescue"}`}
                      </h4>
                      <span className="bg-amber-50 text-amber-800 font-bold text-[9px] px-2 py-0.5 rounded uppercase font-mono border border-amber-200">
                        {offer.status || "OFFERED"}
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-slate-600">
                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-400 uppercase font-mono flex items-center gap-1">
                          <Package className="w-3 h-3 text-slate-400" /> Quantity
                        </span>
                        <span className="text-slate-800 font-bold">
                          {offer.quantity ? `${offer.quantity} ${offer.quantityUnit || "kg"}` : "Standard lot"}
                          {offer.foodCategory && <span className="text-slate-500 font-normal"> • {offer.foodCategory}</span>}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-400 uppercase font-mono flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-emerald-600" /> Pickup Location
                        </span>
                        <span className="text-slate-800 font-semibold block truncate" title={offer.donorAddress}>
                          {offer.donorName || "Donor Facility"}: {offer.donorAddress || "Address provided on accept"}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] text-slate-400 uppercase font-mono flex items-center gap-1">
                          <Building className="w-3 h-3 text-blue-600" /> Destination NGO
                        </span>
                        <span className="text-slate-800 font-semibold block truncate" title={offer.ngoAddress}>
                          {offer.ngoName || "NGO Depot"}: {offer.ngoAddress || "Address on file"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1 border-t border-slate-100 flex-wrap">
                      <span className="flex items-center gap-1 font-mono">
                        <Clock className="w-3.5 h-3.5 text-slate-400" /> Scheduled: <strong className="text-slate-700">{schedTime}</strong>
                      </span>
                      <span>•</span>
                      <span className="text-emerald-700 font-semibold font-mono">
                        Proximity: {distText}
                      </span>
                      <span>•</span>
                      <span className="text-slate-600 font-mono">
                        Estimated Transit: {estTime}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row md:flex-col justify-center items-stretch md:items-end gap-2 shrink-0 md:border-l md:border-slate-100 md:pl-6">
                    <button
                      onClick={() => handleAccept(offer.assignmentId)}
                      disabled={submittingId !== null}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wide py-2.5 px-5 rounded-xl transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1"
                    >
                      {submittingId === offer.assignmentId ? (
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          Accept Mission <ChevronRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleReject(offer.assignmentId)}
                      disabled={submittingId !== null}
                      className="bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 font-bold text-xs uppercase tracking-wide py-2 px-4 rounded-xl transition-all border border-slate-200 cursor-pointer flex items-center justify-center gap-1"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
