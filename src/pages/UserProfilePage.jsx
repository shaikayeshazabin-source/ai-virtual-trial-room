import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  MapPin,
  Lock,
  Sparkles,
  LogOut,
  Save,
  CheckCircle2,
  Upload,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { userService } from '../services/api';
import { AlertBanner } from '../components/AlertBanner';
import SmartImage from '../components/SmartImage';

const STYLE_TAGS = [
  'Minimalist Tailoring',
  'Monochrome',
  'Soft Lavender',
  'Architectural Outerwear',
  'Evening Silk',
  'Relaxed Cashmere',
];

export default function UserProfilePage() {
  const {
    user,
    hasBackendSession,
    updateProfile,
    logout,
    measurements,
    refreshSession,
    showToast,
  } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [location, setLocation] = useState(user?.location || '');
  const [styles, setStyles] = useState(user?.stylePreferences || ['Minimalist Tailoring']);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setLocation(user.location || '');
      setStyles(user.stylePreferences || ['Minimalist Tailoring']);
    }
  }, [user]);

  if (!hasBackendSession) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-purple-100 border border-purple-200 mx-auto flex items-center justify-center">
          <User className="w-7 h-7 text-purple-700" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-950">Sign in to view your Profile</h1>
        <p className="text-sm text-zinc-500">
          Manage your MongoDB account details, password, avatar, and style preferences.
        </p>
        <Link
          to="/login"
          className="inline-flex px-6 py-3 rounded-full bg-zinc-950 text-white text-xs font-semibold hover:bg-purple-700 transition"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const toggleStyle = (tag) => {
    setStyles((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleAvatarUpload = async (file) => {
    if (!file) return;
    setError('');
    try {
      setUploadingAvatar(true);
      await userService.uploadImage(file, 'avatar');
      await refreshSession();
      showToast('Avatar updated in Cloudinary & MongoDB.');
    } catch (err) {
      setError(err.message || 'Avatar upload failed.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSavedNotice('');

    if (!name.trim()) {
      setError('Please enter a valid name.');
      return;
    }
    if (newPassword && (!currentPassword || newPassword.length < 8)) {
      setError('To change password, enter your current password and an 8+ character new password.');
      return;
    }

    try {
      setSaving(true);
      await updateProfile({
        name: name.trim(),
        location: location.trim(),
        stylePreferences: styles,
      });

      if (newPassword) {
        await userService.changePassword({ currentPassword, newPassword });
        setCurrentPassword('');
        setNewPassword('');
      }
      setSavedNotice('Profile and account settings saved to MongoDB.');
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-700">
            Account &amp; Preferences
          </span>
          <h1 className="text-3xl font-bold text-zinc-950 mt-1">User Profile</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 self-start"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {error && <AlertBanner type="error" message={error} onDismiss={() => setError('')} />}
      {savedNotice && (
        <AlertBanner
          type="success"
          message={savedNotice}
          onDismiss={() => setSavedNotice('')}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-4 rounded-3xl border border-zinc-200 bg-purple-50/40 p-6 space-y-5 text-center">
          <div className="w-24 h-24 rounded-full overflow-hidden mx-auto border-2 border-purple-300 bg-zinc-100">
            <SmartImage
              src={user.avatarUrl}
              alt={user.name}
              variant="model"
              className="w-full h-full object-cover"
            />
          </div>

          <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-purple-200 text-xs font-semibold text-zinc-800 hover:border-purple-400 cursor-pointer">
            {uploadingAvatar ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-purple-700" />
            )}
            <span>{uploadingAvatar ? 'Uploading...' : 'Upload Avatar'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
            />
          </label>

          <div>
            <h2 className="text-lg font-bold text-zinc-950">{user.name}</h2>
            <p className="text-xs text-zinc-500">{user.email}</p>
            <span className="inline-flex items-center gap-1 mt-2 px-3 py-1 rounded-full bg-zinc-950 text-white text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-purple-300" /> {user.role}
            </span>
          </div>

          <div className="pt-4 border-t border-purple-200/60 space-y-2 text-xs text-left">
            <div className="flex justify-between">
              <span className="text-zinc-500">Body Silhouette</span>
              <span className="font-semibold text-zinc-950">{measurements.bodyShape}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Fit Preference</span>
              <span className="font-semibold text-zinc-950">{measurements.fitPreference}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Member Since</span>
              <span className="font-semibold text-zinc-950">
                {user.createdAt ? user.createdAt.slice(0, 10) : '—'}
              </span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="md:col-span-8 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1.5">
                Email (Read-Only)
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 bg-zinc-50 text-sm text-zinc-500"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1.5">
                City / Studio Region
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1.5">
                Current Password (To Change)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Required only to change"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1.5">
                New Password (Optional)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-2.5">
              Style Preferences
            </label>
            <div className="flex flex-wrap gap-2">
              {STYLE_TAGS.map((tag) => {
                const active = styles.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleStyle(tag)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-purple-50/50 text-zinc-700 border-purple-200 hover:border-purple-400'
                    }`}
                  >
                    {active && <CheckCircle2 className="w-3.5 h-3.5 text-purple-300" />}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-zinc-950 text-white text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 transition shadow-md"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile to MongoDB
          </button>
        </form>
      </div>
    </div>
  );
}
