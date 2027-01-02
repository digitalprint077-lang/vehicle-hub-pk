'use client';

import { animate } from 'framer-motion';
import { useEffect } from 'react';

function reducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function normalizePath(pathname: string) {
  let path = pathname || '/';
  try {
    path = decodeURIComponent(path);
  } catch {
    /* keep raw path */
  }
  path = path.replace(/\\/g, '/');
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  path = path.replace(/\.html$/i, '');
  if (!path || path === '/index') path = '/';
  return path.toLowerCase();
}

function activeTab(nav: HTMLElement) {
  const path = normalizePath(window.location.pathname);
  const home = path === '/';
  const licence = /\/driving-licence$/i.test(path);
  const province = /\/(?:provinces|punjab-excise|sindh-excise|kpk-excise|islamabad-excise|balochistan-excise|gilgit-excise|districts)$/i.test(path);
  const service = /\/(?:provinces|vehicle-verification|token-tax|smart-card|e-challan|ownership-transfer|buyer-checklist|vehicle-documents|cost-calculator)$/i.test(path);
  const guide =
      /^\/news(\/|$)/.test(path) ||
    /\/(?:driving-licence|vehicle-verification|token-tax|smart-card|e-challan|districts|ownership-transfer|buyer-checklist|vehicle-documents|cost-calculator|how-it-works)$/i.test(path);

  const direct = [...nav.querySelectorAll<HTMLAnchorElement>(':scope > a')].find((link) => {
    const label = (link.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (label === 'home' || label === 'ہوم') return home;
    try {
      return normalizePath(new URL(link.href, window.location.href).pathname) === path;
    } catch {
      return false;
    }
  });
  if (direct) return direct;

  const menu = service ? 'services' : province ? 'provinces' : licence ? 'licence' : guide ? 'guides' : '';
  if (!menu) return null;
  return nav.querySelector<HTMLElement>(`.nav-dropdown[data-menu="${menu}"] > .nav-drop-btn`);
}

function placePill(nav: HTMLElement, pill: HTMLElement, tab: HTMLElement | null, motion: boolean) {
  if (!tab) {
    pill.style.opacity = '0';
    return;
  }
  const navBox = nav.getBoundingClientRect();
  const tabBox = tab.getBoundingClientRect();
  const next = {
    left: tabBox.left - navBox.left,
    top: tabBox.top - navBox.top,
    width: tabBox.width,
    height: tabBox.height,
    opacity: 1,
  };
  if (!motion || reducedMotion()) {
    pill.style.left = `${next.left}px`;
    pill.style.top = `${next.top}px`;
    pill.style.width = `${next.width}px`;
    pill.style.height = `${next.height}px`;
    pill.style.opacity = '1';
    return;
  }
  animate(pill, next, { duration: 0.38, ease: [0.22, 1, 0.36, 1] });
}

function pageParts() {
  return [...document.querySelectorAll<HTMLElement>('.vh-document > main, .vh-document > .site-footer')];
}

function showPage(motion: boolean) {
  const parts = pageParts();
  document.documentElement.classList.add('tab-motion-in');
  if (!motion || reducedMotion() || !parts.length) {
    parts.forEach((part) => {
      part.style.opacity = '1';
      part.style.transform = 'none';
    });
    return;
  }
  parts.forEach((part, index) => {
    animate(
      part,
      { opacity: [0, 1], y: [18, 0] },
      { duration: 0.42, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] },
    );
  });
}

function isTabNavigation(anchor: HTMLAnchorElement) {
  if (anchor.target === '_blank' || anchor.hasAttribute('download')) return false;
  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(href)) return false;
  try {
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return false;
    return true;
  } catch {
    return false;
  }
}

export function TabMotion() {
  useEffect(() => {
    const motion = !reducedMotion();
    const nav = document.querySelector<HTMLElement>('.nav-desktop');
    let pill = nav?.querySelector<HTMLElement>('.nav-tab-pill') ?? null;
    if (nav && !pill) {
      pill = document.createElement('span');
      pill.className = 'nav-tab-pill';
      pill.setAttribute('aria-hidden', 'true');
      nav.classList.add('has-tab-pill');
      nav.appendChild(pill);
    }

    const syncPill = (withMotion: boolean) => {
      if (!nav || !pill) return;
      placePill(nav, pill, activeTab(nav), withMotion);
    };

    showPage(motion);
    syncPill(false);

    const onResize = () => syncPill(false);
    window.addEventListener('resize', onResize);
    const onLang = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('.lang-toggle')) {
        window.setTimeout(() => syncPill(true), 0);
      }
    };
    document.addEventListener('click', onLang);

    let leaving = false;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest('a') : null;
      if (!(anchor instanceof HTMLAnchorElement) || !isTabNavigation(anchor)) return;
      if (!motion) return;

      event.preventDefault();
      if (leaving) return;
      leaving = true;

      const dropdown = anchor.closest('.nav-desktop .nav-dropdown');
      const nextTab = anchor.closest('.nav-desktop > a')
        ? anchor
        : dropdown?.querySelector<HTMLElement>('.nav-drop-btn') ?? null;
      if (nav && pill && nextTab && nav.contains(nextTab)) placePill(nav, pill, nextTab, true);

      const parts = pageParts();
      const finish = () => {
        window.location.href = anchor.href;
      };
      if (!parts.length) {
        finish();
        return;
      }
      Promise.all(
        parts.map((part) => animate(part, { opacity: 0, y: -12 }, { duration: 0.22, ease: [0.4, 0, 1, 1] }).finished),
      ).then(finish, finish);
    };

    document.addEventListener('click', onClick);
    const fallback = window.setTimeout(() => {
      document.documentElement.classList.add('tab-motion-in');
    }, 1200);

    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('click', onLang);
      document.removeEventListener('click', onClick);
      window.clearTimeout(fallback);
    };
  }, []);

  return null;
}
