import { useState } from 'react';
import { X, Trash2, ShoppingBag, ArrowRight, Sparkles, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import SmartImage from './SmartImage';
import { AlertBanner } from './AlertBanner';

export default function BagDrawer({ open, onClose }) {
  const { bag, removeFromBag, checkoutOrder, hasBackendSession } = useApp();
  const navigate = useNavigate();

  const [shipping, setShipping] = useState({
    fullName: '',
    street: '',
    city: '',
    postalCode: '',
    country: 'United States',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shippingFee = subtotal >= 250 || subtotal === 0 ? 0 : 18;
  const total = subtotal + shippingFee;

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');

    if (!hasBackendSession) {
      onClose();
      navigate('/login');
      return;
    }

    try {
      setSubmitting(true);
      await checkoutOrder(shipping);
      onClose();
      navigate('/orders');
    } catch (err) {
      setError(err.message || 'Order checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs" onClick={onClose} />
      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-zinc-200 z-10">
        <div className="px-6 py-5 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-zinc-950" />
            <h2 className="text-lg font-bold text-zinc-950">Shopping Bag ({bag.length})</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-zinc-100 transition"
            aria-label="Close bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && <AlertBanner type="error" message={error} onDismiss={() => setError('')} />}

          {bag.length === 0 ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-purple-50 border border-purple-200 mx-auto flex items-center justify-center">
                <Sparkles className="w-7 h-7 text-purple-600" />
              </div>
              <div>
                <p className="font-semibold text-zinc-950">Your bag is empty</p>
                <p className="text-sm text-zinc-500 mt-1">
                  Explore our curated pieces or test a look in the Virtual Try-On Studio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/catalogue');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition"
              >
                Browse Catalogue <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {bag.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-4 p-3 rounded-2xl border border-zinc-200 bg-zinc-50/50"
                  >
                    <SmartImage
                      src={item.image}
                      alt={item.name}
                      className="w-18 h-22 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                        {item.brand}
                      </p>
                      <p className="font-semibold text-sm text-zinc-950 truncate">{item.name}</p>
                      <p className="text-xs text-zinc-500 mt-1">
                        Size <strong className="text-zinc-900">{item.size}</strong> • {item.color} • Qty {item.qty}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-bold text-sm text-zinc-950">
                          ${item.price * item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromBag(item.id)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form id="bag-checkout-form" onSubmit={handleCheckout} className="space-y-3 pt-4 border-t border-zinc-200">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Shipping Details
                </p>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={shipping.fullName}
                  onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:border-purple-500"
                />
                <input
                  type="text"
                  required
                  placeholder="Street Address"
                  value={shipping.street}
                  onChange={(e) => setShipping({ ...shipping, street: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:border-purple-500"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={shipping.city}
                    onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:border-purple-500"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Postal Code"
                    value={shipping.postalCode}
                    onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Country"
                  value={shipping.country}
                  onChange={(e) => setShipping({ ...shipping, country: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:border-purple-500"
                />
              </form>
            </>
          )}
        </div>

        {bag.length > 0 && (
          <div className="p-6 border-t border-zinc-200 bg-purple-50/40 space-y-3">
            <div className="flex justify-between text-xs text-zinc-600">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-zinc-600">
              <span>Shipping {subtotal >= 250 && '(Free over $250)'}</span>
              <span>${shippingFee.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-sm pt-1 border-t border-purple-200/60">
              <span className="font-semibold text-zinc-900">Total</span>
              <span className="text-xl font-bold text-zinc-950">${total.toFixed(2)}</span>
            </div>
            <button
              type="submit"
              form="bag-checkout-form"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-zinc-950 text-white font-semibold text-sm hover:bg-purple-700 disabled:opacity-50 transition shadow-lg inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Placing Order...
                </>
              ) : hasBackendSession ? (
                'Place Order'
              ) : (
                'Sign In to Place Order'
              )}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
