import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Camera,
  Ruler,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Sliders,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ClothingCard from '../components/ClothingCard';
import SmartImage from '../components/SmartImage';
import GarmentOverlay from '../components/GarmentOverlay';
import { AlertBanner } from '../components/AlertBanner';

export default function HomePage() {
  const { catalogue, catalogueLoading, catalogueError } = useApp();
  const featuredItems = catalogue.filter((item) => item.featured).slice(0, 4);
  const displayItems = featuredItems.length ? featuredItems : catalogue.slice(0, 4);
  const heroItem = displayItems[0];

  return (
    <div className="bg-white">
      {/* Editorial Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-200">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_#f3e8ff_0%,_#ffffff_52%)] pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100 border border-purple-200 text-xs font-semibold text-zinc-950">
                <Sparkles className="w-3.5 h-3.5 text-purple-700" />
                <span>Next-Gen Neural Draping &amp; Fit Intelligence</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-950 leading-[1.06]">
                Try Every Silhouette{' '}
                <span className="font-serif italic font-semibold text-purple-700">
                  Before
                </span>{' '}
                You Wear It.
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 max-w-xl leading-relaxed">
                Upload your full-body photo or use live camera capture, run dedicated AI Virtual Try-On, and receive pattern-matched size recommendations backed by MongoDB.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  to="/try-on"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-zinc-950 text-white text-sm font-semibold hover:bg-purple-700 transition shadow-lg"
                >
                  Launch Virtual Try-On <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/catalogue"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-zinc-950 border border-zinc-300 text-sm font-semibold hover:border-purple-400 hover:bg-purple-50/50 transition"
                >
                  Explore Catalogue
                </Link>
              </div>

              <div className="pt-4 grid grid-cols-3 gap-4 border-t border-zinc-200/80 max-w-lg">
                <div>
                  <p className="text-2xl font-bold text-zinc-950">S–XXL</p>
                  <p className="text-xs text-zinc-500 mt-0.5">Pattern Chart Matching</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-purple-700">Live</p>
                  <p className="text-xs text-zinc-500 mt-0.5">Camera &amp; Cloud Upload</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-zinc-950">100%</p>
                  <p className="text-xs text-zinc-500 mt-0.5">MongoDB API Synced</p>
                </div>
              </div>
            </div>

            {/* Interactive Hero Preview Card */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-md lg:max-w-lg rounded-[2rem] border border-purple-200 bg-gradient-to-b from-purple-50/80 to-white p-4 sm:p-6 shadow-2xl shadow-purple-200/40">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600 animate-pulse" />
                    <span className="text-xs font-semibold text-zinc-900">
                      Studio Garment Showcase
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-zinc-950 text-white text-[11px] font-semibold">
                    {heroItem ? heroItem.brand : 'ATELIER'}
                  </span>
                </div>

                <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200">
                  <SmartImage
                    src={heroItem?.image}
                    alt={heroItem?.name || 'Featured Garment'}
                    className="w-full h-full object-cover"
                  />
                  {!heroItem && (
                    <div className="absolute left-1/2 top-[22%] -translate-x-1/2 w-[56%] pointer-events-none">
                      <GarmentOverlay garmentType="blazer" colorHex="#C4B5FD" opacity={0.85} />
                    </div>
                  )}
                  <div className="absolute bottom-3 inset-x-3 rounded-2xl bg-white/92 backdrop-blur-md border border-purple-200 p-3.5 flex items-center justify-between gap-3 shadow-lg">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-purple-700 truncate">
                        {heroItem?.brand || 'AI VIRTUAL TRIAL ROOM'}
                      </p>
                      <p className="text-xs font-semibold text-zinc-950 truncate">
                        {heroItem?.name || 'Ready for Virtual Try-On'}
                      </p>
                    </div>
                    <Link
                      to={heroItem ? `/try-on?item=${heroItem.id}` : '/try-on'}
                      className="px-3.5 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition shrink-0"
                    >
                      Try This
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step AI Workflow */}
      <section className="py-16 bg-purple-50/40 border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
                How It Works
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mt-1">
                From Body Profile to Runway Fit in Three Steps
              </h2>
            </div>
            <Link
              to="/measurements"
              className="text-sm font-semibold text-zinc-950 hover:text-purple-700 inline-flex items-center gap-1"
            >
              Configure Body Measurements <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: <Camera className="w-5 h-5 text-purple-700" />,
                title: 'Upload Photo or Live Camera',
                desc: 'Upload a full-body portrait or capture live via webcam—validated and persisted securely to Cloudinary.',
                link: '/try-on',
                cta: 'Open Try-On Studio',
              },
              {
                step: '02',
                icon: <Ruler className="w-5 h-5 text-purple-700" />,
                title: 'Map Measurements & Fit Preference',
                desc: 'Save height, weight, chest, waist, hips, and shoulder dimensions to MongoDB for personalized fit scoring.',
                link: '/measurements',
                cta: 'Set Measurements',
              },
              {
                step: '03',
                icon: <Sliders className="w-5 h-5 text-purple-700" />,
                title: 'Compare Size Charts & AI Outputs',
                desc: 'View measurement comparisons, confidence/uncertainty ratings, and save AI try-on looks to your history.',
                link: '/size-recommendation',
                cta: 'View Size AI',
              },
            ].map((card) => (
              <div
                key={card.step}
                className="bg-white rounded-3xl border border-zinc-200 p-7 flex flex-col justify-between hover:border-purple-300 transition shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-11 h-11 rounded-2xl bg-purple-100 border border-purple-200 flex items-center justify-center">
                      {card.icon}
                    </div>
                    <span className="font-serif italic text-2xl font-semibold text-zinc-300">
                      {card.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-zinc-950 mb-2">{card.title}</h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">{card.desc}</p>
                </div>
                <Link
                  to={card.link}
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-950 hover:text-purple-700"
                >
                  {card.cta} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Collection from MongoDB */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
                Live Catalogue
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-zinc-950 mt-1">
                Ready for Virtual Trial
              </h2>
            </div>
            <Link
              to="/catalogue"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-zinc-300 text-xs font-semibold text-zinc-950 hover:border-purple-400 hover:bg-purple-50 transition self-start"
            >
              View Full Catalogue ({catalogue.length}) <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {catalogueError && <AlertBanner type="error" message={catalogueError} />}

          {catalogueLoading ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="w-7 h-7 text-purple-600 animate-spin" />
            </div>
          ) : displayItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500">
              No products loaded from MongoDB yet. Start the Express backend and run{' '}
              <code>npm run seed</code> inside <code>backend/</code>.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {displayItems.map((item) => (
                <ClothingCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Feature Highlights / Dark Editorial Band */}
      <section className="py-16 bg-zinc-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-400/15 border border-purple-300/30 text-xs font-semibold text-purple-200">
              <Zap className="w-3.5 h-3.5" /> Built for Modern Fashion Commerce
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
              Confidence Before Checkout, Zero Guesswork After Delivery.
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {[
                'Cloudinary-hosted full-body photos & try-on results',
                'Size chart comparison with confidence & uncertainty',
                'MongoDB-backed wishlist, orders & admin console',
                'JWT-secured user profiles & body measurements',
              ].map((feat) => (
                <div key={feat} className="flex items-center gap-2.5 text-sm text-zinc-200">
                  <CheckCircle2 className="w-4 h-4 text-purple-300 shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-200 text-zinc-950 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-base">Start Your Fit Profile</p>
                <p className="text-xs text-zinc-400">Sync across Try-On, Catalogue &amp; Orders</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/size-recommendation"
                className="flex-1 text-center py-3 px-4 rounded-xl bg-purple-200 text-zinc-950 text-xs font-bold hover:bg-purple-100 transition"
              >
                Check My AI Size
              </Link>
              <Link
                to="/dashboard"
                className="flex-1 text-center py-3 px-4 rounded-xl border border-zinc-700 text-white text-xs font-semibold hover:bg-zinc-800 transition"
              >
                Open Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
