'use client';

import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export type SearchItem = { href: string; title: string; text: string; keywords?: string };

export function QuickSearch({ items }: { items: SearchItem[] }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = items
    .filter((item) => {
      const hay = `${item.title} ${item.text} ${item.keywords ?? ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => Number(b.title.toLowerCase().includes(words[0])) - Number(a.title.toLowerCase().includes(words[0])))
    .slice(0, 6);
  const show = open && words.length > 0;

  useEffect(() => {
    if (!show) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [show]);

  return (
    <div
      className="quick"
      role="search"
      ref={box}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => {
        const links = [...(box.current?.querySelectorAll('a') ?? [])];
        const at = links.indexOf(document.activeElement as HTMLAnchorElement);
        if (e.key === 'Escape') {
          box.current?.querySelector('input')?.focus();
          setOpen(false);
        } else if (e.key === 'Enter' && at < 0 && show && links[0]) {
          links[0].click();
        } else if (show && links.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
          e.preventDefault();
          links[(at + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
        }
      }}
    >
      <Search size={18} aria-hidden />
      <input
        type="search"
        value={query}
        placeholder="Search guides, e.g. MTMIS"
        aria-label="Search guides"
        autoComplete="off"
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
      />
      {show && (
        <ul className="quick-list" aria-live="polite">
          {found.map((item) => (
            <li key={item.href}>
              <a href={item.href} onClick={() => setOpen(false)}>{item.title}<small>{item.text}</small></a>
            </li>
          ))}
          {!found.length && <li className="empty">No guide matches “{query}”. Try a province or service name.</li>}
        </ul>
      )}
    </div>
  );
}
