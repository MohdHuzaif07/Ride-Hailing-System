import { Car, Star, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import DriverScoreBar from './DriverScoreBar';

export default function DriverCard({ profile, onApprove, onBlock, onUnblock, onRemove }) {
  const user = profile.userId || {};
  const isApproved = user.isApproved;
  const isBlocked = user.isBlocked;
  const scorePercent = Math.round((profile.score || 1) * 100);

  return (
    <div className="glass-card rounded-2xl p-5 space-y-4 hover:border-white/15 transition-all duration-200">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-gradient-to-br from-blue-600/30 to-cyan-600/20 rounded-full flex items-center justify-center flex-shrink-0">
            <Car className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <p className="text-white font-semibold">{user.name || 'Unknown'}</p>
            <p className="text-slate-400 text-sm">{user.email}</p>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-col gap-1.5 items-end">
          {profile.isOnline && !isBlocked && (
            <span className="badge-green"><span className="online-dot" />Online</span>
          )}
          {!isApproved && !isBlocked && (
            <span className="badge-amber">
              <AlertTriangle className="w-3 h-3" />Pending
            </span>
          )}
          {isBlocked && (
            <span className="badge-red">
              <XCircle className="w-3 h-3" />Blocked
            </span>
          )}
          {profile.zone === 'RED' && (
            <span className="badge-red">
              <AlertTriangle className="w-3 h-3" />Red Zone
            </span>
          )}
        </div>
      </div>

      {/* Vehicle */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="bg-white/5 rounded-lg p-2.5">
          <p className="text-slate-500 text-xs mb-0.5">Vehicle</p>
          <p className="text-slate-200 capitalize">{profile.vehicleType}</p>
        </div>
        <div className="bg-white/5 rounded-lg p-2.5">
          <p className="text-slate-500 text-xs mb-0.5">Plate</p>
          <p className="text-slate-200">{profile.licensePlate}</p>
        </div>
      </div>

      {/* Score */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-slate-400 text-sm flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-amber-400" />
            Driver Score
          </span>
          <span className={`text-sm font-bold ${profile.zone === 'RED' ? 'text-red-400' : 'text-emerald-400'}`}>
            {scorePercent}%
          </span>
        </div>
        <DriverScoreBar score={profile.score} />
        <div className="flex justify-between text-xs text-slate-500 mt-1.5">
          <span>{profile.total_rides} total rides</span>
          <span>{profile.negative_feedback_count} complaints</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-1 border-t border-white/5">
        {!isApproved && !isBlocked && onApprove && (
          <button
            id={`approve-driver-${user._id}`}
            onClick={() => onApprove(user._id)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/20 text-sm font-medium transition-all"
          >
            <CheckCircle className="w-4 h-4" />Approve
          </button>
        )}
        {!isBlocked && onBlock && (
          <button
            id={`block-driver-${user._id}`}
            onClick={() => onBlock(user._id)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 border border-amber-500/20 text-sm font-medium transition-all"
          >
            <XCircle className="w-4 h-4" />Block
          </button>
        )}
        {isBlocked && onUnblock && (
          <button
            id={`unblock-driver-${user._id}`}
            onClick={() => onUnblock(user._id)}
            className="flex-1 py-2 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/20 text-sm font-medium transition-all"
          >
            Unblock
          </button>
        )}
        {onRemove && (
          <button
            id={`remove-driver-${user._id}`}
            onClick={() => onRemove(user._id)}
            className="px-3 py-2 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/20 text-sm transition-all"
            title="Remove driver"
          >
            <XCircle className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
