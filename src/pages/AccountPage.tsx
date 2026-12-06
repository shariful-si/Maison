import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle,
  Heart,
  LogOut,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { fetchUserOrders } from '../services/userService';
import { UserOrderRecord } from '../types/user';

export function AccountPage() {
  const { navigate, wishlistItems, addToBag } = useStore();
  const { user, profile, logout, updateProfileData, isLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'wishlist'>('profile');
  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [zone, setZone] = useState(profile?.zone || 'Inside Dhaka');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [orders, setOrders] = useState<UserOrderRecord[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  // Sync state if profile changes
  useEffect(() => {
    if (profile) {
      if (profile.displayName) setDisplayName(profile.displayName);
      if (profile.phone) setPhone(profile.phone);
      if (profile.address) setAddress(profile.address);
      if (profile.zone) setZone(profile.zone);
    } else if (user) {
      if (user.displayName) setDisplayName(user.displayName);
    }
  }, [profile, user]);

  // Load user orders from Firestore & backend
  useEffect(() => {
    if (!user) return;
    let isMounted = true;
    setIsLoadingOrders(true);

    async function loadOrders() {
      try {
        const firestoreOrders = await fetchUserOrders(user!.uid);
        let combined = firestoreOrders;

        // Also fetch from backend store
        try {
          const idToken = await user!.getIdToken();
          const res = await fetch(`/api/user/orders/${encodeURIComponent(user!.uid)}`, {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          if (res.ok) {
            const data = (await res.json()) as { orders?: UserOrderRecord[] };
            if (Array.isArray(data.orders)) {
              const refs = new Set(firestoreOrders.map((o) => o.ref));
              for (const be of data.orders) {
                if (!refs.has(be.ref)) {
                  combined.push(be);
                }
              }
            }
          }
        } catch {
          // non-fatal
        }

        if (isMounted) {
          setOrders(combined);
        }
      } catch (err) {
        console.warn('Could not load user orders:', err);
      } finally {
        if (isMounted) setIsLoadingOrders(false);
      }
    }

    void loadOrders();
    return () => {
      isMounted = false;
    };
  }, [user]);

  // If user logged out, redirect
  if (!user) {
    return (
      <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-light-outline-variant dark:border-dark-outline-variant p-8 text-center space-y-6">
          <p className="font-headline text-xl font-semibold">Please sign in to view your Maison account.</p>
          <button
            type="button"
            onClick={() => navigate({ page: 'login' })}
            className="w-full border border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary py-3 font-body text-xs font-medium tracking-[0.04em] uppercase"
          >
            Sign In to Your Account
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      await updateProfileData({
        displayName: displayName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        zone,
      });

      // Also sync to backend store
      try {
        const idToken = await user.getIdToken();
        await fetch('/api/user/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            displayName: displayName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            zone,
            provider: profile?.provider || 'password',
          }),
        });
      } catch {
        // non-fatal
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch {
      // error handled in auth context
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate({ page: 'home' });
  };

  const initials = displayName
    ? displayName
        .split(' ')
        .map((s) => s[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'M';

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col justify-between">
      {/* Top Header */}
      <header className="border-b border-light-outline-variant dark:border-dark-outline-variant px-6 sm:px-12 py-5 grid grid-cols-[1fr_auto_1fr] items-center">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="justify-self-start flex items-center gap-2 font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Boutique Collection</span>
          <span className="sm:hidden">Shop</span>
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          aria-label="Maison de L'Original Home"
          className="justify-self-center flex items-center justify-center"
        >
          <img
            src="/assets/maison-wordmark.png"
            alt="Maison de L'Original"
            referrerPolicy="no-referrer"
            className="h-[21px] sm:h-[24px] w-auto object-contain select-none dark:invert"
          />
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="justify-self-end flex items-center gap-1.5 font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline hover:text-red-600 dark:hover:text-red-400 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-10">
        {/* Profile Card Banner */}
        <div className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary flex items-center justify-center font-display font-semibold text-xl tracking-tight flex-shrink-0">
              {initials}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight">
                  {displayName || 'Maison Client'}
                </h1>
                <span className="border border-light-outline-variant dark:border-dark-outline-variant px-2.5 py-0.5 text-[10px] font-medium tracking-widest uppercase text-light-outline dark:text-dark-outline">
                  {profile?.provider === 'apple.com'
                    ? 'Apple ID'
                    : profile?.provider === 'google.com'
                      ? 'Google Account'
                      : 'Private Member'}
                </span>
              </div>
              <p className="font-body text-xs text-light-outline dark:text-dark-outline">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-950/20 px-3.5 py-1.5 border border-emerald-500/30 text-xs font-body">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>Authenticated Client</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-light-outline-variant dark:border-dark-outline-variant">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-3 px-6 font-body text-xs font-medium tracking-wide uppercase transition-colors border-b-2 -mb-[1px] flex items-center gap-2 ${
              activeTab === 'profile'
                ? 'border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-semibold'
                : 'border-transparent text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" /> Client Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`py-3 px-6 font-body text-xs font-medium tracking-wide uppercase transition-colors border-b-2 -mb-[1px] flex items-center gap-2 ${
              activeTab === 'orders'
                ? 'border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-semibold'
                : 'border-transparent text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Package className="w-3.5 h-3.5" /> Reservations ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wishlist')}
            className={`py-3 px-6 font-body text-xs font-medium tracking-wide uppercase transition-colors border-b-2 -mb-[1px] flex items-center gap-2 ${
              activeTab === 'wishlist'
                ? 'border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-semibold'
                : 'border-transparent text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Heart className="w-3.5 h-3.5" /> Wishlist ({wishlistItems.length})
          </button>
        </div>

        {/* Tab 1: Profile & Shipping Details */}
        {activeTab === 'profile' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-6 sm:p-10 space-y-6"
          >
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold tracking-tight">Atelier Delivery & Profile Details</h2>
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                These details will automatically pre-fill your checkout for seamless one-click bespoke reservations.
              </p>
            </div>

            {saveSuccess && (
              <div className="border border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 p-3.5 text-xs font-body flex items-center gap-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>Your profile details have been securely updated.</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="block font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Tariq Rahman"
                    className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-4 py-2.5 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email || ''}
                    className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-4 py-2.5 font-body text-xs opacity-75 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="block font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline">
                    Contact Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 1711 000000"
                      className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest pl-10 pr-4 py-2.5 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline">
                    Preferred Delivery Zone
                  </label>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-4 py-2.5 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                  >
                    <option value="Inside Dhaka">Inside Dhaka (White Glove Same-Day / 24h)</option>
                    <option value="Outside Dhaka">Outside Dhaka (Rapid Insured Shipping)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline">
                  Default Shipping Address
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3.5 top-3 text-light-outline dark:text-dark-outline" />
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Road / House / Apartment details in Dhaka or nationwide"
                    className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest pl-10 pr-4 py-2.5 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none resize-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSaving || isLoading}
                className="border border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-8 py-3 font-body text-xs font-medium tracking-[0.04em] uppercase hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
            </form>
          </motion.div>
        )}

        {/* Tab 2: Reservations & Order History */}
        {activeTab === 'orders' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {isLoadingOrders ? (
              <div className="p-12 text-center text-xs font-body text-light-outline dark:text-dark-outline">
                Loading your reservations...
              </div>
            ) : orders.length === 0 ? (
              <div className="border border-light-outline-variant dark:border-dark-outline-variant p-12 text-center space-y-4">
                <Package className="w-10 h-10 mx-auto text-light-outline dark:text-dark-outline stroke-[1.2]" />
                <h3 className="font-display text-lg font-semibold">No reservations placed yet</h3>
                <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm mx-auto">
                  Your authentic fragrance orders and presentation details will appear here once placed.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="border border-light-primary dark:border-dark-primary px-6 py-2.5 font-body text-xs uppercase tracking-wide"
                >
                  Explore Collection
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((ord) => (
                  <div
                    key={ord.ref}
                    className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-xs tracking-wider uppercase text-light-on-surface dark:text-dark-on-surface">
                          {ord.ref}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            ord.status === 'delivered'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                              : ord.status === 'confirmed'
                                ? 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/30'
                                : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </div>
                      <p className="font-body text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                        {ord.items}
                      </p>
                      <p className="font-body text-[11px] text-light-outline dark:text-dark-outline">
                        {ord.zone || 'Inside Dhaka'} · {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : 'Recent'}
                      </p>
                    </div>

                    <div className="text-right sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-light-outline-variant dark:border-dark-outline-variant flex sm:flex-col justify-between sm:justify-center items-center sm:items-end">
                      <span className="font-body text-xs text-light-outline dark:text-dark-outline sm:hidden">Total</span>
                      <span className="font-headline text-base sm:text-lg font-semibold tabular-nums">
                        ৳ {ord.total.toLocaleString('en-US')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Tab 3: Wishlist */}
        {activeTab === 'wishlist' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {wishlistItems.length === 0 ? (
              <div className="border border-light-outline-variant dark:border-dark-outline-variant p-12 text-center space-y-4">
                <Heart className="w-10 h-10 mx-auto text-light-outline dark:text-dark-outline stroke-[1.2]" />
                <h3 className="font-display text-lg font-semibold">Your wishlist is currently empty</h3>
                <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm mx-auto">
                  Save your desired fragrances by clicking the heart icon on any bottle across the boutique.
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'home' })}
                  className="border border-light-primary dark:border-dark-primary px-6 py-2.5 font-body text-xs uppercase tracking-wide"
                >
                  Discover Fragrances
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {wishlistItems.map((p) => (
                  <div
                    key={p.id}
                    className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-20 bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-center p-2">
                        <img src={p.img} alt={p.name} className="w-full h-full object-contain" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-light-outline dark:text-dark-outline">
                          {p.brand}
                        </span>
                        <h4 className="font-headline text-sm font-semibold leading-tight line-clamp-1">{p.name}</h4>
                        <p className="font-body text-xs font-semibold tabular-nums">৳ {p.price.toLocaleString('en-US')}</p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'product', id: p.id })}
                        className="flex-1 border border-light-outline-variant dark:border-dark-outline-variant py-2 font-body text-xs uppercase hover:border-light-primary dark:hover:border-dark-primary"
                      >
                        View Bottle
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const v = p.variations?.[0];
                          addToBag({
                            id: `${p.id}-${v?.id || 'default'}`,
                            productId: p.id,
                            variationId: v?.id || 'default',
                            brand: p.brand,
                            name: p.name,
                            spec: v?.label || p.concentration,
                            price: p.price,
                            qty: 1,
                            isPreOrder: !p.available,
                            img: p.img,
                          });
                        }}
                        className="border border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-3 py-2 font-body text-xs uppercase"
                      >
                        Add to Bag
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-6 font-body text-[11px] text-light-outline dark:text-dark-outline border-t border-light-outline-variant dark:border-dark-outline-variant">
        Maison de L&apos;Original Client Atelier · Confidential and Encrypted
      </footer>
    </div>
  );
}
