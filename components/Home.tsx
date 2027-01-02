import { ArrowLeftRight, ArrowRight, BadgeCheck, Calculator, CarFront, ClipboardCheck, CreditCard, FileText, IdCard, Landmark, MapPin, Megaphone, Receipt, Search, ShieldCheck, TriangleAlert, Map as MapIcon } from 'lucide-react';
import { QuickSearch, type SearchItem } from './QuickSearch';
import { Reveal } from './Reveal';
import { AdSlot, Button, IconBox, More, Section, TextLink } from './ui';

export type NewsCard = { href: string; title: string; text: string; label: string; date: string; dateText: string; image: string };

const services = [
  { slug: 'vehicle-verification', title: 'Vehicle Verification', Icon: ShieldCheck, text: 'Confirm the official record before you buy or transfer.', more: 'Punjab MTMIS steps, plus Sindh, Islamabad, Balochistan, and Gilgit.', keywords: 'ownership check owner record' },
  { slug: 'token-tax', title: 'Token Tax', Icon: Receipt, text: 'Check dues and the official payment links listed for each region.', more: 'Punjab checks, and the official pay links listed for other regions.', keywords: 'pay payment epay' },
  { slug: 'e-challan', title: 'E-Challan', Icon: TriangleAlert, text: 'Unpaid fines that can block a Punjab transfer, plus regional notes.', more: '', keywords: 'echallan traffic fine ticket' },
  { slug: 'driving-licence', title: 'Driving Licence', Icon: IdCard, text: 'Apply, verify, or track on the official portal for the issuing region.', more: 'Official portals for Punjab, Sindh, Islamabad, KPK, Balochistan, and Gilgit-Baltistan.', keywords: 'license dlims driving' },
  { slug: 'ownership-transfer', title: 'Ownership Transfer', Icon: ArrowLeftRight, text: 'Documents, buyer and seller steps, and fees only where a source was checked.', more: 'Province differences, official links, and fees only where the source was verified.', keywords: 'sell sale' },
  { slug: 'vehicle-documents', title: 'Vehicle Documents', Icon: FileText, text: 'Search registration papers, plates, transfer documents, licences, and tax receipts.', more: '', keywords: 'registration book papers' },
];

type Region = { name: string; tag: string; slug: string; text: string; logo?: string; alt?: string; cta?: string; links?: [string, string][] };
const regions: Region[] = [
  { name: 'Punjab', tag: 'Excise', slug: 'punjab-excise', logo: 'punjab.svg', alt: 'Government of Punjab logo', text: 'MTMIS verification, e-smart card, tracking, e-Pay payments, and route permit.', links: [['Visit', 'https://mtmis.excise.punjab.gov.pk/'], ['Route Permit', 'https://pdtg-transport.punjab.gov.pk/route-permit']] },
  { name: 'Sindh', tag: 'Excise', slug: 'sindh-excise', logo: 'sindh.svg', alt: 'Government of Sindh logo', text: 'Vehicle verification, CNIC search, number plate check, and tax tools.', links: [['Visit', 'https://excise.gos.pk/']] },
  { name: 'Khyber Pakhtunkhwa', tag: 'KPK', slug: 'kpk-excise', logo: 'kpk.png', alt: 'Dastak KP logo', text: 'Driving licence verify and track on the KPK citizen portal. This site does not list a KPK vehicle-ownership search.', links: [['Licence portal', 'https://dastakappecitizenkp.pk/']] },
  { name: 'Islamabad', tag: 'Excise', slug: 'islamabad-excise', logo: 'islamabad.svg', alt: 'State emblem of Pakistan', text: 'Vehicle detail check, registration/transfer, smart card status, and challan tools.', links: [['Visit', 'https://islamabadexcise.gov.pk/']] },
  { name: 'Balochistan', tag: 'Excise', slug: 'balochistan-excise', logo: 'balochistan.png', alt: 'Balochistan Excise logo', text: 'Online vehicle verification, tax payment, number plate check, and tax rates.', links: [['Visit', 'https://excise.balochistan.gov.pk/']] },
  { name: 'Gilgit-Baltistan', tag: 'Excise', slug: 'gilgit-excise', logo: 'gilgit.png', alt: 'Gilgit Excise logo', text: 'GB Excise portal for motor vehicle registration, vehicle search, and token tax.', links: [['Visit', 'https://gbexcise.gov.pk/']] },
  { name: 'Azad Jammu & Kashmir', tag: 'AJK', slug: 'districts', cta: 'Open directory', text: 'District names and plate codes are in the directory. No Excise service link is published for Azad Kashmir.' },
];

