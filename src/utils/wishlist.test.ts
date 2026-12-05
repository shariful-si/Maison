import test from 'node:test';
import assert from 'node:assert/strict';
import type { FragranceProduct } from '../data/catalog';
import {
  addWishlistId,
  normalizeWishlistIds,
  removeWishlistId,
  resolveWishlistProducts,
  toggleWishlistId,
} from './wishlist';

const sampleProduct = (id: string, name: string): FragranceProduct => ({
  id,
  brand: 'Maison Test',
  name,
  concentration: 'Eau de Parfum · 100ML',
  category: 'niche',
  price: 25000,
  available: true,
  img: '/assets/bottles/bleu-de-chanel-edp.png',
  images: ['/assets/bottles/bleu-de-chanel-edp.png'],
  desc: 'Test fragrance',
  top: 'Bergamot',
  heart: 'Jasmine',
  base: 'Sandalwood',
  longevity: '10+ Hours',
  sillage: 'Commanding Projection',
  seasonHint: 'all',
  popularityRank: 1,
  variations: [
    {
      id: `${id}-100`,
      label: '100ML · Eau de Parfum',
      price: 25000,
      available: true,
      note: 'In Stock',
    },
  ],
});

test('normalizeWishlistIds deduplicates, trims, and ignores invalid entries', () => {
  assert.deepEqual(
    normalizeWishlistIds([' bdc ', '', null, 123, 'bdc', 'aventus', '  ']),
    ['bdc', 'aventus']
  );
  assert.deepEqual(normalizeWishlistIds('not-an-array'), []);
});

test('addWishlistId prepends new IDs without duplicating existing IDs', () => {
  assert.deepEqual(addWishlistId(['aventus'], 'bdc'), ['bdc', 'aventus']);
  assert.deepEqual(addWishlistId(['bdc', 'aventus'], 'aventus'), ['bdc', 'aventus']);
  assert.deepEqual(addWishlistId(['bdc'], '   '), ['bdc']);
});

test('removeWishlistId removes matching ID cleanly', () => {
  assert.deepEqual(removeWishlistId(['bdc', 'aventus', 'naxos'], 'aventus'), ['bdc', 'naxos']);
  assert.deepEqual(removeWishlistId(['bdc'], 'missing'), ['bdc']);
});

test('toggleWishlistId adds absent ID and removes present ID', () => {
  const afterAdd = toggleWishlistId(['aventus'], 'bdc');
  assert.deepEqual(afterAdd, ['bdc', 'aventus']);
  const afterRemove = toggleWishlistId(afterAdd, 'aventus');
  assert.deepEqual(afterRemove, ['bdc']);
});

test('resolveWishlistProducts maps saved IDs to catalog items in saved order', () => {
  const catalog = [
    sampleProduct('aventus', 'Aventus'),
    sampleProduct('bdc', 'Bleu de Chanel'),
    sampleProduct('naxos', 'XJ 1861 Naxos'),
  ];
  const resolved = resolveWishlistProducts(['naxos', 'unknown-id', 'aventus'], catalog);
  assert.deepEqual(
    resolved.map((p) => p.id),
    ['naxos', 'aventus']
  );
});
