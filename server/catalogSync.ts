import {
  FragranceCategory,
  loadStore,
  saveStore,
  ServerProduct,
  ServerVariation,
} from './store';
import { mergeTripleSources } from './catalogMerger';
import { fetchPerfumeShopCatalog } from './perfumeshopSource';
import { fetchFragranceBDCatalog } from './fragrancebdSource';

const MARKUP_MULTIPLIER = 1.19; // +19% markup applied server-side
const SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;

interface ShopifyVariant {
  id: number;
  title: string;
  price: string;
  available: boolean;
}

interface ShopifyImage {
  src: string;
}

interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  body_html: string | null;
  vendor: string;
  product_type: string;
  tags: string[];
  variants: ShopifyVariant[];
  images: ShopifyImage[];
}

const NICHE_HOUSES = new Set([
  'PARFUMS DE MARLY',
  'XERJOFF',
  'NISHANE',
  'CLIVE CHRISTIAN',
  'AMOUAGE',
  'TIZIANA TERENZI',
  'ORTO PARISI',
  'LIQUIDES IMAGINAIRES',
  'MATIERE PREMIERE',
  "PENHALIGON'S",
  'MEMO PARIS',
  'CASAMORATI',
  'MANCERA',
  "ETAT LIBRE D'ORANGE",
  'MAISON MARGIELA',
  'ACQUA DI PARMA',
  'JULIETTE HAS A GUN',
]);

const BRAND_DISPLAY_NAMES: Record<string, string> = {
  'PARFUMS DE MARLY': 'Parfums de Marly',
  'CAROLINA HERRERA': 'Carolina Herrera',
  'DOLCE & GABBANA': 'Dolce & Gabbana',
  'GIORGIO ARMANI': 'Giorgio Armani',
  'YVES SAINT LAURENT': 'Yves Saint Laurent',
  'JEAN PAUL GAULTIER': 'Jean Paul Gaultier',
  'CALVIN KLEIN': 'Calvin Klein',
  'ACQUA DI PARMA': 'Acqua di Parma',
  'MAISON MARGIELA': 'Maison Margiela',
  'RALPH LAUREN': 'Ralph Lauren',
  'HUGO BOSS': 'Hugo Boss',
  'MARC JACOBS': 'Marc Jacobs',
  'JIMMY CHOO': 'Jimmy Choo',
  'ELIE SAAB': 'Elie Saab',
  'TIZIANA TERENZI': 'Tiziana Terenzi',
  'LIQUIDES IMAGINAIRES': 'Liquides Imaginaires',
  'MATIERE PREMIERE': 'Matiere Premiere',
  'CLIVE CHRISTIAN': 'Clive Christian',
  'ORTO PARISI': 'Orto Parisi',
  'MEMO PARIS': 'Memo Paris',
  'JULIETTE HAS A GUN': 'Juliette Has a Gun',
  "PENHALIGON'S": "Penhaligon's",
  "ETAT LIBRE D'ORANGE": "Etat Libre d'Orange",
  'VIKTOR & ROLF': 'Viktor & Rolf',
  'KATE SPADE': 'Kate Spade',
  'CHLOÉ': 'Chloé',
  'RABANNE': 'Rabanne',
  'DAVIDOFF': 'Davidoff',
  'VERSACE': 'Versace',
  'PRADA': 'Prada',
  'MONTBLANC': 'Montblanc',
  'BURBERRY': 'Burberry',
  'MUGLER': 'Mugler',
  'COACH': 'Coach',
  'LOEWE': 'Loewe',
  'XERJOFF': 'Xerjoff',
  'NISHANE': 'Nishane',
  'AMOUAGE': 'Amouage',
  'CHOPARD': 'Chopard',
  'MANCERA': 'Mancera',
  'CASAMORATI': 'Casamorati',
  'LACOSTE': 'Lacoste',
  'LANVIN': 'Lanvin',
  'DIESEL': 'Diesel',
  'ROCHAS': 'Rochas',
  'BANDERAS': 'Banderas',
  'UNITED COLORS OF BENETTON': 'Benetton',
};

