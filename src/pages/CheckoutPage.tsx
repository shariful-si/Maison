import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { recordUserOrder } from '../services/userService';

export function CheckoutPage() {
  const { bag, bagTotal, placeOrder, navigate, isDark, toggleTheme } = useStore();
  const { user, profile } = useAuth();

  const [name, setName] = useState(profile?.displayName || user?.displayName || '');
  const [ig, setIg] = useState('@');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [email, setEmail] = useState(profile?.email || user?.email || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [zone, setZone] = useState(
    profile?.zone?.toLowerCase().includes('outside') ? 'outside' : 'dhaka'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setName((prev) => prev || profile.displayName || '');
      setEmail((prev) => prev || profile.email || '');
      setPhone((prev) => prev || profile.phone || '');
      setAddress((prev) => prev || profile.address || '');
      if (profile.zone) {
        setZone(profile.zone.toLowerCase().includes('outside') ? 'outside' : 'dhaka');
      }
    } else if (user) {
      setName((prev) => prev || user.displayName || '');
      setEmail((prev) => prev || user.email || '');
    }
  }, [profile, user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting || bag.length === 0) return;
    if (ig.trim().length <= 1) {
      setErrorMsg('Please enter your Instagram username after @.');
      return;
    }
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const createdOrder = await placeOrder({
        name,
        ig: ig.trim(),
        phone,
        email,
        address,
        zone,
        userId: user?.uid,
      });
      if (user) {
        void recordUserOrder(user.uid, {
          ref: createdOrder.ref,
          userId: user.uid,
          items: createdOrder.items,
          total: createdOrder.total,
          status: createdOrder.status,
          zone: createdOrder.zone,
          address: address.trim(),
          phone: phone.trim(),
          createdAt: new Date().toISOString(),
        }).catch(() => {});
      }
      navigate({ page: 'order-pending' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to place your reservation.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <header className="sticky top-0 z-40 bg-light-surface/94 dark:bg-dark-surface/94 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 lg:px-16 h-[72px] md:h-20 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ page: 'bag' })}
            className="justify-self-start inline-flex items-center gap-1.5 font-body text-xs font-medium text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.4} />
            <span>
              Back<span className="hidden sm:inline"> to Bag</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            aria-label="Maison de L'Original Home"
            className="justify-self-center flex items-center justify-center min-w-0"
          >
            <img
              src="/assets/maison-wordmark.png"
              alt="Maison de L'Original"
              referrerPolicy="no-referrer"
              className="h-[21px] sm:h-[25px] w-auto max-w-[46vw] sm:max-w-none object-contain select-none dark:invert"
            />
          </button>
          <button
            type="button"
            aria-label="Toggle theme"
            onClick={toggleTheme}
            className="justify-self-end inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {isDark ? <Sun className="w-4 h-4" strokeWidth={1.4} /> : <Moon className="w-4 h-4" strokeWidth={1.4} />}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 md:px-12 py-12 md:py-16">
        <div className="flex flex-col gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant pb-8 mb-12">
          <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
            Private Reservation
          </span>
          <h1 className="font-display text-3xl md:text-[42px] font-semibold tracking-[-0.025em]">Checkout</h1>
          <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
            100% advance payment required. Our concierge confirms receipt privately via Instagram DM.
          </p>
        </div>

        {bag.length === 0 ? (
          <div className="border border-light-outline-variant dark:border-dark-outline-variant p-12 text-center flex flex-col items-center gap-6">
            <h2 className="font-headline text-2xl font-semibold tracking-[-0.02em]">
              Your bag is currently empty
            </h2>
            <button
              type="button"
              onClick={() => navigate({ page: 'home', anchor: 'collection' })}
              className="bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-9 py-3.5 font-body text-xs font-medium"
            >
              Explore the Collection
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-7 flex flex-col gap-6">
              {user ? (
                <div className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-4 py-3 flex items-center justify-between gap-3">
                  <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Signed in as <strong className="text-light-on-surface dark:text-dark-on-surface">{profile?.displayName || user.email}</strong> — order will be saved to your account.
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'account' })}
                    className="font-body text-xs font-medium underline shrink-0"
                  >
                    Account
                  </button>
                </div>
              ) : (
                <div className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-4 py-3 flex items-center justify-between gap-3">
                  <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Sign in with Google or Apple to save your details and track orders.
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'login', returnTo: 'checkout' })}
                    className="border border-light-primary dark:border-dark-primary px-3.5 py-1.5 font-body text-xs font-medium shrink-0 hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              )}

              <label className="flex flex-col gap-2">
                <span className="font-body text-xs font-semibold">First Name</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tariq"
                  className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-3 font-body text-sm focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
                <span className="font-body text-xs text-light-outline dark:text-dark-outline">
                  Used to address your handwritten thank you note
                </span>
              </label>

              <label className="flex flex-col gap-2">
                <span className="font-body text-xs font-semibold">
                  Instagram Handle (Mandatory)
                </span>
                <input
                  type="text"
                  required
                  pattern="^@.+"
                  title="Instagram handle must begin with @ (e.g. @tariq)"
                  value={ig}
                  onChange={(e) =>
                    setIg('@' + e.target.value.replace(/^@+/, '').replace(/\s+/g, ''))
                  }
                  placeholder="@yourhandle"
                  className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-3 font-body text-sm focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
                <span className="font-body text-xs text-light-outline dark:text-dark-outline">
                  Must begin with @ for Instagram DM confirmation
                </span>
              </label>

              <label className="flex flex-col gap-2">
                <span className="font-body text-xs font-semibold">Phone Number</span>
                <input
                  type="tel"
                  required
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 1XXX XXXXXX"
                  className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-3 font-body text-sm focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
                <span className="font-body text-xs text-light-outline dark:text-dark-outline">
                  Used strictly for courier delivery coordination
                </span>
              </label>

              <label className="flex flex-col gap-2">
                <span className="font-body text-xs font-semibold">Email Address</span>
                <input
                  type="email"
                  required
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-3 font-body text-sm focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <label className="flex flex-col gap-2">
                  <span className="font-body text-xs font-semibold">
                    Shipping Address
                  </span>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House, Road, Gulshan 2"
                    className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-3 font-body text-sm focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="font-body text-xs font-semibold">
                    Delivery Zone
                  </span>
                  <select
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-3 font-body text-sm focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                  >
                    <option value="dhaka">Dhaka (Complimentary)</option>
                    <option value="outside">Outside Dhaka (Complimentary)</option>
                  </select>
                </label>
              </div>

              <div className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 font-body text-xs leading-relaxed">
                100% Advance Payment Required via bKash, Nagad, or Bank Transfer. Cash on delivery
                is not offered to preserve exclusive courier handling.
              </div>

              {errorMsg && (
                <p className="font-body text-xs text-light-error dark:text-dark-error">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-8 py-4 font-body text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
              >
                {isSubmitting
                  ? 'Reserving Order...'
                  : `Place Order · ৳ ${bagTotal.toLocaleString('en-US')}`}
              </button>
            </div>

            <aside className="lg:col-span-5 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-7 flex flex-col gap-5">
              <h2 className="font-body text-xs font-semibold border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
                Order Summary
              </h2>

              <div className="flex flex-col gap-3 font-body text-xs">
                {bag.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 leading-relaxed">
                    <span>
                      {item.qty} × {item.name}
                      {item.isPreOrder ? ' (Pre-Order)' : ''}
                    </span>
                    <span className="tabular-nums shrink-0 font-semibold">
                      ৳ {(item.price * item.qty).toLocaleString('en-US')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 flex justify-between items-center">
                <span className="font-body text-xs font-semibold">
                  Total (100% Advance)
                </span>
                <span className="font-display text-2xl font-semibold tracking-[-0.02em] tabular-nums">
                  ৳ {bagTotal.toLocaleString('en-US')}
                </span>
              </div>

              <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 flex flex-col gap-2">
                <span className="font-body text-xs font-semibold">
                  Included With Your Order
                </span>
                <ul className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-col gap-1.5 pt-1 leading-relaxed">
                  <li>· Exclusive Maison de L&apos;Original handbag</li>
                  <li>· Hand poured wax sealed envelope</li>
                  <li>· Handwritten thank you note</li>
                  <li>· Membership and business card</li>
                  <li>· Complimentary delivery across Bangladesh</li>
                </ul>
              </div>
            </aside>
          </form>
        )}
      </main>
    </div>
  );
}
