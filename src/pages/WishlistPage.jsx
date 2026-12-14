import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Sparkles, ShoppingBag, Trash2, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { wishlistService } from '../services/api';
import { calculateSizeRecommendation } from '../utils/sizeEngine';
import SmartImage from '../components/SmartImage';
import { AlertBanner } from '../components/AlertBanner';

export default function WishlistPage() {
  const {
    hasBackendSession,
    wishlistItems,
    setWishlistItems,
    measurements,
    addToBag,
    showToast,
  } = useApp();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!hasBackendSession) return;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await wishlistService.get();
        if (active) setWishlistItems(res.products || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load wishlist.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [hasBackendSession, setWishlistItems]);

  const handleRemove = async (productId) => {
    try {
      await wishlistService.remove(productId);
      setWishlistItems((prev) => prev.filter((p) => String(p._id || p.id) !== String(productId)));
      showToast('Removed from wishlist.', 'info');
    } catch (err) {
      setError(err.message || 'Failed to remove item.');
    }
  };

  if (!hasBackendSession) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-purple-100 border border-purple-200 mx-auto flex items-center justify-center">
          <Heart className="w-7 h-7 text-purple-700" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-950">Sign In to View Your Wishlist</h1>
        <p className="text-sm text-zinc-500">
          Save garments across sessions in MongoDB and track your AI recommended sizes.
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
            Saved Wardrobe
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
            My Wishlist ({wishlistItems.length})
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Pieces persisted to your MongoDB wishlist, paired with your recommended sizes.
          </p>
        </div>

        <Link
          to="/catalogue"
          className="px-5 py-2.5 rounded-full border border-zinc-300 text-xs font-semibold text-zinc-950 hover:border-purple-400 self-start"
        >
          Browse Catalogue
        </Link>
      </div>

      {error && <AlertBanner type="error" message={error} onDismiss={() => setError('')} />}

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-7 h-7 text-purple-600 animate-spin" />
        </div>
      ) : wishlistItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 py-16 text-center space-y-4">
          <p className="font-semibold text-zinc-950">Your wishlist is empty</p>
          <p className="text-sm text-zinc-500">
            Tap the heart icon on any garment in the Catalogue to bookmark it here.
          </p>
          <Link
            to="/catalogue"
            className="inline-flex px-6 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
          >
            Explore Catalogue
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlistItems.map((item) => {
            const id = item._id || item.id;
            const rec = calculateSizeRecommendation(measurements, item);
            return (
              <div
                key={id}
                className="rounded-3xl border border-zinc-200 bg-white overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-[3/4] bg-zinc-100">
                  <SmartImage
                    src={item.imageUrl || item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-purple-100 border border-purple-200 text-[11px] font-semibold text-zinc-950">
                    AI Fit: {rec.recommendedSize} ({rec.confidence}%)
                  </span>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                      {item.brand}
                    </p>
                    <h3 className="font-bold text-sm text-zinc-950 truncate">{item.name}</h3>
                    <p className="text-sm font-bold text-zinc-950 mt-1">${item.price}</p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-100">
                    <Link
                      to={`/try-on?item=${id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Try On
                    </Link>
                    <button
                      type="button"
                      disabled={!item.inStock}
                      onClick={() => addToBag(item, rec.recommendedSize, item.colors?.[0]?.name)}
                      className="p-2 rounded-xl bg-zinc-950 text-white hover:bg-zinc-800 disabled:opacity-40"
                      title="Add recommended size to bag"
                    >
                      <ShoppingBag className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(id)}
                      className="p-2 rounded-xl border border-zinc-200 text-zinc-500 hover:text-red-600"
                      title="Remove from wishlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