function formatBrand(rawVendor: string): string {
  const upper = (rawVendor || '').trim().toUpperCase();
  if (BRAND_DISPLAY_NAMES[upper]) return BRAND_DISPLAY_NAMES[upper];
  return upper
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&rsquo;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lsquo;/g, "'")
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&eacute;/g, 'é')
    .replace(/&egrave;/g, 'è')
    .replace(/&agrave;/g, 'à')
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHtml(html: string | null): string {
  if (!html) return '';
  return decodeEntities(html.replace(/<[^>]+>/g, ' '));
}

function parseNotes(plainText: string): {
  top: string;
  heart: string;
  base: string;
  cleanDesc: string;
} {
  const topMatch = plainText.match(/Top Notes?\s*[:\-]?\s*([^\n]+?)(?=\n|Heart Notes?|Middle Notes?|Base Notes?|Description|$)/i);
  const heartMatch = plainText.match(/(?:Heart|Middle) Notes?\s*[:\-]?\s*([^\n]+?)(?=\n|Base Notes?|Description|$)/i);
  const baseMatch = plainText.match(/Base Notes?\s*[:\-]?\s*([^\n]+?)(?=\n|Description|Fragrance Family|Top Notes?|$)/i);

  const trimNote = (val?: string) => {
    if (!val) return '';
    const cleaned = val
      .replace(/^[:\-\s]+/, '')
      .replace(/[.\s]+$/, '');
    if (cleaned.length > 80) return '';
    return cleaned
      .split(',')
      .slice(0, 4)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(', ');
  };

  let resolvedTop = trimNote(topMatch?.[1]);
  let resolvedHeart = trimNote(heartMatch?.[1]);
  let resolvedBase = trimNote(baseMatch?.[1]);

  if (!resolvedTop || !resolvedHeart || !resolvedBase) {
    const sentences = plainText.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
    for (const s of sentences) {
      const lower = s.toLowerCase();
      if (!resolvedTop && (lower.includes('top') || lower.includes('opening') || lower.includes('bergamot') || lower.includes('citrus'))) {
        resolvedTop = s.slice(0, 50);
      }
      if (!resolvedHeart && (lower.includes('heart') || lower.includes('middle') || lower.includes('floral') || lower.includes('lavender'))) {
        resolvedHeart = s.slice(0, 50);
      }
      if (!resolvedBase && (lower.includes('base') || lower.includes('dry down') || lower.includes('vanilla') || lower.includes('amber') || lower.includes('musk') || lower.includes('sandalwood'))) {
        resolvedBase = s.slice(0, 50);
      }
    }
  }

  let cleanDesc = plainText
    .replace(/Top Notes?\s*:[^.]*?(?=Heart|Middle|Base|$)/gi, '')
    .replace(/(?:Heart|Middle) Notes?\s*:[^.]*?(?=Base|$)/gi, '')
    .replace(/Base Notes?\s*:[^.]*\./gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanDesc.length > 340) {
    const cut = cleanDesc.slice(0, 340);
    const lastPeriod = cut.lastIndexOf('.');
    cleanDesc = lastPeriod > 140 ? cut.slice(0, lastPeriod + 1) : `${cut.trim()}...`;
  }

  return {
    top: resolvedTop || 'Bergamot, Mandarin, Aromatic Spice',
    heart: resolvedHeart || 'Floral Accord, Lavender, Iris',
    base: resolvedBase || 'Amber, Sandalwood, Warm Musk',
    cleanDesc:
      cleanDesc ||
      'Authentic luxury fragrance curated in Dhaka with verified batch provenance and signature Maison presentation.',
  };
}