const featured = [
  { slug: 'buyer-checklist', tag: 'Buying', title: 'Buyer checklist', image: 'guide-inspect', alt: 'A buyer inspecting the wheel of a used car', text: 'A local checklist for a used-vehicle purchase. Tick purchase checks, then confirm ownership on the official portal. It does not verify ownership.' },
  { slug: 'cost-calculator', tag: 'Estimate', title: 'Vehicle cost calculator', image: 'guide-keys', alt: 'A hand holding car keys in a showroom', text: 'Estimate tax and fee lines where an official schedule was checked. Schedule lines only. Not an official quotation.' },
  { slug: 'smart-card', tag: 'Registration', title: 'Smart card', image: 'guide-road', alt: 'A green car driving on a motorway', text: 'Punjab tracking, plus what other regions currently publish.' },
];

const more = [
  { href: '/guides/districts', Icon: MapPin, title: 'District directory', text: 'District names and plate codes for Punjab, Sindh, KPK, Islamabad, Balochistan, Azad Kashmir, and Gilgit-Baltistan.' },
  { href: '/guides/driving-licence', Icon: IdCard, title: 'Driving licence by province', text: services[3].more },
  { href: '/guides/vehicle-verification', Icon: CarFront, title: 'Vehicle verification', text: services[0].more },
  { href: '/guides/token-tax', Icon: Calculator, title: 'Token tax', text: services[1].more },
  { href: '/guides/ownership-transfer', Icon: ClipboardCheck, title: 'Ownership transfer', text: services[4].more },
];

const steps = [
  ['Pick your region', 'Start with the province or ICT that matches the vehicle’s registration.'],
  ['Choose the service', 'Open the guide for verification, token tax, transfer, challan, documents, or driving licence.'],
  ['Check on the government site', 'The result comes from the official portal. Vehicle Hub PK only explains the steps and lists the link.'],
  ['Confirm before you buy', 'Match engine and chassis numbers, and clear tax or challan questions early.'],
];

const notes = [
  { title: 'Khyber Pakhtunkhwa', text: 'This site lists KPK driving-licence verify and track links. It does not list a KPK vehicle-ownership search.', href: '/guides/kpk-excise', cta: 'KPK licence and Excise links' },
  { title: 'Azad Kashmir', text: 'Azad Kashmir districts are listed for plate and name lookup only. No Excise service link is published for that region.', href: '/guides/districts', cta: 'Open the district directory' },
  { title: 'Used-vehicle checks', text: 'Before buying, confirm ownership on the official Excise portal for that province, match engine and chassis numbers, and clear token tax or e-challan questions early.', href: '/guides/vehicle-verification', cta: 'Verification guide' },
];

const searchItems: SearchItem[] = [
  ...services.map((s) => ({ href: `/guides/${s.slug}`, title: s.title, text: s.text, keywords: `${s.more} ${s.keywords}` })),
  ...featured.map((f) => ({ href: `/guides/${f.slug}`, title: f.title, text: f.text })),
  { href: more[0].href, title: more[0].title, text: more[0].text, keywords: 'azad jammu kashmir ajk' },
  ...regions.filter((r) => r.logo).map((r) => ({ href: `/guides/${r.slug}`, title: `${r.name} Excise`, text: r.text, keywords: r.tag })),
  { href: '/news', title: 'Auto news', text: 'Car price changes, new launches, fuel prices, and auto policy updates in Pakistan.', keywords: 'petrol diesel toyota honda suzuki kia hyundai' },
  { href: '/how-it-works', title: 'How it works', text: 'A short path from a vehicle check to the official Excise portal for that registration.' },
];

const ribbon = (
  <>
    Vehicle Hub PK — token tax, ownership transfer, vehicle insurance, fitness certificate, and route permit. گاڑی ٹوکن ٹیکس، گاڑی کی ٹرانسفر، گاڑی کی انشورنس، فٹنس سرٹیفکیٹ اور روٹ پرمٹ کے لیے آفیشل پورٹلز تک رسائی اور رہنمائی۔ رابطہ: <span dir="ltr">0344-3996009</span> | vehiclehubpk.com
  </>
);

const stagger = (i: number, per = 3) => (i % per) * 0.07;

