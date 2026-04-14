import { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, CheckCircle, Clock, MapPin, Phone } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { adminService } from '../services/adminService';

export default function SosPanel() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { getSocket } = useSocket();

  const fetchAlerts = useCallback(async () => {
    try {
      const { alerts: list } = await adminService.getSosAlerts();
      setAlerts(list);
    } catch (err) {
      console.error('Failed to fetch SOS alerts', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // Real-time SOS events
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNewSos = (data) => {
      setAlerts((prev) => [
        {
          _id: data.alertId,
          riderId: { name: data.riderName, phone: data.riderPhone },
          driverId: { name: data.driverName },
          location: data.location,
          message: data.message,
          isResolved: false,
          createdAt: data.timestamp,
        },
        ...prev,
      ]);
    };

    const handleResolved = ({ alertId }) => {
      setAlerts((prev) =>
        prev.map((a) => (String(a._id) === String(alertId) ? { ...a, isResolved: true } : a))
      );
    };

    socket.on('sosAlert', handleNewSos);
    socket.on('sosResolved', handleResolved);

    return () => {
      socket.off('sosAlert', handleNewSos);
      socket.off('sosResolved', handleResolved);
    };
  }, [getSocket]);

  const handleResolve = async (alertId) => {
    try {
      await adminService.resolveSos(alertId);
      setAlerts((prev) =>
        prev.map((a) => (String(a._id) === String(alertId) ? { ...a, isResolved: true } : a))
      );
    } catch (err) {
      alert('Failed to resolve alert.');
    }
  };

  const activeAlerts = alerts.filter((a) => !a.isResolved);
  const resolved = alerts.filter((a) => a.isResolved);

  return (
    <div className="space-y-4">
      {/* Active Alerts */}
      {activeAlerts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-red-400 font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 animate-bounce-gentle" />
            Active Alerts ({activeAlerts.length})
          </h3>
          {activeAlerts.map((alert) => (
            <div
              key={alert._id}
              className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 space-y-3 animate-slide-up"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-white font-semibold">{alert.riderId?.name || 'Unknown Rider'}</p>
                  <p className="text-slate-400 text-sm">{alert.message}</p>
                  {alert.riderId?.phone && (
                    <p className="text-red-300 text-sm flex items-center gap-1 mt-1">
                      <Phone className="w-3.5 h-3.5" />{alert.riderId.phone}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-red-400 text-xs flex-shrink-0">
                  <AlertTriangle className="w-4 h-4 animate-pulse" />
                  LIVE
                </div>
              </div>

              {alert.location?.lat !== 0 && (
                <p className="text-slate-400 text-xs flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {alert.location?.lat?.toFixed(5)}, {alert.location?.lng?.toFixed(5)}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  id={`resolve-sos-${alert._id}`}
                  onClick={() => handleResolve(alert._id)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-all"
                >
                  <CheckCircle className="w-4 h-4" />
                  Mark Resolved
                </button>
                <span className="text-slate-500 text-xs flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {new Date(alert.createdAt).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && activeAlerts.length === 0 && (
        <div className="glass-card rounded-xl p-8 text-center">
          <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
          <p className="text-slate-300 font-medium">No active SOS alerts</p>
          <p className="text-slate-500 text-sm mt-1">All clear — monitoring in real-time</p>
        </div>
      )}

      {/* Resolved */}
      {resolved.length > 0 && (
        <details className="mt-4">
          <summary className="text-slate-500 text-sm cursor-pointer hover:text-slate-400 transition-colors">
            {resolved.length} resolved alert{resolved.length !== 1 ? 's' : ''}
          </summary>
          <div className="mt-3 space-y-2">
            {resolved.slice(0, 5).map((alert) => (
              <div key={alert._id} className="bg-white/5 rounded-lg p-3 opacity-60">
                <p className="text-slate-300 text-sm">{alert.riderId?.name} — {alert.message}</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  Resolved · {new Date(alert.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
