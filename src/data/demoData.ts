import type { QuoteCalculator } from '../types';

export const DEMO_CALCULATOR: QuoteCalculator = {
  id: 'demo-calc-1',
  uid: 'demo-owner',
  slug: 'apex-studio-demo',
  title: 'Brand & Web Build Instant Quote',
  description:
    'Select your project scope, page count, and add-ons below to generate an instant proposal, PDF summary, and deposit schedule.',
  businessName: 'Apex Digital Studio',
  logoUrl: '',
  brandColor: '#059669',
  contactEmail: 'hello@apexstudio.example',
  contactPhone: '+254 707 312 715',
  paymentInstructions:
    'Pay your 30% booking deposit via M-Pesa Pochi la Biashara (0707312715) or Wire Transfer / Stripe link below to lock your kickoff date.',
  depositLink: '',
  baseCurrency: 'USD',
  allowCurrencyToggle: true,
  depositPercentage: 30,
  isPublished: true,
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:00.000Z',
  questions: [
    {
      id: 'q-package',
      label: 'Primary Deliverable Package',
      type: 'select',
      required: true,
      options: [
        { id: 'opt-landing', label: 'High-Converting Landing Page', price: 1200 },
        { id: 'opt-website', label: 'Full Multi-Page Marketing Site', price: 2800 },
        { id: 'opt-webapp', label: 'Custom Web App & Client Portal', price: 4800 },
      ],
    },
    {
      id: 'q-pages',
      label: 'Additional Custom Pages / Views',
      type: 'slider',
      min: 1,
      max: 20,
      step: 1,
      defaultValue: 4,
      unitLabel: 'pages',
      unitPrice: 150,
    },
    {
      id: 'q-integrations',
      label: 'Payment & CRM Integrations',
      type: 'quantity',
      min: 0,
      max: 10,
      step: 1,
      defaultValue: 1,
      unitLabel: 'integrations',
      unitPrice: 320,
    },
    {
      id: 'q-rush',
      label: '14-Day Priority Turnaround',
      type: 'addon',
      price: 450,
    },
    {
      id: 'q-copy',
      label: 'Conversion Copywriting & SEO Schema',
      type: 'addon',
      price: 600,
    },
  ],
};

export function createStarterCalculator(
  uid: string,
  businessName: string,
  email: string,
  baseCurrency = 'USD'
): Omit<QuoteCalculator, 'id'> {
  const cleanSlug =
    businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'custom-quote';
  const suffix = Math.random().toString(36).slice(2, 6);
  const now = new Date().toISOString();

  return {
    uid,
    slug: `${cleanSlug}-${suffix}`,
    title: `${businessName} Service Estimator`,
    description:
      'Configure your exact service options below for an instant itemized quote and upfront deposit schedule.',
    businessName,
    logoUrl: '',
    brandColor: '#059669',
    contactEmail: email,
    contactPhone: '',
    paymentInstructions:
      'To confirm your booking, sign below and settle the deposit using the payment details provided.',
    depositLink: '',
    baseCurrency,
    allowCurrencyToggle: true,
    depositPercentage: 30,
    isPublished: true,
    createdAt: now,
    updatedAt: now,
    questions: [
      {
        id: 'q-tier',
        label: 'Service Scope Tier',
        type: 'select',
        required: true,
        options: [
          { id: 't-std', label: 'Standard Package', price: baseCurrency === 'KES' ? 45000 : 500 },
          { id: 't-pro', label: 'Growth Package', price: baseCurrency === 'KES' ? 95000 : 1200 },
          { id: 't-ent', label: 'Full Turnkey Package', price: baseCurrency === 'KES' ? 180000 : 2400 },
        ],
      },
      {
        id: 'q-units',
        label: 'Project Scope Units / Hours',
        type: 'slider',
        min: 1,
        max: 30,
        step: 1,
        defaultValue: 5,
        unitLabel: 'units',
        unitPrice: baseCurrency === 'KES' ? 3500 : 45,
      },
      {
        id: 'q-express',
        label: 'Express Delivery Add-on',
        type: 'addon',
        price: baseCurrency === 'KES' ? 15000 : 250,
      },
    ],
  };
}
