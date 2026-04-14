import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { sosService } from '../services/driverService';
import { useSocket } from '../context/SocketContext';

export default function SosButton({ rideId, riderId }) {
  const [triggered, setTriggered] = useState(false);
  const [loading, setLoading] = useState(false);
  const { getSocket } = useSocket();

  const handleSos = async () => {
    if (triggered || loading) return;

    const confirmed = window.confirm(
      '🆘 SOS Alert\n\nThis will immediately notify the admin and send an SMS with your live location to your emergency contacts. Continue?'
    );
    if (!confirmed) return;

    setLoading(true);

    // Get current GPS position if available
    let location = { lat: 0, lng: 0 };
    try {
      const pos = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
      );
      location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    } catch {
      // Use default fallback
    }

    try {
      // REST — creates DB record
      await sosService.trigger({ rideId, location, message: 'Rider triggered emergency SOS' });

      // Socket — real-time push to admin
      const socket = getSocket();
      if (socket) {
        socket.emit('sosTrigger', { rideId, riderId, location });
      }

      setTriggered(true);
    } catch (err) {
      alert('Failed to send SOS. Please call emergency services directly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      id="sos-button"
      onClick={handleSos}
      disabled={loading}
      aria-label="Emergency SOS Button"
      className={`
        fixed bottom-6 right-6 z-50
        flex items-center gap-2
        px-5 py-3.5 rounded-2xl
        font-bold text-white text-sm
        transition-all duration-300
        shadow-2xl
        ${triggered
          ? 'bg-emerald-600 shadow-emerald-600/30 cursor-default scale-95'
          : 'bg-red-600 shadow-red-600/40 hover:bg-red-500 hover:scale-105 active:scale-95 sos-pulse'
        }
        ${loading ? 'opacity-70 cursor-wait' : ''}
      `}
    >
      <AlertTriangle className="w-5 h-5" />
      {loading ? 'Sending...' : triggered ? 'SOS Sent ✓' : 'SOS'}
    </button>
  );
}
