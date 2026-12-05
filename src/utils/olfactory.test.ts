import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNotes, parseLongevityMetric, parseSillageMetric, OLFACTORY_STAGES } from './olfactory';

test('parseNotes correctly parses comma-separated fragrance notes', () => {
  const result = parseNotes('Bergamot, Mandarin, Aromatic Spice');
  assert.deepEqual(result, ['Bergamot', 'Mandarin', 'Aromatic Spice']);
});

test('parseNotes handles slash and semicolon delimiters', () => {
  const result = parseNotes('Lavender / Cardamom ; Pink Pepper • Cedarwood');
  assert.deepEqual(result, ['Lavender', 'Cardamom', 'Pink Pepper', 'Cedarwood']);
});

test('parseNotes strips common prefixes and trims whitespace', () => {
  const result = parseNotes('Top Notes: Bergamot, Sicilian Lemon, Crisp Apple.');
  assert.deepEqual(result, ['Bergamot', 'Sicilian Lemon', 'Crisp Apple']);
});

test('parseNotes handles empty or null input gracefully', () => {
  assert.deepEqual(parseNotes(''), []);
  assert.deepEqual(parseNotes(null), []);
  assert.deepEqual(parseNotes(undefined), []);
});

test('parseLongevityMetric scores correctly across duration ranges', () => {
  const high = parseLongevityMetric('10 - 14 Hours');
  assert.equal(high.level, 5);

  const regular = parseLongevityMetric('8 - 12 Hours');
  assert.equal(regular.level, 4);

  const moderate = parseLongevityMetric('6 - 8 Hours');
  assert.equal(moderate.level, 3);
});

test('parseSillageMetric evaluates projection levels', () => {
  const strong = parseSillageMetric('Strong to Beast');
  assert.equal(strong.level, 4);

  const moderate = parseSillageMetric('Moderate to Strong');
  assert.equal(moderate.level, 3);

  const intimate = parseSillageMetric('Intimate skin scent');
  assert.equal(intimate.level, 2);
});

test('OLFACTORY_STAGES provides complete three-tier metadata', () => {
  assert.ok(OLFACTORY_STAGES.top);
  assert.ok(OLFACTORY_STAGES.heart);
  assert.ok(OLFACTORY_STAGES.base);
  assert.equal(OLFACTORY_STAGES.top.timeline, '0 – 30 min');
  assert.equal(OLFACTORY_STAGES.heart.timeline, '30 min – 4 hrs');
  assert.equal(OLFACTORY_STAGES.base.timeline, '4 – 10+ hrs');
});
