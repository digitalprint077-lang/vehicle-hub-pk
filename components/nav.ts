export type NavLink = { href: string; label: string };
export type NavEntry = NavLink | { heading: string };
export type NavGroup = { id: string; label: string; wide?: boolean; items: NavEntry[] };

const g = (slug: string, label: string): NavLink => ({ href: `/guides/${slug}`, label });

const provinces: NavLink[] = [
  g('punjab-excise', 'Punjab'),
  g('sindh-excise', 'Sindh'),
  g('kpk-excise', 'Khyber Pakhtunkhwa'),
  g('islamabad-excise', 'Islamabad'),
  g('balochistan-excise', 'Balochistan'),
  g('gilgit-excise', 'Gilgit-Baltistan'),
  g('districts', 'Azad Kashmir districts'),
];

const tools: NavLink[] = [
  g('ownership-transfer', 'Ownership transfer'),
  g('buyer-checklist', 'Buyer checklist'),
  g('vehicle-documents', 'Vehicle documents'),
  g('cost-calculator', 'Cost calculator'),
];

const news: NavLink = { href: '/news', label: 'Auto news' };
const how: NavLink = { href: '/how-it-works', label: 'How it works' };
const notifications: NavLink = { href: '/notifications', label: 'Notifications' };
const about: NavLink = { href: '/about', label: 'About' };
const contact: NavLink = { href: '/contact', label: 'Contact' };

const licence = (id: string, label: string, verify: string, href: string): NavLink[] => [
  g(`driving-licence#${id}`, label),
  { href, label: verify },
];

export const home: NavLink = { href: '/', label: 'Home' };
export const topLinks: NavLink[] = [notifications, about, contact];

export const navGroups: NavGroup[] = [
  {
    id: 'services',
    label: 'Vehicle services',
    items: [g('provinces', 'All vehicle services'), g('vehicle-verification', 'Vehicle verification'), g('token-tax', 'Token tax'), ...tools, g('smart-card', 'Smart card'), g('e-challan', 'E-Challan')],
  },
  { id: 'provinces', label: 'Provinces', items: [g('provinces', 'All provinces'), ...provinces] },
  {
    id: 'licence',
    label: 'Driving licence',
    wide: true,
    items: [
      g('driving-licence', 'All licence portals'),
      g('driving-licence#verify', 'Verify a licence'),
      { heading: 'By region' },
      ...licence('punjab', 'Punjab DLIMS', 'Punjab verify', 'https://dlims.punjab.gov.pk/verify'),
      ...licence('sindh', 'Sindh DLIMS', 'Sindh verify', 'https://www.dlimssindh.com/verify'),
      ...licence('islamabad', 'Islamabad ITP', 'Islamabad verify', 'https://dlims.islamabadpolice.gov.pk/verify-license-information'),
      ...licence('kpk', 'KPK licence', 'KPK verify', 'https://dastakappecitizenkp.pk/'),
      ...licence('balochistan', 'Balochistan QTP', 'Balochistan verify', 'https://qtp.gob.pk/driving/verfication'),
      ...licence('gilgit', 'Gilgit DLMIS', 'Gilgit verify', 'https://dlmis.gbp.gov.pk/verify/'),
    ],
  },
  {
    id: 'guides',
    label: 'Guides',
    wide: true,
    items: [news, g('driving-licence', 'Driving licence'), g('vehicle-verification', 'Vehicle verification'), g('token-tax', 'Token tax'), ...tools, g('e-challan', 'E-Challan'), g('smart-card', 'Smart card'), g('districts', 'District directory'), how],
  },
];

export const footerGroups: { title: string; items: NavLink[] }[] = [
  { title: 'Services', items: [g('provinces', 'Vehicle services'), g('vehicle-verification', 'Verification'), g('token-tax', 'Token tax'), tools[0], tools[2], g('e-challan', 'E-Challan'), g('driving-licence', 'Driving licence')] },
  { title: 'Provinces', items: provinces },
  { title: 'Guides', items: [news, tools[1], tools[3], g('smart-card', 'Smart card'), g('districts', 'District directory'), how] },
  { title: 'Company', items: [about, notifications, contact, { href: '/privacy', label: 'Privacy' }] },
];

export function activeGroup(route: string) {
  if (route === '/guides/driving-licence') return 'licence';
  if (/^\/guides\/(provinces|districts|.*-excise)$/.test(route)) return 'provinces';
  if (route.startsWith('/guides/')) return 'services';
  if (route.startsWith('/news') || route === '/how-it-works') return 'guides';
  return '';
}

export const isExternal = (href: string) => /^https?:/.test(href);
export const externalProps = (href: string) =>
  isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer', title: 'Opens in a new tab' } : {};
