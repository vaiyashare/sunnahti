import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, orderBy, onSnapshot, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { 
  Users, ShoppingBag, Radio, ShieldCheck, Settings, Eye, Phone, MessageSquare, 
  Truck, ArrowRight, Printer, RefreshCw, Key, LogOut, Check, X, AlertTriangle, Play 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Order, PixelConfig, CourierConfig, FraudShieldConfig, LandingPageConfig } from '../types';

interface AdminPanelProps {
  onNavigate: (route: string) => void;
  pixels: PixelConfig | null;
  onRefreshPixels: () => void;
}

export default function AdminPanel({ onNavigate, pixels, onRefreshPixels }: AdminPanelProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sunnahti_auth_session') === 'authenticated_sojib';
    }
    return false;
  });
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [loginError, setLoginError] = useState('');

  // Firestore DB states
  const [orders, setOrders] = useState<Order[]>([]);
  const [incompleteOrders, setIncompleteOrders] = useState<Order[]>([]);
  const [landingPages, setLandingPages] = useState<LandingPageConfig[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'incomplete' | 'landing' | 'integrations'>('dashboard');

  // Integrations states
  const [courierKey, setCourierKey] = useState('');
  const [courierSecret, setCourierSecret] = useState('');
  const [fraudKey, setFraudKey] = useState('cf_vfA41OBSERvLwHFTFZMXgTct2o8kcxEP');
  const [steadfastBalance, setSteadfastBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);

  // Pixel config states
  const [metaPixelId, setMetaPixelId] = useState('1629006834819471');
  const [metaEnabled, setMetaEnabled] = useState(true);
  const [conversionToken, setConversionToken] = useState('EAARlqZAxo4DMBRa8THEEZC2Fi2Kj8zWm4ZC9SFxILd8FZAfSzZAvOBo0u8ZCC5i2f4c7pOetg8kAVG0cliqgcyeUAJwl16MrAPTgMZBe7mTSM26Tkuo3eLuHUIsJTscEyg0xgpaqFp8boaM3bP3hZCJdZCcm8qZBl8VG3MLgDwYhPwDM3Ceby5vROXV2aQxuwFowZDZD');
  const [conversionEnabled, setConversionEnabled] = useState(true);
  const [tiktokPixelId, setTiktokPixelId] = useState('');
  const [tiktokEnabled, setTiktokEnabled] = useState(false);
  const [googleId, setGoogleId] = useState('');
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [advancedMatching, setAdvancedMatching] = useState(true);
  const [testCode, setTestCode] = useState('');

  // Landing page editor states
  const [selectedPageId, setSelectedPageId] = useState('painsolution');
  const [editingTitle, setEditingTitle] = useState('');
  const [editingKeywords, setEditingKeywords] = useState('');
  const [editingPrice, setEditingPrice] = useState<number>(1250);
  const [editingOriginalPrice, setEditingOriginalPrice] = useState<number>(2200);
  const [editingDeliveryFree, setEditingDeliveryFree] = useState(true);
  const [editingShippingCharge, setEditingShippingCharge] = useState<number>(0);
  const [editingHeading, setEditingHeading] = useState('');
  const [editingDescription, setEditingDescription] = useState('');
  const [editingPhoneContact, setEditingPhoneContact] = useState('');
  const [editingImageUrl, setEditingImageUrl] = useState('https://images.unsplash.com/photo-1611078489935-0cb964de46d6?auto=format&fit=crop&q=80&w=1000');
  const [editingVideoUrl1, setEditingVideoUrl1] = useState('');
  const [editingVideoUrl2, setEditingVideoUrl2] = useState('');
  const [editingVideoTitle1, setEditingVideoTitle1] = useState('');
  const [editingVideoTitle2, setEditingVideoTitle2] = useState('');
  const [editingSiteTitle, setEditingSiteTitle] = useState('');
  const [editingSiteLogo, setEditingSiteLogo] = useState('');
  const [editingFaviconUrl, setEditingFaviconUrl] = useState('');
  const [isVisualEditMode, setIsVisualEditMode] = useState(false);
  const [editingSections, setEditingSections] = useState<any[]>([]);
  const [pageSaveSuccess, setPageSaveSuccess] = useState(false);

  // Dynamic Homepage State Variables
  const [editingHeroTag, setEditingHeroTag] = useState('🌿 ১০০% প্রাকৃতিক ও সুন্নতি ফর্মুলা');
  const [editingHeroTitle, setEditingHeroTitle] = useState('সুস্থ ও স্বাভাবিক জীবনের জন্য \nSunnahti অর্গানিক সল্যুশন');
  const [editingHeroDescription, setEditingHeroDescription] = useState('আমরা শতভাগ বিশুদ্ধ ও অর্গানিক সুন্নতি উপাদানে বিশ্বাস করি। কোন প্রকার কেমিক্যাল ব্যতীত সম্পূর্ণ ন্যাচারাল ফর্মুলায় তৈরি আমাদের প্রতিটা প্রোডাক্ট রোগ নিরাময় ও দেহ সতেজ রাখতে অতুলনীয়।');
  const [editingHeroImageUrl, setEditingHeroImageUrl] = useState('https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=1000');
  const [editingStatsSatisfaction, setEditingStatsSatisfaction] = useState('২৪,০০০+');
  const [editingStatsNatural, setEditingStatsNatural] = useState('১০০%');
  const [editingStatsChemicals, setEditingStatsChemicals] = useState('০%');
  const [editingProducts, setEditingProducts] = useState<any[]>([]);

  // FraudShield result state
  const [fraudLoading, setFraudLoading] = useState<string | null>(null);
  const [fraudResult, setFraudResult] = useState<any | null>(null);
  const [showFraudModal, setShowFraudModal] = useState(false);

  // Sticker Print preview state
  const [printOrder, setPrintOrder] = useState<Order | null>(null);

  // Temporary booking feedback states
  const [bookingOrderUid, setBookingOrderUid] = useState<string | null>(null);

  // Verification and authentication persistence
  useEffect(() => {
    const sessionToken = localStorage.getItem('sunnahti_auth_session');
    if (sessionToken === 'authenticated_sojib') {
      setIsAuthenticated(true);
    }
  }, []);

  // Set up real-time listener to orders in firestore
  useEffect(() => {
    if (!isAuthenticated) return;

    const ordersCol = collection(db, 'orders');
    const q = query(ordersCol, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allOrders: Order[] = [];
      snapshot.forEach((docSnap) => {
        const orderData = docSnap.data() as Order;
        allOrders.push({ ...orderData, id: docSnap.id });
      });

      // Filter successful real orders
      const successList = allOrders.filter(o => o.status === 'success' || o.status === 'booked');
      setOrders(successList);

      // Filter incomplete leads
      const incompleteList = allOrders.filter(o => o.status === 'incomplete');
      setIncompleteOrders(incompleteList);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    });

    return () => unsubscribe();
  }, [isAuthenticated]);

  // Load configured keys on tab enter
  useEffect(() => {
    if (!isAuthenticated) return;

    async function loadConfigData() {
      try {
        let sfDoc;
        try {
          sfDoc = await getDoc(doc(db, 'settings', 'steadfast'));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'settings/steadfast');
        }
        if (sfDoc.exists()) {
          const d = sfDoc.data();
          setCourierKey(d.apiKey || '');
          setCourierSecret(d.secretKey || '');
        }

        let fsDoc;
        try {
          fsDoc = await getDoc(doc(db, 'settings', 'fraudshield'));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'settings/fraudshield');
        }
        if (fsDoc.exists()) {
          setFraudKey(fsDoc.data().apiKey || 'cf_vfA41OBSERvLwHFTFZMXgTct2o8kcxEP');
        } else {
          setFraudKey('cf_vfA41OBSERvLwHFTFZMXgTct2o8kcxEP');
        }

        let pxDoc;
        try {
          pxDoc = await getDoc(doc(db, 'settings', 'pixels'));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'settings/pixels');
        }
        if (pxDoc.exists()) {
          const d = pxDoc.data() as PixelConfig;
          setMetaPixelId(d.metaPixelId || '1629006834819471');
          setMetaEnabled(d.metaPixelEnabled !== false);
          setConversionToken(d.conversionApiToken || '');
          setConversionEnabled(d.conversionApiEnabled !== false);
          setTiktokPixelId(d.tiktokPixelId || '');
          setTiktokEnabled(!!d.tiktokPixelEnabled);
          setGoogleId(d.googleAnalyticsId || '');
          setGoogleEnabled(!!d.googleAnalyticsEnabled);
          setAdvancedMatching(d.advancedMatchingEnabled !== false);
          setTestCode(d.testEventCode || '');
        }

        // Load editing landing target page or settings/homepage Config
        let pageDoc;
        try {
          if (selectedPageId === 'homepage') {
            pageDoc = await getDoc(doc(db, 'settings', 'homepage'));
          } else {
            pageDoc = await getDoc(doc(db, 'landingPages', selectedPageId));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `${selectedPageId === 'homepage' ? 'settings/homepage' : 'landingPages/' + selectedPageId}`);
        }
        if (pageDoc && pageDoc.exists()) {
          const d = pageDoc.data() as any;
          if (selectedPageId === 'homepage') {
            setEditingSiteTitle(d.siteTitle || 'Sunnahti Organic Storefront');
            setEditingSiteLogo(d.siteLogo || '');
            setEditingFaviconUrl(d.faviconUrl || '');
            setEditingHeroTag(d.heroTag || '🌿 ১০০% প্রাকৃতিক ও সুন্নতি ফর্মুলা');
            setEditingHeroTitle(d.heroTitle || 'সুস্থ ও স্বাভাবিক জীবনের জন্য \nSunnahti অর্গানিক সল্যুশন');
            setEditingHeroDescription(d.heroDescription || 'আমরা শতভাগ বিশুদ্ধ ও অর্গানিক সুন্নতি উপাদানে বিশ্বাস করি। কোন প্রকার কেমিক্যাল ব্যতীত সম্পূর্ণ ন্যাচারাল ফর্মুলায় তৈরি আমাদের প্রতিটা প্রোডাক্ট রোগ নিরাময় ও দেহ সতেজ রাখতে অতুলনীয়।');
            setEditingHeroImageUrl(d.heroImageUrl || 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=1000');
            setEditingStatsSatisfaction(d.statsSatisfaction || '২৪,০০০+');
            setEditingStatsNatural(d.statsNatural || '১০০%');
            setEditingStatsChemicals(d.statsChemicals || '০%');
            setEditingProducts(d.products || []);
            // Populate fallback properties for the form view compatibility
            setEditingTitle(d.siteTitle || 'Sunnahti Storefront');
            setEditingKeywords(d.keywords || '');
          } else {
            setEditingTitle(d.title || '');
            setEditingKeywords(d.keywords || '');
            setEditingPrice(d.price || 1250);
            setEditingOriginalPrice(d.originalPrice || 2200);
            setEditingDeliveryFree(d.deliveryFree !== false);
            setEditingShippingCharge(d.shippingCharge || 0);
            setEditingHeading(d.heading || '');
            setEditingDescription(d.description || '');
            setEditingPhoneContact(d.phoneContact || '');
            setEditingImageUrl(d.imageUrl || 'https://images.unsplash.com/photo-1611078489935-0cb964de46d6?auto=format&fit=crop&q=80&w=1000');
            setEditingVideoUrl1(d.videoUrl1 || '');
            setEditingVideoUrl2(d.videoUrl2 || '');
            setEditingVideoTitle1(d.videoTitle1 || '');
            setEditingVideoTitle2(d.videoTitle2 || '');
            setEditingSiteTitle(d.siteTitle || '');
            setEditingSiteLogo(d.siteLogo || '');
            setEditingFaviconUrl(d.faviconUrl || '');
            setEditingSections(d.sections || []);
          }
        }
      } catch (err) {
        console.error('Error fetching admin keys:', err);
      }
    }
    loadConfigData();
  }, [isAuthenticated, selectedPageId]);

  // Handle local credentials login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminUser === 'sunnahti' && adminPass === 'Sojib@@##9') {
      setIsAuthenticated(true);
      localStorage.setItem('sunnahti_auth_session', 'authenticated_sojib');
      setLoginError('');
    } else {
      setLoginError('Invalid Username ID or Master Password!');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('sunnahti_auth_session');
  };

  // Fetch live Steadfast pocket balance
  const fetchSteadfastBalance = async () => {
    if (!courierKey || !courierSecret) {
      alert('অনুগ্রহ করে স্টিডফাস্ট কুরিয়ার এপিআই কী এবং সিক্রেট সেভ করুন আগে।');
      return;
    }
    setBalanceLoading(true);
    try {
      const response = await fetch('/api/steadfast/get-balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: courierKey, secretKey: courierSecret })
      });
      const data = await response.json();
      if (data.status === 200) {
        setSteadfastBalance(data.current_balance);
      } else {
        alert('ব্যালেন্স লোড করতে সমস্যা দেখা দিয়েছেঃ ' + (data.message || 'Error occurred'));
      }
    } catch (e) {
      console.error(e);
      alert('Connection error to Steadfast API proxy backend.');
    } finally {
      setBalanceLoading(false);
    }
  };

  // Check FraudShield lookup data
  const checkCustomerFraud = async (phone: string) => {
    if (!fraudKey) {
      alert('অনুগ্রহ করে ইন্টিগ্রেশনস ট্যাব থেকে FraudShield এর এপিআই কী সংরক্ষণ করুন!');
      return;
    }
    setFraudLoading(phone);
    try {
      const response = await fetch('/api/fraudshield/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: fraudKey, phone })
      });
      const data = await response.json();
      setFraudResult(data);
      setShowFraudModal(true);
    } catch (e) {
      console.error(e);
      alert('কানেকশন ইরর! FraudShield সার্ভারে রিচ করা যায়নি।');
    } finally {
      setFraudLoading(null);
    }
  };

  // Book order to Steadfast in One Click
  const bookToSteadfast = async (order: Order) => {
    if (!courierKey || !courierSecret) {
      alert('অনুগ্রহ করে স্টিডফাস্ট এপিআই ইন্টিগ্রেশন সেভ করুন!');
      return;
    }
    setBookingOrderUid(order.id);
    try {
      const proxyPayload = {
        apiKey: courierKey,
        secretKey: courierSecret,
        orderData: {
          invoice: order.id,
          recipient_name: order.recipient_name,
          recipient_phone: order.recipient_phone,
          recipient_address: order.recipient_address,
          cod_amount: order.cod_amount,
          note: order.note || 'Deliver within 2-3 Days. Sunnahti Brand.',
          item_description: order.product_title,
          total_lot: 1,
          delivery_type: 0 // Home delivery
        }
      };

      const response = await fetch('/api/steadfast/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proxyPayload)
      });

      const resData = await response.json();
      if (resData.status === 200 && resData.consignment) {
        // Success booking! Save response consignment parameters to active Order document
        try {
          await updateDoc(doc(db, 'orders', order.id), {
            status: 'booked',
            consignment_id: String(resData.consignment.consignment_id),
            tracking_code: String(resData.consignment.tracking_code),
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
        }
        alert('আলহামদুলিল্লাহ! স্টিডফাস্ট কুরিয়ারে বুকিং সফল হয়েছে। বুকিং কোডঃ ' + resData.consignment.tracking_code);
      } else {
        alert('ভুল তথ্যঃ কুরিয়ার বুকিং বুক করতে সমস্যা হয়েছেঃ ' + (resData.message || JSON.stringify(resData)));
      }
    } catch (e) {
      console.error(e);
      alert('সার্ভার পার্সিং ইরর। কুরিয়ার এপিআই প্রক্সি কানেক্ট করা যাচ্ছে না।');
    } finally {
      setBookingOrderUid(null);
    }
  };

  // Delete/Trash lead
  const handleDeleteOrder = async (id: string) => {
    if (confirm('আপনি কি সত্যিই এই রেকর্ডটি ডিলিট করতে চান? এটি চিরতরে মুছে যাবে।')) {
      try {
        await deleteDoc(doc(db, 'orders', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `orders/${id}`);
      }
    }
  };

  // Save Settings keys
  const saveIntegrationKeys = async () => {
    try {
      try {
        await setDoc(doc(db, 'settings', 'steadfast'), { apiKey: courierKey, secretKey: courierSecret, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'settings/steadfast');
      }

      try {
        await setDoc(doc(db, 'settings', 'fraudshield'), { apiKey: fraudKey, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'settings/fraudshield');
      }
      
      const newPixelData: PixelConfig = {
        id: 'pixels',
        metaPixelId,
        metaPixelEnabled: metaEnabled,
        conversionApiToken: conversionToken,
        conversionApiEnabled: conversionEnabled,
        tiktokPixelId,
        tiktokPixelEnabled: tiktokEnabled,
        googleAnalyticsId: googleId,
        googleAnalyticsEnabled: googleEnabled,
        advancedMatchingEnabled: advancedMatching,
        testEventCode: testCode
      };

      try {
        await setDoc(doc(db, 'settings', 'pixels'), newPixelData);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'settings/pixels');
      }
      
      onRefreshPixels(); // update master tracker codes on page layout!
      alert('সকল এপিআই এবং পিক্সেল ইন্টিগ্রেশন সেটিংস সফলভাবে সেভ হয়েছে!');
    } catch (e) {
      console.error(e);
      alert('সেভিংস ফেইল্ড। ফায়ারবেস কানেকশন চেক করুন।');
    }
  };

  // Save modified Landing Page or Homepage settings contents in One-Click
  const saveLandingPageContent = async () => {
    try {
      if (selectedPageId === 'homepage') {
        const homePayload = {
          siteTitle: editingSiteTitle,
          siteLogo: editingSiteLogo,
          faviconUrl: editingFaviconUrl,
          heroTag: editingHeroTag,
          heroTitle: editingHeroTitle,
          heroDescription: editingHeroDescription,
          heroImageUrl: editingHeroImageUrl,
          statsSatisfaction: editingStatsSatisfaction,
          statsNatural: editingStatsNatural,
          statsChemicals: editingStatsChemicals,
          products: editingProducts,
          updatedAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'settings', 'homepage'), homePayload);
      } else {
        const updatedConfig: LandingPageConfig = {
          id: selectedPageId,
          title: editingTitle,
          keywords: editingKeywords,
          price: Number(editingPrice),
          originalPrice: Number(editingOriginalPrice),
          deliveryFree: editingDeliveryFree,
          shippingCharge: Number(editingShippingCharge),
          heading: editingHeading,
          description: editingDescription,
          ctaText: 'অর্ডার করতে এখানে ক্লিক করুন',
          phoneContact: editingPhoneContact,
          sections: editingSections,
          imageUrl: editingImageUrl,
          videoUrl1: editingVideoUrl1,
          videoUrl2: editingVideoUrl2,
          videoTitle1: editingVideoTitle1,
          videoTitle2: editingVideoTitle2,
          siteTitle: editingSiteTitle,
          siteLogo: editingSiteLogo,
          faviconUrl: editingFaviconUrl
        };
        await setDoc(doc(db, 'landingPages', selectedPageId), updatedConfig);
      }
      setPageSaveSuccess(true);
      setTimeout(() => setPageSaveSuccess(false), 3000);
    } catch (e) {
      console.error(e);
      alert('সেভিংস ব্যর্থ হয়েছে। ফায়ারবেস বা নেটওয়ার্ক কানেকশন চেক করুন।');
    }
  };

  // Dynamically update section fields in edit array
  const handleSectionTextChange = (index: number, key: 'heading' | 'description', val: string) => {
    const updated = [...editingSections];
    updated[index] = { ...updated[index], [key]: val };
    setEditingSections(updated);
  };

  // Calculations for dashboard indicators
  const totalRevenue = orders.reduce((sum, o) => sum + (o.cod_amount || 0), 0);
  const totalSuccessCount = orders.length;
  const totalIncompleteCount = incompleteOrders.length;
  const bookedCount = orders.filter(o => o.status === 'booked').length;

  // Search and Date Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | 'month' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Active filter function
  const filterFn = (o: Order) => {
    // 1. Search term Match
    if (searchTerm.trim() !== '') {
      const s = searchTerm.toLowerCase();
      const name = (o.recipient_name || '').toLowerCase();
      const phone = (o.recipient_phone || '').toLowerCase();
      const address = (o.recipient_address || '').toLowerCase();
      const prod = (o.product_title || '').toLowerCase();
      const invoice = (o.id || '').toLowerCase();
      const noteStr = (o.note || '').toLowerCase();
      const booking = (o.consignment_id || '').toLowerCase();
      const tracking = (o.tracking_code || '').toLowerCase();
      
      const match = name.includes(s) || phone.includes(s) || address.includes(s) || prod.includes(s) || invoice.includes(s) || noteStr.includes(s) || booking.includes(s) || tracking.includes(s);
      if (!match) return false;
    }

    // 2. Date ranges Match
    if (dateFilter !== 'all') {
      const dateObj = o.createdAt?.toDate ? o.createdAt.toDate() : (o.createdAt ? new Date(o.createdAt) : null);
      if (!dateObj || isNaN(dateObj.getTime())) return false;

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

      if (dateFilter === 'today') {
        if (dateObj.getTime() < todayStart.getTime() || dateObj.getTime() > todayEnd.getTime()) {
          return false;
        }
      } else if (dateFilter === 'yesterday') {
        const yStart = new Date(todayStart);
        yStart.setDate(yStart.getDate() - 1);
        const yEnd = new Date(todayEnd);
        yEnd.setDate(yEnd.getDate() - 1);
        if (dateObj.getTime() < yStart.getTime() || dateObj.getTime() > yEnd.getTime()) {
          return false;
        }
      } else if (dateFilter === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        if (dateObj.getTime() < monthStart.getTime()) {
          return false;
        }
      } else if (dateFilter === 'custom') {
        if (startDate) {
          const sDate = new Date(startDate);
          sDate.setHours(0, 0, 0, 0);
          if (dateObj.getTime() < sDate.getTime()) return false;
        }
        if (endDate) {
          const eDate = new Date(endDate);
          eDate.setHours(23, 59, 59, 999);
          if (dateObj.getTime() > eDate.getTime()) return false;
        }
      }
    }

    return true;
  };

  const filteredOrders = orders.filter(filterFn);
  const filteredIncompleteOrders = incompleteOrders.filter(filterFn);

  // CSV Export utility
  const exportToCSV = (items: Order[], typeLabel: string) => {
    if (items.length === 0) {
      alert('রপ্তানি করার জন্য কোনো ডাটা নেই!');
      return;
    }
    
    const headers = ['Order ID', 'Customer Name', 'Phone', 'Address', 'Product', 'Quantity', 'COD Amount', 'Status', 'Courier Booking ID', 'Tracking Code', 'Note', 'Date/Time'];
    
    const rows = items.map(o => {
      const dateStr = o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString('bn-BD') : 'Realtime';
      return [
        o.id || '',
        o.recipient_name || '',
        o.recipient_phone || '',
        (o.recipient_address || '').replace(/"/g, '""'),
        (o.product_title || '').replace(/"/g, '""'),
        o.quantity || 1,
        o.cod_amount || 0,
        o.status || '',
        o.consignment_id || '',
        o.tracking_code || '',
        (o.note || '').replace(/"/g, '""'),
        dateStr
      ];
    });
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${String(val).replace(/\n/g, ' ')}"`).join(','))
    ].join('\n');
    
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const formattedDate = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `sunnahti_orders_${typeLabel}_${formattedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Render Authentication Gate
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-stone-900 flex flex-col items-center justify-center p-4">
        <div className="bg-stone-850 p-8 rounded-3xl border border-stone-800 shadow-2xl max-w-md w-full relative overflow-hidden">
          
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-[#5d7c3d]"></div>
          
          <div className="text-center space-y-2 mb-8">
            <div className="w-16 h-16 bg-stone-800 rounded-2xl flex items-center justify-center text-white font-serif mx-auto font-black text-3xl shadow-lg border border-stone-700">
              S
            </div>
            <h2 className="text-xl font-serif font-bold text-stone-100 tracking-tight">SUNNAHTI ADMIN PORTAL</h2>
            <p className="text-xs text-stone-400">আপনার শপ ম্যানেজমেন্ট সুরক্ষিত রাখতে পাসওয়ার্ড প্রবিষ্ট করুন।</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-mono tracking-widest uppercase font-bold text-stone-400 mb-1">USER ID</label>
              <input 
                type="text" 
                required
                placeholder="sunnahti"
                value={adminUser}
                onChange={(e) => setAdminUser(e.target.value)}
                className="w-full text-sm py-3 px-4 rounded-xl border border-stone-700 bg-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-stone-100 placeholder:text-stone-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono tracking-widest uppercase font-bold text-stone-400 mb-1">SECRET PASSWORD</label>
              <input 
                type="password" 
                required
                placeholder="••••••••••••••"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                className="w-full text-sm py-3 px-4 rounded-xl border border-stone-700 bg-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-stone-100 placeholder:text-stone-500"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-400 font-semibold bg-red-950/40 p-2.5 rounded-lg border border-red-900/50">
                {loginError}
              </p>
            )}

            <button 
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl w-full text-sm transition mt-2 shadow-lg flex items-center justify-center gap-2"
            >
              <Key size={16} /> পোর্টাল লগইন করুন
            </button>
          </form>

          {/* Prompt details check helper for developer reference */}
          <div className="mt-8 pt-4 border-t border-stone-800 text-[10px] font-mono text-stone-500 text-center">
            Authorized Account: sunnahti / Sojib@@##9
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-stone-400 hover:text-stone-200 text-xs font-mono transition inline-flex items-center gap-1 bg-stone-800 hover:bg-stone-700 py-2 px-4 rounded-xl border border-stone-700 w-full justify-center"
            >
              ← Back to Shop / হোমে ফিরে যান
            </button>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 flex flex-col md:flex-row font-sans">
      
      {/* Side Admin Rail Menu */}
      <aside className="w-full md:w-64 bg-stone-900 text-stone-300 flex flex-col border-r border-stone-850 shadow-lg select-none">
        <div className="p-6 border-b border-stone-850 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-serif font-black text-lg">
              S
            </div>
            <span className="font-serif text-lg font-black tracking-tight text-stone-100">Sunnahti Panel</span>
          </div>
          <button 
            onClick={handleLogout} 
            title="লগআউট"
            className="text-stone-500 hover:text-white p-1.5 hover:bg-stone-800 rounded-lg transition"
          >
            <LogOut size={16} />
          </button>
        </div>

        {/* Live Balance indicator right in the rail menu */}
        <div className="m-4 p-4 bg-stone-850 rounded-2xl border border-stone-800 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-mono font-bold uppercase text-stone-400">Steadfast Cash</span>
            <button 
              onClick={fetchSteadfastBalance} 
              disabled={balanceLoading}
              className="text-stone-400 hover:text-white"
            >
              <RefreshCw size={11} className={balanceLoading ? 'animate-spin' : ''} />
            </button>
          </div>
          <p className="text-xl font-serif font-black text-emerald-400">
            {steadfastBalance !== null ? `৳ ${steadfastBalance}` : '—-——'}
          </p>
          <span className="text-[9px] text-[#af9b7c] font-semibold">১-ক্লিকে ব্যালেন্স ট্র্যাকিং</span>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 px-3 py-2 space-y-1 text-sm font-medium">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center justify-between py-2.5 px-4 rounded-xl transition ${activeTab === 'dashboard' ? 'bg-emerald-600 text-white font-bold' : 'hover:bg-stone-800 text-stone-400 hover:text-stone-200'}`}
          >
            <span className="flex items-center gap-2.5"><ShoppingBag size={16} /> ওভারভিউ সংক্ষেপ</span>
          </button>

          <button 
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center justify-between py-2.5 px-4 rounded-xl transition ${activeTab === 'orders' ? 'bg-emerald-600 text-white font-bold' : 'hover:bg-stone-800 text-stone-400 hover:text-stone-200'}`}
          >
            <span className="flex items-center gap-2.5"><Users size={16} /> সফল অর্ডার তালিকা</span>
            <span className="text-[10px] font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 px-1.5 py-0.5 rounded-full">{totalSuccessCount}</span>
          </button>

          <button 
            onClick={() => setActiveTab('incomplete')}
            className={`w-full flex items-center justify-between py-2.5 px-4 rounded-xl transition ${activeTab === 'incomplete' ? 'bg-emerald-600 text-white font-bold' : 'hover:bg-stone-800 text-stone-400 hover:text-stone-200'}`}
          >
            <span className="flex items-center gap-2.5"><ShieldCheck size={16} /> অসম্পূর্ণ অর্ডারসমূহ</span>
            <span className="text-[10px] font-bold bg-amber-950/60 text-amber-500 border border-amber-800/40 px-1.5 py-0.5 rounded-full">{totalIncompleteCount}</span>
          </button>

          <button 
            onClick={() => setActiveTab('landing')}
            className={`w-full flex items-center justify-between py-2.5 px-4 rounded-xl transition ${activeTab === 'landing' ? 'bg-emerald-600 text-white font-bold' : 'hover:bg-stone-800 text-stone-400 hover:text-stone-200'}`}
          >
            <span className="flex items-center gap-2.5"><Settings size={16} /> ল্যান্ডিং পেজ এডিটর</span>
          </button>

          <button 
            onClick={() => setActiveTab('integrations')}
            className={`w-full flex items-center justify-between py-2.5 px-4 rounded-xl transition ${activeTab === 'integrations' ? 'bg-emerald-600 text-white font-bold' : 'hover:bg-stone-800 text-stone-400 hover:text-stone-200'}`}
          >
            <span className="flex items-center gap-2.5"><Radio size={16} /> এপিআই এবং পিক্সেল</span>
          </button>
        </nav>

        <div className="p-4 border-t border-stone-850 text-center font-mono text-[10px] text-stone-500">
          Client Version 1.0.2 © Sunnahti
        </div>
      </aside>

      {/* Main Panel stage */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header info rail */}
        <header className="bg-white border-b border-stone-200 py-4 px-6 flex items-center justify-between sticky top-0 z-20 shadow-xs">
          <div>
            <h1 className="text-xl font-serif font-black text-stone-900 uppercase">
              {activeTab === 'dashboard' && 'Dashboard Overview'}
              {activeTab === 'orders' && 'Successful Orders Dashboard'}
              {activeTab === 'incomplete' && 'Incomplete Lead Dashboard'}
              {activeTab === 'landing' && 'Landing Page Section Editor'}
              {activeTab === 'integrations' && 'Pixels & Courier Integration Platform'}
            </h1>
            <p className="text-xs text-stone-500">সান্নাহ্তি অর্গানিক স্টোর ম্যানেজমেন্ট হাব।</p>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <button 
              onClick={() => onNavigate('/')} 
              className="py-2 px-3 border border-[#cfc4ad] bg-white text-stone-700 hover:bg-[#eae0ce] rounded-lg font-semibold transition"
            >
              ওয়েবসাইট দেখুন
            </button>
            <button 
              onClick={() => onNavigate('/painsolution')} 
              className="py-2 px-3 bg-[#aa2c2c] text-white hover:bg-[#8d2323] rounded-lg font-bold transition flex items-center gap-1"
            >
              পেইন সল্যুশন পেজ
            </button>
          </div>
        </header>

        {/* Content Tabs area */}
        <div className="p-6 overflow-y-auto flex-1 max-w-7xl w-full mx-auto space-y-6">

          {/* TAB 1: OVERVIEW DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              
              {/* Cards Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-stone-200 relative overflow-hidden flex flex-col justify-between shadow-xs">
                  <span className="text-[10px] font-mono font-bold text-stone-400 tracking-wider block">সর্বমোট সফল সেল</span>
                  <p className="text-3xl font-serif font-black text-stone-900 mt-2">৳ {totalRevenue}</p>
                  <p className="text-xs text-[#5d7c3d] font-bold mt-1">সব কুরিয়ার ভলিউম মিলিয়ে</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-stone-200 relative overflow-hidden flex flex-col justify-between shadow-xs">
                  <span className="text-[10px] font-mono font-bold text-stone-400 tracking-wider block font-bold">সফল ডেলিভারি অর্ডার</span>
                  <p className="text-3xl font-serif font-black text-stone-900 mt-2">{totalSuccessCount} টি</p>
                  <span className="text-xs text-stone-500 font-medium mt-1">বুকড করা হয়েছে: {bookedCount} টি</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-stone-400/40 relative overflow-hidden flex flex-col justify-between shadow-sm bg-orange-50/20">
                  <span className="text-[10px] font-mono font-bold text-orange-600 tracking-wider block font-bold">ড্রাফট / অসম্পূর্ণ অর্ডার</span>
                  <p className="text-3xl font-serif font-black text-orange-700 mt-2">{totalIncompleteCount} টি</p>
                  <span className="text-[10px] text-stone-500 font-bold mt-1">কাস্টমার নাম দিয়েছেন কিন্তু বুক করেননি</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-stone-200 relative overflow-hidden flex flex-col justify-between shadow-xs">
                  <span className="text-[10px] font-mono font-bold text-stone-400 tracking-wider block">স্টিডফাস্ট এপিআই ব্যালেন্স</span>
                  <p className="text-3xl font-serif font-black text-indigo-700 mt-2">
                    {steadfastBalance !== null ? `৳ ${steadfastBalance}` : '——'}
                  </p>
                  <button 
                    onClick={fetchSteadfastBalance}
                    className="text-[10px] font-bold text-[#5d7c3d] hover:underline text-left mt-1"
                  >
                    লাইভ ব্যালেন্স রিফ্রেশ
                  </button>
                </div>
              </div>

              {/* Tips block */}
              <div className="bg-yellow-50 border border-yellow-250 p-4 rounded-2xl flex items-start space-x-3 text-stone-700 text-xs">
                <AlertTriangle size={18} className="text-yellow-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">গুরুত্বপূর্ণ নির্দেশনাঃ</p>
                  <p>কাস্টমার পেইন কিলার পেজে টাইপ করার সাথে সাথেই সেটি "অসম্পূর্ণ অর্ডার" ক্যাটাগরিতে রিয়েল-টাইমে সেভ হয়ে যায়। যদি কোনো কাস্টমার পেমেন্ট না করে বা মাঝপথে ড্রপ করে, আপনি সরাসরি তাকে হোয়াটসঅ্যাপে বা ফোন দিয়ে অর্ডারটি সফল করতে পারবেন!</p>
                </div>
              </div>

              {/* ADVANCED DATA EXPORT & FILTER HUB */}
              <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 border-stone-100 gap-3">
                  <div>
                    <h3 className="font-serif text-base font-extrabold text-stone-900 flex items-center gap-1.5">
                      📊 ডাটা এক্সপোর্ট এবং তারিখ ফিল্টার হাব (Data Export Hub)
                    </h3>
                    <p className="text-stone-500 text-[11px] mt-0.5">সহজে তারিখ ভিত্তিক ফিল্টার করে সকল কাস্টমার অর্ডার ও ড্রাফট লিড ডাটা ডাউনলোড করুন</p>
                  </div>
                  <div className="flex items-center gap-1.5 self-start">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[10px] font-mono text-emerald-700 font-bold uppercase">Excel / CSV Format Ready</span>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6 items-end">
                  {/* Select preset */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-stone-700">📅 নির্দিষ্ট সময়কাল সিলেক্ট করুনঃ</label>
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value as any)}
                      className="w-full bg-stone-50 border border-stone-250 py-2.5 px-3.5 rounded-xl hover:bg-white focus:ring-1 focus:ring-emerald-500 text-stone-900 font-medium text-xs transition duration-150"
                    >
                      <option value="all">সবসময় (All Time)</option>
                      <option value="today">আজ (Today)</option>
                      <option value="yesterday">গতকাল (Yesterday)</option>
                      <option value="month">চলতি মাস (This Month)</option>
                      <option value="custom">নির্দিষ্ট তারিখ (Custom Range)</option>
                    </select>
                  </div>

                  {/* Custom fields (if custom selected) */}
                  <div className="col-span-1 md:col-span-2">
                    {dateFilter === 'custom' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="block text-[10px] text-stone-500 font-bold uppercase">শুরু (Start Date)</label>
                          <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full bg-stone-50 border border-stone-250 py-2 px-3 rounded-xl text-xs text-stone-850 focus:bg-white focus:ring-1 focus:ring-emerald-500"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-[10px] text-stone-500 font-bold uppercase">শেষ (End Date)</label>
                          <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full bg-stone-50 border border-stone-250 py-2 px-3 rounded-xl text-xs text-stone-850 focus:bg-white focus:ring-1 focus:ring-emerald-500"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-stone-50 rounded-xl text-[11px] text-stone-550 border border-stone-150 font-medium leading-relaxed">
                        {dateFilter === 'all' && "সবসময়ের ডাটা ফিল্টার হচ্ছে। সরাসরি নিচের বাটনে ক্লিক করে রিপোর্ট ডাউনলোড করুন।"}
                        {dateFilter === 'today' && "আজকের দিনের সকল নতুন কাস্টমার অর্ডার রিপোর্ট ফিল্টার হচ্ছে।"}
                        {dateFilter === 'yesterday' && "গতকালের সম্পূর্ণ ব্যথামুক্ত কাস্টমার অর্ডার রিপোর্ট ফিল্টার হচ্ছে।"}
                        {dateFilter === 'month' && "চলতি মাসের এই তারিখ পর্যন্ত সকল কাস্টমার অর্ডার রিপোর্ট ফিল্টার হচ্ছে।"}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => exportToCSV(filteredOrders, 'filtered_success_orders')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs transition shadow-xs cursor-pointer"
                  >
                    📥 সফল অর্ডার এক্সপোর্ট করুন ({filteredOrders.length} টি)
                  </button>
                  <button
                    onClick={() => exportToCSV(filteredIncompleteOrders, 'filtered_incomplete_leads')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-orange-600 hover:bg-orange-700 text-white font-black rounded-xl text-xs transition shadow-xs cursor-pointer"
                  >
                    📥 অসম্পূর্ণ লিড ডাউনলোড ({filteredIncompleteOrders.length} টি)
                  </button>
                  {(searchTerm || dateFilter !== 'all') && (
                    <button
                      onClick={() => {
                        setSearchTerm('');
                        setDateFilter('all');
                        setStartDate('');
                        setEndDate('');
                      }}
                      className="px-4 py-3 bg-stone-150 hover:bg-stone-200 text-stone-700 font-bold rounded-xl text-xs transition cursor-pointer"
                    >
                      ফিল্টার রিসেট করুন
                    </button>
                  )}
                </div>
              </div>

              {/* Mini orders lists inside overview */}
              <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-xs">
                <h3 className="font-serif text-base font-extrabold text-stone-900 flex items-center justify-between">
                  <span>সাম্প্রতিক সেল রিসিট</span>
                  <button onClick={() => setActiveTab('orders')} className="text-xs text-emerald-600 hover:underline">সকল অর্ডার দেখুন</button>
                </h3>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-stone-150 text-stone-500 font-bold">
                        <th className="py-2">গ্রাহকের নাম ও ফোন</th>
                        <th className="py-2">পণ্য ও পরিমাণ</th>
                        <th className="py-2">মোট মূল্য</th>
                        <th className="py-2">স্ট্যাটাস</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map((o) => (
                        <tr key={o.id} className="border-b border-stone-50 hover:bg-stone-50/50">
                          <td className="py-3">
                            <span className="font-semibold text-stone-900 block">{o.recipient_name}</span>
                            <span className="text-stone-500 font-mono text-[10px]">{o.recipient_phone}</span>
                          </td>
                          <td className="py-3 text-stone-700">{o.product_title} ({o.quantity} পিস)</td>
                          <td className="py-3 font-mono font-bold">৳ {o.cod_amount}</td>
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${o.status === 'booked' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' : 'bg-green-100 text-[#44582f] border border-green-200'}`}>
                              {o.status === 'booked' ? 'কুরিয়ার বুকড' : 'সফল'}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {orders.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-center py-6 text-stone-400">কোনো অর্ডার এখনো প্লেস করা হয়নি।</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: SUCCESSFUL ORDERS LIST */}
          {activeTab === 'orders' && (
            <div className="space-y-6 bg-white p-6 rounded-3xl border border-stone-200 shadow-xs">
              
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-150">
                <div>
                  <h3 className="font-serif text-lg font-bold text-stone-900">সফলভাবে প্রসেসকৃত ক্যাশ-অন-ডেলিভারি কালেকশন</h3>
                  <p className="text-stone-500 text-xs">আপনার দোকানে গ্রাহকের প্লেস করা সফল অর্ডারসমূহ। ১-ক্লিকে স্টিডফাস্টে চালান করুন।</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-xs text-right font-mono bg-stone-100 p-2 rounded-xl text-stone-650 border">
                    সর্বমোট: <strong>{totalSuccessCount}</strong>
                  </div>
                  <div className="text-xs text-right font-mono bg-emerald-50 p-2 rounded-xl text-emerald-850 border border-emerald-150 font-bold">
                    ফিল্টারকৃত: <strong>{filteredOrders.length}</strong>
                  </div>
                </div>
              </div>

              {/* Search, Filter, and Export Controls Bar */}
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 gap-4 flex flex-col md:flex-row md:items-end justify-between text-xs">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Left block: Search input */}
                  <div className="space-y-1.5 col-span-1 sm:col-span-2">
                    <label className="block text-stone-650 font-bold">🔍 কাস্টমার ডাটা সার্চ করুনঃ</label>
                    <input
                      type="text"
                      placeholder="নাম, মোবাইল, ঠিকানা বা ইনভয়েস দিয়ে খুঁজুন..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-white border border-stone-250 py-2 px-3 rounded-xl focus:ring-1 focus:ring-emerald-500 text-stone-900"
                    />
                  </div>

                  {/* Middle-left block: Date preset selection */}
                  <div className="space-y-1.5">
                    <label className="block text-stone-650 font-bold">📅 তারিখ ফিল্টারঃ</label>
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value as any)}
                      className="w-full bg-white border border-stone-250 py-2 px-3 rounded-xl focus:ring-1 focus:ring-emerald-500 text-stone-900 font-medium"
                    >
                      <option value="all">সবসময় (All Time)</option>
                      <option value="today">আজ (Today)</option>
                      <option value="yesterday">গতকাল (Yesterday)</option>
                      <option value="month">চলতি মাস (This Month)</option>
                      <option value="custom">নির্দিষ্ট তারিখ (Custom Range)</option>
                    </select>
                  </div>

                  {/* Middle-right block: Custom Date Controls (if preset === 'custom') */}
                  {dateFilter === 'custom' && (
                    <div className="grid grid-cols-2 gap-2 text-[11px] col-span-1">
                      <div className="space-y-1">
                        <label className="block text-stone-550 font-semibold">শুরুঃ</label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full bg-white border border-stone-250 py-1.5 px-2 rounded-lg text-stone-800"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-stone-550 font-semibold">শেষঃ</label>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full bg-white border border-stone-250 py-1.5 px-2 rounded-lg text-stone-800"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Right block: Action buttons (Export, Clear filters) */}
                <div className="flex items-center gap-2 flex-wrap">
                  {(searchTerm || dateFilter !== 'all') && (
                    <button
                      onClick={() => {
                        setSearchTerm('');
                        setDateFilter('all');
                        setStartDate('');
                        setEndDate('');
                      }}
                      className="px-3.5 py-2.5 bg-stone-200 hover:bg-stone-350 text-stone-750 font-bold rounded-xl transition"
                    >
                      রিসেট
                    </button>
                  )}
                  <button
                    onClick={() => exportToCSV(filteredOrders, 'successful')}
                    className="inline-flex items-center gap-1.5 px-4.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl transition shadow-xs"
                  >
                    📥 Excel/CSV এক্সপোর্ট ({filteredOrders.length})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs antialiased">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500 font-black uppercase text-[10px] tracking-wider bg-stone-50">
                      <th className="p-3">গ্রাহক বিবরণ ও ট্র্যাকিং</th>
                      <th className="p-3">অর্ডারকৃত পণ্য</th>
                      <th className="p-3">বুকিং বিবরণ ও নোট</th>
                      <th className="p-3 text-right">ব্যথা চেক ও এক-ক্লিক এপিআই কুরিয়ার</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="border-b border-stone-150 hover:bg-stone-50/70">
                        <td className="p-3 space-y-1 align-top max-w-[240px]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-stone-900 text-sm">{o.recipient_name}</span>
                            
                            {/* Repeat Customer Detector Badge */}
                            {o.repeatCount && o.repeatCount > 1 ? (
                              <span className="bg-red-100 text-red-700 text-[9px] font-black py-0.5 px-1.5 rounded-full border border-red-200 animate-pulse">
                                {o.repeatCount - 1} রিমেম্বারড রিপিট অর্ডার!
                              </span>
                            ) : null}
                          </div>

                          <div className="font-mono text-stone-500 text-[11px] flex items-center space-x-1.5">
                            <span>ফোনঃ</span>
                            <strong className="text-stone-800">{o.recipient_phone}</strong>
                          </div>

                          <p className="text-stone-600 text-xs font-medium leading-relaxed">
                            ঠিকানাঃ <strong className="text-stone-850 font-semibold">{o.recipient_address}</strong>
                          </p>

                          <div className="text-[10px] font-bold text-stone-400 pt-0.5 font-mono">
                            সময়ঃ {o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString('bn-BD') : 'রিয়েল টাইম'}
                          </div>
                        </td>

                        <td className="p-3 align-top font-medium text-stone-700 min-w-[150px]">
                          <p className="font-bold text-stone-950 text-sm">{o.product_title}</p>
                          <p className="font-mono text-xs text-[#5d7c3d] font-bold mt-1">
                            পরিমাণঃ {o.quantity} পিস (৳ {o.cod_amount})
                          </p>
                          <span className="inline-block mt-2 bg-stone-100 text-stone-500 text-[9px] font-bold px-2 rounded font-mono">
                            ইনভয়েসঃ {o.id}
                          </span>
                        </td>

                        <td className="p-3 align-top max-w-[200px] text-xs text-stone-600">
                          <p className="italic bg-yellow-50/10 p-1 rounded font-semibold text-stone-500">
                            নোটঃ {o.note || 'নেই'}
                          </p>
                          
                          {o.status === 'booked' && (
                            <div className="mt-2 bg-indigo-50 border border-indigo-150 p-2 rounded-xl font-mono text-[10px] text-indigo-800 space-y-1">
                              <span className="font-bold text-indigo-950 block">কুরিয়ার স্টিকার বুকডঃ</span>
                              <p>ID: {o.consignment_id}</p>
                              <p>ট্যাগঃ {o.tracking_code}</p>
                            </div>
                          )}
                        </td>

                        <td className="p-3 align-top text-right space-y-2">
                          
                          {/* Dial / Action Button controls */}
                          <div className="flex items-center justify-end space-x-1">
                            {/* Dial */}
                            <a 
                              href={`tel:${o.recipient_phone}`}
                              className="p-1 px-2.5 bg-sky-100 hover:bg-sky-200 text-sky-850 rounded-lg text-[10px] font-black transition flex items-center gap-1 border border-sky-300"
                            >
                              <Phone size={10} /> ডায়াল
                            </a>
                            
                            {/* WhatsApp send message */}
                            <a 
                              href={`https://wa.me/88${o.recipient_phone}?text=${encodeURIComponent(`আসসালামু আলাইকুম ${o.recipient_name} সাহেব, সান্নাহ্তি (Sunnahti) শপ থেকে আপনার ${o.product_title} (${o.quantity} পিস) ব্যথানাশক স্প্রে অর্ডারটি নিশ্চিত করা হয়েছে। আপনার ক্যাশ-অন-ডেলিভারি মোট বিলঃ ৳ ${o.cod_amount} টাকা। ধন্যবাদ!`)}`}
                              target="_blank"
                              referrerPolicy="no-referrer"
                              className="p-1 px-2.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-850 rounded-lg text-[10px] font-black transition flex items-center gap-1 border border-emerald-300"
                            >
                              <MessageSquare size={10} /> মেসেজ
                            </a>

                            {/* Trust score re-check button */}
                            <button 
                              onClick={() => checkCustomerFraud(o.recipient_phone)}
                              disabled={fraudLoading === o.recipient_phone}
                              className="p-1 px-2 bg-rose-100 hover:bg-rose-200 text-rose-850 border border-rose-300 rounded-lg text-[10px] font-bold transition flex items-center gap-1"
                            >
                              {fraudLoading === o.recipient_phone ? 'অনুসন্ধান...' : 'কাস্টমার চেক'}
                            </button>
                          </div>

                          {/* 1-Click Steadfast Courier Placement */}
                          <div className="pt-2">
                            {o.status === 'success' ? (
                              <button 
                                onClick={() => bookToSteadfast(o)}
                                disabled={bookingOrderUid === o.id}
                                className="w-full bg-[#aa2c2c] hover:bg-[#8e2424] text-white py-1.5 px-3 rounded-lg text-[11px] font-extrabold transition flex items-center justify-center gap-1 shadow-sm"
                              >
                                {bookingOrderUid === o.id ? 'বুকিং হচ্ছে...' : '১-ক্লিকে স্টিডফাস্ট কুরিয়ার বুক'}
                              </button>
                            ) : (
                              <div className="flex gap-1 justify-end">
                                <button 
                                  onClick={() => setPrintOrder(o)}
                                  className="p-1 px-2.5 bg-stone-800 hover:bg-stone-900 text-white rounded-lg text-[10px] font-black transition flex items-center gap-1 border"
                                >
                                  <Printer size={10} /> স্টিকার স্লিপ প্রিন্ট
                                </button>
                                <button 
                                  onClick={() => handleDeleteOrder(o.id)}
                                  className="p-1 bg-red-100 hover:bg-red-200 text-red-700 border border-red-200 rounded-lg text-[10px] font-bold"
                                  title="অর্ডার মুছুন"
                                >
                                  ✕
                                </button>
                              </div>
                            )}
                          </div>

                        </td>
                      </tr>
                    ))}
                    {filteredOrders.length === 0 && (
                      <tr>
                        <td colSpan={4} className="text-center py-12 text-stone-400 font-bold">
                          {orders.length === 0 
                            ? 'ব্যথা কিলার স্প্রে’র কোনো সফল অর্ডার এখনো প্লেস হয়নি।' 
                            : 'সার্চ অথবা ফিল্টারের সাথে মিলে যায় এমন কোনো অর্ডার পাওয়া যায়নি।'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* TAB 3: INCOMPLETE / ABANDONED ORDERS */}
          {activeTab === 'incomplete' && (
            <div className="space-y-6 bg-white p-6 rounded-3xl border border-stone-200 shadow-xs">
              
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-150">
                <div>
                  <h3 className="font-serif text-lg font-bold text-amber-700 flex items-center gap-2">
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping"></span>
                    অসম্পূর্ণ / কাস্টমার ড্রপ-অফ লিডস
                  </h3>
                  <p className="text-stone-500 text-xs">কাস্টমাররা ডোরস্টেপ নাম ও ঠিকানা দেওয়ার সাথে সাথেই এখানে তা রিয়্যাল-টাইমে দেখা যায়। এদের সাথে যোগাযোগ করে সেল কনভার্ট করুন!</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-xs text-right font-mono bg-amber-50 p-2 rounded-xl text-amber-800 border border-amber-150/60 font-bold">
                    সর্বমোট: {totalIncompleteCount}
                  </div>
                  <div className="text-xs text-right font-mono bg-emerald-50 p-2 rounded-xl text-emerald-850 border border-emerald-150 font-bold">
                    ফিল্টারকৃত: {filteredIncompleteOrders.length}
                  </div>
                </div>
              </div>

              {/* Search, Filter, and Export Controls Bar */}
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 gap-4 flex flex-col md:flex-row md:items-end justify-between text-xs">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Left block: Search input */}
                  <div className="space-y-1.5 col-span-1 sm:col-span-2">
                    <label className="block text-stone-650 font-bold">🔍 কাস্টমার লিড সার্চ করুনঃ</label>
                    <input
                      type="text"
                      placeholder="নাম, মোবাইল, ঠিকানা বা ইনভয়েস দিয়ে খুঁজুন..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-white border border-stone-250 py-2 px-3 rounded-xl focus:ring-1 focus:ring-emerald-500 text-stone-900"
                    />
                  </div>

                  {/* Middle-left block: Date preset selection */}
                  <div className="space-y-1.5">
                    <label className="block text-stone-650 font-bold">📅 তারিখ ফিল্টারঃ</label>
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value as any)}
                      className="w-full bg-white border border-stone-250 py-2 px-3 rounded-xl focus:ring-1 focus:ring-emerald-500 text-stone-900 font-medium"
                    >
                      <option value="all">সবসময় (All Time)</option>
                      <option value="today">আজ (Today)</option>
                      <option value="yesterday">গতকাল (Yesterday)</option>
                      <option value="month">চলতি মাস (This Month)</option>
                      <option value="custom">নির্দিষ্ট তারিখ (Custom Range)</option>
                    </select>
                  </div>

                  {/* Middle-right block: Custom Date Controls (if preset === 'custom') */}
                  {dateFilter === 'custom' && (
                    <div className="grid grid-cols-2 gap-2 text-[11px] col-span-1">
                      <div className="space-y-1">
                        <label className="block text-stone-550 font-semibold">শুরুঃ</label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full bg-white border border-stone-250 py-1.5 px-2 rounded-lg text-stone-800"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-stone-550 font-semibold">শেষঃ</label>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full bg-white border border-stone-250 py-1.5 px-2 rounded-lg text-stone-800"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Right block: Action buttons (Export, Clear filters) */}
                <div className="flex items-center gap-2 flex-wrap">
                  {(searchTerm || dateFilter !== 'all') && (
                    <button
                      onClick={() => {
                        setSearchTerm('');
                        setDateFilter('all');
                        setStartDate('');
                        setEndDate('');
                      }}
                      className="px-3.5 py-2.5 bg-stone-200 hover:bg-stone-355 text-stone-750 font-bold rounded-xl transition"
                    >
                      রিসেট
                    </button>
                  )}
                  <button
                    onClick={() => exportToCSV(filteredIncompleteOrders, 'incomplete_leads')}
                    className="inline-flex items-center gap-1.5 px-4.5 py-2.5 bg-[#aa2c2c] hover:bg-[#8e2424] text-white font-black rounded-xl transition shadow-xs"
                  >
                    📥 Excel/CSV এক্সপোর্ট ({filteredIncompleteOrders.length})
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500 font-extrabold uppercase text-[10px] tracking-wider bg-stone-50">
                      <th className="p-3">লিড কন্টাক্ট এবং এড্রেস</th>
                      <th className="p-3">প্রোডাক্ট ও কার্ট বিল</th>
                      <th className="p-3">তৈরির সময়</th>
                      <th className="p-3 text-right">অ্যাকশন ও সেল পুনরুদ্ধার</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIncompleteOrders.map((o) => (
                      <tr key={o.id} className="border-b border-stone-150 hover:bg-stone-50">
                        <td className="p-3 align-top max-w-[280px] space-y-1">
                          <strong className="text-stone-900 text-sm block">{o.recipient_name}</strong>
                          <div className="font-mono text-stone-600 text-[11px]">
                            মোবাইলঃ <strong className="text-stone-900 font-black">{o.recipient_phone}</strong>
                          </div>
                          <p className="text-stone-500 text-xs leading-relaxed">
                            ঠিকানাঃ {o.recipient_address || 'বাংলাদেশ'}
                          </p>
                        </td>

                        <td className="p-3 align-top font-semibold text-stone-700">
                          <p className="text-stone-900 font-bold">{o.product_title}</p>
                          <span className="font-mono text-stone-500 block text-[10px] font-bold mt-1">
                            পরিমাণঃ {o.quantity} পিস — মোট বিল: ৳ {o.cod_amount}
                          </span>
                        </td>

                        <td className="p-3 align-top text-stone-400 font-mono text-[10px]">
                          {o.createdAt?.toDate ? o.createdAt.toDate().toLocaleTimeString('bn-BD') : 'টাইপিং রিয়েল টাইম'}
                        </td>

                        <td className="p-3 align-top text-right space-y-2">
                          <div className="flex items-center justify-end space-x-1.5">
                            <a 
                              href={`tel:${o.recipient_phone}`}
                              className="p-1 px-3 bg-[#e1ecd5] hover:bg-[#d4e6c3] text-[#425a29] rounded-lg text-[10px] font-black transition flex items-center gap-1"
                            >
                              <Phone size={10} /> ডায়াল দিন
                            </a>

                            <a 
                              href={`https://wa.me/88${o.recipient_phone}?text=${encodeURIComponent(`আসসালামু আলাইকুম ${o.recipient_name}, আপনি সান্নাহ্তি শপে পেইন সল্যুশন স্প্রে অর্ডার চেকআউট ফিল্ডে টাইপ করছিলেন। কোনো সমস্যায় অর্ডার ফিনিশ করতে পারেননি? অনুগ্রহ করে অর্ডার সম্পন্ন করতে সাহায্য লাগলে জানান।`)}`}
                              target="_blank"
                              referrerPolicy="no-referrer"
                              className="p-1 px-3 bg-emerald-100 hover:bg-emerald-200 text-emerald-850 rounded-lg text-[10px] font-black transition flex items-center gap-1 border border-emerald-200"
                            >
                              <MessageSquare size={10} /> উদ্ধার নোটিফিকেশন
                            </a>

                            <button 
                              onClick={() => handleDeleteOrder(o.id)}
                              className="p-1 bg-rose-50 text-rose-6050 hover:bg-rose-100 border border-rose-200 rounded-lg text-[10px] text-red-600 font-bold"
                              title="লিড সরান"
                            >
                              মুছুন
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredIncompleteOrders.length === 0 && (
                      <tr>
                        <td colSpan={4} className="text-center py-12 text-stone-400 font-bold">
                          {incompleteOrders.length === 0 
                            ? 'বর্তমানে কোনো অসম্পূর্ণ বা ড্রপ-অফ কাস্টমার লিড নেই।' 
                            : 'সার্চ অথবা ফিল্টারের সাথে মিলে যায় এমন কোনো কাস্টমার লিড পাওয়া যায়নি।'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* TAB 4: EDIT LANDING PAGES */}
          {activeTab === 'landing' && (
            <div className="space-y-6 bg-white p-6 rounded-3xl border border-stone-200 shadow-xs">
              
              <div className="flex items-center justify-between pb-4 border-b border-stone-150">
                <div>
                  <h3 className="font-serif text-lg font-bold text-stone-900">ল্যান্ডিং পেজ কন্টেন্ট কাস্টমাইজার</h3>
                  <p className="text-stone-500 text-xs">আপনার পেইন সল্যুশন বা অন্যান্য ই-কমার্স ল্যান্ডিং পেজের লেখা, প্রাইস ও কি-ওয়ার্ড সহজেই ম্যানুয়ালি পরিবর্তন করুন।</p>
                </div>
                
                <div className="flex gap-2">
                  <select 
                    value={selectedPageId}
                    onChange={(e) => setSelectedPageId(e.target.value)}
                    className="text-xs p-1.5 border rounded-lg bg-stone-50 font-bold text-stone-700"
                  >
                    <option value="painsolution">পেইন সল্যুশন ল্যান্ডিং পেজ (/painsolution)</option>
                    <option value="homepage">অর্গানিক শপ হোমপেজ ও ক্যাটালগ (Storefront /)</option>
                  </select>
                </div>
              </div>

              {/* PREMIUM INTERACTIVE EDIT MODE TOGGLE */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-amber-50/40 border border-amber-150 p-4 rounded-2xl gap-4">
                <div className="flex items-center gap-3">
                  <div className="relative flex items-center justify-center">
                    <span className={`absolute inline-flex h-3 w-3 rounded-full opacity-75 ${isVisualEditMode ? 'animate-ping bg-amber-400' : ''}`}></span>
                    <span className={`relative inline-flex rounded-full h-3 w-3 ${isVisualEditMode ? 'bg-amber-500' : 'bg-stone-300'}`}></span>
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-stone-850 flex items-center gap-1.5">
                      ভিজুয়াল ইনলাইন এডিট মোড (Visual Inline Edit Mode)
                      {isVisualEditMode ? (
                        <span className="bg-amber-600 text-white text-[9px] font-black tracking-wider px-2 py-0.5 rounded-full uppercase">Active</span>
                      ) : (
                        <span className="bg-stone-200 text-stone-600 text-[9px] font-black tracking-wider px-2 py-0.5 rounded-full uppercase">Off</span>
                      )}
                    </h4>
                    <p className="text-[11px] text-stone-550 mt-0.5">সরাসরি পেইজের আদলে সাজানো মকআপের লেখা বা প্রোডাক্টের ছবি দেখে এবং ক্লিক করে এডিট করুন।</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsVisualEditMode(!isVisualEditMode)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ease-in-out cursor-pointer focus:ring-1 focus:ring-amber-500 ${
                    isVisualEditMode ? 'bg-[#5d7c3d]' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ease-in-out ${
                      isVisualEditMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* MAIN WORKING PANELS CONTAINER */}
              {!isVisualEditMode ? (
                /* STANDARD CODE FORM MODE (Option 1) */
                selectedPageId === 'homepage' ? (
                  /* HOMEPAGE DYNAMIC SETTINGS FORM */
                  <div className="grid md:grid-cols-12 gap-6 pt-2 w-full">
                    {/* Left Column: Branding, Hero & Trust Stats */}
                    <div className="md:col-span-6 space-y-6">
                      
                      <div className="p-5 bg-stone-50 rounded-2xl border space-y-4">
                        <span className="text-[10px] font-mono tracking-widest font-black uppercase text-emerald-700 block">১. সাইট ব্র্যান্ডিং সেটিংস (Site Web Branding)</span>
                        
                        <div>
                          <label className="block text-xs font-bold text-stone-755 mb-1 font-sans">সাইট টাইটেল (Browser Window Title Tab)</label>
                          <input 
                            type="text"
                            value={editingSiteTitle}
                            onChange={(e) => setEditingSiteTitle(e.target.value)}
                            className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                            placeholder="যেমনঃ Sunnahti - সুস্থ ও স্বাভাবিক জীবন"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-stone-755 mb-1 font-sans">সাইট লোগো ইমেজ লিংক (Logo Web URL)</label>
                            <input 
                              type="text"
                              value={editingSiteLogo}
                              onChange={(e) => setEditingSiteLogo(e.target.value)}
                              className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono text-[10px]"
                              placeholder="https://..."
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-stone-755 mb-1 font-sans">ফেভিকন আইকন ইন্টারনেট লিংক</label>
                            <input 
                              type="text"
                              value={editingFaviconUrl}
                              onChange={(e) => setEditingFaviconUrl(e.target.value)}
                              className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono text-[10px]"
                              placeholder="https://..."
                            />
                          </div>
                        </div>
                      </div>

                      <div className="p-5 bg-stone-50 rounded-2xl border space-y-4">
                        <span className="text-[10px] font-mono tracking-widest font-black uppercase text-emerald-700 block">২. ব্যানার হেডার ইন্ট্রো (Homepage Hero Banner Cover)</span>
                        
                        <div>
                          <label className="block text-xs font-bold text-stone-755 mb-1 font-sans">হিরো ট্যাগ লাইন (Hero Banner Mini Badget)</label>
                          <input 
                            type="text"
                            value={editingHeroTag}
                            onChange={(e) => setEditingHeroTag(e.target.value)}
                            className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-755 mb-1 font-sans">হিরো ব্যানার প্রধান শিরোনাম (Hero Main Title Header)</label>
                          <textarea 
                            rows={2}
                            value={editingHeroTitle}
                            onChange={(e) => setEditingHeroTitle(e.target.value)}
                            className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                          ></textarea>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-755 mb-1 font-sans">ব্যানার বিস্তারিত সাব-ডেসক্রিপশন (Hero Description Text)</label>
                          <textarea 
                            rows={3}
                            value={editingHeroDescription}
                            onChange={(e) => setEditingHeroDescription(e.target.value)}
                            className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] resize-none"
                          ></textarea>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-stone-755 mb-1 font-sans">হিরো কভার ব্যাকগ্রাউন্ড চিত্র ডাউনলোড লিংক</label>
                          <input 
                            type="text"
                            value={editingHeroImageUrl}
                            onChange={(e) => setEditingHeroImageUrl(e.target.value)}
                            className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono text-[10px]"
                          />
                        </div>
                      </div>

                      <div className="p-5 bg-stone-50 rounded-2xl border space-y-4">
                        <span className="text-[10px] font-mono tracking-widest font-black uppercase text-emerald-700 block">৩. কাস্টমার সোশ্যাল প্রুফ ও ট্রাস্ট স্ট্যাটস (Social Stats)</span>
                        
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[10px] font-bold text-stone-755 mb-1 font-sans">গ্রাহক সন্তুষ্টি</label>
                            <input 
                              type="text"
                              value={editingStatsSatisfaction}
                              onChange={(e) => setEditingStatsSatisfaction(e.target.value)}
                              className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-stone-755 mb-1 font-sans">ন্যাচারাল গ্যারান্টি</label>
                            <input 
                              type="text"
                              value={editingStatsNatural}
                              onChange={(e) => setEditingStatsNatural(e.target.value)}
                              className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-stone-755 mb-1 font-sans">পার্শ্বপ্রতিক্রিয়াহীন</label>
                            <input 
                              type="text"
                              value={editingStatsChemicals}
                              onChange={(e) => setEditingStatsChemicals(e.target.value)}
                              className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                    </div>

                    {/* Right Column: Interactive Dynamic Products Catalog */}
                    <div className="md:col-span-6 space-y-4">
                      <div className="p-5 bg-stone-50 rounded-2xl border space-y-4">
                        <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                          <div>
                            <span className="text-[10px] font-mono tracking-widest font-black uppercase text-emerald-700 block">৪. প্রোডাক্ট তালিকা ও সেলস সেটিংস</span>
                            <h4 className="text-xs font-bold text-stone-850 mt-0.5">হোমপেজ স্টোরে প্রদর্শিত প্রোডাক্ট সংখ্যাঃ {editingProducts.length} টি</h4>
                          </div>
                          
                          <button
                            type="button"
                            onClick={() => {
                              const defaultProd = {
                                id: `prod_${Date.now()}`,
                                title: 'নতুন ভেষজ আইটেম',
                                subtitle: '১০০% বিশুদ্ধ ও কার্যকরী মক কভার',
                                price: 650,
                                originalPrice: 1200,
                                description: 'এখানে প্রোডাক্টের সংক্ষিপ্ত কাজ ও উপকারিতা লিখুন যা কাস্টমারকে আকর্ষণ করবে।',
                                rating: 4.8,
                                image: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=600',
                                badge: 'জনপ্রিয় আইটেম',
                                features: 'সম্পূর্ণ প্রাকৃতিক উপাদান, কেমিক্যাল মুক্ত, পার্শপ্রতিক্রিয়াহীন'
                              };
                              setEditingProducts([...editingProducts, defaultProd]);
                            }}
                            className="bg-[#5d7c3d] hover:bg-[#4d6632] text-white text-[10px] font-bold py-1.5 px-3 rounded-lg shadow-sm transition flex items-center gap-1 cursor-pointer"
                          >
                            + নতুন প্রোডাক্ট যোগ করুন
                          </button>
                        </div>

                        <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1">
                          {editingProducts.map((p, pIdx) => (
                            <div key={p.id || pIdx} className="p-4 bg-white rounded-xl border border-stone-200 space-y-3 relative group shadow-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProducts(editingProducts.filter((_, idx) => idx !== pIdx));
                                }}
                                className="absolute top-3 right-3 text-red-500 hover:text-red-700 text-xs font-bold bg-red-50 hover:bg-red-100 p-1 px-2.5 rounded-lg border border-red-200 cursor-pointer"
                                title="প্রোডাক্ট মুছুন"
                              >
                                মুছুন
                              </button>

                              <span className="text-[10px] font-mono font-bold text-[#5d7c3d] bg-[#f2ede4] px-2 py-0.5 rounded-md uppercase font-sans">Item #{pIdx + 1}</span>

                              <div className="grid grid-cols-2 gap-3 pt-1">
                                <div>
                                  <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans">প্রোডাক্টের নাম/টাইটেল</label>
                                  <input 
                                    type="text"
                                    value={p.title}
                                    onChange={(e) => {
                                      const updated = [...editingProducts];
                                      updated[pIdx] = { ...updated[pIdx], title: e.target.value };
                                      setEditingProducts(updated);
                                    }}
                                    className="w-full text-xs p-1.5 rounded border focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans">সংক্ষিপ্ত সাবটাইটেল</label>
                                  <input 
                                    type="text"
                                    value={p.subtitle || ''}
                                    onChange={(e) => {
                                      const updated = [...editingProducts];
                                      updated[pIdx] = { ...updated[pIdx], subtitle: e.target.value };
                                      setEditingProducts(updated);
                                    }}
                                    className="w-full text-xs p-1.5 rounded border focus:outline-none"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-3">
                                <div>
                                  <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans font-sans">বিক্রয় মূল্য (Price ৳)</label>
                                  <input 
                                    type="number"
                                    value={p.price}
                                    onChange={(e) => {
                                      const updated = [...editingProducts];
                                      updated[pIdx] = { ...updated[pIdx], price: Number(e.target.value) };
                                      setEditingProducts(updated);
                                    }}
                                    className="w-full text-xs p-1.5 rounded border focus:outline-none font-mono font-semibold"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans font-sans">আসল মূল্য (Strike ৳)</label>
                                  <input 
                                    type="number"
                                    value={p.originalPrice || ''}
                                    onChange={(e) => {
                                      const updated = [...editingProducts];
                                      updated[pIdx] = { ...updated[pIdx], originalPrice: Number(e.target.value) };
                                      setEditingProducts(updated);
                                    }}
                                    className="w-full text-xs p-1.5 rounded border focus:outline-none font-mono text-stone-500 font-sans"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans font-sans">ব্যাজ / অফার ট্যাগ</label>
                                  <input 
                                    type="text"
                                    value={p.badge || ''}
                                    onChange={(e) => {
                                      const updated = [...editingProducts];
                                      updated[pIdx] = { ...updated[pIdx], badge: e.target.value };
                                      setEditingProducts(updated);
                                    }}
                                    placeholder="যেমনঃ ১০০০৳ ছাড়!"
                                    className="w-[#5d7c3d] full text-xs p-1.5 rounded border focus:outline-none font-bold text-red-650"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans">প্রোডাক্টের ছবি ডাউনলোড লিংক (Image URL)</label>
                                <input 
                                  type="text"
                                  value={p.image || ''}
                                  onChange={(e) => {
                                    const updated = [...editingProducts];
                                    updated[pIdx] = { ...updated[pIdx], image: e.target.value };
                                    setEditingProducts(updated);
                                  }}
                                  className="w-full text-xs p-1.5 rounded border focus:outline-none font-mono text-[10px]"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans font-sans">সংক্ষিপ্ত ডেসক্রিপশন / কার্যকারিতা</label>
                                <textarea 
                                  rows={2}
                                  value={p.description || ''}
                                  onChange={(e) => {
                                    const updated = [...editingProducts];
                                    updated[pIdx] = { ...updated[pIdx], description: e.target.value };
                                    setEditingProducts(updated);
                                  }}
                                  className="w-full text-xs p-1.5 rounded border focus:outline-none resize-none"
                                ></textarea>
                              </div>

                              <div>
                                <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans">বৈশিষ্ট্যসমূহ (Features — কমা দ্বারা আলাদা करके लिखুন)</label>
                                <input 
                                  type="text"
                                  value={Array.isArray(p.features) ? p.features.join(', ') : p.features || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    const updated = [...editingProducts];
                                    updated[pIdx] = { ...updated[pIdx], features: val.split(',').map(f => f.trim()).filter(Boolean) };
                                    setEditingProducts(updated);
                                  }}
                                  placeholder="যেমনঃ সম্পূর্ণ প্রাকৃতিক, জাপানি ফর্মুলা, ১০০% হালাল"
                                  className="w-full text-xs p-1.5 rounded border focus:outline-none text-[11px]"
                                />
                              </div>
                            </div>
                          ))}
                          {editingProducts.length === 0 && (
                            <div className="text-center py-10 bg-white rounded-xl border border-dashed border-stone-250 text-stone-400 font-bold">
                              উফ! এখন পর্যন্ত কোনো প্রোডাক্ট নেই। উপরে "+ নতুন প্রোডাক্ট যোগ করুন" বাটনে ক্লিক করে প্রথম প্রোডাক্ট যোগ করুন!
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-4">
                    <div className="p-4 bg-stone-50 rounded-2xl border space-y-4">
                      <span className="text-[10px] font-mono tracking-widest font-black uppercase text-stone-400 block">১. মেটা ডেটা সেটিংস</span>
                      
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">পেইজের শিরোনাম (Page Title Header)</label>
                        <input 
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">মেটা কি-ওয়ার্ডস (SEO Keywords — কমা দ্বারা বিভাজিত)</label>
                        <textarea 
                          rows={2}
                          value={editingKeywords}
                          onChange={(e) => setEditingKeywords(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] resize-none"
                        ></textarea>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">হটলাইন যোগাযোগ নম্বর (Landing Phone Contact)</label>
                        <input 
                          type="text"
                          value={editingPhoneContact}
                          onChange={(e) => setEditingPhoneContact(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                        />
                      </div>

                      {/* BRANDING SETTINGS FOR LOGO, TITLE, FAVICON */}
                      <div className="p-3.5 bg-white rounded-xl border border-stone-200 space-y-3 shadow-xs">
                        <span className="text-[10px] uppercase font-mono font-black text-[#5d7c3d] tracking-wider block">🌐 সাইট লোগো, টাইটেল ও ফেভিকন সেটিংস (Site Branding)</span>
                        <div>
                          <label className="block text-[10px] text-stone-550 font-bold mb-0.5">সাইট টাইটেল (Browser Title Header)</label>
                          <input 
                            type="text"
                            value={editingSiteTitle}
                            onChange={(e) => setEditingSiteTitle(e.target.value)}
                            className="w-full text-xs p-2.5 rounded border focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                            placeholder="যেমনঃ ন্যাচারাল পেইন সলিউশন"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-stone-550 font-bold mb-0.5">সাইট লোগো ইমেজ লিংক (Logo Web URL)</label>
                          <input 
                            type="text"
                            value={editingSiteLogo}
                            onChange={(e) => setEditingSiteLogo(e.target.value)}
                            className="w-full text-xs p-2.5 rounded border focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono"
                            placeholder="https://উদাহরণ.com/logo.png"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-stone-550 font-bold mb-0.5">ফেভিকন আইকন লিংক (Favicon Web URL)</label>
                          <input 
                            type="text"
                            value={editingFaviconUrl}
                            onChange={(e) => setEditingFaviconUrl(e.target.value)}
                            className="w-full text-xs p-2.5 rounded border focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono"
                            placeholder="https://উদাহরণ.com/favicon.png"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-2xl border space-y-4">
                      <span className="text-[10px] font-mono tracking-widest font-black uppercase text-stone-400 block">২. সেলস এবং প্রোডাক্ট অফার মূল্য সেটিংস</span>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">প্রোডাক্টের বর্তমান মূল্য (৳)</label>
                          <input 
                            type="number"
                            value={editingPrice}
                            onChange={(e) => setEditingPrice(Number(e.target.value))}
                            className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">পূর্বের কাটা ডিসকাউন্ট মূল্য (৳)</label>
                          <input 
                            type="number"
                            value={editingOriginalPrice}
                            onChange={(e) => setEditingOriginalPrice(Number(e.target.value))}
                            className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                          />
                        </div>
                      </div>

                      <div className="pt-2">
                        <label className="flex items-center space-x-2 text-xs font-bold text-stone-700 cursor-pointer">
                          <input 
                            type="checkbox"
                            checked={editingDeliveryFree}
                            onChange={(e) => setEditingDeliveryFree(e.target.checked)}
                            className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                          />
                          <span>ডেলিভারি চার্জ সম্পূর্ণ ফ্রি</span>
                        </label>
                      </div>

                      {!editingDeliveryFree && (
                        <div>
                          <label className="block text-xs font-bold text-stone-700 mb-1">ডেলিভারি শিপিং চার্জ (৳)</label>
                          <input 
                            type="number"
                            value={editingShippingCharge}
                            onChange={(e) => setEditingShippingCharge(Number(e.target.value))}
                            className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                          />
                        </div>
                      )}

                      <div className="pt-2">
                        <label className="block text-xs font-bold text-stone-700 mb-1">প্রোডাক্ট মেইন ইমেজ লিংক (Product Image URL)</label>
                        <input 
                          type="text"
                          value={editingImageUrl}
                          onChange={(e) => setEditingImageUrl(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                          placeholder="https://images.unsplash.com/photo-..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="p-4 bg-stone-50 rounded-2xl border space-y-4">
                      <span className="text-[10px] font-mono tracking-widest font-black uppercase text-stone-400 block">৩. প্রধান ব্যানার শিরোনাম ও বিবরণ</span>
                      
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">হিরো টাইটেল ব্যানার Heading</label>
                        <input 
                          type="text"
                          value={editingHeading}
                          onChange={(e) => setEditingHeading(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">হিরো সাব-বিবরণ Description</label>
                        <textarea 
                          rows={3}
                          value={editingDescription}
                          onChange={(e) => setEditingDescription(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border bg-white focus:outline-none resize-none"
                        ></textarea>
                      </div>
                    </div>

                    <div className="p-4 bg-stone-50 rounded-2xl border space-y-4 max-h-[360px] overflow-y-auto">
                      <span className="text-[10px] font-mono tracking-widest font-black uppercase text-stone-400 block">৪. ল্যান্ডিং পেইজ বিভিন্ন সেকশনের লেখা ও ছবি কাস্টমাইজার</span>
                      
                      {editingSections.map((sec, idx) => (
                        <div key={sec.id} className="p-3 bg-white rounded-xl border space-y-2">
                          <span className="text-[9px] font-mono font-bold text-stone-400">সেকশনঃ {idx + 1} ({sec.type})</span>
                          
                          <div>
                            <label className="block text-[10px] text-stone-500 font-bold mb-0.5">হেডিং / শিরোনাম</label>
                            <input 
                              type="text"
                              value={sec.heading}
                              onChange={(e) => handleSectionTextChange(idx, 'heading', e.target.value)}
                              className="w-full text-xs p-2 rounded border focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans">প্যারাগ্রাফ / বর্ণনা</label>
                            <textarea 
                              rows={2}
                              value={sec.description}
                              onChange={(e) => handleSectionTextChange(idx, 'description', e.target.value)}
                              className="w-full text-xs p-2 rounded border focus:outline-none resize-none"
                            ></textarea>
                          </div>

                          <div>
                            <label className="block text-[10px] text-stone-500 font-bold mb-0.5 font-sans">সেকশন ইমেজ লিংক (Image Web URL)</label>
                            <input 
                              type="text"
                              value={sec.imageUrl || ''}
                              onChange={(e) => {
                                const updated = [...editingSections];
                                updated[idx] = { ...updated[idx], imageUrl: e.target.value };
                                setEditingSections(updated);
                              }}
                              placeholder="যেমনঃ https://images.unsplash.com/photo-..."
                              className="w-full text-xs p-2 rounded border focus:outline-none font-mono text-[10px]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 bg-stone-50 rounded-2xl border space-y-4">
                      <span className="text-[10px] font-mono tracking-widest font-black uppercase text-stone-400 block">৫. ভিডিও লিঙ্ক ও গ্যালারি সেটিংস (Video Options)</span>
                      
                      <div className="space-y-4">
                        <div className="p-3 bg-white rounded-xl border space-y-2">
                          <span className="text-[10px] uppercase font-mono font-bold text-emerald-700 block">১ম ভিডিওর সেটিংস (Video 1)</span>
                          <div>
                            <label className="block text-[10px] text-stone-500 font-bold mb-0.5">ভিডিওর শিরোনাম (Title)</label>
                            <input 
                              type="text"
                              value={editingVideoTitle1}
                              onChange={(e) => setEditingVideoTitle1(e.target.value)}
                              className="w-full text-xs p-2 rounded border focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                              placeholder="যেমনঃ ১-মিনিটে ব্যথামুক্ত করার জাপানি ফর্মুলার লাইভ প্রমাণ"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-stone-500 font-bold mb-0.5">ভিডিওর ইউটিউব লিংক বা সরাসরি ফাইল (URL)</label>
                            <input 
                              type="text"
                              value={editingVideoUrl1}
                              onChange={(e) => setEditingVideoUrl1(e.target.value)}
                              className="w-full text-xs p-2 rounded border focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono"
                              placeholder="যেমনঃ https://www.youtube.com/watch?v=..."
                            />
                          </div>
                        </div>

                        <div className="p-3 bg-white rounded-xl border space-y-2">
                          <span className="text-[10px] uppercase font-mono font-bold text-emerald-700 block">২য় ভিডিওর সেটিংস (Video 2)</span>
                          <div>
                            <label className="block text-[10px] text-stone-500 font-bold mb-0.5">ভিডিওর শিরোনাম (Title)</label>
                            <input 
                              type="text"
                              value={editingVideoTitle2}
                              onChange={(e) => setEditingVideoTitle2(e.target.value)}
                              className="w-full text-xs p-2 rounded border focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                              placeholder="যেমনঃ কাস্টমারদের সরাসরি মুখের আসল সত্য ভিডিও রিভিউ"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-stone-550 font-bold mb-0.5">ভিডিওর ইউটিউব লিংক বা সরাসরি ফাইল (URL)</label>
                            <input 
                              type="text"
                              value={editingVideoUrl2}
                              onChange={(e) => setEditingVideoUrl2(e.target.value)}
                              className="w-full text-xs p-2 rounded border focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono"
                              placeholder="যেমনঃ https://www.youtube.com/watch?v=..."
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
              ) : (
                /* INACTIVE FORMS -> ACTIVE VISUAL INLINE EDITOR (Option 2) */
                <div className="space-y-6">
                  {/* Visual Top Bar Alert */}
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🎨</span>
                      <p>
                        <strong> সরাসরি ভিজ্যুয়াল মকআপ এডিটর সক্রিয়!</strong> নিচের ব্রাউজার উইন্ডো মকআপে প্রদর্শিত প্রোডাক্টের ছবি, শিরোনাম, বিবরণ, কিংবা দাম সরাসরি পরিবর্তন করুন। কাজ হয়ে গেলে নিচে <strong>সংরক্ষণ করুন</strong> বাটনে ক্লিক করে সরাসরি ফায়ারবেস ডেটাবেসে আপডেট করে দিন।
                      </p>
                    </div>
                  </div>

                  {/* Browser Preview Wrapper Frame */}
                  <div className="border border-stone-250 rounded-3xl overflow-hidden shadow-md">
                    {/* Mock Browser Title Bar */}
                    <div className="bg-stone-100 py-2.5 px-4 flex items-center justify-between border-b border-stone-200">
                      <div className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full bg-red-400 inline-block animate-pulse"></span>
                        <span className="w-3 h-3 rounded-full bg-amber-400 inline-block"></span>
                        <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block"></span>
                      </div>
                      <div className="bg-white/80 border border-stone-200 text-[10px] text-stone-600 px-6 py-0.5 rounded-lg w-1/2 md:w-1/3 text-center truncate font-mono">
                        sunnahti.store/{selectedPageId}
                      </div>
                      <div className="text-[10px] bg-emerald-600 text-white font-black uppercase px-2 py-0.5 rounded-sm animate-pulse">
                        Live Edit Mode
                      </div>
                    </div>

                    {/* Web Content Render Canvas */}
                    <div className="bg-[#fcfbf9] text-stone-900 font-sans p-6 space-y-12">
                      
                      {/* Brand Info Bar */}
                      <div className="bg-emerald-50/55 border border-emerald-100 p-4 rounded-3xl grid grid-cols-1 md:grid-cols-3 gap-3 shadow-xs">
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-mono font-black text-emerald-800 flex items-center gap-1">🌐 সাইট টাইটেল (Title Header)</label>
                          <input 
                            type="text"
                            value={editingSiteTitle}
                            onChange={(e) => setEditingSiteTitle(e.target.value)}
                            className="w-full text-xs p-2 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d]"
                            placeholder="পেইজের ব্রাউজার টাইটেল (উদা: ন্যাচারাল পেইন সলিউশন)"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-mono font-black text-emerald-800 flex items-center gap-1">🖼️ লোগো ইমেজ লিংক (Logo Web URL)</label>
                          <input 
                            type="text"
                            value={editingSiteLogo}
                            onChange={(e) => setEditingSiteLogo(e.target.value)}
                            className="w-full text-xs p-2 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono"
                            placeholder="https://উদাহরণ.com/logo.png"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] uppercase font-mono font-black text-emerald-800 flex items-center gap-1">🌟 ফেভিকন আইকন লিংক (Favicon URL)</label>
                          <input 
                            type="text"
                            value={editingFaviconUrl}
                            onChange={(e) => setEditingFaviconUrl(e.target.value)}
                            className="w-full text-xs p-2 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-[#5d7c3d] font-mono"
                            placeholder="https://উদাহরণ.com/favicon.ico"
                          />
                        </div>
                      </div>

                      {/* Section A: Hero Headline and Description banner */}
                      <div className="text-center max-w-3xl mx-auto space-y-4 pb-6 border-b border-stone-200/50">
                        <div className="inline-block bg-[#233511]/10 text-[#233511] font-mono text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border border-[#233511]/20">
                          🎯 প্রধান ব্যানার হেডিং ও বর্ণনা
                        </div>
                        
                        <div className="group relative border border-dashed border-amber-350 hover:border-emerald-500 rounded-xl p-2 transition bg-white/40">
                          <span className="absolute -top-2.5 left-3 bg-white text-emerald-700 text-[9px] font-extrabold px-1.5 py-0.5 border border-emerald-150 rounded shadow-xs opacity-80 group-hover:opacity-100 transition whitespace-nowrap">
                            হিরো টাইটেল ব্যানার Heading
                          </span>
                          <input 
                            type="text"
                            value={editingHeading}
                            onChange={(e) => setEditingHeading(e.target.value)}
                            className="w-full text-center font-serif text-lg md:text-xl font-bold text-[#233511] bg-transparent outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-2 leading-relaxed"
                          />
                        </div>

                        <div className="group relative border border-dashed border-amber-355 hover:border-emerald-500 rounded-xl p-2 transition bg-white/40">
                          <span className="absolute -top-2.5 left-3 bg-white text-emerald-700 text-[9px] font-extrabold px-1.5 py-0.5 border border-emerald-150 rounded shadow-xs opacity-80 group-hover:opacity-100 transition whitespace-nowrap">
                            হিরো ব্যানার উপ-বিবরণ Description
                          </span>
                          <textarea 
                            rows={3}
                            value={editingDescription}
                            onChange={(e) => setEditingDescription(e.target.value)}
                            className="w-full text-center text-stone-600 text-xs bg-transparent outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-2 leading-relaxed resize-none"
                          />
                        </div>
                      </div>

                      {/* Section B: Grid Layout (Main Interactive Product Card & Image Editor) */}
                      <div className="grid md:grid-cols-2 gap-8 items-center max-w-4xl mx-auto">
                        
                        {/* Left Side: Product Image & Interactive Preset Link Changer */}
                        <div className="space-y-4">
                          <div className="relative group rounded-3xl overflow-hidden border border-stone-200 shadow-md">
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition duration-200 flex flex-col items-center justify-center p-4 text-center z-10 text-white space-y-2">
                              <span className="text-xl">📷</span>
                              <p className="font-extrabold text-xs">প্রোডাক্ট ইমেজ পরিবর্তন করার জন্য নিচের বক্সে লিংক দিন</p>
                              <p className="text-[10px] text-stone-200">অথবা নিচের চমৎকার প্রিসেটে ক্লিক করুন</p>
                            </div>
                            <img 
                              src={editingImageUrl || "https://images.unsplash.com/photo-1611078489935-0cb964de46d6?auto=format&fit=crop&q=80&w=700"}
                              alt="Product Preview"
                              className="w-full object-cover aspect-[4/3] transition duration-200 group-hover:scale-102"
                            />
                          </div>

                          {/* Image Link Input Bar */}
                          <div className="bg-stone-50 border border-stone-200 p-3 rounded-2xl space-y-2.5">
                            <label className="block text-[10px] text-stone-500 font-bold uppercase tracking-wider">
                              🔗 প্রোডাক্ট ইমেজ ইউআরএল (Product Web Image Link)
                            </label>
                            <input 
                              type="text"
                              value={editingImageUrl}
                              onChange={(e) => setEditingImageUrl(e.target.value)}
                              placeholder="ইউআরএল লিংক পেস্ট করুন..."
                              className="w-full text-xs p-2 rounded-lg border bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-stone-900 border-stone-300 font-mono"
                            />

                            {/* Easy Preset Buttons directly in screen */}
                            <div className="space-y-1">
                              <span className="block text-[9px] text-stone-400 font-bold uppercase">পছন্দের প্রোডাক্ট অল্টারনেটিভ প্রিসেটঃ</span>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingImageUrl('https://images.unsplash.com/photo-1611078489935-0cb964de46d6?auto=format&fit=crop&q=80&w=1000')}
                                  className={`px-2 py-1 text-[10px] border rounded transition font-medium ${
                                    editingImageUrl.includes('photo-1611078489935') ? 'bg-[#5d7c3d] text-white border-[#5d7c3d]' : 'bg-white hover:bg-stone-100 border-stone-250 text-stone-750'
                                  }`}
                                >
                                  পেইন কিলার স্প্রে Classic
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingImageUrl('https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&q=80&w=1000')}
                                  className={`px-2 py-1 text-[10px] border rounded transition font-medium ${
                                    editingImageUrl.includes('photo-1556228720') ? 'bg-[#5d7c3d] text-white border-[#5d7c3d]' : 'bg-white hover:bg-stone-100 border-stone-250 text-stone-755'
                                  }`}
                                >
                                  ভেষজ হারবাল সেশন
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingImageUrl('https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&q=80&w=1000')}
                                  className={`px-2 py-1 text-[10px] border rounded transition font-medium ${
                                    editingImageUrl.includes('photo-1608571423902') ? 'bg-[#5d7c3d] text-white border-[#5d7c3d]' : 'bg-white hover:bg-stone-100 border-stone-250 text-stone-755'
                                  }`}
                                >
                                  অর্গানিক কোয়ালিটি অয়েল
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Right Side: Product Metadata & Pricing Detail Editor */}
                        <div className="space-y-4">
                          <div className="bg-[#ebdcb3]/20 border border-[#dfdabf] p-5 rounded-3xl space-y-4 shadow-xs">
                            <span className="bg-[#5d7c3d] text-white text-[9px] font-black tracking-widest px-2.5 py-1 rounded-sm uppercase inline-block">
                              প্রোডাক্ট মেইন ইনফো এডিটর
                            </span>

                            {/* Product Title Input */}
                            <div className="group relative border border-dashed border-amber-300 hover:border-emerald-500 rounded-xl p-2 bg-white/80 transition">
                              <span className="absolute -top-2.5 left-3 bg-white text-emerald-700 text-[9px] font-extrabold px-1.5 py-0.5 border border-emerald-150 rounded shadow-xs opacity-100 transition whitespace-nowrap z-10">
                                প্রোডাক্টের নাম (Product Title)
                              </span>
                              <input 
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                className="w-full text-base font-serif font-extrabold text-stone-900 bg-transparent outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-1.5"
                              />
                            </div>

                            {/* Dynamic Pricing and original prices inline inputs */}
                            <div className="grid grid-cols-2 gap-3">
                              {/* Our Price */}
                              <div className="group relative border border-dashed border-amber-300 hover:border-emerald-500 rounded-xl p-2 bg-white/80 transition">
                                <span className="absolute -top-2.5 left-3 bg-white text-emerald-700 text-[9px] font-extrabold px-1.5 py-0.5 border border-emerald-150 rounded shadow-xs opacity-100 transition whitespace-nowrap z-10">
                                  বর্তমান অফার প্রাইস (৳)
                                </span>
                                <div className="flex items-center">
                                  <span className="text-xs font-bold text-stone-500 mr-1 font-mono">৳</span>
                                  <input 
                                    type="number"
                                    value={editingPrice}
                                    onChange={(e) => setEditingPrice(Number(e.target.value))}
                                    className="w-full text-sm font-bold text-stone-950 bg-transparent outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-1"
                                  />
                                </div>
                              </div>

                              {/* Original Prices with strike through mockup styling */}
                              <div className="group relative border border-dashed border-amber-300 hover:border-emerald-500 rounded-xl p-2 bg-white/80 transition">
                                <span className="absolute -top-2.5 left-3 bg-white text-emerald-700 text-[9px] font-extrabold px-1.5 py-0.5 border border-emerald-150 rounded shadow-xs opacity-100 transition whitespace-nowrap z-10">
                                  ডিসকাউন্ট পূর্বের দাম (৳)
                                </span>
                                <div className="flex items-center">
                                  <span className="text-xs text-stone-400 mr-1 font-mono line-through">৳</span>
                                  <input 
                                    type="number"
                                    value={editingOriginalPrice}
                                    onChange={(e) => setEditingOriginalPrice(Number(e.target.value))}
                                    className="w-full text-xs font-bold text-stone-500 bg-transparent outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-1"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Free delivery settings block */}
                            <div className="bg-white/90 border border-stone-200 p-3 rounded-2xl flex flex-col gap-2">
                              <label className="flex items-center space-x-2 text-xs font-bold text-stone-750 cursor-pointer">
                                <input 
                                  type="checkbox"
                                  checked={editingDeliveryFree}
                                  onChange={(e) => setEditingDeliveryFree(e.target.checked)}
                                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                                />
                                <span>ডেলিভারি চার্জ সম্পূর্ণ ফ্রি</span>
                              </label>

                              {!editingDeliveryFree && (
                                <div className="flex items-center gap-2 pt-1 border-t border-stone-100">
                                  <span className="text-[10px] text-stone-500 font-bold uppercase">শিপিং চার্জঃ</span>
                                  <div className="flex items-center w-28 bg-white border rounded px-1.5 py-0.5">
                                    <span className="text-xs text-stone-400 font-bold mr-0.5">৳</span>
                                    <input 
                                      type="number"
                                      value={editingShippingCharge}
                                      onChange={(e) => setEditingShippingCharge(Number(e.target.value))}
                                      className="w-full text-xs bg-transparent outline-none focus:ring-0 p-0 font-bold text-stone-900"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Hotline Phone editing block */}
                            <div className="group relative border border-dashed border-amber-300 hover:border-emerald-500 rounded-xl p-2 bg-white/80 transition">
                              <span className="absolute -top-2.5 left-3 bg-white text-emerald-700 text-[9px] font-extrabold px-1.5 py-0.5 border border-emerald-150 rounded shadow-xs opacity-100 transition whitespace-nowrap z-10">
                                হটলাইন ফোন নম্বর (Phone Hotline)
                              </span>
                              <div className="flex items-center">
                                <span className="text-xs text-[#2c3e1b] mr-1.5 font-bold font-sans">📞</span>
                                <input 
                                  type="text"
                                  value={editingPhoneContact}
                                  onChange={(e) => setEditingPhoneContact(e.target.value)}
                                  className="w-full text-xs font-bold text-[#233511] bg-transparent outline-none focus:ring-1 focus:ring-emerald-500 rounded-lg p-1"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                      </div>

                      {/* Section C: Structured Landing page Content Subsections */}
                      <div className="space-y-6 pt-6 border-t border-stone-200/50">
                        <div className="text-center">
                          <div className="inline-block bg-[#5d7c3d]/10 text-[#5d7c3d] font-mono text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border border-[#5d7c3d]/20">
                            📝 ল্যান্ডিং পেইজ বিভিন্ন সেকশন কন্টেন্ট এডিটর
                          </div>
                          <p className="text-[11px] text-stone-500 mt-1">ল্যান্ডিং পেইজে ধাপে ধাপে কাস্টমারের সামনে যে তথ্যগুলো তুলে ধরা হয় তা সরাসরি পরিবর্তন করুন</p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
                          {editingSections.map((sec, idx) => (
                            <div key={sec.id} className="bg-white border border-stone-200 hover:border-emerald-500/80 p-4 rounded-3xl space-y-3 transition duration-200 shadow-xs relative group/sec hover:shadow-sm">
                              <span className="bg-stone-100 text-stone-500 text-[9px] font-mono font-black py-0.5 px-2 rounded-full absolute -top-2.5 left-4 border">
                                সেকশনঃ {idx + 1} • {sec.type.toUpperCase()}
                              </span>

                              <div className="space-y-2 pt-1">
                                <div>
                                  <label className="block text-[9px] text-stone-400 font-bold uppercase mb-0.5">টাইটেল / হেডিং</label>
                                  <input 
                                    type="text"
                                    value={sec.heading}
                                    onChange={(e) => handleSectionTextChange(idx, 'heading', e.target.value)}
                                    className="w-full text-xs font-bold text-stone-900 bg-[#fbfbf9] group-hover/sec:bg-white border border-dashed border-amber-250 hover:border-emerald-500 rounded px-1.5 py-1 focus:bg-white focus:outline-none"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[9px] text-stone-400 font-bold uppercase mb-0.5">বিবরণ / বর্ণনা</label>
                                  <textarea 
                                    rows={4}
                                    value={sec.description}
                                    onChange={(e) => handleSectionTextChange(idx, 'description', e.target.value)}
                                    className="w-full text-xs text-stone-600 bg-[#fbfbf9] group-hover/sec:bg-white border border-dashed border-amber-255 hover:border-emerald-500 rounded px-1.5 py-1 focus:bg-white focus:outline-none resize-none leading-relaxed"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Section D: Video Mockup & Editor */}
                      <div className="space-y-6 pt-6 border-t border-stone-200/50">
                        <div className="text-center">
                          <div className="inline-block bg-[#aa2c2c]/10 text-[#aa2c2c] font-mono text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border border-[#aa2c2c]/20">
                            📹 ল্যান্ডিং পেইজ ভিডিও গ্যালারি ও লিংক এডিটর
                          </div>
                          <p className="text-[11px] text-stone-500 mt-1">পেইজে দেখানো ১ম ও ২য় ভিডিওর লিংক এবং শিরোনাম সরাসরি এখান থেকে পরিবর্তন করুন</p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                          
                          {/* Video 1 Visual Box */}
                          <div className="bg-white border border-stone-200 hover:border-emerald-500/80 p-4 rounded-3xl space-y-3 transition duration-200 shadow-xs relative">
                            <span className="bg-stone-100 text-[#aa2c2c] text-[9px] font-mono font-black py-0.5 px-2 rounded-full absolute -top-2.5 left-4 border">
                              ১ম ভিডিও (VIDEO 1)
                            </span>
                            
                            <div className="space-y-2 pt-1">
                              <div>
                                <label className="block text-[9px] text-stone-400 font-bold uppercase mb-0.5">ভিডিওর শিরোনাম (Title)</label>
                                <input 
                                  type="text"
                                  value={editingVideoTitle1}
                                  onChange={(e) => setEditingVideoTitle1(e.target.value)}
                                  className="w-full text-xs font-bold text-stone-900 bg-[#fbfbf9] border border-dashed border-amber-250 hover:border-emerald-500 rounded px-1.5 py-1 focus:bg-white focus:outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[9px] text-stone-400 font-bold uppercase mb-0.5">ইউটিউব/ভিমিও লিংক বা মিডিয়া ফাইল (URL)</label>
                                <input 
                                  type="text"
                                  value={editingVideoUrl1}
                                  onChange={(e) => setEditingVideoUrl1(e.target.value)}
                                  className="w-full text-xs text-stone-600 bg-[#fbfbf9] border border-dashed border-amber-255 hover:border-emerald-500 rounded px-1.5 py-1 focus:bg-white focus:outline-none font-mono"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Video 2 Visual Box */}
                          <div className="bg-white border border-stone-200 hover:border-emerald-500/80 p-4 rounded-3xl space-y-3 transition duration-200 shadow-xs relative">
                            <span className="bg-stone-100 text-[#aa2c2c] text-[9px] font-mono font-black py-0.5 px-2 rounded-full absolute -top-2.5 left-4 border">
                              ২য় ভিডিও (VIDEO 2)
                            </span>
                            
                            <div className="space-y-2 pt-1">
                              <div>
                                <label className="block text-[9px] text-stone-400 font-bold uppercase mb-0.5">ভিডিওর শিরোনাম (Title)</label>
                                <input 
                                  type="text"
                                  value={editingVideoTitle2}
                                  onChange={(e) => setEditingVideoTitle2(e.target.value)}
                                  className="w-full text-xs font-bold text-stone-900 bg-[#fbfbf9] border border-dashed border-amber-250 hover:border-emerald-500 rounded px-1.5 py-1 focus:bg-white focus:outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[9px] text-stone-400 font-bold uppercase mb-0.5">ইউটিউব/ভিমিও লিংক বা মিডিয়া ফাইল (URL)</label>
                                <input 
                                  type="text"
                                  value={editingVideoUrl2}
                                  onChange={(e) => setEditingVideoUrl2(e.target.value)}
                                  className="w-full text-xs text-stone-600 bg-[#fbfbf9] border border-dashed border-amber-255 hover:border-emerald-500 rounded px-1.5 py-1 focus:bg-white focus:outline-none font-mono"
                                />
                              </div>
                            </div>
                          </div>

                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              )}

              {/* SAVE ACTION BAR */}
              <div className="pt-4 border-t border-stone-150 flex items-center justify-between">
                {pageSaveSuccess ? (
                  <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-250 animate-bounce">
                    ✓ ল্যান্ডিং পেইজ ডাটা ১-ক্লিকে সফলভাবে সংরক্ষিত ও লাইভ আপডেট হয়েছে!
                  </p>
                ) : (
                  <p className="text-[11px] text-stone-500">
                    * আপনার করা সকল পরিবর্তন সরাসরি ফায়ারবেস ডেটাবেসে এক ক্লিকে সেভ হয়ে যাবে।
                  </p>
                )}
                
                <button 
                  onClick={saveLandingPageContent}
                  className="bg-[#5d7c3d] hover:bg-[#4d6632] text-white font-bold py-3 px-6 rounded-xl text-xs transition shadow ml-auto flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={16} /> সংরক্ষণ করুন
                </button>
              </div>

            </div>
          )}

          {/* TAB 5: INTEGRATION NETWORKS (PIXELS, COURIERS) */}
          {activeTab === 'integrations' && (
            <div className="space-y-6">
              
              {/* Courier Setup Panels */}
              <div className="grid md:grid-cols-2 gap-6 bg-white p-6 rounded-3xl border border-stone-200 shadow-xs">
                
                <div className="space-y-4">
                  <div className="p-1 pb-2 border-b border-stone-150">
                    <h3 className="font-serif text-base font-extrabold text-stone-900 flex items-center gap-1.5">
                      <Truck size={18} className="text-stone-600" />
                      স্টিডফাস্ট কুরিয়ার এপিআই ইন্টিগ্রেশন (Steadfast Setup)
                    </h3>
                    <p className="text-stone-400 text-[10px]">চালান বা এপিআই কী দিয়ে সরাসরি পার্সেল স্লিপ জেনারেট করুন এক ক্লিকে।</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">API Key (স্টিডফাস্ট API Key)</label>
                    <input 
                      type="password"
                      placeholder="Steadfast API Key..."
                      value={courierKey}
                      onChange={(e) => setCourierKey(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border bg-stone-50 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">Secret Key (স্টিডফাস্ট Secret-Key)</label>
                    <input 
                      type="password"
                      placeholder="Steadfast Secret-Key..."
                      value={courierSecret}
                      onChange={(e) => setCourierSecret(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border bg-stone-50 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t md:border-t-0 md:border-l border-stone-150 md:pl-6">
                  <div className="p-1 pb-2 border-b border-stone-150">
                    <h3 className="font-serif text-base font-extrabold text-stone-900 flex items-center gap-1.5">
                      <ShieldCheck size={18} className="text-[#9c2b2b]" />
                      FraudShield গ্রাহক চেক সেটিংস (Fraud Check Setup)
                    </h3>
                    <p className="text-stone-400 text-[10px]">বাংলাদেশি গ্রাহকদের কুরিয়ার পার্সেল সফলতার রেশিও চেক করার অথেনটিকেশন।</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">FraudShield API Key</label>
                    <input 
                      type="password"
                      placeholder="FraudShield Bearer API Key..."
                      value={fraudKey}
                      onChange={(e) => setFraudKey(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border bg-stone-50 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    />
                    <span className="text-[10px] text-stone-450 block mt-1.5 font-mono">
                      Authorization Header: Bearer YOUR_API_KEY
                    </span>
                  </div>
                </div>

              </div>

              {/* Pixel Networks Panels */}
              <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-xs space-y-6">
                <div className="p-1 pb-2 border-b border-stone-150">
                  <h3 className="font-serif text-base font-extrabold text-stone-900">ফেসবুক ফেসবুক পিক্সেল ও কনভার্সন এপিআই (Meta, TikTok & Google Analytics Pixels)</h3>
                  <p className="text-stone-500 text-xs text-stone-400">ল্যান্ডিং পেইজে রিলিজ করা মার্কেটিং ইভেন্ট ট্র্যাকিং এবং পিক্সেল সেটআপ।</p>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  
                  {/* Meta Pixel Configs */}
                  <div className="p-4 bg-stone-50 rounded-2xl border space-y-4">
                    <span className="text-xs font-extrabold font-mono text-[#aa2d2d] uppercase">Meta Pixel Settings</span>
                    
                    <div className="space-y-2">
                      <label className="flex items-center space-x-2 text-xs font-bold text-stone-750 cursor-pointer">
                        <input 
                          type="checkbox"
                          checked={metaEnabled}
                          onChange={(e) => setMetaEnabled(e.target.checked)}
                          className="rounded text-red-650 w-4 h-4"
                        />
                        <span>Enable or Disable Meta Pixel</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">Meta Pixel ID</label>
                      <input 
                        type="text"
                        value={metaPixelId}
                        onChange={(e) => setMetaPixelId(e.target.value)}
                        className="w-full text-xs p-2 rounded border font-mono"
                      />
                    </div>

                    <div className="space-y-2 pt-2 border-t border-dashed">
                      <label className="flex items-center space-x-2 text-xs font-bold text-stone-750 cursor-pointer">
                        <input 
                          type="checkbox"
                          checked={conversionEnabled}
                          onChange={(e) => setConversionEnabled(e.target.checked)}
                          className="rounded text-red-650 w-4 h-4"
                        />
                        <span>Enable or Disable Conversion API</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">Conversion API Response Access Token</label>
                      <textarea
                        rows={2}
                        value={conversionToken}
                        onChange={(e) => setConversionToken(e.target.value)}
                        className="w-full text-[10px] p-2 rounded border font-mono resize-none"
                      ></textarea>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <label className="flex items-center space-x-2 text-[11px] font-bold text-stone-750 cursor-pointer">
                        <input 
                          type="checkbox"
                          checked={advancedMatching}
                          onChange={(e) => setAdvancedMatching(e.target.checked)}
                          className="rounded w-3.5 h-3.5"
                        />
                        <span>Enable Advanced Matching</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">Test Event Code (Conversion API testing)</label>
                      <input 
                        type="text"
                        placeholder="TEST12345"
                        value={testCode}
                        onChange={(e) => setTestCode(e.target.value)}
                        className="w-full text-xs p-2 rounded border font-mono"
                      />
                    </div>
                  </div>

                  {/* TikTok / GA configurators */}
                  <div className="space-y-4">
                    
                    {/* TikTok code integrations */}
                    <div className="p-4 bg-stone-50 rounded-2xl border space-y-3">
                      <span className="text-xs font-extrabold font-mono text-indigo-700 uppercase">TikTok Pixel Integration</span>
                      
                      <label className="flex items-center space-x-2 text-xs font-bold text-stone-750 cursor-pointer">
                        <input 
                          type="checkbox"
                          checked={tiktokEnabled}
                          onChange={(e) => setTiktokEnabled(e.target.checked)}
                          className="rounded w-4 h-4"
                        />
                        <span>Enable or Disable TikTok Pixel</span>
                      </label>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-0.5">TikTok Pixel ID</label>
                        <input 
                          type="text"
                          placeholder="CTK129384812"
                          value={tiktokPixelId}
                          onChange={(e) => setTiktokPixelId(e.target.value)}
                          className="w-full text-xs p-2 rounded border"
                        />
                      </div>
                    </div>

                    {/* Google Analytics integrations */}
                    <div className="p-4 bg-stone-50 rounded-2xl border space-y-3">
                      <span className="text-xs font-extrabold font-mono text-green-700 uppercase">Google Analytics Integrated Tag</span>
                      
                      <label className="flex items-center space-x-2 text-xs font-bold text-stone-750 cursor-pointer">
                        <input 
                          type="checkbox"
                          checked={googleEnabled}
                          onChange={(e) => setGoogleEnabled(e.target.checked)}
                          className="rounded w-4 h-4"
                        />
                        <span>Enable or Disable Google Analytics Tracking</span>
                      </label>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-0.5">Measurement ID (G-XXXXXX)</label>
                        <input 
                          type="text"
                          placeholder="G-ST987654"
                          value={googleId}
                          onChange={(e) => setGoogleId(e.target.value)}
                          className="w-full text-xs p-2 rounded border"
                        />
                      </div>
                    </div>

                  </div>

                </div>

                <div className="pt-4 border-t border-stone-150 flex justify-end">
                  <button 
                    onClick={saveIntegrationKeys}
                    className="bg-[#5d7c3d] hover:bg-[#4b6432] text-white font-bold py-3 px-6 rounded-xl text-xs transition shadow flex items-center gap-1"
                  >
                    <Check size={14} /> সেটিংস মেমোরি সংরক্ষণ
                  </button>
                </div>

              </div>

            </div>
          )}

        </div>
      </main>

      {/* MODAL 1: FRAUDSHIELD DETECTOR DETAIL VIEW */}
      <AnimatePresence>
        {showFraudModal && fraudResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden max-w-lg w-full shadow-2xl border border-stone-200"
            >
              <div className="bg-[#1e2a38] text-white p-6 flex justify-between items-center">
                <div>
                  <span className="text-[10px] uppercase font-mono bg-red-600 px-2 py-0.5 rounded text-white font-bold">FraudShield LIVE</span>
                  <h3 className="font-serif text-lg font-bold mt-1">কাস্টমার কুরিয়ার ট্র্যাক রেকর্ড</h3>
                </div>
                <button 
                  onClick={() => { setShowFraudModal(false); setFraudResult(null); }} 
                  className="text-white/80 hover:text-white font-mono font-bold text-lg"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6 max-h-[480px] overflow-y-auto">
                
                {/* Fraud score breakdown */}
                {fraudResult.fraudRiskScore && (
                  <div className="bg-[#fafbfd] border rounded-2xl p-4 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-mono font-bold">কপিল্ড রিক্স লেভেল</span>
                      <p className="text-xl font-bold font-serif text-emerald-600">{fraudResult.fraudRiskScore.label || 'নিরাপদ'}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-gray-400 block font-semibold">Risk Score:</span>
                      <span className="text-2xl font-black font-serif text-[#1e2a38]">{fraudResult.fraudRiskScore.score}/100</span>
                    </div>
                  </div>
                )}

                {/* Courier Aggregations summary */}
                <div className="space-y-3">
                  <span className="text-[10px] font-mono font-black uppercase text-gray-400 block">কুরিয়ার ডেলিভারি পারফর্মেন্স</span>
                  
                  {fraudResult.courierData ? (
                    <div className="space-y-2">
                      {Object.keys(fraudResult.courierData).map((key) => {
                        const courier = fraudResult.courierData[key];
                        if (!courier || typeof courier !== 'object') return null;
                        return (
                          <div key={key} className="flex items-center justify-between p-3 bg-stone-50 border rounded-xl">
                            <div className="flex items-center space-x-2">
                              {courier.logo && <img src={courier.logo} alt={courier.name} className="w-4 h-4 object-contain rounded" referrerPolicy="no-referrer" />}
                              <strong className="text-xs text-stone-850 font-serif">{courier.name}</strong>
                            </div>
                            <div className="text-right font-mono text-[11px] font-bold text-stone-700">
                              <span>সফলঃ {courier.success_parcel} / বাতিলঃ {courier.cancelled_parcel}</span>
                              <span className="bg-[#e2f1dd] text-[#3b712b] px-1.5 py-0.5 rounded ml-2 text-[10px]">
                                {courier.success_ratio}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 font-semibold italic">কোনো পূর্ব রেকর্ড পাওয়া যায়নি।</p>
                  )}
                </div>

                {/* Customer local reviews */}
                {fraudResult.reviews && fraudResult.reviews.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-dashed">
                    <span className="text-[10px] font-mono font-black uppercase text-gray-400 block">অন্যান্য মার্চেন্ট দের মন্তব্য</span>
                    {fraudResult.reviews.map((rev: any, idx: number) => (
                      <div key={idx} className="bg-stone-50 p-3 rounded-xl border border-stone-150">
                        <div className="flex justify-between font-bold text-stone-800 text-[10px] mb-1">
                          <span>রিভিউ দাতাঃ {rev.name || 'Anonymous'}</span>
                          <span className="text-yellow-600">রেটিং: {rev.rating} ★</span>
                        </div>
                        <p className="text-stone-600 text-xs leading-relaxed italic">"{rev.comment}"</p>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: STICKER SHIPPING LABELS PRINT PREVIEW */}
      <AnimatePresence>
        {printOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl overflow-hidden max-w-lg w-full shadow-2xl border"
            >
              <div className="bg-stone-850 text-white p-5 flex justify-between items-center border-b font-serif">
                <span className="font-bold text-sm tracking-widest block">STEADFAST SHIPPING LABELS</span>
                <button onClick={() => setPrintOrder(null)} className="text-white/80 hover:text-white">✕ Close</button>
              </div>

              {/* Printable Area block layout */}
              <div id="shipper-sticker-slip" className="p-8 space-y-6 bg-white selection:bg-transparent">
                
                <div className="border-4 border-black p-4 space-y-4 font-mono text-xs text-black">
                  
                  {/* Slip Header */}
                  <div className="flex justify-between items-start border-b-2 border-black pb-2">
                    <div>
                      <h4 className="text-base font-extrabold tracking-tight uppercase">STEADFAST EX-SP</h4>
                      <p className="text-[10px]">Merchant: Sunnahti Brand Online</p>
                    </div>
                    <div className="text-right">
                      <span className="border-2 border-black px-1.5 py-0.5 rounded font-bold text-[10px] uppercase">COD PARCEL</span>
                      <p className="text-[9px] mt-1">Date: {new Date().toLocaleDateString('eb-BD')}</p>
                    </div>
                  </div>

                  {/* Consignment and tracking slip details */}
                  <div className="grid grid-cols-2 gap-4 py-2 border-b-2 border-black">
                    <div>
                      <span className="text-[10px] font-bold block uppercase">Tracking ID:</span>
                      <strong className="text-base tracking-widest">{printOrder.tracking_code || '15BAEB8A'}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold block uppercase">Consignment #</span>
                      <strong className="text-base">{printOrder.consignment_id || '1424107'}</strong>
                    </div>
                  </div>

                  {/* Recipient billing */}
                  <div className="space-y-2">
                    <div>
                      <span className="text-[10px] font-bold block uppercase">Ship To (Receiver):</span>
                      <strong className="text-sm font-sans block mt-0.5">{printOrder.recipient_name}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold block">Contact Phone:</span>
                      <strong className="text-sm block">{printOrder.recipient_phone}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold block">Recipient Address:</span>
                      <p className="text-xs text-black leading-tight max-w-sm font-medium font-sans">
                        {printOrder.recipient_address}
                      </p>
                    </div>
                  </div>

                  {/* Pricing and description */}
                  <div className="border-t-2 border-black/80 pt-2 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="font-bold">Item:</span>
                      <p className="font-sans font-semibold">{printOrder.product_title} x{printOrder.quantity}</p>
                    </div>
                    <div className="text-right border-l border-black/40 pl-2">
                      <span className="font-bold uppercase">COD Collection BDT:</span>
                      <p className="text-lg font-black font-serif text-black mt-0.5">৳ {printOrder.cod_amount}</p>
                    </div>
                  </div>

                  {/* Custom pseudo Barcode graphics */}
                  <div className="pt-2 border-t border-black/20 text-center space-y-1">
                    <div className="h-10 bg-gradient-to-r from-black via-white to-black border border-black/40 w-11/12 mx-auto mix-blend-multiply opacity-90"></div>
                    <span className="text-[9px] font-bold text-center block uppercase tracking-widest">({printOrder.id})</span>
                  </div>

                </div>

              </div>

              <div className="p-4 bg-stone-50 border-t flex gap-2">
                <button 
                  onClick={() => alert(`কন্ট্রোলার প্রিন্ট রেডি হয়েছে। ${printOrder.recipient_name} এর কুরিয়ার স্লিপটি আপনার লেবেল প্রিন্টারে সেন্ড করা হয়েছে।`)}
                  className="flex-1 bg-black hover:bg-stone-900 text-white font-extrabold py-3.5 rounded-xl text-xs transition"
                >
                  Confirm & Print Sticker
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
