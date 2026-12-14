import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Loader2, XCircle, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { orderService } from '../services/api';
import SmartImage from '../components/SmartImage';
import { AlertBanner } from '../components/AlertBanner';

const STATUS_BADGE = {
  processing: 'bg-purple-100 text-purple-900 border-purple-200',
  tailoring: 'bg-amber-100 text-amber-900 border-amber-200',
  shipped: 'bg-blue-100 text-blue-900 border-blue-200',
  delivered: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  cancelled: 'bg-zinc-200 text-zinc-700 border-zinc-300',
};

export default function OrdersPage() {
  const { hasBackendSession, showToast } = useApp();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!hasBackendSession) return;

    async function loadOrders() {
      setLoading(true);
      setError('');
      try {
        const res = await orderService.getMyOrders();
        if (active) setOrders(res.orders || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load orders.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();
    return () => {
      active = false;
    };
  }, [hasBackendSession]);

  const handleCancelOrder = async (orderId) => {
    try {
      const res = await orderService.cancel(orderId);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      showToast('Order cancelled.', 'info');
    } catch (err) {
      setError(err.message || 'Could not cancel order.');
    }
  };

  if (!hasBackendSession) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-purple-100 border border-purple-200 mx-auto flex items-center justify-center">
          <Package className="w-7 h-7 text-purple-700" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-950">Sign In to View Your Orders</h1>
        <p className="text-sm text-zinc-500">
          Track active tailoring, shipment status, and order history stored in MongoDB.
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
            Order History
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-zinc-950 mt-1">
            My Orders ({orders.length})
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Live order records persisted in MongoDB.
          </p>
        </div>

        <Link
          to="/catalogue"
          className="px-5 py-2.5 rounded-full border border-zinc-300 text-xs font-semibold text-zinc-950 hover:border-purple-400 self-start"
        >
          Continue Shopping
        </Link>
      </div>

      {error && <AlertBanner type="error" message={error} onDismiss={() => setError('')} />}

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-7 h-7 text-purple-600 animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 py-16 text-center space-y-4">
          <p className="font-semibold text-zinc-950">No orders placed yet</p>
          <p className="text-sm text-zinc-500">
            Add garments to your shopping bag and submit an order to track it here.
          </p>
          <Link
            to="/catalogue"
            className="inline-flex px-6 py-2.5 rounded-full bg-zinc-950 text-white text-xs font-semibold"
          >
            Browse Catalogue
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order._id}
              className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-purple-700">
                    Order #{order.orderNumber}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Placed {new Date(order.createdAt).toLocaleDateString()} • Payment: {order.paymentStatus}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`px-3 py-1 rounded-full border text-xs font-bold capitalize ${
                      STATUS_BADGE[order.status] || STATUS_BADGE.processing
                    }`}
                  >
                    {order.status}
                  </span>
                  <span className="text-lg font-bold text-zinc-950">
                    ${Number(order.totalAmount).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {order.items.map((item, idx) => (
                  <div key={`${item.product}-${idx}`} className="flex items-center gap-4">
                    <SmartImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-14 h-18 rounded-xl object-cover shrink-0 border border-zinc-200"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold uppercase text-purple-700">{item.brand}</p>
                      <p className="text-sm font-semibold text-zinc-950 truncate">{item.name}</p>
                      <p className="text-xs text-zinc-500">
                        Size {item.size} • {item.color} • Qty {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-zinc-950">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-600">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                  <span>
                    {order.shippingAddress?.fullName} — {order.shippingAddress?.street},{' '}
                    {order.shippingAddress?.city}, {order.shippingAddress?.postalCode},{' '}
                    {order.shippingAddress?.country}
                  </span>
                </div>

                {!['shipped', 'delivered', 'cancelled'].includes(order.status) && (
                  <button
                    type="button"
                    onClick={() => handleCancelOrder(order._id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-red-200 text-red-700 font-semibold hover:bg-red-50 self-start"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel Order
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
