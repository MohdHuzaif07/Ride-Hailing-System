import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin, Navigation, Car, ChevronRight, Lock, CheckCircle,
  Loader2, Clock, RotateCcw, ArrowRight
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import GoogleMapWrapper from '../../components/GoogleMapWrapper';
import LocationSearch, { reverseGeocode } from '../../components/LocationSearch';
import EmergencyContacts from '../../components/EmergencyContacts';
import { useAuth } from '../../context/AuthContext';
import { useRide } from '../../context/RideContext';
import { rideService } from '../../services/rideService';

const VEHICLE_TYPES = [
  { value: 'economy',  label: 'Economy',  icon: '🚗', price: '₹40 + ₹10/km', eta: '3 min' },
  { value: 'premium',  label: 'Premium',  icon: '🚙', price: '₹70 + ₹18/km', eta: '5 min' },
  { value: 'suv',      label: 'SUV',      icon: '🚐', price: '₹90 + ₹22/km', eta: '7 min' },
  { value: 'auto',     label: 'Auto',     icon: '🛺', price: '₹30 + ₹7/km',  eta: '2 min' },
];

// Steps: 1=pickup, 2=dropoff, 3=vehicle
const STEPS = [
  { id: 1, label: 'Pickup' },
  { id: 2, label: 'Drop-off' },
  { id: 3, label: 'Ride Type' },
];

const EMPTY_LOC = { address: '', lat: null, lng: null };

