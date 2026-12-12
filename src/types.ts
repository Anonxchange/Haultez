export type PageRoute = 'home' | 'about' | 'services' | 'tracking' | 'blog' | 'contact' | 'admin';

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  image: string;
  capabilities: string[];
  transitWindow: string;
  coverage: string;
  idealFor: string;
}

export interface NetworkHub {
  id: string;
  country: string;
  city: string;
  region: string;
  portCode: string;
  transitMetric: string;
  corridors: string;
  coordinates: { x: number; y: number };
}

export interface PricingPlan {
  id: string;
  name: string;
  price: string;
  unit: string;
  recommended?: boolean;
  description: string;
  features: string[];
  serviceOption: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
}

export interface BlogArticle {
  id: string;
  slug: string;
  category: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  featured?: boolean;
  image: string;
  author: string;
  authorRole: string;
  content: string[];
}

export interface ShipmentEvent {
  title: string;
  detail: string;
  timestamp: string;
}

export interface ShipmentRecord {
  trackingNumber: string;
  status: 'In transit' | 'Delivered' | 'Delayed';
  step: number;
  pct: number;
  headline: string;
  note: string;
  eta: string;
  lastUpdate: string;
  from: string;
  to: string;
  details: Array<{ label: string; value: string }>;
  events: ShipmentEvent[];
}

export interface HistoryMilestone {
  year: string;
  title: string;
  description: string;
}

export interface CommitmentItem {
  number: string;
  title: string;
  description: string;
  iconKey: 'security' | 'team' | 'support' | 'fleet' | 'improve' | 'plan';
}

export interface OfficeLocation {
  region: string;
  city: string;
  address: string;
  hours: string;
  phone: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}
