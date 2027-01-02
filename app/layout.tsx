import type { Metadata, Viewport } from 'next';
import { TabMotion } from '@/components/TabMotion';
import './globals.css';

const googleTagId = 'GTM-KDHLJ9V3';
// Tag Manager container. It shares dataLayer and the gtag setup with the Analytics tag.
const tagManagerId = 'GTM-WTXKWPS7';

const googleTagBoot = `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`;

const themeBoot = `(function(){try{var t=localStorage.getItem('pei-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch(e){document.documentElement.setAttribute('data-theme','light');}try{if(localStorage.getItem('pei-lang')==='ur'){document.documentElement.lang='ur';document.documentElement.dir='rtl';}}catch(e){}try{if(!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){document.documentElement.classList.add('tab-motion');}}catch(e){}})();`;

const assetBoot = `(function(){var key='vh-asset-reload';window.addEventListener('error',function(event){var target=event.target;if(!target||(target.tagName!=='SCRIPT'&&target.tagName!=='LINK'))return;var src=target.src||target.href||'';if(src.indexOf('/_next/static/')===-1)return;try{if(sessionStorage.getItem(key)==='1')return;sessionStorage.setItem(key,'1');}catch(e){}window.location.reload();},true);})();`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://vehiclehubpk.com'),
  icons: {
    icon: [
      { url: '/assets/favicon.svg', type: 'image/svg+xml' },
      { url: '/assets/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/assets/logo-192.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script async src={`https://www.googletagmanager.com/gtm.js?id=${googleTagId}`} />
        <script async src={`https://www.googletagmanager.com/gtm.js?id=${tagManagerId}`} />
        <script dangerouslySetInnerHTML={{ __html: googleTagBoot }} />
        <meta name="theme-color" content="#038b45" />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <script dangerouslySetInnerHTML={{ __html: assetBoot }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;600;700&family=Outfit:wght@400;500;600;700&display=swap"
        />
        <link rel="preload" href="/css/site.css?v=20261225ic1" as="style" fetchPriority="high" />
        <link rel="stylesheet" href="/css/site.css?v=20261225ic1" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2737329299369962"
          crossOrigin="anonymous"
        />
      </head>
      <body suppressHydrationWarning>
        {children}
        <TabMotion />
      </body>
    </html>
  );
}
