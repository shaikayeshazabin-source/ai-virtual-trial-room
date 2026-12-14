import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Upload,
  Camera,
  Sparkles,
  Bookmark,
  ShoppingBag,
  Columns2,
  Loader2,
  CheckCircle2,
  Search,
  Video,
  VideoOff,
  RefreshCw,
  Trash2,
  Download,
  AlertTriangle,
  Cloud,
  Ruler,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../utils/constants';
import { imagesApi, productsApi, tryonApi } from '../services/api';
import { calculateSizeRecommendation } from '../utils/sizeEngine';
import SmartImage from '../components/SmartImage';
import { AlertBanner } from '../components/AlertBanner';

export default function VirtualTryOnPage() {
  const [searchParams] = useSearchParams();
  const initialItemId = searchParams.get('item');

  const {
    catalogue,
    measurements,
    hasBackendSession,
    addToBag,
    showToast,
  } = useApp();

  // Backend status & rate limit quota
  const [engineStatus, setEngineStatus] = useState(null);
  const [rateLimitInfo, setRateLimitInfo] = useState(null);

  // Subject input mode: 'upload' | 'camera'
  const [inputMode, setInputMode] = useState('upload');
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [uploadedImage, setUploadedImage] = useState(null); // Backend UploadedImage (Cloudinary)
  const [isUploading, setIsUploading] = useState(false);

  // Live Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState('user');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Product selection & preview
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState({ name: 'Obsidian Black', hex: '#111114' });
  const [selectedSize, setSelectedSize] = useState('S');
  const [garmentSearch, setGarmentSearch] = useState('');
  const [garmentCat, setGarmentCat] = useState('All');

  // AI Try-On generation & result viewing
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStage, setGenerationStage] = useState('');
  const [generatedSession, setGeneratedSession] = useState(null);
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);

  // Try-On History
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Errors
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  // Load backend engine status, products, and history
  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const statusRes = await tryonApi.getStatus();
        if (active) setEngineStatus(statusRes.status);
      } catch {
        // Backend offline — handled explicitly in UI
      }

      try {
        setProductsLoading(true);
        const prodRes = await productsApi.list({ limit: 50 });
        if (active && prodRes.items?.length) {
          setProducts(prodRes.items);
          const match =
            prodRes.items.find((i) => i.id === initialItemId || i.name === initialItemId) ||
            prodRes.items[0];
          setSelectedProduct(match);
          setSelectedColor(match.colors?.[0] || { name: 'Obsidian Black', hex: '#111114' });
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err.message || 'Could not load clothing products from Express backend.');
          setProducts([]);
        }
      } finally {
        if (active) setProductsLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
      stopCamera();
    };
  }, [catalogue, initialItemId, stopCamera]);

  const loadHistory = useCallback(async () => {
    if (!hasBackendSession) {
      setHistory([]);
      return;
    }
    try {
      setHistoryLoading(true);
      const res = await tryonApi.getHistory(false);
      setHistory(res.sessions || []);
    } catch {
      // Ignore history fetch errors if backend unreachable
    } finally {
      setHistoryLoading(false);
    }
  }, [hasBackendSession]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const sizeRec = useMemo(
    () => calculateSizeRecommendation(measurements, selectedProduct),
    [measurements, selectedProduct]
  );

  useEffect(() => {
    if (sizeRec?.recommendedSize) {
      setSelectedSize(sizeRec.recommendedSize);
    }
  }, [selectedProduct?.id, sizeRec?.recommendedSize]);

  // Upload validated full-body photo to Cloudinary via secure backend endpoint
  const uploadFullBodyFile = async (file) => {
    setErrorMsg('');
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setErrorMsg('Unsupported file type. Please upload a JPG, PNG, or WEBP full-body photo.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg('Photo exceeds the 8 MB upload limit. Please select a smaller image.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(previewUrl);
    setUploadedImage(null);
    setGeneratedSession(null);

    if (!hasBackendSession) {
      setErrorMsg(
        'Please sign in on the Login page first so your photo can be securely uploaded to Cloudinary.'
      );
      return;
    }

    try {
      setIsUploading(true);
      const res = await imagesApi.upload(file, 'user_photo');
      setUploadedImage(res.image);
      showToast('Full-body photo validated and stored in Cloudinary.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to upload image to Cloudinary.');
    } finally {
      setIsUploading(false);
    }
  };

  // Start Live Camera stream
  const startCamera = async (modeOverride = facingMode) => {
    setErrorMsg('');
    stopCamera();

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Live camera capture is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: modeOverride,
          width: { ideal: 1080 },
          height: { ideal: 1440 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setErrorMsg('Camera permission denied. Please allow camera access or upload a photo file.');
      } else if (err.name === 'NotFoundError') {
        setErrorMsg('No camera device detected. Please upload a full-body photo instead.');
      } else {
        setErrorMsg(`Unable to start camera: ${err.message}`);
      }
    }
  };

  const captureCameraFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setErrorMsg('Camera stream is not ready yet. Please wait a moment and try again.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorMsg('Failed to capture camera frame.');
          return;
        }
        const capturedFile = new File([blob], `live-capture-${Date.now()}.png`, {
          type: 'image/png',
        });
        stopCamera();
        setInputMode('upload');
        uploadFullBodyFile(capturedFile);
      },
      'image/png',
      0.95
    );
  };

  // Generate Real AI Virtual Try-On via dedicated backend VTON API
  const handleGenerateTryOn = async () => {
    setErrorMsg('');

    if (!hasBackendSession) {
      setErrorMsg('Authentication required: Sign in first to call the Virtual Try-On AI API.');
      return;
    }
    if (!uploadedImage?._id) {
      setErrorMsg('Please upload or capture a full-body photo first (stored on Cloudinary).');
      return;
    }
    if (!selectedProduct?._id) {
      setErrorMsg(
        'Selected product is not synced with MongoDB. Start the backend server and run "npm run seed" in backend/.'
      );
      return;
    }

    try {
      setIsGenerating(true);
      setGenerationStage('Submitting full-body photo & garment to Virtual Try-On AI...');
      const stageTimer = setTimeout(() => {
        setGenerationStage('AI model is draping garment & blending lighting (this may take 15–45s)...');
      }, 3000);

      const { data, rateLimit } = await tryonApi.generate({
        userImageId: uploadedImage._id,
        productId: selectedProduct._id,
        selectedSize,
        selectedColor: selectedColor.name,
        saveSession: false,
      });

      clearTimeout(stageTimer);
      setGeneratedSession(data.session);
      if (rateLimit?.limit) {
        setRateLimitInfo(rateLimit);
      }
      setSplitCompare(false);
      showToast('AI Virtual Try-On generated successfully!');
      loadHistory();
    } catch (err) {
      if (err.status === 429 && err.retryAfterSeconds) {
        setErrorMsg(
          `${err.message} Retry available in ${Math.ceil(err.retryAfterSeconds / 60)} minute(s).`
        );
      } else {
        setErrorMsg(err.message || 'Virtual Try-On AI generation failed.');
      }
    } finally {
      setIsGenerating(false);
      setGenerationStage('');
    }
  };

  const handleSaveToHistory = async () => {
    if (!generatedSession?._id) return;
    try {
      const res = await tryonApi.saveSession(generatedSession._id);
      setGeneratedSession(res.session);
      showToast('Saved AI Virtual Try-On result to your history.');
      loadHistory();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save try-on session.');
    }
  };

  const handleDeleteHistory = async (sessionId) => {
    try {
      await tryonApi.deleteSession(sessionId);
      setHistory((prev) => prev.filter((s) => s._id !== sessionId));
      if (generatedSession?._id === sessionId) {
        setGeneratedSession(null);
      }
      showToast('Try-on session deleted from history.', 'info');
    } catch (err) {
      setErrorMsg(err.message || 'Could not delete try-on session.');
    }
  };

  const filteredProducts = products.filter((item) => {
    const matchesCat = garmentCat === 'All' || item.category === garmentCat;
    const matchesQuery =
      item.name.toLowerCase().includes(garmentSearch.toLowerCase()) ||
      item.brand.toLowerCase().includes(garmentSearch.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const activeSubjectPreview = uploadedImage?.publicUrl || localPreviewUrl;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Studio Header & Real AI Readiness Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 border border-purple-200 text-[11px] font-bold uppercase tracking-wider text-purple-800 mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Real AI Virtual Try-On Pipeline
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-950">
            Virtual Try-On Studio
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">
            Upload or capture a full-body photo, preview your selected garment, and generate real AI try-on results stored on Cloudinary.
          </p>
        </div>

        {/* Backend & Quota Telemetry */}
        <div className="flex flex-wrap items-center gap-2.5">
          {engineStatus ? (
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border ${
                engineStatus.ready
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              {engineStatus.ready
                ? `AI Ready (${engineStatus.vtonProvider.toUpperCase()} + Cloudinary)`
                : 'Backend Connected • Configure VTON/Cloudinary Keys in backend/.env'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-zinc-100 border border-zinc-200 text-zinc-700">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              Backend Offline (Start Express on :5000)
            </span>
          )}

          {rateLimitInfo?.remaining !== null && rateLimitInfo?.remaining !== undefined && (
            <span className="px-3 py-2 rounded-full bg-purple-50 border border-purple-200 text-xs font-semibold text-purple-900">
              Quota Left: {rateLimitInfo.remaining}/{rateLimitInfo.limit}/hr
            </span>
          )}
        </div>
      </div>

      {!hasBackendSession && (
        <AlertBanner
          type="info"
          title="Sign In Required for Cloud Upload & AI Generation"
          message={
            <span>
              To upload photos to Cloudinary and run the dedicated Virtual Try-On API, please{' '}
              <Link to="/login" className="font-bold underline text-purple-700">
                sign in with your account
              </Link>
              .
            </span>
          }
        />
      )}

      {errorMsg && (
        <AlertBanner
          type="error"
          title="Virtual Try-On Error"
          message={errorMsg}
          onDismiss={() => setErrorMsg('')}
        />
      )}

      {/* Main 3-Column Real Try-On Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Column 1: Step 1 - Upload Full-Body Photo OR Live Camera */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-950">
                1. Full-Body Photo
              </h2>
              {uploadedImage && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Cloudinary Ready
                </span>
              )}
            </div>

            {/* Mode Switcher: Upload vs Live Camera */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-zinc-100">
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setInputMode('upload');
                }}
                className={`py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                  inputMode === 'upload'
                    ? 'bg-zinc-950 text-white shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Upload Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('camera');
                  startCamera(facingMode);
                }}
                className={`py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                  inputMode === 'camera'
                    ? 'bg-zinc-950 text-white shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Camera className="w-3.5 h-3.5" /> Live Camera
              </button>
            </div>

            {inputMode === 'upload' ? (
              <div className="space-y-3">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    uploadFullBodyFile(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/50 hover:bg-purple-100/50 transition p-5 text-center space-y-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => uploadFullBodyFile(e.target.files?.[0])}
                  />
                  {isUploading ? (
                    <div className="flex flex-col items-center py-3">
                      <Loader2 className="w-7 h-7 text-purple-600 animate-spin mb-2" />
                      <p className="text-xs font-semibold text-zinc-900">
                        Validating & uploading to Cloudinary...
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="w-10 h-10 rounded-full bg-white border border-purple-200 mx-auto flex items-center justify-center">
                        <Upload className="w-4 h-4 text-purple-700" />
                      </div>
                      <p className="text-xs font-semibold text-zinc-950">
                        Upload Full-Body Photo
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Clear standing pose • JPG, PNG, WEBP (min 200px, max 8 MB)
                      </p>
                    </>
                  )}
                </div>

                {activeSubjectPreview && (
                  <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100">
                    <img
                      src={activeSubjectPreview}
                      alt="Uploaded full-body subject"
                      className="w-full h-full object-cover object-top"
                    />
                    {uploadedImage && (
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-zinc-950/85 text-white text-[10px] font-semibold">
                        {uploadedImage.width}×{uploadedImage.height} • Stored in Cloudinary
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center">
                  {cameraActive ? (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover scale-x-[-1]"
                      />
                      {/* Full-body framing guide */}
                      <div className="absolute inset-4 border border-dashed border-purple-300/60 rounded-xl pointer-events-none flex items-end justify-center pb-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-zinc-950/70 text-[10px] text-purple-200 font-semibold">
                          Align full body inside frame
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-6 text-zinc-400 space-y-3">
                      <VideoOff className="w-8 h-8 mx-auto text-zinc-500" />
                      <p className="text-xs">Camera is paused or unavailable.</p>
                      <button
                        type="button"
                        onClick={() => startCamera(facingMode)}
                        className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold"
                      >
                        Start Live Camera
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!cameraActive}
                    onClick={captureCameraFrame}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" /> Capture Snapshot
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = facingMode === 'user' ? 'environment' : 'user';
                      setFacingMode(next);
                      startCamera(next);
                    }}
                    className="p-2.5 rounded-xl border border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                    title="Switch camera"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  {cameraActive && (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="p-2.5 rounded-xl border border-zinc-300 text-zinc-700 hover:bg-zinc-100"
                      title="Stop camera"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Select Clothing Product */}
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 space-y-3.5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-950">
              2. Select Clothing Product
            </h2>

            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={garmentSearch}
                onChange={(e) => setGarmentSearch(e.target.value)}
                placeholder="Search garments..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 text-xs focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGarmentCat(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 transition ${
                    garmentCat === cat
                      ? 'bg-zinc-950 text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-purple-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {productsLoading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="w-5 h-5 text-purple-600 animate-spin" />
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredProducts.map((item) => {
                  const active = selectedProduct?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedProduct(item);
                        setSelectedColor(
                          item.colors?.[0] || { name: 'Obsidian Black', hex: '#111114' }
                        );
                      }}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition ${
                        active
                          ? 'border-zinc-950 bg-purple-50/70'
                          : 'border-zinc-200 hover:border-purple-300 bg-white'
                      }`}
                    >
                      <SmartImage
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-15 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
                          {item.brand}
                        </p>
                        <p className="text-xs font-bold text-zinc-950 truncate">{item.name}</p>
                        <p className="text-[11px] text-zinc-500">
                          ${item.price} • {item.category}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Step 3 - Preview Selected Garment & Trigger Generation */}
        <div className="lg:col-span-4 space-y-5">
          {selectedProduct && (
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-950">
                  3. Garment Preview
                </h2>
                <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-900 text-[11px] font-bold">
                  {selectedProduct.category}
                </span>
              </div>

              <div className="aspect-[3/3.6] rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200">
                <SmartImage
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                  {selectedProduct.brand}
                </p>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-bold text-zinc-950">{selectedProduct.name}</h3>
                  <span className="font-bold text-zinc-950">${selectedProduct.price}</span>
                </div>
                <p className="text-xs text-zinc-500 mt-1">{selectedProduct.fabric}</p>
              </div>

              {/* Colorway Selection */}
              <div>
                <p className="text-xs font-semibold text-zinc-600 mb-2">
                  Colorway: <span className="text-zinc-950">{selectedColor.name}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedProduct.colors?.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium ${
                        selectedColor.name === c.name
                          ? 'border-zinc-950 bg-purple-50 text-zinc-950 font-semibold'
                          : 'border-zinc-200 text-zinc-600'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-zinc-300"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-zinc-600">Select Size</p>
                  <Link
                    to="/size-recommendation"
                    className="text-[11px] font-semibold text-purple-700 hover:underline inline-flex items-center gap-1"
                  >
                    <Ruler className="w-3 h-3" /> AI Recommends {sizeRec.recommendedSize}
                  </Link>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {selectedProduct.sizes?.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        selectedSize === sz
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-800 border-zinc-200 hover:border-purple-400'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 4: Generate Real AI Try-On Button */}
              <button
                type="button"
                disabled={isGenerating || isUploading}
                onClick={handleGenerateTryOn}
                className="w-full py-3.5 px-4 rounded-2xl bg-zinc-950 text-white text-sm font-bold hover:bg-purple-700 disabled:opacity-50 transition flex items-center justify-center gap-2 shadow-lg"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Generating Real AI Try-On...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-purple-300" /> Generate AI Try-On
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Column 3: Step 5 - Real AI Generated Result Viewer & Step 6 - Save History */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-[2rem] border border-purple-200 bg-gradient-to-b from-purple-50/70 to-white p-5 space-y-4 shadow-xl shadow-purple-100/60">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-950">
                4. AI Generated Result
              </h2>
              {generatedSession && (
                <button
                  type="button"
                  onClick={() => setSplitCompare((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${
                    splitCompare
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-white text-zinc-800 border-zinc-300'
                  }`}
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  {splitCompare ? 'Single View' : 'Before / After'}
                </button>
              )}
            </div>

            <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200 flex items-center justify-center">
              {isGenerating ? (
                <div className="absolute inset-0 bg-zinc-950/85 text-white flex flex-col items-center justify-center p-6 text-center">
                  <div className="absolute inset-x-0 h-1 bg-purple-400 shadow-[0_0_16px_#c084fc] animate-scan-beam" />
                  <Loader2 className="w-10 h-10 text-purple-300 animate-spin mb-4" />
                  <p className="text-sm font-bold">Virtual Try-On AI Processing</p>
                  <p className="text-xs text-purple-200 mt-1.5 max-w-xs">{generationStage}</p>
                </div>
              ) : generatedSession?.resultImageUrl ? (
                <>
                  <img
                    src={generatedSession.resultImageUrl}
                    alt="AI Virtual Try-On Result"
                    className="w-full h-full object-cover object-top"
                  />
                  {splitCompare && generatedSession.userPhotoUrl && (
                    <>
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                      >
                        <img
                          src={generatedSession.userPhotoUrl}
                          alt="Original Uploaded Photo"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-purple-400 pointer-events-none"
                        style={{ left: `${splitPercent}%` }}
                      />
                      <input
                        type="range"
                        min={10}
                        max={90}
                        value={splitPercent}
                        onChange={(e) => setSplitPercent(Number(e.target.value))}
                        className="absolute inset-x-4 bottom-4 z-20 accent-purple-600"
                      />
                    </>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-zinc-950/90 text-white text-[10px] font-bold uppercase tracking-wider">
                    {generatedSession.provider} • {(generatedSession.processingMs / 1000).toFixed(1)}s
                  </span>
                </>
              ) : (
                <div className="p-6 text-center space-y-2.5 max-w-xs">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 border border-purple-200 mx-auto flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-purple-700" />
                  </div>
                  <p className="text-sm font-bold text-zinc-950">No AI Result Yet</p>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Upload or capture a full-body photo, select a garment, and click{' '}
                    <strong>Generate AI Try-On</strong>. Only genuine AI-rendered outputs from the backend VTON API appear here.
                  </p>
                </div>
              )}
            </div>

            {generatedSession && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={generatedSession.isSaved}
                    onClick={handleSaveToHistory}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-zinc-300 bg-white text-xs font-semibold text-zinc-950 hover:border-purple-400 disabled:bg-purple-50 disabled:text-purple-800"
                  >
                    <Bookmark className="w-4 h-4 text-purple-700" />
                    {generatedSession.isSaved ? 'Saved to History' : 'Save to History'}
                  </button>
                  <a
                    href={generatedSession.resultImageUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-zinc-300 bg-white text-xs font-semibold text-zinc-950 hover:border-purple-400"
                  >
                    <Download className="w-4 h-4" /> Open Full Image
                  </a>
                </div>

                {selectedProduct && (
                  <button
                    type="button"
                    onClick={() =>
                      addToBag(selectedProduct, selectedSize, selectedColor.name)
                    }
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-zinc-950 text-white text-xs font-bold hover:bg-purple-700 transition"
                  >
                    <ShoppingBag className="w-4 h-4" /> Add ({selectedSize}) to Bag — ${selectedProduct.price}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Step 6: Try-On History Gallery */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-zinc-950">Try-On History</h2>
            <p className="text-xs text-zinc-500">
              AI-generated try-on results saved to MongoDB & hosted on Cloudinary.
            </p>
          </div>
          {historyLoading && <Loader2 className="w-4 h-4 text-purple-600 animate-spin" />}
        </div>

        {!hasBackendSession ? (
          <p className="text-xs text-zinc-500">
            Sign in to view and manage your saved try-on history.
          </p>
        ) : history.length === 0 ? (
          <p className="text-xs text-zinc-500">
            No virtual try-on sessions generated yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {history.map((session) => (
              <div
                key={session._id}
                className="rounded-2xl border border-zinc-200 overflow-hidden flex flex-col bg-zinc-50/40"
              >
                <div className="aspect-[3/4] bg-zinc-100 relative">
                  <img
                    src={session.resultImageUrl}
                    alt={session.product?.name || 'Try-on result'}
                    className="w-full h-full object-cover object-top"
                  />
                  {session.isSaved && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-bold">
                      Saved
                    </span>
                  )}
                </div>
                <div className="p-3 space-y-2">
                  <p className="text-xs font-bold text-zinc-950 truncate">
                    {session.product?.name || 'Garment'}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Size {session.selectedSize} • {session.provider}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setGeneratedSession(session)}
                      className="flex-1 py-1.5 rounded-lg bg-zinc-950 text-white text-[11px] font-semibold"
                    >
                      View Result
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistory(session._id)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600"
                      aria-label="Delete try-on session"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
