import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareVariantPricing,
  compareMultiVariantPricing,
  normalizeProductKey,
  extractSizeKey,
  mergeMultiSourceCatalogs,
  mergeTripleSources,
  DEFAULT_MARKUP_MULTIPLIER,
} from './catalogMerger';
import { ServerProduct } from './store';

test('compareVariantPricing sets available=true if product is stock out on Web A but stock in Web B', () => {
  const varA = { basePrice: 10000, available: false };
  const varB = { basePrice: 9500, available: true };

  const result = compareVariantPricing(varA, varB);
  assert.equal(result.available, true, 'Product should show in stock on our web');
  assert.equal(result.basePrice, 9500, 'Should use available Web B base price');
  assert.equal(result.price, Math.round(9500 * 1.19), 'Should apply 19% markup');
});

test('compareVariantPricing selects cheaper base price with markup when both sources are in stock', () => {
  // Example from user: product priced 2,990 on one and 2,550 on the other
  const varA = { basePrice: 2990, available: true };
  const varB = { basePrice: 2550, available: true };

  const result = compareVariantPricing(varA, varB);
  assert.equal(result.available, true);
  assert.equal(result.basePrice, 2550, 'Should select cheaper base price (2550)');
  assert.equal(result.price, Math.round(2550 * 1.19));
  assert.equal(result.bestSource, 'B');
});

test('compareVariantPricing selects Web A when it is cheaper and both are in stock', () => {
  const varA = { basePrice: 8000, available: true };
  const varB = { basePrice: 9200, available: true };

  const result = compareVariantPricing(varA, varB);
  assert.equal(result.available, true);
  assert.equal(result.basePrice, 8000, 'Should select cheaper base price from Web A (8000)');
  assert.equal(result.price, Math.round(8000 * 1.19));
  assert.equal(result.bestSource, 'A');
});

test('compareVariantPricing marks as out of stock only if both sources are out of stock', () => {
  const varA = { basePrice: 15000, available: false };
  const varB = { basePrice: 14000, available: false };

  const result = compareVariantPricing(varA, varB);
  assert.equal(result.available, false);
  assert.equal(result.basePrice, 14000, 'Should still pick cheaper base price for pre-orders');
  assert.equal(result.price, Math.round(14000 * 1.19));
});

test('normalizeProductKey matches titles with different casing and concentration phrasing', () => {
  const key1 = normalizeProductKey('Yves Saint Laurent', 'Libre Eau de Parfum 50ml');
  const key2 = normalizeProductKey('Yves Saint Laurent', 'Libre EDP 50ml');
  assert.equal(key1, key2);
});

test('extractSizeKey extracts volume accurately', () => {
  assert.equal(extractSizeKey('100ML · Eau de Parfum'), '100ml');
  assert.equal(extractSizeKey('50 ml Spray'), '50ml');
  assert.equal(extractSizeKey('3.4 oz bottle'), '3.4oz');
});

