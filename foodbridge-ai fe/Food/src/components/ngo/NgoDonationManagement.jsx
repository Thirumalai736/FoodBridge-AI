import { useState } from "react";
import { Search, Filter, HardDrive, Eye, Tag } from "lucide-react";
import { Link } from "react-router-dom";
export default function NgoDonationManagement({
  availableDonations,
  myPickups,
  allDonations
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const filteredDonations = allDonations.filter((d) => {
    const relatedPickup = myPickups.find((p) => p.donationId === d.id);
    const isClaimedByMe = !!relatedPickup;
    const isCompleted = relatedPickup?.pickupStatus === "COMPLETED" || d.status === "COMPLETED";
    const isInTransit = relatedPickup && (relatedPickup.pickupStatus === "ACCEPTED" || relatedPickup.pickupStatus === "PICKED_UP") || d.status === "PICKED_UP";
    const matchesSearch = d.foodName.toLowerCase().includes(searchTerm.toLowerCase()) || d.donorName.toLowerCase().includes(searchTerm.toLowerCase()) || d.pickupAddress.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "ALL" || d.category === categoryFilter;
    let matchesStatus = true;
    if (statusFilter === "CLAIMED") {
      matchesStatus = isClaimedByMe;
    } else if (statusFilter === "PENDING") {
      matchesStatus = d.status === "PENDING" && !isClaimedByMe;
    } else if (statusFilter === "COMPLETED") {
      matchesStatus = isCompleted;
    } else if (statusFilter === "IN_TRANSIT") {
      matchesStatus = !!isInTransit;
    }
    return matchesSearch && matchesCategory && matchesStatus;
  });
  const claimedCount = myPickups.length;
  const pendingCount = availableDonations.length;
  const inTransitCount = myPickups.filter((p) => p.pickupStatus !== "COMPLETED" && p.volunteerId !== null).length;
  const completedCount = myPickups.filter((p) => p.pickupStatus === "COMPLETED").length;
  return <div className="space-y-6" id="ngo-donation-mgmt-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-emerald-600" /> Incoming Donations
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Filter, search, track, and audit active or completed food rescues.</p>
        </div>
      </div>

      {
    /* Metrics Row */
  }
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-3xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Available Unclaimed</span>
          <span className="text-2xl font-black text-slate-900 block mt-1">{pendingCount} lots</span>
          <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5 w-fit mt-2">Open For Claims</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-3xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">My Claimed Lots</span>
          <span className="text-2xl font-black text-[#2563EB] block mt-1">{claimedCount} lots</span>
          <span className="text-[9px] text-[#2563EB] font-bold bg-blue-50 border border-blue-100 rounded px-1.5 py-0.5 w-fit mt-2">Assigned to Me</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-3xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Active In-Transit</span>
          <span className="text-2xl font-black text-amber-600 block mt-1">{inTransitCount} runs</span>
          <span className="text-[9px] text-amber-600 font-bold bg-amber-50 border border-amber-100 rounded px-1.5 py-0.5 w-fit mt-2">En Route</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-3xs">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Completed Deliveries</span>
          <span className="text-2xl font-black text-emerald-600 block mt-1">{completedCount} loads</span>
          <span className="text-[9px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-100 rounded px-1.5 py-0.5 w-fit mt-2">Handed Over</span>
        </div>
      </div>

      {
    /* Advanced Filter Tool */
  }
      <div className="bg-white border border-slate-200 rounded-2xl p-4 gap-4 flex flex-col md:flex-row items-center justify-between shadow-3xs">
        <div className="w-full md:flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder="Search food item, hotel name, pickup address..."
    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-emerald-500 focus:bg-white font-medium placeholder:text-slate-400"
  />
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <div className="flex-1 md:flex-initial">
            <select
    value={statusFilter}
    onChange={(e) => setStatusFilter(e.target.value)}
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
  >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending Unclaimed</option>
              <option value="CLAIMED">My Claimed Lots</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          <div className="flex-1 md:flex-initial">
            <select
    value={categoryFilter}
    onChange={(e) => setCategoryFilter(e.target.value)}
    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
  >
              <option value="ALL">All Food Types</option>
              <option value="VEG_MEALS">Vegetarian Meals</option>
              <option value="NON_VEG_MEALS">Non-Veg Meals</option>
              <option value="BAKERY">Bakery Items</option>
              <option value="GROCERIES">Groceries</option>
              <option value="RAW_VEGETABLES">Raw Materials</option>
              <option value="COOKED_FOOD">Cooked Food</option>
            </select>
          </div>
        </div>
      </div>

      {
    /* Main Grid / Table view */
  }
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                <th className="px-5 py-3">Batch ID</th>
                <th className="px-5 py-3">Surplus Items</th>
                <th className="px-5 py-3">Donor Source</th>
                <th className="px-5 py-3">Expiry Window</th>
                <th className="px-5 py-3">Status Badge</th>
                <th className="px-5 py-3 text-right">Action Desk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredDonations.length === 0 ? <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    <Filter className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-bounce" />
                    <p className="font-bold text-xs text-slate-800">No donation matches found</p>
                    <p className="text-[11px] text-slate-400">Try loosening your search term or setting active filters to 'All Statuses'.</p>
                  </td>
                </tr> : filteredDonations.map((d) => {
    const relatedPickup = myPickups.find((p) => p.donationId === d.id);
    const isClaimedByMe = !!relatedPickup;
    return <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-slate-400">#FB-{100 + d.id}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 text-xs">{d.foodName}</span>
                          <span className="text-[10px] text-slate-400 uppercase mt-0.5 font-mono font-bold flex items-center gap-1">
                            <Tag className="w-2.5 h-2.5" />
                            {d.category ? d.category.replace(/_/g, " ") : "COOKED FOOD"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-slate-800 block text-xs">{d.donorName}</span>
                        <span className="text-[10px] text-slate-400 truncate max-w-xs block mt-0.5">{d.pickupAddress}</span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-600 text-[10.5px]">
                        {d.expiryTime && !isNaN(new Date(d.expiryTime).getTime()) ? new Date(d.expiryTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "N/A"}
                        <span className="text-[9.5px] text-slate-400 block font-sans">Expires today</span>
                      </td>
                      <td className="px-5 py-3.5">
                        {isClaimedByMe ? <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border uppercase ${relatedPickup.pickupStatus === "COMPLETED" ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-blue-50 border-blue-200 text-[#2563EB]"}`}>
                            Claimed: {relatedPickup.pickupStatus}
                          </span> : <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border uppercase ${d.status === "PENDING" ? "bg-emerald-50 border-emerald-250 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-700"}`}>
                            {d.status}
                          </span>}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
      to={`/donor/donation-details/${d.id}`}
      className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-xl text-[10px] font-bold inline-flex items-center gap-1.5 transition-all shadow-3xs cursor-pointer"
    >
                          <Eye className="w-3.5 h-3.5" /> Inspect Details
                        </Link>
                      </td>
                    </tr>;
  })}
            </tbody>
          </table>
        </div>
      </div>
    </div>;
}
