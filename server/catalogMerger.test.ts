import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareVariantPricing,
  normalizeProductKey,
  extractSizeKey,
  mergeMultiSourceCatalogs,
  DEFAULT_MARKUP_MULTIPLIER,
} from './catalogMerger';
import { ServerProduct } from './store';

test('compareVariantPricing sets available=true if product is stock out on Web A but stock in Web B', () => {
  const varA = { basePrice: 10000, available: false };
  const varB = { basePrice: 9500, available: true };

  const result = compareVariantPricing(varA, varB);
  assert.equal(result.available, true, 'Product should show in stock on our web');
  assert.equal(result.basePrice, 9500, 'Should use available Web B base price');
  assert.equal(result.price, Math.round(9500 * 1.25), 'Should apply 25% markup');
});

test('compareVariantPricing selects cheaper base price with markup when both sources are in stock', () => {
  // Example from user: product priced 2,990 on one and 2,550 on the other
  const varA = { basePrice: 2990, available: true };
  const varB = { basePrice: 2550, available: true };

  const result = compareVariantPricing(varA, varB);
  assert.equal(result.available, true);
  assert.equal(result.basePrice, 2550, 'Should select cheaper base price (2550)');
  assert.equal(result.price, Math.round(2550 * 1.25));
  assert.equal(result.bestSource, 'B');
});

test('compareVariantPricing selects Web A when it is cheaper and both are in stock', () => {
  const varA = { basePrice: 8000, available: true };
  const varB = { basePrice: 9200, available: true };

  const result = compareVariantPricing(varA, varB);
  assert.equal(result.available, true);
  assert.equal(result.basePrice, 8000, 'Should select cheaper base price from Web A (8000)');
  assert.equal(result.price, Math.round(8000 * 1.25));
  assert.equal(result.bestSource, 'A');
});

test('compareVariantPricing marks as out of stock only if both sources are out of stock', () => {
  const varA = { basePrice: 15000, available: false };
  const varB = { basePrice: 14000, available: false };

  const result = compareVariantPricing(varA, varB);
  assert.equal(result.available, false);
  assert.equal(result.basePrice, 14000, 'Should still pick cheaper base price for pre-orders');
  assert.equal(result.price, Math.round(14000 * 1.25));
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
  assert.equal(mergedSauvage.price, Math.round(14000 * 1.25), 'Price should be basePrice * 1.25');

  const mergedAventus = merged.find((p) => p.name === 'Aventus');
  assert.ok(mergedAventus);
  assert.equal(mergedAventus.available, true);
  assert.equal(mergedAventus.price, Math.round(35000 * 1.25));
});
