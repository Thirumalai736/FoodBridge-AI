import { useState } from "react";
import {
  Users,
  Search,
  Eye,
  ShieldAlert,
  Ban,
  Trash2,
  Key,
  UserCheck,
  ShieldOff,
  AlertCircle
} from "lucide-react";
export default function AdminUserSection({ usersList, onUserAction, onRefresh }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalMode, setModalMode] = useState(null);
  const [actionType, setActionType] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [tempPasswordInput, setTempPasswordInput] = useState("");
  const [loadingAction, setLoadingAction] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);
  const filteredUsers = usersList.filter((u) => {
    const matchesSearch = (u.displayName || u.username || "").toLowerCase().includes(searchTerm.toLowerCase()) || (u.email || "").toLowerCase().includes(searchTerm.toLowerCase()) || (u.phone || "").toLowerCase().includes(searchTerm.toLowerCase()) || (u.location || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
    const matchesStatus = statusFilter === "ALL" || u.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });
  const handleExecuteAction = async () => {
    if (!selectedUser || !actionType) return;
    setLoadingAction(true);
    setActionFeedback(null);
    try {
      await onUserAction(selectedUser.id, actionType, {
        reason: actionReason,
        newPassword: tempPasswordInput
      });
      setActionFeedback(`Action ${actionType} executed successfully on ${selectedUser.displayName || selectedUser.username}.`);
      setTimeout(() => {
        setModalMode(null);
        setSelectedUser(null);
        setActionReason("");
        setTempPasswordInput("");
        setActionFeedback(null);
        onRefresh();
      }, 1800);
    } catch (e) {
      setActionFeedback(`Error: ${e.message}`);
    } finally {
      setLoadingAction(false);
    }
  };
  const openActionModal = (user, action) => {
    setSelectedUser(user);
    setActionType(action);
    setModalMode("ACTION");
  };
  return <div className="space-y-6" id="admin-user-management-section">
      {
    /* Header & Controls */
  }
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-3xs">
        <div>
          <h3 className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" /> Platform User Master Directory
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Comprehensive audit, access control, suspension, and account ban governance.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {
    /* Search bar */
  }
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder="Search name, email, phone..."
    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-emerald-500"
  />
          </div>

          {
    /* Role Filter */
  }
          <select
    value={roleFilter}
    onChange={(e) => setRoleFilter(e.target.value)}
    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
  >
            <option value="ALL">All Roles</option>
            <option value="DONOR">Donors</option>
            <option value="NGO">NGOs</option>
            <option value="VOLUNTEER">Volunteers</option>
            <option value="ADMIN">Admins</option>
          </select>

          {
    /* Status Filter */
  }
          <select
    value={statusFilter}
    onChange={(e) => setStatusFilter(e.target.value)}
    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
  >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BANNED">Banned</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {
    /* Users Data Table */
  }
      <div className="bg-white border border-slate-200 rounded-3xl shadow-3xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider font-extrabold text-slate-500">
                <th className="py-3.5 px-4">User / Photo</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Contact Info</th>
                <th className="py-3.5 px-4">Reg Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Last Login</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Activity</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-medium">
              {filteredUsers.length === 0 ? <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-medium">
                    No registered users match your search filters.
                  </td>
                </tr> : filteredUsers.map((u) => <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    {
    /* Photo + Name */
  }
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {u.profilePhoto ? <img src={u.profilePhoto} alt={u.displayName} className="w-9 h-9 rounded-full object-cover border border-slate-200" /> : <div className={`w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center ${u.role === "DONOR" ? "bg-emerald-100 text-emerald-700" : u.role === "NGO" ? "bg-blue-100 text-blue-700" : u.role === "VOLUNTEER" ? "bg-purple-100 text-purple-700" : "bg-slate-200 text-slate-700"}`}>
                            {(u.displayName || u.username).slice(0, 2).toUpperCase()}
                          </div>}
                        <div>
                          <p className="font-bold text-slate-900 text-xs">{u.displayName || u.username}</p>
                          <span className="text-[10px] text-slate-400 font-mono">ID: #{u.id}</span>
                        </div>
                      </div>
                    </td>

                    {
    /* Role */
  }
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider ${u.role === "DONOR" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : u.role === "NGO" ? "bg-blue-50 text-blue-700 border border-blue-200" : u.role === "VOLUNTEER" ? "bg-purple-50 text-purple-700 border border-purple-200" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>
                        {u.role}
                      </span>
                    </td>

                    {
    /* Contact Info */
  }
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800 text-[11px]">{u.email}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{u.phone}</p>
                    </td>

                    {
    /* Reg Date */
  }
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                      {u.createdAt && !isNaN(new Date(u.createdAt).getTime()) ? new Date(u.createdAt).toLocaleDateString() : "N/A"}
                    </td>

                    {
    /* Status */
  }
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase font-mono ${u.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : u.status === "PENDING" ? "bg-amber-100 text-amber-800" : u.status === "SUSPENDED" ? "bg-orange-100 text-orange-800" : u.status === "BANNED" ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-600"}`}>
                        {u.status}
                      </span>
                    </td>

                    {
    /* Last Login */
  }
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                      {u.lastLogin ? new Date(u.lastLogin).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "N/A"}
                    </td>

                    {
    /* Location */
  }
                    <td className="py-3.5 px-4 text-[11px] text-slate-600 truncate max-w-[140px]">
                      {u.location || "Bangalore, India"}
                    </td>

                    {
    /* Current Activity */
  }
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${u.isOnline ? "text-emerald-600" : "text-slate-400"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
                        {u.currentActivity || "Offline"}
                      </span>
                    </td>

                    {
    /* Actions */
  }
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
    onClick={() => {
      setSelectedUser(u);
      setModalMode("VIEW");
    }}
    title="View Details"
    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-all"
  >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
    onClick={() => openActionModal(u, "WARN")}
    title="Issue Warning"
    className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 cursor-pointer transition-all"
  >
                          <AlertCircle className="w-3.5 h-3.5" />
                        </button>

                        {u.status === "SUSPENDED" || u.status === "BANNED" ? <button
    onClick={() => openActionModal(u, "ACTIVATE")}
    title="Activate Account"
    className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer transition-all"
  >
                            <UserCheck className="w-3.5 h-3.5" />
                          </button> : <button
    onClick={() => openActionModal(u, "SUSPEND")}
    title="Suspend Account"
    className="p-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 cursor-pointer transition-all"
  >
                            <ShieldOff className="w-3.5 h-3.5" />
                          </button>}

                        <button
    onClick={() => openActionModal(u, "BAN")}
    title="Permanent Ban"
    className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer transition-all"
  >
                          <Ban className="w-3.5 h-3.5" />
                        </button>

                        <button
    onClick={() => openActionModal(u, "RESET_PASSWORD")}
    title="Reset Password"
    className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer transition-all"
  >
                          <Key className="w-3.5 h-3.5" />
                        </button>

                        <button
    onClick={() => openActionModal(u, "DELETE")}
    title="Delete User"
    className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-700 cursor-pointer transition-all"
  >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>)}
            </tbody>
          </table>
        </div>
      </div>

      {
    /* Action Modal */
  }
      {modalMode === "ACTION" && selectedUser && <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-emerald-600" /> Administrative Action: {actionType}
              </h4>
              <button onClick={() => setModalMode(null)} className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer">✕</button>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl text-xs space-y-1 border border-slate-200/80">
              <p className="font-bold text-slate-900">{selectedUser.displayName || selectedUser.username}</p>
              <p className="text-slate-500 font-mono text-[11px]">{selectedUser.email} • {selectedUser.role}</p>
            </div>

            {actionFeedback && <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold">
                {actionFeedback}
              </div>}

            {(actionType === "WARN" || actionType === "SUSPEND" || actionType === "BAN") && <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Reason / Justification</label>
                <textarea
    value={actionReason}
    onChange={(e) => setActionReason(e.target.value)}
    placeholder="Enter policy reason for user notification log..."
    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500"
    rows={3}
  />
              </div>}

            {actionType === "RESET_PASSWORD" && <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Temporary Password</label>
                <input
    type="text"
    value={tempPasswordInput}
    onChange={(e) => setTempPasswordInput(e.target.value)}
    placeholder="FoodBridge@2026"
    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:border-emerald-500"
  />
              </div>}

            {actionType === "BAN" && <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-[11px] font-medium leading-relaxed">
                <strong className="font-bold block text-rose-900 mb-0.5">Permanent Ban Warning:</strong>
                This action will permanently block future logins and prevent registration using the same email, phone, NGO registration number, or volunteer credentials.
              </div>}

            <div className="flex gap-2 pt-2">
              <button
    onClick={() => setModalMode(null)}
    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
  >
                Cancel
              </button>
              <button
    onClick={handleExecuteAction}
    disabled={loadingAction}
    className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white transition-all shadow-3xs cursor-pointer ${actionType === "BAN" || actionType === "DELETE" ? "bg-red-600 hover:bg-red-700" : actionType === "SUSPEND" ? "bg-orange-600 hover:bg-orange-700" : "bg-emerald-600 hover:bg-emerald-700"}`}
  >
                {loadingAction ? "Executing..." : `Confirm ${actionType}`}
              </button>
            </div>
          </div>
        </div>}

      {
    /* View User Details Modal */
  }
      {modalMode === "VIEW" && selectedUser && <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h4 className="font-black text-slate-900 text-sm flex items-center gap-2">
                <Eye className="w-4 h-4 text-emerald-600" /> User Profile & Security Audit
              </h4>
              <button onClick={() => setModalMode(null)} className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-800 font-bold text-base flex items-center justify-center">
                  {(selectedUser.displayName || selectedUser.username).slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-sm">{selectedUser.displayName || selectedUser.username}</h4>
                  <p className="text-slate-500 font-mono text-[11px]">{selectedUser.email}</p>
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold font-mono mt-1 inline-block">
                    {selectedUser.role} • {selectedUser.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Phone Number</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{selectedUser.phone}</p>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Registration Date</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{selectedUser.createdAt && !isNaN(new Date(selectedUser.createdAt).getTime()) ? new Date(selectedUser.createdAt).toLocaleDateString() : "N/A"}</p>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Location</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{selectedUser.location}</p>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Trust Score</span>
                  <p className="font-semibold text-emerald-600 mt-0.5">{selectedUser.trustScore}/100</p>
                </div>
              </div>

              {selectedUser.profile && <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Profile Metadata</span>
                  <pre className="text-[10px] font-mono text-slate-600 whitespace-pre-wrap overflow-x-auto bg-white p-2 rounded-lg border border-slate-200">
                    {JSON.stringify(selectedUser.profile, null, 2)}
                  </pre>
                </div>}
            </div>

            <div className="pt-2">
              <button
    onClick={() => setModalMode(null)}
    className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer"
  >
                Close Audit View
              </button>
            </div>
          </div>
        </div>}
    </div>;
}
