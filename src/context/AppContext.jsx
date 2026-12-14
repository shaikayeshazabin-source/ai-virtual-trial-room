import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authService,
  getAuthToken,
  measurementService,
  orderService,
  productService,
  setAuthToken,
  userService,
  wishlistService,
} from '../services/api';
import { INITIAL_MEASUREMENT_VALUES } from '../utils/constants';

const AppContext = createContext(null);
const BAG_STORAGE_KEY = 'ai_vtr_bag_v1';

function loadBag() {
  try {
    const raw = localStorage.getItem(BAG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authToken, setTokenState] = useState(() => getAuthToken());
  const [authLoading, setAuthLoading] = useState(() => Boolean(getAuthToken()));

  const [catalogue, setCatalogue] = useState([]);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState('');

  const [measurements, setMeasurements] = useState(INITIAL_MEASUREMENT_VALUES);
  const [hasSavedMeasurements, setHasSavedMeasurements] = useState(false);

  const [wishlistItems, setWishlistItems] = useState([]);
  const [bag, setBag] = useState(loadBag);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // Ignore storage quota errors
    }
  }, [bag]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3200 ? null : prev));
    }, 3400);
  }, []);

  const fetchCatalogue = useCallback(async (params = { limit: 100 }) => {
    setCatalogueLoading(true);
    setCatalogueError('');
    try {
      const res = await productService.list(params);
      setCatalogue(res.items || []);
      return res.items || [];
    } catch (err) {
      setCatalogueError(err.message || 'Failed to load products from Express backend.');
      return [];
    } finally {
      setCatalogueLoading(false);
    }
  }, []);

  const hydrateUserSession = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setTokenState('');
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    try {
      const meRes = await authService.getMe();
      setUser(meRes.user);
      setTokenState(token);

      const [measRes, wishRes] = await Promise.allSettled([
        measurementService.get(),
        wishlistService.get(),
      ]);

      if (measRes.status === 'fulfilled' && measRes.value?.measurement) {
        const m = measRes.value.measurement;
        setMeasurements({
          unit: m.unit || 'metric',
          height: m.heightCm,
          weight: m.weightKg,
          chest: m.chestCm,
          waist: m.waistCm,
          hips: m.hipsCm,
          shoulder: m.shoulderCm,
          inseam: m.inseamCm,
          fitPreference: m.fitPreference,
          bodyShape: m.bodyShape,
          bmi: m.bmi,
          waistHipRatio: m.waistHipRatio,
          updatedAt: m.updatedAt,
        });
        setHasSavedMeasurements(true);
      } else {
        setMeasurements(INITIAL_MEASUREMENT_VALUES);
        setHasSavedMeasurements(false);
      }

      if (wishRes.status === 'fulfilled') {
        setWishlistItems(wishRes.value?.products || []);
      }
    } catch {
      setAuthToken('');
      setTokenState('');
      setUser(null);
      setWishlistItems([]);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalogue();
    hydrateUserSession();
  }, [fetchCatalogue, hydrateUserSession]);

  const login = async ({ email, password }) => {
    try {
      const res = await authService.login(email.trim().toLowerCase(), password);
      setTokenState(res.token);
      setUser(res.user);
      await hydrateUserSession();
      showToast(`Welcome back, ${res.user.name}`);
      return { ok: true, user: res.user };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const register = async ({ name, email, password, location, stylePreferences }) => {
    try {
      const res = await authService.register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        location,
        stylePreferences,
      });
      setTokenState(res.token);
      setUser(res.user);
      setMeasurements(INITIAL_MEASUREMENT_VALUES);
      setHasSavedMeasurements(false);
      setWishlistItems([]);
      showToast(`Account created! Welcome, ${res.user.name}.`);
      return { ok: true, user: res.user };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const logout = () => {
    setAuthToken('');
    setTokenState('');
    setUser(null);
    setWishlistItems([]);
    setMeasurements(INITIAL_MEASUREMENT_VALUES);
    setHasSavedMeasurements(false);
    showToast('Signed out.', 'info');
  };

  const updateProfile = async (updates) => {
    const res = await userService.updateProfile(updates);
    setUser(res.user);
    showToast('Profile saved to MongoDB.');
    return res.user;
  };

  const saveMeasurements = async (payload) => {
    const res = await measurementService.upsert(payload);
    const m = res.measurement;
    setMeasurements({
      unit: m.unit || 'metric',
      height: m.heightCm,
      weight: m.weightKg,
      chest: m.chestCm,
      waist: m.waistCm,
      hips: m.hipsCm,
      shoulder: m.shoulderCm,
      inseam: m.inseamCm,
      fitPreference: m.fitPreference,
      bodyShape: m.bodyShape,
      bmi: m.bmi,
      waistHipRatio: m.waistHipRatio,
      updatedAt: m.updatedAt,
    });
    setHasSavedMeasurements(true);
    showToast('Body measurements saved to MongoDB.');
    return m;
  };

  const toggleWishlist = async (productId) => {
    if (!authToken) {
      showToast('Please sign in to save items to your Wishlist.', 'error');
      return { ok: false };
    }
    try {
      const res = await wishlistService.toggle(productId);
      setWishlistItems(res.products || []);
      showToast(
        res.action === 'added' ? 'Added to your Wishlist.' : 'Removed from Wishlist.',
        res.action === 'added' ? 'success' : 'info'
      );
      return { ok: true, action: res.action };
    } catch (err) {
      showToast(err.message || 'Could not update wishlist.', 'error');
      return { ok: false };
    }
  };

  const addToBag = (item, size = 'S', color = null) => {
    const productId = item._id || item.id;
    const chosenColor = color || item.colors?.[0]?.name || 'Obsidian Black';
    setBag((prev) => {
      const idx = prev.findIndex(
        (b) => b.productId === productId && b.size === size && b.color === chosenColor
      );
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          id: `${productId}-${size}-${chosenColor}`,
          productId,
          name: item.name,
          brand: item.brand,
          price: item.price,
          image: item.imageUrl || item.image,
          size,
          color: chosenColor,
          qty: 1,
        },
      ];
    });
    showToast(`Added ${item.name} (${size}) to bag.`);
  };

  const removeFromBag = (bagItemId) => {
    setBag((prev) => prev.filter((b) => b.id !== bagItemId));
  };

  const checkoutOrder = async (shippingAddress) => {
    const res = await orderService.create({
      items: bag.map((b) => ({
        productId: b.productId,
        size: b.size,
        color: b.color,
        quantity: b.qty,
      })),
      shippingAddress,
    });
    setBag([]);
    await fetchCatalogue();
    showToast(`Order ${res.order.orderNumber} placed!`);
    return res.order;
  };

  const wishlistIds = wishlistItems.map((p) => String(p._id || p.id || p));

  const value = {
    user,
    authToken,
    authLoading,
    hasBackendSession: Boolean(authToken && user),
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    catalogue,
    catalogueLoading,
    catalogueError,
    fetchCatalogue,
    measurements,
    hasSavedMeasurements,
    saveMeasurements,
    setMeasurements,
    wishlist: wishlistIds,
    wishlistItems,
    toggleWishlist,
    setWishlistItems,
    bag,
    addToBag,
    removeFromBag,
    checkoutOrder,
    toast,
    showToast,
    login,
    register,
    logout,
    updateProfile,
    refreshSession: hydrateUserSession,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
