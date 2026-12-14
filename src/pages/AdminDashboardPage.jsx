import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Plus,
  Trash2,
  Package,
  Users,
  Sparkles,
  TrendingUp,
  Search,
  X,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { adminService, productService } from '../services/api';
import { CATEGORIES, GARMENT_TYPES } from '../utils/constants';
import SmartImage from '../components/SmartImage';
import { AlertBanner } from '../components/AlertBanner';

export default function AdminDashboardPage() {
  const { isAdmin, hasBackendSession, catalogue, fetchCatalogue, showToast } = useApp();

  const [activeTab, setActiveTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [userSearch, setUserSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  const [newGarment, setNewGarment] = useState({
    name: '',
    brand: 'NOIR & VIOLET',
    category: 'Tailoring',
    garmentType: 'blazer',
    price: 220,
    fitType: 'Regular',
    fabric: '100% Organic Merino Wool',
    description: 'Studio-calibrated fashion garment ready for AI virtual try-on.',
    imageUrl:
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
  });

  const loadAdminData = useCallback(async () => {
    if (!hasBackendSession || !isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const [anaRes, usrRes, ordRes] = await Promise.all([
        adminService.getAnalytics(),
        adminService.listUsers(),
        adminService.listOrders(),
      ]);
      setAnalytics(anaRes.analytics);
      setUsers(usrRes.users || []);
      setOrders(ordRes.orders || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin console data.');
    } finally {
      setLoading(false);
    }
  }, [hasBackendSession, isAdmin]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (!hasBackendSession || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-purple-100 border border-purple-200 mx-auto flex items-center justify-center">
          <ShieldCheck className="w-7 h-7 text-purple-700" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-950">Admin Access Required</h1>
        <p className="text-sm text-zinc-500">
          Please sign in with an Administrator account (`admin@atelier.ai`) to manage MongoDB inventory, users, and orders.
        </p>
        <Link
          to="/login"
          className="inline-flex px-6 py-3 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition"
        >
          Sign In as Admin
        </Link>
      </div>
    );
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleCreateGarment = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!newGarment.name.trim() || Number(newGarment.price) <= 0) {
      setFormError('Please provide a garment title and positive price.');
      return;
    }

    try {
      setCreating(true);
      await productService.create({
        ...newGarment,
        price: Number(newGarment.price),
        sizes: ['S', 'M', 'L', 'XL', 'XXL'],
        badge: 'New Arrival',
      });
      await fetchCatalogue();
      await loadAdminData();
      showToast(`Created "${newGarment.name}" in MongoDB.`);
      setShowAddModal(false);
      setNewGarment((prev) => ({ ...prev, name: '' }));
    } catch (err) {
      setFormError(err.message || 'Failed to create garment.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStock = async (item) => {
    try {
      await productService.update(item.id, { inStock: !item.inStock });
      await fetchCatalogue();
      await loadAdminData();
      showToast(`Updated stock status for ${item.name}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await productService.remove(id);
      await fetchCatalogue();
      await loadAdminData();
      showToast('Product deleted from MongoDB.', 'info');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleUserStatus = async (u) => {
    try {
      const res = await adminService.updateUser(u.id, { isActive: !u.isActive });
      setUsers((prev) => prev.map((usr) => (usr.id === u.id ? res.user : usr)));
      showToast(`Updated ${u.name} status.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOrderStatus = async (orderId, nextStatus) => {
    try {
      const res = await adminService.updateOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status: res.order.status } : o)));
      await loadAdminData();
      showToast(`Order status updated to ${nextStatus}.`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
            <BarChart3 className="w-3.5 h-3.5" /> MongoDB Operations Console
          </span>
          <h1 className="text-3xl font-bold text-zinc-950 mt-1">Admin Dashboard</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Live MongoDB analytics, catalogue CRUD, user administration, and order fulfillment.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition self-start shadow-md"
        >
          <Plus className="w-4 h-4" /> Add New Garment
        </button>
      </div>

      {error && <AlertBanner type="error" message={error} onDismiss={() => setError('')} />}

      {/* KPI Metrics from MongoDB */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            label: 'Total Revenue',
            value: `$${analytics?.totalRevenue ?? 0}`,
            delta: `${analytics?.totalOrders ?? 0} Orders`,
            icon: <TrendingUp className="w-5 h-5 text-purple-700" />,
          },
          {
            label: 'Virtual Try-Ons',
            value: analytics?.totalTryOns ?? 0,
            delta: 'Stored AI sessions',
            icon: <Sparkles className="w-5 h-5 text-purple-700" />,
          },
          {
            label: 'Catalogue Products',
            value: analytics?.totalProducts ?? catalogue.length,
            delta: `${analytics?.inStockProducts ?? 0} in stock`,
            icon: <Package className="w-5 h-5 text-purple-700" />,
          },
          {
            label: 'Registered Users',
            value: analytics?.totalUsers ?? users.length,
            delta: 'MongoDB user accounts',
            icon: <Users className="w-5 h-5 text-purple-700" />,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-3xl border border-zinc-200 bg-white p-5 space-y-2 hover:border-purple-300 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {kpi.label}
              </span>
              <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center">
                {kpi.icon}
              </div>
            </div>
            <p className="text-3xl font-bold text-zinc-950">{kpi.value}</p>
            <p className="text-xs font-semibold text-purple-700">{kpi.delta}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: `Orders Management (${orders.length})` },
          { id: 'catalogue', label: `Catalogue Inventory (${catalogue.length})` },
          { id: 'users', label: `User Directory (${filteredUsers.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2.5 rounded-full text-xs font-semibold border transition ${
              activeTab === tab.id
                ? 'bg-zinc-950 text-white border-zinc-950'
                : 'bg-white text-zinc-700 border-zinc-200 hover:border-purple-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="py-10 flex justify-center">
          <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
        </div>
      )}

      {/* Orders Management */}
      {activeTab === 'overview' && (
        <div className="rounded-3xl border border-zinc-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-bold uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="py-4 px-5">Order #</th>
                  <th className="py-4 px-4">Customer</th>
                  <th className="py-4 px-4">Total</th>
                  <th className="py-4 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-zinc-500">
                      No orders recorded yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order._id}>
                      <td className="py-3.5 px-5 font-bold text-zinc-950">
                        {order.orderNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-zinc-900">
                          {order.user?.name || order.shippingAddress?.fullName}
                        </p>
                        <p className="text-xs text-zinc-500">{order.user?.email}</p>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-zinc-950">
                        ${Number(order.totalAmount).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={order.status}
                          onChange={(e) => handleOrderStatus(order._id, e.target.value)}
                          className="px-3 py-1.5 rounded-xl border border-zinc-300 text-xs font-semibold capitalize bg-white"
                        >
                          {['processing', 'tailoring', 'shipped', 'delivered', 'cancelled'].map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Catalogue Inventory */}
      {activeTab === 'catalogue' && (
        <div className="rounded-3xl border border-zinc-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-bold uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="py-4 px-5">Garment</th>
                  <th className="py-4 px-4">Category</th>
                  <th className="py-4 px-4">Price</th>
                  <th className="py-4 px-4">Fit Block</th>
                  <th className="py-4 px-4">Stock</th>
                  <th className="py-4 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {catalogue.map((item) => (
                  <tr key={item.id} className="hover:bg-purple-50/30 transition">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={item.image}
                          alt={item.name}
                          className="w-11 h-14 rounded-xl object-cover shrink-0 border border-zinc-200"
                        />
                        <div>
                          <p className="font-bold text-zinc-950">{item.name}</p>
                          <p className="text-xs text-purple-700 font-semibold">{item.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600">{item.category}</td>
                    <td className="py-3.5 px-4 font-bold text-zinc-950">${item.price}</td>
                    <td className="py-3.5 px-4 text-zinc-600">{item.fitType}</td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStock(item)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          item.inStock
                            ? 'bg-purple-100 text-purple-900'
                            : 'bg-zinc-200 text-zinc-600'
                        }`}
                      >
                        {item.inStock ? 'In Stock' : 'Out of Stock'}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(item.id)}
                        className="p-2 rounded-xl text-zinc-400 hover:text-red-600 hover:bg-red-50 transition"
                        aria-label="Delete garment"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Directory */}
      {activeTab === 'users' && (
        <div className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-5">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-bold uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-zinc-950">{u.name}</p>
                      <p className="text-xs text-zinc-500">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-4 capitalize text-zinc-700">{u.role}</td>
                    <td className="py-3.5 px-4 text-zinc-600">
                      {u.createdAt ? u.createdAt.slice(0, 10) : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleUserStatus(u)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          u.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-zinc-200 text-zinc-600'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Suspended'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Garment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-[2rem] border border-zinc-200 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-zinc-950">Add Catalogue Garment</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-xl hover:bg-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && <AlertBanner type="error" message={formError} />}

            <form onSubmit={handleCreateGarment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  Garment Name
                </label>
                <input
                  type="text"
                  required
                  value={newGarment.name}
                  onChange={(e) => setNewGarment({ ...newGarment, name: e.target.value })}
                  placeholder="e.g. Sculpted Lavender Trench"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={newGarment.brand}
                    onChange={(e) => setNewGarment({ ...newGarment, brand: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newGarment.price}
                    onChange={(e) => setNewGarment({ ...newGarment, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Category
                  </label>
                  <select
                    value={newGarment.category}
                    onChange={(e) => setNewGarment({ ...newGarment, category: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Garment Type
                  </label>
                  <select
                    value={newGarment.garmentType}
                    onChange={(e) => setNewGarment({ ...newGarment, garmentType: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm"
                  >
                    {GARMENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                    Fit Block
                  </label>
                  <select
                    value={newGarment.fitType}
                    onChange={(e) => setNewGarment({ ...newGarment, fitType: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm"
                  >
                    {['Slim', 'Regular', 'Relaxed'].map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
                  Image URL
                </label>
                <input
                  type="url"
                  value={newGarment.imageUrl}
                  onChange={(e) => setNewGarment({ ...newGarment, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full py-3 rounded-xl bg-zinc-950 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition"
              >
                {creating ? 'Publishing...' : 'Publish to MongoDB Catalogue'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
