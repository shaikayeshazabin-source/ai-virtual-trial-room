import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Ruler,
  Heart,
  Trash2,
  ArrowRight,
  Camera,
  CheckCircle2,
  Shirt,
  Package,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { orderService, tryonService } from '../services/api';
import { calculateSizeRecommendation } from '../utils/sizeEngine';
import ClothingCard from '../components/ClothingCard';
import { AlertBanner } from '../components/AlertBanner';

export default function UserDashboardPage() {
  const {
    user,
    hasBackendSession,
    measurements,
    hasSavedMeasurements,
    wishlistItems,
    showToast,
  } = useApp();

  const [tryOnHistory, setTryOnHistory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!hasBackendSession) return;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [histRes, ordRes] = await Promise.all([
          tryonService.getHistory(false),
          orderService.getMyOrders(),
        ]);
        if (active) {
          setTryOnHistory(histRes.sessions || []);
          setOrders(ordRes.orders || []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [hasBackendSession]);

  if (!hasBackendSession) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-purple-100 border border-purple-200 mx-auto flex items-center justify-center">
          <Sparkles className="w-7 h-7 text-purple-700" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-950">Sign In to Access Your Dashboard</h1>
        <p className="text-sm text-zinc-500">
          Your saved AI virtual try-ons, body measurements, wishlist, and MongoDB orders live here.
        </p>
        <Link
          to="/login"
          className="inline-flex px-6 py-3 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const sizeSummary = calculateSizeRecommendation(measurements);

  const handleDeleteTryOn = async (sessionId) => {
    try {
      await tryonService.deleteSession(sessionId);
      setTryOnHistory((prev) => prev.filter((s) => s._id !== sessionId));
      showToast('Try-on session removed.', 'info');
    } catch (err) {
      setError(err.message || 'Failed to delete try-on session.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header Banner */}
      <div className="rounded-[2rem] bg-zinc-950 text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-purple-500/20 blur-3xl pointer-events-none" />
        <div className="relative space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-400/15 border border-purple-300/30 text-xs font-semibold text-purple-200">
            <Sparkles className="w-3.5 h-3.5" /> Personal Fit Studio
          </span>
          <h1 className="text-2xl sm:text-4xl font-bold">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl">
            Live MongoDB summary of your measurements, AI virtual try-ons, wishlist, and recent orders.
          </p>
        </div>

        <div className="relative flex flex-wrap gap-3">
          <Link
            to="/try-on"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-purple-200 text-zinc-950 text-xs font-bold hover:bg-purple-100 transition"
          >
            <Camera className="w-4 h-4" /> New Virtual Try-On
          </Link>
          <Link
            to="/measurements"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-zinc-700 text-white text-xs font-semibold hover:bg-zinc-900 transition"
          >
            <Ruler className="w-4 h-4" /> Update Measurements
          </Link>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onDismiss={() => setError('')} />}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="rounded-3xl border border-purple-200 bg-purple-50/60 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-purple-700">
            AI Recommended Size
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-zinc-950">
              {sizeSummary.recommendedSize}
            </span>
            <span className="text-xs font-semibold text-purple-700">
              {sizeSummary.confidence}% Confidence
            </span>
          </div>
          <Link
            to="/size-recommendation"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 hover:text-purple-700"
          >
            View Fit Breakdown <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="rounded-3xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            Virtual Try-On History
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-zinc-950">{tryOnHistory.length}</span>
            <Shirt className="w-5 h-5 text-purple-600" />
          </div>
          <p className="mt-3 text-xs text-zinc-500">Stored in MongoDB &amp; Cloudinary</p>
        </div>

        <div className="rounded-3xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            Saved Wishlist
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-zinc-950">{wishlistItems.length}</span>
            <Heart className="w-5 h-5 text-purple-600" />
          </div>
          <Link to="/wishlist" className="mt-3 inline-block text-xs font-semibold text-purple-700 hover:underline">
            Manage Wishlist →
          </Link>
        </div>

        <div className="rounded-3xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
            Orders &amp; Profile
          </p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-zinc-950">{orders.length}</span>
            <Package className="w-5 h-5 text-purple-600" />
          </div>
          <p className="mt-3 text-xs text-zinc-500 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
            {hasSavedMeasurements ? `${measurements.bodyShape} • ${measurements.height} cm` : 'Measurements not saved yet'}
          </p>
        </div>
      </div>

      {/* Recent Virtual Try-On History */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-950">
              Recent AI Try-On History
            </h2>
            <p className="text-sm text-zinc-500">
              Real AI-generated looks fetched from your MongoDB history.
            </p>
          </div>
          <Link
            to="/try-on"
            className="text-xs font-bold uppercase tracking-wider text-purple-700 hover:underline"
          >
            Open Studio →
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
          </div>
        ) : tryOnHistory.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-purple-300 bg-purple-50/40 p-10 text-center space-y-3">
            <p className="font-semibold text-zinc-950">No virtual try-on results yet</p>
            <p className="text-sm text-zinc-500">
              Visit the Virtual Try-On Studio to upload a full-body photo and generate your first AI look.
            </p>
            <Link
              to="/try-on"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
            >
              Launch Try-On Studio
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {tryOnHistory.slice(0, 6).map((session) => (
              <div
                key={session._id}
                className="rounded-3xl border border-zinc-200 bg-white overflow-hidden flex flex-col hover:border-purple-300 transition"
              >
                <div className="relative aspect-[4/4.5] bg-zinc-100 overflow-hidden">
                  <img
                    src={session.resultImageUrl}
                    alt={session.product?.name || 'Try-on result'}
                    className="w-full h-full object-cover object-top"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-zinc-950/90 text-white text-[11px] font-semibold">
                    Size {session.selectedSize} • {session.provider}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="font-bold text-sm text-zinc-950">
                      {session.product?.name || 'Garment'}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {session.selectedColor} • {(session.processingMs / 1000).toFixed(1)}s
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-zinc-100">
                    <Link
                      to={`/try-on?item=${session.product?._id || ''}`}
                      className="flex-1 text-center py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition"
                    >
                      Try Again
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteTryOn(session._id)}
                      className="p-2 rounded-xl border border-zinc-200 text-zinc-500 hover:text-red-600 hover:border-red-200 transition"
                      aria-label="Delete session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Wishlist Preview */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-950">
              Saved Wishlist
            </h2>
            <p className="text-sm text-zinc-500">
              Garments saved to your MongoDB wishlist.
            </p>
          </div>
          <Link
            to="/wishlist"
            className="text-xs font-bold uppercase tracking-wider text-purple-700 hover:underline"
          >
            View All →
          </Link>
        </div>

        {wishlistItems.length === 0 ? (
          <div className="rounded-3xl border border-zinc-200 p-8 text-center text-sm text-zinc-500">
            Your wishlist is empty. Browse the Catalogue and tap the heart icon on any piece.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {wishlistItems.slice(0, 4).map((item) => (
              <ClothingCard key={item.id || item._id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