test('mergeMultiSourceCatalogs successfully aggregates catalogs from Web A and Web B', () => {
  const catalogA: ServerProduct[] = [
    {
      id: 'sauvage-edp',
      handle: 'sauvage-edp',
      brand: 'Dior',
      name: 'Sauvage',
      concentration: 'Eau de Parfum · 100ML',
      category: 'men',
      price: 18750,
      basePrice: 15000,
      available: false, // Stock out on Web A
      img: 'https://example.com/sauvage.jpg',
      images: ['https://example.com/sauvage.jpg'],
      desc: 'Iconic fragrance',
      top: 'Bergamot',
      heart: 'Sichuan Pepper',
      base: 'Ambroxan',
      longevity: '10+ Hours',
      sillage: 'Strong',
      seasonHint: 'all',
      popularityRank: 1,
      variations: [
        {
          id: 'v1',
          label: '100ML · Eau de Parfum',
          price: 18750,
          basePrice: 15000,
          available: false, // Out of stock on A
          note: 'Sold Out',
        },
      ],
    },
  ];

  const catalogB: ServerProduct[] = [
    {
      id: 'psb-sauvage-edp',
      handle: 'sauvage-edp',
      brand: 'Dior',
      name: 'Sauvage',
      concentration: 'Eau de Parfum · 100ML',
      category: 'men',
      price: 17500,
      basePrice: 14000, // Cheaper and IN STOCK on Web B!
      available: true,
      img: 'https://example.com/sauvage-b.jpg',
      images: ['https://example.com/sauvage-b.jpg'],
      desc: 'Iconic fragrance',
      top: 'Bergamot',
      heart: 'Sichuan Pepper',
      base: 'Ambroxan',
      longevity: '10+ Hours',
      sillage: 'Strong',
      seasonHint: 'all',
      popularityRank: 1,
      variations: [
        {
          id: 'vb1',
          label: '100ML · Eau de Parfum',
          price: 17500,
          basePrice: 14000,
          available: true,
          note: 'In Stock',
        },
      ],
    },
    {
      // Unique product on Web B
      id: 'creed-aventus',
      handle: 'creed-aventus',
      brand: 'Creed',
      name: 'Aventus',
      concentration: 'Eau de Parfum · 100ML',
      category: 'niche',
      price: 43750,
      basePrice: 35000,
      available: true,
      img: 'https://example.com/aventus.jpg',
      images: ['https://example.com/aventus.jpg'],
      desc: 'Legendary niche masterpiece',
      top: 'Pineapple, Bergamot',
      heart: 'Birch, Jasmine',
      base: 'Oakmoss, Ambergris',
      longevity: '12+ Hours',
      sillage: 'Commanding',
      seasonHint: 'all',
      popularityRank: 2,
      variations: [
        {
          id: 'v-aventus-100',
          label: '100ML · Eau de Parfum',
          price: 43750,
          basePrice: 35000,
          available: true,
          note: 'In Stock',
        },
      ],
    },
  ];

  const merged = mergeMultiSourceCatalogs(catalogA, catalogB);
  assert.equal(merged.length, 2, 'Should include both matched product and unique Web B product');

  const mergedSauvage = merged.find((p) => p.name === 'Sauvage');
  assert.ok(mergedSauvage);
  assert.equal(mergedSauvage.available, true, 'Sauvage should be in stock because it is in stock on Web B');
  assert.equal(mergedSauvage.basePrice, 14000, 'Should use cheaper base price (14000 from Web B)');
  assert.equal(mergedSauvage.price, Math.round(14000 * 1.19), 'Price should be basePrice * 1.19');

  const mergedAventus = merged.find((p) => p.name === 'Aventus');
  assert.ok(mergedAventus);
  assert.equal(mergedAventus.available, true);
  assert.equal(mergedAventus.price, Math.round(35000 * 1.19));
});

test('compareMultiVariantPricing picks cheapest in-stock source among 3 sources (Sundora, PerfumeShop, FragranceBD)', () => {
  const candidates = [
    {
      sourceWeb: 'sundora' as const,
      sourceName: 'Sundora',
      sourceUrl: 'https://sundora.com.bd',
      basePrice: 14500,
      available: false, // out of stock
    },
    {
      sourceWeb: 'perfumeshop' as const,
      sourceName: 'Perfume Shop BD',
      sourceUrl: 'https://perfumeshop.com.bd',
      basePrice: 13800,
      available: true,
    },
    {
      sourceWeb: 'fragrancebd' as const,
      sourceName: 'FragranceBD',
      sourceUrl: 'https://fragrancebd.com',
      basePrice: 13500, // Cheapest and in stock!
      available: true,
    },
  ];

  const result = compareVariantPricing(null, null); // test fallback
  assert.equal(result.available, false);

  const multiResult = compareMultiVariantPricing(candidates, DEFAULT_MARKUP_MULTIPLIER);
  assert.equal(multiResult.available, true);
  assert.equal(multiResult.basePrice, 13500);
  assert.equal(multiResult.price, Math.round(13500 * 1.19));
  assert.equal(multiResult.sourceWeb, 'fragrancebd');
  assert.equal(multiResult.sourceName, 'FragranceBD');
});

