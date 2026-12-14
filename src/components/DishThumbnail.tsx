import { useEffect, useState } from 'react';
import { resolveDishImage } from '../data/catalog';

interface DishThumbnailProps {
  name: string;
  id?: string;
  image?: string;
  variant?: 'menu' | 'store';
  size?: 'sm' | 'md';
}

export function DishThumbnail({
  name,
  id,
  image,
  variant = 'menu',
  size = 'md',
}: DishThumbnailProps) {
  const [remoteFailed, setRemoteFailed] = useState(false);
  const [localFailed, setLocalFailed] = useState(false);

  useEffect(() => {
    setRemoteFailed(false);
    setLocalFailed(false);
  }, [image, name, id]);

  const localFallback = variant === 'store' ? undefined : resolveDishImage(name, id);
  const usingRemote = Boolean(image && !remoteFailed);
  const resolvedSrc = usingRemote
    ? image
    : !localFailed
      ? localFallback
      : undefined;

  const dimensions = size === 'sm' ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-16 h-16 sm:w-20 sm:h-20';

  if (resolvedSrc) {
    return (
      <div
        className={`${dimensions} rounded-md overflow-hidden border border-light-outline-variant/60 bg-light-surface-container-low shrink-0 relative`}
      >
        <img
          src={resolvedSrc}
          alt={name}
          referrerPolicy={variant === 'menu' ? 'no-referrer' : undefined}
          onError={() => {
            if (usingRemote) {
              setRemoteFailed(true);
            } else {
              setLocalFailed(true);
            }
          }}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (variant === 'store') {
    return (
      <div
        className={`${dimensions} rounded-md bg-gradient-to-br from-light-surface-container-low to-light-primary-container border border-light-outline-variant/60 flex flex-col items-center justify-center gap-gutter-xs shrink-0 text-light-secondary`}
        aria-label={`${name} 매장 이미지`}
      >
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          storefront
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${dimensions} rounded-md bg-gradient-to-br from-light-surface-container-low to-light-primary-container border border-light-outline-variant/60 flex flex-col items-center justify-center gap-gutter-xs shrink-0 text-light-secondary px-1 text-center`}
      aria-label={`${name} 대표 이미지`}
    >
      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
        restaurant
      </span>
    </div>
  );
}