function classifyCategory(p: ShopifyProduct, plainDesc: string): FragranceCategory {
  const upperVendor = (p.vendor || '').trim().toUpperCase();
  if (NICHE_HOUSES.has(upperVendor)) return 'niche';

  const haystack = `${p.title} ${(p.tags || []).join(' ')} ${plainDesc}`.toLowerCase();
  const isWomen =
    /\b(women|woman|femme|lady|ladies|for her|girl|blush|delina|valaya|la belle|divine|chloé|chloe|daisy|sì|si |acqua di gioia|libre|black opium|devotion|good girl|miss|floral|rose|peony|angel|olympéa|olympea|goddess|bonbon|dolce garden|le parfum|irresistible|j'adore|jadore|my way|idole|idôle|crystal noir|bright crystal|bloom|flora)\b/.test(
      haystack
    );
  const isMen =
    /\b(men|man|homme|for him|pour homme|boy|bad boy|invictus|1 million|one million|scandal pour homme|most wanted|wanted|armani code|luna rossa|explorer|eros|dylan blue|sauvage|polo|212 vip black|gentleman|le male|legend|k by dolce|hero|cool water|cool elixir|lacoste original|paradigme|stronger with you|acqua di gio|acqua di giò|phantom|spicebomb|boss bottled|the one for men|y eau de)\b/.test(
      haystack
    );

  if (isWomen && !isMen) return 'women';
  if (isMen && !isWomen) return 'men';
  if (haystack.includes('unisex')) return 'unisex';
  if (isWomen) return 'women';
  if (isMen) return 'men';
  return 'unisex';
}

function classifySeason(p: ShopifyProduct, plainDesc: string): 'winter' | 'summer' | 'all' {
  const haystack = `${p.title} ${plainDesc}`.toLowerCase();
  if (
    /\b(elixir|intense|parfum|absolu|amber|oud|vanilla|tonka|leather|tobacco|spice|saffron|noir|black|night|most wanted|1 million|layton|althair)\b/.test(
      haystack
    )
  ) {
    return 'winter';
  }
  if (
    /\b(cool water|eau de toilette|edt|citrus|bergamot|marine|ocean|aqua|acqua|light blue|fresh|neroli|fresca|cologne|lemon|mandarin|green tea|ck one)\b/.test(
      haystack
    )
  ) {
    return 'summer';
  }
  return 'all';
}

function deriveConcentration(p: ShopifyProduct): string {
  const title = p.title || '';
  const type = (p.product_type || '').toUpperCase();
  const primaryVariant = p.variants?.[0]?.title || '';
  const size = primaryVariant && primaryVariant !== 'Default Title' ? primaryVariant : '';

  let conc = 'Eau de Parfum';
  if (type === 'GIFT SET' || /gift\s*set|refill\s*set|travel\s*set|miniature/i.test(title)) {
    conc = 'Curated Set';
  } else if (/extrait/i.test(title)) {
    conc = 'Extrait de Parfum';
  } else if (/elixir/i.test(title)) {
    conc = 'Parfum Elixir';
  } else if (/parfum\s*intense/i.test(title)) {
    conc = 'Parfum Intense';
  } else if (/\bedt\b|eau de toilette/i.test(title)) {
    conc = 'Eau de Toilette';
  } else if (/\bcologne\b/i.test(title)) {
    conc = 'Eau de Cologne';
  } else if (/\bparfum\b/i.test(title) && !/eau de parfum/i.test(title)) {
    conc = 'Parfum';
  }

  return size ? `${conc} · ${size}` : conc;
}

function applyMarkup25(basePrice: number): number {
  return Math.round(basePrice * MARKUP_MULTIPLIER);
}

const ICONIC_SCENT_PATTERNS: Array<[RegExp, number]> = [
  [/\b(sauvage|1 million|invictus|le male|good girl|layton|delina|baccarat|naxos|hacivat|stronger with you|acqua di gio|acqua di giò|libre)\b/i, 120],
  [/\b(althair|althaïr|valaya|erba pura|ani|la belle|scandal|bad boy|black opium|my way|eros|dylan blue|most wanted|the one|light blue)\b/i, 95],
  [/\b(haltane|pegasus|herod|carlisle|sedley|greenley|percival|kalan|devotion|goddess|hero|wanted|explorer|legend|cool water|reflection|interlude)\b/i, 78],
  [/\b(torino|alexandria|casamorati|lirica|mefisto|italica|212|phantom|fame|olympea|olympéa|sì|si passione|paradoxe|luna rossa|armani code)\b/i, 62],
];

