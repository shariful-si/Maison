import { Heart, Menu, Moon, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { FragranceImage } from './FragranceImage';

const SPRING_EASE = { type: 'spring' as const, stiffness: 120, damping: 25 };

export function HomeNavbar() {
  const { navigate, isDark, toggleTheme, bagCount, wishlistCount, products } = useStore();
  const { user, profile } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 25, mass: 0.3 });

  useEffect(() => {
    if (searchOpen) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!mobileMenuOpen && !searchOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen, searchOpen]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.concentration.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [products, searchQuery]);

  const scrollToAnchor = (anchor: string) => {
    setMobileMenuOpen(false);
    navigate({ page: 'home', anchor });
  };

  const navItems = [
    { label: 'Collection', anchor: 'collection' },
    { label: 'Curated', anchor: 'curations' },
    { label: 'Maison', anchor: 'maison' },
  ];

  return (
    <>
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-px bg-light-primary dark:bg-dark-primary origin-left z-50 pointer-events-none"
        aria-hidden="true"
      />

      <header className="sticky top-0 z-40 bg-light-surface/94 dark:bg-dark-surface/94 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 md:px-12 lg:px-16 h-[72px] md:h-20 grid grid-cols-[auto_1fr_auto] sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
          {/* Left Navigation / Mobile Toggle */}
          <div className="justify-self-start flex items-center">
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
              {navItems.map((item) => (
                <button
                  key={item.anchor}
                  type="button"
                  onClick={() => scrollToAnchor(item.anchor)}
                  className="font-nav text-[10px] uppercase tracking-[0.16em] text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-300 whitespace-nowrap shrink-0"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 -ml-1 text-light-on-surface dark:text-dark-on-surface hover:opacity-70 transition-opacity"
            >
              <Menu className="w-5 h-5" strokeWidth={1.3} />
            </button>
          </div>

          {/* Center Brand Calligraphy Wordmark */}
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            aria-label="Maison de L'Original Home"
            className="justify-self-center flex items-center justify-center min-w-0 px-1"
          >
            <img
              src="/assets/maison-wordmark.png"
              alt="Maison de L'Original"
              referrerPolicy="no-referrer"
              className="h-[23px] sm:h-[27px] md:h-[30px] w-auto max-w-[54vw] sm:max-w-none object-contain select-none dark:invert"
            />
          </button>

          {/* Right Actions */}
          <div className="justify-self-end flex items-center gap-1 sm:gap-3.5 md:gap-5">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-8 h-8 text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-300"
            >
              {isDark ? <Sun className="w-4 h-4" strokeWidth={1.4} /> : <Moon className="w-4 h-4" strokeWidth={1.4} />}
            </button>

            <button
              type="button"
              aria-label="Search fragrances"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center justify-center w-8 h-8 text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-300"
            >
              <Search className="w-4 h-4" strokeWidth={1.4} />
            </button>

            <button
              type="button"
              aria-label="Open wishlist"
              onClick={() => navigate({ page: 'wishlist' })}
              className="relative inline-flex items-center justify-center w-8 h-8 text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-300"
            >
              <Heart className="w-4 h-4" strokeWidth={1.4} />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[9px] font-body tabular-nums flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label={user ? 'Open client account' : 'Sign in'}
              onClick={() => navigate(user ? { page: 'account' } : { page: 'login' })}
              className="relative inline-flex items-center justify-center w-8 h-8 text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-300"
            >
              {user ? (
                <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[10px] font-body font-semibold flex items-center justify-center">
                  {(profile?.displayName || user.displayName || user.email || 'M')[0].toUpperCase()}
                </span>
              ) : (
                <User className="w-4 h-4" strokeWidth={1.4} />
              )}
            </button>

            <button
              type="button"
              aria-label="Open shopping bag"
              onClick={() => navigate({ page: 'bag' })}
              className="relative inline-flex items-center justify-center w-8 h-8 text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-300"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.4} />
              {bagCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[9px] font-body tabular-nums flex items-center justify-center">
                  {bagCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen Search Overlay */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[70] bg-light-surface/98 dark:bg-dark-surface/98 backdrop-blur-md flex flex-col"
          >
            <div className="max-w-5xl w-full mx-auto flex items-center px-5 sm:px-8 md:px-12 py-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <Search
                className="w-4 h-4 text-light-outline dark:text-dark-outline mr-4 flex-shrink-0"
                strokeWidth={1.4}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by house, scent, or concentration..."
                className="flex-1 bg-transparent font-body text-sm tracking-wide text-light-on-surface dark:text-dark-on-surface focus:outline-none placeholder:text-light-outline/60 dark:placeholder:text-dark-outline/60"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="p-2 text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.4} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-8 md:px-12 py-8">
              {searchMatches.length > 0 ? (
                <div className="max-w-3xl mx-auto space-y-5">
                  {searchMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate({ page: 'product', id: item.id });
                      }}
                      className="w-full flex items-center gap-5 py-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-left hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                    >
                      <div className="w-16 h-20 bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-center flex-shrink-0 p-2">
                        <FragranceImage
                          src={item.img}
                          alt={item.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="font-body text-[11px] font-medium tracking-[0.04em] uppercase text-light-outline dark:text-dark-outline truncate">
                          {item.brand}
                        </p>
                        <p className="font-headline text-base sm:text-[17px] font-semibold tracking-[-0.015em] text-light-on-surface dark:text-dark-on-surface truncate">
                          {item.name}
                        </p>
                        <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {item.concentration}
                        </p>
                      </div>
                      <span className="font-body text-sm font-semibold tabular-nums tracking-[-0.01em] shrink-0">
                        ৳ {item.price.toLocaleString('en-US')}
                      </span>
                    </button>
                  ))}
                </div>
              ) : searchQuery.trim().length > 0 ? (
                <p className="text-center font-body text-sm text-light-outline dark:text-dark-outline mt-20">
                  No fragrances match &ldquo;{searchQuery}&rdquo;
                </p>
              ) : (
                <p className="text-center font-body text-sm text-light-outline dark:text-dark-outline mt-20">
                  Start typing to search {products.length} curated fragrances
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[60] bg-light-surface dark:bg-dark-surface flex flex-col"
          >
            <div className="flex items-center justify-between px-5 sm:px-8 py-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-headline text-sm font-semibold tracking-[-0.015em] text-light-outline dark:text-dark-outline">
                Maison de L&apos;Original
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 -mr-2 text-light-on-surface dark:text-dark-on-surface"
              >
                <X className="w-5 h-5" strokeWidth={1.4} />
              </button>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...SPRING_EASE, delay: 0.04 }}
                className="mb-6"
              >
                <img
                  src="/assets/maison-wordmark.png"
                  alt="Maison de L'Original"
                  referrerPolicy="no-referrer"
                  className="h-7 sm:h-8 w-auto object-contain select-none dark:invert"
                />
              </motion.div>
              {[
                { label: 'Collection', anchor: 'collection' },
                { label: 'Seasonal Curations', anchor: 'curations' },
                { label: 'The Maison', anchor: 'maison' },
                { label: 'Reviews', anchor: 'reviews' },
              ].map((link, i) => (
                <motion.button
                  key={link.anchor}
                  type="button"
                  onClick={() => scrollToAnchor(link.anchor)}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING_EASE, delay: 0.08 + i * 0.06 }}
                  className="font-headline text-2xl sm:text-3xl font-semibold tracking-[-0.02em] py-2 text-light-on-surface dark:text-dark-on-surface"
                >
                  {link.label}
                </motion.button>
              ))}

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING_EASE, delay: 0.38 }}
                className="mt-4 flex flex-wrap items-center justify-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(user ? { page: 'account' } : { page: 'login' });
                  }}
                  className="border border-light-outline-variant dark:border-dark-outline-variant px-6 py-3 font-body text-xs font-medium tracking-[-0.005em]"
                >
                  {user ? 'My Account' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate({ page: 'wishlist' });
                  }}
                  className="border border-light-outline-variant dark:border-dark-outline-variant px-6 py-3 font-body text-xs font-medium tracking-[-0.005em]"
                >
                  Wishlist ({wishlistCount})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate({ page: 'bag' });
                  }}
                  className="border border-light-primary dark:border-dark-primary px-8 py-3 font-body text-xs font-medium tracking-[-0.005em]"
                >
                  Shopping Bag ({bagCount})
                </button>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="px-6 py-7 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between"
            >
              <a
                href="https://instagram.com/maisondeloriginal"
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-xs font-medium text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors"
              >
                @maisondeloriginal
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate({ page: 'admin' });
                }}
                className="font-body text-xs font-medium text-light-outline dark:text-dark-outline"
              >
                Atelier
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
