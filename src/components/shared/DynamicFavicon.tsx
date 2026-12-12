'use client';

import { useEffect } from 'react';
import { useStore } from '@/context/StoreContext';

/**
 * Dynamically synchronizes the browser tab favicon in real-time.
 * Uses the official Guitart SVG logo (/logo.svg) by default, or the
 * admin-configured Cloudinary URL stored in MongoDB when customized.
 */
export function DynamicFavicon() {
  const { platformSettings, isPlatformLoading } = useStore();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPlatformLoading) return;

    const rawUrl = platformSettings?.faviconUrl;
    const isCustomRemote = Boolean(rawUrl && rawUrl.startsWith('http'));
    const faviconUrl = isCustomRemote
      ? `${rawUrl}${rawUrl!.includes('?') ? '&' : '?'}t=${Date.now()}`
      : !rawUrl || rawUrl === '/favicon.ico'
      ? '/logo.svg'
      : rawUrl;

    let linkElements: HTMLLinkElement[] = Array.from(
      document.querySelectorAll("link[rel='icon'], link[rel='shortcut icon']")
    );

    if (linkElements.length === 0) {
      const newIcon = document.createElement('link');
      newIcon.rel = 'icon';
      document.head.appendChild(newIcon);

      const newShortcut = document.createElement('link');
      newShortcut.rel = 'shortcut icon';
      document.head.appendChild(newShortcut);

      linkElements = [newIcon, newShortcut];
    }

    linkElements.forEach((link) => {
      if (faviconUrl.endsWith('.svg')) {
        link.type = 'image/svg+xml';
      } else {
        link.removeAttribute('type');
      }
      link.href = faviconUrl;
    });

    const appleLink = document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
    if (appleLink) {
      appleLink.href = isCustomRemote ? faviconUrl : '/apple-touch-icon.png';
    }
  }, [platformSettings?.faviconUrl, isPlatformLoading]);

  return null;
}
