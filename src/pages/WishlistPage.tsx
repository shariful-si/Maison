import { Heart, Moon, ShoppingBag, Sun, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { HomeFooter } from '../components/Footer';
import { FragranceImage } from '../components/FragranceImage';
import { FragranceProduct, useStore } from '../context/StoreContext';

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 120, damping: 25 };

export function WishlistPage() {
  const {
    wishlistItems,
    isLoadingCatalog,
    removeFromWishlist,
    clearWishlist,
    addToBag,
    bagCount,
    navigate,
    isDark,
    toggleTheme,
  } = useStore();

  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  const handleAddSavedToBag = (product: FragranceProduct) => {
    const variations = product.variations ?? [{ id: 'std', label: product.concentration, price: product.price, available: product.available }];
    const defaultVar =
      variations.find((v) => v.available) || variations[0];
    if (!defaultVar) return;
    addToBag({
      id: `${product.id}-${defaultVar.id}`,
      productId: product.id,
      variationId: defaultVar.id,
      brand: product.brand,
      name: product.name,
      spec: defaultVar.label,
      price: defaultVar.price,
      qty: 1,
      isPreOrder: !defaultVar.available,
      img: product.img,
    });
    setAddedProductId(product.id);
    window.setTimeout(() => {
      setAddedProductId((current) => (current === product.id ? null : current));
    }, 1400);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface">
      <header className="sticky top-0 z-40 bg-light-surface/94 dark:bg-dark-surface/94 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 md:px-12 lg:px-16 h-[72px] md:h-20 flex items-center justify-between gap-3">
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

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-10 h-10 border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
            >
              {isDark ? (
                <Sun className="w-4 h-4" strokeWidth={1.4} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.4} />
              )}
            </button>

            <button
              type="button"
              aria-label="Open shopping bag"
              onClick={() => navigate({ page: 'bag' })}
              className="inline-flex items-center justify-center gap-2 h-10 px-3.5 sm:px-4 border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.4} />
              <span className="font-body text-xs font-medium tabular-nums">{bagCount}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate({ page: 'home', anchor: 'collection' })}
              className="font-body text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant px-3.5 sm:px-5 py-2.5 hover:border-light-primary dark:hover:border-dark-primary whitespace-nowrap transition-colors"
            >
              <span className="sm:hidden">Collection</span>
              <span className="hidden sm:inline">Continue Exploring</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 md:px-12 py-12 md:py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_TRANSITION}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-8 mb-12"
        >
          <div className="flex flex-col gap-2">
            <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
              Saved Curations
            </span>
            <h1 className="font-display text-3xl md:text-[42px] font-semibold tracking-[-0.025em]">
              Wishlist
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline tabular-nums">
              {wishlistItems.length} {wishlistItems.length === 1 ? 'fragrance saved' : 'fragrances saved'}
            </span>
            {wishlistItems.length > 0 && (
              <button
                type="button"
                onClick={clearWishlist}
                className="font-body text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 hover:border-light-primary dark:hover:border-dark-primary transition-colors whitespace-nowrap"
              >
                Clear All
              </button>
            )}
          </div>
        </motion.div>

        {isLoadingCatalog && wishlistItems.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 md:gap-10">
            {Array.from({ length: 3 }).map((_, idx) => (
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
        ) : wishlistItems.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-20 text-center flex flex-col items-center gap-6 border border-light-outline-variant dark:border-dark-outline-variant p-10"
          >
            <Heart
              className="w-10 h-10 text-light-outline dark:text-dark-outline"
              strokeWidth={1}
            />
            <h2 className="font-headline text-2xl font-semibold tracking-[-0.02em]">
              Your wishlist is empty
            </h2>
            <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md leading-relaxed">
              Save fragrances from the collection as you browse to revisit notes, compare sizes, and
              order whenever you are ready.
            </p>
            <button
              type="button"
              onClick={() => navigate({ page: 'home', anchor: 'collection' })}
              className="bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-9 py-3.5 font-body text-xs font-medium"
            >
              Explore the Collection
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 md:gap-10 items-stretch">
            {wishlistItems.map((item) => {
              const justAdded = addedProductId === item.id;
              return (
                <article
                  key={item.id}
                  className="relative h-full flex flex-col border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-300"
                >
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from wishlist`}
                    onClick={() => removeFromWishlist(item.id)}
                    className="absolute top-3 right-3 z-10 w-10 h-10 flex items-center justify-center bg-light-surface/90 dark:bg-dark-surface/90 border border-light-outline-variant dark:border-dark-outline-variant text-light-outline dark:text-dark-outline hover:text-light-error dark:hover:text-dark-error hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.4} />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate({ page: 'product', id: item.id })}
                    className="w-full text-left flex-1 flex flex-col"
                  >
                    <div className="w-full aspect-[4/5] bg-light-surface-container-low dark:bg-dark-surface-container p-9 sm:p-10 relative flex items-center justify-center">
                      <FragranceImage
                        src={item.img}
                        alt={item.name}
                        className="w-[70%] h-[70%] object-contain"
                      />
                      {!item.available && (
                        <span className="absolute top-4 left-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-3 py-1 font-body text-[10px] font-medium tracking-[0.02em]">
                          Sold Out · Pre-Order
                        </span>
                      )}
                    </div>

                    <div className="w-full p-6 sm:p-7 border-t border-light-outline-variant dark:border-dark-outline-variant flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <span className="block font-body text-[11px] font-medium tracking-[0.04em] uppercase text-light-outline dark:text-dark-outline">
                          {item.brand}
                        </span>
                        <h2 className="font-headline text-lg font-semibold leading-snug tracking-[-0.015em] text-light-on-surface dark:text-dark-on-surface">
                          {item.name}
                        </h2>
                        <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.concentration}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                        <span className="font-body text-[15px] font-semibold tracking-[-0.01em] tabular-nums">
                          ৳ {item.price.toLocaleString('en-US')}
                        </span>
                        <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
                          {item.available ? 'In Stock' : 'Pre-Order'}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="px-6 pb-6 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleAddSavedToBag(item)}
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary py-3 px-4 font-body text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.4} />
                      <span>
                        {justAdded
                          ? 'Added to Bag'
                          : item.available
                            ? 'Add to Bag'
                            : 'Reserve Pre-Order'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'product', id: item.id })}
                      className="border border-light-outline-variant dark:border-dark-outline-variant py-3 px-4 font-body text-xs font-medium hover:border-light-primary dark:hover:border-dark-primary transition-colors whitespace-nowrap"
                    >
                      View
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <HomeFooter />
    </div>
  );
}