export function Home({ news }: { news: NewsCard[] }) {
  return (
    <main id="main" tabIndex={-1}>
      <aside className="ribbon" aria-label="Advertisement details">
        <div className="wrap">
          <p className="ribbon-badge"><Megaphone size={15} aria-hidden /> اعلان <span>ADVERTISEMENT</span></p>
          <div className="ribbon-track" dir="ltr">
            <div className="ribbon-move">
              <p>{ribbon}</p>
              <p aria-hidden>{ribbon}</p>
            </div>
          </div>
          <a href="/notifications" aria-label="See Details تفصیلات دیکھیں">See Details <span>تفصیلات دیکھیں</span> <ArrowRight size={15} className="flip" aria-hidden /></a>
        </div>
      </aside>

      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow"><BadgeCheck size={15} aria-hidden /> Official Excise guides for Pakistan</p>
            <h1>Find the <em>token tax guide</em> and official portal for your province</h1>
            <p>Choose a region and a task. Vehicle Hub PK shows the matching guide and the official portal already listed on this site. Azad Kashmir is covered by the district directory only. No Excise service link is published for it here.</p>
            <div className="hero-actions">
              <Button href="#service-finder" arrow>Find a service</Button>
              <Button href="/guides/provinces" variant="ghost">Browse provinces</Button>
            </div>
            <ul className="hero-facts">
              <li><MapIcon size={18} aria-hidden /> 7 regions covered</li>
              <li><Landmark size={18} aria-hidden /> Links to official portals</li>
              <li><ShieldCheck size={18} aria-hidden /> Independent guides</li>
            </ul>
          </div>
          <div className="hero-media">
            <img src="/assets/photos/hero-car.webp" srcSet="/assets/photos/hero-car-720.webp 720w, /assets/photos/hero-car.webp 1152w" sizes="(max-width: 1023px) 100vw, 580px" width={1152} height={864} alt="White SUV parked on a road beside green hills" fetchPriority="high" />
            <a className="card lift hero-chip" href="/guides/vehicle-verification">
              <IconBox><CarFront size={22} /></IconBox>
              <span><strong>Buying a used car?</strong><small>Check the official record first</small></span>
            </a>
          </div>
        </div>
      </section>

      <section className="wrap search-panel" aria-labelledby="search-title">
        <div className="card">
          <div className="search-head">
            <h2 id="search-title"><Search size={22} aria-hidden /> Vehicle services search</h2>
            <QuickSearch items={searchItems} />
          </div>
          <form className="finder" id="service-finder" action="/guides/provinces">
            <label>Province or region
              <select name="region" required defaultValue="">
                <option value="">Choose a region</option>
                <option value="punjab">Punjab</option>
                <option value="sindh">Sindh</option>
                <option value="kpk">Khyber Pakhtunkhwa</option>
                <option value="islamabad">Islamabad</option>
                <option value="balochistan">Balochistan</option>
                <option value="gilgit">Gilgit-Baltistan</option>
                <option value="ajk">Azad Kashmir</option>
              </select>
            </label>
            <label>Vehicle service
              <select name="task" required defaultValue="">
                <option value="">Choose a service</option>
                <option value="verify">Verify a vehicle</option>
                <option value="tax">Token tax or pay dues</option>
                <option value="licence">Verify a driving licence</option>
                <option value="challan">Check a challan</option>
                <option value="card">Smart card status</option>
              </select>
            </label>
            <label id="finder-category-wrap" hidden>Vehicle category
              <select name="category" defaultValue="">
                <option value="">Any category</option>
                <option value="motorcycle">Motorcycle</option>
                <option value="car">Car</option>
              </select>
            </label>
            <button className="btn" type="submit">Show guides and official links</button>
            <div className="finder-results" id="finder-results" hidden aria-live="polite" />
            <noscript><p className="form-note">JavaScript is off. Open the province list to choose a guide.</p></noscript>
          </form>
        </div>
      </section>

      <AdSlot at="top" />

      <Section id="popular-services-title" eyebrow="Services" title="Popular services" text="Start with the guide for the check you need, then open the official portal for the registration region." action={<TextLink href="/guides/provinces">All vehicle services</TextLink>}>
        <div className="grid g3">
          {services.map(({ slug, title, text, Icon }, i) => (
            <Reveal key={slug} delay={stagger(i)}>
              <a className="card lift svc" href={`/guides/${slug}`}>
                <IconBox><Icon size={23} /></IconBox>
                <h3>{title}</h3>
                <p>{text}</p>
                <More>Open guide</More>
              </a>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section id="province-title" eyebrow="Regions" title="Choose a province or region" text="Excise records are separate by province and ICT. Use the portal that matches the vehicle’s registration.">
        <div className="grid g4">
          {regions.map((r, i) => (
            <Reveal key={r.name} delay={stagger(i, 4)}>
              <article className="card lift region">
                <div className="region-top">
                  <span className="logo-plate">{r.logo ? <img src={`/assets/provinces/${r.logo}`} width={48} height={48} alt={r.alt} loading="lazy" /> : <span aria-hidden>AJK</span>}</span>
                  <span className="tag">{r.tag}</span>
                </div>
                <h3>{r.name}</h3>
                <p>{r.text}</p>
                <div className="region-actions">
                  <Button small href={`/guides/${r.slug}`}>{r.cta ?? 'Open guide'}</Button>
                  {r.links?.map(([label, href]) => <Button key={href} small variant="ghost" href={href}>{label}</Button>)}
                </div>
              </article>
            </Reveal>
          ))}
          <Reveal delay={0.21}>
            <a className="lift region-all" href="/guides/provinces">
              <MapIcon size={32} aria-hidden />
              <div><h3>All provinces</h3><p>Compare Excise services and official portals on one page.</p></div>
              <ArrowRight size={22} className="flip" aria-hidden />
            </a>
          </Reveal>
        </div>
      </Section>

      <AdSlot at="inarticle" />

      <Section id="guides-title" eyebrow="Featured guides" title="Popular vehicle guides" text="Each guide uses the official links already published on this site.">
        <div className="grid g3">
          {featured.map((f, i) => (
            <Reveal key={f.slug} delay={stagger(i)}>
              <a className="card lift gcard" href={`/guides/${f.slug}`}>
                <div className="media"><img src={`/assets/photos/${f.image}.webp`} width={800} height={450} alt={f.alt} loading="lazy" /></div>
                <div className="gcard-body">
                  <span className="tag">{f.tag}</span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                  <More>Read guide</More>
                </div>
              </a>
            </Reveal>
          ))}
        </div>
        <div className="mini-grid">
          {more.map(({ href, Icon, title, text }) => (
            <a key={href} className="card lift mini" href={href}>
              <Icon size={20} aria-hidden />
              <strong>{title}</strong>
              <span>{text}</span>
            </a>
          ))}
        </div>
      </Section>

      <Section id="news-title" eyebrow="News" title="Latest auto news" text="Car price changes, new launches, fuel prices, and auto policy updates in Pakistan." action={<TextLink href="/news">See all auto news</TextLink>}>
        <div className="grid g3">
          {news.map((n, i) => (
            <Reveal key={n.href} delay={stagger(i)}>
              <a className="card lift ncard" href={n.href}>
                {n.image && <div className="media"><img src={n.image} width={1200} height={675} alt="" loading="lazy" /></div>}
                <div className="ncard-body">
                  <span className="tag">{n.label}</span>
                  <h3>{n.title}</h3>
                  <p>{n.text}</p>
                  <time dateTime={n.date}>{n.dateText}</time>
                  <More>Read story</More>
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      </Section>

      <section className="section wrap" aria-labelledby="how-title">
        <Reveal className="">
          <div className="steps">
            <div className="steps-head">
              <div>
                <h2 id="how-title">How Vehicle Hub PK works</h2>
                <p>A short path from a vehicle check to the official Excise portal for that registration.</p>
              </div>
              <Button href="/how-it-works" variant="light" arrow>Read the full how-it-works guide</Button>
            </div>
            <ol>
              {steps.map(([title, text], i) => (
                <li key={title}><span aria-hidden>{i + 1}</span><strong>{title}</strong><p>{text}</p></li>
              ))}
            </ol>
          </div>
        </Reveal>
      </section>

      <Section id="notice-title" eyebrow="Notes" title="Important announcements" action={<TextLink href="/notifications">See website notifications and updates</TextLink>}>
        <div className="grid g3">
          {notes.map((n, i) => (
            <Reveal key={n.title} delay={stagger(i)}>
              <article className="card note">
                <IconBox><Megaphone size={21} /></IconBox>
                <h3>{n.title}</h3>
                <p>{n.text}</p>
                <TextLink href={n.href}>{n.cta}</TextLink>
              </article>
            </Reveal>
          ))}
        </div>
        <section className="card trust" aria-labelledby="trust-title">
          <IconBox><ShieldCheck size={23} /></IconBox>
          <div>
            <h2 id="trust-title">Trust and official portals</h2>
            <p>Vehicle Hub PK publishes independent guides and links to official services. It is not a substitute for Excise offices or government portals. Always confirm payments and ownership on official websites.</p>
            <p>Vehicle Hub PK is not a government website. Use only the official portals linked from the matching province page.</p>
            <div className="trust-links">
              <TextLink href="/about">About Vehicle Hub PK</TextLink>
              <TextLink href="/privacy">Privacy policy</TextLink>
              <TextLink href="/contact">Report a correction</TextLink>
            </div>
          </div>
        </section>
      </Section>

      <AdSlot at="footer" />
    </main>
  );
}
