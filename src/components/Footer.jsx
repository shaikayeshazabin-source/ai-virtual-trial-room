import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="bg-zinc-950 text-white border-t border-zinc-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-200 text-zinc-950 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-base tracking-tight">AI Virtual Trial Room</p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-purple-300">
                  Precision Fashion Intelligence
                </p>
              </div>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Eliminating sizing uncertainty with neural garment draping, real-time body mapping, and MongoDB-backed fashion commerce.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-purple-300 mb-4">
              Studio &amp; Shopping
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><Link to="/try-on" className="hover:text-white transition">Virtual Try-On Studio</Link></li>
              <li><Link to="/catalogue" className="hover:text-white transition">Clothing Catalogue</Link></li>
              <li><Link to="/measurements" className="hover:text-white transition">Body Measurement</Link></li>
              <li><Link to="/size-recommendation" className="hover:text-white transition">AI Size Recommendation</Link></li>
              <li><Link to="/wishlist" className="hover:text-white transition">Saved Wishlist</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-purple-300 mb-4">
              Account &amp; Console
            </h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><Link to="/dashboard" className="hover:text-white transition">User Dashboard</Link></li>
              <li><Link to="/orders" className="hover:text-white transition">My Orders</Link></li>
              <li><Link to="/profile" className="hover:text-white transition">User Profile</Link></li>
              <li><Link to="/admin" className="hover:text-white transition">Admin Dashboard</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Sign In / Register</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-purple-300 mb-4">
              Editorial Dispatch
            </h4>
            <p className="text-sm text-zinc-400 mb-3">
              Receive seasonal lookbooks and AI fitting engine updates.
            </p>
            {subscribed ? (
              <div className="rounded-xl bg-purple-950/60 border border-purple-400/40 px-4 py-3 text-xs text-purple-200">
                Subscribed to Atelier Dispatch. Welcome!
              </div>
            ) : (
              <form onSubmit={handleNewsletter} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@atelier.ai"
                  className="flex-1 min-w-0 rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-400"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2.5 rounded-xl bg-purple-300 text-zinc-950 font-semibold text-sm hover:bg-purple-200 transition shrink-0"
                  aria-label="Subscribe"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} AI Virtual Trial Room. React + Express + MongoDB.</p>
          <div className="flex items-center gap-4">
            <span>White • Black • Soft Lavender Design System</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
