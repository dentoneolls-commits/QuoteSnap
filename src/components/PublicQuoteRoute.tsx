import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { QuoteCalculator } from '../types';
import type { ExchangeRateState } from '../services/currencyService';
import { getCalculatorBySlug } from '../services/firestoreService';
import { DEMO_CALCULATOR } from '../data/demoData';
import { isFirebaseConfigured } from '../firebase';
import { InteractiveQuotePortal } from './InteractiveQuotePortal';

interface PublicQuoteRouteProps {
  slug: string;
  rateState: ExchangeRateState;
  onNavigateHome: () => void;
  onOpenFirebaseConfig: () => void;
}

export const PublicQuoteRoute: React.FC<PublicQuoteRouteProps> = ({
  slug,
  rateState,
  onNavigateHome,
  onOpenFirebaseConfig,
}) => {
  const [calculator, setCalculator] = useState<QuoteCalculator | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');

      if (slug === 'apex-studio-demo') {
        if (active) {
          setCalculator(DEMO_CALCULATOR);
          setLoading(false);
        }
        return;
      }

      if (!isFirebaseConfigured()) {
        if (active) {
          setError('Firebase is not configured yet for custom published quote links.');
          setLoading(false);
        }
        return;
      }

      try {
        const found = await getCalculatorBySlug(slug);
        if (active) {
          if (found) setCalculator(found);
          else setError(`No published quote calculator found for "/quote/${slug}".`);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load quote calculator.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between no-print">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>QuoteSnap Home</span>
        </button>
        <span className="text-xs font-mono text-slate-500">/quote/{slug}</span>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4 animate-pulse">
            <div className="h-6 bg-slate-200 rounded w-1/3" />
            <div className="h-4 bg-slate-100 rounded w-2/3" />
            <div className="h-48 bg-slate-100 rounded-xl" />
          </div>
        ) : error || !calculator ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Quote Portal Unavailable</h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {error || 'This quote link could not be loaded.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onNavigateHome}
                className="min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg"
              >
                Return Home
              </button>
              {!isFirebaseConfigured() && (
                <button
                  type="button"
                  onClick={onOpenFirebaseConfig}
                  className="min-h-[42px] px-5 py-2 text-xs font-semibold text-slate-900 border border-slate-300 rounded-lg"
                >
                  Configure Firebase
                </button>
              )}
            </div>
          </div>
        ) : (
          <InteractiveQuotePortal
            calculator={calculator}
            rateState={rateState}
            isDemo={slug === 'apex-studio-demo'}
            onNavigateHome={onNavigateHome}
          />
        )}
      </main>

      <footer className="py-5 text-center text-xs text-slate-400 no-print">
        Automated Proposal & Instant Quote powered by QuoteSnap
      </footer>
    </div>
  );
};
