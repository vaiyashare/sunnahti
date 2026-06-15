import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, getDoc, setDoc, addDoc, serverTimestamp, getDocs, query, where } from 'firebase/firestore';
import { ShoppingBag, ChevronRight, CheckCircle, ShieldCheck, Truck, Phone, MessageSquare, Star, ArrowRight, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LandingPageConfig, Order, PixelConfig } from '../types';

interface HomeLandingProps {
  onNavigate: (route: string) => void;
  pixels: PixelConfig | null;
}

export default function HomeLanding({ onNavigate, pixels }: HomeLandingProps) {
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [isOrdering, setIsOrdering] = useState(false);
  
  // Checkout form fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [incompleteDocId, setIncompleteDocId] = useState<string | null>(null);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Dynamic Homepage and product catalog loaded from settings/homepage in firestore
  const [homeConfig, setHomeConfig] = useState<any>(null);
  const [homeLoading, setHomeLoading] = useState(true);

  // Tracking states
  const [hasStartedCheckout, setHasStartedCheckout] = useState(false);
  const [hasAddedPaymentInfo, setHasAddedPaymentInfo] = useState(false);

  // Helper inside HomeLanding to log Pixel events to localStorage and trigger Meta Pixel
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

  // Herbal catalog backup/defaults
  const defaultProducts = [
    {
      id: 'painsolution',
      title: 'জাপানিজ ন্যাচারাল পেইন সল্যুশন স্প্রে',
      subtitle: '১০০% কার্যকর ও কেমিক্যালমুক্ত পেইন কিলার স্প্রে',
      price: 1250,
      originalPrice: 2200,
      description: '৪০ থেকে ৫০ বছরের যেকোনো পুরাতন হাঁটু, গিরা, কোমর বা পেশীর ব্যথা মাত্র ৫-১০ মিনিটে স্থায়ীভাবে উপশম করবে ইনশাআল্লাহ।',
      rating: 4.9,
      image: 'https://images.unsplash.com/photo-1611078489935-0cb964de46d6?auto=format&fit=crop&q=80&w=600',
      badge: 'বেস্ট সেলার',
      features: ['সম্পূর্ণ কেমিক্যাল মুক্ত', 'জাপানি প্রাকৃতিক ফর্মুলা', 'পার্শ্বপ্রতিক্রিয়াহীন', 'দ্রুত কার্যকরী ও স্থায়ী সমাধান']
    },
    {
      id: 'blackseed_honey',
      title: 'প্রিমিয়াম কালোজিরা ও খাঁটি মধু ব্লেন্ড',
      subtitle: 'রোগ প্রতিরোধ ক্ষমতা বৃদ্ধিতে মহৌষধ',
      price: 850,
      originalPrice: 1500,
      description: 'প্রাকৃতিক উপায়ে রোগ প্রতিরোধ ক্ষমতা বৃদ্ধি, হজম শক্তি উন্নত এবং এনার্জি বুস্ট করতে প্রতিদিন এক চামচ সুন্নতি ব্লেন্ড।',
      rating: 4.8,
      image: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&q=80&w=600',
      badge: 'প্রাকৃতিক উপাদান',
      features: ['খাঁটি সুন্দরবনের মধু', 'অর্গানিক কালোজিরা তেলের সংমিশ্রণ', 'ঠাণ্ডা-কাশি উপশমকারী', '১০০% গ্যারান্টিযুক্ত পরিচ্ছন্নতা']
    },
    {
      id: 'organic_blackseed_oil',
      title: 'কোল্ড প্রেসড সুন্নাহ কালোজিরা তেল',
      subtitle: 'চুল পড়া রোধ ও মাল্টিপল স্কিন থেরাপি',
      price: 490,
      originalPrice: 800,
      description: 'কোল্ড প্রেস প্রযুক্তিতে উৎপাদিত শতভাগ খাঁটি কালোজিরা তেল যা চুল পড়া রোধে এবং যেকোনো চর্মরোগে জাদুকরী কাজ করে।',
      rating: 5.0,
      image: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&q=80&w=600',
      badge: 'বিশুদ্ধ তেল',
      features: ['১০০% কোল্ড প্রেসড বিশুদ্ধতা', 'চুল দ্রুত ঘন ও মজবুত করে', 'ব্যথা উপশমে মালিশের জন্য কার্যকরী', 'কোন ফিল্টার বা কেমিক্যাল নেই']
    }
  ];

  // Resolve dynamic products and homepage configurations
  const products = homeConfig?.products && homeConfig.products.length > 0 ? homeConfig.products : defaultProducts;

  // Load configurations and track PageView / ViewContent standard events on load
  useEffect(() => {
    async function fetchHomeConfig() {
      let homeDoc;
      try {
        homeDoc = await getDoc(doc(db, 'settings', 'homepage'));
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, 'settings/homepage');
      }

      try {
        if (homeDoc && homeDoc.exists()) {
          setHomeConfig(homeDoc.data());
        }
      } catch (e) {
        console.error('Error loading custom homepage settings:', e);
      } finally {
        setHomeLoading(false);
      }
    }
    fetchHomeConfig();
  }, []);

  useEffect(() => {
    // Standard Pixel loggers for page loading
    logPixelEvent('PageView', {});
    logPixelEvent('ViewContent', {
      content_name: 'Sunnahti Organic Herbal Storefront',
      content_ids: ['home'],
      content_type: 'storefront',
      currency: 'BDT'
    });
  }, [homeConfig]);

  // Dynamically record incomplete order as user typing
  useEffect(() => {
    if (!selectedProduct || customerPhone.length < 5 || orderCompleted) return;

    const timer = setTimeout(async () => {
      const docId = incompleteDocId || `inc_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      try {
        setIncompleteDocId(docId);

        const draftOrder = {
          id: docId,
          recipient_name: customerName || 'Incomplete Buyer',
          recipient_phone: customerPhone,
          recipient_address: customerAddress || 'Bangladesh',
          cod_amount: (selectedProduct.price * orderQuantity),
          quantity: orderQuantity,
          product_id: selectedProduct.id,
          product_title: selectedProduct.title,
          status: 'incomplete',
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          note: 'স্বয়ংক্রিয়ভাবে সংরক্ষিত ড্রাফট / অসম্পূর্ণ অর্ডার'
        };

        await setDoc(doc(db, 'orders', docId), draftOrder);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${docId}`);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [customerName, customerPhone, customerAddress, orderQuantity, selectedProduct]);

  // Handle final checkout order submission
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !customerAddress) {
      setSubmitError('অনুগ্রহ করে নাম, মোবাইল নম্বর এবং সম্পূর্ণ ঠিকানা প্রদান করুন।');
      return;
    }

    if (!/^01[3-9]\d{8}$/.test(customerPhone)) {
      setSubmitError('সঠিক ১১ ডিজিটের বাংলাদেশী মোবাইল নম্বর প্রদান করুন (যেমন: 01712345678)');
      return;
    }

    setSubmitError('');
    setIsOrdering(true);

    try {
      // 1. Prevent exact duplicates (customer repeated order checks) to stop duplicate requests
      const dupQuery = query(
        collection(db, 'orders'),
        where('recipient_phone', '==', customerPhone),
        where('status', '==', 'success'),
        where('product_id', '==', selectedProduct.id)
      );
      
      let dupSnap;
      try {
        dupSnap = await getDocs(dupQuery);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }

      if (dupSnap && !dupSnap.empty) {
        // Quick interval check: if there is a successful order within last 2 minutes, block it
        const now = Date.now();
        let isTooRecent = false;
        dupSnap.forEach(d => {
          const data = d.data();
          if (data.createdAt) {
            const orderTime = data.createdAt.toDate ? data.createdAt.toDate().getTime() : 0;
            if (now - orderTime < 120000) { // Under 2 minutes
              isTooRecent = true;
            }
          }
        });
        if (isTooRecent) {
          setSubmitError('আপনি মাত্র ১-২ মিনিট আগেই এই প্রোডাক্টটি অর্ডারের আবেদন করেছেন। ডাবল অর্ডার এড়াতে একই অর্ডার বারবার সাবমিট করা ব্লক রাখা হয়েছে।');
          setIsOrdering(false);
          return;
        }
      }

      // 2. Generate a clean Order Invoice
      const finalInvoiceId = `SNH-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      // Calculate repeat order details for panel references
      const repeatCountValue = dupSnap ? dupSnap.size + 1 : 1; // plus current order

      const finalOrder = {
        id: finalInvoiceId,
        recipient_name: customerName,
        recipient_phone: customerPhone,
        recipient_address: customerAddress,
        cod_amount: selectedProduct.price * orderQuantity,
        quantity: orderQuantity,
        product_id: selectedProduct.id,
        product_title: selectedProduct.title,
        status: 'success',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        note: 'কাস্টমার অর্ডারটি সফলভাবে সম্পন্ন করেছেন।',
        repeatCount: repeatCountValue
      };

      // Set order as success
      try {
        await setDoc(doc(db, 'orders', finalInvoiceId), finalOrder);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${finalInvoiceId}`);
      }

      // Clean up previous incomplete/draft order document if it existed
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

      // Dynamic custom Pixel tracking dispatch if enabled
      logPixelEvent('Purchase', {
        value: selectedProduct.price * orderQuantity,
        currency: 'BDT',
        content_name: selectedProduct.title,
        content_ids: [selectedProduct.id],
        content_type: 'product',
        order_id: finalInvoiceId,
        customer_phoneHash: customerPhone
      });

      setOrderId(finalInvoiceId);
      setOrderCompleted(true);
    } catch (err) {
      console.error(err);
      setSubmitError('অর্ডার প্রসেস করতে ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsOrdering(false);
    }
  };

  const closeCheckout = () => {
    setSelectedProduct(null);
    setOrderCompleted(false);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setOrderQuantity(1);
    setOrderId(null);
    setIncompleteDocId(null);
    setSubmitError('');
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#2c3e1b] font-sans antialiased selection:bg-[#d8e3ce] selection:text-[#1e300f]">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-[#e9e3d5] transition-all">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2 cursor-pointer" onClick={() => onNavigate('/')}>
            <div className="w-10 h-10 rounded-xl bg-[#5d7c3d] flex items-center justify-center text-white font-serif font-black text-2xl tracking-wider shadow-sm">
              S
            </div>
            <div>
              <span className="font-serif text-2xl font-black tracking-tight text-[#445b2b]">Sunnahti</span>
              <p className="text-[10px] uppercase font-mono tracking-widest text-[#7b8e66] -mt-1 font-bold">Herbal Solutions</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-[#556942]">
            <a href="#about" className="hover:text-[#445b2b] transition">আমাদের কথা</a>
            <a href="#products" className="hover:text-[#445b2b] transition">প্রোডাক্টসমূহ</a>
            <button 
              onClick={() => onNavigate('/painsolution')} 
              className="text-[#962d2d] font-bold hover:text-[#b43a3a] transition flex items-center gap-1"
            >
              পেইন সল্যুশন স্প্রে <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
            </button>
          </nav>
          {/* Admin link removed */}
        </div>
      </header>

      {/* Hero Showcase Section */}
      <section className="relative overflow-hidden pt-12 pb-24 px-4 bg-gradient-to-b from-[#f2efe6] to-[#faf8f5]">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <span className="inline-flex items-center gap-1 text-xs font-bold font-mono tracking-wider text-[#5d7c3d] bg-[#e1ecd5] px-3 py-1 rounded-full uppercase">
              🌿 {homeConfig?.heroTag || '১০০% প্রাকৃতিক ও সুন্নতি ফর্মুলা'}
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-5xl font-serif font-extrabold text-[#283e16] leading-tight tracking-tight whitespace-pre-line">
              {homeConfig?.heroTitle || 'সুস্থ ও স্বাভাবিক জীবনের জন্য \nSunnahti অর্গানিক সল্যুশন'}
            </h1>
            <p className="text-gray-600 md:text-lg leading-relaxed max-w-lg">
              {homeConfig?.heroDescription || 'আমরা শতভাগ বিশুদ্ধ ও অর্গানিক সুন্নতি উপাদানে বিশ্বাস করি। কোন প্রকার কেমিক্যাল ব্যতীত সম্পূর্ণ ন্যাচারাল ফর্মুলায় তৈরি আমাদের প্রতিটা প্রোডাক্ট রোগ নিরাময় ও দেহ সতেজ রাখতে অতুলনীয়।'}
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <a 
                href="#products" 
                className="bg-[#5d7c3d] hover:bg-[#465f2d] text-white font-bold px-6 py-3.5 rounded-xl shadow-lg hover:shadow-xl transition flex items-center gap-2 text-sm"
              >
                <ShoppingBag size={18} /> প্রোডাক্ট দেখুন
              </a>
              <button 
                onClick={() => onNavigate('/painsolution')} 
                className="bg-[#962d2d] hover:bg-[#802323] text-white font-bold px-6 py-3.5 rounded-xl shadow-lg hover:shadow-xl transition flex items-center gap-2 text-sm"
              >
                পেইন সল্যুশন ল্যান্ডিং পেজ <ArrowRight size={18} />
              </button>
            </div>

            {/* Quick trust highlights */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#e2dac7]">
              <div>
                <p className="text-2xl font-serif font-black text-[#5d7c3d]">{homeConfig?.statsSatisfaction || '২৪,০০০+'}</p>
                <p className="text-xs text-gray-500 font-medium">সন্তুষ্ট গ্রাহক</p>
              </div>
              <div>
                <p className="text-2xl font-serif font-black text-[#5d7c3d]">{homeConfig?.statsNatural || '১০০%'}</p>
                <p className="text-xs text-gray-500 font-medium">ন্যাচারাল সার্টিফাইড</p>
              </div>
              <div>
                <p className="text-2xl font-serif font-black text-[#5d7c3d]">{homeConfig?.statsChemicals || '০%'}</p>
                <p className="text-xs text-gray-500 font-medium">কেমিক্যাল বা পার্শ্বপ্রতিক্রিয়া</p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative"
          >
            <div className="absolute inset-0 bg-[#e3dfd3] rounded-3xl rotate-2 scale-102 -z-10 opacity-60"></div>
            <img 
              src={homeConfig?.heroImageUrl || "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=1000"} 
              alt="Natural herbs banner" 
              className="rounded-3xl shadow-xl w-full object-cover aspect-[4/3]"
            />
            <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-2xl shadow-lg border border-[#e8dfcf] flex items-center space-x-3 max-w-[200px]">
              <div className="p-2 bg-[#f4eade] rounded-xl text-[#9c2a2a]">
                <ShieldCheck size={24} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-800">জাপানি গবেষণায় প্রমাণিত</p>
                <span className="text-[10px] text-gray-500">ন্যাচারাল ফর্মুলা</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main Herbal Catalog Grid */}
      <section id="products" className="py-20 px-4 bg-white border-t border-b border-[#ebdcb3]/40">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-16">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#5d7c3d]">Sunnahti Organic Catalog</span>
            <h2 className="text-3xl font-serif font-bold text-[#2a3c10] mt-2">আমাদের স্পেশাল হারবাল প্রোডাক্টস</h2>
            <div className="w-16 h-1 bg-[#5d7c3d] mx-auto mt-4 rounded-full"></div>
            <p className="text-gray-500 mt-4 text-sm leading-relaxed">
              সরাসরি প্রাকৃতিকভাবে সংগৃহীত এবং জাপানি কোয়ালিটি কন্ট্রোলে প্যাকেটজাত অনন্য সব ভেষজ সল্যুশন আপনার পরিবারকে রাখবে সর্বদা ফিট ও ব্যথামুক্ত।
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {products.map((p) => (
              <div 
                key={p.id} 
                className="bg-[#faf9f5] border border-[#ebe5d5] rounded-3xl overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                <div className="relative overflow-hidden aspect-[4/3] bg-gray-100">
                  <img 
                    src={p.image} 
                    alt={p.title} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-[#5d7c3d] shadow-sm">
                    {p.badge}
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-[#283b11] group-hover:text-[#5d7c3d] transition">
                      {p.title}
                    </h3>
                    <p className="text-xs font-semibold text-[#8b3535] mt-1">{p.subtitle}</p>
                    <p className="text-xs text-gray-500 mt-3 leading-relaxed">{p.description}</p>
                    
                    <ul className="mt-4 space-y-1.5 text-xs text-gray-700 font-medium">
                      {p.features.map((f, idx) => (
                        <li key={idx} className="flex items-center gap-1.5 text-gray-600">
                          <CheckCircle size={13} className="text-[#5d7c3d] shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-4 border-t border-[#ebdcb3]/30">
                    <div className="flex items-baseline gap-2 mb-4">
                      <span className="text-2xl font-serif font-black text-[#5d7c3d]">৳ {p.price}</span>
                      <span className="text-xs text-gray-400 line-through">৳ {p.originalPrice}</span>
                      <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold ml-auto">
                        ফ্রি ডেলিভারি
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {p.id === 'painsolution' ? (
                        <button 
                          onClick={() => onNavigate('/painsolution')} 
                          className="col-span-1 border border-[#962d2d] hover:bg-[#962d2d] hover:text-white text-[#962d2d] font-bold py-2.5 rounded-xl text-center text-xs transition"
                        >
                          ডিটেলস দেখুন
                        </button>
                      ) : (
                        <button 
                          onClick={() => alert('এই প্রোডাক্টটি বর্তমানে অফলাইনে সংরক্ষিত। অনুগ্রহ করে পেইন সলিউশন স্প্রে এর অর্ডার কনফার্ম করুন।')} 
                          className="col-span-1 border border-[#cfc4ad] hover:bg-[#ebdcae]/30 text-gray-700 font-bold py-2.5 rounded-xl text-xs transition"
                        >
                          আরো জানুন
                        </button>
                      )}

                      <button 
                        onClick={() => setSelectedProduct(p)} 
                        className="bg-[#5d7c3d] hover:bg-[#4d6832] text-white font-bold py-2.5 rounded-xl text-xs transition shadow-sm"
                      >
                        অর্ডার করুন
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust guarantees bento */}
      <section className="py-16 bg-[#faf8f5]">
        <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-2xl border border-[#ece3d3] flex items-start space-x-4">
            <div className="p-3 bg-[#e8eedf] text-[#5d7c3d] rounded-xl">
              <Truck size={24} />
            </div>
            <div>
              <h4 className="font-serif font-bold text-gray-800">সারাদেশে ফ্রি ডেলিভারি</h4>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">কোন ডেলিভারি চার্জ নেই। কুরিয়ারে ক্যাশ অন ডেলিভারিতে চেক করে পেমেন্ট করার দুর্দান্ত সুযোগ।</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#ece3d3] flex items-start space-x-4">
            <div className="p-3 bg-[#f8eaea] text-[#b23232] rounded-xl">
              <ShieldCheck size={24} />
            </div>
            <div>
              <h4 className="font-serif font-bold text-gray-800">১০০% ক্যাশব্যাক গ্যারান্টি</h4>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">যেকোনো অথেন্টিসিটি ইস্যুতে ১০০% মূল্য ফেরত গ্যারান্টি। শতভাগ প্রাকৃতিক গুণ মানসম্পন্ন প্রোডাক্ট।</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-[#ece3d3] flex items-start space-x-4">
            <div className="p-3 bg-[#eaf4fc] text-[#2980b9] rounded-xl">
              <Phone size={24} />
            </div>
            <div>
              <h4 className="font-serif font-bold text-gray-800"> ২৪/৭ অভিজ্ঞ কাস্টমার কেয়ার</h4>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">যেকোনো পরামর্শে অভিজ্ঞ হাকিম/ব্যথা বিশেষজ্ঞদের সাথে কথা বলে প্রোডাক্ট ব্যবহারের নিয়ম সম্পর্কে জানুন।</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#243513] text-[#cfdac4] py-12 px-4 border-t border-[#314a1a]">
        <div className="max-w-6xl mx-auto grid md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-4">
            <span className="font-serif text-3xl font-black text-white">Sunnahti</span>
            <p className="text-xs text-[#a2b595] leading-relaxed max-w-sm">
              সুন্নতি ধারা ও আধুনিক বিশ্বমানের জাপানি প্রাকৃতিক গবেষণার মাধ্যমে বাংলাদেশে শতভাগ নির্ভেজাল কোয়ালিটি সম্পন্ন ভেষজ ও অর্গানিক সামগ্রী সরবরাহকারী একমাত্র বিশ্বস্ত প্রতিষ্ঠান।
            </p>
            <p className="text-xs text-white/50">Copyright © 2026 Sunnahti Co. All Rights Reserved.</p>
          </div>

          <div>
            <h5 className="font-bold text-white text-sm uppercase tracking-wider mb-4">গুরুত্বপূর্ণ লিঙ্ক</h5>
            <ul className="space-y-2 text-xs">
              <li><a href="#products" className="hover:text-white transition">হারবাল ক্যাটালগ</a></li>
              <li><button onClick={() => onNavigate('/painsolution')} className="hover:text-white transition">পেইন সল্যুশন স্প্রে</button></li>
            </ul>
          </div>

          <div>
            <h5 className="font-bold text-white text-sm uppercase tracking-wider mb-4">যোগাযোগ</h5>
            <p className="text-xs leading-relaxed">
              হটলাইন: <a href="tel:01805756202" className="hover:underline hover:text-white">০১৮০৫-৭৫৬২০২</a><br />
              ইমেইল: customercare@sunnahti.com<br />
              ঢাকা, বাংলাদেশ।
            </p>
          </div>
        </div>
      </footer>

      {/* Elegant Checkout Drawer/Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-[#e1dacb]"
            >
              <div className="bg-[#5d7c3d] text-white p-6 relative">
                <button 
                  onClick={closeCheckout} 
                  className="absolute top-6 right-6 text-white/80 hover:text-white text-xl font-bold font-mono transition"
                >
                  ✕
                </button>
                <span className="text-[10px] uppercase font-mono tracking-wider bg-white/20 px-2 py-0.5 rounded-full text-white font-bold">
                  ক্যাশ অন ডেলিভারি ফর্ম
                </span>
                <h3 className="font-serif text-2xl font-bold mt-2">অর্ডার কনফার্ম করুন</h3>
                <p className="text-xs text-white/80 mt-1">পণ্যটি অর্ডার করতে সঠিক তথ্য দিয়ে সাবমিট বোতামে ক্লিক করুন।</p>
              </div>

              {!orderCompleted ? (
                <form onSubmit={handleSubmitOrder} className="p-6 space-y-4">
                  <div className="bg-[#fcfaf5] p-3 rounded-xl border border-[#ece3d3] flex items-center justify-between">
                    <div>
                      <p className="text-xs text-gray-500 font-bold">নির্বাচিত প্রোডাক্ট:</p>
                      <p className="text-sm font-bold text-[#2a3c10]">{selectedProduct.title}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm text-gray-500 line-through">৳ {selectedProduct.originalPrice}</span>
                      <p className="text-lg font-bold text-[#5d7c3d] font-serif">৳ {selectedProduct.price}</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">আপনার নাম *</label>
                    <input 
                      type="text" 
                      required
                      placeholder="আপনার সম্পূর্ণ নামটি লিখুন"
                      value={customerName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomerName(val);
                        if (val.length > 2 && !hasStartedCheckout) {
                          setHasStartedCheckout(true);
                          logPixelEvent('InitiateCheckout', {
                            content_name: selectedProduct?.title || 'Organic Product',
                            content_ids: [selectedProduct?.id || 'product'],
                            content_type: 'product',
                            value: (selectedProduct?.price || 0) * orderQuantity,
                            currency: 'BDT',
                            num_items: orderQuantity
                          });
                        }
                      }}
                      className="w-full text-sm px-4 py-3 rounded-xl border border-[#cfc4ad] bg-[#faf8f5] focus:outline-none focus:ring-2 focus:ring-[#5d7c3d] placeholder:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">আপনার সচল মোবাইল নম্বর *</label>
                    <input 
                      type="tel" 
                      required
                      placeholder="যেমন: 01712345678"
                      value={customerPhone}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomerPhone(val);
                        if (val.length > 4 && !hasAddedPaymentInfo) {
                          setHasAddedPaymentInfo(true);
                          logPixelEvent('AddPaymentInfo', {
                            content_name: selectedProduct?.title || 'Organic Product',
                            content_ids: [selectedProduct?.id || 'product'],
                            content_type: 'product',
                            value: (selectedProduct?.price || 0) * orderQuantity,
                            currency: 'BDT',
                            num_items: orderQuantity
                          });
                        }
                      }}
                      className="w-full text-sm px-4 py-3 rounded-xl border border-[#cfc4ad] bg-[#faf8f5] focus:outline-none focus:ring-2 focus:ring-[#5d7c3d] placeholder:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">আপনার সম্পূর্ণ ঠিকানা (জেলাসহ) *</label>
                    <textarea 
                      required
                      rows={2}
                      placeholder="গ্রাম/বাড়ি নং, রোড নং, উপজেলা, জেলা"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      className="w-full text-sm px-4 py-3 rounded-xl border border-[#cfc4ad] bg-[#faf8f5] focus:outline-none focus:ring-2 focus:ring-[#5d7c3d] placeholder:text-gray-400 resize-none"
                    ></textarea>
                  </div>

                  {/* Quantity selector */}
                  <div className="flex items-center justify-between py-2 border-t border-b border-[#ebdcb3]/20">
                    <span className="text-xs font-bold text-gray-600">অনুরোধকৃত পরিমাণ (পিস)</span>
                    <div className="flex items-center space-x-3">
                      <button 
                        type="button" 
                        onClick={() => orderQuantity > 1 && setOrderQuantity(orderQuantity - 1)}
                        className="w-8 h-8 rounded-full bg-[#f4ebd9] hover:bg-[#eae1cf] flex items-center justify-center font-bold font-mono transition"
                      >
                        -
                      </button>
                      <span className="font-serif font-bold text-base">{orderQuantity}</span>
                      <button 
                        type="button" 
                        onClick={() => setOrderQuantity(orderQuantity + 1)}
                        className="w-8 h-8 rounded-full bg-[#f4ebd9] hover:bg-[#eae1cf] flex items-center justify-center font-bold font-mono transition"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[#8b2b2b] text-xs font-medium pb-1 bg-red-50 p-2.5 rounded-lg border border-red-100/60">
                    <span>ডেলিভারি চার্জ: সম্পূর্ণ ফ্রী</span>
                    <span className="font-serif font-black text-sm">৳ ০.০০</span>
                  </div>

                  {submitError && (
                    <div className="text-xs text-red-700 bg-red-100/80 p-3 rounded-xl border border-red-200">
                      {submitError}
                    </div>
                  )}

                  <div className="pt-2">
                    <div className="flex justify-between items-baseline mb-4">
                      <span className="text-sm font-bold text-gray-600">সর্বমোট প্রদেয় মূল্য:</span>
                      <span className="text-2xl font-serif font-black text-[#5d7c3d]">৳ {selectedProduct.price * orderQuantity}</span>
                    </div>

                    <button 
                      type="submit"
                      disabled={isOrdering}
                      className="w-full bg-[#5d7c3d] hover:bg-[#465e2b] disabled:bg-gray-400 text-white font-bold py-3.5 rounded-xl transition text-sm flex items-center justify-center gap-2 shadow-lg"
                    >
                      {isOrdering ? 'আপনার অর্ডারটি প্রসেস হচ্ছে...' : 'অর্ডার সম্পন্ন করুন — ক্যাশ অন ডেলিভারি'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-8 text-center space-y-4">
                  <div className="inline-flex w-16 h-16 rounded-full bg-[#e8fce8] text-[#2ebd2e] items-center justify-center border-2 border-[#2ebd2e]/20 mx-auto">
                    <CheckCircle size={36} />
                  </div>
                  <h4 className="font-serif text-2xl font-bold text-gray-800">আলহামদুলিল্লাহ, আপনার অর্ডারটি সফল হয়েছে!</h4>
                  <p className="text-xs text-gray-500 leading-relaxed max-w-sm mx-auto">
                    আমাদের একজন রিমোট রিপ্রেজেন্টেটিভ আপনার দেওয়া <strong className="text-gray-800 font-serif">{customerPhone}</strong> নম্বরে কল দিয়ে অতি শীঘ্রই অর্ডারটি কনফার্ম করবেন।
                  </p>

                  {/* Bill Style Voucher details */}
                  <div className="bg-[#f9f7f4] border border-[#e1dac8] rounded-2xl p-4 text-left font-mono text-xs text-gray-700 space-y-2">
                    <span className="font-serif font-bold text-gray-800 block border-b border-[#ebdcae] pb-1.5 text-center text-[10px] uppercase">
                      SUNNAHTI OFFICIAL BILL VOUCHER
                    </span>
                    <div className="flex justify-between">
                      <span>ইনভয়েস নম্বর:</span>
                      <span className="font-bold text-black">{orderId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>পণ্য:</span>
                      <span className="font-bold text-black">{selectedProduct.title} ({orderQuantity} পিস)</span>
                    </div>
                    <div className="flex justify-between">
                      <span>গ্রাহক:</span>
                      <span className="font-bold text-black">{customerName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>ঠিকানা:</span>
                      <span className="font-bold text-black max-w-[180px] text-right">{customerAddress}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#ebdcae] pt-1.5 font-bold text-black text-sm">
                      <span>সর্বমোট বিল:</span>
                      <span className="font-serif text-[#5d7c3d]">৳ {selectedProduct.price * orderQuantity}</span>
                    </div>
                  </div>

                  <div className="pt-4 flex gap-2">
                    <button 
                      onClick={closeCheckout}
                      className="flex-1 bg-[#5d7c3d] text-white hover:bg-[#4d6632] py-2.5 rounded-xl text-xs font-bold transition"
                    >
                      ঠিক আছে
                    </button>
                    <a 
                      href={`https://wa.me/8801805756202?text=আসসালামু আলাইকুম, আমি সান্নাহ্তি থেকে ${selectedProduct.title} অর্ডার ইন্টারেস্টেড ছিলাম। আমার ইনভয়েস: ${orderId}`}
                      target="_blank"
                      referrerPolicy="no-referrer"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 rounded-xl transition flex items-center justify-center gap-1.5 text-xs font-bold"
                    >
                      <MessageSquare size={16} /> WhatsApp
                    </a>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
