import type { Metadata, Viewport } from 'next';
import { OpenAd } from '@/components/OpenAd';
import { TabMotion } from '@/components/TabMotion';
import './globals.css';

const themeBoot = `(function(){try{var t=localStorage.getItem('pei-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch(e){document.documentElement.setAttribute('data-theme','light');}try{if(localStorage.getItem('pei-lang')==='ur'){document.documentElement.lang='ur';document.documentElement.dir='rtl';}}catch(e){}try{if(!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){document.documentElement.classList.add('tab-motion');}}catch(e){}})();`;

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
        <meta name="theme-color" content="#038b45" />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;600;700&family=Outfit:wght@400;500;600;700&display=swap"
        />
        <link rel="preload" href="/css/site.css?v=20261222ad12" as="style" fetchPriority="high" />
        <link rel="stylesheet" href="/css/site.css?v=20261222ad12" />
        <link rel="preconnect" href="https://bauval.org" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning>
        {children}
        <OpenAd />
        <TabMotion />
      </body>
    </html>
  );
}
