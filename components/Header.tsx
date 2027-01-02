'use client';

import { motion, MotionConfig } from 'framer-motion';
import { ChevronDown, ExternalLink, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { LangNote, setLang, useLang } from './i18n';
import { activeGroup, externalProps, home, isExternal, navGroups, topLinks, type NavGroup } from './nav';
import { ThemeSwitch } from './ThemeSwitch';

export function Brand() {
  return (
    <a className="brand" href="/" dir="ltr">
      <img src="/assets/logo.svg" width={38} height={38} alt="" />
      <span>Vehicle Hub <b>PK</b></span>
    </a>
  );
}

function Entries({ group, route }: { group: NavGroup; route: string }) {
  return group.items.map((item) =>
    'heading' in item ? (
      <div key={item.heading} className="nav-label">{item.heading}</div>
    ) : (
      <a key={item.href} href={item.href} aria-current={item.href === route ? 'page' : undefined} {...externalProps(item.href)}>
        {item.label}
        {isExternal(item.href) && <ExternalLink size={14} aria-hidden />}
      </a>
    ),
  );
}

function arrowKeys(e: KeyboardEvent<HTMLElement>) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const links = [...e.currentTarget.querySelectorAll('a')];
  const at = links.indexOf(document.activeElement as HTMLAnchorElement);
  const next = { ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1, Home: 0, End: -1 }[e.key] ?? 0;
  e.preventDefault();
  links[(next + links.length) % links.length]?.focus();
}

export function Header({ route }: { route: string }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [sub, setSub] = useState('');
  const nav = useRef<HTMLElement>(null);
  const active = activeGroup(route);

  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpen('');
    };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      nav.current?.querySelector<HTMLElement>('button[aria-expanded="true"]')?.focus();
      setOpen('');
      setDrawer(false);
    };
    const resize = () => window.innerWidth > 1180 && setDrawer(false);
    const reset = () => {
      setOpen('');
      setDrawer(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    window.addEventListener('resize', resize);
    window.addEventListener('pageshow', reset);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pageshow', reset);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('nav-open', drawer);
  }, [drawer]);

  const close = (e: React.MouseEvent) => {
    if ((e.target as Element).closest('a')) {
      setOpen('');
      setDrawer(false);
    }
  };
  const direct = (link: typeof home, base: string) => (
    <a key={link.href} href={link.href} className={link.href === route ? `${base} active` : base} aria-current={link.href === route ? 'page' : undefined}>
      {t(link.label)}
    </a>
  );

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#main">{t('Skip to content')}</a>
      <header className="site-header">
        <div className="wrap header-bar">
          <Brand />
          <nav className="nav-desktop" aria-label="Primary" ref={nav} onClick={close}>
            {direct(home, 'nav-link')}
            {navGroups.map((group) => (
              <div key={group.id} className="nav-item" onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen('')}>
                <button
                  type="button"
                  className={active === group.id ? 'nav-link active' : 'nav-link'}
                  aria-expanded={open === group.id}
                  aria-controls={`menu-${group.id}`}
                  onClick={() => setOpen(open === group.id ? '' : group.id)}
                  onKeyDown={(e) => {
                    if (e.key !== 'ArrowDown') return;
                    e.preventDefault();
                    const item = e.currentTarget.parentElement;
                    setOpen(group.id);
                    requestAnimationFrame(() => item?.querySelector('a')?.focus());
                  }}
                >
                  {t(group.label)}
                  <ChevronDown size={15} aria-hidden />
                </button>
                <motion.div
                  id={`menu-${group.id}`}
                  className={group.wide ? 'nav-menu wide' : 'nav-menu'}
                  hidden={open !== group.id}
                  initial={false}
                  animate={open === group.id ? { opacity: [0, 1], y: [-6, 0] } : { opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  onKeyDown={arrowKeys}
                >
                  <Entries group={group} route={route} />
                </motion.div>
              </div>
            ))}
            {topLinks.map((link) => direct(link, 'nav-link'))}
          </nav>
          <div className="header-actions">
            <button type="button" className="icon-btn lang-toggle" aria-pressed={lang === 'ur'} aria-label={lang === 'ur' ? 'انگریزی میں دیکھیں' : 'Switch to Urdu'} onClick={() => setLang(lang === 'ur' ? 'en' : 'ur')}>
              {lang === 'ur' ? 'English' : 'اردو'}
            </button>
            <ThemeSwitch />
            <button type="button" className="icon-btn nav-toggle" aria-label={t('Menu')} aria-expanded={drawer} aria-controls="mobile-nav" onClick={() => setDrawer(!drawer)}>
              {drawer ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
            </button>
          </div>
        </div>
        <motion.nav id="mobile-nav" className="drawer" aria-label="Mobile" hidden={!drawer} initial={false} animate={drawer ? { opacity: [0, 1] } : { opacity: 1 }} transition={{ duration: 0.18 }} onClick={close}>
          {direct(home, 'drawer-link')}
          {navGroups.map((group) => (
            <div key={group.id}>
              <button type="button" className={active === group.id ? 'drawer-link active' : 'drawer-link'} aria-expanded={sub === group.id} aria-controls={`sub-${group.id}`} onClick={() => setSub(sub === group.id ? '' : group.id)}>
                {t(group.label)}
                <ChevronDown size={18} aria-hidden />
              </button>
              <div id={`sub-${group.id}`} className="drawer-sub" hidden={sub !== group.id}>
                <Entries group={group} route={route} />
              </div>
            </div>
          ))}
          {topLinks.map((link) => direct(link, 'drawer-link'))}
        </motion.nav>
      </header>
      <LangNote />
    </MotionConfig>
  );
}
