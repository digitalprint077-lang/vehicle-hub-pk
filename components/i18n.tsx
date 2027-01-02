'use client';

import { useSyncExternalStore } from 'react';

export type Lang = 'en' | 'ur';
const KEY = 'pei-lang';
const EVENT = 'vh-lang';

const ur: Record<string, string> = {
  'Skip to content': 'مواد پر جائیں',
  Home: 'ہوم',
  About: 'تعارف',
  Notifications: 'اطلاعات',
  Contact: 'رابطہ',
  'Vehicle services': 'گاڑی کی خدمات',
  Provinces: 'صوبے',
  'Driving licence': 'ڈرائیونگ لائسنس',
  Guides: 'رہنمائی',
  Menu: 'مینو',
  Services: 'خدمات',
  Company: 'ویب سائٹ',
  'Official portals only': 'صرف سرکاری پورٹل',
  Theme: 'تھیم',
  Light: 'لائٹ',
  Dark: 'ڈارک',
  System: 'سسٹم',
  'Guide text about fees, tax, and legal steps stays in English until a verified Urdu version is published.':
    'فیس، ٹیکس اور قانونی مراحل کا متن انگریزی میں رہے گا جب تک تصدیق شدہ اردو ترجمہ شائع نہ ہو۔',
};

export function readLang(): Lang {
  try {
    return localStorage.getItem(KEY) === 'ur' ? 'ur' : 'en';
  } catch {
    return document.documentElement.lang === 'ur' ? 'ur' : 'en';
  }
}

export function setLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* storage is blocked; the choice lasts for this page only */
  }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  const sync = () => setLang(readLang());
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', sync);
  window.addEventListener('pageshow', sync);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', sync);
    window.removeEventListener('pageshow', sync);
  };
}

const snapshot = (): Lang => (document.documentElement.lang === 'ur' ? 'ur' : 'en');

export function useLang() {
  const lang = useSyncExternalStore<Lang>(subscribe, snapshot, () => 'en');
  return { lang, t: (text: string) => (lang === 'ur' ? ur[text] ?? text : text) };
}

export function T({ children }: { children: string }) {
  return <>{useLang().t(children)}</>;
}

export function LangNote() {
  const { lang, t } = useLang();
  if (lang !== 'ur') return null;
  return <p className="lang-note">{t('Guide text about fees, tax, and legal steps stays in English until a verified Urdu version is published.')}</p>;
}
