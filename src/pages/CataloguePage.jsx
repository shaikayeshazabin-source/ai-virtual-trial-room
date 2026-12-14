import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
  ShoppingBag,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { productService } from '../services/api';
import { CATEGORIES } from '../utils/constants';
import { calculateSizeRecommendation } from '../utils/sizeEngine';
import ClothingCard from '../components/ClothingCard';
import SmartImage from '../components/SmartImage';
import { AlertBanner } from '../components/AlertBanner';

export default function CataloguePage() {
  const { measurements, addToBag } = useApp();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [fitFilter, setFitFilter] = useState('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');

  const [quickViewItem, setQuickViewItem] = useState(null);
  const [quickSize, setQuickSize] = useState('S');
  const [quickColor, setQuickColor] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const res = await productService.list({
          search: search.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          fitType: fitFilter !== 'All' ? fitFilter : undefined,
          inStock: inStockOnly ? 'true' : undefined,
          sortBy,
          limit: 50,
        });
        if (active) {
          setItems(res.items || []);
          setTotal(res.total || 0);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to fetch products from MongoDB.');
          setItems([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category, fitFilter, inStockOnly, sortBy]);

  const openQuickView = (item) => {
    const rec = calculateSizeRecommendation(measurements, item);
    setQuickViewItem(item);
    setQuickSize(rec.recommendedSize);
    setQuickColor(item.colors?.[0]?.name || 'Obsidian Black');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
            MongoDB Product Catalogue
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
            Clothing Catalogue
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Live product inventory queried from Express &amp; MongoDB with personalized AI size fit scores.
          </p>
        </div>
        <div className="text-xs font-semibold text-zinc-500">
          Showing <span className="text-zinc-950 font-bold">{items.length}</span> of {total} garments
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} onDismiss={() => setError('')} />}

      {/* Filters Toolbar */}
      <div className="rounded-3xl border border-zinc-200 bg-purple-50/40 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by garment, brand, or fabric..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-zinc-200 text-sm focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-zinc-500 shrink-0" />
            <select
              value={fitFilter}
              onChange={(e) => setFitFilter(e.target.value)}
              className="w-full py-2.5 px-3 rounded-xl bg-white border border-zinc-200 text-sm focus:outline-none focus:border-purple-500"
            >
              <option value="All">All Silhouettes</option>
              <option value="Slim">Slim Fit</option>
              <option value="Regular">Regular Fit</option>
              <option value="Relaxed">Relaxed Fit</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full py-2.5 px-3 rounded-xl bg-white border border-zinc-200 text-sm focus:outline-none focus:border-purple-500"
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          <label className="md:col-span-2 inline-flex items-center gap-2 text-xs font-semibold text-zinc-800 cursor-pointer select-none justify-end">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded accent-purple-600 w-4 h-4"
            />
            In Stock Only
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition ${
                category === cat
                  ? 'bg-zinc-950 text-white border-zinc-950'
                  : 'bg-white text-zinc-700 border-zinc-200 hover:border-purple-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-7 h-7 text-purple-600 animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 py-16 text-center space-y-3">
          <p className="font-semibold text-zinc-950">No matching garments found</p>
          <p className="text-sm text-zinc-500">
            Adjust your filters or ensure the MongoDB database is seeded (`npm run seed`).
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setFitFilter('All');
              setInStockOnly(false);
            }}
            className="px-5 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => (
            <ClothingCard key={item.id} item={item} onQuickView={openQuickView} />
          ))}
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-3xl bg-white rounded-[2rem] border border-zinc-200 overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2">
            <button
              type="button"
              onClick={() => setQuickViewItem(null)}
              aria-label="Close quick view"
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 border border-zinc-200 flex items-center justify-center hover:bg-zinc-100"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="aspect-[4/5] bg-zinc-100">
              <SmartImage
                src={quickViewItem.image}
                alt={quickViewItem.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <span className="text-xs font-bold uppercase tracking-widest text-purple-700">
                  {quickViewItem.brand}
                </span>
                <h2 className="text-2xl font-bold text-zinc-950">{quickViewItem.name}</h2>
                <p className="text-xl font-bold text-zinc-950">${quickViewItem.price}</p>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  {quickViewItem.description}
                </p>
                <p className="text-xs text-zinc-500">
                  <strong className="text-zinc-800">Fabric:</strong> {quickViewItem.fabric}
                </p>

                <div className="pt-2">
                  <p className="text-xs font-semibold text-zinc-600 mb-2">
                    Color: <span className="text-zinc-950">{quickColor}</span>
                  </p>
                  <div className="flex gap-2">
                    {quickViewItem.colors?.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setQuickColor(c.name)}
                        className={`w-7 h-7 rounded-full border-2 ${
                          quickColor === c.name ? 'border-purple-600 scale-110' : 'border-zinc-200'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-1">
                  <p className="text-xs font-semibold text-zinc-600 mb-2">Size</p>
                  <div className="flex flex-wrap gap-2">
                    {quickViewItem.sizes?.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setQuickSize(sz)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                          quickSize === sz
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-800 border-zinc-200'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-purple-50 border border-purple-200 p-3 text-xs text-purple-950 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-700 shrink-0" />
                  <span>
                    AI recommends size{' '}
                    <strong>{calculateSizeRecommendation(measurements, quickViewItem).recommendedSize}</strong>{' '}
                    from this garment&apos;s chart.
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = quickViewItem.id;
                    setQuickViewItem(null);
                    navigate(`/try-on?item=${id}`);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition"
                >
                  <Sparkles className="w-4 h-4" /> Try On Virtually
                </button>
                <button
                  type="button"
                  disabled={!quickViewItem.inStock}
                  onClick={() => {
                    addToBag(quickViewItem, quickSize, quickColor);
                    setQuickViewItem(null);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zinc-950 text-white text-xs font-bold hover:bg-zinc-800 disabled:opacity-40 transition"
                >
                  <ShoppingBag className="w-4 h-4" /> Add to Bag
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
