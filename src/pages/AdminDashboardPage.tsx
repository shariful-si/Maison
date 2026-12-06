import { Globe, Lock, Moon, RefreshCw, Sun } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { OrderRecord, OrderStatus, useStore } from '../context/StoreContext';

const STATUS_FILTERS: Array<'all' | OrderStatus> = ['all', 'pending', 'confirmed', 'delivered'];
const SOURCE_FILTERS = ['all', 'Sundora', 'Perfume Shop BD', 'FragranceBD'] as const;
type SourceFilter = (typeof SOURCE_FILTERS)[number];
const ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'delivered'];

const SOURCE_DOMAINS: Record<string, string> = {
  Sundora: 'sundora.com.bd',
  'Perfume Shop BD': 'perfumeshop.com.bd',
  FragranceBD: 'fragrancebd.com',
};

function getOrderWebSources(order: OrderRecord): string[] {
  if (order.sourceWebs && order.sourceWebs.length > 0) {
    return order.sourceWebs;
  }
  const fromItems = Array.from(
    new Set((order.lineItems || []).map((li) => li.sourceName).filter(Boolean) as string[])
  );
  return fromItems.length > 0 ? fromItems : ['Sundora'];
}

interface AdminOverview {
  orders: OrderRecord[];
  usersCount?: number;
  users?: Array<{
    id: string;
    email: string;
    displayName: string;
    provider?: string;
    phone?: string;
    zone?: string;
    createdAt?: number;
    lastLoginAt?: number;
  }>;
  preOrdersCount: number;
  clubCount: number;
  catalogCount: number;
  inStockCount?: number;
  multiSourceCount?: number;
  ordersBySource?: Record<string, number>;
  sources?: Array<{ name: string; url?: string; active: boolean }>;
  lastSyncedAt: number | null;
  telemetry: {
    revenue: number;
    supplierCost: number;
    packaging: number;
    deliveryCost: number;
    netProfit: number;
    margin: number;
  };
}

function formatBDT(amount: number): string {
  const str = Math.round(amount).toString();
  if (str.length <= 3) return `৳ ${str}`;
  const lastThree = str.slice(-3);
  const rest = str.slice(0, -3);
  const formattedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `৳ ${formattedRest},${lastThree}`;
}

