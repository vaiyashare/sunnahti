import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from './firebase';
import { doc, getDoc } from 'firebase/firestore';
import HomeLanding from './components/HomeLanding';
import PainSolutionLanding from './components/PainSolutionLanding';
import AdminPanel from './components/AdminPanel';
import { PixelConfig } from './types';

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<string>('/');
  const [pixels, setPixels] = useState<PixelConfig | null>(null);

  const normalizePath = (path: string) => {
    let cleanPath = path.split('?')[0].split('#')[0];
    if (cleanPath.length > 1 && cleanPath.endsWith('/')) {
      cleanPath = cleanPath.slice(0, -1);
    }
    return cleanPath.toLowerCase() || '/';
  };

  // Native, lightweight router synchronizer
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentRoute(normalizePath(window.location.pathname));
    };

    // Run initially
    handleLocationChange();

    // Listen to back/forward button clicks
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  // Custom client-side router navigate helper
  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentRoute(normalizePath(path));
  };

  // Dynamically load pixels configuration from Firebase and inject tracking scripts to page head
  const loadAndInjectPixels = async () => {
    try {
      let pixelsDoc;
      try {
        pixelsDoc = await getDoc(doc(db, 'settings', 'pixels'));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'settings/pixels');
      }

      if (pixelsDoc.exists()) {
        const pData = pixelsDoc.data() as PixelConfig;
        setPixels(pData);

        // Standard 1. Meta Pixel dynamic injection
        if (pData.metaPixelId && pData.metaPixelEnabled) {
          injectMetaPixel(pData.metaPixelId);
        }

        // Standard 2. Google Analytics dynamic injection
        if (pData.googleAnalyticsId && pData.googleAnalyticsEnabled) {
          injectGoogleAnalytics(pData.googleAnalyticsId);
        }

        // Standard 3. TikTok Pixel dynamic injection
        if (pData.tiktokPixelId && pData.tiktokPixelEnabled) {
          injectTikTokPixel(pData.tiktokPixelId);
        }
      }
    } catch (err) {
      console.error('Error fetching marketing pixels for injection:', err);
    }
  };

  useEffect(() => {
    loadAndInjectPixels();
  }, []);

  // Helper function to mount Facebook Pixel
  const injectMetaPixel = (pixelId: string) => {
    // Check if script already exists to avoid dupes
    if (document.getElementById('meta-pixel-init')) return;

    const f = window as any;
    if (!f.fbq) {
      f.fbq = function() {
        f.fbq.callMethod ? f.fbq.callMethod.apply(f, arguments) : f.fbq.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = f.fbq;
      f.fbq.push = f.fbq;
      f.fbq.loaded = !0;
      f.fbq.version = '2.0';
      f.fbq.queue = [];
    }

    const script = document.createElement('script');
    script.id = 'meta-pixel-init';
    script.innerHTML = `
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', '${pixelId}');
      fbq('track', 'PageView');
    `;
    document.head.appendChild(script);

    // noscript alternative
    const noscript = document.createElement('noscript');
    noscript.innerHTML = `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1" />`;
    document.head.appendChild(noscript);
  };

  // Helper function to mount Google Analytics
  const injectGoogleAnalytics = (gtagId: string) => {
    if (document.getElementById('google-analytics-init')) return;

    // Load gtag.js library script
    const libScript = document.createElement('script');
    libScript.async = true;
    libScript.src = `https://www.googletagmanager.com/gtag/js?id=${gtagId}`;
    document.head.appendChild(libScript);

    // Init script
    const initScript = document.createElement('script');
    initScript.id = 'google-analytics-init';
    initScript.innerHTML = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${gtagId}');
    `;
    document.head.appendChild(initScript);
  };

  // Helper function to mount TikTok Pixel
  const injectTikTokPixel = (pixelId: string) => {
    if (document.getElementById('tiktok-pixel-init')) return;

    const script = document.createElement('script');
    script.id = 'tiktok-pixel-init';
    script.innerHTML = `
      !function (w, d, t) {
        w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","setAndTrack","load","type","enableCookie","autoTrack","use","unuse"],"ttq.setAndTrack=function(t,e){t.tt_write=e,ttq.set(t)};var i=function(t,e){var n=ttq.methods;for(var r=0;r<n.length;r++)!function(t,n){n[t]=function(){n.push([t].concat(Array.prototype.slice.call(arguments,0)))}}(n[r],ttq);ttq.setAndTrack(t,e)};ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=r;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
        ttq.load('${pixelId}');
        ttq.page();
      }(window, document, 'ttq');
    `;
    document.head.appendChild(script);
  };

  // Tab routing selection
  switch (currentRoute) {
    case '/painsolution':
      return <PainSolutionLanding onNavigate={navigate} pixels={pixels} />;
    
    case '/admin':
      return <AdminPanel onNavigate={navigate} pixels={pixels} onRefreshPixels={loadAndInjectPixels} />;
    
    default:
      return <HomeLanding onNavigate={navigate} pixels={pixels} />;
  }
}
