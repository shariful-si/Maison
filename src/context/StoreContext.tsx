import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { FragranceCategory, FragranceProduct } from '../data/catalog';
import {
  addWishlistId,
  normalizeWishlistIds,
  removeWishlistId,
  resolveWishlistProducts,
  toggleWishlistId,
} from '../utils/wishlist';
import { auth } from '../lib/firebase';

export interface BagItem {
  id: string;
  productId: string;
  variationId: string;
  brand: string;
  name: string;
  spec: string;
  price: number;
  qty: number;
  isPreOrder: boolean;
  img: string;
}

export type OrderStatus = 'pending' | 'confirmed' | 'delivered';

export interface OrderItemRecord {
  id: string;
  productId: string;
  name: string;
  brand: string;
  spec: string;
  qty: number;
  price: number;
  basePrice?: number;
  isPreOrder: boolean;
  sourceWeb?: 'sundora' | 'perfumeshop' | 'fragrancebd';
  sourceName?: string;
  sourceUrl?: string;
}

export interface OrderRecord {
  ref: string;
  name: string;
  ig: string;
  phone?: string;
  email?: string;
  address?: string;
  items: string;
  lineItems?: OrderItemRecord[];
  total: number;
  zone: string;
  status: OrderStatus;
  priority: boolean;
  date: string;
  sourceWebs?: string[];
}

export type AppRoute =
  | { page: 'home'; anchor?: string }
  | { page: 'product'; id: string }
  | { page: 'wishlist' }
  | { page: 'bag' }
  | { page: 'checkout' }
  | { page: 'order-pending' }
  | { page: 'admin' }
  | { page: 'login'; returnTo?: string }
  | { page: 'account' };

const BAG_STORAGE_KEY = 'maison_bag_v2';
const WISHLIST_STORAGE_KEY = 'maison_wishlist_v1';
const LAST_ORDER_STORAGE_KEY = 'maison_last_order_v2';
const THEME_STORAGE_KEY = 'maison-theme';

