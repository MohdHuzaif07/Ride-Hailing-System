import { useNavigate } from 'react-router-dom';
import { Shield, User, Car, LayoutDashboard, ArrowRight, Zap } from 'lucide-react';

const roles = [
  {
    id: 'rider',
    title: 'Rider',
    subtitle: 'Book a ride safely',
    description: 'Request rides, track your driver in real time, and stay safe with our SOS system.',
    icon: User,
    gradient: 'from-blue-600 to-indigo-600',
    glow: 'shadow-blue-600/30',
    border: 'hover:border-blue-500/40',
    bg: 'hover:bg-blue-600/5',
    features: ['Real-time driver tracking', 'SOS emergency button', 'OTP-verified rides'],
  },
  {
    id: 'driver',
    title: 'Driver',
    subtitle: 'Earn on your schedule',
    description: 'Accept ride requests, navigate to passengers, and build your reputation score.',
    icon: Car,
    gradient: 'from-cyan-600 to-teal-600',
    glow: 'shadow-cyan-600/30',
    border: 'hover:border-cyan-500/40',
    bg: 'hover:bg-cyan-600/5',
    features: ['Smart ride matching', 'Performance scoring', 'Flexible hours'],
  },
  {
    id: 'admin',
    title: 'Admin',
    subtitle: 'Command & control',
    description: 'Monitor all drivers live, manage SOS alerts, and maintain platform safety.',
    icon: LayoutDashboard,
    gradient: 'from-amber-500 to-orange-600',
    glow: 'shadow-amber-500/30',
    border: 'hover:border-amber-500/40',
    bg: 'hover:bg-amber-500/5',
    features: ['Live driver map', 'SOS alert center', 'Driver scoring system'],
  },
];

export default function RoleSelect() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface-900 relative overflow-hidden flex flex-col">
      {/* Ambient background glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500/8 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-900/10 rounded-full blur-[160px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 pt-10 pb-6 text-center px-4">
        <div className="inline-flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/40">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-bold text-2xl tracking-tight">
            Safe<span className="gradient-text">Ride</span>
          </span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-black text-white mb-3 leading-tight">
          Ride Smarter,{' '}
          <span className="gradient-text">Ride Safer</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-xl mx-auto">
          A safety-first ride-hailing platform with real-time tracking, SOS alerts, and intelligent driver scoring.
        </p>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-2 mt-5">
          {['Real-time tracking', 'OTP-secured rides', 'SOS emergency', 'Smart matching'].map((f) => (
            <span key={f} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/10 rounded-full text-slate-300 text-xs font-medium">
              <Zap className="w-3 h-3 text-cyan-400" />
              {f}
            </span>
          ))}
        </div>
      </header>

      {/* Role Cards */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl w-full">
          {roles.map((role, i) => {
            const Icon = role.icon;
            return (
              <div
                key={role.id}
                id={`role-card-${role.id}`}
                className={`
                  glass-card rounded-2xl p-6 cursor-pointer group
                  border border-white/8
                  ${role.border} ${role.bg}
                  transition-all duration-300
                  hover:scale-[1.02] hover:shadow-2xl ${role.glow}
                  animate-slide-up
                `}
                style={{ animationDelay: `${i * 100}ms` }}
                onClick={() => navigate(`/login?role=${role.id}`)}
                role="button"
                aria-label={`Continue as ${role.title}`}
              >
                {/* Icon */}
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${role.gradient} flex items-center justify-center mb-5 shadow-lg ${role.glow} group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>

                <h2 className="text-white font-bold text-xl mb-1">{role.title}</h2>
                <p className="text-slate-400 text-sm mb-1 font-medium">{role.subtitle}</p>
                <p className="text-slate-500 text-sm mb-5 leading-relaxed">{role.description}</p>

                {/* Features */}
                <ul className="space-y-2 mb-6">
                  {role.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-slate-400 text-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <div className={`flex items-center justify-between py-2.5 px-4 rounded-xl bg-gradient-to-r ${role.gradient} bg-opacity-80 group-hover:opacity-90 transition-opacity`}>
                  <span className="text-white font-semibold text-sm">Get Started</span>
                  <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center pb-6 text-slate-600 text-xs">
        SafeRide · Safety-Enhanced Ride Hailing System
      </footer>
    </div>
  );
}
