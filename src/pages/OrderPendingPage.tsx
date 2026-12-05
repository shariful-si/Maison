import { Moon, Sun, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { useStore } from '../context/StoreContext';

export function OrderPendingPage() {
  const { lastOrder, subscribeClub, navigate, isDark, toggleTheme } = useStore();
  const [clubModalOpen, setClubModalOpen] = useState(true);
  const [clubEmail, setClubEmail] = useState(lastOrder?.email || '');
  const [clubSubscribed, setClubSubscribed] = useState(false);
  const [clubError, setClubError] = useState<string | null>(null);

  const orderRef = lastOrder?.ref || 'ORD-84920X';
  const orderTotal = lastOrder?.total ?? 0;

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setClubError(null);
    try {
      await subscribeClub(clubEmail);
      setClubSubscribed(true);
    } catch (err) {
      setClubError(err instanceof Error ? err.message : 'Unable to subscribe.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <header className="sticky top-0 z-40 bg-light-surface/94 dark:bg-dark-surface/94 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 lg:px-16 h-[72px] md:h-20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            aria-label="Maison de L'Original Home"
            className="flex items-center min-w-0"
          >
            <img
              src="/assets/maison-wordmark.png"
              alt="Maison de L'Original"
              referrerPolicy="no-referrer"
              className="h-[22px] sm:h-[26px] w-auto max-w-[54vw] sm:max-w-none object-contain select-none dark:invert"
            />
          </button>
          <button
            type="button"
            aria-label="Toggle theme"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {isDark ? <Sun className="w-4 h-4" strokeWidth={1.4} /> : <Moon className="w-4 h-4" strokeWidth={1.4} />}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-5 sm:px-8 md:px-12 py-12 md:py-16 flex flex-col gap-10">
        {!lastOrder ? (
          <div className="border border-light-outline-variant dark:border-dark-outline-variant p-8 md:p-12 text-center flex flex-col items-center gap-6">
            <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
              Reservation Status
            </span>
            <h1 className="font-display text-3xl font-semibold tracking-[-0.025em]">
              No active reservation found
            </h1>
            <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md leading-relaxed">
              Your recent order details appear here immediately after submitting checkout.
            </p>
            <button
              type="button"
              onClick={() => navigate({ page: 'home', anchor: 'collection' })}
              className="bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-8 py-3.5 font-body text-xs font-medium"
            >
              Explore the Collection
            </button>
          </div>
        ) : (
        <div className="border border-light-outline-variant dark:border-dark-outline-variant p-6 sm:p-8 md:p-10 flex flex-col gap-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-5">
            <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline whitespace-nowrap">
              Order Reserved
            </span>
            <span className="font-body text-xs font-semibold whitespace-nowrap">
              Pending Payment
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
              Order Reference
            </span>
            <h1 className="font-display text-3xl md:text-5xl font-semibold tabular-nums tracking-[-0.025em]">
              {orderRef}
            </h1>
          </div>

          <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 sm:p-6 flex flex-col gap-3 border border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-body text-xs font-semibold">
              100% Advance Payment Guidance
            </h2>
            <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              To finalize your reservation, please complete the 100% advance transfer of{' '}
              <strong className="tabular-nums text-light-on-surface dark:text-dark-on-surface font-semibold">
                ৳ {orderTotal.toLocaleString('en-US')}
              </strong>{' '}
              via bKash, Nagad, or Bank Transfer using your reference{' '}
              <strong className="tabular-nums text-light-on-surface dark:text-dark-on-surface font-semibold">
                {orderRef}
              </strong>
              .
            </p>
            <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              Message <strong>@maisondeloriginal</strong> on Instagram with your reference code to
              complete payment verification and receive your dispatch confirmation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setClubModalOpen(true)}
              className="bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-8 py-3.5 font-body text-xs font-medium"
            >
              Join the Maison Club
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="border border-light-outline-variant dark:border-dark-outline-variant px-8 py-3.5 font-body text-xs font-medium hover:border-light-primary dark:hover:border-dark-primary transition-colors"
            >
              Return to Maison
            </button>
          </div>
        </div>
        )}

        {lastOrder && clubModalOpen && (
          <div className="border border-light-primary dark:border-dark-primary bg-light-surface dark:bg-dark-surface p-6 sm:p-8 md:p-10 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline block mb-1.5">
                  Private Invitation
                </span>
                <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">
                  Join the Maison Club
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setClubModalOpen(false)}
                className="text-light-outline hover:text-light-primary dark:hover:text-dark-primary"
              >
                <X className="w-4 h-4" strokeWidth={1.4} />
              </button>
            </div>

            <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              Receive secret seasonal scent drops, rare batch releases, and private member
              privileges directly in your inbox.
            </p>

            <form onSubmit={(e) => void handleSubscribe(e)} className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                placeholder="you@domain.com"
                value={clubEmail}
                onChange={(e) => setClubEmail(e.target.value)}
                className="flex-1 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-3 font-body text-sm focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
              <button
                type="submit"
                className="bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-8 py-3 font-body text-xs font-medium"
              >
                Subscribe
              </button>
            </form>
            {clubError && (
              <p className="font-body text-xs text-light-error dark:text-dark-error">{clubError}</p>
            )}
            {clubSubscribed && (
              <p className="font-body text-xs text-light-on-surface dark:text-dark-on-surface">
                Welcome to the Maison Club. Your invitation is confirmed.
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
