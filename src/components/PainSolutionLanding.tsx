import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { doc, getDoc, setDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { ShoppingCart, Flame, Phone, CheckCircle2, ShieldAlert, Award, Sparkles, MessageCircle, RefreshCw, Printer, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LandingPageConfig, PixelConfig, Order } from '../types';

interface PainSolutionLandingProps {
  onNavigate: (route: string) => void;
  pixels: PixelConfig | null;
}

const getCleanPhone = (phone: string) => {
  const map: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  const eng = phone.split('').map(c => map[c] || c).join('');
  return eng.replace(/[^\d+]/g, '');
};

export default function PainSolutionLanding({ onNavigate, pixels }: PainSolutionLandingProps) {
  const [config, setConfig] = useState<LandingPageConfig | null>(null);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  
  // Submit state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState('');
  const [incompleteDocId, setIncompleteDocId] = useState<string | null>(null);

  // Tracking states
  const [hasStartedCheckout, setHasStartedCheckout] = useState(false);
  const [hasAddedPaymentInfo, setHasAddedPaymentInfo] = useState(false);

  // Helper inside PainSolutionLanding to log Pixel events to localStorage and trigger Meta Pixel
  const logPixelEvent = (name: string, payload: any) => {
    try {
      if (pixels?.metaPixelEnabled && (window as any).fbq) {
        (window as any).fbq('track', name, payload);
      }
      const existing = localStorage.getItem('sunnahti_pixel_log');
      const list = existing ? JSON.parse(existing) : [];
      const newEvent = {
        id: Math.random().toString(36).substr(2, 9),
        name,
        payload,
        timestamp: new Date().toISOString(),
        url: window.location.pathname
      };
      list.unshift(newEvent);
      localStorage.setItem('sunnahti_pixel_log', JSON.stringify(list.slice(0, 25)));
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.error(e);
    }
  };

  // Fake stock tracker
  const [remainingStock, setRemainingStock] = useState(5432);

  // Load configuration from Firebase
  useEffect(() => {
    async function loadLandingConfig() {
      try {
        let pageDoc;
        try {
          pageDoc = await getDoc(doc(db, 'landingPages', 'painsolution'));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'landingPages/painsolution');
        }

        if (pageDoc.exists()) {
          setConfig(pageDoc.data() as LandingPageConfig);
        } else {
          // Initialize/Seeding default Pain Solution landing page details as database seeds
          const defaultData: LandingPageConfig = {
            id: 'painsolution',
            title: 'জাপানিজ ন্যাচারাল পেইন সল্যুশন স্প্রে',
            keywords: 'Pain Solution Spray, Joint Pain, Herbal Spray, Japan Spray',
            price: 1250,
            originalPrice: 2200,
            deliveryFree: true,
            shippingCharge: 0,
            heading: '৪০ থেকে ৫০ বছরের যেকোনো পুরাতন ব্যথা ভালো করুন মাত্র ৫ মিনিটে!',
            description: 'সম্পূর্ণ জাপানি ফর্মুলায় তৈরি ১০০% কেমিক্যালমুক্ত ও ভেষজ উপাদানের মিশ্রণ যা আপনার হাঁটু, কোমর, পেশী বা গিরার যেকোনো পুরাতন ব্যথা স্থায়ীভাবে নির্মূল করবে ইনশাআল্লাহ।',
            ctaText: 'দ্রুত অর্ডার করতে এখানে ক্লিক করুন',
            phoneContact: '০১৮০৫-৭৫৬২০২',
            videoUrl1: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            videoTitle1: 'ন্যাচারাল পেইন সলিউশন স্প্রে এর ব্যবহার বিধি ও উপকারিতা',
            videoUrl2: '',
            videoTitle2: 'গ্রাহকদের সরাসরি সন্তুষ্টি ও ভিডিও রিভিউ',
            sections: [
              {
                id: 'sec1',
                type: 'hero',
                heading: '৪০ থেকে ৫০ বছরের ব্যথা হোক না কেনো একটি মাত্র স্প্রে মাধ্যমে সারা জীবনের জন্য স্থায়ীভাবে ভালো হয়ে যাবে ইনশাআল্লাহ',
                description: 'যখন শরীরে ব্যথা উঠে মা রে বাবারে বলে চিৎকার করছেন, তারা সম্পূর্ণ জাপানের তৈরি ন্যাচারাল পেইন সলিউশন ব্যবহার করতে পারেন। এটি আপনার হাঁটু গিরা থেকে শুরু করে দেহের প্রত্যেকটা অংকের ব্যথা, ভিতর থেকে নির্মূল করে দিবে সম্পূর্ণ কেমিক্যাল মেডিসিন মুক্ত প্রাকৃতিক উপাদান তৈরি ন্যাচারাল পেইন সলিউশন।'
              },
              {
                id: 'sec2',
                type: 'highlight',
                heading: 'কেন এটি ব্যবহার করবেন? কোনো প্রকার ক্ষতি ছাড়াই ব্যথা উধাও!',
                description: 'যেটা আপনার দেহের কোন ক্ষতি করবে না, কিন্তু আপনার দেহের যে কোন স্থানে যত পুরানো ব্যথা হোক না কেনো, একটি মাত্র স্প্রে করার মাধ্যমে মাত্র ৫ থেকে ১০ মিনিটের মধ্যে আপনার সম্পূর্ণ ব্যথা গায়েব হয়ে যাবে। এই স্প্রে টি আপনার ঘরে রেখে দিবেন আপনার বৃদ্ধ বাবা মা ঠিকমত ব্যথার কারণে নামাজ ও পড়তে পারছে না অথবা আপনার নিজের হাটু গিরা অথবা কোমরে কিংবা কোথাও যদি ব্যথা হয় এটা শুধু একবার স্প্রে করে দিবেন, পাঁচ মিনিটের মধ্যে দেখবেন সম্পূর্ণ ব্যাথা ভ্যানিশ!'
              },
              {
                id: 'sec3',
                type: 'features',
                heading: '১০০% ভেষজ উপাদানের জাদুকরী কার্যকারিতা',
                description: 'ব্যথার কারণে যারা বিভিন্ন ক্ষতিকর মেডিসিন বা পেন কিলার নিচ্ছেন, তাদেরকে বলব কেমিক্যালযুক্ত মেডিসিন নেওয়া বন্ধ করুন। কেমিক্যালের পরিবর্তে আমাদের ন্যাচারাল পেইন সলিউশন যেটা জাপানের তৈরি ১০০% কেমিক্যালমুক্ত প্রাকৃতিক, কোন ধরনের ভেজাল নেই, কোনো পার্শ্বপ্রতিক্রিয়া নেই।'
              },
              {
                id: 'sec4',
                type: 'banner',
                heading: 'লিমিটেড স্টক অ্যালার্ট! শেষ হওয়ার আগেই অর্ডার করুন',
                description: 'আমরা জাপান থেকে এবারে মোট ৩০ হাজার পিস স্প্রে নিয়ে এসেছি, যার মধ্যে ইতিমধ্যই ২৪,০০০ পিসের ও বেশি বিক্রি হয়ে গিয়েছে আলহামদুলিল্লাহ! এখন আর মাত্র ৫,০০০ পিস বাকি আছে। শেষ হওয়ার আগেই আজই নিশ্চিত করুন।'
              }
            ]
          };
          setConfig(defaultData);
          // Auto write to firebase so it template persists initially
          try {
            await setDoc(doc(db, 'landingPages', 'painsolution'), defaultData);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, 'landingPages/painsolution');
          }
        }
      } catch (err) {
        console.error('Error loading config:', err);
      } finally {
        setLoading(false);
      }
    }
    loadLandingConfig();
  }, []);

  // Stock randomizer countdown effect
  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingStock(prev => {
        if (prev <= 240) return prev;
        const sub = Math.floor(Math.random() * 3) + 1;
        return prev - sub;
      });
    }, 12000);
    return () => clearInterval(timer);
  }, []);

  // Set page meta keywords, title, and favicon Dynamically
  useEffect(() => {
    if (config) {
      if (config.keywords) {
        let meta = document.querySelector('meta[name="keywords"]');
        if (!meta) {
          meta = document.createElement('meta');
          meta.setAttribute('name', 'keywords');
          document.head.appendChild(meta);
        }
        meta.setAttribute('content', config.keywords);
      }

      // Dynamic Browser Title Update
      if (config.siteTitle) {
        document.title = config.siteTitle;
      } else if (config.title) {
        document.title = config.title;
      }

      // Dynamic Browser Favicon Update
      if (config.faviconUrl) {
        let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = config.faviconUrl;
      }

      // Track Facebook Pixel events for maximum data integrity
      logPixelEvent('PageView', {});
      logPixelEvent('ViewContent', {
        content_name: config.title || 'Japanese Natural Pain Solution Spray',
        content_ids: ['painsolution'],
        content_type: 'product',
        value: config.price || 1250,
        currency: 'BDT'
      });
    }
  }, [config]);

  // Sync draft / incomplete order to db in real-time
  useEffect(() => {
    if (customerPhone.length < 5 || orderCompleted || !config) return;

    const timer = setTimeout(async () => {
      try {
        const docId = incompleteDocId || `inc_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        setIncompleteDocId(docId);

        const draftOrder: Order = {
          id: docId,
          recipient_name: customerName || 'Incomplete Buyer',
          recipient_phone: customerPhone,
          recipient_address: customerAddress || 'Bangladesh',
          cod_amount: (config.price * quantity) + (config.deliveryFree ? 0 : config.shippingCharge),
          quantity: quantity,
          product_id: 'painsolution',
          product_title: config.title,
          status: 'incomplete',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          note: 'অসম্পূর্ণ অর্ডার প্যানেল: গ্রাহক কন্টাক্ট ইনফো দিয়েছেন কিন্তু চেকআউট বাটনে ক্লিক করেননি।'
        };

        try {
          await setDoc(doc(db, 'orders', docId), draftOrder);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `orders/${docId}`);
        }
      } catch (e) {
        console.error('Incomplete order draft save issue:', e);
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [customerName, customerPhone, customerAddress, quantity, config]);

  // Submit Order successfully
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName || !customerPhone || !customerAddress) {
      setErrorStatus('অনুগ্রহ করে আপনার নাম, মোবাইল নম্বর এবং সম্পূর্ণ ডেলিভারি ঠিকানা দিন।');
      return;
    }

    if (!/^01[3-9]\d{8}$/.test(customerPhone)) {
      setErrorStatus('দয়া করে সঠিক ১১-ডিজিটের বাংলাদেশী মোবাইল নম্বর দিন (যেমন: ০১৭০০০০০০০০)।');
      return;
    }

    setErrorStatus('');
    setIsSubmitting(true);

    try {
      // 1. Double/Duplicate order checks - Avoid accidental spamming clicks
      const qDup = query(
        collection(db, 'orders'),
        where('recipient_phone', '==', customerPhone),
        where('status', '==', 'success'),
        where('product_id', '==', 'painsolution')
      );
      let dupSnap;
      try {
        dupSnap = await getDocs(qDup);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
      if (!dupSnap.empty) {
        let isRecentlyDuped = false;
        const now = Date.now();
        dupSnap.forEach(d => {
          const data = d.data();
          if (data.createdAt) {
            const time = data.createdAt.toDate ? data.createdAt.toDate().getTime() : 0;
            if (now - time < 120000) { // under 2 mins
              isRecentlyDuped = true;
            }
          }
        });

        if (isRecentlyDuped) {
          setErrorStatus('আপনি অলরেডি ২ মিনিট আগে একটি অর্ডার প্লেস করেছেন। ডুপ্লিকেট বুকিং প্রতিরোধে আপনার রিকুয়েস্ট সাময়িক ব্লক করা হল। অনুগ্রহ করে অপেক্ষা করুন।');
          setIsSubmitting(false);
          return;
        }
      }

      // Generate pristine invoice ID
      const orderInvoice = `SNH-PS-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      const currentTotal = (config!.price * quantity) + (config!.deliveryFree ? 0 : config!.shippingCharge);

      // Total orders previously placed by this customer (re-checks for system stats)
      const repeatCountStats = dupSnap.size + 1;

      const finalOrder: Order = {
        id: orderInvoice,
        recipient_name: customerName,
        recipient_phone: customerPhone,
        recipient_address: customerAddress,
        cod_amount: currentTotal,
        quantity: quantity,
        product_id: 'painsolution',
        product_title: config!.title,
        status: 'success',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        note: notes || 'পেইন সলিউশন ল্যান্ডিং থেকে অর্ডার সম্পন্ন।',
        repeatCount: repeatCountStats
      };

      // Create primary order document
      try {
        await setDoc(doc(db, 'orders', orderInvoice), finalOrder);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderInvoice}`);
      }

      // Switch status of incomplete document order if existing
      if (incompleteDocId) {
        try {
          await setDoc(doc(db, 'orders', incompleteDocId), {
            id: incompleteDocId,
            status: 'deleted_draft',
            updatedAt: serverTimestamp()
          }, { merge: true });
        } catch (e) {
          handleFirestoreError(e, OperationType.UPDATE, `orders/${incompleteDocId}`);
        }
      }

      // Execute Pixel Purchase code if available
      if (pixels?.metaPixelEnabled && (window as any).fbq) {
        (window as any).fbq('track', 'Purchase', {
          value: currentTotal,
          currency: 'BDT',
          content_name: config?.title,
          content_ids: ['painsolution'],
          content_type: 'product'
        });
      }

      setCreatedOrderId(orderInvoice);
      setOrderCompleted(true);
    } catch (e) {
      console.error(e);
      setErrorStatus('অর্ডার নিতে সমস্যা হচ্ছে। দয়া করে ইন্টারনেট কানেকশন চেক করে আবার সাবমিট করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#faf8f5] text-[#5d7c3d]">
        <RefreshCw size={40} className="animate-spin mb-4" />
        <span className="font-bold text-sm tracking-widest font-mono">LOADING SUNNAHTI PORTAL...</span>
      </div>
    );
  }

  const effectivePrice = config?.price || 1250;
  const originalPrice = config?.originalPrice || 2200;
  const hasFreeShip = config?.deliveryFree !== false;
  const shipCost = hasFreeShip ? 0 : (config?.shippingCharge || 120);

  const getEmbedUrl = (url?: string) => {
    if (!url) return '';
    try {
      const trimmed = url.trim();
      if (trimmed.includes('embed/')) {
        return trimmed;
      }
      
      const ytMatch = trimmed.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/ ]{11})/i);
      if (ytMatch && ytMatch[1]) {
        return `https://www.youtube.com/embed/${ytMatch[1]}`;
      }
      
      const vimeoMatch = trimmed.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)(\d+)/i);
      if (vimeoMatch && vimeoMatch[1]) {
        return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
      }
    } catch (e) {
      console.error("Error parsing video URL:", e);
    }
    return url;
  };

  const isDirectVideoFile = (url?: string) => {
    if (!url) return false;
    const lower = url.toLowerCase().trim();
    return lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.ogg') || lower.endsWith('.mov');
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-stone-800 font-sans antialiased selection:bg-[#ebdcb3] selection:text-stone-900">
      
      {/* Tiny Notification Alert Header */}
      <div className="bg-[#9c2b2b] text-white text-center py-2 px-4 text-xs font-bold flex items-center justify-center gap-2 relative">
        <Flame size={15} className="animate-pulse" />
        <span>স্পেশাল ডিসকাউন্ট অফার! জাপান থেকে আমদানি করা জাপানি আসল ফর্মুলা স্প্রে কিনুন।</span>
        <span className="hidden md:inline bg-white/20 px-2 py-0.5 rounded-full text-[10px]">স্টক সীমিত</span>
      </div>

      {/* Main Container */}
      <header className="bg-white border-b border-stone-200 py-4 px-4 sticky top-0 z-30 shadow-sm backdrop-blur-md bg-white/90">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2 cursor-pointer" onClick={() => onNavigate('/')}>
            {config?.siteLogo ? (
              <img 
                src={config.siteLogo} 
                alt={config.siteTitle || "Sunnahti"} 
                className="h-10 max-w-[160px] object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            ) : (
              <>
                <div className="w-10 h-10 rounded-xl bg-[#5d7c3d] flex items-center justify-center text-white font-serif font-black text-2xl tracking-wider">
                  S
                </div>
                <div>
                  <span className="font-serif text-2xl font-black tracking-tight text-[#445b2b]">
                    {config?.siteTitle ? (config.siteTitle.length > 20 ? "Sunnahti" : config.siteTitle) : "Sunnahti"}
                  </span>
                  <p className="text-[9px] uppercase font-mono tracking-widest text-stone-400 font-bold">Herbal Solutions</p>
                </div>
              </>
            )}
          </div>

          <div className="hidden md:flex items-center space-x-6">
            <a href="#details" className="text-stone-600 hover:text-[#5d7c3d] text-sm font-semibold transition">প্রোডাক্ট বিবরণ</a>
            <a href="#why-natural" className="text-stone-600 hover:text-[#5d7c3d] text-sm font-semibold transition">কেন অনন্য?</a>
            <a href="#testimonials" className="text-stone-600 hover:text-[#5d7c3d] text-sm font-semibold transition">গ্রাহক মতামত</a>
          </div>

          <a 
            href={`tel:${getCleanPhone(config?.phoneContact || '০১৮০৫-৭৫৬২০২')}`}
            className="flex items-center gap-1.5 bg-[#5d7c3d] hover:bg-[#4d6634] text-white px-4 py-2 rounded-xl text-xs font-black transition shadow-sm"
          >
            <Phone size={14} /> {config?.phoneContact || '০১৮০৫-৭৫৬২০২'} এ কল দিন
          </a>
        </div>
      </header>

      {/* Landing Hero Section */}
      <section className="py-12 md:py-20 px-4 bg-gradient-to-b from-[#f5f1e8] to-[#faf8f5]">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          
          <div className="space-y-6">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold font-mono text-[#aa2d2d] bg-red-100 px-3 py-1 rounded-full animate-bounce">
              ⚡ জাপানি গবেষণার চমৎকার পেইন কিলার
            </span>
            
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-serif font-extrabold text-[#233510] leading-tight">
              {config?.heading}
            </h1>

            <p className="text-gray-600 md:text-lg leading-relaxed">
              {config?.description}
            </p>

            <ul className="space-y-3 font-semibold text-stone-700 text-sm">
              <li className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-[#3c763d]" />
                <span>যেকোনো হাঁটু, কোমর, মেরুদণ্ড এবং হাড়ের পুরাতন ব্যথা দূর করে</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-[#3c763d]" />
                <span>মাত্র ৫ থেকে ১০ মিনিটে জাদুকরী উপশম দেয়</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 size={18} className="text-[#3c763d]" />
                <span>১০০% রাসায়নিক মেডিসিন মুক্ত বিশুদ্ধ প্রাকৃতিক তরল</span>
              </li>
            </ul>

            {/* Price section block */}
            <div className="bg-[#f0ece1]/60 p-4 rounded-2xl border border-[#dfdabf] max-w-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-stone-500 line-through">পূর্বে মূল্য: ৳ {originalPrice}</span>
                <p className="text-3xl font-serif font-black text-[#5d7c3d]">৳ {effectivePrice}</p>
              </div>
              <div className="text-right">
                <span className="inline-block bg-[#aa2c2c] text-white text-[10px] font-black px-2 py-1 rounded-full uppercase tracking-wider mb-1">
                  স্পেশাল অফার
                </span>
                <p className="text-xs text-[#2c3e1b] font-bold">ডেলিভারি চার্জ সম্পূর্ণ ফ্রি</p>
              </div>
            </div>

            <a 
              href="#checkout" 
              className="inline-block bg-[#aa2c2c] hover:bg-[#852121] text-white font-extrabold text-sm md:text-base text-center py-4 px-8 rounded-xl shadow-lg hover:shadow-xl transition-all w-full md:w-auto"
            >
              {config?.ctaText || 'অর্ডার করতে এখানে ক্লিক করুন'}
            </a>
          </div>

          {/* Product Hero Image card */}
          <div className="relative">
            <div className="absolute inset-0 bg-[#ebdcb3] rounded-3xl rotate-2 scale-102 -z-10 opacity-70"></div>
            <img 
              src={config?.imageUrl || "https://images.unsplash.com/photo-1611078489935-0cb964de46d6?auto=format&fit=crop&q=80&w=1000"}
              alt="Pain Spray Bottle"
              className="w-full object-cover rounded-3xl shadow-xl aspect-[4/3]"
            />
            
            <div className="absolute top-4 right-4 bg-orange-600/95 text-white text-xs font-bold py-1 px-3 rounded-full flex items-center gap-1 shadow-md">
              <Flame size={12} />
              <span>Remaining Stock: {remainingStock} Pcs!</span>
            </div>
            
            <div className="absolute -bottom-6 -left-6 bg-white border border-[#dfdabf] p-4 rounded-2xl shadow-lg max-w-[240px]">
              <div className="flex items-center space-x-2 text-yellow-500 mb-1">
                <Sparkles size={16} />
                <span className="text-xs font-bold text-stone-700">জাপানের তৈরি আসল স্প্রে</span>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed font-semibold">
                এটির অনন্য ফর্মুলা শরীরের লোমকূপ দিয়ে অত্যন্ত দ্রুত শোষিত হয়ে ব্যথা ভেতর থেকে ভ্যানিশ করে দেয়।
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* Structured Content Sections */}
      <section id="details" className="py-16 px-4 bg-white border-t border-stone-200">
        <div className="max-w-4xl mx-auto space-y-16">
          
          {config?.sections?.map((section, idx) => (
            <div key={section.id} className={`grid md:grid-cols-12 gap-8 items-center`}>
              <div className={`${section.imageUrl ? 'md:col-span-7' : 'md:col-span-12'} space-y-4 ${idx % 2 === 1 && section.imageUrl ? 'md:order-2' : ''}`}>
                <span className="text-xs font-mono font-bold text-[#5d7c3d] tracking-wider uppercase">Section {idx + 1} — {section.type}</span>
                <h3 className="text-2xl md:text-3xl font-serif font-black text-stone-800 leading-snug">
                  {section.heading}
                </h3>
                <p className="text-gray-600 text-sm md:text-base leading-relaxed whitespace-pre-wrap">
                  {section.description}
                </p>
                <div className="w-12 h-1 bg-[#cfc3ad] rounded-full"></div>
              </div>
              {section.imageUrl && (
                <div className={`md:col-span-5 ${idx % 2 === 1 ? 'md:order-1' : ''}`}>
                  <img 
                    src={section.imageUrl} 
                    alt={section.heading} 
                    className="rounded-3xl border border-stone-200/60 shadow-md w-full object-cover aspect-[4/3]"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </div>
          ))}

        </div>
      </section>

      {/* Dynamic Video Section */}
      {(config?.videoUrl1 || config?.videoUrl2) && (
        <section className="py-16 px-4 bg-gradient-to-b from-white to-[#faf8f5] border-t border-stone-200">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-2 max-w-2xl mx-auto">
              <span className="text-xs font-mono font-bold text-[#5d7c3d] tracking-widest uppercase block">
                Direct Video Demonstration
              </span>
              <h2 className="text-3xl font-serif font-black text-[#233511] leading-tight">
                সরাসরি ভিডিওতে দেখুন কীভাবে কাজ করে এবং এর ব্যবহারের নিয়মাবলি
              </h2>
              <p className="text-stone-500 text-xs md:text-sm font-medium">
                আমরা সরাসরি ভিডিওর মাধ্যমে পণ্যের ব্যবহার বিধি তুলে ধরেছি যাতে আপনি কোনো বিভ্রান্তি ছাড়াই সঠিক নিয়মে এটি ব্যবহার করতে পারেন।
              </p>
            </div>

            {/* Video Flex/Grid mapping */}
            <div className={`grid gap-8 items-stretch justify-center ${config.videoUrl1 && config.videoUrl2 ? 'md:grid-cols-2 max-w-5xl' : 'max-w-3xl'} mx-auto`}>
              
              {/* Video 1 */}
              {config.videoUrl1 && (
                <div className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm flex flex-col justify-between">
                  <h4 className="font-serif font-bold text-stone-700 text-[13px] md:text-sm mb-3 text-center">
                    {config.videoTitle1 || 'ন্যাচারাল পেইন সলিউশন স্প্রে এর ব্যবহার বিধি ও উপকারিতা'}
                  </h4>
                  <div className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-inner">
                    {isDirectVideoFile(config.videoUrl1) ? (
                      <video 
                        src={config.videoUrl1} 
                        controls 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <iframe
                        src={getEmbedUrl(config.videoUrl1)}
                        title={config.videoTitle1 || 'Video 1'}
                        className="absolute inset-0 w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Video 2 */}
              {config.videoUrl2 && (
                <div className="bg-white rounded-3xl p-5 border border-stone-200 shadow-sm flex flex-col justify-between">
                  <h4 className="font-serif font-bold text-stone-700 text-[13px] md:text-sm mb-3 text-center">
                    {config.videoTitle2 || 'গ্রাহকদের সরাসরি সন্তুষ্টি ও ভিডিও রিভিউ'}
                  </h4>
                  <div className="relative aspect-video rounded-2xl overflow-hidden bg-black shadow-inner">
                    {isDirectVideoFile(config.videoUrl2) ? (
                      <video 
                        src={config.videoUrl2} 
                        controls 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <iframe
                        src={getEmbedUrl(config.videoUrl2)}
                        title={config.videoTitle2 || 'Video 2'}
                        className="absolute inset-0 w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )}
                  </div>
                </div>
              )}

            </div>
          </div>
        </section>
      )}

      {/* Fast conversion highlight */}
      <section id="why-natural" className="py-16 px-4 bg-[#f8f6f0] border-t border-b border-stone-200">
        <div className="max-w-6xl mx-auto text-center space-y-12">
          <div className="max-w-xl mx-auto space-y-2">
            <span className="text-xs font-mono font-bold text-[#9c2b2b]">SAFETY & SATISFACTION GUARANTEED</span>
            <h2 className="text-3xl font-serif font-bold text-[#233511]">কেন আপনার বাসায় এটি রাখা অতি জরুরী?</h2>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-stone-200 hover:shadow-md transition">
              <div className="w-12 h-12 bg-red-100 text-red-700 flex items-center justify-center rounded-xl mx-auto mb-4">
                <Award size={24} />
              </div>
              <h4 className="font-serif font-bold text-gray-800 text-sm mb-1">জাপানি হাই কোয়ালিটি</h4>
              <p className="text-stone-500 text-xs leading-relaxed">সম্পূর্ণ গবেষণালব্ধ কোয়ালিটি নিয়ে জাপান থেকে সরাসরি আমদানি করা হয়েছে।</p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-stone-200 hover:shadow-md transition">
              <div className="w-12 h-12 bg-emerald-100 text-[#5d7c3d] flex items-center justify-center rounded-xl mx-auto mb-4">
                <Sparkles size={24} />
              </div>
              <h4 className="font-serif font-bold text-gray-800 text-sm mb-1">কেমিক্যাল মুক্ত ফর্মুলা</h4>
              <p className="text-stone-500 text-xs leading-relaxed">কোন মেডিসিন বা কেমিক্যাল ড্রাগ নেই, তাই কোন দীর্ঘমেয়াদী পার্শ্বপ্রতিক্রিয়া ভয় নেই।</p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-stone-200 hover:shadow-md transition">
              <div className="w-12 h-12 bg-yellow-100 text-yellow-700 flex items-center justify-center rounded-xl mx-auto mb-4">
                <RefreshCw size={24} />
              </div>
              <h4 className="font-serif font-bold text-gray-800 text-sm mb-1">প্যারেন্টসদের সেরা উপহার</h4>
              <p className="text-stone-500 text-xs leading-relaxed">বৃদ্ধ বয়সজনিত কারণে বাবা-মা যারা কষ্টের কারণে নামাজ ও পড়তে পারেন না, তাদের দিন শ্রেষ্ঠ স্বস্তি।</p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-stone-200 hover:shadow-md transition">
              <div className="w-12 h-12 bg-indigo-100 text-indigo-700 flex items-center justify-center rounded-xl mx-auto mb-4">
                <ShieldAlert size={24} />
              </div>
              <h4 className="font-serif font-bold text-gray-800 text-sm mb-1">৫ মিনিটে ইনস্ট্যান্ট উপশম</h4>
              <p className="text-stone-500 text-xs leading-relaxed">যেকোনো তীব্র ব্যথার সময় মাত্র একটা স্প্রে করলেই আরামদায়ক অনুভূতি পান সাথে সাথেই।</p>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Checkout Form Card */}
      <section id="checkout" className="py-16 md:py-24 px-4 bg-[#f0ede4]">
        <div className="max-w-5xl mx-auto grid md:grid-cols-12 gap-12 items-baseline">
          
          <div className="md:col-span-5 space-y-6">
            <span className="text-xs font-mono font-bold text-[#7b694b] uppercase block">DIRECT CASH ON DELIVERY</span>
            <h2 className="text-3xl font-serif font-black text-stone-800">অর্ডার ফর্ম পূরণ করুন</h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              সারাদেশে যেকোনো কুরিয়ার গেটওয়েতে ক্যাশ অন ডেলিভারিতে অর্ডার নিন। কোন অগ্রিম টাকা দিতে হবে না। প্রোডাক্ট ভালভাবে দেখে, স্প্রে চেক করে এরপর কুরিয়ারের কাছে বিল পেমেন্ট করুন।
            </p>

            <div className="border-t border-[#dfdabf] pt-6 space-y-4 font-mono text-xs text-stone-600">
              <p className="flex justify-between">
                <span>১টি পেইন সলিউশন স্প্রে:</span>
                <strong className="text-stone-800">৳ {effectivePrice}</strong>
              </p>
              <p className="flex justify-between border-b border-[#dfdabf] pb-3">
                <span>ডেলিভারি চার্জ:</span>
                <strong className="text-emerald-700 uppercase">ফ্রি ডোরস্টেপ</strong>
              </p>
              <p className="flex justify-between text-base font-bold text-stone-900 font-serif">
                <span>সর্বমোট পরিশোধযোগ্য বিল:</span>
                <span className="text-2xl text-[#aa2d2d] font-black">৳ {effectivePrice * quantity}</span>
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-2 text-stone-600 text-xs">
              <h4 className="font-serif font-bold text-stone-900">যে কোনো প্রয়োজনে সরাসরি ফোন দিন:</h4>
              <a 
                href={`tel:${getCleanPhone(config?.phoneContact || '০১৮০৫-৭৫৬২০২')}`}
                className="text-lg font-black font-serif text-[#aa2c2c] flex items-center gap-1.5 hover:underline"
              >
                <Phone size={18} /> {config?.phoneContact || '০১৮০৫-৭৫৬২০২'}
              </a>
            </div>
          </div>

          <div className="md:col-span-7 bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-stone-200">
            <div className="mb-6">
              <span className="text-[#5d7c3d] text-xs font-bold tracking-wider font-mono">⚡ FAST SHIPPING & SECURE ENVELOPE</span>
              <h3 className="text-xl font-serif font-bold text-stone-800 mt-1">অর্ডার নিশ্চিত করতে নিচের তথ্য দিন</h3>
            </div>

            {!orderCompleted ? (
              <form onSubmit={handlePlaceOrder} className="space-y-4">
                
                <div>
                  <label className="block text-xs font-extrabold text-stone-600 mb-1">আপনার নাম (সম্পূর্ণ নাম) *</label>
                  <input 
                    type="text"
                    required
                    placeholder="যেমনঃ সাইদুল ইসলাম রাজু"
                    value={customerName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomerName(val);
                      if (val.length > 2 && !hasStartedCheckout) {
                        setHasStartedCheckout(true);
                        logPixelEvent('InitiateCheckout', {
                          content_name: config?.title || 'Japanese Natural Pain Solution Spray',
                          content_ids: ['painsolution'],
                          content_type: 'product',
                          value: (config?.price || 1250) * quantity,
                          currency: 'BDT',
                          num_items: quantity
                        });
                      }
                    }}
                    className="w-full text-sm px-4 py-3 rounded-xl border border-stone-300 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-[#5d7c3d] placeholder:text-stone-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-stone-600 mb-1">আপনার সচল মোবাইল নম্বর *</label>
                  <input 
                    type="tel"
                    required
                    maxLength={11}
                    placeholder="যেমনঃ 01712345678"
                    value={customerPhone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomerPhone(val);
                      if (val.length > 4 && !hasAddedPaymentInfo) {
                        setHasAddedPaymentInfo(true);
                        logPixelEvent('AddPaymentInfo', {
                          content_name: config?.title || 'Japanese Natural Pain Solution Spray',
                          content_ids: ['painsolution'],
                          content_type: 'product',
                          value: (config?.price || 1250) * quantity,
                          currency: 'BDT',
                          num_items: quantity
                        });
                      }
                    }}
                    className="w-full text-sm px-4 py-3 rounded-xl border border-stone-300 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-[#5d7c3d] placeholder:text-stone-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-stone-600 mb-1">আপনার সম্পূর্ণ ঠিকানা (জেলাসহ) *</label>
                  <textarea 
                    required
                    rows={3}
                    placeholder="যেমনঃ গ্রাম/রোড নং, থানা, জেলা সহ সম্পূর্ণ ঠিকানা"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    className="w-full text-sm px-4 py-3 rounded-xl border border-stone-300 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-[#5d7c3d] placeholder:text-stone-400 resize-none"
                  ></textarea>
                </div>

                {/* Bundle / Quantity selector */}
                <div className="flex items-center justify-between py-3 border-t border-b border-dashed border-stone-300">
                  <span className="text-xs font-extrabold text-[#233511]">আপনার প্রোডাক্টের পরিমাণঃ</span>
                  
                  <div className="flex items-center space-x-3">
                    <button 
                      type="button"
                      onClick={() => quantity > 1 && setQuantity(quantity - 1)}
                      className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center font-bold font-mono transition"
                    >
                      -
                    </button>
                    <span className="font-serif font-black text-base text-stone-800">{quantity}</span>
                    <button 
                      type="button"
                      onClick={() => setQuantity(quantity + 1)}
                      className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center font-bold font-mono transition"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Hidden optional instructions */}
                <div>
                  <label className="block text-xs font-extrabold text-stone-600 mb-1">ডেলিভারি ডিরেকশন / বিশেষ কোনো নোট (অপশনাল)</label>
                  <input
                    type="text"
                    placeholder="যেমনঃ ৩ টার পর দিবেন অথবা দারোয়ানকে দিবেন।"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full text-sm px-4 py-3 rounded-xl border border-stone-300 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-[#5d7c3d]"
                  />
                </div>

                {errorStatus && (
                  <div className="text-xs text-red-700 bg-red-100 border border-red-200 p-3 rounded-xl font-bold">
                    {errorStatus}
                  </div>
                )}

                <div className="pt-2">
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-[#aa2c2c] hover:bg-[#831e1e] disabled:bg-gray-400 text-white font-extrabold py-4 px-6 rounded-2xl w-full text-center transition tracking-wide text-sm flex items-center justify-center gap-2 shadow-lg"
                  >
                    {isSubmitting ? 'অর্ডার প্রসেস হচ্ছে, দয়া করে অপেক্ষা করুন...' : 'অর্ডার বাটন — ক্যাশ অন ডেলিভারি (৳ ' + (effectivePrice * quantity) + ')'}
                  </button>
                  <p className="text-[10px] text-center text-stone-400 mt-2 font-semibold">
                    * অর্ডারে কোনো প্রকার অগ্রিম বুকিং ফি বা অগ্রিম চার্জ নেই। ক্যাশ অন ডেলিভারি ক্যাশব্যাক সুবিধা।
                  </p>
                </div>

              </form>
            ) : (
              <div className="py-6 text-center space-y-6">
                <div className="w-16 h-16 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto border-2 border-green-200 animate-pulse">
                  <CheckCircle2 size={36} />
                </div>
                
                <div className="space-y-1">
                  <h4 className="font-serif text-2xl font-extrabold text-stone-800">আলহামদুলিল্লাহ! আপনার অর্ডারটি প্লেস হয়েছে।</h4>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto">
                    আপনার অর্ডারটি সফলভাবে ডাটাবেজে নথিবদ্ধ করা হয়েছে। আপনার ইনভয়েস আইডি এবং কুপন নিচে প্রিন্ট ভিউতে দেওয়া হল।
                  </p>
                </div>

                {/* Elegant Bill design */}
                <div className="border border-stone-300 bg-stone-50 rounded-2xl p-4 text-left font-mono text-xs text-stone-700 space-y-2 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-16 h-16 bg-[#5d7c3d]/10 rounded-bl-full flex items-center justify-center text-[#5d7c3d]">
                    <Printer size={16} />
                  </div>
                  
                  <span className="font-serif text-[11px] font-extrabold text-center block text-stone-800 tracking-wider border-b border-dashed border-stone-300 pb-1 uppercase">
                    SUNNAHTI RETAIL BILL VOUCHER
                  </span>

                  <div className="flex justify-between pt-1">
                    <span>ইনভয়েস নম্বরঃ</span>
                    <strong className="text-stone-900">{createdOrderId}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>প্রোডাক্ট নামঃ</span>
                    <strong className="text-stone-900">{config?.title}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>অনুরোধকৃত পিসঃ</span>
                    <strong className="text-stone-900">{quantity} স্প্রে বোতল</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>কাস্টমার মোবাইলঃ</span>
                    <strong className="text-stone-900">{customerPhone}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>ডেলিভারি এড্রেসঃ</span>
                    <strong className="text-stone-900 text-right max-w-[200px]">{customerAddress}</strong>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-stone-300 pt-2 font-bold text-stone-900 text-sm">
                    <span>পরিশোধযোগ্য বিলঃ</span>
                    <span className="font-serif text-[#5d7c3d]">৳ {effectivePrice * quantity} (COD)</span>
                  </div>
                </div>

                <div className="pt-4 flex flex-col md:flex-row gap-2">
                  <button 
                    onClick={() => setOrderCompleted(false)}
                    className="flex-1 bg-stone-150 hover:bg-stone-200 text-stone-850 py-3 rounded-xl text-xs font-extrabold transition border border-stone-250"
                  >
                    আরেকটি অর্ডার করুন
                  </button>
                  
                  <a 
                    href={`https://wa.me/88${customerPhone}?text=আসসালামু আলাইকুম, সান্নাহ্তি থেকে আপনার জাপানিজ ন্যাচারাল পেইন সল্যুশন স্প্রে অর্ডারটি সফল হয়েছে। আপনার ইনভয়েস আইডিঃ ${createdOrderId}। বিলঃ ${effectivePrice * quantity} টাকা।`}
                    target="_blank"
                    referrerPolicy="no-referrer"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white py-3 px-4 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 shadow"
                  >
                    <MessageCircle size={15} /> WhatsApp নোটিফিকেশন
                  </a>
                </div>

              </div>
            )}

          </div>

        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-16 px-4 bg-white border-t border-stone-200">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-xs font-mono font-bold text-[#5d7c3d] tracking-widest uppercase">Verified Customer Stories</span>
            <h2 className="text-3xl font-serif font-black text-stone-800">সুস্থ হওয়া কাস্টমারদের সত্য রিভিউ</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-stone-50 p-6 rounded-2xl border border-stone-200 flex flex-col justify-between">
              <p className="text-xs text-stone-600 leading-relaxed italic">
                "আমার আম্মা ব্যথার কারণে গত ২ বছর নামাজ ঠিকমতো নিচে বসে পড়তে পারতেন না। অনেক মেডিসিন খাইয়েছি কিন্তু কাজ হয়নি। সান্নাহ্তি এর এই পেইন সল্যুশন স্প্রে টি স্প্রে করে দেয়ার ৫ মিনিট পরেই আম্মা বলেন ব্যথা অনেকাংশেই কমে গেছে। আল্লাহর অসীম রহমতে এখন উনি অনেক ভালো আছেন।"
              </p>
              <div className="mt-4 pt-4 border-t border-stone-200 flex items-center justify-between">
                <div>
                  <strong className="text-xs text-stone-800 block">সুলতানা রহমান</strong>
                  <span className="text-[10px] text-stone-400">ঢাকা</span>
                </div>
                <div className="flex text-yellow-500">
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                </div>
              </div>
            </div>

            <div className="bg-stone-50 p-6 rounded-2xl border border-stone-200 flex flex-col justify-between">
              <p className="text-xs text-stone-600 leading-relaxed italic">
                "আমার হাঁটুর জয়েন্টে স্পোর্টস ইনজুরির পর থেকেই ব্যথা করতে থাকতো। সিঁড়ি দিয়ে উঠা-নামা করা অসম্ভব হয়ে গেছিল। ইউটিউবে দেখে একটু সন্দিহান হয়ে অর্ডার করেছিলাম। কিন্তু এটি ব্যবহারের এক সপ্তাহে আমি নিয়মিত দৌড়াতে পারছি, কোনো ব্যথা নেই।"
              </p>
              <div className="mt-4 pt-4 border-t border-stone-200 flex items-center justify-between">
                <div>
                  <strong className="text-xs text-stone-800 block">মাহমুদ হাসান</strong>
                  <span className="text-[10px] text-stone-400">সিলেট</span>
                </div>
                <div className="flex text-yellow-500">
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                </div>
              </div>
            </div>

            <div className="bg-stone-50 p-6 rounded-2xl border border-stone-200 flex flex-col justify-between">
              <p className="text-xs text-stone-600 leading-relaxed italic">
                "আমার বয়স ৫২ বছর। কোমর ও কুচকির ব্যথায় সারাদিন অনেক কষ্টে কাটতো। বিশেষ করে রাতে ঘুমানোর সময় কষ্ট চরম হতো। এই জাপানি স্প্রে মাত্র ৩ দিন রাতে ঘুমানোর আগে ব্যবহার করেছি। এখন পুরো রাত নির্বিঘ্নে ঘুমাতে পারি। দারুণ জিনিস।"
              </p>
              <div className="mt-4 pt-4 border-t border-stone-200 flex items-center justify-between">
                <div>
                  <strong className="text-xs text-stone-800 block">আব্দুল আলীম</strong>
                  <span className="text-[10px] text-stone-400">বগুড়া</span>
                </div>
                <div className="flex text-yellow-500">
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                  <Star size={12} fill="currentColor" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 py-12 px-4 border-t border-stone-800">
        <div className="max-w-6xl mx-auto grid md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-4">
            <span className="font-serif text-3xl font-black text-white">Sunnahti</span>
            <p className="text-xs text-stone-500 leading-relaxed max-w-sm">
              সুন্নতি ধারা ও আধুনিক বিশ্বমানের জাপানি প্রাকৃতিক গবেষণার মাধ্যমে বাংলাদেশে শতভাগ নির্ভেজাল কোয়ালিটি সম্পন্ন ভেষজ ও অর্গানিক সামগ্রী সরবরাহকারী একমাত্র বিশ্বস্ত প্রতিষ্ঠান।
            </p>
            <p className="text-xs text-stone-600">Copyright © 2026 Sunnahti Co. All Rights Reserved.</p>
          </div>

          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-4">গুরুত্বপূর্ণ লিঙ্ক</h5>
            <ul className="space-y-2 text-xs">
              <li><button onClick={() => onNavigate('/')} className="hover:text-white transition">হারবাল ক্যাটালগ</button></li>
              <li><button onClick={() => onNavigate('/admin')} className="hover:text-white transition">এডমিন পোর্টাল</button></li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold text-white text-xs uppercase tracking-wider mb-4">যোগাযোগ</h5>
            <p className="text-xs leading-relaxed text-stone-500">
              হটলাইন: <a href={`tel:${getCleanPhone(config?.phoneContact || '০১৮০৫-৭৫৬২০২')}`} className="hover:underline hover:text-white text-stone-400 font-bold">{config?.phoneContact || '০১৮০৫-৭৫৬২০২'}</a><br />
              ইমেইল: customercare@sunnahti.com<br />
              ঢাকা, বাংলাদেশ।
            </p>
          </div>
        </div>
      </footer>

    </div>
  );
}
