import { ServerProduct, ServerVariation, SourceWebKey } from './store';

export const DEFAULT_MARKUP_MULTIPLIER = 1.19; // 19% markup

export interface MergeOptions {
  markupMultiplier?: number;
}

export interface VariantSourceCandidate {
  sourceWeb: SourceWebKey;
  sourceName: string;
  sourceUrl: string;
  basePrice: number;
  available: boolean;
}

export interface MergedVariantResult {
  available: boolean;
  basePrice: number;
  price: number;
  bestSource: 'A' | 'B' | 'both';
  sourceWeb: SourceWebKey;
  sourceName: string;
  sourceUrl: string;
  note: string;
}

/**
 * Normalizes a brand and perfume name into a canonical key
 * so products from Web A (Sundora), Web B (Perfume Shop BD), and Web C (FragranceBD)
 * can be matched accurately even with slight title differences.
 */
export function normalizeProductKey(brand: string, name: string): string {
  const raw = `${brand} ${name}`
    .toLowerCase()
    .replace(/\b(sundora|perfumeshop|fragrancebd|bangladesh|official|original)\b/gi, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Normalize common concentration and volume tokens
  return raw
    .replace(/\beau de parfum\b|\bedp\b/g, 'edp')
    .replace(/\beau de toilette\b|\bedt\b/g, 'edt')
    .replace(/\beau de cologne\b|\bedc\b/g, 'edc')
    .replace(/\bparfum intense\b/g, 'intense')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes a variation label (e.g. "100ML · Eau de Parfum" or "3.4 oz bottle")
 * to extract standard size for cross-source matching.
 */
export function extractSizeKey(label: string): string {
  const match = label.match(/(\d+(?:\.\d+)?)\s*(ml|oz)/i);
  if (match) {
    return `${match[1]}${match[2].toLowerCase()}`;
  }
  return label.toLowerCase().replace(/[^\w]/g, '').slice(0, 15);
}

/**
 * Evaluates multiple web source candidates (Sundora, Perfume Shop BD, FragranceBD):
 * 1. If stock is out on Web A but in stock on Web B or C, marks as in-stock.
 * 2. If multiple are in stock, selects the cheapest base price among available sources.
 * 3. If all are out of stock, selects the cheapest base price for pre-orders.
 * 4. Applies uniform 19% markup.
 */
export function compareMultiVariantPricing(
  candidates: VariantSourceCandidate[],
  markupMultiplier = DEFAULT_MARKUP_MULTIPLIER
): MergedVariantResult {
  const valid = candidates.filter((c) => c && c.basePrice > 0);
  if (valid.length === 0) {
    return {
      available: false,
      basePrice: 0,
      price: 0,
      bestSource: 'A',
      sourceWeb: 'sundora',
      sourceName: 'Sundora',
      sourceUrl: 'https://sundora.com.bd',
      note: 'Sold Out · Priority Pre-Order (7 to 10 Days)',
    };
  }

  const inStock = valid.filter((c) => c.available);
  const available = inStock.length > 0;

  // If any source has it in stock, pick the cheapest among in-stock sources
  // Otherwise, pick cheapest among all candidates for pre-order
  const pool = available ? inStock : valid;
  const sorted = [...pool].sort((a, b) => a.basePrice - b.basePrice);
  const best = sorted[0];

  const price = Math.round(best.basePrice * markupMultiplier);

  return {
    available,
    basePrice: best.basePrice,
    price,
    bestSource: best.sourceWeb === 'sundora' ? 'A' : 'B',
    sourceWeb: best.sourceWeb,
    sourceName: best.sourceName,
    sourceUrl: best.sourceUrl,
    note: available
      ? 'In Stock · Gulshan Atelier'
      : 'Sold Out · Priority Pre-Order (7 to 10 Days)',
  };
}

/**
 * Backwards compatible comparator for two sources (Web A and Web B).
 */
export function compareVariantPricing(
  varA?: { basePrice: number; available: boolean } | null,
  varB?: { basePrice: number; available: boolean } | null,
  markupMultiplier = DEFAULT_MARKUP_MULTIPLIER
): MergedVariantResult {
  const candidates: VariantSourceCandidate[] = [];
  if (varA && varA.basePrice > 0) {
    candidates.push({
      sourceWeb: 'sundora',
      sourceName: 'Sundora',
      sourceUrl: 'https://sundora.com.bd',
      basePrice: varA.basePrice,
      available: varA.available,
    });
  }
  if (varB && varB.basePrice > 0) {
    candidates.push({
      sourceWeb: 'perfumeshop',
      sourceName: 'Perfume Shop BD',
      sourceUrl: 'https://perfumeshop.com.bd',
      basePrice: varB.basePrice,
      available: varB.available,
    });
  }
  return compareMultiVariantPricing(candidates, markupMultiplier);
}

export interface CatalogSourceConfig {
  sourceWeb: SourceWebKey;
  sourceName: string;
  sourceUrl: string;
  catalog: ServerProduct[];
}

/**
 * Merges multi-source catalogs:
 * - Source A (Sundora - sundora.com.bd)
 * - Source B (Perfume Shop BD - perfumeshop.com.bd)
 * - Source C (FragranceBD - fragrancebd.com)
 *
 * Enforces:
 * 1. If product a is stock out on web a but stock in web b or c, show in stock.
 * 2. If product is priced differently across webs, select the cheaper base price with 19% markup.
 * 3. Records the fulfillment source web for each variation.
 */
export function mergeMultiSourceCatalogs(
  catalogA: ServerProduct[],
  catalogB: ServerProduct[],
  options: MergeOptions = {}
): ServerProduct[] {
  return mergeTripleSources(catalogA, catalogB, [], options);
}

export function mergeTripleSources(
  catalogA: ServerProduct[],
  catalogB: ServerProduct[],
  catalogC: ServerProduct[] = [],
  options: MergeOptions = {}
): ServerProduct[] {
  const markupMultiplier = options.markupMultiplier ?? DEFAULT_MARKUP_MULTIPLIER;

  // Build lookup index for Source B
  const indexB = new Map<string, ServerProduct>();
  for (const pB of catalogB) {
    const key = normalizeProductKey(pB.brand, pB.name);
    indexB.set(key, pB);
  }

  // Build lookup index for Source C (FragranceBD)
  const indexC = new Map<string, ServerProduct>();
  for (const pC of catalogC) {
    const key = normalizeProductKey(pC.brand, pC.name);
    indexC.set(key, pC);
  }

  const matchedBIds = new Set<string>();
  const matchedCIds = new Set<string>();
  const mergedProducts: ServerProduct[] = [];

  // Process all products from Source A
  for (const pA of catalogA) {
    const keyA = normalizeProductKey(pA.brand, pA.name);
    const pB = indexB.get(keyA);
    const pC = indexC.get(keyA);

    if (pB) matchedBIds.add(pB.id);
    if (pC) matchedCIds.add(pC.id);

    // Map variants from B & C by size
    const bVariantsBySize = new Map<string, ServerVariation>();
    if (pB) {
      for (const vB of pB.variations) {
        bVariantsBySize.set(extractSizeKey(vB.label), vB);
      }
    }

    const cVariantsBySize = new Map<string, ServerVariation>();
    if (pC) {
      for (const vC of pC.variations) {
        cVariantsBySize.set(extractSizeKey(vC.label), vC);
      }
    }

    const mergedVariations: ServerVariation[] = [];

    for (const vA of pA.variations) {
      const sizeKey = extractSizeKey(vA.label);
      const vB = bVariantsBySize.get(sizeKey);
      const vC = cVariantsBySize.get(sizeKey);

      const candidates: VariantSourceCandidate[] = [
        {
          sourceWeb: 'sundora',
          sourceName: 'Sundora',
          sourceUrl: 'https://sundora.com.bd',
          basePrice: vA.basePrice,
          available: vA.available,
        },
      ];

      if (vB) {
        candidates.push({
          sourceWeb: 'perfumeshop',
          sourceName: 'Perfume Shop BD',
          sourceUrl: 'https://perfumeshop.com.bd',
          basePrice: vB.basePrice,
          available: vB.available,
        });
        bVariantsBySize.delete(sizeKey);
      }

      if (vC) {
        candidates.push({
          sourceWeb: 'fragrancebd',
          sourceName: 'FragranceBD',
          sourceUrl: 'https://fragrancebd.com',
          basePrice: vC.basePrice,
          available: vC.available,
        });
        cVariantsBySize.delete(sizeKey);
      }

      const comparison = compareMultiVariantPricing(candidates, markupMultiplier);

      mergedVariations.push({
        id: vA.id,
        label: vA.label,
        price: comparison.price,
        basePrice: comparison.basePrice,
        available: comparison.available,
        note: comparison.note,
        sourceWeb: comparison.sourceWeb,
        sourceName: comparison.sourceName,
        sourceUrl: comparison.sourceUrl,
      });
    }

    // Add any remaining sizes from B
    for (const [sizeKey, vB] of bVariantsBySize) {
      const vC = cVariantsBySize.get(sizeKey);
      const candidates: VariantSourceCandidate[] = [
        {
          sourceWeb: 'perfumeshop',
          sourceName: 'Perfume Shop BD',
          sourceUrl: 'https://perfumeshop.com.bd',
          basePrice: vB.basePrice,
          available: vB.available,
        },
      ];
      if (vC) {
        candidates.push({
          sourceWeb: 'fragrancebd',
          sourceName: 'FragranceBD',
          sourceUrl: 'https://fragrancebd.com',
          basePrice: vC.basePrice,
          available: vC.available,
        });
        cVariantsBySize.delete(sizeKey);
      }

      const comparison = compareMultiVariantPricing(candidates, markupMultiplier);
      mergedVariations.push({
        id: `psb-${vB.id}`,
        label: vB.label,
        price: comparison.price,
        basePrice: comparison.basePrice,
        available: comparison.available,
        note: comparison.note,
        sourceWeb: comparison.sourceWeb,
        sourceName: comparison.sourceName,
        sourceUrl: comparison.sourceUrl,
      });
    }

    // Add any remaining sizes from C
    for (const [_, vC] of cVariantsBySize) {
      const candidates: VariantSourceCandidate[] = [
        {
          sourceWeb: 'fragrancebd',
          sourceName: 'FragranceBD',
          sourceUrl: 'https://fragrancebd.com',
          basePrice: vC.basePrice,
          available: vC.available,
        },
      ];
      const comparison = compareMultiVariantPricing(candidates, markupMultiplier);
      mergedVariations.push({
        id: `fbd-${vC.id}`,
        label: vC.label,
        price: comparison.price,
        basePrice: comparison.basePrice,
        available: comparison.available,
        note: comparison.note,
        sourceWeb: comparison.sourceWeb,
        sourceName: comparison.sourceName,
        sourceUrl: comparison.sourceUrl,
      });
    }

    const inStockVar = mergedVariations.find((v) => v.available);
    const activeVar = inStockVar || mergedVariations[0];
    const hasAnyStock = mergedVariations.some((v) => v.available);

    mergedProducts.push({
      ...pA,
      price: activeVar.price,
      basePrice: activeVar.basePrice,
      available: hasAnyStock,
      variations: mergedVariations,
      sourceWeb: activeVar.sourceWeb,
      sourceName: activeVar.sourceName,
      sourceUrl: activeVar.sourceUrl,
    });
  }

  // Add all products unique to Source B (Perfume Shop BD)
  for (const pB of catalogB) {
    if (matchedBIds.has(pB.id)) continue;

    const variations = pB.variations.map((v) => ({
      ...v,
      id: v.id.startsWith('psb-') ? v.id : `psb-${v.id}`,
      price: Math.round(v.basePrice * markupMultiplier),
      sourceWeb: 'perfumeshop' as SourceWebKey,
      sourceName: 'Perfume Shop BD',
      sourceUrl: 'https://perfumeshop.com.bd',
      note: v.available
        ? 'In Stock · Gulshan Atelier'
        : 'Sold Out · Priority Pre-Order (7 to 10 Days)',
    }));

    const activeVar = variations.find((v) => v.available) || variations[0];

    mergedProducts.push({
      ...pB,
      id: pB.id.startsWith('psb-') ? pB.id : `psb-${pB.id}`,
      handle: pB.handle.startsWith('psb-') ? pB.handle : `psb-${pB.handle}`,
      price: activeVar.price,
      basePrice: activeVar.basePrice,
      available: variations.some((v) => v.available),
      variations,
      sourceWeb: 'perfumeshop',
      sourceName: 'Perfume Shop BD',
      sourceUrl: 'https://perfumeshop.com.bd',
    });
  }

  // Add all products unique to Source C (FragranceBD)
  for (const pC of catalogC) {
    if (matchedCIds.has(pC.id)) continue;

    const variations = pC.variations.map((v) => ({
      ...v,
      id: v.id.startsWith('fbd-') ? v.id : `fbd-${v.id}`,
      price: Math.round(v.basePrice * markupMultiplier),
      sourceWeb: 'fragrancebd' as SourceWebKey,
      sourceName: 'FragranceBD',
      sourceUrl: 'https://fragrancebd.com',
      note: v.available
        ? 'In Stock · Gulshan Atelier'
        : 'Sold Out · Priority Pre-Order (7 to 10 Days)',
    }));

    const activeVar = variations.find((v) => v.available) || variations[0];

    mergedProducts.push({
      ...pC,
      id: pC.id.startsWith('fbd-') ? pC.id : `fbd-${pC.id}`,
      handle: pC.handle.startsWith('fbd-') ? pC.handle : `fbd-${pC.handle}`,
      price: activeVar.price,
      basePrice: activeVar.basePrice,
      available: variations.some((v) => v.available),
      variations,
      sourceWeb: 'fragrancebd',
      sourceName: 'FragranceBD',
      sourceUrl: 'https://fragrancebd.com',
    });
  }

  return mergedProducts;
}
