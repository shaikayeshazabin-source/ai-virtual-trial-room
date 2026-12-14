import { Heart, Sparkles, Star, Eye, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { calculateSizeRecommendation } from '../utils/sizeEngine';
import SmartImage from './SmartImage';

export default function ClothingCard({ item, onQuickView }) {
  const navigate = useNavigate();
  const { wishlist, toggleWishlist, measurements, addToBag } = useApp();

  const isSaved = wishlist.includes(item.id);
  const rec = calculateSizeRecommendation(measurements, item);

  return (
    <div className="group flex flex-col bg-white rounded-3xl border border-zinc-200/80 overflow-hidden transition-all duration-300 hover:border-purple-300 hover:shadow-[0_18px_40px_-15px_rgba(147,97,255,0.18)]">
      {/* Image area */}
      <div className="relative aspect-[3/4] overflow-hidden bg-zinc-100">
        <SmartImage
          src={item.image}
          alt={item.name}
          fallbackLabel={item.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            {item.badge && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-zinc-950/90 text-white backdrop-blur-sm">
                <Sparkles className="w-3 h-3 text-purple-300" />
                {item.badge}
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-100/95 text-zinc-950 border border-purple-200 backdrop-blur-sm">
              AI Fit: {rec.recommendedSize} ({rec.confidence}%)
            </span>
          </div>

          <button
            type="button"
            onClick={() => toggleWishlist(item.id)}
            aria-label={isSaved ? 'Remove from saved' : 'Save item'}
            className={`w-9 h-9 rounded-full flex items-center justify-center border transition backdrop-blur-sm ${
              isSaved
                ? 'bg-purple-600 border-purple-600 text-white'
                : 'bg-white/90 border-zinc-200 text-zinc-800 hover:border-purple-400 hover:text-purple-700'
            }`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Out of stock overlay */}
        {!item.inStock && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-[2px] flex items-center justify-center">
            <span className="px-4 py-1.5 rounded-full bg-zinc-950 text-white text-xs font-semibold uppercase tracking-widest">
              Out of Stock
            </span>
          </div>
        )}

        {/* Quick hover actions */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-100 md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0 transition-all duration-300">
          <button
            type="button"
            onClick={() => navigate(`/try-on?item=${item.id}`)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition shadow-lg"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-300" />
            Try On Now
          </button>
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(item)}
              aria-label="Quick view"
              className="p-2.5 rounded-xl bg-white/95 text-zinc-950 border border-zinc-200 hover:border-purple-400 transition shadow-lg"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-purple-700">
              {item.brand}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
              <Star className="w-3.5 h-3.5 fill-zinc-950 text-zinc-950" />
              {item.rating}
            </span>
          </div>

          <h3 className="font-semibold text-zinc-950 text-sm sm:text-base leading-snug line-clamp-1">
            {item.name}
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            {item.category} • {item.fitType} Fit
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-zinc-950">${item.price}</span>
            {item.originalPrice && (
              <span className="text-xs text-zinc-400 line-through">${item.originalPrice}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {item.colors?.slice(0, 3).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-4 h-4 rounded-full border border-zinc-300"
                style={{ backgroundColor: c.hex }}
              />
            ))}
            <button
              type="button"
              disabled={!item.inStock}
              onClick={() => addToBag(item, rec.recommendedSize, item.colors?.[0]?.name)}
              title="Add recommended size to bag"
              className="ml-1.5 p-2 rounded-xl bg-purple-50 text-zinc-950 border border-purple-200 hover:bg-purple-200 disabled:opacity-40 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
