import { useState } from 'react';

interface FragranceImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function FragranceImage({ src, alt, className = 'w-full h-full object-contain' }: FragranceImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center gap-2 bg-light-surface-container-low dark:bg-dark-surface-container text-light-outline dark:text-dark-outline p-4 text-center"
      >
        <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
          liquor
        </span>
        <span className="font-headline text-body-sm italic line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