function parseRouteFromLocation(): AppRoute {
  const pathname = window.location.pathname;
  const search = new URLSearchParams(window.location.search);
  const hash = window.location.hash.replace(/^#/, '');

  if (pathname.startsWith('/product')) {
    const slug = pathname.replace(/^\/product\/?/, '') || search.get('id') || '';
    return { page: 'product', id: decodeURIComponent(slug) };
  }
  if (pathname === '/wishlist') return { page: 'wishlist' };
  if (pathname === '/bag' || pathname === '/cart') return { page: 'bag' };
  if (pathname === '/checkout') return { page: 'checkout' };
  if (pathname === '/order-pending') return { page: 'order-pending' };
  if (pathname === '/admin') return { page: 'admin' };
  if (pathname === '/login' || pathname === '/signin') {
    const returnTo = search.get('returnTo') || undefined;
    return { page: 'login', returnTo };
  }
  if (pathname === '/account' || pathname === '/profile') return { page: 'account' };

  return { page: 'home', anchor: hash || undefined };
}

function buildPathForRoute(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return route.anchor ? `/#${route.anchor}` : '/';
    case 'product':
      return `/product/${encodeURIComponent(route.id)}`;
    case 'wishlist':
      return '/wishlist';
    case 'bag':
      return '/bag';
    case 'checkout':
      return '/checkout';
    case 'order-pending':
      return '/order-pending';
    case 'admin':
      return '/admin';
    case 'login':
      return route.returnTo ? `/login?returnTo=${encodeURIComponent(route.returnTo)}` : '/login';
    case 'account':
      return '/account';
  }
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  isDark: boolean;
  toggleTheme: () => void;
  products: FragranceProduct[];
  isLoadingCatalog: boolean;
  catalogError: string | null;
  reloadCatalog: () => Promise<void>;
  getProductById: (id: string) => FragranceProduct | undefined;
  bag: BagItem[];
  bagCount: number;
  bagTotal: number;
  addToBag: (item: BagItem) => void;
  updateBagQty: (id: string, delta: number) => void;
  removeBagItem: (id: string) => void;
  wishlistIds: string[];
  wishlistItems: FragranceProduct[];
  wishlistCount: number;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;
  addToWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  clearWishlist: () => void;
  lastOrder: OrderRecord | null;
  placeOrder: (input: {
    name: string;
    ig: string;
    phone: string;
    email: string;
    address: string;
    zone: string;
    userId?: string;
  }) => Promise<OrderRecord>;
  submitPreOrder: (input: {
    productId: string;
    variationLabel: string;
    instagram: string;
    email: string;
  }) => Promise<void>;
  subscribeClub: (email: string) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export type { FragranceCategory, FragranceProduct };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [products, setProducts] = useState<FragranceProduct[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [bag, setBag] = useState<BagItem[]>(() => {
    try {
      const raw = localStorage.getItem(BAG_STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (raw !== null) {
        return normalizeWishlistIds(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(LAST_ORDER_STORAGE_KEY) || 'null');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore
    }
  }, [bag]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const reloadCatalog = useCallback(async () => {
    setIsLoadingCatalog(true);
    setCatalogError(null);
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch('/api/products', {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          throw new Error('Unable to load the fragrance collection.');
        }
        const data = (await res.json()) as { products?: FragranceProduct[] };
        if (!Array.isArray(data.products)) {
          throw new Error('Unable to load the fragrance collection.');
        }
        setProducts(data.products);
        setIsLoadingCatalog(false);
        return;
      } catch (err) {
        lastError =
          err instanceof Error ? err : new Error('Unable to load the fragrance collection.');
        if (attempt === 0) {
          await new Promise((resolve) => window.setTimeout(resolve, 450));
        }
      }
    }

    setCatalogError(lastError?.message || 'Unable to load the fragrance collection.');
    setIsLoadingCatalog(false);
  }, []);

  useEffect(() => {
    void reloadCatalog();
  }, [reloadCatalog]);

  const navigate = useCallback((next: AppRoute) => {
    const path = buildPathForRoute(next);
    if (window.location.pathname + window.location.search + window.location.hash !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(next);
    if (next.page === 'home' && next.anchor) {
      window.setTimeout(() => {
        const el = document.getElementById(next.anchor!);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  const getProductById = useCallback(
    (id: string) => {
      if (!products.length) return undefined;
      return products.find((p) => p.id === id) || products.find((p) => p.id.includes(id));
    },
    [products]
  );

  const addToBag = useCallback((item: BagItem) => {
    setBag((prev) => {
      const existing = prev.find((p) => p.id === item.id);
      if (existing) {
        return prev.map((p) => (p.id === item.id ? { ...p, qty: p.qty + item.qty } : p));
      }
      return [...prev, item];
    });
  }, []);

  const updateBagQty = useCallback((id: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  }, []);

  const removeBagItem = useCallback((id: string) => {
    setBag((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const bagCount = useMemo(() => bag.reduce((sum, item) => sum + item.qty, 0), [bag]);
  const bagTotal = useMemo(
    () => bag.reduce((sum, item) => sum + item.price * item.qty, 0),
    [bag]
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) => toggleWishlistId(prev, productId));
  }, []);

  const addToWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) => addWishlistId(prev, productId));
  }, []);

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) => removeWishlistId(prev, productId));
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlistIds([]);
  }, []);

  const wishlistItems = useMemo(
    () => resolveWishlistProducts(wishlistIds, products),
    [wishlistIds, products]
  );

  const wishlistCount = isLoadingCatalog ? wishlistIds.length : wishlistItems.length;

  const placeOrder = useCallback(
    async (input: {
      name: string;
      ig: string;
      phone: string;
      email: string;
      address: string;
      zone: string;
      userId?: string;
    }) => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (auth.currentUser) {
        try {
          const token = await auth.currentUser.getIdToken();
          headers.Authorization = `Bearer ${token}`;
        } catch {
          // fall back to unauthenticated checkout
        }
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...input,
          items: bag.map((b) => ({
            productId: b.productId,
            variationId: b.variationId,
            qty: b.qty,
          })),
        }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Could not place reservation.');
      }
      setLastOrder(data.order);
      try {
        localStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(data.order));
      } catch {
        // ignore
      }
      setBag([]);
      return data.order;
    },
    [bag]
  );

  const submitPreOrder = useCallback(
    async (input: {
      productId: string;
      variationLabel: string;
      instagram: string;
      email: string;
    }) => {
      const res = await fetch('/api/preorders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error || 'Could not submit reservation.');
      }
    },
    []
  );

  const subscribeClub = useCallback(async (email: string) => {
    const res = await fetch('/api/club', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error || 'Subscription failed.');
    }
  }, []);

  const value: StoreContextValue = {
    route,
    navigate,
    isDark,
    toggleTheme,
    products,
    isLoadingCatalog,
    catalogError,
    reloadCatalog,
    getProductById,
    bag,
    bagCount,
    bagTotal,
    addToBag,
    updateBagQty,
    removeBagItem,
    wishlistIds,
    wishlistItems,
    wishlistCount,
    isInWishlist,
    toggleWishlist,
    addToWishlist,
    removeFromWishlist,
    clearWishlist,
    lastOrder,
    placeOrder,
    submitPreOrder,
    subscribeClub,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
