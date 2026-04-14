import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, LogOut, User, Car, LayoutDashboard } from 'lucide-react';

const roleConfig = {
  rider: { label: 'Rider', icon: User, color: 'text-blue-400', href: '/rider' },
  driver: { label: 'Driver', icon: Car, color: 'text-cyan-400', href: '/driver' },
  admin: { label: 'Admin', icon: LayoutDashboard, color: 'text-amber-400', href: '/admin' },
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const config = roleConfig[user.role];
  const Icon = config?.icon;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to={config?.href || '/'} className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-600/30">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="text-white font-bold text-lg tracking-tight">
            Safe<span className="gradient-text">Ride</span>
          </span>
        </Link>

        {/* User info */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 glass-card rounded-full px-3 py-1.5">
            {Icon && <Icon className={`w-3.5 h-3.5 ${config.color}`} />}
            <span className="text-slate-300 text-sm font-medium">{user.name}</span>
            <span className={`text-xs font-medium ${config.color}`}>· {config.label}</span>
          </div>

          <button
            id="navbar-logout-btn"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 text-sm font-medium"
            aria-label="Logout"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
