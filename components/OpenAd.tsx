'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function pageWasReloaded() {
  try {
    const entries = performance.getEntriesByType?.('navigation') as PerformanceNavigationTiming[] | undefined;
    if (entries?.[0]?.type) return entries[0].type === 'reload';
    const legacy = performance as Performance & { navigation?: { type?: number } };
    if (legacy.navigation) return legacy.navigation.type === 1;
  } catch {
    /* ignore */
  }
  return false;
}

export function OpenAd() {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const seenKey = 'vh-open-ad';
    const reloaded = pageWasReloaded();
    try {
      if (!reloaded && sessionStorage.getItem(seenKey) === '1') return;
      sessionStorage.setItem(seenKey, '1');
    } catch {
      /* ignore */
    }
    const timer = window.setTimeout(() => setVisible(true), 1400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible) return;
    document.body.classList.add('vh-open-ad-lock');
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setVisible(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('vh-open-ad-lock');
      document.removeEventListener('keydown', onKey);
    };
  }, [visible]);

  return (
    <>
    <motion.span aria-hidden="true" initial={false} animate={{ opacity: 1 }} style={{ display: 'none' }} />
    <AnimatePresence>
      {visible ? (
        <motion.div
          id="vh-open-ad"
          className="vh-open-ad-motion"
          role="dialog"
          aria-modal="true"
          aria-label="Vehicle Hub PK advertisement"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.28 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) setVisible(false);
          }}
        >
          <motion.div
            className="vh-open-ad-card"
            initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.32 }}
          >
            <button
              ref={closeRef}
              type="button"
              className="vh-open-ad-close"
              aria-label="Close advertisement"
              onClick={() => setVisible(false)}
            >
              <X className="lucide lucide-x" size={16} aria-hidden="true" />
              Close
            </button>
            <a className="vh-open-ad-link" href="/notifications" aria-label="Open website notifications">
              <picture>
                <source srcSet="/assets/open-ad-v4.webp" type="image/webp" />
                <img
                  src="/assets/open-ad-v4.jpg"
                  width={864}
                  height={1152}
                  alt="Vehicle Hub PK advertisement"
                  fetchPriority="high"
                />
              </picture>
            </a>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
    </>
  );
}
