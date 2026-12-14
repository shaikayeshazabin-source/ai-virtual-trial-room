import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Sparkles,
  ShoppingBag,
  User,
  LogOut,
  ShieldCheck,
  Ruler,
  LayoutDashboard,
  Heart,
  Package,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const PRIMARY_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/try-on', label: 'Try-On' },
  { to: '/catalogue', label: 'Catalogue' },
  { to: '/measurements', label: 'Measurements' },
  { to: '/size-recommendation', label: 'Size AI' },
  { to: '/dashboard', label: 'Dashboard' },
];

export default function Navbar({ onOpenBag }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, bag, wishlist, logout } = useApp();
  const navigate = useNavigate();

  const totalBagCount = bag.reduce((sum, b) => sum + b.qty, 0);

  const linkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-full text-xs xl:text-sm font-medium transition-all ${
      isActive
        ? 'bg-zinc-950 text-white shadow-sm'
        : 'text-zinc-600 hover:text-zinc-950 hover:bg-purple-50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-zinc-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-xl bg-zinc-950 text-white flex items-center justify-center shadow-sm group-hover:bg-purple-700 transition">
            <Sparkles className="w-4 h-4 text-purple-300" />
          </div>
          <div className="leading-none">
            <span className="block font-bold tracking-tight text-sm sm:text-base text-zinc-950">
              AI Virtual Trial Room
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.22em] text-purple-600 font-semibold mt-0.5">
              Atelier Fit Studio
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {PRIMARY_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClass}>
              {link.label}
            </NavLink>
          ))}
          <NavLink to="/orders" className={linkClass}>
            Orders
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-2 rounded-full border border-zinc-200 bg-white hover:border-purple-300 hover:bg-purple-50/50 text-zinc-800 transition"
          >
            <Heart className="w-4 h-4" />
            {wishlist.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-zinc-950 text-white text-[9px] font-bold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={onOpenBag}
            className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-zinc-200 bg-white hover:border-purple-300 hover:bg-purple-50/50 text-sm font-medium text-zinc-900 transition"
            aria-label="Open shopping bag"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline text-xs font-semibold">Bag</span>
            {totalBagCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center">
                {totalBagCount}
              </span>
            )}
          </button>

          {isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-purple-200 bg-purple-50/70 hover:bg-purple-100/80 transition"
              >
                <span className="w-7 h-7 rounded-full bg-zinc-950 text-white text-xs font-bold flex items-center justify-center overflow-hidden">
                  {user?.name?.charAt(0) || 'U'}
                </span>
                <span className="text-xs font-semibold text-zinc-950 max-w-[100px] truncate">
                  {user?.name}
                </span>
                {isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />}
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                title="Sign out"
                className="p-2 rounded-full text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-full text-xs font-semibold text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-full text-xs font-semibold bg-zinc-950 text-white hover:bg-purple-700 transition"
              >
                Sign Up
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl border border-zinc-200 text-zinc-900 hover:bg-purple-50 transition"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {PRIMARY_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-xl text-sm font-medium border ${
                    isActive
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/wishlist"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-xl text-sm font-medium border flex items-center gap-2 ${
                  isActive
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                }`
              }
            >
              <Heart className="w-4 h-4" /> Wishlist
            </NavLink>
            <NavLink
              to="/orders"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-xl text-sm font-medium border flex items-center gap-2 ${
                  isActive
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                }`
              }
            >
              <Package className="w-4 h-4" /> Orders
            </NavLink>
            <NavLink
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-xl text-sm font-medium border flex items-center gap-2 ${
                  isActive
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                }`
              }
            >
              <User className="w-4 h-4" /> Profile
            </NavLink>
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-xl text-sm font-medium border flex items-center gap-2 ${
                  isActive
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-purple-50 text-zinc-900 border-purple-200'
                }`
              }
            >
              <LayoutDashboard className="w-4 h-4" /> Admin
            </NavLink>
          </div>

          <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/measurements"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700"
                >
                  <Ruler className="w-4 h-4" /> Edit Body Profile
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/login');
                  }}
                  className="px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex w-full gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl border border-zinc-300 text-xs font-semibold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl bg-zinc-950 text-white text-xs font-semibold"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
