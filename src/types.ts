export interface SectionImage {
  url: string;
  alt?: string;
}

export interface LandingPageSection {
  id: string;
  type: 'hero' | 'highlight' | 'features' | 'guarantee' | 'reviews' | 'callout' | 'banner';
  heading: string;
  description: string;
  bullets?: string[];
  imageUrl?: string;
}

export interface LandingPageConfig {
  id: string; // e.g. "painsolution", "home"
  title: string;
  keywords: string;
  price: number;
  originalPrice?: number;
  deliveryFree: boolean;
  shippingCharge: number;
  heading: string;
  description: string;
  ctaText: string;
  phoneContact?: string;
  sections: LandingPageSection[];
  imageUrl?: string;
  videoUrl1?: string;
  videoUrl2?: string;
  videoTitle1?: string;
  videoTitle2?: string;
  siteTitle?: string;
  siteLogo?: string;
  faviconUrl?: string;
}

export interface CompactOrderHistory {
  date: string;
  status: string;
  quantity: number;
}

export interface Order {
  id: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  quantity: number;
  product_id: string;
  product_title: string;
  status: 'success' | 'incomplete' | 'booked';
  consignment_id?: string | null;
  tracking_code?: string | null;
  note?: string;
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
  
  // Custom metadata fields for the admin panel:
  repeatCount?: number;
  lastOrderTimeText?: string;
}

export interface PixelConfig {
  id: string; // "pixels"
  metaPixelId: string;
  metaPixelEnabled: boolean;
  conversionApiToken: string;
  conversionApiEnabled: boolean;
  tiktokPixelId: string;
  tiktokPixelEnabled: boolean;
  googleAnalyticsId: string;
  googleAnalyticsEnabled: boolean;
  advancedMatchingEnabled: boolean;
  testEventCode?: string;
}

export interface CourierConfig {
  id: string; // "steadfast"
  apiKey: string;
  secretKey: string;
  defaultNote: string;
  itemDescription: string;
}

export interface FraudShieldConfig {
  id: string; // "fraudshield"
  apiKey: string;
  enabled: boolean;
}