const POPULAR_HOUSE_BONUS: Record<string, number> = {
  'PARFUMS DE MARLY': 45,
  'YVES SAINT LAURENT': 44,
  'GIORGIO ARMANI': 42,
  'JEAN PAUL GAULTIER': 42,
  'CAROLINA HERRERA': 40,
  'RABANNE': 40,
  'XERJOFF': 38,
  'NISHANE': 36,
  'DOLCE & GABBANA': 36,
  'VERSACE': 34,
  'PRADA': 33,
  'BURBERRY': 32,
  'AMOUAGE': 30,
  'MANCERA': 28,
  'DAVIDOFF': 28,
  'MONTBLANC': 26,
  'MAISON MARGIELA': 25,
};

function computePopularityScore(p: ServerProduct): number {
  let score = p.available ? 220 : 40;
  const vendorUpper = p.brand.toUpperCase();
  score += POPULAR_HOUSE_BONUS[vendorUpper] || 10;

  for (const [pattern, weight] of ICONIC_SCENT_PATTERNS) {
    if (pattern.test(p.name)) {
      score += weight;
      break;
    }
  }

  // Prefer signature full bottles ahead of multi-piece gift sets unless iconic
  if (/curated set/i.test(p.concentration)) {
    score -= 18;
  } else if (/extrait|elixir|parfum/i.test(p.concentration)) {
    score += 14;
  }

  // Boost products with richer image galleries and detailed tasting notes
  score += Math.min(p.images.length, 4) * 3;
  if (p.top && !p.top.includes('Bergamot, Mandarin, Aromatic Spice')) score += 6;

  return score;
}

