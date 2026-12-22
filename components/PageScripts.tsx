'use client';

import { useEffect } from 'react';

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[data-vh-src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.dataset.vhSrc = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.body.appendChild(script);
  });
}

export function PageScripts({ scripts }: { scripts: string[] }) {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const src of scripts) {
        if (cancelled) return;
        await loadScript(src);
      }
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [scripts]);

  return null;
}
