import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Mail, Lock, ArrowRight, Loader2, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AlertBanner } from '../components/AlertBanner';

export default function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submitCredentials = async (targetEmail, targetPassword) => {
    setError('');
    setLoading(true);
    const res = await login({ email: targetEmail, password: targetPassword });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate(res.user.role === 'admin' ? '/admin' : '/dashboard');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await submitCredentials(email, password);
  };

  const handleSeededLogin = async (role) => {
    const creds =
      role === 'admin'
        ? { email: 'admin@atelier.ai', pass: 'Admin2026!' }
        : { email: 'aria.vance@atelier.ai', pass: 'Fashion2026!' };
    setEmail(creds.email);
    setPassword(creds.pass);
    await submitCredentials(creds.email, creds.pass);
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 py-12 bg-[radial-gradient(circle_at_top,_#f3e8ff_0%,_#ffffff_55%)]">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-[2rem] border border-zinc-200 overflow-hidden shadow-xl">
        {/* Left Editorial Panel */}
        <div className="lg:col-span-5 bg-zinc-950 text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-400/15 border border-purple-300/30 text-xs font-semibold text-purple-200 mb-6">
              <Sparkles className="w-3.5 h-3.5" /> AI Virtual Trial Room
            </div>
            <h1 className="text-3xl font-bold leading-tight">
              Sign In to Your Digital Atelier.
            </h1>
            <p className="text-sm text-zinc-400 mt-3 leading-relaxed">
              Authenticate via Express &amp; MongoDB to access your saved virtual try-on history, body measurements, wishlist, and orders.
            </p>
          </div>

          <div className="mt-8 space-y-3 pt-6 border-t border-zinc-800">
            <p className="text-xs font-bold uppercase tracking-widest text-purple-300">
              Seeded MongoDB Accounts
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSeededLogin('member')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-purple-400 text-left transition"
            >
              <div className="flex items-center gap-3">
                <UserCheck className="w-4 h-4 text-purple-300" />
                <div>
                  <p className="text-xs font-semibold text-white">Seeded Member (Aria Vance)</p>
                  <p className="text-[11px] text-zinc-400">aria.vance@atelier.ai</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-400" />
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleSeededLogin('admin')}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-purple-950/50 border border-purple-400/30 hover:border-purple-300 text-left transition"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-purple-300" />
                <div>
                  <p className="text-xs font-semibold text-white">Seeded Admin (Camille Laurent)</p>
                  <p className="text-[11px] text-purple-200/70">admin@atelier.ai</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-purple-200" />
            </button>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
          <h2 className="text-2xl font-bold text-zinc-950">Sign In</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Enter your credentials to receive a JWT session from the Express backend.
          </p>

          <AlertBanner
            type="error"
            message={error}
            onDismiss={() => setError('')}
            className="mt-5"
          />

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aria.vance@atelier.ai"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-zinc-950 text-white font-semibold text-sm hover:bg-purple-700 disabled:opacity-60 transition flex items-center justify-center gap-2 shadow-lg"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Authenticating...
                </>
              ) : (
                <>
                  Sign In to Studio <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-sm text-zinc-600 text-center">
            New to AI Virtual Trial Room?{' '}
            <Link to="/register" className="font-semibold text-purple-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
