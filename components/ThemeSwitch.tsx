'use client';

import { motion } from 'framer-motion';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLang } from './i18n';

type Mode = 'light' | 'dark' | 'system';
const KEY = 'pei-theme';
const modes = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'System', Icon: Monitor },
] as const;

function read(): Mode {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

function apply(mode: Mode) {
  const dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#07120c' : '#15803d');
}

export function ThemeSwitch() {
  const { t } = useLang();
  const [mode, setMode] = useState<Mode>('system');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      const next = read();
      setMode(next);
      apply(next);
    };
    sync();
    media.addEventListener('change', sync);
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', sync);
    return () => {
      media.removeEventListener('change', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [...(box.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
        const at = items.indexOf(document.activeElement as HTMLElement);
        items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
      }
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  const choose = (next: Mode) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* storage is blocked; the choice lasts for this page only */
    }
    setMode(next);
    apply(next);
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div className="theme-switch" ref={box} onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <button ref={button} type="button" className="icon-btn" aria-label={t('Theme')} title={t('Theme')} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Sun size={19} className="only-light" aria-hidden />
        <Moon size={19} className="only-dark" aria-hidden />
      </button>
      {open && (
        <motion.div className="theme-menu" role="menu" aria-label={t('Theme')} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }}>
          {modes.map(({ id, label, Icon }) => (
            <button key={id} type="button" role="menuitemradio" aria-checked={mode === id} data-mode={id} onClick={() => choose(id)}>
              <Icon size={17} aria-hidden />
              {t(label)}
              {mode === id && <Check size={16} aria-hidden />}
            </button>
          ))}
        </motion.div>
      )}
    </div>
  );
}
