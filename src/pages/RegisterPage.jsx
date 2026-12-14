import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, MapPin, Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AlertBanner } from '../components/AlertBanner';

const STYLE_OPTIONS = [
  'Minimalist Tailoring',
  'Monochrome',
  'Soft Lavender',
  'Architectural Outerwear',
  'Evening Silk',
];

export default function RegisterPage() {
  const { register } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    location: 'New York, NY',
    stylePreferences: ['Minimalist Tailoring'],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const toggleStyle = (tag) => {
    setForm((prev) => ({
      ...prev,
      stylePreferences: prev.stylePreferences.includes(tag)
        ? prev.stylePreferences.filter((t) => t !== tag)
        : [...prev.stylePreferences, tag],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    const res = await register({
      name: form.name,
      email: form.email,
      password: form.password,
      location: form.location,
      stylePreferences: form.stylePreferences,
    });
    setLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/measurements');
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 py-12 bg-[radial-gradient(circle_at_top_left,_#f3e8ff_0%,_#ffffff_55%)]">
      <div className="w-full max-w-xl bg-white rounded-[2rem] border border-zinc-200 p-8 sm:p-10 shadow-xl">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-9 h-9 rounded-xl bg-purple-100 border border-purple-200 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-purple-700" />
          </div>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-purple-700">
            Member Onboarding
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950">
          Create Your Fit Profile
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Register an account in MongoDB to save measurements, try-on history, wishlist, and orders.
        </p>

        <AlertBanner
          type="error"
          message={error}
          onDismiss={() => setError('')}
          className="mt-5"
        />

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Elena Rostova"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="elena@atelier.ai"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
                City / Region
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="New York, NY"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Min. 8 chars"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Repeat password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-2">
              Style Preferences
            </label>
            <div className="flex flex-wrap gap-2">
              {STYLE_OPTIONS.map((tag) => {
                const active = form.stylePreferences.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleStyle(tag)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-purple-50/60 text-zinc-700 border-purple-200 hover:border-purple-400'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3.5 rounded-xl bg-zinc-950 text-white font-semibold text-sm hover:bg-purple-700 disabled:opacity-60 transition flex items-center justify-center gap-2 shadow-lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Creating Profile...
              </>
            ) : (
              <>
                Create Account &amp; Calibrate Fit <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-sm text-zinc-600 text-center">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-purple-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
