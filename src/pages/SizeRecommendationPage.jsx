import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  Ruler,
  ArrowRight,
  Sliders,
  Save,
  AlertTriangle,
  Info,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { productsApi, sizeApi } from '../services/api';
import {
  calculateSizeRecommendation,
  cmToIn,
  inToCm,
  kgToLbs,
  lbsToKg,
} from '../utils/sizeEngine';
import SmartImage from '../components/SmartImage';
import { AlertBanner } from '../components/AlertBanner';

export default function SizeRecommendationPage() {
  const { catalogue, measurements, saveMeasurements, hasBackendSession, showToast } = useApp();

  const [products, setProducts] = useState(catalogue);
  const [selectedGarmentId, setSelectedGarmentId] = useState(catalogue[0]?.id || '');

  // Editable 6 required inputs (stored internally in metric cm/kg)
  const [unit, setUnit] = useState(measurements.unit || 'metric');
  const [heightCm, setHeightCm] = useState(measurements.height || 170);
  const [weightKg, setWeightKg] = useState(measurements.weight || 62);
  const [chestCm, setChestCm] = useState(measurements.chest || 88);
  const [waistCm, setWaistCm] = useState(measurements.waist || 69);
  const [hipsCm, setHipsCm] = useState(measurements.hips || 94);
  const [shoulderCm, setShoulderCm] = useState(measurements.shoulder || 40);
  const [fitPreference, setFitPreference] = useState(measurements.fitPreference || 'Regular');

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [backendRec, setBackendRec] = useState(null);

  const isImperial = unit === 'imperial';

  // Fetch live products from backend when available
  useEffect(() => {
    let active = true;
    async function loadProducts() {
      try {
        const res = await productsApi.list({ limit: 50 });
        if (active && res.items?.length) {
          const normalized = res.items.map((p) => ({
            ...p,
            id: p._id,
            image: p.imageUrl,
          }));
          setProducts(normalized);
          setSelectedGarmentId(normalized[0].id);
        }
      } catch {
        if (active) setProducts(catalogue);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [catalogue]);

  const selectedGarment =
    products.find((item) => item.id === selectedGarmentId) || products[0] || catalogue[0];

  // Instant local calculation for live slider/input responsiveness
  const localResult = useMemo(
    () =>
      calculateSizeRecommendation(
        {
          height: heightCm,
          weight: weightKg,
          chest: chestCm,
          waist: waistCm,
          hips: hipsCm,
          shoulder: shoulderCm,
          fitPreference,
        },
        selectedGarment
      ),
    [heightCm, weightKg, chestCm, waistCm, hipsCm, shoulderCm, fitPreference, selectedGarment]
  );

  // Sync with backend AI size API when product has a MongoDB _id
  useEffect(() => {
    let active = true;
    if (!selectedGarment?._id) {
      setBackendRec(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await sizeApi.recommend({
          productId: selectedGarment._id,
          heightCm,
          weightKg,
          chestCm,
          waistCm,
          hipsCm,
          shoulderCm,
          fitPreference,
        });
        if (active && res.recommendation) {
          setBackendRec(res.recommendation);
        }
      } catch {
        if (active) setBackendRec(null);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [selectedGarment?._id, heightCm, weightKg, chestCm, waistCm, hipsCm, shoulderCm, fitPreference]);

  const result = backendRec || localResult;

  const displayLen = (cm) => (isImperial ? cmToIn(cm) : cm);
  const displayWeight = (kg) => (isImperial ? kgToLbs(kg) : kg);

  const handleSaveMeasurements = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaveNotice('');

    if (heightCm < 130 || heightCm > 225) {
      setErrorMsg('Height must be between 130 cm (51 in) and 225 cm (88.5 in).');
      return;
    }
    if (weightKg < 35 || weightKg > 180) {
      setErrorMsg('Weight must be between 35 kg (77 lbs) and 180 kg (396 lbs).');
      return;
    }
    if (chestCm < 65 || waistCm < 50 || hipsCm < 70 || shoulderCm < 30) {
      setErrorMsg('Please enter valid body dimensions for Chest, Waist, Hips, and Shoulder.');
      return;
    }

    if (!hasBackendSession) {
      setErrorMsg('Please sign in first to save your measurements to MongoDB.');
      return;
    }

    try {
      setSaving(true);
      await saveMeasurements({
        unit: 'metric',
        height: heightCm,
        weight: weightKg,
        chest: chestCm,
        waist: waistCm,
        hips: hipsCm,
        shoulder: shoulderCm,
        inseam: measurements.inseam || Math.round(heightCm * 0.455),
        fitPreference,
      });
      setSaveNotice('Measurements saved to MongoDB and synced with the AI Size Engine.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save measurements to MongoDB.');
    } finally {
      setSaving(false);
    }
  };

  const resetToSaved = () => {
    setUnit(measurements.unit || 'metric');
    setHeightCm(measurements.height || 170);
    setWeightKg(measurements.weight || 62);
    setChestCm(measurements.chest || 88);
    setWaistCm(measurements.waist || 69);
    setHipsCm(measurements.hips || 94);
    setShoulderCm(measurements.shoulder || 40);
    setFitPreference(measurements.fitPreference || 'Regular');
    setErrorMsg('');
    setSaveNotice('');
  };

  const uncertaintyBadgeStyle =
    result.uncertainty?.level === 'High'
      ? 'bg-red-100 text-red-900 border-red-200'
      : result.uncertainty?.level === 'Moderate'
      ? 'bg-amber-100 text-amber-900 border-amber-200'
      : 'bg-emerald-100 text-emerald-900 border-emerald-200';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
            Intelligent Pattern Fit Engine
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
            AI Size Recommendation
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Compare your exact body measurements against each product&apos;s size chart (supporting S–XXL where available) with transparent confidence &amp; uncertainty scoring.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start">
          <div className="inline-flex rounded-full border border-zinc-200 bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => setUnit('metric')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                !isImperial ? 'bg-zinc-950 text-white' : 'text-zinc-600'
              }`}
            >
              cm / kg
            </button>
            <button
              type="button"
              onClick={() => setUnit('imperial')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                isImperial ? 'bg-zinc-950 text-white' : 'text-zinc-600'
              }`}
            >
              in / lbs
            </button>
          </div>

          <Link
            to="/measurements"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-300 text-xs font-semibold text-zinc-950 hover:border-purple-400 hover:bg-purple-50 transition"
          >
            <Ruler className="w-3.5 h-3.5" /> Full Body Scan
          </Link>
        </div>
      </div>

      {errorMsg && (
        <AlertBanner type="error" message={errorMsg} onDismiss={() => setErrorMsg('')} />
      )}
      {saveNotice && (
        <AlertBanner type="success" message={saveNotice} onDismiss={() => setSaveNotice('')} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Selector + Editable 6-Input Measurements Form */}
        <div className="lg:col-span-5 space-y-6">
          {/* Product Selection */}
          <div className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-950">
              1. Selected Product &amp; Size Chart
            </h2>

            <select
              value={selectedGarmentId}
              onChange={(e) => setSelectedGarmentId(e.target.value)}
              className="w-full py-3 px-4 rounded-xl border border-zinc-300 text-sm font-semibold focus:outline-none focus:border-purple-500"
            >
              {products.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.brand} — {item.name} ({item.sizes?.join('/')})
                </option>
              ))}
            </select>

            {selectedGarment && (
              <div className="flex items-center gap-4 pt-1">
                <SmartImage
                  src={selectedGarment.image}
                  alt={selectedGarment.name}
                  className="w-20 h-24 rounded-2xl object-cover shrink-0 border border-zinc-200"
                />
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                    {selectedGarment.brand}
                  </p>
                  <p className="font-bold text-sm text-zinc-950 truncate">{selectedGarment.name}</p>
                  <p className="text-xs text-zinc-500">
                    {selectedGarment.category} • {selectedGarment.fitType} Cut
                  </p>
                  <p className="text-[11px] font-semibold text-zinc-700">
                    Chart Sizes: <span className="text-purple-700">{result.supportedSizes?.join(', ')}</span>
                  </p>
                  <Link
                    to={`/try-on?item=${selectedGarment.id}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:underline pt-0.5"
                  >
                    Try On This Piece <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* All 6 Inputs + Update Measurements Form */}
          <form
            onSubmit={handleSaveMeasurements}
            className="rounded-3xl border border-zinc-200 bg-purple-50/40 p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-950 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-purple-700" /> 2. Your Measurements
              </h2>
              <button
                type="button"
                onClick={resetToSaved}
                className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:underline"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {[
                {
                  key: 'height',
                  label: `Height (${isImperial ? 'in' : 'cm'})`,
                  val: heightCm,
                  min: 140,
                  max: 210,
                  setVal: setHeightCm,
                  isWeight: false,
                },
                {
                  key: 'weight',
                  label: `Weight (${isImperial ? 'lbs' : 'kg'})`,
                  val: weightKg,
                  min: 40,
                  max: 150,
                  setVal: setWeightKg,
                  isWeight: true,
                },
                {
                  key: 'chest',
                  label: `Chest / Bust (${isImperial ? 'in' : 'cm'})`,
                  val: chestCm,
                  min: 74,
                  max: 132,
                  setVal: setChestCm,
                  isWeight: false,
                },
                {
                  key: 'waist',
                  label: `Waist (${isImperial ? 'in' : 'cm'})`,
                  val: waistCm,
                  min: 56,
                  max: 118,
                  setVal: setWaistCm,
                  isWeight: false,
                },
                {
                  key: 'hips',
                  label: `Hips (${isImperial ? 'in' : 'cm'})`,
                  val: hipsCm,
                  min: 80,
                  max: 138,
                  setVal: setHipsCm,
                  isWeight: false,
                },
                {
                  key: 'shoulder',
                  label: `Shoulder Width (${isImperial ? 'in' : 'cm'})`,
                  val: shoulderCm,
                  min: 33,
                  max: 58,
                  setVal: setShoulderCm,
                  isWeight: false,
                },
              ].map((field) => {
                const shownVal = field.isWeight ? displayWeight(field.val) : displayLen(field.val);
                return (
                  <div key={field.key} className="rounded-2xl bg-white border border-purple-100 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="font-semibold text-zinc-800">{field.label}</label>
                      <input
                        type="number"
                        step={isImperial && !field.isWeight ? '0.1' : '1'}
                        value={shownVal}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          if (Number.isNaN(num)) return;
                          if (field.isWeight) {
                            setWeightKg(isImperial ? lbsToKg(num) : num);
                          } else {
                            field.setVal(isImperial ? inToCm(num) : num);
                          }
                        }}
                        className="w-20 text-right font-bold text-zinc-950 border border-zinc-200 rounded-lg px-2 py-1 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    <input
                      type="range"
                      min={field.min}
                      max={field.max}
                      value={field.val}
                      onChange={(e) => field.setVal(Number(e.target.value))}
                      className="w-full accent-purple-600"
                    />
                  </div>
                );
              })}

              <div>
                <p className="font-semibold text-zinc-800 mb-2">Fit Preference</p>
                <div className="grid grid-cols-3 gap-2">
                  {['Slim', 'Regular', 'Relaxed'].map((pref) => (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => setFitPreference(pref)}
                      className={`py-2 rounded-xl font-bold border transition ${
                        fitPreference === pref
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {pref}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 px-4 rounded-2xl bg-zinc-950 text-white text-xs font-bold hover:bg-purple-700 disabled:opacity-50 transition inline-flex items-center justify-center gap-2 shadow-md"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Updating Measurements...' : 'Update & Save Measurements'}
            </button>
          </form>
        </div>

        {/* Right: Recommendation, Fit Explanation, Measurement Comparison & Uncertainty */}
        <div className="lg:col-span-7 space-y-6">
          {/* Primary Recommended Size & Fit Explanation */}
          <div className="rounded-[2rem] bg-zinc-950 text-white p-7 sm:p-9 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-400/20 border border-purple-300/30 text-xs font-semibold text-purple-200">
                    <Sparkles className="w-3.5 h-3.5" /> Recommended Size
                  </span>
                  {result.alternativeSize && (
                    <span className="px-3 py-1 rounded-full bg-zinc-800 text-zinc-300 text-xs font-semibold">
                      Runner-Up: {result.alternativeSize}
                    </span>
                  )}
                </div>

                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                  Size {result.recommendedSize}
                </h2>
              </div>

              <div className="shrink-0 w-32 h-32 rounded-3xl bg-purple-200 text-zinc-950 flex flex-col items-center justify-center p-4 text-center">
                <span className="text-3xl font-extrabold">{result.confidence}%</span>
                <span className="text-[11px] font-bold uppercase tracking-wider mt-1">
                  Fit Confidence
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 text-sm text-zinc-200 leading-relaxed">
              <span className="font-bold text-purple-300">Fit Explanation: </span>
              {result.fitExplanation || result.fitAdvice}
            </div>
          </div>

          {/* Confidence & Uncertainty Information */}
          <div className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-bold text-zinc-950 flex items-center gap-2">
                <Info className="w-4 h-4 text-purple-700" /> Confidence &amp; Uncertainty Analysis
              </h3>
              <span
                className={`px-3 py-1 rounded-full border text-xs font-bold ${uncertaintyBadgeStyle}`}
              >
                {result.uncertainty?.level || 'Low'} Uncertainty
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-purple-50/60 border border-purple-100 p-3">
                <p className="text-[11px] font-semibold text-zinc-500">Confidence</p>
                <p className="text-lg font-bold text-zinc-950">{result.confidence}%</p>
              </div>
              <div className="rounded-2xl bg-purple-50/60 border border-purple-100 p-3">
                <p className="text-[11px] font-semibold text-zinc-500">Margin vs Next Size</p>
                <p className="text-lg font-bold text-purple-700">
                  +{result.uncertainty?.scoreGap ?? 0} pts
                </p>
              </div>
              <div className="rounded-2xl bg-purple-50/60 border border-purple-100 p-3">
                <p className="text-[11px] font-semibold text-zinc-500">Frame BMI</p>
                <p className="text-lg font-bold text-zinc-950">
                  {result.frameContext?.bmi ?? '—'}
                </p>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-zinc-700">
              {(result.uncertainty?.reasons || []).map((reason) => (
                <li key={reason} className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Measurement Comparison Against Selected Product's Size Chart */}
          <div className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-950">
                Measurement Comparison vs Size {result.recommendedSize} Chart
              </h3>
              <span className="text-xs text-zinc-500">Units shown in cm</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-zinc-200 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="py-2.5 pr-3">Dimension</th>
                    <th className="py-2.5 px-3">Your Body</th>
                    <th className="py-2.5 px-3">Chart ({result.recommendedSize})</th>
                    <th className="py-2.5 px-3">Difference</th>
                    <th className="py-2.5 pl-3 text-right">Fit Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {(result.measurementComparison || []).map((row) => {
                    const diffLabel =
                      row.deltaFromRangeCm === 0
                        ? 'Inside range'
                        : row.deltaFromRangeCm > 0
                        ? `+${row.deltaFromRangeCm} cm over max`
                        : `${row.deltaFromRangeCm} cm under min`;
                    return (
                      <tr key={row.dimension}>
                        <td className="py-3 pr-3 font-bold text-zinc-950">{row.dimension}</td>
                        <td className="py-3 px-3 font-semibold text-zinc-900">
                          {row.userValueCm} cm
                        </td>
                        <td className="py-3 px-3 text-zinc-600">
                          {row.chartMinCm}–{row.chartMaxCm} cm
                        </td>
                        <td className="py-3 px-3 font-medium text-zinc-700">{diffLabel}</td>
                        <td className="py-3 pl-3 text-right">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-900 text-[11px] font-bold">
                            <CheckCircle2 className="w-3 h-3" /> {row.status} ({row.score}%)
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Visual Fit Range Bars */}
            <div className="space-y-3 pt-2 border-t border-zinc-100">
              {(result.measurementComparison || []).map((row) => (
                <div key={`bar-${row.dimension}`} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-zinc-800">{row.dimension}</span>
                    <span className="text-zinc-500">{row.detail}</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-zinc-950 to-purple-600 transition-all duration-300"
                      style={{ width: `${row.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Supported Sizes Spectrum (Dynamic from Actual Product Chart) */}
          <div className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-950">
                Supported Product Sizes Comparison
              </h3>
              <span className="text-xs text-zinc-500">
                Only sizes defined in this product&apos;s chart are scored
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {(result.supportedSizes || []).map((sz) => {
                const entry = result.allSizeScores?.find((s) => s.size === sz);
                const isBest = sz === result.recommendedSize;
                return (
                  <div
                    key={sz}
                    className={`rounded-2xl border p-3 text-center transition ${
                      isBest
                        ? 'bg-purple-100 border-purple-500 shadow-sm'
                        : 'bg-zinc-50 border-zinc-200'
                    }`}
                  >
                    <p className="text-sm font-bold text-zinc-950">{sz}</p>
                    <p className="text-xs font-semibold text-purple-700 mt-1">
                      {entry ? `${entry.confidence}%` : '—'}
                    </p>
                    {isBest && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-zinc-950 text-white text-[9px] font-bold uppercase">
                        Best
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
