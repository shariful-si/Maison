import { Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

interface FragranceImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function FragranceImage({ src, alt, className = 'w-full h-full object-contain' }: FragranceImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full flex flex-col items-center justify-center gap-2 bg-light-surface-container-low dark:bg-dark-surface-container text-light-outline dark:text-dark-outline p-4 text-center"
      >
        <Sparkles className="w-6 h-6 opacity-50" strokeWidth={1.2} aria-hidden="true" />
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
      className={`mix-blend-multiply dark:mix-blend-normal ${className}`}
    />
  );
}