export function AdminDashboardPage() {
  const { navigate, isDark, toggleTheme, reloadCatalog } = useStore();

  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'env' | 'claimed'>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [isRefreshingCatalog, setIsRefreshingCatalog] = useState(false);

  const [activeStatus, setActiveStatus] = useState<'all' | OrderStatus>('all');
  const [activeSource, setActiveSource] = useState<SourceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((data: { mode?: 'unclaimed' | 'env' | 'claimed' }) => {
        if (!active) return;
        setAuthMode(data.mode || 'claimed');
      })
      .catch(() => {
        if (active) setAuthMode('claimed');
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchOverview = useCallback(async (authToken: string) => {
    setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        return;
      }
      if (!res.ok) throw new Error('Unable to load atelier overview.');
      const data = (await res.json()) as AdminOverview;
      setOverview(data);
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void fetchOverview(token);
    }
  }, [token, fetchOverview]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'unclaimed' ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Authentication failed.');
      }
      setPasscodeInput('');
      setToken(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSetOrderStatus = async (ref: string, status: OrderStatus) => {
    if (!token) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(ref)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchOverview(token);
    }
  };

  const handleRefreshCatalog = async () => {
    if (!token || isRefreshingCatalog) return;
    setIsRefreshingCatalog(true);
    try {
      const res = await fetch('/api/admin/sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await Promise.all([fetchOverview(token), reloadCatalog()]);
      }
    } finally {
      setIsRefreshingCatalog(false);
    }
  };

  const filteredOrders = useMemo(() => {
    const orders = overview?.orders || [];
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const orderWebs = getOrderWebSources(o);
      const matchesStatus = activeStatus === 'all' || o.status === activeStatus;
      const matchesSource = activeSource === 'all' || orderWebs.includes(activeSource);
      const matchesQuery =
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.ig.toLowerCase().includes(q) ||
        o.ref.toLowerCase().includes(q) ||
        o.items.toLowerCase().includes(q) ||
        orderWebs.some((w) => w.toLowerCase().includes(q));
      return matchesStatus && matchesSource && matchesQuery;
    });
  }, [overview, activeStatus, activeSource, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <header className="sticky top-0 z-40 bg-light-surface/94 dark:bg-dark-surface/94 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 lg:px-16 h-[72px] md:h-20 flex items-center justify-between gap-3">
          <div className="flex flex-col min-w-0">
            <img
              src="/assets/maison-wordmark.png"
              alt="Maison de L'Original"
              referrerPolicy="no-referrer"
              className="h-[20px] sm:h-[23px] w-auto self-start object-contain select-none dark:invert"
            />
            <span className="hidden sm:block font-body text-[11px] text-light-outline dark:text-dark-outline truncate pt-1">
              Atelier Portal · maisondeloriginal@gmail.com
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 border border-light-outline-variant dark:border-dark-outline-variant"
            >
              {isDark ? <Sun className="w-4 h-4" strokeWidth={1.4} /> : <Moon className="w-4 h-4" strokeWidth={1.4} />}
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="border border-light-outline-variant dark:border-dark-outline-variant px-3.5 sm:px-4 py-2 sm:py-2.5 font-body text-xs font-medium hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap"
            >
              <span className="sm:hidden">Storefront</span>
              <span className="hidden sm:inline">View Storefront</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 md:px-12 py-12 flex flex-col gap-10">
        {!token ? (
          <div className="max-w-md w-full mx-auto my-12 border border-light-outline-variant dark:border-dark-outline-variant p-8 md:p-10 flex flex-col gap-6">
            <div className="flex items-center gap-2.5 text-light-outline dark:text-dark-outline">
              <Lock className="w-4 h-4" strokeWidth={1.4} />
              <span className="font-body text-xs font-medium">
                {authMode === 'unclaimed' ? 'First-Run Setup' : 'Atelier Access'}
              </span>
            </div>

            <h1 className="font-display text-3xl font-semibold tracking-[-0.025em]">
              {authMode === 'unclaimed' ? 'Claim Atelier Passcode' : 'Sign In to Atelier'}
            </h1>

            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {authMode === 'unclaimed'
                ? 'Choose a private passcode (at least 6 characters) to protect the Atelier orders and inventory portal.'
                : 'Enter your Atelier passcode to manage reservations, margins, and inventory.'}
            </p>

            <form onSubmit={(e) => void handleAuthSubmit(e)} className="flex flex-col gap-4">
              <input
                type="password"
                required
                minLength={authMode === 'unclaimed' ? 6 : 1}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder={authMode === 'unclaimed' ? 'Create passcode (min 6 chars)' : 'Enter passcode'}
                className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-4 py-3 font-body text-sm focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
              {authError && (
                <p className="font-body text-xs text-light-error dark:text-dark-error">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting || authMode === 'loading'}
                className="w-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary py-3.5 font-body text-xs font-medium"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : authMode === 'unclaimed'
                    ? 'Set Passcode & Enter'
                    : 'Enter Atelier'}
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Atelier Performance & Telemetry */}
            <section className="flex flex-col gap-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline block mb-1.5">
                    Atelier Performance
                  </span>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-[-0.025em]">
                    Orders &amp; Margin Overview
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <span className="font-body text-xs text-light-outline dark:text-dark-outline tabular-nums">
                    {overview ? `${overview.catalogCount} fragrances cataloged` : 'Loading catalog...'}
                    {overview?.lastSyncedAt
                      ? ` · Updated ${new Date(overview.lastSyncedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ''}
                  </span>
                  <button
                    type="button"
                    disabled={isRefreshingCatalog}
                    onClick={() => void handleRefreshCatalog()}
                    className="inline-flex items-center gap-2 border border-light-primary dark:border-dark-primary px-4 py-2 font-body text-xs font-medium hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isRefreshingCatalog ? 'animate-spin' : ''}`}
                      strokeWidth={1.4}
                    />
                    <span>{isRefreshingCatalog ? 'Refreshing...' : 'Refresh Inventory'}</span>
                  </button>
                </div>
              </div>

              {loadingOverview && !overview ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 animate-pulse">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-24 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low"
                    />
                  ))}
                </div>
              ) : (
                overview && (
                  <>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div className="border border-light-outline-variant dark:border-dark-outline-variant p-5 bg-light-surface-container-low dark:bg-dark-surface-container-low">
                      <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                        Revenue
                      </span>
                      <p className="font-display text-xl font-semibold tracking-[-0.02em] tabular-nums pt-2">
                        {formatBDT(overview.telemetry.revenue)}
                      </p>
                    </div>
                    <div className="border border-light-outline-variant dark:border-dark-outline-variant p-5 bg-light-surface-container-low dark:bg-dark-surface-container-low">
                      <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                        Product Cost
                      </span>
                      <p className="font-display text-xl font-semibold tracking-[-0.02em] tabular-nums pt-2">
                        {formatBDT(overview.telemetry.supplierCost)}
                      </p>
                    </div>
                    <div className="border border-light-outline-variant dark:border-dark-outline-variant p-5 bg-light-surface-container-low dark:bg-dark-surface-container-low">
                      <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                        Packaging
                      </span>
                      <p className="font-display text-xl font-semibold tracking-[-0.02em] tabular-nums pt-2">
                        ৳ {overview.telemetry.packaging.toLocaleString('en-US')}
                      </p>
                    </div>
                    <div className="border border-light-outline-variant dark:border-dark-outline-variant p-5 bg-light-surface-container-low dark:bg-dark-surface-container-low">
                      <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                        Delivery Cost
                      </span>
                      <p className="font-display text-xl font-semibold tracking-[-0.02em] tabular-nums pt-2">
                        ৳ {overview.telemetry.deliveryCost.toLocaleString('en-US')}
                      </p>
                    </div>
                    <div className="border border-light-primary dark:border-dark-primary p-5 bg-light-surface dark:bg-dark-surface">
                      <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                        Net Profit
                      </span>
                      <p className="font-display text-xl font-semibold tracking-[-0.02em] tabular-nums pt-2">
                        {formatBDT(overview.telemetry.netProfit)}
                      </p>
                    </div>
                    <div className="border border-light-primary dark:border-dark-primary p-5 bg-light-surface dark:bg-dark-surface">
                      <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                        Margin
                      </span>
                      <p className="font-display text-xl font-semibold tracking-[-0.02em] tabular-nums pt-2">
                        {overview.telemetry.margin}%
                      </p>
                    </div>
                  </div>

                  {/* Multi-Source Inventory Engine Status (Full Width) */}
                  <div className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-4 text-xs">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-2.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 sm:mt-0 shrink-0" />
                        <div>
                          <p className="font-headline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                            Multi-Source Engine Active · {overview.sources?.length || 3} Connected Webs
                          </p>
                          <p className="text-[11px] text-light-outline dark:text-dark-outline">
                            Web A (sundora.com.bd) + Web B (perfumeshop.com.bd) + Web C (fragrancebd.com) · Auto stock recovery &amp; lowest base price (+19% markup)
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px]">
                        <span className="px-2.5 py-1 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-medium tabular-nums">
                          {overview.inStockCount ?? overview.catalogCount} In Stock
                        </span>
                        <span className="px-2.5 py-1 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-medium tabular-nums">
                          {overview.multiSourceCount ?? 0} Cross-Sourced
                        </span>
                      </div>
                    </div>

                    {/* Connected Sources & Orders Received Breakdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                      {(
                        overview.sources || [
                          { name: 'Sundora', url: 'https://sundora.com.bd', active: true },
                          { name: 'Perfume Shop BD', url: 'https://perfumeshop.com.bd', active: true },
                          { name: 'FragranceBD', url: 'https://fragrancebd.com', active: true },
                        ]
                      ).map((src) => {
                        const orderCount = overview.ordersBySource?.[src.name] ?? 0;
                        return (
                          <div
                            key={src.name}
                            className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-3.5 py-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-headline text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                                {src.name}
                              </p>
                              <p className="font-body text-[10px] text-light-outline dark:text-dark-outline truncate">
                                {src.url?.replace(/^https?:\/\//, '')}
                              </p>
                            </div>
                            <span className="font-body text-[11px] font-medium tabular-nums px-2 py-0.5 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low shrink-0">
                              {orderCount} {orderCount === 1 ? 'order' : 'orders'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
                )
              )}
            </section>

            {/* Order Management */}
            <section className="flex flex-col gap-6">
              <div className="flex flex-col gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {STATUS_FILTERS.map((st) => {
                      const active = activeStatus === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setActiveStatus(st)}
                          className={`border px-4 py-2 font-body text-xs font-medium capitalize whitespace-nowrap ${
                            active
                              ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                              : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, @instagram, ORD ref, or web..."
                    className="w-full md:w-80 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-2 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-body text-[11px] uppercase tracking-wider text-light-outline dark:text-dark-outline mr-1">
                    Source Web:
                  </span>
                  {SOURCE_FILTERS.map((src) => {
                    const active = activeSource === src;
                    return (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setActiveSource(src)}
                        className={`border px-3 py-1 font-body text-[11px] font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                            : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary'
                        }`}
                      >
                        {src === 'all' ? 'All Webs' : src}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                {filteredOrders.length === 0 ? (
                  <div className="border border-light-outline-variant dark:border-dark-outline-variant p-10 text-center font-body text-xs text-light-outline dark:text-dark-outline">
                    No orders match the current filter.
                  </div>
                ) : (
                  filteredOrders.map((o) => {
                    const orderWebs = getOrderWebSources(o);
                    return (
                    <article
                      key={o.ref}
                      className="border border-light-outline-variant dark:border-dark-outline-variant p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 bg-light-surface dark:bg-dark-surface"
                    >
                      <div className="flex flex-col gap-2.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                          <span className="font-body text-xs font-semibold tabular-nums">
                            {o.ref}
                          </span>
                          <span className="font-body text-xs text-light-outline dark:text-dark-outline">
                            {o.date} · {o.zone}
                          </span>
                          {o.priority && (
                            <span className="bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-2.5 py-0.5 font-body text-[10px] font-medium">
                              Priority
                            </span>
                          )}
                        </div>
                        <p className="font-headline text-lg font-semibold tracking-[-0.015em]">
                          {o.name}{' '}
                          <span className="font-body text-xs font-normal text-light-outline dark:text-dark-outline">
                            {o.ig}
                          </span>
                        </p>

                        {/* Webs Order Received From */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 font-body text-[11px] font-medium text-light-outline dark:text-dark-outline">
                            <Globe className="w-3 h-3" />
                            Order Web{orderWebs.length > 1 ? 's' : ''}:
                          </span>
                          {orderWebs.map((webName) => (
                            <span
                              key={webName}
                              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 border border-light-primary/30 dark:border-dark-primary/30 bg-light-surface-container-low dark:bg-dark-surface-container-low font-body text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface"
                            >
                              <span>{webName}</span>
                              {SOURCE_DOMAINS[webName] && (
                                <span className="text-[10px] text-light-outline dark:text-dark-outline">
                                  ({SOURCE_DOMAINS[webName]})
                                </span>
                              )}
                            </span>
                          ))}
                        </div>

                        {/* Item Breakdown with Per-Item Web Source */}
                        {o.lineItems && o.lineItems.length > 0 ? (
                          <div className="flex flex-col gap-1 pt-0.5">
                            {o.lineItems.map((li) => (
                              <div
                                key={li.id}
                                className="flex flex-wrap items-center gap-2 font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant"
                              >
                                <span>
                                  {li.qty}× <strong className="font-medium text-light-on-surface dark:text-dark-on-surface">{li.name}</strong>
                                  {li.spec ? ` (${li.spec})` : ''}
                                  {li.isPreOrder ? ' · Pre Order' : ''}
                                </span>
                                {li.sourceName && (
                                  <span className="text-[10px] px-1.5 py-0.5 border border-light-outline-variant dark:border-dark-outline-variant text-light-outline dark:text-dark-outline">
                                    via {li.sourceName}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant break-words">
                            {o.items}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-5">
                        <span className="font-display text-lg font-semibold tabular-nums">
                          ৳ {o.total.toLocaleString('en-US')}
                        </span>
                        <div className="flex items-center border border-light-outline-variant dark:border-dark-outline-variant">
                          {ORDER_STATUSES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => void handleSetOrderStatus(o.ref, st)}
                              className={`px-3 py-1.5 font-body text-xs font-medium capitalize ${
                                o.status === st
                                  ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                                  : 'text-light-outline hover:text-light-primary dark:hover:text-dark-primary'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    </article>
                    );
                  })
                )}
              </div>
            </section>

            {/* Registered Clients & Login Activity */}
            <section className="flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-headline text-xl font-semibold tracking-[-0.02em]">
                  Client Accounts ({overview?.usersCount ?? overview?.users?.length ?? 0})
                </h2>
                <span className="font-body text-xs text-light-outline dark:text-dark-outline">
                  Synced from Google, Apple &amp; Email logins
                </span>
              </div>
              {!overview?.users || overview.users.length === 0 ? (
                <div className="border border-light-outline-variant dark:border-dark-outline-variant p-8 text-center font-body text-xs text-light-outline dark:text-dark-outline">
                  No registered client logins recorded yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {overview.users.map((u) => (
                    <article
                      key={u.id}
                      className="border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-5 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-headline text-sm font-semibold truncate">
                          {u.displayName || 'Client'}
                        </span>
                        <span className="border border-light-outline-variant dark:border-dark-outline-variant px-2 py-0.5 font-body text-[10px] uppercase tracking-wider text-light-outline dark:text-dark-outline shrink-0">
                          {u.provider === 'apple.com'
                            ? 'Apple'
                            : u.provider === 'google.com'
                              ? 'Google'
                              : 'Email'}
                        </span>
                      </div>
                      <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {u.email}
                      </span>
                      {u.phone && (
                        <span className="font-body text-[11px] text-light-outline dark:text-dark-outline">
                          {u.phone} {u.zone ? `· ${u.zone}` : ''}
                        </span>
                      )}
                      {u.lastLoginAt && (
                        <span className="font-body text-[11px] text-light-outline dark:text-dark-outline">
                          Last active: {new Date(u.lastLoginAt).toLocaleDateString()}
                        </span>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
