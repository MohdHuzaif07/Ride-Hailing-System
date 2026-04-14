import { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import GoogleMapWrapper from './GoogleMapWrapper';

export default function LiveMap() {
  const { getSocket } = useSocket();
  const [drivers, setDrivers] = useState([]);

  // Listen for real-time location updates from socket
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleLocationUpdate = ({ driverId, lat, lng, name, zone }) => {
      setDrivers((prev) => {
        const exists = prev.find((d) => d.driverId === String(driverId));
        if (exists) {
          return prev.map((d) =>
            d.driverId === String(driverId) ? { ...d, lat, lng } : d
          );
        }
        return [...prev, { driverId: String(driverId), lat, lng, name: name || 'Driver', zone }];
      });
    };

    const handleDriverStatus = ({ driverId, isOnline }) => {
      if (!isOnline) {
        setDrivers((prev) => prev.filter((d) => d.driverId !== String(driverId)));
      }
    };

    socket.on('driverLocationUpdate', handleLocationUpdate);
    socket.on('driverStatusChanged', handleDriverStatus);

    return () => {
      socket.off('driverLocationUpdate', handleLocationUpdate);
      socket.off('driverStatusChanged', handleDriverStatus);
    };
  }, [getSocket]);

  const markers = drivers
    .filter((d) => d.lat && d.lng)
    .map((d) => ({
      lat: d.lat,
      lng: d.lng,
      title: d.name,
      color: d.zone === 'RED' ? '#ef4444' : '#22c55e',
    }));

  return (
    <div className="w-full h-full relative">
      <GoogleMapWrapper
        markers={markers}
        className="w-full h-full"
        zoom={12}
      />
      {/* Legend */}
      <div className="absolute top-3 left-3 z-[1000] glass-card rounded-xl px-3 py-2 text-xs space-y-1.5">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
          <span className="text-slate-300">
            Green zone ({drivers.filter((d) => d.zone !== 'RED').length})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
          <span className="text-slate-300">
            Red zone ({drivers.filter((d) => d.zone === 'RED').length})
          </span>
        </div>
        <div className="text-slate-500 pt-1 border-t border-white/5">
          {drivers.length} driver{drivers.length !== 1 ? 's' : ''} online
        </div>
      </div>
    </div>
  );
}
