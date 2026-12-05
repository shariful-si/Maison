import {
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Heart,
  Package,
  Search,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { HomeFooter } from '../components/Footer';
import { FragranceImage } from '../components/FragranceImage';
import { HomeNavbar } from '../components/Navbar';
import { FragranceCategory, FragranceProduct, useStore } from '../context/StoreContext';
import { CLIENT_REVIEWS, TRUST_PILLARS } from '../data/catalog';

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 120, damping: 25 };

const CATEGORIES: Array<{ id: 'all' | FragranceCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'men', label: 'Men' },
  { id: 'women', label: 'Women' },
  { id: 'unisex', label: 'Unisex' },
  { id: 'niche', label: 'Niche' },
];

const FEATURED_HOUSES = [
  'All',
  'Parfums de Marly',
  'Rabanne',
  'Carolina Herrera',
  'Giorgio Armani',
  'Dolce & Gabbana',
  'Jean Paul Gaultier',
  'Yves Saint Laurent',
  'Xerjoff',
  'Nishane',
  'Davidoff',
];

function TrustIcon({ kind }: { kind: (typeof TRUST_PILLARS)[number]['icon'] }) {
  const cls = 'w-6 h-6 mx-auto mb-5 text-light-outline dark:text-dark-outline';
  switch (kind) {
    case 'shield':
      return <ShieldCheck className={cls} strokeWidth={1.15} />;
    case 'handbag':
      return <Package className={cls} strokeWidth={1.15} />;
    case 'card':
      return <CreditCard className={cls} strokeWidth={1.15} />;
    case 'delivery':
      return <Truck className={cls} strokeWidth={1.15} />;
  }
}

