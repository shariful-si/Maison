import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SEED_CATALOG } from './seedCatalog';

export type FragranceCategory = 'men' | 'women' | 'unisex' | 'niche';
export type OrderStatus = 'pending' | 'confirmed' | 'delivered';

export type SourceWebKey = 'sundora' | 'perfumeshop' | 'fragrancebd';

export interface ServerVariation {
  id: string;
  label: string;
  price: number;
  basePrice: number;
  available: boolean;
  note: string;
  sourceWeb?: SourceWebKey;
  sourceName?: string;
  sourceUrl?: string;
}

export interface ServerProduct {
  id: string;
  handle: string;
  brand: string;
  name: string;
  concentration: string;
  category: FragranceCategory;
  price: number;
  basePrice: number;
  available: boolean;
  img: string;
  images: string[];
  desc: string;
  top: string;
  heart: string;
  base: string;
  longevity: string;
  sillage: string;
  seasonHint: 'winter' | 'summer' | 'all';
  popularityRank: number;
  variations: ServerVariation[];
  sourceWeb?: SourceWebKey;
  sourceName?: string;
  sourceUrl?: string;
}

export interface PublicVariation {
  id: string;
  label: string;
  price: number;
  available: boolean;
  note: string;
}

export interface PublicProduct {
  id: string;
  brand: string;
  name: string;
  concentration: string;
  category: FragranceCategory;
  price: number;
  available: boolean;
  img: string;
  images: string[];
  desc: string;
  top: string;
  heart: string;
  base: string;
  longevity: string;
  sillage: string;
  seasonHint: 'winter' | 'summer' | 'all';
  popularityRank: number;
  variations: PublicVariation[];
}

export interface OrderItemInput {
  id: string;
  productId: string;
  name: string;
  brand: string;
  spec: string;
  qty: number;
  price: number;
  basePrice?: number;
  isPreOrder: boolean;
  sourceWeb?: SourceWebKey;
  sourceName?: string;
  sourceUrl?: string;
}

export interface OrderRecord {
  ref: string;
  name: string;
  ig: string;
  phone: string;
  email: string;
  address: string;
  zone: string;
  items: string;
  lineItems: OrderItemInput[];
  total: number;
  status: OrderStatus;
  priority: boolean;
  date: string;
  createdAt: number;
  sourceWebs?: string[];
  userId?: string;
}

export interface ServerUserRecord {
  id: string;
  email: string;
  displayName: string;
  phone?: string;
  address?: string;
  zone?: string;
  provider?: string;
  createdAt: number;
  lastLoginAt: number;
}

export interface PreOrderRecord {
  id: string;
  productId: string;
  productName: string;
  variationLabel: string;
  instagram: string;
  email: string;
  createdAt: number;
}

export interface StoreData {
  catalog: ServerProduct[];
  lastSyncedAt: number | null;
  orders: OrderRecord[];
  preOrders: PreOrderRecord[];
  clubEmails: string[];
  adminHash: string | null;
  users: ServerUserRecord[];
}

function resolveDataDir(): string {
  const localDir = path.resolve(process.cwd(), 'data');
  if (!process.env.VERCEL) {
    try {
      if (!fs.existsSync(localDir)) {
        fs.mkdirSync(localDir, { recursive: true });
      }
      fs.accessSync(localDir, fs.constants.W_OK);
      return localDir;
    } catch {
      // Fall through to tmpdir if localDir is read-only
    }
  }
  const tmpDir = path.resolve(os.tmpdir(), 'maison-de-loriginal-data');
  try {
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
  } catch {
    // Keep in-memory cache working even if tmpdir cannot be created
  }
  return tmpDir;
}

const DATA_DIR = resolveDataDir();
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const BUNDLED_STORE_PATH = path.resolve(process.cwd(), 'data', 'store.json');

