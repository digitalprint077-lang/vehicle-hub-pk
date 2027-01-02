import { ShieldCheck } from 'lucide-react';
import { Brand } from './Header';
import { T } from './i18n';
import { footerGroups } from './nav';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Brand />
            <p>Clear Excise guides and official portal links for vehicle owners across Pakistan.</p>
          </div>
          {footerGroups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h3><T>{group.title}</T></h3>
              <ul>
                {group.items.map((item) => (
                  <li key={item.href}><a href={item.href}>{item.label}</a></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer-bottom">
          <p>© 2027 Vehicle Hub PK. Independent guides — not a government website.</p>
          <span><ShieldCheck size={16} aria-hidden /><T>Official portals only</T></span>
        </div>
      </div>
    </footer>
  );
}
