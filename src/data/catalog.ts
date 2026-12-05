export type FragranceCategory = 'men' | 'women' | 'unisex' | 'niche';

export interface FragranceVariation {
  id: string;
  label: string;
  price: number;
  available: boolean;
  sourceWeb?: 'sundora' | 'perfumeshop' | 'fragrancebd';
  sourceUrl?: string;
  note?: string;
}

export interface FragranceProduct {
  id: string;
  name: string;
  brand: string;
  category: FragranceCategory;
  concentration: string;
  price: number;
  available: boolean;
  img: string;
  images?: string[];
  top: string;
  heart: string;
  base: string;
  longevity?: string;
  sillage?: string;
  desc: string;
  seasonHint?: 'winter' | 'summer' | 'all';
  popularityRank?: number;
  variations?: FragranceVariation[];
  sourceWebs?: string[];
}

export interface ClientReview {
  id: string;
  name: string;
  text: string;
  date: string;
  rating: number;
}

export interface TrustPillar {
  title: string;
  description: string;
  icon: 'shield' | 'handbag' | 'card' | 'delivery';
}

export const CLIENT_REVIEWS: ClientReview[] = [
  {
    id: '1',
    name: 'Farhan Ahmed',
    text: 'The packaging alone feels like unboxing a masterpiece. Seductive longevity and 100% authentic Creed Aventus. Truly unmatched in Dhaka.',
    date: 'November 2026',
    rating: 5,
  },
  {
    id: '2',
    name: 'Tasfia Rahman',
    text: 'Ordered Baccarat Rouge 540 Extrait as a gift. The presentation with the wax seal and handwritten note was breathtaking. Absolute perfection.',
    date: 'November 2026',
    rating: 5,
  },
  {
    id: '3',
    name: 'Zayed Khan',
    text: "Fast delivery in Gulshan and pristine white-background packshots matching the physical bottle. Maison de L'Original is my go-to luxury source.",
    date: 'October 2026',
    rating: 5,
  },
  {
    id: '4',
    name: 'Nabila Chowdhury',
    text: 'Exquisite curation of niche houses. The customer service and authenticity guarantee gives complete peace of mind.',
    date: 'October 2026',
    rating: 5,
  },
];

export const TRUST_PILLARS: TrustPillar[] = [
  {
    title: '100% Authentic',
    description: 'Sourced directly from authorized haute parfumerie distributors with zero compromise.',
    icon: 'shield',
  },
  {
    title: 'Signature Presentation',
    description: 'Delivered in our bespoke Maison handbag, sealed with signature wax and handwritten notes.',
    icon: 'handbag',
  },
  {
    title: 'Secure Transactions',
    description: 'Seamless online checkout or trusted cash on delivery across Bangladesh.',
    icon: 'card',
  },
  {
    title: 'White Glove Delivery',
    description: 'Same-day dispatch in Dhaka and rapid insured shipping nationwide.',
    icon: 'delivery',
  },
];
