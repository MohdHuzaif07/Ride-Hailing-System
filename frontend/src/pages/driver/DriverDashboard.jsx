import { useState, useEffect, useRef } from 'react';
import { Power, MapPin, CheckCircle, XCircle, Car, Navigation, Loader2, Clock, AlertTriangle } from 'lucide-react';
import Navbar from '../../components/Navbar';
import GoogleMapWrapper from '../../components/GoogleMapWrapper';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { driverService } from '../../services/driverService';

export default function DriverDashboard() {
  const { user } = useAuth();
  const { getSocket } = useSocket();

  const [profile, setProfile] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [pendingRide, setPendingRide] = useState(null);
  const [activeRide, setActiveRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [notification, setNotification] = useState(null);
  const [currentPos, setCurrentPos] = useState({ lat: 12.9716, lng: 77.5946 });
  const locationIntervalRef = useRef(null);

  const showNotification = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Load profile + pending ride
  useEffect(() => {
    Promise.all([
      driverService.getProfile(),
      driverService.getPendingRide(),
    ]).then(([{ profile: p }, { ride: r }]) => {
      setProfile(p);
      setIsOnline(p.isOnline);
      if (r) {
        if (['matched'].includes(r.status)) setPendingRide(r);
        else if (['otp_pending', 'active'].includes(r.status)) setActiveRide(r);
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  // Socket listeners
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onRideRequest = (data) => {
      setPendingRide(data);
      showNotification('🔔 New ride request!', 'info');
    };

    const onRideCancelled = (data) => {
      if (pendingRide && pendingRide.rideId === data?.rideId) {
        setPendingRide(null);
        showNotification('Ride was cancelled by the rider.', 'warning');
      } else if (activeRide && (activeRide.rideId === data?.rideId || activeRide._id === data?.rideId)) {
        setActiveRide(null);
        setOtp('');
        showNotification('Ride was cancelled by the rider.', 'warning');
      }
    };

    const onRideTaken = (data) => {
      if (pendingRide && pendingRide.rideId === data.rideId) {
        setPendingRide(null);
        showNotification('Ride was accepted by another driver.', 'info');
      }
    };

    socket.on('rideRequest', onRideRequest);
    socket.on('rideCancelled', onRideCancelled);
    socket.on('rideTaken', onRideTaken);

    return () => {
      socket.off('rideRequest', onRideRequest);
      socket.off('rideCancelled', onRideCancelled);
      socket.off('rideTaken', onRideTaken);
    };
  }, [getSocket, pendingRide]);

  // Live location broadcasting when online
  useEffect(() => {
    if (!isOnline) {
      clearInterval(locationIntervalRef.current);
      return;
    }

    const broadcastLocation = () => {
      navigator.geolocation?.getCurrentPosition(
        (pos) => {
          const location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCurrentPos(location);

          const socket = getSocket();
          if (socket) {
            // riderId can be a plain string (from socket event) OR object (from DB populate)
            const activeRideId = activeRide?.rideId || activeRide?._id || null;
            const riderIdRaw = activeRide?.riderId;
            const riderId = riderIdRaw?._id
              ? String(riderIdRaw._id)
              : riderIdRaw
              ? String(riderIdRaw)
              : null;

            socket.emit('driverLocationUpdate', {
              lat: location.lat,
              lng: location.lng,
              riderId,
              rideId: activeRideId,
            });
          }
        },
        // GPS failed — broadcast last known position anyway
        () => {
          const socket = getSocket();
          if (socket && currentPos.lat) {
            const riderIdRaw = activeRide?.riderId;
            const riderId = riderIdRaw?._id ? String(riderIdRaw._id) : riderIdRaw ? String(riderIdRaw) : null;
            socket.emit('driverLocationUpdate', {
              lat: currentPos.lat,
              lng: currentPos.lng,
              riderId,
            });
          }
        },
        { timeout: 5000, maximumAge: 10000 }
      );
    };

    broadcastLocation();
    locationIntervalRef.current = setInterval(broadcastLocation, 5000);
    return () => clearInterval(locationIntervalRef.current);
  }, [isOnline, activeRide, getSocket]);

  const handleToggleOnline = async () => {
    if (!user?.isApproved) {
      showNotification('Your account is pending admin approval.', 'warning');
      return;
    }
    setToggling(true);
    try {
      // Get GPS BEFORE toggling so real position is saved in DB
      let posToSend = currentPos;
      if (!isOnline) {
        posToSend = await new Promise((resolve) => {
          navigator.geolocation?.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => resolve(currentPos), // fallback to last known position
            { timeout: 4000 }
          );
          // If geolocation not supported, resolve immediately
          if (!navigator.geolocation) resolve(currentPos);
        });
        setCurrentPos(posToSend);
      }

      const data = await driverService.toggleOnline(posToSend);
      setIsOnline(data.isOnline);
      showNotification(data.message, 'success');
    } catch (err) {
      showNotification('Failed to update status.', 'error');
    } finally {
      setToggling(false);
    }
  };

  const handleAccept = async () => {
    if (!pendingRide) return;
    try {
      await driverService.acceptRide(pendingRide.rideId);
      setActiveRide({ ...pendingRide, status: 'otp_pending' });
      setPendingRide(null);
      showNotification('Ride accepted! Head to pickup location.', 'success');
    } catch (err) {
      showNotification(err.response?.data?.message || 'Failed to accept ride.', 'error');
    }
  };

  const handleReject = async () => {
    if (!pendingRide) return;
    try {
      await driverService.rejectRide(pendingRide.rideId);
      setPendingRide(null);
      showNotification('Ride rejected.', 'info');
    } catch (err) {
      showNotification('Failed to reject ride.', 'error');
    }
  };

  const handleStartRide = async () => {
    if (!otp) { setOtpError('Enter the OTP from rider.'); return; }
    setOtpError('');
    try {
      await driverService.startRide(activeRide.rideId || activeRide._id, otp);
      setActiveRide((prev) => ({ ...prev, status: 'active' }));
      showNotification('Ride started! Navigate to destination.', 'success');
    } catch (err) {
      setOtpError(err.response?.data?.message || 'Invalid OTP.');
    }
  };

  const handleEndRide = async () => {
    if (!window.confirm('End this ride?')) return;
    try {
      await driverService.endRide(activeRide.rideId || activeRide._id);
      setActiveRide(null);
      showNotification('Ride completed! Great job.', 'success');
    } catch (err) {
      showNotification(err.response?.data?.message || 'Failed to end ride.', 'error');
    }
  };

  const markers = [];
  if (activeRide?.pickup?.lat) markers.push({ lat: activeRide.pickup.lat, lng: activeRide.pickup.lng, color: '#3b82f6', title: 'Pickup' });
  if (activeRide?.dropoff?.lat) markers.push({ lat: activeRide.dropoff.lat, lng: activeRide.dropoff.lng, color: '#ef4444', title: 'Dropoff' });

  if (loading) return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-900 flex flex-col">
      <Navbar />

      {notification && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl font-medium text-sm shadow-xl animate-slide-up ${
          notification.type === 'success' ? 'bg-emerald-600' :
          notification.type === 'error' ? 'bg-red-600' :
          notification.type === 'warning' ? 'bg-amber-600' : 'bg-blue-600'
        } text-white max-w-xs text-center`}>
          {notification.msg}
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row pt-16">
        {/* Left panel */}
        <div className="w-full lg:w-96 xl:w-[420px] flex-shrink-0 bg-surface-800/50 border-r border-white/5 overflow-y-auto">
          <div className="p-5 space-y-5">
            {/* Approval banner */}
            {!user?.isApproved && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-amber-300 font-semibold text-sm">Pending Approval</p>
                  <p className="text-amber-400/70 text-xs mt-0.5">Your account is being reviewed by admin. You'll be notified when approved.</p>
                </div>
              </div>
            )}

            {/* Profile card */}
            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-br from-cyan-600/30 to-blue-600/20 rounded-full flex items-center justify-center flex-shrink-0">
                  <Car className="w-7 h-7 text-cyan-400" />
                </div>
                <div className="flex-1">
                  <p className="text-white font-bold">{user?.name}</p>
                  <p className="text-slate-400 text-sm capitalize">{profile?.vehicleType} · {profile?.licensePlate}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-500">Score: </span>
                    <span className={`text-xs font-bold ${profile?.zone === 'RED' ? 'text-red-400' : 'text-emerald-400'}`}>
                      {Math.round((profile?.score || 1) * 100)}%
                    </span>
                    {profile?.zone === 'RED' && (
                      <span className="badge-red text-xs"><AlertTriangle className="w-2.5 h-2.5" />Red Zone</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-white/5">
                <div className="text-center">
                  <p className="text-white font-bold text-lg">{profile?.total_rides || 0}</p>
                  <p className="text-slate-500 text-xs">Total Rides</p>
                </div>
                <div className="text-center border-x border-white/5">
                  <p className="text-white font-bold text-lg">{profile?.negative_feedback_count || 0}</p>
                  <p className="text-slate-500 text-xs">Complaints</p>
                </div>
                <div className="text-center">
                  <p className={`font-bold text-lg ${profile?.zone === 'RED' ? 'text-red-400' : 'text-emerald-400'}`}>
                    {profile?.zone || 'GREEN'}
                  </p>
                  <p className="text-slate-500 text-xs">Zone</p>
                </div>
              </div>
            </div>

            {/* Online Toggle */}
            <button
              id="toggle-online-btn"
              onClick={handleToggleOnline}
              disabled={toggling || !user?.isApproved}
              className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-bold text-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg ${
                isOnline
                  ? 'bg-emerald-600/20 border-2 border-emerald-500/40 text-emerald-400 hover:bg-emerald-600/30 shadow-emerald-600/10'
                  : 'bg-slate-700/50 border-2 border-slate-600 text-slate-300 hover:bg-slate-700 shadow-slate-900/30'
              }`}
            >
              {toggling ? <Loader2 className="w-5 h-5 animate-spin" /> : <Power className="w-5 h-5" />}
              {isOnline ? 'You are Online' : 'Go Online'}
            </button>

            {/* State: waiting for ride */}
            {isOnline && !pendingRide && !activeRide && (
              <div className="glass-card rounded-2xl p-6 text-center">
                <div className="w-12 h-12 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-6 h-6 text-blue-400 animate-pulse" />
                </div>
                <p className="text-slate-300 font-medium">Waiting for rides...</p>
                <p className="text-slate-500 text-sm mt-1">You'll be notified when a ride request matches you.</p>
              </div>
            )}

            {/* Incoming ride request */}
            {pendingRide && (
              <div className="bg-blue-600/10 border border-blue-500/30 rounded-2xl p-5 space-y-4 animate-slide-up">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
                  <p className="text-blue-400 font-bold">New Ride Request!</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">PICKUP</p>
                      <p className="text-slate-200 text-sm">{pendingRide.pickup?.address || `${pendingRide.pickup?.lat?.toFixed(4)}, ${pendingRide.pickup?.lng?.toFixed(4)}`}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-2.5 h-2.5 text-red-400 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-slate-500">DROPOFF</p>
                      <p className="text-slate-200 text-sm">{pendingRide.dropoff?.address || `${pendingRide.dropoff?.lat?.toFixed(4)}, ${pendingRide.dropoff?.lng?.toFixed(4)}`}</p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2.5 pt-1">
                  <span className="glass-card rounded-lg px-3 py-1.5 text-sm capitalize text-cyan-300">{pendingRide.vehicleType}</span>
                  <span className="glass-card rounded-lg px-3 py-1.5 text-sm text-slate-300">{pendingRide.distanceKm?.toFixed(1)} km</span>
                  <span className="glass-card rounded-lg px-3 py-1.5 text-sm text-emerald-300">₹{pendingRide.fare}</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button id="accept-ride-btn" onClick={handleAccept} className="btn-success flex items-center justify-center gap-1.5">
                    <CheckCircle className="w-4 h-4" />Accept
                  </button>
                  <button id="reject-ride-btn" onClick={handleReject} className="btn-secondary flex items-center justify-center gap-1.5">
                    <XCircle className="w-4 h-4" />Reject
                  </button>
                </div>
              </div>
            )}

            {/* Active ride */}
            {activeRide && (
              <div className="glass-card rounded-2xl p-5 space-y-4 animate-slide-up">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${activeRide.status === 'active' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-pulse'}`} />
                  <p className="text-white font-bold">
                    {activeRide.status === 'active' ? 'Ride in Progress' : 'Arrived at Pickup'}
                  </p>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-slate-500">Rider:</span>
                    <span>{activeRide.riderId?.name || 'Rider'}</span>
                  </div>
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-slate-500">From:</span>
                    <span className="truncate">{activeRide.pickup?.address || 'Pickup'}</span>
                  </div>
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-slate-500">To:</span>
                    <span className="truncate">{activeRide.dropoff?.address || 'Dropoff'}</span>
                  </div>
                </div>

                {/* OTP verification */}
                {activeRide.status === 'otp_pending' && (
                  <div className="space-y-2">
                    <label htmlFor="otp-input" className="block text-slate-300 text-sm font-medium">
                      Enter Rider's OTP
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="otp-input"
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="6-digit OTP"
                        maxLength={6}
                        className="input-field flex-1 text-center text-xl font-mono tracking-widest"
                      />
                      <button id="verify-otp-btn" onClick={handleStartRide} className="btn-success px-4 py-2.5 text-sm">
                        Start
                      </button>
                    </div>
                    {otpError && <p className="text-red-400 text-xs">{otpError}</p>}
                  </div>
                )}

                {activeRide.status === 'active' && (
                  <button id="end-ride-btn" onClick={handleEndRide} className="btn-success w-full flex items-center justify-center gap-2">
                    <CheckCircle className="w-4 h-4" />End Ride
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Map */}
        <div className="flex-1 h-[400px] lg:h-auto">
          <GoogleMapWrapper
            center={currentPos}
            markers={markers}
            zoom={14}
            className="w-full h-full"
          />
        </div>
      </div>
    </div>
  );
}
