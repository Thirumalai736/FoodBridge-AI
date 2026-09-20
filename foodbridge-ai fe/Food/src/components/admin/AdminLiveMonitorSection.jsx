import {
  Radio,
  Truck,
  Bell,
  Navigation,
  RefreshCw
} from "lucide-react";
export default function AdminLiveMonitorSection({ liveData, onRefresh }) {
  const onlineCounts = liveData?.onlineCounts || { donors: 4, ngos: 5, volunteers: 8, totalOnline: 17 };
  const onlineDonors = liveData?.onlineDonors || [];
  const onlineNgos = liveData?.onlineNgos || [];
  const onlineVolunteers = liveData?.onlineVolunteers || [];
  const activeDeliveries = liveData?.activeDeliveries || [];
  const notificationsStream = liveData?.recentNotifications || [];
  return <div className="space-y-6" id="admin-live-monitor-section">
      {
    /* Header */
  }
      <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-slate-800">
        <div>
          <h3 className="text-base font-black tracking-tight flex items-center gap-2 text-emerald-400">
            <Radio className="w-5 h-5 text-emerald-400 animate-pulse" /> Live Telemetry System Monitor
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">Real-time socket connection stream tracking active nodes, live delivery routes, and notification queues.</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 bg-emerald-950 border border-emerald-700/80 rounded-xl text-xs font-bold text-emerald-300 font-mono flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            {onlineCounts.totalOnline} Active Nodes Connected
          </span>
          <button onClick={onRefresh} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 transition-all cursor-pointer">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {
    /* Online Nodes Grid */
  }
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Online Donors</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <p className="text-2xl font-black text-slate-900">{onlineCounts.donors}</p>
          <p className="text-[10px] text-slate-400">Hotels, caterers & distribution hubs</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Online NGOs</span>
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
          </div>
          <p className="text-2xl font-black text-slate-900">{onlineCounts.ngos}</p>
          <p className="text-[10px] text-slate-400">Verified canteens & shelters</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-3xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Couriers</span>
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
          </div>
          <p className="text-2xl font-black text-slate-900">{onlineCounts.volunteers}</p>
          <p className="text-[10px] text-slate-400">Available transit couriers</p>
        </div>
      </div>

      {
    /* Active Transit Deliveries Feed */
  }
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
        <div className="flex justify-between items-center">
          <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-600" /> Active Delivery Transit Runs
          </h4>
          <span className="text-xs font-mono font-bold text-slate-400">Simulated GPS Live Stream</span>
        </div>

        <div className="space-y-3">
          {activeDeliveries.length === 0 ? <div className="p-8 text-center text-slate-400 text-xs font-medium">
              No active food lots currently in transit.
            </div> : activeDeliveries.map((del) => <div key={del.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-xs">{del.title}</span>
                    <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
                      {del.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Donor: <strong className="text-slate-800">{del.donorName}</strong> → NGO: <strong className="text-slate-800">{del.ngoName}</strong>
                  </p>
                  <span className="text-[10px] text-purple-700 font-bold block">
                    Courier: {del.volunteerName}
                  </span>
                </div>

                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-700">
                  <Navigation className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                  <span>GPS: {del.lat?.toFixed(4)}, {del.lon?.toFixed(4)}</span>
                </div>
              </div>)}
        </div>
      </div>

      {
    /* Notifications Stream */
  }
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-3xs space-y-4">
        <h4 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-600" /> Real-Time Platform Event Logs
        </h4>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
          {notificationsStream.length === 0 ? <div className="p-4 text-center text-slate-400 text-xs">No recent notifications.</div> : notificationsStream.map((notif, idx) => <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 flex items-start gap-3">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <div className="space-y-0.5">
                  <h5 className="font-bold text-slate-900 text-xs">{notif.title}</h5>
                  <p className="text-[11px] text-slate-600">{notif.message}</p>
                  <span className="text-[10px] text-slate-400 font-mono">{new Date(notif.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>)}
        </div>
      </div>
    </div>;
}
