import { Heart, Minus, Moon, Plus, ShoppingBag, Sun, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { HomeFooter } from '../components/Footer';
import { FragranceImage } from '../components/FragranceImage';
import { useStore } from '../context/StoreContext';

const SPRING_TRANSITION = { type: 'spring' as const, stiffness: 120, damping: 25 };

export function ShoppingBagPage() {
  const { bag, bagTotal, updateBagQty, removeBagItem, wishlistCount, navigate, isDark, toggleTheme } =
    useStore();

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
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 border border-light-outline-variant dark:border-dark-outline-variant"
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
          className="flex flex-col gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant pb-8 mb-12"
        >
          <span className="font-body text-xs font-medium text-light-outline dark:text-dark-outline">
            Your Selection
          </span>
          <h1 className="font-display text-3xl md:text-[42px] font-semibold tracking-[-0.025em]">
            Shopping Bag
          </h1>
        </motion.div>

        {bag.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-20 text-center flex flex-col items-center gap-6 border border-light-outline-variant dark:border-dark-outline-variant p-10"
          >
            <ShoppingBag
              className="w-10 h-10 text-light-outline dark:text-dark-outline"
              strokeWidth={1}
            />
            <h2 className="font-headline text-2xl font-semibold tracking-[-0.02em]">
              Your shopping bag is empty
            </h2>
            <p className="font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md leading-relaxed">
              Explore our curated winter and summer selections to discover your next signature scent.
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              {bag.map((item) => (
                <article
                  key={item.id}
                  className="border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6"
                >
                  <div className="flex items-center gap-6">
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'product', id: item.productId })}
                      className="w-24 h-28 bg-light-surface-container-low dark:bg-dark-surface-container p-3 shrink-0 flex items-center justify-center"
                    >
                      <FragranceImage
                        src={item.img}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    </button>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-body text-[11px] font-medium tracking-[0.04em] uppercase text-light-outline dark:text-dark-outline">
                          {item.brand}
                        </span>
                        {item.isPreOrder && (
                          <span className="font-body text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface">
                            · Pre-Order (7 to 10 Days)
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'product', id: item.productId })}
                        className="text-left font-headline text-lg font-semibold tracking-[-0.015em] hover:underline"
                      >
                        {item.name}
                      </button>
                      <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.spec}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between w-full sm:w-auto gap-4 sm:gap-6">
                    <div className="flex items-center border border-light-outline-variant dark:border-dark-outline-variant">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateBagQty(item.id, -1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-10 text-center font-body text-sm font-medium tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateBagQty(item.id, 1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-body text-[15px] font-semibold tabular-nums">
                        ৳ {(item.price * item.qty).toLocaleString('en-US')}
                      </span>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeBagItem(item.id)}
                        className="text-light-outline hover:text-light-error dark:hover:text-dark-error transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.4} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <aside className="lg:col-span-4 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-7 flex flex-col gap-5">
              <h2 className="font-body text-xs font-semibold border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
                Order Summary
              </h2>

              <div className="flex items-center justify-between font-body text-sm">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Subtotal
                </span>
                <span className="tabular-nums font-semibold">
                  ৳ {bagTotal.toLocaleString('en-US')}
                </span>
              </div>

              <div className="flex items-center justify-between font-body text-sm">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Bangladesh Delivery
                </span>
                <span className="font-body text-xs font-medium">
                  Complimentary
                </span>
              </div>

              <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 flex items-center justify-between">
                <span className="font-body text-xs font-semibold">Total</span>
                <span className="font-display text-2xl font-semibold tracking-[-0.02em] tabular-nums">
                  ৳ {bagTotal.toLocaleString('en-US')}
                </span>
              </div>

              <button
                type="button"
                onClick={() => navigate({ page: 'checkout' })}
                className="w-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-4 font-body text-xs font-medium hover:opacity-90 transition-opacity"
              >
                Proceed to Checkout
              </button>

              <p className="font-body text-xs text-light-outline dark:text-dark-outline leading-relaxed">
                Includes exclusive Maison handbag, wax sealed envelope, handwritten thank you note,
                and membership card.
              </p>
            </aside>
          </div>
        )}
      </main>

      <HomeFooter />
    </div>
  );
}
