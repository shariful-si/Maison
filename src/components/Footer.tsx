import { useStore } from '../context/StoreContext';

export function HomeFooter() {
  const { navigate } = useStore();

  return (
    <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface py-16 md:py-24 px-5 sm:px-8 md:px-12 lg:px-16">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-16">
          <div className="space-y-4">
            <img
              src="/assets/maison-wordmark.png"
              alt="Maison de L'Original"
              referrerPolicy="no-referrer"
              className="h-[23px] sm:h-[26px] w-auto object-contain select-none dark:invert"
            />
            <p className="font-body text-[13px] text-light-outline dark:text-dark-outline leading-relaxed max-w-xs">
              Bangladesh&apos;s premier destination for authentic luxury fragrances, delivered with
              unmatched care.
            </p>
          </div>

          <div className="space-y-4">
            <p className="font-body text-xs font-semibold tracking-[-0.01em] text-light-on-surface dark:text-dark-on-surface">
              Reach Us
            </p>
            <div className="space-y-2.5">
              <a
                href="mailto:maisondeloriginal@gmail.com"
                className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-200 block"
              >
                maisondeloriginal@gmail.com
              </a>
              <a
                href="https://instagram.com/maisondeloriginal"
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-200 block"
              >
                @maisondeloriginal
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <p className="font-body text-xs font-semibold tracking-[-0.01em] text-light-on-surface dark:text-dark-on-surface">
              Our Promise
            </p>
            <div className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed space-y-1.5">
              <p>100% Authentic Fragrances</p>
              <p>Complimentary Delivery Across Bangladesh</p>
              <p>Maison Handbag, Wax Seal &amp; Handwritten Note</p>
            </div>
          </div>
        </div>

        <div className="border-t border-light-outline-variant dark:border-dark-outline-variant mt-14 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left">
          <p className="font-body text-xs text-light-outline dark:text-dark-outline">
            © 2026 Maison de L&apos;Original
          </p>
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => navigate({ page: 'home', anchor: 'collection' })}
              className="font-body text-xs font-medium text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-200"
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'login' })}
              className="font-body text-xs font-medium text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-200"
            >
              Account
            </button>
            <a
              href="https://instagram.com/maisondeloriginal"
              target="_blank"
              rel="noopener noreferrer"
              className="font-body text-xs font-medium text-light-outline dark:text-dark-outline hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-200"
            >
              Instagram
            </a>
            <button
              type="button"
              onClick={() => navigate({ page: 'admin' })}
              className="font-body text-xs font-medium text-light-outline/80 dark:text-dark-outline/80 hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-200"
            >
              Atelier
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
