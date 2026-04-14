import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Car, MapPin, Shield, Share2, Phone, AlertTriangle, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import Navbar from '../../components/Navbar';
import GoogleMapWrapper from '../../components/GoogleMapWrapper';
import SosButton from '../../components/SosButton';
import RideCard from '../../components/RideCard';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useRide } from '../../context/RideContext';
import { rideService } from '../../services/rideService';

export default function RideStatus() {
  const { rideId } = useParams();
  const { user } = useAuth();
  const { getSocket } = useSocket();
  const { activeRide, matchedDriver, driverLocation, fareBreakdown, setRideData, updateRideStatus, updateDriverLocation, clearRide } = useRide();
  const navigate = useNavigate();

  const [ride, setRide] = useState(activeRide);
  const [driver, setDriver] = useState(matchedDriver);
  const [otp, setOtp] = useState(null);
  const [loading, setLoading] = useState(!activeRide);
  const [notification, setNotification] = useState(null);
  const [mapCenter, setMapCenter] = useState({ lat: 12.9716, lng: 77.5946 });
  const [driverPos, setDriverPos] = useState(driverLocation);
  const [currentFareBreakdown, setCurrentFareBreakdown] = useState(fareBreakdown);
  const [sharing, setSharing] = useState(false);

  // Load ride if context is empty (e.g. page refresh)
  useEffect(() => {
    if (!activeRide) {
      rideService.getRide(rideId).then(({ ride: r }) => {
        setRide(r);
        setLoading(false);
      }).catch(() => navigate('/rider'));
    }
  }, [rideId]);

  // Fetch OTP
  useEffect(() => {
    if (ride?.status === 'otp_pending') {
      rideService.getRideOtp(rideId).then(({ otp: o }) => setOtp(o)).catch(() => {});
    }
  }, [ride?.status, rideId]);

  // Set initial map center from pickup
  useEffect(() => {
    if (ride?.pickup?.lat) {
      setMapCenter({ lat: ride.pickup.lat, lng: ride.pickup.lng });
    }
  }, [ride]);

  const showNotification = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Socket listeners
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onDriverLocation = ({ lat, lng }) => {
      setDriverPos({ lat, lng });
      setMapCenter({ lat, lng });
      updateDriverLocation({ lat, lng });
    };

    const onRideAccepted = ({ driver: d }) => {
      setDriver(d);
      updateRideStatus('otp_pending');
      setRide((prev) => prev ? { ...prev, status: 'otp_pending' } : prev);
      showNotification('🚗 Driver accepted your ride and is on the way!', 'success');
    };

    const onRideStarted = () => {
      updateRideStatus('active');
      setRide((prev) => prev ? { ...prev, status: 'active' } : prev);
      setOtp(null);
      showNotification('🎉 Ride started! Enjoy your journey.', 'success');
    };

    const onRideEnded = ({ fare, fareBreakdown: fb }) => {
      updateRideStatus('completed');
      setRide((prev) => prev ? { ...prev, status: 'completed', fare } : prev);
      setCurrentFareBreakdown(fb);
      showNotification(`✅ You've arrived! Total: ₹${fare}`, 'success');
      // Removed auto-redirect so the user can inspect fare and manually click feedback
    };

    const onRideCancelled = () => {
      updateRideStatus('cancelled');
      setRide((prev) => prev ? { ...prev, status: 'cancelled' } : prev);
      showNotification('❌ Ride was cancelled.', 'error');
      setTimeout(() => { clearRide(); navigate('/rider'); }, 3000);
    };

    const onRideRejected = ({ message }) => {
      showNotification(message, 'warning');
    };

    socket.on('driverLocationUpdate', onDriverLocation);
    socket.on('rideAccepted', onRideAccepted);
    socket.on('rideStarted', onRideStarted);
    socket.on('rideEnded', onRideEnded);
    socket.on('rideCancelled', onRideCancelled);
    socket.on('rideRejected', onRideRejected);

    return () => {
      socket.off('driverLocationUpdate', onDriverLocation);
      socket.off('rideAccepted', onRideAccepted);
      socket.off('rideStarted', onRideStarted);
      socket.off('rideEnded', onRideEnded);
      socket.off('rideCancelled', onRideCancelled);
      socket.off('rideRejected', onRideRejected);
    };
  }, [getSocket]);

  const handleCancel = async () => {
    if (!window.confirm('Cancel this ride?')) return;
    try {
      await rideService.cancelRide(rideId);
      clearRide();
      navigate('/rider');
    } catch (err) {
      showNotification(err.response?.data?.message || 'Cannot cancel at this stage.', 'error');
    }
  };

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const { message } = await rideService.shareRide(rideId);
      // This fulfills the "Simulate SMS by showing alert/popup" requirement
      window.alert(`📲 SMS Simulation:\n\n${message}\n\nCheck server console for actual SMS payload.`);
      showNotification('Messages dispatched!', 'success');
    } catch (err) {
      showNotification(err.response?.data?.message || 'Failed to share ride. Do you have emergency contacts?', 'error');
    } finally {
      setSharing(false);
    }
  };

  // Build map markers
  const markers = [];
  if (ride?.pickup?.lat) markers.push({ lat: ride.pickup.lat, lng: ride.pickup.lng, color: '#3b82f6', title: 'Pickup' });
  if (ride?.dropoff?.lat) markers.push({ lat: ride.dropoff.lat, lng: ride.dropoff.lng, color: '#ef4444', title: 'Dropoff' });

  const currentRide = ride || activeRide;
  const currentDriver = driver || matchedDriver;
  const currentFare = currentFareBreakdown || fareBreakdown;

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-900 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" />
          <p className="text-slate-400">Loading your ride...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-900 flex flex-col">
      <Navbar />

      {/* Notification Toast */}
      {notification && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl font-medium text-sm shadow-xl animate-slide-up ${
          notification.type === 'success' ? 'bg-emerald-600' :
          notification.type === 'error' ? 'bg-red-600' :
          notification.type === 'warning' ? 'bg-amber-600' : 'bg-blue-600'
        } text-white`}>
          {notification.msg}
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row pt-16">
        {/* Map */}
        <div className="flex-1 h-[50vh] lg:h-auto relative">
          <GoogleMapWrapper
            center={mapCenter}
            markers={markers}
            driverMarker={driverPos}
            zoom={14}
            className="w-full h-full"
          />

          {/* Status overlay */}
          {['requested', 'matched'].includes(currentRide?.status) && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 glass-card rounded-xl px-5 py-3 flex items-center gap-2 text-sm text-slate-200">
              <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
              Waiting for driver to accept...
            </div>
          )}

          {currentRide?.status === 'active' && (
            <div className="absolute top-4 right-4 glass-card rounded-xl px-4 py-2 text-emerald-400 text-sm font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block" />
              Ride in progress
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="w-full lg:w-96 xl:w-[420px] flex-shrink-0 bg-surface-800/50 border-l border-white/5 overflow-y-auto">
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-white font-bold text-lg">Ride Status</h2>
              <button
                id="share-ride-btn"
                onClick={handleShare}
                className="flex items-center gap-1.5 text-slate-400 hover:text-slate-200 transition-colors text-sm"
              >
                <Share2 className="w-4 h-4" />Share
              </button>
            </div>

            <RideCard
              ride={currentRide}
              driver={currentDriver}
              fareBreakdown={currentFare}
              otp={otp}
            />

            {/* Cancel button */}
            {currentRide?.status && ['requested', 'matched', 'otp_pending'].includes(currentRide.status) && (
              <button
                id="cancel-ride-btn"
                onClick={handleCancel}
                className="w-full py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all text-sm font-medium flex items-center justify-center gap-1.5"
              >
                <XCircle className="w-4 h-4" />Cancel Ride
              </button>
            )}

            {/* Completed state */}
            {currentRide?.status === 'completed' && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 text-center space-y-3">
                <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-white font-semibold flex items-center justify-center gap-1">
                  You've arrived!
                </p>
                <p className="text-slate-400 text-sm">Please rate your overall experience.</p>
                <button
                  onClick={() => navigate(`/rider/feedback/${rideId}`)}
                  className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold transition-all shadow-lg"
                >
                  Submit Feedback
                </button>
              </div>
            )}

            {/* Help */}
            <div className="glass-card rounded-xl p-4">
              <p className="text-slate-400 text-xs font-medium mb-2">SAFETY</p>
              <p className="text-slate-500 text-xs">Use the SOS button below if you feel unsafe. Your location will be sent to our admin team immediately.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Floating SOS */}
      {currentRide && !['completed', 'cancelled'].includes(currentRide.status) && (
        <SosButton rideId={rideId} riderId={user?._id} />
      )}
    </div>
  );
}
