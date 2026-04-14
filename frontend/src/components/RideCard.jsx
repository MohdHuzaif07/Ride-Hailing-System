import { Star, Car, MapPin, Shield, AlertTriangle } from 'lucide-react';
import DriverScoreBar from './DriverScoreBar';

export default function RideCard({ ride, driver, fareBreakdown, otp }) {
  if (!ride) return null;

  const statusConfig = {
    requested: { label: 'Finding Driver...', color: 'badge-blue', pulse: true },
    matched: { label: 'Driver Found', color: 'badge-blue', pulse: true }, // Legacy
    otp_pending: { label: 'Driver Arrived', color: 'badge-amber', pulse: true },
    active: { label: 'Ride In Progress', color: 'badge-green', pulse: true },
    completed: { label: 'Completed', color: 'badge-green', pulse: false },
    cancelled: { label: 'Cancelled', color: 'badge-red', pulse: false },
  };

  const status = statusConfig[ride.status] || { label: ride.status, color: 'badge-slate', pulse: false };

  return (
    <div className="glass-card rounded-2xl p-5 space-y-4 animate-slide-up">
      {/* Status */}
      <div className="flex items-center justify-between">
        <h3 className="text-white font-semibold">Your Ride</h3>
        <span className={`${status.color} ${status.pulse ? 'animate-pulse-slow' : ''}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-current inline-block mr-1" />
          {status.label}
        </span>
      </div>

      {/* Driver info */}
      {driver && (
      <div className="flex items-center gap-4 p-3 bg-white/5 rounded-xl">
        <div className="w-12 h-12 bg-blue-600/20 rounded-full flex items-center justify-center flex-shrink-0">
          <Car className="w-6 h-6 text-blue-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold truncate">{driver.name}</p>
          <p className="text-slate-400 text-sm">{driver.vehicleType} · {driver.licensePlate}</p>
          {driver.vehicleModel && (
            <p className="text-slate-500 text-xs">{driver.vehicleModel}</p>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          <div className="flex items-center gap-1 justify-end">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="text-white font-semibold text-sm">
              {(driver.score * 5).toFixed(1)}
            </span>
          </div>
          <DriverScoreBar score={driver.score} compact />
        </div>
      </div>
      )}

      {/* OTP (shown to rider) */}
      {otp && (
        <div className="bg-blue-600/10 border border-blue-500/30 rounded-xl p-4 text-center">
          <p className="text-blue-300 text-xs font-medium mb-1 flex items-center justify-center gap-1">
            <Shield className="w-3.5 h-3.5" />
            Share this OTP with your driver to start the ride
          </p>
          <p className="text-white text-3xl font-black tracking-[0.3em]">{otp}</p>
        </div>
      )}

      {/* Route */}
      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 w-2.5 h-2.5 rounded-full bg-blue-500 flex-shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-medium">PICKUP</p>
            <p className="text-slate-200 text-sm">{ride.pickup?.address || 'Pickup location'}</p>
          </div>
        </div>
        <div className="ml-1 w-px h-4 bg-slate-700 ml-[4px]" />
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 w-2.5 h-2.5 text-red-400 flex-shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-medium">DROPOFF</p>
            <p className="text-slate-200 text-sm">{ride.dropoff?.address || 'Drop location'}</p>
          </div>
        </div>
      </div>

      {/* Fare */}
      {fareBreakdown && (
        <div className="border-t border-white/5 pt-3">
          <div className="flex justify-between text-sm text-slate-400">
            <span>Base fare</span>
            <span>₹{fareBreakdown.baseFare}</span>
          </div>
          <div className="flex justify-between text-sm text-slate-400 mt-1">
            <span>{ride.distanceKm?.toFixed(1)} km × rate</span>
            <span>₹{fareBreakdown.distanceFare}</span>
          </div>
          <div className="flex justify-between text-sm text-slate-400 mt-1">
            <span>Tax (5%)</span>
            <span>₹{fareBreakdown.tax}</span>
          </div>
          <div className="flex justify-between font-bold text-white mt-2 pt-2 border-t border-white/5">
            <span>Total</span>
            <span>₹{fareBreakdown.total}</span>
          </div>
        </div>
      )}
    </div>
  );
}
