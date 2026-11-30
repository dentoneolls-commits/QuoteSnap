import React from 'react';
import { Globe } from 'lucide-react';
import { SUPPORTED_CURRENCIES } from '../services/currencyService';

interface CurrencySelectorProps {
  value: string;
  onChange: (code: string) => void;
  baseCurrency?: string;
  rates?: Record<string, number>;
  rateSource?: 'live' | 'cached' | 'offline-fallback';
  compact?: boolean;
  label?: string;
}

export const CurrencySelector: React.FC<CurrencySelectorProps> = ({
  value,
  onChange,
  baseCurrency = 'USD',
  rates,
  rateSource,
  compact = false,
  label,
}) => {
  const fromRate = rates?.[baseCurrency] || 1;
  const toRate = rates?.[value] || 1;
  const multiplier = toRate / fromRate;

  return (
    <div className={compact ? 'inline-flex flex-col gap-1' : 'flex flex-col gap-1.5'}>
      {label && (
        <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-slate-500" />
          <span>{label}</span>
        </label>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <select
            aria-label={label || 'Select currency'}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="min-h-[40px] appearance-none bg-white border border-slate-300 rounded-lg pl-3 pr-8 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 cursor-pointer"
          >
            {SUPPORTED_CURRENCIES.map((cur) => (
              <option key={cur.code} value={cur.code}>
                {cur.code} — {cur.name} ({cur.symbol})
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs">
            ▼
          </span>
        </div>

        {rates && value !== baseCurrency && (
          <span className="text-xs text-slate-500 font-mono-nums">
            1 {baseCurrency} = {multiplier >= 100 ? multiplier.toFixed(2) : multiplier.toFixed(4)} {value}
            {rateSource ? ` · ${rateSource === 'live' ? 'Live rate' : 'Offline-cached rate'}` : ''}
          </span>
        )}
      </div>
    </div>
  );
};