test('mergeTripleSources integrates FragranceBD (Web C) for out-of-stock recovery, cheaper pricing, and source tracking', () => {
  const baseTemplate = {
    concentration: 'Eau de Parfum · 100ML',
    category: 'men' as const,
    img: 'https://example.com/bottle.jpg',
    images: ['https://example.com/bottle.jpg'],
    desc: 'Luxury scent',
    top: 'Bergamot',
    heart: 'Lavender',
    base: 'Amber',
    longevity: '10+ Hours',
    sillage: 'Strong',
    seasonHint: 'all' as const,
    popularityRank: 1,
  };

  const sourceA: ServerProduct[] = [
    {
      ...baseTemplate,
      id: 'one-million-elixir',
      handle: 'one-million-elixir',
      brand: 'Rabanne',
      name: '1 Million Elixir',
      price: 18125,
      basePrice: 14500,
      available: false, // Out of stock on A
      variations: [
        {
          id: 'va-1',
          label: '100ML · Parfum Elixir',
          price: 18125,
          basePrice: 14500,
          available: false,
          note: 'Sold Out',
        },
      ],
    },
  ];

  const sourceB: ServerProduct[] = [
    {
      ...baseTemplate,
      id: 'psb-one-million-elixir',
      handle: 'one-million-elixir',
      brand: 'Rabanne',
      name: '1 Million Elixir',
      price: 17250,
      basePrice: 13800,
      available: true,
      variations: [
        {
          id: 'vb-1',
          label: '100ML · Parfum Elixir',
          price: 17250,
          basePrice: 13800,
          available: true,
          note: 'In Stock',
        },
      ],
    },
  ];

  const sourceC: ServerProduct[] = [
    {
      ...baseTemplate,
      id: 'fbd-one-million-elixir',
      handle: 'one-million-elixir',
      brand: 'Rabanne',
      name: '1 Million Elixir',
      price: 16875,
      basePrice: 13500, // Cheapest!
      available: true,
      variations: [
        {
          id: 'vc-1',
          label: '100ML · Parfum Elixir',
          price: 16875,
          basePrice: 13500,
          available: true,
          note: 'In Stock',
        },
      ],
    },
    {
      ...baseTemplate,
      id: 'fbd-hacivat',
      handle: 'hacivat',
      brand: 'Nishane',
      name: 'Hacivat',
      price: 30000,
      basePrice: 24000,
      available: true,
      variations: [
        {
          id: 'vc-2',
          label: '100ML · Extrait de Parfum',
          price: 30000,
          basePrice: 24000,
          available: true,
          note: 'In Stock',
        },
      ],
    },
  ];

  const merged = mergeTripleSources(sourceA, sourceB, sourceC, { markupMultiplier: 1.19 });
  assert.equal(merged.length, 2);

  const elixir = merged.find((p) => p.name === '1 Million Elixir');
  assert.ok(elixir);
  assert.equal(elixir.available, true);
  assert.equal(elixir.basePrice, 13500);
  assert.equal(elixir.price, Math.round(13500 * 1.19));
  assert.equal(elixir.sourceWeb, 'fragrancebd');
  assert.equal(elixir.sourceName, 'FragranceBD');
  assert.equal(elixir.variations[0].sourceWeb, 'fragrancebd');

  const hacivat = merged.find((p) => p.name === 'Hacivat');
  assert.ok(hacivat);
  assert.equal(hacivat.sourceWeb, 'fragrancebd');
  assert.equal(hacivat.sourceUrl, 'https://fragrancebd.com');
});
