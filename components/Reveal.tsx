'use client';

import { animate } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';

// Content is visible in the HTML. Only blocks that start below the fold animate in.
export function Reveal({ children, delay = 0, className = 'reveal-fill' }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.style.opacity = '0';
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        animate(el, { opacity: [0, 1], y: [18, 0] }, { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] });
      },
      { rootMargin: '0px 0px -40px 0px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      el.style.opacity = '';
    };
  }, [delay]);
  return <div ref={ref} className={className}>{children}</div>;
}
