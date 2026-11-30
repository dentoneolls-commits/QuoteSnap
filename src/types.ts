export type SubscriptionStatus = 'trial' | 'pending' | 'active';
export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  businessName: string;
  primaryCurrency: string;
  trial_starts_at: string;
  trial_ends_at: string;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: string | null;
  role: UserRole;
  createdAt?: string;
}

export type QuestionType = 'select' | 'slider' | 'quantity' | 'addon';

export interface PricingOption {
  id: string;
  label: string;
  price: number;
}

export interface QuoteQuestion {
  id: string;
  label: string;
  type: QuestionType;
  required?: boolean;
  options?: PricingOption[];
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
  unitLabel?: string;
  unitPrice?: number;
  price?: number;
}

export interface QuoteCalculator {
  id: string;
  uid: string;
  slug: string;
  title: string;
  description: string;
  businessName: string;
  logoUrl: string;
  brandColor: string;
  contactEmail: string;
  contactPhone: string;
  paymentInstructions: string;
  depositLink: string;
  baseCurrency: string;
  allowCurrencyToggle: boolean;
  depositPercentage: number;
  questions: QuoteQuestion[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteSelectedItem {
  questionId: string;
  questionLabel: string;
  selectionLabel: string;
  amountBase: number;
}

export interface QuoteRecord {
  id: string;
  uid: string;
  calculatorId: string;
  calculatorSlug: string;
  calculatorTitle: string;
  businessName: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  notes?: string;
  selectedItems: QuoteSelectedItem[];
  baseCurrency: string;
  baseTotal: number;
  clientCurrency: string;
  exchangeRate: number;
  convertedTotal: number;
  depositPercentage: number;
  depositAmountConverted: number;
  signatureName: string | null;
  signedAt: string | null;
  status: 'draft' | 'accepted';
  depositStatus: 'unpaid' | 'pending_verification' | 'paid';
  createdAt: string;
}

export interface LeadRecord {
  id: string;
  uid: string;
  quoteId: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceSummary: string;
  amountBase: number;
  baseCurrency: string;
  clientCurrency: string;
  convertedTotal: number;
  status: 'new' | 'accepted' | 'deposit_paid';
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  uid: string;
  userEmail: string;
  appName: string;
  mpesaCode: string;
  senderPhone: string;
  amountKES: number;
  amountUSD: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvedAt?: string | null;
  approvedBy?: string | null;
}

export interface SeoSettings {
  googleSiteVerification: string;
  canonicalDomain: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface CurrencyMeta {
  code: string;
  name: string;
  symbol: string;
  country: string;
}
