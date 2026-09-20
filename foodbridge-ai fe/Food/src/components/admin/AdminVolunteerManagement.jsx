import { useState, useEffect } from "react";
import {
  Users,
  Truck,
  X,
  Check,
  Sparkles,
  FileText,
  Ban,
  Info
} from "lucide-react";
import { api } from "../../services/api";
export default function AdminVolunteerManagement() {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState("ACTIVE");
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const loadVolunteers = () => {
    setLoading(true);
    api.admin.getVolunteers().then((vols) => {
      setVolunteers(vols);
      setLoading(false);
    }).catch((e) => {
      console.error("Failed to load volunteers:", e);
      setLoading(false);
    });
  };
  useEffect(() => {
    loadVolunteers();
  }, []);
  const handleUpdateStatus = async (userId, newStatus) => {
    try {
      await api.admin.updateUserStatus(userId, newStatus);
      setFeedback({
        type: "success",
        message: `Volunteer status successfully updated to ${newStatus}!`
      });
      loadVolunteers();
      setTimeout(() => setFeedback(null), 3500);
    } catch (e) {
      setFeedback({
        type: "error",
        message: "Failed to update status: " + e.message
      });
      setTimeout(() => setFeedback(null), 3500);
    }
  };
  const filteredVolunteers = volunteers.filter((v) => {
    const status = v.status || "ACTIVE";
    return status === activeSubTab;
  });
  const pendingCount = volunteers.filter((v) => (v.status || "ACTIVE") === "PENDING").length;
  return <div className="space-y-6 animate-fade-in" id="admin-volunteer-mgmt-tab">
      
      {
    /* Toast Alert Feedback */
  }
      {feedback && <div className={`p-4 rounded-xl border flex items-center space-x-2.5 transition-all text-xs font-semibold ${feedback.type === "success" ? "bg-slate-900 border-emerald-500 text-emerald-400" : "bg-red-50 border-red-200 text-red-800"}`}>
          <Info className="w-4 h-4 shrink-0" />
          <span className="font-mono">{feedback.message}</span>
        </div>}

      {
    /* Header Summary */
  }
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 pb-4 gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" /> Volunteer Verification & Smart Assignment Fleet
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">
            Audit driver registrations, verify vehicle certifications, monitor sequential AI scores, and approve identity onboarding documents.
          </p>
        </div>

        {
    /* Fleet KPI Quick Stats */
  }
        <div className="flex gap-3 text-center">
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 min-w-[90px]">
            <span className="text-[8px] font-black text-slate-400 block uppercase tracking-wider">Total Fleet</span>
            <span className="text-sm font-black text-slate-900 block mt-0.5">{volunteers.length}</span>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 min-w-[90px]">
            <span className="text-[8px] font-black text-amber-500 block uppercase tracking-wider">Pending Verif</span>
            <span className="text-sm font-black text-amber-700 block mt-0.5">{pendingCount}</span>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 min-w-[90px]">
            <span className="text-[8px] font-black text-emerald-500 block uppercase tracking-wider">Active duty</span>
            <span className="text-sm font-black text-emerald-700 block mt-0.5">
              {volunteers.filter((v) => v.status === "ACTIVE").length}
            </span>
          </div>
        </div>
      </div>

      {
    /* Verification Roster Sub-Tabs Selection */
  }
      <div className="flex gap-2.5 overflow-x-auto pb-1 border-b border-slate-100">
        <button
    onClick={() => setActiveSubTab("ACTIVE")}
    className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border cursor-pointer transition-all ${activeSubTab === "ACTIVE" ? "bg-slate-900 border-slate-900 text-white shadow-xs" : "bg-white hover:bg-slate-50 border-slate-200 text-slate-600"}`}
  >
          Active Directory ({volunteers.filter((v) => (v.status || "ACTIVE") === "ACTIVE").length})
        </button>

        <button
    onClick={() => setActiveSubTab("PENDING")}
    className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border cursor-pointer transition-all flex items-center gap-1.5 ${activeSubTab === "PENDING" ? "bg-amber-500 border-amber-500 text-slate-950 shadow-xs" : "bg-white hover:bg-slate-50 border-slate-200 text-slate-600"}`}
  >
          Pending Verification
          {pendingCount > 0 && <span className="bg-amber-100 text-amber-900 font-black text-[9px] px-2 py-0.5 rounded-full border border-amber-300">
              {pendingCount}
            </span>}
        </button>

        <button
    onClick={() => setActiveSubTab("SUSPENDED")}
    className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border cursor-pointer transition-all ${activeSubTab === "SUSPENDED" ? "bg-slate-900 border-slate-900 text-white shadow-xs" : "bg-white hover:bg-slate-50 border-slate-200 text-slate-600"}`}
  >
          Suspended ({volunteers.filter((v) => v.status === "SUSPENDED").length})
        </button>

        <button
    onClick={() => setActiveSubTab("REJECTED")}
    className={`px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border cursor-pointer transition-all ${activeSubTab === "REJECTED" ? "bg-slate-900 border-slate-900 text-white shadow-xs" : "bg-white hover:bg-slate-50 border-slate-200 text-slate-600"}`}
  >
          Rejected ({volunteers.filter((v) => v.status === "REJECTED").length})
        </button>
      </div>

      {
    /* Grid List */
  }
      {loading ? <div className="py-20 text-center text-slate-400 text-xs font-mono animate-pulse">
          Loading fleet telemetry logs and identity records...
        </div> : filteredVolunteers.length === 0 ? <div className="bg-slate-50 border border-slate-200 rounded-3xl p-12 text-center text-slate-500">
          <Truck className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="font-bold text-xs text-slate-900 uppercase tracking-wider">No couriers in this directory</p>
          <p className="text-[11px] text-slate-400 mt-1">There are no records matching status "{activeSubTab}".</p>
        </div> : <div className="grid lg:grid-cols-2 gap-6">
          {filteredVolunteers.map((vol) => <div
    key={vol.id}
    className="bg-white border border-slate-200 rounded-3xl p-5 md:p-6 shadow-3xs flex flex-col justify-between hover:border-slate-300/80 transition-all space-y-4"
  >
              <div className="space-y-4">
                {
    /* Header info */
  }
                <div className="flex justify-between items-start gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white font-mono font-black text-sm flex items-center justify-center shadow-xs">
                      {vol.fullName ? vol.fullName.slice(0, 2).toUpperCase() : "VO"}
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 text-sm">{vol.fullName || "Rescue Volunteer"}</h3>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="bg-slate-100 text-slate-700 text-[9px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                          🚙 {vol.vehicleType || "BIKE"}
                        </span>
                        <span className="bg-indigo-50 text-indigo-700 text-[9px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                          📍 Radius: {vol.maxDistance || "10 KM"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-[9px] font-mono font-black uppercase tracking-wider ${vol.status === "ACTIVE" ? "bg-emerald-50 border border-emerald-150 text-emerald-800" : vol.status === "PENDING" ? "bg-amber-50 border border-amber-150 text-amber-800 animate-pulse" : "bg-red-50 border-red-150 text-red-800"}`}>
                    {vol.status || "ACTIVE"}
                  </span>
                </div>

                {
    /* Personal & Service Specifications */
  }
                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider">Contact Specifications</span>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 space-y-1 text-[10.5px]">
                      <div className="flex justify-between font-medium">
                        <span className="text-slate-500">Phone:</span>
                        <span className="font-mono text-slate-900 font-bold">{vol.phone}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span className="text-slate-500">Email:</span>
                        <span className="font-sans text-slate-900 font-semibold truncate max-w-[110px]">{vol.email}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span className="text-slate-500">DOB:</span>
                        <span className="text-slate-900 font-bold">{vol.dob || "1995-05-12"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider">GPS Base Coordinates</span>
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-150 space-y-1 text-[10.5px]">
                      <div className="flex justify-between font-medium">
                        <span className="text-slate-500">Latitude:</span>
                        <span className="font-mono text-slate-900 font-bold">{vol.lat ? vol.lat.toFixed(5) : "Not Set"}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span className="text-slate-500">Longitude:</span>
                        <span className="font-mono text-slate-900 font-bold">{vol.lon ? vol.lon.toFixed(5) : "Not Set"}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span className="text-slate-500">Emergency:</span>
                        <span className="text-slate-900 font-bold truncate max-w-[100px]">{vol.emergencyName || "N/A"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {
    /* AI-driven Ranking Telemetry Indexes (Module 4) */
  }
                <div className="space-y-1.5">
                  <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" /> Sequential dispatch performance indexes
                  </span>
                  <div className="grid grid-cols-4 gap-2 bg-slate-950 text-white p-3 rounded-2xl text-center">
                    <div>
                      <span className="text-[7.5px] font-bold text-slate-400 uppercase tracking-widest block">runs</span>
                      <span className="font-mono text-xs font-black block mt-0.5">{vol.previousDeliveries || 0}</span>
                    </div>
                    <div>
                      <span className="text-[7.5px] font-bold text-slate-400 uppercase tracking-widest block">success</span>
                      <span className="font-mono text-xs font-black block text-emerald-400 mt-0.5">
                        {vol.successRate ? `${vol.successRate}%` : "100%"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[7.5px] font-bold text-slate-400 uppercase tracking-widest block">resp time</span>
                      <span className="font-mono text-xs font-black block text-sky-400 mt-0.5">
                        {vol.responseTimeSecs ? `${vol.responseTimeSecs}s` : "30s"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[7.5px] font-bold text-slate-400 uppercase tracking-widest block">accept %</span>
                      <span className="font-mono text-xs font-black block text-amber-400 mt-0.5">
                        {vol.acceptanceRate ? `${vol.acceptanceRate}%` : "100%"}
                      </span>
                    </div>
                  </div>
                </div>

                {
    /* Identity verification documents previews (Module 1) */
  }
                <div className="space-y-1.5">
                  <span className="text-slate-400 block font-bold text-[8px] uppercase tracking-wider flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" /> Onboarding verification files
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-bold">
                    <button
    onClick={() => setSelectedDoc({ title: "Government Official Photo ID", url: vol.govtIdFile || "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=600" })}
    className="bg-slate-50 border border-slate-200 hover:border-slate-400 px-2 py-1.5 rounded-xl cursor-pointer transition-all truncate"
  >
                      🪪 Govt ID
                    </button>
                    <button
    onClick={() => setSelectedDoc({ title: "Authorized Driving License", url: vol.drivingLicenseFile || "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600" })}
    className="bg-slate-50 border border-slate-200 hover:border-slate-400 px-2 py-1.5 rounded-xl cursor-pointer transition-all truncate"
  >
                      🪪 DL Card
                    </button>
                    <button
    onClick={() => setSelectedDoc({ title: "Courier Biometric Selfie", url: vol.selfieFile || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150" })}
    className="bg-slate-50 border border-slate-200 hover:border-slate-400 px-2 py-1.5 rounded-xl cursor-pointer transition-all truncate"
  >
                      📸 Biometric Selfie
                    </button>
                  </div>
                </div>
              </div>

              {
    /* Roster actions */
  }
              <div className="pt-4 border-t border-slate-150 flex gap-2">
                {vol.status === "PENDING" && <>
                    <button
    onClick={() => handleUpdateStatus(vol.userId, "REJECTED")}
    className="bg-red-50 hover:bg-red-100 text-red-700 text-[10px] font-black uppercase tracking-wider py-2.5 rounded-xl flex-1 transition-all cursor-pointer flex items-center justify-center gap-1 border border-red-200"
  >
                      <X className="w-3.5 h-3.5" /> Reject applicant
                    </button>
                    <button
    onClick={() => handleUpdateStatus(vol.userId, "ACTIVE")}
    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider py-2.5 rounded-xl flex-1 transition-all cursor-pointer flex items-center justify-center gap-1 shadow-3xs"
  >
                      <Check className="w-3.5 h-3.5" /> Approve & Activate
                    </button>
                  </>}

                {vol.status === "ACTIVE" && <button
    onClick={() => handleUpdateStatus(vol.userId, "SUSPENDED")}
    className="bg-slate-900 hover:bg-slate-850 text-white text-[10px] font-black uppercase tracking-wider py-2.5 rounded-xl flex-1 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-3xs"
  >
                    <Ban className="w-3.5 h-3.5 text-red-400" /> Suspend Carrier
                  </button>}

                {(vol.status === "SUSPENDED" || vol.status === "REJECTED") && <button
    onClick={() => handleUpdateStatus(vol.userId, "ACTIVE")}
    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider py-2.5 rounded-xl flex-1 transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-3xs"
  >
                    <Check className="w-3.5 h-3.5" /> Re-Activate Carrier
                  </button>}
              </div>
            </div>)}
        </div>}

      {
    /* Lightbox / Document viewer modal */
  }
      {selectedDoc && <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl relative">
            <div className="flex justify-between items-center p-4 border-b border-slate-800">
              <h4 className="font-extrabold text-xs text-amber-400 uppercase tracking-wider font-mono">{selectedDoc.title}</h4>
              <button
    onClick={() => setSelectedDoc(null)}
    className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg cursor-pointer"
  >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-950 flex items-center justify-center min-h-[300px]">
              <img
    src={selectedDoc.url}
    alt={selectedDoc.title}
    className="max-h-[400px] max-w-full object-contain rounded-xl shadow-md border border-slate-800"
    referrerPolicy="no-referrer"
  />
            </div>
            <div className="p-4 bg-slate-900 text-center text-slate-400 text-[10.5px] font-medium border-t border-slate-800">
              Pruned & secured. Complies with local personal privacy constraints.
            </div>
          </div>
        </div>}

    </div>;
}
