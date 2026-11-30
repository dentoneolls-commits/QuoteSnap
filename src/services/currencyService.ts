import type { CurrencyMeta } from '../types';

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', country: 'United States' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KES', country: 'Kenya' },
  { code: 'EUR', name: 'Euro', symbol: '€', country: 'Eurozone' },
  { code: 'GBP', name: 'British Pound', symbol: '£', country: 'United Kingdom' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', country: 'Canada' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', country: 'Australia' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', country: 'Nigeria' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R', country: 'South Africa' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', country: 'India' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', country: 'United Arab Emirates' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', country: 'Japan' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', country: 'Switzerland' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', country: 'Singapore' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: 'GH₵', country: 'Ghana' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'UGX', country: 'Uganda' },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TZS', country: 'Tanzania' },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'RWF', country: 'Rwanda' },
  { code: 'EGP', name: 'Egyptian Pound', symbol: 'EGP', country: 'Egypt' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', country: 'Brazil' },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$', country: 'Mexico' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', country: 'New Zealand' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', country: 'China' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr', country: 'Sweden' },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr', country: 'Norway' },
];

// Fallback cached exchange rates relative to 1 USD for offline resilience
export const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  KES: 130.87,
  EUR: 0.94,
  GBP: 0.79,
  CAD: 1.4,
  AUD: 1.54,
  NGN: 1640.0,
  ZAR: 18.1,
  INR: 84.5,
  AED: 3.67,
  JPY: 151.2,
  CHF: 0.88,
  SGD: 1.34,
  GHS: 15.8,
  UGX: 3680.0,
  TZS: 2630.0,
  RWF: 1365.0,
  EGP: 49.5,
  BRL: 5.8,
  MXN: 20.3,
  NZD: 1.69,
  CNY: 7.24,
  SEK: 10.9,
  NOK: 11.05,
};

const RATES_CACHE_KEY = 'quotesnap_exchange_rates_v1';
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

export interface ExchangeRateState {
  rates: Record<string, number>;
  source: 'live' | 'cached' | 'offline-fallback';
  updatedAt: string;
}

export function getCachedRates(): ExchangeRateState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(RATES_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.rates && parsed.rates.USD === 1) {
          return {
            rates: { ...FALLBACK_USD_RATES, ...parsed.rates },
            source: 'cached',
            updatedAt: parsed.updatedAt || new Date().toISOString(),
          };
        }
      }
    } catch {
      // Ignore cache read error
    }
  }
  return {
    rates: { ...FALLBACK_USD_RATES },
    source: 'offline-fallback',
    updatedAt: new Date().toISOString(),
  };
}

export async function fetchLiveRates(): Promise<ExchangeRateState> {
  const cached = getCachedRates();

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(RATES_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.fetchedAt && Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
          return {
            rates: { ...FALLBACK_USD_RATES, ...parsed.rates },
            source: 'cached',
            updatedAt: parsed.updatedAt,
          };
        }
      }
    } catch {
      // Proceed to fetch
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return cached;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error('Rate fetch failed');
    const data = await res.json();

    if (data && data.result === 'success' && data.rates) {
      const mergedRates: Record<string, number> = { ...FALLBACK_USD_RATES };
      for (const cur of SUPPORTED_CURRENCIES) {
        if (typeof data.rates[cur.code] === 'number' && data.rates[cur.code] > 0) {
          mergedRates[cur.code] = data.rates[cur.code];
        }
      }
      mergedRates.USD = 1;

      const updatedAt = new Date().toISOString();
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          RATES_CACHE_KEY,
          JSON.stringify({
            rates: mergedRates,
            updatedAt,
            fetchedAt: Date.now(),
          })
        );
      }

      return {
        rates: mergedRates,
        source: 'live',
        updatedAt,
      };
    }
  } catch {
    // Fallback gracefully to cached or offline rates
  }

  return cached;
}

export function getExchangeMultiplier(
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>
): number {
  if (fromCurrency === toCurrency) return 1;
  const fromRate = rates[fromCurrency] || FALLBACK_USD_RATES[fromCurrency] || 1;
  const toRate = rates[toCurrency] || FALLBACK_USD_RATES[toCurrency] || 1;
  return toRate / fromRate;
}

export function convertAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>
): number {
  const multiplier = getExchangeMultiplier(fromCurrency, toCurrency, rates);
  return amount * multiplier;
}

export function formatCurrency(amount: number, currencyCode: string): string {
  const zeroDecimal = currencyCode === 'JPY' || currencyCode === 'UGX' || currencyCode === 'RWF';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: zeroDecimal ? 0 : amount >= 1000 ? 0 : 2,
      maximumFractionDigits: zeroDecimal ? 0 : amount >= 1000 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toLocaleString('en-US', {
      maximumFractionDigits: 2,
    })}`;
  }
}
