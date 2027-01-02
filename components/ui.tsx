import { ArrowRight, ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { externalProps, isExternal } from './nav';

export function Button({ href, children, variant = '', small = false, arrow = false }: { href: string; children: ReactNode; variant?: '' | 'ghost' | 'light'; small?: boolean; arrow?: boolean }) {
  return (
    <a href={href} className={['btn', variant, small && 'sm'].filter(Boolean).join(' ')} {...externalProps(href)}>
      {children}
      {isExternal(href) ? <ExternalLink size={14} aria-hidden /> : arrow && <ArrowRight size={17} className="flip" aria-hidden />}
    </a>
  );
}

export function Arrow() {
  return <ArrowRight size={16} className="flip" aria-hidden />;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return <a className="text-link" href={href}>{children}<Arrow /></a>;
}

export function More({ children }: { children: ReactNode }) {
  return <span className="text-link">{children}<Arrow /></span>;
}

export function IconBox({ children }: { children: ReactNode }) {
  return <span className="icon-box" aria-hidden>{children}</span>;
}

export function AdSlot({ at }: { at: 'top' | 'inarticle' | 'footer' }) {
  return <div className={`ad-slot ad-${at}`} data-ad={at}>Advertisement</div>;
}

export function Section({ id, eyebrow, title, text, action, children }: { id: string; eyebrow: string; title: string; text?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="section wrap" aria-labelledby={id}>
      <div className="section-head">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={id}>{title}</h2>
          {text && <p>{text}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