const SEED_ORDERS: OrderRecord[] = [
  {
    ref: 'ORD-84920X',
    name: 'Tariq Rahman',
    ig: '@tariq.dhk',
    phone: '+880 1711 000001',
    email: 'tariq.dhaka@gmail.com',
    address: 'Road 71, Gulshan 2',
    zone: 'Inside Dhaka',
    items: '1x 1 Million Night Elixir, 1x Good Girl Blush Gift Set',
    lineItems: [
      {
        id: 'li-1',
        productId: '1-million-night-elixir',
        name: '1 Million Night Elixir',
        brand: 'Rabanne',
        spec: '100ML · Parfum Elixir',
        qty: 1,
        price: 16875,
        basePrice: 13500,
        isPreOrder: false,
        sourceWeb: 'fragrancebd',
        sourceName: 'FragranceBD',
        sourceUrl: 'https://fragrancebd.com',
      },
      {
        id: 'li-2',
        productId: 'good-girl-blush-giftset',
        name: 'Good Girl Blush Gift Set',
        brand: 'Carolina Herrera',
        spec: 'Curated 2-Piece Set',
        qty: 1,
        price: 18815,
        basePrice: 15050,
        isPreOrder: false,
        sourceWeb: 'sundora',
        sourceName: 'Sundora',
        sourceUrl: 'https://sundora.com.bd',
      },
    ],
    total: 35690,
    status: 'pending',
    priority: true,
    date: 'Dec 2026',
    createdAt: Date.now() - 3600_000 * 4,
    sourceWebs: ['FragranceBD', 'Sundora'],
  },
  {
    ref: 'ORD-73104M',
    name: 'Rafiq Ahmed',
    ig: '@rafiq_gulshan',
    phone: '+880 1711 000002',
    email: 'rafiq@example.com',
    address: 'Road 44, Gulshan 1',
    zone: 'Inside Dhaka',
    items: '1x Invictus Gift Set',
    lineItems: [
      {
        id: 'li-3',
        productId: 'invictus-giftset',
        name: 'Invictus Gift Set',
        brand: 'Rabanne',
        spec: '100ML EDT + 150ML Deodorant',
        qty: 1,
        price: 16630,
        basePrice: 13300,
        isPreOrder: false,
        sourceWeb: 'perfumeshop',
        sourceName: 'Perfume Shop BD',
        sourceUrl: 'https://perfumeshop.com.bd',
      },
    ],
    total: 16630,
    status: 'confirmed',
    priority: false,
    date: 'Feb 2026',
    createdAt: Date.now() - 3600_000 * 48,
    sourceWebs: ['Perfume Shop BD'],
  },
  {
    ref: 'ORD-72891K',
    name: 'Tania Rahman',
    ig: '@taniar',
    phone: '+880 1711 000003',
    email: 'tania@example.com',
    address: 'Banani Block E',
    zone: 'Inside Dhaka',
    items: '1x Good Girl Blush Gift Set',
    lineItems: [
      {
        id: 'li-4',
        productId: 'good-girl-blush-giftset',
        name: 'Good Girl Blush Gift Set',
        brand: 'Carolina Herrera',
        spec: 'Curated 2-Piece Set',
        qty: 1,
        price: 20130,
        basePrice: 16100,
        isPreOrder: false,
        sourceWeb: 'sundora',
        sourceName: 'Sundora',
        sourceUrl: 'https://sundora.com.bd',
      },
    ],
    total: 20130,
    status: 'confirmed',
    priority: false,
    date: 'Jan 2026',
    createdAt: Date.now() - 3600_000 * 96,
    sourceWebs: ['Sundora'],
  },
  {
    ref: 'ORD-71902S',
    name: 'Shafin Mahmud',
    ig: '@shafin.m',
    phone: '+880 1711 000004',
    email: 'shafin@example.com',
    address: 'Uttara Sector 7',
    zone: 'Outside Dhaka',
    items: '1x The Most Wanted Intense',
    lineItems: [
      {
        id: 'li-5',
        productId: 'the-most-wanted-intense',
        name: 'The Most Wanted Intense',
        brand: 'Azzaro',
        spec: '100ML · Parfum Intense',
        qty: 1,
        price: 20630,
        basePrice: 16500,
        isPreOrder: false,
        sourceWeb: 'fragrancebd',
        sourceName: 'FragranceBD',
        sourceUrl: 'https://fragrancebd.com',
      },
    ],
    total: 20630,
    status: 'delivered',
    priority: false,
    date: 'Mar 2026',
    createdAt: Date.now() - 3600_000 * 144,
    sourceWebs: ['FragranceBD'],
  },
];

