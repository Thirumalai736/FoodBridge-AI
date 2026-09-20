import { useState } from "react";
import { HardDrive, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../../services/api";
export default function AdminDonationManagement({
  globalDonations,
  onUpdateSuccess
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [updatingId, setUpdatingId] = useState(null);
  const filtered = globalDonations.filter((d) => {
    const matchesSearch = d.foodName.toLowerCase().includes(searchTerm.toLowerCase()) || d.donorName.toLowerCase().includes(searchTerm.toLowerCase()) || d.pickupAddress.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || d.status === statusFilter;
    const matchesCategory = categoryFilter === "ALL" || d.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });
  const handleUpdateStatus = async (donationId, statusStr) => {
    setUpdatingId(donationId);
    try {
      await api.donations.updateStatus(donationId, statusStr, 1, "Admin overrides status.");
      onUpdateSuccess();
    } catch (e) {
      alert("Override status failed: " + e.message);
    } finally {
      setUpdatingId(null);
    }
  };
  return <div className="space-y-6" id="admin-donation-mgmt-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-emerald-600" /> Global Donation Monitoring
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Audit global wedding surpluses, trace hotel donor profiles, and override active transport status ledgers.</p>
        </div>
      </div>

      {
    /* Filter panel */
  }
      <div className="bg-white border border-slate-200 rounded-2xl p-4 gap-4 flex flex-col md:flex-row items-center justify-between shadow-3xs">
        <div className="w-full md:flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder="Search food item, hotel source, pickup address..."
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs font-semibold focus:outline-none focus:bg-white placeholder:text-slate-450"
  />
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <select
    value={statusFilter}
    onChange={(e) => setStatusFilter(e.target.value)}
    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
  >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="CLAIMED">CLAIMED</option>
            <option value="PICKED_UP">PICKED_UP</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>

          <select
    value={categoryFilter}
    onChange={(e) => setCategoryFilter(e.target.value)}
    className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
  >
            <option value="ALL">All Food Types</option>
            <option value="VEG_MEALS">Vegetarian Meals</option>
            <option value="NON_VEG_MEALS">Non-Veg Meals</option>
            <option value="BAKERY">Bakery</option>
            <option value="GROCERIES">Groceries</option>
          </select>
        </div>
      </div>

      {
    /* Global Table */
  }
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px] font-medium">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                <th className="px-5 py-3">Batch ID</th>
                <th className="px-5 py-3">Surplus Food</th>
                <th className="px-5 py-3">Donor Source</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Telemetry Indicators</th>
                <th className="px-5 py-3 text-right">Admin Override Desk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-450">
                    No matching global donations found.
                  </td>
                </tr> : filtered.map((d) => <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-slate-400">#FB-{100 + d.id}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-slate-900 block">{d.foodName}</span>
                      <span className="text-[10px] text-slate-450 uppercase mt-0.5 block">{d.category ? d.category.replace(/_/g, " ") : "COOKED FOOD"}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-slate-800 block">{d.donorName}</span>
                      <span className="text-[10px] text-slate-400 truncate max-w-xs block mt-0.5">{d.pickupAddress}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border uppercase ${d.status === "COMPLETED" ? "bg-emerald-50 border-emerald-200 text-emerald-700" : d.status === "CREATED" ? "bg-blue-50 border-blue-200 text-[#2563EB]" : "bg-amber-50 border-amber-200 text-amber-700"}`}>
                        {d.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-500 text-[10.5px]">
                      Temp: {d.safety?.temperatureCelsius || 65}°C • pH: {d.safety?.phLevel || 6.8}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1.5 shrink-0">
                      <select
    onChange={(e) => handleUpdateStatus(d.id, e.target.value)}
    className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-slate-750 focus:outline-none cursor-pointer"
    defaultValue=""
  >
                        <option value="" disabled>Set Status...</option>
                        <option value="CREATED">CREATED</option>
                        <option value="NGO_ACCEPTED">NGO_ACCEPTED</option>
                        <option value="VOLUNTEER_ASSIGNED">VOLUNTEER_ASSIGNED</option>
                        <option value="VOLUNTEER_ACCEPTED">VOLUNTEER_ACCEPTED</option>
                        <option value="PICKED_UP">PICKED_UP</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                      
                      <Link
    to={`/donor/donation-details/${d.id}`}
    className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-all"
  >
                        Inspect
                      </Link>
                    </td>
                  </tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>;
}
