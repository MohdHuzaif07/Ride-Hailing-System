export default function DriverScoreBar({ score = 1, compact = false }) {
  const percent = Math.min(100, Math.max(0, Math.round((score || 0) * 100)));
  const isRed = score < 0.7;
  const isWarning = score >= 0.7 && score < 0.85;

  const barColor = isRed
    ? 'bg-red-500'
    : isWarning
    ? 'bg-amber-500'
    : 'bg-emerald-500';

  const glowColor = isRed
    ? 'shadow-red-500/40'
    : isWarning
    ? 'shadow-amber-500/40'
    : 'shadow-emerald-500/40';

  if (compact) {
    return (
      <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden mt-1">
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-500`}
          style={{ width: `${percent}%` }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${barColor} shadow-sm ${glowColor} transition-all duration-700 ease-out`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex justify-between text-xs">
        <span className={isRed ? 'text-red-400' : isWarning ? 'text-amber-400' : 'text-emerald-400'}>
          {isRed ? '⚠ RED ZONE' : isWarning ? '⚡ Warning' : '✓ Good Standing'}
        </span>
        <span className="text-slate-500">{percent}%</span>
      </div>
    </div>
  );
}