let storeCache: StoreData | null = null;

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // ignore in read-only environments
  }
}

export function loadStore(): StoreData {
  if (storeCache) return storeCache;
  ensureDataDir();
  const readCandidate = fs.existsSync(STORE_PATH)
    ? STORE_PATH
    : fs.existsSync(BUNDLED_STORE_PATH)
      ? BUNDLED_STORE_PATH
      : null;
  if (readCandidate) {
    try {
      const raw = fs.readFileSync(readCandidate, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      const parsedCatalog = Array.isArray(parsed.catalog) ? parsed.catalog : [];
      storeCache = {
        catalog: parsedCatalog.length > 0 ? parsedCatalog : SEED_CATALOG,
        lastSyncedAt:
          typeof parsed.lastSyncedAt === 'number'
            ? parsed.lastSyncedAt
            : parsedCatalog.length > 0
              ? null
              : Date.now(),
        orders:
          Array.isArray(parsed.orders) && parsed.orders.length > 0
            ? parsed.orders.map((o) => {
                if (o.sourceWebs && o.sourceWebs.length > 0 && o.lineItems && o.lineItems.length > 0) {
                  return o;
                }
                const seedMatch = SEED_ORDERS.find((so) => so.ref === o.ref);
                if (seedMatch) {
                  return {
                    ...o,
                    lineItems: seedMatch.lineItems,
                    sourceWebs: seedMatch.sourceWebs,
                  };
                }
                const derivedWebs = Array.from(
                  new Set((o.lineItems || []).map((li) => li.sourceName).filter(Boolean) as string[])
                );
                return {
                  ...o,
                  sourceWebs:
                    o.sourceWebs && o.sourceWebs.length > 0
                      ? o.sourceWebs
                      : derivedWebs.length > 0
                        ? derivedWebs
                        : ['Sundora'],
                };
              })
            : SEED_ORDERS,
        preOrders: Array.isArray(parsed.preOrders) ? parsed.preOrders : [],
        clubEmails: Array.isArray(parsed.clubEmails) ? parsed.clubEmails : [],
        adminHash: typeof parsed.adminHash === 'string' ? parsed.adminHash : null,
        users: Array.isArray(parsed.users) ? parsed.users : [],
      };
      return storeCache;
    } catch {
      // fall through to seeded store
    }
  }
  storeCache = {
    catalog: SEED_CATALOG,
    lastSyncedAt: Date.now(),
    orders: SEED_ORDERS,
    preOrders: [],
    clubEmails: [],
    adminHash: null,
    users: [],
  };
  saveStore(storeCache);
  return storeCache;
}

export function saveStore(data: StoreData): void {
  storeCache = data;
  try {
    ensureDataDir();
    const resolved = path.resolve(STORE_PATH);
    if (!resolved.startsWith(DATA_DIR + path.sep)) {
      return;
    }
    fs.writeFileSync(resolved, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Unable to persist store to disk, continuing in memory:', err);
  }
}

export function toPublicProduct(p: ServerProduct): PublicProduct {
  return {
    id: p.id,
    brand: p.brand,
    name: p.name,
    concentration: p.concentration,
    category: p.category,
    price: p.price,
    available: p.available,
    img: p.img,
    images: p.images,
    desc: p.desc,
    top: p.top,
    heart: p.heart,
    base: p.base,
    longevity: p.longevity,
    sillage: p.sillage,
    seasonHint: p.seasonHint,
    popularityRank: typeof p.popularityRank === 'number' ? p.popularityRank : 999,
    variations: p.variations.map((v) => ({
      id: v.id,
      label: v.label,
      price: v.price,
      available: v.available,
      note: v.note,
    })),
  };
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}
