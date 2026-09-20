import { useState } from "react";
import { Users, Check, Building } from "lucide-react";
export default function AdminUserManagement({
  usersList,
  pendingNgos,
  onApproveNgo,
  onBlockUser
}) {
  const [activeSegment, setActiveSegment] = useState("ACTIVE_USERS");
  const [searchTerm, setSearchTerm] = useState("");
  const filteredUsers = (usersList || []).filter((u) => {
    const name = u.name || u.displayName || u.username || u.ngoName || u.organizationName || u.fullName || "";
    const email = u.email || "";
    const role = u.role || "";
    return name.toLowerCase().includes(searchTerm.toLowerCase()) || email.toLowerCase().includes(searchTerm.toLowerCase()) || role.toLowerCase().includes(searchTerm.toLowerCase());
  });
  return <div className="space-y-6" id="admin-user-mgmt-tab">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" /> Platform User Directory
          </h2>
          <p className="text-xs text-slate-450 mt-0.5">Approve incoming NGO credentials, monitor security audits, and toggle active logins.</p>
        </div>

        <div className="bg-slate-100 p-1 rounded-xl flex border border-slate-200/50 shrink-0">
          <button
    onClick={() => setActiveSegment("ACTIVE_USERS")}
    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${activeSegment === "ACTIVE_USERS" ? "bg-white text-slate-900 shadow-3xs" : "text-slate-500 hover:text-slate-900"}`}
  >
            Registered Users ({(usersList || []).length})
          </button>
          <button
    onClick={() => setActiveSegment("PENDING_NGO")}
    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${activeSegment === "PENDING_NGO" ? "bg-white text-slate-900 shadow-3xs" : "text-slate-500 hover:text-slate-900"}`}
  >
            Pending NGO Approvals ({(pendingNgos || []).length})
          </button>
        </div>
      </div>

      {activeSegment === "PENDING_NGO" && <div className="space-y-4">
          {(pendingNgos || []).length === 0 ? <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-slate-400 space-y-2 max-w-md mx-auto my-6">
              <Building className="w-10 h-10 text-slate-350 mx-auto" />
              <h4 className="font-bold text-slate-800 text-sm">No Pending NGOs</h4>
              <p className="text-xs text-slate-450">All registered canteens and distribution hubs are fully verified and active.</p>
            </div> : <div className="grid md:grid-cols-2 gap-4">
              {(pendingNgos || []).map((ngo) => <div key={ngo.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-3xs space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-black text-slate-900 text-sm">{ngo.organizationName || ngo.ngoName || ngo.name || ngo.fullName || ngo.username || `NGO #${ngo.id}`}</h4>
                        <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{ngo.email}</span>
                      </div>
                      <span className="bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 rounded text-[9px] font-mono font-bold">
                        AWAITING VERIFICATION
                      </span>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3 text-[11px] font-semibold text-slate-600 space-y-1.5">
                      <div className="flex justify-between">
                        <span>Registration No:</span>
                        <span className="text-slate-800 font-mono">{ngo.registrationNumber || "N/A"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Authorized Person:</span>
                        <span className="text-slate-800 font-mono">{ngo.authorizedPersonName || ngo.fullName || ngo.contactPerson || "N/A"}</span>
                      </div>
                      {ngo.phone && (
                        <div className="flex justify-between">
                          <span>Phone:</span>
                          <span className="text-slate-800 font-mono">{ngo.phone}</span>
                        </div>
                      )}
                      {ngo.address && (
                        <div className="flex justify-between">
                          <span>Address:</span>
                          <span className="text-slate-800 truncate max-w-[200px]">{ngo.address}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
    onClick={() => onApproveNgo(ngo.id)}
    className="w-full bg-[#22C55E] hover:bg-[#16A34A] text-white py-2.5 rounded-xl font-black text-xs uppercase tracking-wide transition-all shadow-3xs flex items-center justify-center gap-1 cursor-pointer"
  >
                    <Check className="w-4 h-4" /> Verify & Approve Credentials
                  </button>
                </div>)}
            </div>}
        </div>}

      {activeSegment === "ACTIVE_USERS" && <div className="space-y-4">
          {
    /* Search bar */
  }
          <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-3xs">
            <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder="Search user catalog by name, email, role..."
    className="w-full bg-slate-50 border border-slate-150 rounded-xl px-4 py-2 text-xs font-semibold focus:outline-none focus:bg-white"
  />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[600px] font-medium">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    <th className="px-5 py-3">Account Profile</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Identity Code</th>
                    <th className="px-5 py-3 text-right">Moderation Desk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                        No matches found.
                      </td>
                    </tr> : filteredUsers.map((u) => <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3.5">
                          <span className="font-bold text-slate-900 block">{u.name}</span>
                          <span className="text-[10px] text-slate-400 mt-0.5 block">{u.email}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border uppercase ${u.status === "ACTIVE" ? "bg-emerald-50 border-emerald-250 text-emerald-850" : "bg-red-50 border-red-200 text-red-700"}`}>
                            {u.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-slate-450">
                          ID: #{u.id}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
    onClick={() => onBlockUser(u.id, u.status)}
    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all shadow-3xs cursor-pointer ${u.status === "ACTIVE" ? "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/50" : "bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200/50"}`}
  >
                            {u.status === "ACTIVE" ? "Restrict Access" : "Restore Access"}
                          </button>
                        </td>
                      </tr>)}
                </tbody>
              </table>
            </div>
          </div>
        </div>}
    </div>;
}
