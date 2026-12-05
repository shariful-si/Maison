import { ServerProduct, ServerVariation } from './store';

export const DEFAULT_MARKUP_MULTIPLIER = 1.25; // 25% markup

export interface MergeOptions {
  markupMultiplier?: number;
}

/**
 * Normalizes a brand and perfume name into a canonical key
 * so products from Web A (Sundora) and Web B (Perfume Shop BD)
 * can be matched accurately even with slight title differences.
 */
export function normalizeProductKey(brand: string, name: string): string {
  const raw = `${brand} ${name}`
    .toLowerCase()
    .replace(/\b(sundora|perfumeshop|bangladesh|official|original)\b/gi, '')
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
 * Normalizes a variation label (e.g. "100ML · Eau de Parfum" or "100ml spray")
 * to extract standard size for cross-source matching.
 */
export function extractSizeKey(label: string): string {
  const match = label.match(/(\d+(?:\.\d+)?)\s*(ml|oz)/i);
  if (match) {
    return `${match[1]}${match[2].toLowerCase()}`;
  }
  return label.toLowerCase().replace(/[^\w]/g, '').slice(0, 15);
}

export interface MergedVariantResult {
  available: boolean;
  basePrice: number;
  price: number;
  bestSource: 'A' | 'B' | 'both';
  note: string;
}

/**
 * Core pricing and availability comparator:
 * 1. If stock is out on Web A but in stock on Web B, mark as in-stock.
 * 2. If both are in-stock, select the cheaper base price.
 * 3. Applies the 25% markup to the chosen base price.
 */
export function compareVariantPricing(
  varA?: { basePrice: number; available: boolean } | null,
  varB?: { basePrice: number; available: boolean } | null,
  markupMultiplier = DEFAULT_MARKUP_MULTIPLIER
): MergedVariantResult {
  if (varA && varB) {
    const available = varA.available || varB.available;
    let basePrice: number;
    let bestSource: 'A' | 'B' | 'both';

    if (varA.available && varB.available) {
      if (varA.basePrice <= varB.basePrice) {
        basePrice = varA.basePrice;
        bestSource = varA.basePrice === varB.basePrice ? 'both' : 'A';
      } else {
        basePrice = varB.basePrice;
        bestSource = 'B';
      }
    } else if (varB.available && !varA.available) {
      basePrice = varB.basePrice;
      bestSource = 'B';
    } else if (varA.available && !varB.available) {
      basePrice = varA.basePrice;
      bestSource = 'A';
    } else {
      // Both out of stock: use cheaper base price for pre-orders
      basePrice = Math.min(varA.basePrice, varB.basePrice);
      bestSource = varA.basePrice <= varB.basePrice ? 'A' : 'B';
    }

    const price = Math.round(basePrice * markupMultiplier);
    return {
      available,
      basePrice,
      price,
      bestSource,
      note: available
        ? 'In Stock · Gulshan Atelier'
        : 'Sold Out · Priority Pre-Order (7 to 10 Days)',
    };
  }

  if (varB && !varA) {
    const basePrice = varB.basePrice;
    const price = Math.round(basePrice * markupMultiplier);
    return {
      available: varB.available,
      basePrice,
      price,
      bestSource: 'B',
      note: varB.available
        ? 'In Stock · Gulshan Atelier'
        : 'Sold Out · Priority Pre-Order (7 to 10 Days)',
    };
  }

  const basePrice = varA ? varA.basePrice : 0;
  const available = varA ? varA.available : false;
  const price = Math.round(basePrice * markupMultiplier);
  return {
    available,
    basePrice,
    price,
    bestSource: 'A',
    note: available
      ? 'In Stock · Gulshan Atelier'
      : 'Sold Out · Priority Pre-Order (7 to 10 Days)',
  };
}

/**
 * Merges two catalogs:
 * - Source A (Sundora)
 * - Source B (Perfume Shop BD)
 * Applying cross-stock availability & cheaper price selection with 25% markup.
 */
export function mergeMultiSourceCatalogs(
  catalogA: ServerProduct[],
  catalogB: ServerProduct[],
  options: MergeOptions = {}
): ServerProduct[] {
  const markupMultiplier = options.markupMultiplier ?? DEFAULT_MARKUP_MULTIPLIER;
  const mergedProducts: ServerProduct[] = [];

  // Build lookup index for Source B
  const indexB = new Map<string, ServerProduct>();
  for (const pB of catalogB) {
    const key = normalizeProductKey(pB.brand, pB.name);
    indexB.set(key, pB);
  }

  const matchedBIds = new Set<string>();

  // Process all products from Source A
  for (const pA of catalogA) {
    const keyA = normalizeProductKey(pA.brand, pA.name);
    const pB = indexB.get(keyA);

    if (pB) {
      matchedBIds.add(pB.id);

      // Map variants from B by size
      const bVariantsBySize = new Map<string, ServerVariation>();
      for (const vB of pB.variations) {
        bVariantsBySize.set(extractSizeKey(vB.label), vB);
      }

      // Merge variations
      const mergedVariations: ServerVariation[] = [];

      for (const vA of pA.variations) {
        const sizeKey = extractSizeKey(vA.label);
        const vB = bVariantsBySize.get(sizeKey);

        const comparison = compareVariantPricing(
          { basePrice: vA.basePrice, available: vA.available },
          vB ? { basePrice: vB.basePrice, available: vB.available } : null,
          markupMultiplier
        );

        mergedVariations.push({
          id: vA.id,
          label: vA.label,
          price: comparison.price,
          basePrice: comparison.basePrice,
          available: comparison.available,
          note: comparison.note,
        });

        if (vB) {
          bVariantsBySize.delete(sizeKey);
        }
      }

      // Add any additional sizes that exist exclusively on B
      for (const [_, vB] of bVariantsBySize) {
        const comparison = compareVariantPricing(null, {
          basePrice: vB.basePrice,
          available: vB.available,
        }, markupMultiplier);

        mergedVariations.push({
          id: `psb-${vB.id}`,
          label: vB.label,
          price: comparison.price,
          basePrice: comparison.basePrice,
          available: comparison.available,
          note: comparison.note,
        });
      }

      // Determine default active variation (prefer in-stock variation, or first)
      const inStockVar = mergedVariations.find((v) => v.available);
      const activeVar = inStockVar || mergedVariations[0];
      const hasAnyStock = mergedVariations.some((v) => v.available);

      mergedProducts.push({
        ...pA,
        price: activeVar.price,
        basePrice: activeVar.basePrice,
        available: hasAnyStock,
        variations: mergedVariations,
      });
    } else {
      // Exists only in Source A: ensure 25% markup is uniform
      const variations = pA.variations.map((v) => ({
        ...v,
        price: Math.round(v.basePrice * markupMultiplier),
        note: v.available
          ? 'In Stock · Gulshan Atelier'
          : 'Sold Out · Priority Pre-Order (7 to 10 Days)',
      }));
      const activeVar = variations.find((v) => v.available) || variations[0];

      mergedProducts.push({
        ...pA,
        price: activeVar.price,
        basePrice: activeVar.basePrice,
        available: variations.some((v) => v.available),
        variations,
      });
    }
  }

  // Add all products unique to Source B (Perfume Shop BD)
  for (const pB of catalogB) {
    if (matchedBIds.has(pB.id)) continue;

    const variations = pB.variations.map((v) => ({
      ...v,
      id: `psb-${v.id}`,
      price: Math.round(v.basePrice * markupMultiplier),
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
    });
  }

  return mergedProducts;
}
