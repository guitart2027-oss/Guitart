'use client';

import React, { useState, useEffect } from 'react';
import { useStore } from '@/context/StoreContext';

interface BrandIconProps {
  className?: string;
  iconClassName?: string;
}

export const BrandIcon: React.FC<BrandIconProps> = ({
  className = 'w-10 h-10',
}) => {
  const { platformSettings } = useStore();
  const [hasError, setHasError] = useState(false);

  const faviconUrl = platformSettings?.faviconUrl;
  const isCustomLogo = Boolean(
    faviconUrl &&
      faviconUrl !== '/favicon.ico' &&
      faviconUrl !== '/logo.svg' &&
      faviconUrl !== '/logo.png' &&
      (faviconUrl.startsWith('http') || faviconUrl.startsWith('/') || faviconUrl.startsWith('data:'))
  );

  useEffect(() => {
    setHasError(false);
  }, [faviconUrl]);

  const activeLogoSrc = isCustomLogo && !hasError && faviconUrl ? faviconUrl : '/logo.svg';

  return (
    <div
      className={`${className} flex items-center justify-center shrink-0 relative transition-transform select-none bg-transparent overflow-hidden`}
    >
      <img
        key={activeLogoSrc}
        src={activeLogoSrc}
        alt="Guitart Guitar School Logo"
        referrerPolicy="no-referrer"
        onError={() => {
          if (isCustomLogo) {
            setHasError(true);
          }
        }}
        className="w-full h-full object-contain drop-shadow-[0_4px_12px_rgba(245,158,11,0.28)]"
        style={{ background: 'transparent' }}
      />
    </div>
  );
};
