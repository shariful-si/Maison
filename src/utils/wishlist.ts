import type { FragranceProduct } from '../data/catalog';

export function normalizeWishlistIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

export function addWishlistId(ids: string[], productId: string): string[] {
  const trimmed = productId.trim();
  if (!trimmed) return ids;
  if (ids.includes(trimmed)) return ids;
  return [trimmed, ...ids];
}

export function removeWishlistId(ids: string[], productId: string): string[] {
  return ids.filter((id) => id !== productId);
}

export function toggleWishlistId(ids: string[], productId: string): string[] {
  const trimmed = productId.trim();
  if (!trimmed) return ids;
  if (ids.includes(trimmed)) {
    return removeWishlistId(ids, trimmed);
  }
  return addWishlistId(ids, trimmed);
}

export function resolveWishlistProducts(
  ids: string[],
  catalog: FragranceProduct[]
): FragranceProduct[] {
  if (!ids.length || !catalog.length) return [];
  const byId = new Map<string, FragranceProduct>();
  for (const product of catalog) {
    byId.set(product.id, product);
  }
  const resolved: FragranceProduct[] = [];
  for (const id of ids) {
    const match = byId.get(id);
    if (match) resolved.push(match);
  }
  return resolved;
}