export default function RiderDashboard() {
  const { user } = useAuth();
  const { setRideData } = useRide();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const stepRef = useRef(1); // ref to avoid stale closure in map click handler
  const [pickup, setPickup] = useState(EMPTY_LOC);
  const [dropoff, setDropoff] = useState(EMPTY_LOC);
  const [vehicleType, setVehicleType] = useState('economy');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mapCenter, setMapCenter] = useState({ lat: 12.9716, lng: 77.5946 });
  const [recentRides, setRecentRides] = useState([]);
  const [isContactsOpen, setIsContactsOpen] = useState(false);

  // Get user's current location for initial map center
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition((pos) => {
      setMapCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
    rideService.getMyRides()
      .then(({ rides }) => setRecentRides(rides.slice(0, 3)))
      .catch(() => {});
  }, []);

  // Keep stepRef in sync so map click handler always has current step
  useEffect(() => { stepRef.current = step; }, [step]);

  // Pan map when locations are set
  useEffect(() => {
    if (step === 1 && pickup.lat) setMapCenter({ lat: pickup.lat, lng: pickup.lng });
  }, [pickup]);

  useEffect(() => {
    if (step === 2 && dropoff.lat) setMapCenter({ lat: dropoff.lat, lng: dropoff.lng });
  }, [dropoff]);

  // Map click — uses stepRef (not step) to avoid stale closure
  const handleMapClick = async ({ lat, lng }) => {
    const address = await reverseGeocode(lat, lng);
    if (stepRef.current === 1) {
      setPickup({ address, lat, lng });
    } else if (stepRef.current === 2) {
      setDropoff({ address, lat, lng });
    }
    // Step 3: map is read-only, clicks ignored
  };

  const confirmPickup = () => {
    if (!pickup.lat) return;
    setStep(2);
  };

  const confirmDropoff = () => {
    if (!dropoff.lat) return;
    setStep(3);
  };

  const handleReset = () => {
    setPickup(EMPTY_LOC);
    setDropoff(EMPTY_LOC);
    setVehicleType('economy');
    setStep(1);
    setError('');
  };

  const handleRequestRide = async () => {
    if (!pickup.lat || !dropoff.lat) {
      setError('Please set both pickup and drop-off locations.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await rideService.requestRide({ pickup, dropoff, vehicleType });
      setRideData(data);
      navigate(`/rider/ride/${data.ride._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request ride. Try again.');
      setLoading(false);
    }
  };

  // Map markers
  const markers = [];
  if (pickup.lat) markers.push({ lat: pickup.lat, lng: pickup.lng, color: '#3b82f6', title: 'Pickup' });
  if (dropoff.lat) markers.push({ lat: dropoff.lat, lng: dropoff.lng, color: '#ef4444', title: 'Drop-off' });

  const selectedVehicle = VEHICLE_TYPES.find((v) => v.value === vehicleType);

  return (
    <div className="min-h-screen bg-surface-900 flex flex-col">
      <Navbar />
      <EmergencyContacts isOpen={isContactsOpen} onClose={() => setIsContactsOpen(false)} user={user} />

      <div className="flex-1 flex flex-col lg:flex-row pt-16">
        {/* ── Left Panel ── */}
        <div className="w-full lg:w-[420px] flex-shrink-0 bg-surface-800/50 border-r border-white/5 overflow-y-auto">
          <div className="p-5 space-y-5">

            {/* Greeting */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-white font-bold text-xl">
                  Hi, {user?.name?.split(' ')[0]} 👋
                </h1>
                <div className="flex gap-3 text-sm mt-0.5">
                  <p className="text-slate-400">Book your safe ride</p>
                  <button onClick={() => setIsContactsOpen(true)} className="text-red-400 hover:text-red-300 font-medium transition-colors">SOS Contacts</button>
                </div>
              </div>
              {(step > 1 || pickup.lat) && (
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1.5 text-slate-500 hover:text-slate-300 text-sm transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>

            {/* Step progress bar */}
            <div className="flex items-center gap-0">
              {STEPS.map((s, i) => {
                const done = step > s.id;
                const active = step === s.id;
                return (
                  <div key={s.id} className="flex items-center flex-1">
                    <div className="flex flex-col items-center gap-1">
                      <div className={`
                        w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300
                        ${done ? 'bg-emerald-600 text-white' : active ? 'bg-blue-600 text-white ring-4 ring-blue-500/20' : 'bg-white/10 text-slate-500'}
                      `}>
                        {done ? <CheckCircle className="w-4 h-4" /> : s.id}
                      </div>
                      <span className={`text-xs font-medium ${active ? 'text-blue-400' : done ? 'text-emerald-400' : 'text-slate-600'}`}>
                        {s.label}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={`flex-1 h-0.5 mx-2 mb-4 rounded-full transition-all duration-500 ${done ? 'bg-emerald-500' : 'bg-white/10'}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* ── STEP 1: Pickup ── */}
            {step === 1 && (
              <div className="glass-card rounded-2xl p-5 space-y-4 animate-slide-up">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-8 h-8 rounded-full bg-blue-600/20 flex items-center justify-center">
                    <Navigation className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-white font-semibold">Set Pickup Location</p>
                    <p className="text-slate-500 text-xs">Search or tap the map</p>
                  </div>
                </div>

                <LocationSearch
                  id="pickup-search"
                  label="Pickup"
                  placeholder="    e.g. Apollo Hospital, Indiranagar..."
                  value={pickup.lat ? pickup : null}
                  onChange={(loc) => { setPickup(loc); setMapCenter({ lat: loc.lat, lng: loc.lng }); }}
                  onClear={() => setPickup(EMPTY_LOC)}
                  icon={<Navigation className="w-4 h-4" />}
                  iconColor="text-blue-400"
                  mapCenter={mapCenter}
                />

                {pickup.lat && (
                  <div className="bg-blue-600/10 border border-blue-500/20 rounded-xl p-3 text-sm text-blue-300">
                    <p className="font-medium mb-0.5">📍 Pickup pinned!</p>
                    <p className="text-blue-400/70 text-xs truncate">{pickup.address}</p>
                  </div>
                )}

                <button
                  id="confirm-pickup-btn"
                  onClick={confirmPickup}
                  disabled={!pickup.lat}
                  className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Lock className="w-4 h-4" />
                  Lock Pickup & Continue
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* ── STEP 2: Dropoff ── */}
            {step === 2 && (
              <div className="space-y-4 animate-slide-up">
                {/* Locked pickup summary */}
                <div className="flex items-start gap-3 bg-emerald-500/8 border border-emerald-500/20 rounded-xl px-4 py-3">
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-emerald-400 text-xs font-semibold mb-0.5">PICKUP LOCKED</p>
                    <p className="text-slate-300 text-sm truncate">{pickup.address}</p>
                  </div>
                  <button
                    onClick={() => { setPickup(EMPTY_LOC); setStep(1); }}
                    className="text-slate-600 hover:text-slate-400 text-xs flex-shrink-0"
                  >
                    Edit
                  </button>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-full bg-red-600/20 flex items-center justify-center">
                      <MapPin className="w-4 h-4 text-red-400" />
                    </div>
                    <div>
                      <p className="text-white font-semibold">Set Drop-off Location</p>
                      <p className="text-slate-500 text-xs">Search or tap the map</p>
                    </div>
                  </div>

                  <LocationSearch
                    id="dropoff-search"
                    label="Drop-off"
                    placeholder="e.g. Phoenix Mall, MG Road..."
                    value={dropoff.lat ? dropoff : null}
                    onChange={(loc) => { setDropoff(loc); setMapCenter({ lat: loc.lat, lng: loc.lng }); }}
                    onClear={() => setDropoff(EMPTY_LOC)}
                    icon={<MapPin className="w-4 h-4" />}
                    iconColor="text-red-400"
                    mapCenter={mapCenter}
                  />

                  {dropoff.lat && (
                    <div className="bg-red-600/10 border border-red-500/20 rounded-xl p-3 text-sm text-red-300">
                      <p className="font-medium mb-0.5">🏁 Drop-off pinned!</p>
                      <p className="text-red-400/70 text-xs truncate">{dropoff.address}</p>
                    </div>
                  )}

                  <button
                    id="confirm-dropoff-btn"
                    onClick={confirmDropoff}
                    disabled={!dropoff.lat}
                    className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Lock className="w-4 h-4" />
                    Lock Drop-off & Continue
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: Vehicle & Book ── */}
            {step === 3 && (
              <div className="space-y-4 animate-slide-up">
                {/* Route summary */}
                <div className="glass-card rounded-2xl p-4 space-y-3">
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Your Route</p>
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center gap-1.5 mt-1">
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                      <div className="w-px h-6 bg-slate-700" />
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    </div>
                    <div className="flex-1 space-y-2.5">
                      <div>
                        <p className="text-slate-500 text-xs">PICKUP</p>
                        <p className="text-slate-200 text-sm leading-snug">{pickup.address}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-xs">DROP-OFF</p>
                        <p className="text-slate-200 text-sm leading-snug">{dropoff.address}</p>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setStep(2)}
                    className="text-slate-500 hover:text-slate-400 text-xs transition-colors"
                  >
                    ← Edit locations
                  </button>
                </div>

                {/* Vehicle type */}
                <div className="glass-card rounded-2xl p-4 space-y-3">
                  <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Choose Ride Type</p>
                  <div className="grid grid-cols-2 gap-2">
                    {VEHICLE_TYPES.map((v) => (
                      <button
                        key={v.value}
                        id={`vehicle-${v.value}`}
                        onClick={() => setVehicleType(v.value)}
                        className={`p-3.5 rounded-xl border text-left transition-all duration-200 ${
                          vehicleType === v.value
                            ? 'border-blue-500/60 bg-blue-600/15 shadow-inner shadow-blue-500/10'
                            : 'border-white/8 bg-white/3 hover:border-white/15 hover:bg-white/6'
                        }`}
                      >
                        <div className="text-2xl mb-1.5">{v.icon}</div>
                        <p className="text-white text-sm font-semibold">{v.label}</p>
                        <p className="text-slate-500 text-xs mt-0.5">{v.price}</p>
                        <p className="text-cyan-400 text-xs">ETA {v.eta}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-300 text-sm">
                    {error}
                  </div>
                )}

                <button
                  id="request-ride-btn"
                  onClick={handleRequestRide}
                  disabled={loading}
                  className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed py-4 text-base"
                >
                  {loading ? (
                    <><Loader2 className="w-5 h-5 animate-spin" />Finding driver...</>
                  ) : (
                    <><Car className="w-5 h-5" />Book {selectedVehicle?.icon} {selectedVehicle?.label}<ArrowRight className="w-4 h-4" /></>
                  )}
                </button>
              </div>
            )}

            {/* Recent rides */}
            {step === 1 && recentRides.length > 0 && (
              <div>
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />Recent Rides
                </p>
                <div className="space-y-2">
                  {recentRides.map((ride) => (
                    <div key={ride._id} className="glass-card rounded-xl p-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0">
                          <p className="text-slate-300 text-sm truncate">{ride.pickup?.address || 'Pickup'}</p>
                          <p className="text-slate-600 text-xs truncate mt-0.5">→ {ride.dropoff?.address || 'Dropoff'}</p>
                        </div>
                        <span className={`text-xs flex-shrink-0 font-medium ${
                          ride.status === 'completed' ? 'text-emerald-400' :
                          ride.status === 'cancelled' ? 'text-red-400' : 'text-blue-400'
                        }`}>
                          {ride.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Map ── */}
        <div className="flex-1 h-[45vh] lg:h-auto relative">
          <GoogleMapWrapper
            center={mapCenter}
            markers={markers}
            onMapClick={handleMapClick}
            className="w-full h-full"
            zoom={14}
          />

          {/* Map instruction chip */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] pointer-events-none">
            <div className="glass-card rounded-full px-4 py-2 text-sm font-medium text-slate-300 shadow-lg whitespace-nowrap">
              {step === 1 && '📍 Tap map to pin pickup'}
              {step === 2 && '🏁 Tap map to pin drop-off'}
              {step === 3 && '✅ Route confirmed — choose your ride'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
