export interface OlfactoryStageInfo {
  key: 'top' | 'heart' | 'base';
  title: string;
  frenchTitle: string;
  phase: string;
  timeline: string;
  badge: string;
  character: string;
  evaporationRate: string;
}

export const OLFACTORY_STAGES: Record<'top' | 'heart' | 'base', OlfactoryStageInfo> = {
  top: {
    key: 'top',
    title: 'Top Notes',
    frenchTitle: 'Notes de Tête',
    phase: 'Opening Impression',
    timeline: '0 – 30 min',
    badge: 'Opening',
    character: 'Luminous, volatile citrus, aromatic herbs and sparkling accords that introduce the composition.',
    evaporationRate: 'Fast Evaporation',
  },
  heart: {
    key: 'heart',
    title: 'Heart Notes',
    frenchTitle: 'Notes de Cœur',
    phase: 'Core Identity',
    timeline: '30 min – 4 hrs',
    badge: 'Heart',
    character: 'The authentic signature and soul—composed of rich florals, warm spices, and full-bodied woods.',
    evaporationRate: 'Medium Evaporation',
  },
  base: {
    key: 'base',
    title: 'Base Notes',
    frenchTitle: 'Notes de Fond',
    phase: 'Dry Down & Sillage',
    timeline: '4 – 10+ hrs',
    badge: 'Base',
    character: 'The lingering foundation—luxurious ambers, grounding woods, and sensual musks that bond with skin heat.',
    evaporationRate: 'Slow Evaporation',
  },
};

/**
 * Parses raw fragrance note strings (comma, slash, semicolon, or bullet separated)
 * into clean, distinctive ingredient tokens.
 */
export function parseNotes(rawNotes?: string | null): string[] {
  if (!rawNotes || typeof rawNotes !== 'string') return [];

  // Remove common prefix markers like "Top Notes:", "Notes:"
  const clean = rawNotes
    .replace(/^(top|heart|middle|base)\s*notes?\s*[:\-]\s*/i, '')
    .trim();

  // Split on comma, slash, bullet, or semicolon
  const tokens = clean
    .split(/[,;/•·|]+/)
    .map((item) => item.replace(/^[•·\-\s]+|[.\s]+$/g, '').trim())
    .filter((item) => item.length > 0);

  // De-duplicate while preserving casing
  const seen = new Set<string>();
  const result: string[] = [];
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      // Ensure proper capitalization for display
      const formatted = token.charAt(0).toUpperCase() + token.slice(1);
      result.push(formatted);
    }
  }

  return result;
}

export interface LongevityMetric {
  raw: string;
  level: number; // 1 to 5
  maxLevel: number;
  label: string;
  durationText: string;
}

export function parseLongevityMetric(raw?: string | null): LongevityMetric {
  const text = (raw || '8 - 12 Hours').trim();
  const lower = text.toLowerCase();

  let level = 4;
  let durationText = '8–12 Hours';
  let label = 'Long-Lasting';

  if (lower.includes('12+') || lower.includes('10-14') || lower.includes('14') || lower.includes('all-day') || lower.includes('eternal')) {
    level = 5;
    durationText = '10–14+ Hours';
    label = 'Exceptional Longevity';
  } else if (lower.includes('8') && lower.includes('12')) {
    level = 4;
    durationText = '8–12 Hours';
    label = 'Long-Lasting';
  } else if (lower.includes('6') && lower.includes('8')) {
    level = 3;
    durationText = '6–8 Hours';
    label = 'Moderate Longevity';
  } else if (lower.includes('4') && lower.includes('6')) {
    level = 2;
    durationText = '4–6 Hours';
    label = 'Subtle Duration';
  } else if (lower.includes('2') || lower.includes('3')) {
    level = 1;
    durationText = '2–4 Hours';
    label = 'Light Eau Duration';
  }

  return {
    raw: text,
    level,
    maxLevel: 5,
    label,
    durationText: text || durationText,
  };
}

export interface SillageMetric {
  raw: string;
  level: number; // 1 to 4
  maxLevel: number;
  label: string;
  description: string;
}

export function parseSillageMetric(raw?: string | null): SillageMetric {
  const text = (raw || 'Moderate to Strong').trim();
  const lower = text.toLowerCase();

  let level = 3;
  let label = 'Moderate to Strong';
  let description = "Radiates gracefully within an arm's reach (1–2 meters).";

  if (lower.includes('beast') || lower.includes('enormous') || (lower.includes('strong') && !lower.includes('moderate'))) {
    level = 4;
    label = 'Commanding Trail';
    description = 'Leaves a memorable, room-filling olfactory presence.';
  } else if (lower.includes('moderate') || lower.includes('medium')) {
    level = 3;
    label = lower.includes('strong') ? 'Moderate to Strong' : 'Balanced Sillage';
    description = "Radiates gracefully within an arm's reach (1–2 meters).";
  } else if (lower.includes('intimate') || lower.includes('skin') || lower.includes('soft') || lower.includes('subtle')) {
    level = 2;
    label = 'Intimate Aura';
    description = 'Stays close to skin, creating a delicate personal halo.';
  }

  return {
    raw: text,
    level,
    maxLevel: 4,
    label: text || label,
    description,
  };
}
