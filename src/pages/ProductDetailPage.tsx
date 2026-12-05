import { ArrowLeft, ChevronDown, ChevronUp, Heart, Moon, ShoppingBag, Sun, X } from 'lucide-react';
import { motion } from 'motion/react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { HomeFooter } from '../components/Footer';
import { FragranceImage } from '../components/FragranceImage';
import { OlfactoryPyramid } from '../components/OlfactoryPyramid';
import { useStore } from '../context/StoreContext';

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 120, damping: 25 };

interface ProductDetailPageProps {
  productId: string;
}

export function ProductDetailPage({ productId }: ProductDetailPageProps) {
  const {
    products,
    isLoadingCatalog,
    getProductById,
    navigate,
    isDark,
    toggleTheme,
    bagCount,
    addToBag,
    wishlistCount,
    isInWishlist,
    toggleWishlist,
    submitPreOrder,
  } = useStore();

  const product = getProductById(productId);
  const [activeVarIdx, setActiveVarIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState<'idle' | 'added' | 'preorder'>('idle');
  const [accPerksOpen, setAccPerksOpen] = useState(true);
  const [accAuthOpen, setAccAuthOpen] = useState(false);
  const [preorderModalOpen, setPreorderModalOpen] = useState(false);
  const [preorderHandle, setPreorderHandle] = useState('@');
  const [preorderEmail, setPreorderEmail] = useState('');
  const [preorderSubmitting, setPreorderSubmitting] = useState(false);
  const [preorderConfirmed, setPreorderConfirmed] = useState(false);
  const [preorderError, setPreorderError] = useState<string | null>(null);

  useEffect(() => {
    setActiveVarIdx(0);
    setQty(1);
    setActiveImageIdx(0);
    setAddedFeedback('idle');
  }, [productId]);

  const relatedFragrances = useMemo(() => {
    if (!product) return products.slice(0, 6);
    const sameCategory = products.filter((p) => p.id !== product.id && p.category === product.category);
    const others = products.filter((p) => p.id !== product.id && p.category !== product.category);
    return [...sameCategory, ...others].slice(0, 6);
  }, [products, product]);

  if (isLoadingCatalog && !product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface">
        <p className="font-body text-xs tracking-wide-luxury uppercase text-light-outline dark:text-dark-outline">
          Curating Fragrance Details...
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
        <header className="border-b border-light-outline-variant dark:border-dark-outline-variant px-6 md:px-12 h-20 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            aria-label="Maison de L'Original Home"
            className="flex items-center"
          >
            <img
              src="/assets/maison-wordmark.png"
              alt="Maison de L'Original"
              referrerPolicy="no-referrer"
              className="h-[22px] sm:h-[25px] w-auto object-contain select-none dark:invert"
            />
          </button>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.025em]">Fragrance not found</h1>
          <button
            type="button"
            onClick={() => navigate({ page: 'home', anchor: 'collection' })}
            className="border border-light-primary dark:border-dark-primary px-8 py-3 font-body text-xs font-medium"
          >
            Return to Collection
          </button>
        </div>
      </div>
    );
  }

  const isSaved = isInWishlist(product.id);
  const variations = product.variations ?? [{ id: 'std', label: product.concentration, price: product.price, available: product.available }];
  const activeVariation = variations[activeVarIdx] || variations[0];
  const galleryImages = product.images && product.images.length > 0 ? product.images : [product.img];
  const activeImg = galleryImages[activeImageIdx] || product.img;

  const pushCurrentToBag = () => {
    addToBag({
      id: `${product.id}-${activeVariation.id}`,
      productId: product.id,
      variationId: activeVariation.id,
      brand: product.brand,
      name: product.name,
      spec: activeVariation.label,
      price: activeVariation.price,
      qty,
      isPreOrder: !activeVariation.available,
      img: product.img,
    });
  };

  const handleAddToBag = () => {
    pushCurrentToBag();
    setAddedFeedback(activeVariation.available ? 'added' : 'preorder');
    window.setTimeout(() => setAddedFeedback('idle'), 1500);
  };

  const handleOrderNow = () => {
    pushCurrentToBag();
    navigate({ page: 'checkout' });
  };

  const handlePreorderSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (preorderHandle.trim().length <= 1) {
      setPreorderError('Please enter your Instagram username after @.');
      return;
    }
    setPreorderError(null);
    setPreorderSubmitting(true);
    try {
      await submitPreOrder({
        productId: product.id,
        variationLabel: activeVariation.label,
        instagram: preorderHandle.trim(),
        email: preorderEmail,
      });
      setPreorderConfirmed(true);
      window.setTimeout(() => {
        setPreorderModalOpen(false);
        setPreorderConfirmed(false);
        setPreorderHandle('@');
        setPreorderEmail('');
      }, 1100);
    } catch (err) {
      setPreorderError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setPreorderSubmitting(false);
    }
  };

  const buttonLabel =
    addedFeedback === 'added'
      ? 'Added to Bag'
      : addedFeedback === 'preorder'
        ? 'Pre-Order Added'
        : activeVariation.available
          ? 'Add to Bag'
          : 'Pre-Order Fragrance';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-light-surface/94 dark:bg-dark-surface/94 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 lg:px-16 h-[72px] md:h-20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            aria-label="Maison de L'Original Home"
            className="flex items-center min-w-0"
          >
            <img
              src="/assets/maison-wordmark.png"
              alt="Maison de L'Original"
              referrerPolicy="no-referrer"
              className="h-[22px] sm:h-[26px] w-auto max-w-[54vw] sm:max-w-none object-contain select-none dark:invert"
            />
          </button>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" strokeWidth={1.4} /> : <Moon className="w-4 h-4" strokeWidth={1.4} />}
            </button>

            <button
              type="button"
              aria-label="Open wishlist"
              onClick={() => navigate({ page: 'wishlist' })}
              className="inline-flex items-center justify-center gap-2 h-9 sm:h-10 px-3 sm:px-3.5 border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
            >
              <Heart className="w-4 h-4" strokeWidth={1.4} />
              <span className="font-body text-xs font-medium tabular-nums">{wishlistCount}</span>
            </button>

            <button
              type="button"
              aria-label="Shopping Bag"
              onClick={() => navigate({ page: 'bag' })}
              className="inline-flex items-center justify-center gap-2 h-9 sm:h-10 px-3.5 sm:px-4 border border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.4} />
              <span className="font-body text-xs font-medium tabular-nums">{bagCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 md:px-12 py-12 md:py-16 flex flex-col gap-16">
        {/* Back link */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate({ page: 'home', anchor: 'collection' })}
            className="inline-flex items-center gap-2 font-body text-xs font-medium text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.4} />
            <span>Back to Collection</span>
          </button>
          <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
            Batch Verified · Gulshan Atelier
          </span>
        </div>

        {/* Product Detail Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Gallery */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 flex flex-col gap-4"
          >
            <div className="aspect-square border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-10 md:p-14 relative flex items-center justify-center">
              <FragranceImage
                src={activeImg}
                alt={`${product.name} by ${product.brand}`}
                className="w-[75%] h-[75%] object-contain"
              />
              {!activeVariation.available && (
                <span className="absolute top-4 left-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-3 py-1.5 font-body text-[9px] uppercase tracking-luxury">
                  Sold Out · Pre-Order Open
                </span>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {galleryImages.slice(0, 4).map((src: string, idx: number) => (
                  <button
                    key={src + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-square border bg-light-surface-container-low dark:bg-dark-surface-container p-3 flex items-center justify-center transition-colors ${
                      activeImageIdx === idx
                        ? 'border-light-primary dark:border-dark-primary'
                        : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary'
                    }`}
                  >
                    <FragranceImage
                      src={src}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>

          {/* Details */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_TRANSITION}
            className="lg:col-span-6 flex flex-col gap-7"
          >
            <div className="flex flex-col gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-body text-xs font-medium tracking-[0.04em] uppercase text-light-outline dark:text-dark-outline">
                  {product.brand}
                </span>
                <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                  {activeVariation.note}
                </span>
              </div>
              <h1 className="font-display text-3xl md:text-[42px] font-semibold leading-[1.12] tracking-[-0.025em] text-light-on-surface dark:text-dark-on-surface pt-1">
                {product.name}
              </h1>
              <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pt-0.5">
                {activeVariation.label}
              </p>
              <p className="font-display text-2xl md:text-3xl font-semibold tracking-[-0.02em] tabular-nums pt-3">
                ৳ {activeVariation.price.toLocaleString('en-US')}
              </p>
            </div>

            <p className="font-body text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {product.desc}
            </p>

            {/* Variations */}
            {variations.length > 0 && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-body text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Select Edition / Size
                  </span>
                  <span className="font-body text-xs text-light-outline dark:text-dark-outline">
                    {variations.length} {variations.length === 1 ? 'Option' : 'Options'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {variations.map((v, idx) => {
                    const selected = idx === activeVarIdx;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setActiveVarIdx(idx)}
                        className={`text-left p-4 border transition-colors ${
                          selected
                            ? 'border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container-low'
                            : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span
                            className={`font-body text-[11px] font-medium ${
                              v.available
                                ? 'text-light-on-surface dark:text-dark-on-surface'
                                : 'text-light-outline dark:text-dark-outline'
                            }`}
                          >
                            {v.available ? 'In Stock' : 'Sold Out'}
                          </span>
                          <span className="font-body text-xs tabular-nums font-semibold">
                            ৳ {v.price.toLocaleString('en-US')}
                          </span>
                        </div>
                        <p className="font-headline text-sm font-semibold tracking-[-0.01em]">{v.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pre-Order Arrival Notice */}
            {!activeVariation.available && (
              <div className="border border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-body text-xs font-semibold">
                    Sold Out · Priority Pre-Order
                  </span>
                  <span className="font-body text-xs text-light-outline dark:text-dark-outline">
                    7 to 10 Business Days
                  </span>
                </div>
                <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  This edition is currently awaiting restock at our Gulshan atelier. Reserve your
                  bottle now for our next European air cargo allocation with complimentary Dhaka
                  delivery.
                </p>
              </div>
            )}

            {/* Visual Olfactory Architecture Pyramid & Performance */}
            <OlfactoryPyramid
              top={product.top}
              heart={product.heart}
              base={product.base}
              longevity={product.longevity ?? '8 - 12 Hours'}
              sillage={product.sillage ?? 'Moderate Projection'}
            />

            {/* Purchase Actions */}
            <div className="flex flex-col gap-3">
              <div className="flex items-stretch gap-3">
                <div className="flex items-center border border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    className="w-10 h-12 flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                  >
                    −
                  </button>
                  <span className="w-10 text-center font-body text-sm font-medium tabular-nums">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty((prev) => prev + 1)}
                    className="w-10 h-12 flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleOrderNow}
                  className="flex-1 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-3.5 font-body text-xs font-medium tracking-[-0.005em] hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  {activeVariation.available ? 'Order Now' : 'Reserve Order'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToBag}
                className="w-full inline-flex items-center justify-center gap-2 border border-light-primary dark:border-dark-primary py-3.5 font-body text-xs font-medium tracking-[-0.005em] hover:bg-light-primary hover:text-light-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary transition-colors duration-300"
              >
                <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.4} />
                <span>{buttonLabel}</span>
              </button>

              <button
                type="button"
                aria-pressed={isSaved}
                onClick={() => toggleWishlist(product.id)}
                className={`w-full inline-flex items-center justify-center gap-2 border py-3 font-body text-xs font-medium tracking-[-0.005em] transition-colors duration-200 ${
                  isSaved
                    ? 'border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                    : 'border-light-outline-variant dark:border-dark-outline-variant text-light-outline dark:text-dark-outline hover:border-light-primary dark:hover:border-dark-primary hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                  strokeWidth={1.4}
                />
                <span>{isSaved ? 'Saved to Wishlist' : 'Save to Wishlist'}</span>
              </button>

              {!activeVariation.available && (
                <button
                  type="button"
                  onClick={() => setPreorderModalOpen(true)}
                  className="w-full border border-light-outline-variant dark:border-dark-outline-variant py-3 font-body text-xs font-medium hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                >
                  Request Private Instagram Concierge Allocation
                </button>
              )}

              <p className="font-body text-xs text-light-outline dark:text-dark-outline text-center pt-1">
                Complimentary delivery across Bangladesh · 100% advance payment
              </p>
            </div>

            {/* Accordions */}
            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 flex flex-col">
              <div className="border-b border-light-outline-variant dark:border-dark-outline-variant py-4">
                <button
                  type="button"
                  onClick={() => setAccPerksOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="font-body text-xs font-semibold">
                    Included With Every Order
                  </span>
                  {accPerksOpen ? (
                    <ChevronUp className="w-4 h-4" strokeWidth={1.4} />
                  ) : (
                    <ChevronDown className="w-4 h-4" strokeWidth={1.4} />
                  )}
                </button>
                {accPerksOpen && (
                  <div className="pt-4 flex flex-col gap-2 font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    <p>1. Exclusive Maison de L&apos;Original handbag</p>
                    <p>2. Hand poured wax sealed envelope</p>
                    <p>3. Handwritten thank you note</p>
                    <p>4. Membership and business card</p>
                    <p>5. Complimentary delivery across Bangladesh</p>
                  </div>
                )}
              </div>

              <div className="border-b border-light-outline-variant dark:border-dark-outline-variant py-4">
                <button
                  type="button"
                  onClick={() => setAccAuthOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <span className="font-body text-xs font-semibold">
                    Authenticity &amp; Batch Verification
                  </span>
                  {accAuthOpen ? (
                    <ChevronUp className="w-4 h-4" strokeWidth={1.4} />
                  ) : (
                    <ChevronDown className="w-4 h-4" strokeWidth={1.4} />
                  )}
                </button>
                {accAuthOpen && (
                  <p className="pt-4 font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    Every bottle carries a verifiable factory batch code and is backed by our 10x
                    money back authenticity guarantee.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Related Fragrances */}
        {relatedFragrances.length > 0 && (
          <section className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-14 flex flex-col gap-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline block mb-1.5">
                  Continue Exploring
                </span>
                <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-[-0.025em]">
                  More From the Atelier
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate({ page: 'home', anchor: 'collection' })}
                className="font-body text-xs font-medium underline underline-offset-4 text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary self-start"
              >
                View Full Collection
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
              {relatedFragrances.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate({ page: 'product', id: item.id });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors p-4 flex flex-col gap-3"
                >
                  <div className="aspect-square w-full bg-light-surface-container-low dark:bg-dark-surface-container p-3 flex items-center justify-center">
                    <FragranceImage
                      src={item.img}
                      alt={item.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="space-y-1 w-full">
                    <span className="block font-body text-[10px] font-medium uppercase tracking-[0.04em] text-light-outline dark:text-dark-outline truncate">
                      {item.brand}
                    </span>
                    <span className="block font-headline text-sm font-semibold leading-snug tracking-[-0.015em] line-clamp-2 min-h-[2.4rem]">
                      {item.name}
                    </span>
                    <span className="block font-body text-xs font-semibold tabular-nums pt-1">
                      ৳ {item.price.toLocaleString('en-US')}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Pre-Order Concierge Modal */}
      {preorderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-5 sm:p-6">
          <div className="bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary max-w-md w-full p-8 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
              <span className="font-body text-xs font-semibold">
                Priority Pre-Order
              </span>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setPreorderModalOpen(false)}
              >
                <X className="w-4 h-4" strokeWidth={1.4} />
              </button>
            </div>
            <h3 className="font-headline text-xl font-semibold tracking-[-0.015em]">
              {product.name} ({activeVariation.label})
            </h3>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              Enter your Instagram handle and email to lock priority air cargo allocation. Our
              Gulshan concierge will message you from @maisondeloriginal.
            </p>
            <form onSubmit={(e) => void handlePreorderSubmit(e)} className="flex flex-col gap-3">
              <input
                type="text"
                required
                pattern="^@.+"
                title="Instagram handle must begin with @ (e.g. @tariq)"
                value={preorderHandle}
                onChange={(e) =>
                  setPreorderHandle('@' + e.target.value.replace(/^@+/, '').replace(/\s+/g, ''))
                }
                placeholder="@your.instagram"
                className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-4 py-3 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
              <input
                type="email"
                required
                value={preorderEmail}
                onChange={(e) => setPreorderEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-transparent px-4 py-3 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
              />
              {preorderError && (
                <p className="font-body text-xs text-light-error dark:text-dark-error">
                  {preorderError}
                </p>
              )}
              <button
                type="submit"
                disabled={preorderSubmitting}
                className="w-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary py-3.5 font-body text-xs font-medium tracking-[-0.005em]"
              >
                {preorderConfirmed
                  ? 'Pre-Order Confirmed'
                  : preorderSubmitting
                    ? 'Reserving...'
                    : 'Confirm Pre-Order Request'}
              </button>
            </form>
          </div>
        </div>
      )}

      <HomeFooter />
    </div>
  );
}
