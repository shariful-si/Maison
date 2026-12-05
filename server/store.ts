import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type FragranceCategory = 'men' | 'women' | 'unisex' | 'niche';
export type OrderStatus = 'pending' | 'confirmed' | 'delivered';

export interface ServerVariation {
  id: string;
  label: string;
  price: number;
  basePrice: number;
  available: boolean;
  note: string;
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
  isPreOrder: boolean;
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
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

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
    lineItems: [],
    total: 35690,
    status: 'pending',
    priority: true,
    date: 'Dec 2026',
    createdAt: Date.now() - 3600_000 * 4,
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
    lineItems: [],
    total: 16630,
    status: 'confirmed',
    priority: false,
    date: 'Feb 2026',
    createdAt: Date.now() - 3600_000 * 48,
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
    lineItems: [],
    total: 20130,
    status: 'confirmed',
    priority: false,
    date: 'Jan 2026',
    createdAt: Date.now() - 3600_000 * 96,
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
    lineItems: [],
    total: 20630,
    status: 'delivered',
    priority: false,
    date: 'Mar 2026',
    createdAt: Date.now() - 3600_000 * 144,
  },
];

let storeCache: StoreData | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadStore(): StoreData {
  if (storeCache) return storeCache;
  ensureDataDir();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      storeCache = {
        catalog: Array.isArray(parsed.catalog) ? parsed.catalog : [],
        lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : null,
        orders: Array.isArray(parsed.orders) && parsed.orders.length > 0 ? parsed.orders : SEED_ORDERS,
        preOrders: Array.isArray(parsed.preOrders) ? parsed.preOrders : [],
        clubEmails: Array.isArray(parsed.clubEmails) ? parsed.clubEmails : [],
        adminHash: typeof parsed.adminHash === 'string' ? parsed.adminHash : null,
      };
      return storeCache;
    } catch {
      // fall through to fresh store
    }
  }
  storeCache = {
    catalog: [],
    lastSyncedAt: null,
    orders: SEED_ORDERS,
    preOrders: [],
    clubEmails: [],
    adminHash: null,
  };
  saveStore(storeCache);
  return storeCache;
}

export function saveStore(data: StoreData): void {
  ensureDataDir();
  storeCache = data;
  const resolved = path.resolve(STORE_PATH);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
  fs.writeFileSync(resolved, JSON.stringify(data, null, 2), 'utf-8');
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
