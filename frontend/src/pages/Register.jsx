import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Shield, Mail, Lock, User, Car, AlertCircle, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const VEHICLE_TYPES = [
  { value: 'economy', label: 'Economy' },
  { value: 'premium', label: 'Premium' },
  { value: 'suv', label: 'SUV' },
  { value: 'auto', label: 'Auto' },
];
const [update ,setUpdate]=useState(false);
export default function Register() {
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') || 'rider';

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: defaultRole,
    vehicleType: 'economy',
    licensePlate: '',
    vehicleModel: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const dashboardMap = { rider: '/rider', driver: '/driver', admin: '/admin' };

  const handleChange = (e) => {setForm({ ...form, [e.target.name]: e.target.value });
                              setUpdate(prev=>!prev)};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(form);
      navigate(dashboardMap[user.role] || '/');
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const isDriver = form.role === 'driver';

  return (
    <div className="min-h-screen bg-surface-900 flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 right-1/3 w-80 h-80 bg-cyan-500/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 left-1/3 w-80 h-80 bg-blue-600/8 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/40">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-white font-bold text-2xl">Safe<span className="gradient-text">Ride</span></span>
          </Link>
          <h1 className="text-2xl font-bold text-white">Create an account</h1>
          <p className="text-slate-400 text-sm mt-1">Join SafeRide today</p>
        </div>

        <div className="glass-card rounded-2xl p-7 space-y-4">
          {error && (
            <div className="flex items-center gap-2.5 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-300 text-sm animate-fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} id="register-form" className="space-y-4">
            {/* Role Toggle */}
            <div>
              <label className="block text-slate-300 text-sm font-medium mb-1.5">I am a</label>
              <div className="grid grid-cols-3 gap-2">
                {['rider', 'driver', 'admin'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    id={`role-toggle-${r}`}
                    onClick={() => setForm({ ...form, role: r })}
                    className={`py-2.5 rounded-xl text-sm font-medium capitalize transition-all ${
                      form.role === r
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                        : 'bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Name */}
            <div>
              <label htmlFor="reg-name" className="block text-slate-300 text-sm font-medium mb-1.5">Full Name</label>
              <div className="relative">
                {update?<User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />:""}
                <input id="reg-name" name="name" type="text" value={form.name} onChange={handleChange} placeholder="   Your full name" required className="input-field pl-10"  />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="reg-email" className="block text-slate-300 text-sm font-medium mb-1.5">Email</label>
              <div className="relative">
                {}<Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input id="reg-email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="    you@example.com" required className="input-field pl-10" />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="reg-phone" className="block text-slate-300 text-sm font-medium mb-1.5">Phone (optional)</label>
              <input id="reg-phone" name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="+91 98765 43210" className="input-field" />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="reg-password" className="block text-slate-300 text-sm font-medium mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input id="reg-password" name="password" type="password" value={form.password} onChange={handleChange} placeholder="   Min 6 characters" required minLength={6} className="input-field pl-10" />
              </div>
            </div>

            {/* Driver-specific fields */}
            {isDriver && (
              <div className="space-y-4 p-4 bg-cyan-500/5 border border-cyan-500/20 rounded-xl">
                <p className="text-cyan-400 text-sm font-medium flex items-center gap-1.5">
                  <Car className="w-4 h-4" /> Vehicle Information
                </p>

                <div>
                  <label htmlFor="reg-vehicleType" className="block text-slate-300 text-sm font-medium mb-1.5">Vehicle Type</label>
                  <div className="relative">
                    <select id="reg-vehicleType" name="vehicleType" value={form.vehicleType} onChange={handleChange} required className="input-field appearance-none pr-9">
                      {VEHICLE_TYPES.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-licensePlate" className="block text-slate-300 text-sm font-medium mb-1.5">License Plate *</label>
                  <input id="reg-licensePlate" name="licensePlate" type="text" value={form.licensePlate} onChange={handleChange} placeholder="KA 01 AB 1234" required={isDriver} className="input-field" />
                </div>

                <div>
                  <label htmlFor="reg-vehicleModel" className="block text-slate-300 text-sm font-medium mb-1.5">Vehicle Model</label>
                  <input id="reg-vehicleModel" name="vehicleModel" type="text" value={form.vehicleModel} onChange={handleChange} placeholder="e.g. Maruti Swift" className="input-field" />
                </div>

                <p className="text-slate-500 text-xs">⏳ Your account will be reviewed by admin before going online.</p>
              </div>
            )}

            <button
              id="register-submit-btn"
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating account...</>
              ) : 'Create Account'}
            </button>
          </form>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/5" />
            <span className="text-slate-600 text-xs">Already have an account?</span>
            <div className="flex-1 h-px bg-white/5" />
          </div>

          <Link id="go-to-login-link" to="/login" className="btn-secondary w-full text-center block">
            Sign In
          </Link>
        </div>

        <p className="text-center text-slate-600 text-xs mt-6">
          <Link to="/" className="hover:text-slate-400 transition-colors">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}
