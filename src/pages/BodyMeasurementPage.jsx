import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ruler,
  Camera,
  Sparkles,
  Loader2,
  ArrowRight,
  Save,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { measurementService, userService } from '../services/api';
import { BODY_SHAPES, FIT_PREFERENCES } from '../utils/constants';
import { cmToIn, inToCm, kgToLbs, lbsToKg } from '../utils/sizeEngine';
import { AlertBanner } from '../components/AlertBanner';

export default function BodyMeasurementPage() {
  const { measurements, saveMeasurements, hasBackendSession } = useApp();

  const [form, setForm] = useState({ ...measurements });
  const [activeZone, setActiveZone] = useState('chest');
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const scanInputRef = useRef(null);

  useEffect(() => {
    setForm({ ...measurements });
  }, [measurements]);

  const isImperial = form.unit === 'imperial';
  const displayLen = (cmVal) => (isImperial ? cmToIn(cmVal) : cmVal);
  const displayWeight = (kgVal) => (isImperial ? kgToLbs(kgVal) : kgVal);

  const handleLengthChange = (field, rawVal) => {
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    setForm((prev) => ({
      ...prev,
      [field]: isImperial ? inToCm(num) : num,
    }));
  };

  const handleWeightChange = (rawVal) => {
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    setForm((prev) => ({
      ...prev,
      weight: isImperial ? lbsToKg(num) : num,
    }));
  };

  const handlePhotoScan = async (file) => {
    setError('');
    setSavedSuccess(false);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG, or WEBP) for silhouette analysis.');
      return;
    }
    if (!hasBackendSession) {
      setError('Please sign in first to upload a photo to Cloudinary and run silhouette analysis.');
      return;
    }

    try {
      setScanning(true);
      const uploaded = await userService.uploadImage(file, 'user_photo');
      const scanRes = await measurementService.scanPhoto({
        imageId: uploaded.image._id,
        heightCm: Number(form.height) || 170,
        weightKg: Number(form.weight) || 62,
        fitPreference: form.fitPreference || 'Regular',
        mode: 'silhouette_heuristic',
        saveToProfile: false,
      });

      const est = scanRes.estimatedMeasurements;
      setForm((prev) => ({
        ...prev,
        chest: est.chestCm,
        waist: est.waistCm,
        hips: est.hipsCm,
        shoulder: est.shoulderCm,
        inseam: est.inseamCm,
        bodyShape: est.bodyShape,
      }));
      setSavedSuccess(true);
    } catch (err) {
      setError(err.message || 'Photo silhouette scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSavedSuccess(false);

    if (!hasBackendSession) {
      setError('Please sign in first to save your measurements to MongoDB.');
      return;
    }
    if (form.height < 130 || form.height > 225) {
      setError('Height must be between 130 cm (51 in) and 225 cm (88 in).');
      return;
    }
    if (form.chest < 65 || form.waist < 50 || form.hips < 70 || form.shoulder < 30) {
      setError('Please enter realistic body dimensions for accurate AI size prediction.');
      return;
    }

    try {
      setSaving(true);
      await saveMeasurements({
        unit: 'metric',
        height: Number(form.height),
        weight: Number(form.weight),
        chest: Number(form.chest),
        waist: Number(form.waist),
        hips: Number(form.hips),
        shoulder: Number(form.shoulder),
        inseam: Number(form.inseam),
        fitPreference: form.fitPreference,
      });
      setSavedSuccess(true);
    } catch (err) {
      setError(err.message || 'Failed to save measurements.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
            MongoDB Fit Profile
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
            Body Measurement Profile
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Save your proportions to MongoDB or run silhouette breadth analysis on an uploaded photo.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-zinc-200 bg-zinc-100 p-1 self-start">
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, unit: 'metric' }))}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              !isImperial ? 'bg-zinc-950 text-white' : 'text-zinc-600'
            }`}
          >
            Metric (cm / kg)
          </button>
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, unit: 'imperial' }))}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition ${
              isImperial ? 'bg-zinc-950 text-white' : 'text-zinc-600'
            }`}
          >
            Imperial (in / lbs)
          </button>
        </div>
      </div>

      {error && (
        <AlertBanner
          type="error"
          title="Measurement Error"
          message={error}
          onDismiss={() => setError('')}
        />
      )}

      {savedSuccess && (
        <AlertBanner
          type="success"
          title="Profile Updated"
          message="Body measurements synced with MongoDB and live across AI Size Recommendation."
          onDismiss={() => setSavedSuccess(false)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-[2rem] border border-purple-200 bg-gradient-to-b from-purple-50/70 to-white p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-950 flex items-center gap-2">
                <Ruler className="w-4 h-4 text-purple-700" /> Proportion Map
              </h2>
              <span className="text-xs font-semibold text-purple-700 capitalize">
                Active: {activeZone}
              </span>
            </div>

            <div className="relative h-80 rounded-2xl bg-white border border-purple-100 flex items-center justify-center overflow-hidden">
              {scanning && (
                <div className="absolute inset-0 z-20 bg-zinc-950/65 backdrop-blur-xs flex flex-col items-center justify-center text-white">
                  <div className="absolute inset-x-0 h-1 bg-purple-400 shadow-[0_0_16px_#c084fc] animate-scan-beam" />
                  <Loader2 className="w-8 h-8 text-purple-300 animate-spin mb-2" />
                  <p className="text-xs font-semibold">Running Sharp silhouette scan...</p>
                </div>
              )}

              <svg viewBox="0 0 200 320" className="h-72 w-auto">
                <circle cx="100" cy="36" r="18" fill="#f4f4f5" stroke="#18181b" strokeWidth="2" />
                <path
                  d="M72 68 Q100 58 128 68 L142 126 L126 130 L122 96 L124 152 L134 202 L124 304 L106 304 L100 212 L94 304 L76 304 L66 202 L76 152 L78 96 L74 130 L58 126 Z"
                  fill="#faf5ff"
                  stroke="#18181b"
                  strokeWidth="2"
                />
                <line x1="64" y1="72" x2="136" y2="72" stroke={activeZone === 'shoulder' ? '#7c3aed' : '#d4d4d8'} strokeWidth={activeZone === 'shoulder' ? '3.5' : '1.5'} strokeDasharray="4 3" />
                <line x1="72" y1="104" x2="128" y2="104" stroke={activeZone === 'chest' ? '#7c3aed' : '#d4d4d8'} strokeWidth={activeZone === 'chest' ? '3.5' : '1.5'} strokeDasharray="4 3" />
                <line x1="74" y1="146" x2="126" y2="146" stroke={activeZone === 'waist' ? '#7c3aed' : '#d4d4d8'} strokeWidth={activeZone === 'waist' ? '3.5' : '1.5'} strokeDasharray="4 3" />
                <line x1="66" y1="186" x2="134" y2="186" stroke={activeZone === 'hips' ? '#7c3aed' : '#d4d4d8'} strokeWidth={activeZone === 'hips' ? '3.5' : '1.5'} strokeDasharray="4 3" />
                <line x1="100" y1="205" x2="100" y2="300" stroke={activeZone === 'inseam' ? '#7c3aed' : '#d4d4d8'} strokeWidth={activeZone === 'inseam' ? '3.5' : '1.5'} strokeDasharray="4 3" />
              </svg>

              <div className="absolute top-3 right-3 rounded-xl bg-zinc-950 text-white px-3 py-2 text-[11px] space-y-0.5">
                <p>Chest: {displayLen(form.chest)} {isImperial ? 'in' : 'cm'}</p>
                <p>Waist: {displayLen(form.waist)} {isImperial ? 'in' : 'cm'}</p>
                <p>Hips: {displayLen(form.hips)} {isImperial ? 'in' : 'cm'}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-950 text-white p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold flex items-center gap-1.5 text-purple-200">
                  <Sparkles className="w-3.5 h-3.5" /> Silhouette Heuristic Scan
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Upload a contrasting full-body photo to estimate dimensions via backend Sharp CV.
                </p>
              </div>
              <input
                ref={scanInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoScan(e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={scanning}
                onClick={() => scanInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-purple-200 text-zinc-950 text-xs font-bold hover:bg-purple-100 shrink-0 inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" /> Scan Photo
              </button>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-[2rem] border border-zinc-200 bg-white p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { key: 'height', label: `Height (${isImperial ? 'in' : 'cm'})`, type: 'len' },
              { key: 'weight', label: `Weight (${isImperial ? 'lbs' : 'kg'})`, type: 'weight' },
              { key: 'chest', label: `Chest / Bust (${isImperial ? 'in' : 'cm'})`, type: 'len' },
              { key: 'waist', label: `Waist (${isImperial ? 'in' : 'cm'})`, type: 'len' },
              { key: 'hips', label: `Hips (${isImperial ? 'in' : 'cm'})`, type: 'len' },
              { key: 'shoulder', label: `Shoulder Width (${isImperial ? 'in' : 'cm'})`, type: 'len' },
              { key: 'inseam', label: `Inseam (${isImperial ? 'in' : 'cm'})`, type: 'len' },
            ].map((field) => {
              const val =
                field.type === 'weight'
                  ? displayWeight(form.weight)
                  : displayLen(form[field.key]);

              return (
                <div
                  key={field.key}
                  onFocus={() => setActiveZone(field.key)}
                  className="rounded-2xl border border-zinc-200 p-4 focus-within:border-purple-500 focus-within:bg-purple-50/20 transition"
                >
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-2">
                    {field.label}
                  </label>
                  <input
                    type="number"
                    step={isImperial ? '0.1' : '1'}
                    value={val}
                    onChange={(e) =>
                      field.type === 'weight'
                        ? handleWeightChange(e.target.value)
                        : handleLengthChange(field.key, e.target.value)
                    }
                    className="w-full text-lg font-bold text-zinc-950 bg-transparent focus:outline-none"
                  />
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-2.5">
              Calculated Silhouette: <span className="text-purple-700">{form.bodyShape}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {BODY_SHAPES.map((shape) => (
                <span
                  key={shape}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                    form.bodyShape === shape
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-zinc-50 text-zinc-500 border-zinc-200'
                  }`}
                >
                  {shape}
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-2.5">
              Personal Fit Preference
            </label>
            <div className="grid grid-cols-3 gap-3">
              {FIT_PREFS_LIST(FIT_PREFERENCES, form, setForm)}
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-100 flex flex-col sm:flex-row gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-zinc-950 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition shadow-lg"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save to MongoDB
            </button>
            <Link
              to="/size-recommendation"
              className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl border border-purple-300 bg-purple-50 text-zinc-950 text-sm font-semibold hover:bg-purple-100 transition"
            >
              View AI Size Report <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

function FIT_PREFS_LIST(prefs, form, setForm) {
  return prefs.map((pref) => (
    <button
      key={pref}
      type="button"
      onClick={() => setForm((p) => ({ ...p, fitPreference: pref }))}
      className={`py-3 rounded-2xl text-xs font-bold border transition ${
        form.fitPreference === pref
          ? 'bg-purple-100 border-purple-500 text-zinc-950'
          : 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:border-purple-300'
      }`}
    >
      {pref} Fit
    </button>
  ));
}
