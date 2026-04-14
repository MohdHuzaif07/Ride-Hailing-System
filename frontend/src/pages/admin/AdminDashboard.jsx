import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard, Car, Map, AlertTriangle, Shield, Users, Activity,
  RefreshCw, ChevronDown, ChevronUp, CheckCircle, XCircle
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import LiveMap from '../../components/LiveMap';
import DriverCard from '../../components/DriverCard';
import SosPanel from '../../components/SosPanel';
import { adminService } from '../../services/adminService';
import { useSocket } from '../../context/SocketContext';

const TABS = [
  { id: 'map', label: 'Live Map', icon: Map },
  { id: 'drivers', label: 'Drivers', icon: Car },
  { id: 'rides', label: 'Rides', icon: Activity },
  { id: 'sos', label: 'SOS Alerts', icon: AlertTriangle },
];

const rideStatusColor = {
  requested: 'badge-blue',
  matched: 'badge-blue',
  otp_pending: 'badge-amber',
  active: 'badge-green',
  completed: 'badge-slate',
  cancelled: 'badge-red',
};

export default function AdminDashboard() {
  const { getSocket } = useSocket();
  const [activeTab, setActiveTab] = useState('map');
  const [stats, setStats] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [driverFilter, setDriverFilter] = useState('ALL');
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notification, setNotification] = useState(null);
  const [unsatisfiedSos, setUnsatisfiedSos] = useState(0);

  const showNotification = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [statsData, driversData, ridesData] = await Promise.all([
        adminService.getStats(),
        adminService.getAllDrivers(),
        adminService.getAllRides(),
      ]);
      setStats(statsData);
      setDrivers(driversData.drivers || []);
      setRides(ridesData.rides || []);
      setUnsatisfiedSos(statsData.pendingSosAlerts || 0);
    } catch (err) {
      console.error('Failed to load admin data', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-time SOS indicator
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onSos = () => {
      setUnsatisfiedSos((n) => n + 1);
      showNotification('🆘 New SOS Alert received!', 'error');
      setStats((prev) => prev ? { ...prev, pendingSosAlerts: (prev.pendingSosAlerts || 0) + 1 } : prev);
    };

    const onResolved = () => {
      setUnsatisfiedSos((n) => Math.max(0, n - 1));
      setStats((prev) => prev ? { ...prev, pendingSosAlerts: Math.max(0, (prev.pendingSosAlerts || 1) - 1) } : prev);
    };

    socket.on('sosAlert', onSos);
    socket.on('sosResolved', onResolved);

    return () => {
      socket.off('sosAlert', onSos);
      socket.off('sosResolved', onResolved);
    };
  }, [getSocket]);

  const handleApprove = async (userId) => {
    try {
      await adminService.approveDriver(userId);
      setDrivers((prev) =>
        prev.map((d) =>
          String(d.userId?._id) === String(userId)
            ? { ...d, userId: { ...d.userId, isApproved: true } }
            : d
        )
      );
      showNotification('Driver approved.', 'success');
    } catch { showNotification('Failed to approve driver.', 'error'); }
  };

  const handleBlock = async (userId) => {
    if (!window.confirm('Block this driver?')) return;
    try {
      await adminService.blockDriver(userId);
      setDrivers((prev) =>
        prev.map((d) =>
          String(d.userId?._id) === String(userId)
            ? { ...d, userId: { ...d.userId, isBlocked: true }, isOnline: false }
            : d
        )
      );
      showNotification('Driver blocked.', 'success');
    } catch { showNotification('Failed to block driver.', 'error'); }
  };

  const handleUnblock = async (userId) => {
    try {
      await adminService.unblockDriver(userId);
      setDrivers((prev) =>
        prev.map((d) =>
          String(d.userId?._id) === String(userId)
            ? { ...d, userId: { ...d.userId, isBlocked: false } }
            : d
        )
      );
      showNotification('Driver unblocked.', 'success');
    } catch { showNotification('Failed to unblock driver.', 'error'); }
  };

  const handleRemove = async (userId) => {
    if (!window.confirm('Permanently remove this driver? This cannot be undone.')) return;
    try {
      await adminService.removeDriver(userId);
      setDrivers((prev) => prev.filter((d) => String(d.userId?._id) !== String(userId)));
      showNotification('Driver removed.', 'success');
    } catch { showNotification('Failed to remove driver.', 'error'); }
  };

  const statCards = [
    { label: 'Total Drivers', value: stats?.totalDrivers ?? '—', icon: Car, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Total Riders', value: stats?.totalRiders ?? '—', icon: Users, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'Active Rides', value: stats?.activeRides ?? '—', icon: Activity, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'SOS Alerts', value: stats?.pendingSosAlerts ?? '—', icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10', alert: unsatisfiedSos > 0 },
    { label: 'Red Zone', value: stats?.redZoneDrivers ?? '—', icon: Shield, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  ];

  return (
    <div className="min-h-screen bg-surface-900 flex flex-col">
      <Navbar />

      {/* Toast */}
      {notification && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl font-medium text-sm shadow-xl animate-slide-up max-w-xs text-center ${
          notification.type === 'success' ? 'bg-emerald-600' :
          notification.type === 'error' ? 'bg-red-600' :
          notification.type === 'warning' ? 'bg-amber-600' : 'bg-blue-600'
        } text-white`}>
          {notification.msg}
        </div>
      )}

      <div className="pt-16 flex flex-col flex-1">
        {/* Header */}
        <div className="border-b border-white/5 bg-surface-800/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h1 className="text-white font-bold text-xl flex items-center gap-2">
                  <LayoutDashboard className="w-5 h-5 text-amber-400" />
                  Admin Dashboard
                </h1>
                <p className="text-slate-400 text-sm mt-0.5">Real-time platform monitoring</p>
              </div>
              <button
                id="admin-refresh-btn"
                onClick={loadData}
                disabled={refreshing}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-sm transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-5">
              {statCards.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className={`stat-card relative ${s.alert ? 'border-red-500/40 shadow-red-500/10 shadow-lg' : ''}`}>
                    {s.alert && (
                      <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 animate-ping" />
                    )}
                    <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center`}>
                      <Icon className={`w-4 h-4 ${s.color}`} />
                    </div>
                    <p className="text-white font-bold text-2xl">{s.value}</p>
                    <p className="text-slate-500 text-xs">{s.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-white/5 bg-surface-800/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex overflow-x-auto">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                const hasBadge = tab.id === 'sos' && unsatisfiedSos > 0;
                return (
                  <button
                    key={tab.id}
                    id={`admin-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-5 py-4 text-sm font-medium border-b-2 transition-all whitespace-nowrap relative ${
                      isActive
                        ? 'border-blue-500 text-blue-400'
                        : 'border-transparent text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                    {hasBadge && (
                      <span className="absolute top-3 right-2 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
            {/* Live Map Tab */}
            {activeTab === 'map' && (
              <div className="h-[600px] rounded-2xl overflow-hidden border border-white/8">
                <LiveMap />
              </div>
            )}

            {/* Drivers Tab */}
            {activeTab === 'drivers' && (() => {
              const filteredDrivers = drivers.filter(d => {
                if (driverFilter === 'BANNED') return d.userId?.isBlocked;
                if (driverFilter === 'RED') return d.zone === 'RED' && !d.userId?.isBlocked;
                if (driverFilter === 'YELLOW') return d.zone === 'YELLOW' && !d.userId?.isBlocked;
                if (driverFilter === 'GREEN') return d.zone === 'GREEN' && !d.userId?.isBlocked;
                return true; // ALL
              });
              return (
              <div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3">
                  <h2 className="text-white font-semibold">{filteredDrivers.length} Drivers</h2>
                  <div className="flex items-center gap-2 flex-wrap">
                    <select 
                      value={driverFilter} 
                      onChange={e => setDriverFilter(e.target.value)}
                      className="bg-surface-800 border border-white/10 text-white rounded-lg px-3 py-1.5 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="ALL">All Drivers</option>
                      <option value="GREEN">Green Zone (Good)</option>
                      <option value="YELLOW">Yellow Zone (Warning)</option>
                      <option value="RED">Red Zone (Risk)</option>
                      <option value="BANNED">Banned / Blocked</option>
                    </select>
                    <span className="badge-amber">{drivers.filter(d => !d.userId?.isApproved && !d.userId?.isBlocked).length} pending</span>
                  </div>
                </div>
                {filteredDrivers.length === 0 ? (
                  <div className="glass-card rounded-2xl p-12 text-center">
                    <Car className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                    <p className="text-slate-400">No drivers match this filter.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredDrivers.map((d) => (
                      <div key={d._id} className={d.userId?.isBlocked ? 'opacity-80 ring-2 ring-red-500/50 rounded-2xl relative' : ''}>
                        {d.userId?.isBlocked && (
                          <div className="absolute -top-3 -right-3 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-lg shadow-lg z-10 rotate-12">
                            BANNED
                          </div>
                        )}
                        <DriverCard
                          profile={d}
                          onApprove={handleApprove}
                          onBlock={handleBlock}
                          onUnblock={handleUnblock}
                          onRemove={handleRemove}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )})()}

            {/* Rides Tab */}
            {activeTab === 'rides' && (
              <div>
                <h2 className="text-white font-semibold mb-4">{rides.length} Rides</h2>
                <div className="space-y-2">
                  {rides.length === 0 ? (
                    <div className="glass-card rounded-2xl p-12 text-center">
                      <Activity className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                      <p className="text-slate-400">No rides yet.</p>
                    </div>
                  ) : rides.map((ride) => (
                    <div key={ride._id} className="glass-card rounded-xl p-4 flex flex-wrap items-center gap-4 hover:border-white/15 transition-all">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={rideStatusColor[ride.status] || 'badge-slate'}>{ride.status}</span>
                          <span className="text-slate-400 text-xs capitalize">{ride.vehicleType}</span>
                          {ride.fare > 0 && <span className="text-emerald-400 text-xs font-medium">₹{ride.fare}</span>}
                        </div>
                        <p className="text-slate-300 text-sm mt-1 truncate">
                          {ride.pickup?.address || 'Pickup'} → {ride.dropoff?.address || 'Dropoff'}
                        </p>
                        <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
                          <span>Rider: {ride.riderId?.name || '—'}</span>
                          <span>Driver: {ride.driverId?.name || '—'}</span>
                        </div>
                      </div>
                      <span className="text-slate-600 text-xs whitespace-nowrap">
                        {new Date(ride.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SOS Alerts Tab */}
            {activeTab === 'sos' && <SosPanel />}
          </div>
        </div>
      </div>
    </div>
  );
}