function transformShopifyProduct(p: ShopifyProduct): ServerProduct | null {
  if (!p.images?.length || !p.variants?.length) return null;

  const plainText = stripHtml(p.body_html);
  const { top, heart, base, cleanDesc } = parseNotes(plainText);
  const category = classifyCategory(p, plainText);
  const seasonHint = classifySeason(p, plainText);
  const concentration = deriveConcentration(p);

  const variations: ServerVariation[] = p.variants
    .map((v) => {
      const basePrice = parseFloat(v.price);
      if (!Number.isFinite(basePrice) || basePrice <= 0) return null;
      const markedUp = applyMarkup25(basePrice);
      const label =
        v.title && v.title !== 'Default Title' ? `${v.title} · ${concentration.split(' · ')[0]}` : concentration;
      return {
        id: String(v.id),
        label,
        price: markedUp,
        basePrice: Math.round(basePrice),
        available: Boolean(v.available),
        note: v.available ? 'In Stock · Gulshan Atelier' : 'Sold Out · Pre Order (7 to 10 Days)',
      };
    })
    .filter((v): v is ServerVariation => Boolean(v));

  if (!variations.length) return null;

  const available = variations.some((v) => v.available);
  const defaultVar = variations.find((v) => v.available) || variations[0];
  const images = p.images.map((img) => img.src).filter(Boolean);

  const sanitizedId = p.handle
    .replace(/-?sundora-?/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || `fragrance-${p.id}`;

  return {
    id: sanitizedId,
    handle: sanitizedId,
    brand: formatBrand(p.vendor),
    name: decodeEntities(p.title).replace(/\bsundora\b/gi, '').trim(),
    concentration,
    category,
    price: defaultVar.price,
    basePrice: defaultVar.basePrice,
    available,
    img: images[0],
    images,
    desc: cleanDesc.replace(/\bsundora\b/gi, "Maison de L'Original").trim(),
    top,
    heart,
    base,
    longevity:
      category === 'niche' || /parfum|elixir|extrait/i.test(concentration)
        ? '10+ Hours'
        : /edt|toilette|cologne/i.test(concentration)
          ? '6 to 8 Hours'
          : '8+ Hours',
    sillage:
      category === 'niche' || /elixir|intense/i.test(concentration)
        ? 'Commanding Projection'
        : 'Refined Trail',
    seasonHint,
    popularityRank: 999,
    variations,
  };
}

let syncInFlight: Promise<ServerProduct[]> | null = null;

export async function syncCatalogFromSource(force = false): Promise<ServerProduct[]> {
  const store = loadStore();
  const hasAllThreeSources =
    store.catalog.some((p) => p.id.startsWith('fbd-') || p.sourceWeb === 'fragrancebd') &&
    store.catalog.some((p) => p.id.startsWith('psb-') || p.sourceWeb === 'perfumeshop');
  const hasStaleUnsplashImages = store.catalog.some((p) =>
    p.img.includes('unsplash.com')
  );
  const hasStaleMarkup = store.catalog.some(
    (p) => p.basePrice > 0 && Math.abs(p.price - Math.round(p.basePrice * MARKUP_MULTIPLIER)) > 1
  );

  if (
    !force &&
    store.catalog.length > 0 &&
    hasAllThreeSources &&
    !hasStaleUnsplashImages &&
    !hasStaleMarkup &&
    typeof store.catalog[0]?.popularityRank === 'number' &&
    store.lastSyncedAt &&
    Date.now() - store.lastSyncedAt < SYNC_INTERVAL_MS
  ) {
    return store.catalog;
  }

  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    try {
      const collected: ServerProduct[] = [];
      const seenHandles = new Set<string>();

      try {
        for (let page = 1; page <= 10; page++) {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 3500);
          let res: Response;
          try {
            res = await fetch(`https://sundora.com.bd/products.json?limit=250&page=${page}`, {
              headers: {
                Accept: 'application/json',
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
              },
              signal: controller.signal,
            });
          } catch {
            clearTimeout(timeout);
            break;
          }
          clearTimeout(timeout);
          if (!res.ok) break;
          const data = (await res.json()) as { products?: ShopifyProduct[] };
          const rawProducts = data.products || [];
          if (!rawProducts.length) break;

          const EXCLUDED_TYPES = new Set([
            'TOYS',
            'BOOK',
            'BOOKS',
            'COSMETICS',
            'COSMETICS AND MAKEUP',
            'MAKEUP',
            'SKINCARE',
            'CANDLE',
          ]);
          for (const item of rawProducts) {
            const pType = (item.product_type || '').trim().toUpperCase();
            if (EXCLUDED_TYPES.has(pType)) continue;
            const title = (item.title || '').toLowerCase();
            if (/\b(toy|doll|puzzle|book|novel|skincare|cleanser|cream|serum|lipstick|mascara)\b/.test(title)) {
              continue;
            }
            if (seenHandles.has(item.handle)) continue;
            const mapped = transformShopifyProduct(item);
            if (mapped) {
              seenHandles.add(item.handle);
              collected.push(mapped);
            }
          }

          if (rawProducts.length < 250) break;
        }
      } catch {
        // use collected so far or fallback to store
      }

      // Multi-source aggregation across 3 connected web sources:
      // Source A: Sundora (https://sundora.com.bd)
      // Source B: Perfume Shop BD (https://perfumeshop.com.bd)
      // Source C: FragranceBD (https://fragrancebd.com)
      let sourceAProducts = collected;
      if (sourceAProducts.length === 0 && store.catalog.length > 0) {
        sourceAProducts = store.catalog.filter(
          (p) => !p.id.startsWith('psb-') && !p.id.startsWith('fbd-')
        );
      }

      // Fetch Source B & Source C in parallel
      const [sourceBProducts, sourceCProducts] = await Promise.all([
        fetchPerfumeShopCatalog(),
        fetchFragranceBDCatalog(),
      ]);

      // Merge catalogs with cross-availability & cheapest price selection (+19% markup)
      const merged = mergeTripleSources(sourceAProducts, sourceBProducts, sourceCProducts, {
        markupMultiplier: MARKUP_MULTIPLIER,
      });

      if (merged.length > 0) {
        merged.sort((a, b) => computePopularityScore(b) - computePopularityScore(a));
        const ranked = merged.map((item, idx) => ({
          ...item,
          popularityRank: idx + 1,
        }));
        const currentStore = loadStore();
        saveStore({
          ...currentStore,
          catalog: ranked,
          lastSyncedAt: Date.now(),
        });
        return ranked;
      }
      return loadStore().catalog;
    } catch (err) {
      console.error('Catalog sync failed, serving cached catalog:', err);
      return loadStore().catalog;
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

export function startScheduledCatalogSync(): void {
  void syncCatalogFromSource(false);
  if (!process.env.VERCEL) {
    setInterval(() => {
      void syncCatalogFromSource(true);
    }, SYNC_INTERVAL_MS);
  }
}