function SeasonalCarousel({
  title,
  subtitle,
  items,
  onSelect,
  isInWishlist,
  onToggleWishlist,
}: {
  title: string;
  subtitle: string;
  items: FragranceProduct[];
  onSelect: (id: string) => void;
  isInWishlist: (id: string) => boolean;
  onToggleWishlist: (id: string) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);

  const scrollByDir = (dir: 'left' | 'right') => {
    if (!railRef.current) return;
    const delta = railRef.current.clientWidth * 0.7;
    railRef.current.scrollBy({
      left: dir === 'left' ? -delta : delta,
      behavior: 'smooth',
    });
  };

  if (items.length === 0) return null;

  return (
    <div className="mb-20 md:mb-28 last:mb-8">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 lg:px-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={SPRING_TRANSITION}
          className="flex items-end justify-between mb-10"
        >
          <div>
            <p className="font-body text-xs font-medium tracking-[-0.005em] text-light-outline dark:text-dark-outline mb-2">
              {subtitle}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl md:text-[34px] font-semibold tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface">
              {title}
            </h2>
          </div>

          <div className="hidden md:flex gap-3">
            <button
              type="button"
              aria-label={`Scroll ${title} left`}
              onClick={() => scrollByDir('left')}
              className="w-10 h-10 border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors duration-300"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.25} />
            </button>
            <button
              type="button"
              aria-label={`Scroll ${title} right`}
              onClick={() => scrollByDir('right')}
              className="w-10 h-10 border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors duration-300"
            >
              <ArrowRight className="w-4 h-4" strokeWidth={1.25} />
            </button>
          </div>
        </motion.div>

        <div
          ref={railRef}
          className="flex items-stretch gap-5 sm:gap-6 md:gap-8 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
        >
          {items.map((p) => {
            const saved = isInWishlist(p.id);
            return (
              <article
                key={p.id}
                className="relative flex-shrink-0 w-[74vw] sm:w-[270px] md:w-[295px] snap-start border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-300 flex flex-col"
              >
                <button
                  type="button"
                  aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
                  aria-pressed={saved}
                  onClick={() => onToggleWishlist(p.id)}
                  className={`absolute top-3 right-3 z-10 w-10 h-10 flex items-center justify-center border transition-colors ${
                    saved
                      ? 'bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary dark:border-dark-primary'
                      : 'bg-light-surface/90 dark:bg-dark-surface/90 border-light-outline-variant dark:border-dark-outline-variant text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${saved ? 'fill-current' : ''}`}
                    strokeWidth={1.4}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onSelect(p.id)}
                  className="flex-1 flex flex-col text-left"
                >
                  <div className="aspect-[4/5] w-full bg-light-surface-container-low dark:bg-dark-surface-container p-9 sm:p-10 flex items-center justify-center relative">
                    <FragranceImage
                      src={p.img}
                      alt={p.name}
                      className="w-[70%] h-[70%] object-contain"
                    />
                    {!p.available && (
                      <span className="absolute top-4 left-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-2.5 py-1 font-body text-[10px] font-medium tracking-[0.02em]">
                        Pre-Order
                      </span>
                    )}
                  </div>

                  <div className="w-full flex-1 px-6 py-7 flex flex-col justify-between gap-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="space-y-2">
                      <span className="block font-body text-[11px] font-medium tracking-[0.04em] uppercase text-light-outline dark:text-dark-outline truncate">
                        {p.brand}
                      </span>
                      <h3 className="font-headline text-[17px] font-semibold leading-snug tracking-[-0.015em] text-light-on-surface dark:text-dark-on-surface line-clamp-2 min-h-[2.95rem]">
                        {p.name}
                      </h3>
                      <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {p.concentration}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-between">
                      <span className="font-body text-[15px] font-semibold tracking-[-0.01em] tabular-nums">
                        ৳ {p.price.toLocaleString('en-US')}
                      </span>
                      <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                        {p.available ? 'In Stock' : 'Reserve'}
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function HomePage() {
  const {
    products,
    isLoadingCatalog,
    catalogError,
    reloadCatalog,
    navigate,
    isInWishlist,
    toggleWishlist,
  } = useStore();
  const [activeCategory, setActiveCategory] = useState<'all' | FragranceCategory>('all');
  const [activeProfile, setActiveProfile] = useState<string>('All');
  const [activeBrand, setActiveBrand] = useState<string>('All');
  const [collectionQuery, setCollectionQuery] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'popularity' | 'price-asc' | 'price-desc' | 'name'>(
    'popularity'
  );
  const [visibleCount, setVisibleCount] = useState<number>(18);

  const winterProducts = useMemo(() => {
    const winter = products.filter((p) => p.seasonHint === 'winter');
    return (winter.length >= 6 ? winter : products).slice(0, 14);
  }, [products]);

  const summerProducts = useMemo(() => {
    const summer = products.filter((p) => p.seasonHint === 'summer');
    return (summer.length >= 6 ? summer : products.slice(14)).slice(0, 14);
  }, [products]);

  const allBrands = useMemo(() => {
    const set = new Set<string>(FEATURED_HOUSES.filter((b) => b !== 'All'));
    for (const p of products) {
      set.add(p.brand);
    }
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [products]);

  const getScentProfile = (p: FragranceProduct): string => {
    const text = `${p.name} ${p.top} ${p.heart} ${p.base} ${p.desc}`.toLowerCase();
    if (/\b(oud|sandalwood|cedar|wood|vetiver|patchouli|pine|cypress|cashmere|oakmoss)\b/.test(text)) {
      return 'Woody';
    }
    if (/\b(floral|rose|jasmine|blossom|peony|iris|lavender|violet|lily|orchid|tuberose)\b/.test(text)) {
      return 'Floral';
    }
    if (/\b(citrus|bergamot|lemon|mandarin|orange|grapefruit|lime|neroli|yuzu)\b/.test(text)) {
      return 'Citrus';
    }
    if (/\b(amber|vanilla|spice|sinnamon|cardamom|pepper|musk|leather|tobacco|incense|oriental|balsam|tonka)\b/.test(text)) {
      return 'Oriental';
    }
    if (/\b(aquatic|marine|water|sea|ocean|blue|fresh|mint|cucumber|ozone)\b/.test(text)) {
      return 'Fresh';
    }
    return 'Woody';
  };

  const filteredCatalog = useMemo(() => {
    const q = collectionQuery.trim().toLowerCase();
    const base = products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (activeProfile !== 'All' && getScentProfile(p) !== activeProfile) return false;
      if (activeBrand !== 'All' && p.brand !== activeBrand) return false;
      if (inStockOnly && !p.available) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.concentration.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'name') {
      return [...base].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...base].sort((a, b) => (a.popularityRank ?? 999) - (b.popularityRank ?? 999));
  }, [products, activeCategory, activeProfile, activeBrand, inStockOnly, collectionQuery, sortBy]);

  const visibleCatalog = useMemo(
    () => filteredCatalog.slice(0, visibleCount),
    [filteredCatalog, visibleCount]
  );

  const handleCategoryChange = (cat: 'all' | FragranceCategory) => {
    setActiveCategory(cat);
    setVisibleCount(18);
  };

  const handleBrandChange = (brand: string) => {
    setActiveBrand(brand);
    setVisibleCount(18);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <HomeNavbar />

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="min-h-[68svh] md:min-h-[76svh] flex flex-col items-center justify-center px-5 sm:px-8 md:px-12 lg:px-16 relative overflow-hidden border-b border-light-outline-variant dark:border-dark-outline-variant">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9 }}
            className="relative z-10 text-center max-w-4xl mx-auto py-20 md:py-28"
          >
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_TRANSITION, delay: 0.08 }}
              className="font-display text-3xl sm:text-5xl md:text-[54px] font-semibold tracking-[-0.03em] leading-[1.08] text-light-on-surface dark:text-dark-on-surface max-w-3xl mx-auto text-balance"
            >
              Authentic luxury fragrances, curated and delivered.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_TRANSITION, delay: 0.2 }}
              className="font-body text-base sm:text-xl md:text-2xl font-normal tracking-[-0.015em] text-light-outline dark:text-dark-outline max-w-xl mx-auto mt-4 text-balance"
            >
              With an experience you&apos;ll never forget.
            </motion.p>

            <motion.button
              type="button"
              onClick={() => navigate({ page: 'home', anchor: 'collection' })}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.36 }}
              className="inline-block mt-10 md:mt-12 font-body text-xs sm:text-[13px] font-medium tracking-[-0.005em] border border-light-primary dark:border-dark-primary px-9 sm:px-11 py-3.5 hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors duration-300"
            >
              Explore the Collection
            </motion.button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.3, duration: 1 }}
            className="hidden sm:block absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-none"
            aria-hidden="true"
          >
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-px h-10 bg-gradient-to-b from-transparent via-light-outline/50 dark:via-dark-outline/50 to-transparent"
            />
          </motion.div>
        </section>

        {/* Seasonal Curations Carousels */}
        <section
          id="curations"
          className="pt-20 md:pt-28 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant"
        >
          <SeasonalCarousel
            title="Winter Selection"
            subtitle="Maison de L'Original's"
            items={winterProducts}
            onSelect={(id) => navigate({ page: 'product', id })}
            isInWishlist={isInWishlist}
            onToggleWishlist={toggleWishlist}
          />
          <SeasonalCarousel
            title="Summer Selection"
            subtitle="Maison de L'Original's"
            items={summerProducts}
            onSelect={(id) => navigate({ page: 'product', id })}
            isInWishlist={isInWishlist}
            onToggleWishlist={toggleWishlist}
          />
        </section>

        {/* Collection Section */}
        <section
          id="collection"
          className="py-20 md:py-32 px-5 sm:px-8 md:px-12 lg:px-16 border-b border-light-outline-variant dark:border-dark-outline-variant"
        >
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={SPRING_TRANSITION}
              className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10"
            >
              <div>
                <p className="font-body text-xs font-medium tracking-[-0.005em] text-light-outline dark:text-dark-outline mb-2">
                  Haute Parfumerie · Dhaka
                </p>
                <h2 className="font-display text-3xl sm:text-4xl md:text-[42px] font-semibold tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface">
                  All Fragrances
                </h2>
              </div>
              <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline tabular-nums">
                {isLoadingCatalog ? 'Curating collection...' : `${filteredCatalog.length} fragrances`}
              </span>
            </motion.div>

            {/* Inline Search + Filters */}
            <div className="flex flex-col gap-6 pb-8 mb-12 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="relative">
                <Search
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-light-outline dark:text-dark-outline"
                  strokeWidth={1.4}
                />
                <input
                  type="text"
                  value={collectionQuery}
                  onChange={(e) => {
                    setCollectionQuery(e.target.value);
                    setVisibleCount(18);
                  }}
                  placeholder="Search by fragrance name, house, or concentration..."
                  className="w-full bg-transparent border-b border-light-outline-variant dark:border-dark-outline-variant py-3 pl-8 pr-8 font-body text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline/60 dark:placeholder:text-dark-outline/60 focus:outline-none focus:border-light-primary dark:focus:border-dark-primary transition-colors"
                />
                {collectionQuery && (
                  <button
                    type="button"
                    aria-label="Clear filter search"
                    onClick={() => {
                      setCollectionQuery('');
                      setVisibleCount(18);
                    }}
                    className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary"
                  >
                    <X className="w-4 h-4" strokeWidth={1.4} />
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-5 pb-8 mb-12 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {CATEGORIES.map((cat) => {
                      const active = activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleCategoryChange(cat.id)}
                          className={`border px-4 sm:px-5 py-2 font-body text-xs font-medium tracking-[-0.005em] whitespace-nowrap transition-colors duration-200 ${
                            active
                              ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                              : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setInStockOnly((prev) => !prev);
                        setVisibleCount(18);
                      }}
                      className={`border px-4 py-2 font-body text-xs font-medium tracking-[-0.005em] whitespace-nowrap transition-colors duration-200 ${
                        inStockOnly
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant text-light-outline dark:text-dark-outline hover:border-light-primary dark:hover:border-dark-primary'
                      }`}
                    >
                      In Stock Only
                    </button>

                    <select
                      aria-label="Filter by house"
                      value={activeBrand}
                      onChange={(e) => handleBrandChange(e.target.value)}
                      className="w-full sm:w-auto border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-2 font-body text-xs font-medium text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                    >
                      {allBrands.map((b) => (
                        <option key={b} value={b}>
                          {b === 'All' ? 'All Houses' : b}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Sort fragrances"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(
                          e.target.value as 'popularity' | 'price-asc' | 'price-desc' | 'name'
                        )
                      }
                      className="w-full sm:w-auto border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-4 py-2 font-body text-xs font-medium text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                    >
                      <option value="popularity">Sort: Popularity</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                      <option value="name">Name: A — Z</option>
                    </select>
                  </div>
                </div>

                {/* Scent Profile Visual Filter Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline mr-2">
                    Scent Profile:
                  </span>
                  {['All', 'Woody', 'Floral', 'Citrus', 'Oriental', 'Fresh'].map((profile) => {
                    const active = activeProfile === profile;
                    return (
                      <button
                        key={profile}
                        type="button"
                        onClick={() => {
                          setActiveProfile(profile);
                          setVisibleCount(18);
                        }}
                        className={`border px-3.5 py-1.5 font-body text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                          active
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                            : 'border-light-outline-variant dark:border-dark-outline-variant text-light-outline dark:text-dark-outline hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        {profile === 'All' ? 'All Profiles' : profile}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline mr-1">
                  Signature Houses:
                </span>
                {FEATURED_HOUSES.slice(0, 7).map((house) => {
                  const active = activeBrand === house;
                  return (
                    <button
                      key={house}
                      type="button"
                      onClick={() => handleBrandChange(house)}
                      className={`border px-3 py-1.5 font-body text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant text-light-outline dark:text-dark-outline hover:border-light-primary dark:hover:border-dark-primary'
                      }`}
                    >
                      {house}
                    </button>
                  );
                })}
              </div>
            </div>

            {catalogError ? (
              <div className="border border-light-outline-variant dark:border-dark-outline-variant p-12 text-center flex flex-col items-center gap-5">
                <p className="font-headline text-xl font-semibold tracking-[-0.015em]">{catalogError}</p>
                <button
                  type="button"
                  onClick={() => void reloadCatalog()}
                  className="border border-light-primary dark:border-dark-primary px-8 py-3 font-body text-xs font-medium"
                >
                  Retry
                </button>
              </div>
            ) : isLoadingCatalog ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="border border-light-outline-variant dark:border-dark-outline-variant animate-pulse"
                  >
                    <div className="aspect-[4/5] bg-light-surface-container-low dark:bg-dark-surface-container" />
                    <div className="p-7 space-y-4">
                      <div className="h-3 w-24 bg-light-surface-container dark:bg-dark-surface-container-high" />
                      <div className="h-6 w-3/4 bg-light-surface-container dark:bg-dark-surface-container-high" />
                      <div className="h-4 w-1/2 bg-light-surface-container dark:bg-dark-surface-container-high" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="border border-light-outline-variant dark:border-dark-outline-variant p-12 text-center flex flex-col items-center gap-6">
                <p className="font-headline text-2xl font-semibold tracking-[-0.02em]">
                  No fragrances match your selected criteria.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setActiveProfile('All');
                    setActiveBrand('All');
                    setCollectionQuery('');
                    setInStockOnly(false);
                  }}
                  className="border border-light-primary dark:border-dark-primary px-8 py-3 font-body text-xs font-medium"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 md:gap-10 items-stretch">
                  {visibleCatalog.map((p, idx) => {
                    const saved = isInWishlist(p.id);
                    return (
                      <motion.article
                        key={p.id}
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: '-40px' }}
                        transition={{ ...SPRING_TRANSITION, delay: Math.min((idx % 3) * 0.06, 0.2) }}
                        className="relative h-full flex flex-col border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-300"
                      >
                        <button
                          type="button"
                          aria-label={
                            saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`
                          }
                          aria-pressed={saved}
                          onClick={() => toggleWishlist(p.id)}
                          className={`absolute top-3 right-3 z-10 w-10 h-10 flex items-center justify-center border transition-colors ${
                            saved
                              ? 'bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary dark:border-dark-primary'
                              : 'bg-light-surface/90 dark:bg-dark-surface/90 border-light-outline-variant dark:border-dark-outline-variant text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${saved ? 'fill-current' : ''}`}
                            strokeWidth={1.4}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => navigate({ page: 'product', id: p.id })}
                          className="w-full h-full flex flex-col text-left"
                        >
                          <div className="w-full aspect-[4/5] bg-light-surface-container-low dark:bg-dark-surface-container p-9 sm:p-10 relative flex items-center justify-center">
                            <FragranceImage
                              src={p.img}
                              alt={p.name}
                              className="w-[70%] h-[70%] object-contain"
                            />
                            {!p.available && (
                              <span className="absolute top-4 left-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-3 py-1 font-body text-[10px] font-medium tracking-[0.02em]">
                                Sold Out · Pre-Order
                              </span>
                            )}
                          </div>

                          <div className="w-full p-6 sm:p-7 md:p-8 border-t border-light-outline-variant dark:border-dark-outline-variant flex-1 flex flex-col justify-between gap-5">
                            <div className="space-y-2">
                              <span className="block font-body text-[11px] font-medium tracking-[0.04em] uppercase text-light-outline dark:text-dark-outline">
                                {p.brand}
                              </span>
                              <h3 className="font-headline text-lg md:text-[19px] font-semibold leading-snug tracking-[-0.015em] text-light-on-surface dark:text-dark-on-surface">
                                {p.name}
                              </h3>
                              <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-0.5">
                                {p.concentration}
                              </p>
                            </div>

                            <div className="flex items-center justify-between pt-5 border-t border-light-outline-variant dark:border-dark-outline-variant">
                              <span className="font-body text-[15px] font-semibold tracking-[-0.01em] tabular-nums">
                                ৳ {p.price.toLocaleString('en-US')}
                              </span>
                              <span
                                className={`font-body text-xs font-medium ${
                                  p.available
                                    ? 'text-light-on-surface dark:text-dark-on-surface'
                                    : 'text-light-outline dark:text-dark-outline'
                                }`}
                              >
                                {p.available ? 'In Stock' : 'Pre-Order'}
                              </span>
                            </div>
                          </div>
                        </button>
                      </motion.article>
                    );
                  })}
                </div>

                {visibleCount < filteredCatalog.length && (
                  <div className="mt-16 flex flex-col items-center gap-4">
                    <p className="font-body text-xs text-light-outline dark:text-dark-outline tabular-nums">
                      Showing {visibleCatalog.length} of {filteredCatalog.length} fragrances
                    </p>
                    <div className="relative inline-flex items-center justify-center group">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1.5 bg-light-primary/25 dark:bg-dark-primary/35 blur-md animate-explore-halo transition-opacity duration-300 group-hover:opacity-90"
                      />
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + 18)}
                        className="relative overflow-hidden bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary border border-light-primary dark:border-dark-primary px-11 py-4 font-body text-xs font-semibold tracking-[-0.005em] shadow-[0_6px_28px_rgba(0,0,0,0.18)] dark:shadow-[0_0_28px_rgba(255,255,255,0.22)] hover:opacity-92 transition-all duration-200 active:scale-[0.99]"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 dark:via-black/15 to-transparent animate-explore-sheen"
                        />
                        <span className="relative z-10">Explore More Fragrances</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Our Promise — Clean Borderless Typography */}
        <section
          id="trust"
          className="py-24 md:py-36 px-5 sm:px-8 md:px-12 lg:px-16 bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant"
        >
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={SPRING_TRANSITION}
              className="text-center max-w-2xl mx-auto mb-16 md:mb-20"
            >
              <p className="font-body text-xs font-medium text-light-outline dark:text-dark-outline mb-3">
                Our Promise
              </p>
              <h2 className="font-display text-4xl sm:text-5xl md:text-[54px] font-semibold tracking-[-0.03em] leading-[1.06] text-light-on-surface dark:text-dark-on-surface mb-4">
                100% Authentic
              </h2>
              <p className="font-body text-lg sm:text-xl md:text-2xl font-normal tracking-[-0.015em] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed text-balance">
                If you can prove a bottle is fake, we pay you 10x back.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 md:gap-10">
              {TRUST_PILLARS.map((item, idx) => (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ ...SPRING_TRANSITION, delay: Math.min(idx * 0.08, 0.3) }}
                  className="text-center"
                >
                  <TrustIcon kind={item.icon} />
                  <h3 className="font-headline text-[17px] font-semibold tracking-[-0.015em] text-light-on-surface dark:text-dark-on-surface mb-2.5">
                    {item.title}
                  </h3>
                  <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed max-w-xs mx-auto">
                    {item.description}
                  </p>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* The Maison */}
        <section
          id="maison"
          className="py-24 md:py-36 px-5 sm:px-8 md:px-12 lg:px-16 border-b border-light-outline-variant dark:border-dark-outline-variant"
        >
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={SPRING_TRANSITION}
              className="grid grid-cols-1 md:grid-cols-2 gap-14 md:gap-24 items-start"
            >
              <div>
                <p className="font-body text-xs font-medium text-light-outline dark:text-dark-outline mb-3">
                  The Maison
                </p>
                <h2 className="font-display text-3xl sm:text-4xl md:text-[42px] font-semibold tracking-[-0.025em] mb-8 md:mb-10 leading-[1.1]">
                  A Curated Luxury Event
                </h2>
                <div className="space-y-6">
                  <p className="font-body text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Maison de L&apos;Original brings the world&apos;s most distinguished fragrances
                    to Bangladesh. Every order is not just a purchase, it is an experience.
                  </p>
                  <p className="font-body text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    From the moment you place your order to the moment you open your package, every
                    detail is considered. Your fragrance arrives in an exclusive Maison de
                    L&apos;Original handbag, sealed with our signature wax seal, accompanied by a
                    handwritten thank you note, membership, and business card.
                  </p>
                  <p className="font-body text-base font-medium tracking-[-0.01em] text-light-on-surface dark:text-dark-on-surface pt-2">
                    We believe fragrance is not merely worn. It is lived.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-10">
                {[
                  {
                    number: '01',
                    title: 'Authenticity First',
                    desc: 'Every bottle verified and sourced from authorized distributors. 100% original, always.',
                  },
                  {
                    number: '02',
                    title: 'Curated Selection',
                    desc: "Hand selected fragrances from the world's most prestigious houses, brought to Dhaka.",
                  },
                  {
                    number: '03',
                    title: 'The Experience',
                    desc: 'Premium packaging, membership and business card, and complimentary delivery. Because you deserve nothing less.',
                  },
                ].map((pillar, idx) => (
                  <motion.div
                    key={pillar.number}
                    initial={{ opacity: 0, y: 15 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ ...SPRING_TRANSITION, delay: idx * 0.1 }}
                    className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-6"
                  >
                    <span className="font-body text-xs font-medium tabular-nums text-light-outline dark:text-dark-outline">
                      {pillar.number}
                    </span>
                    <h3 className="font-headline text-xl font-semibold tracking-[-0.015em] mt-2 mb-2.5">
                      {pillar.title}
                    </h3>
                    <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {pillar.desc}
                    </p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Reviews Section */}
        <section id="reviews" className="py-24 md:py-36 px-5 sm:px-8 md:px-12 lg:px-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={SPRING_TRANSITION}
            className="text-center mb-16"
          >
            <p className="font-body text-xs font-medium text-light-outline dark:text-dark-outline mb-3">
              What Our Clients Say
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-[42px] font-semibold tracking-[-0.025em]">
              Reviews
            </h2>
          </motion.div>

          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
            {CLIENT_REVIEWS.map((review, idx) => (
              <motion.article
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ ...SPRING_TRANSITION, delay: Math.min(idx * 0.06, 0.3) }}
                className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-8"
              >
                <div className="flex gap-1 mb-4" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-3 h-3 fill-light-primary text-light-primary dark:fill-dark-primary dark:text-dark-primary"
                    />
                  ))}
                </div>
                <p className="font-body text-[15px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6">
                  &ldquo;{review.text}&rdquo;
                </p>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-body text-[13px] text-light-on-surface dark:text-dark-on-surface font-medium">
                    {review.name}
                  </span>
                  <span className="font-body text-xs text-light-outline dark:text-dark-outline">
                    {review.date}
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        </section>
      </main>

      <HomeFooter />
    </div>
  );
}
