import React, { useState } from 'react';
import {
  ArrowRight,
  Download,
  Check,
  ExternalLink,
  ImageOff,
} from 'lucide-react';
import { DEMO_CALCULATOR } from '../data/demoData';
import {
  convertAmount,
  formatCurrency,
  type ExchangeRateState,
} from '../services/currencyService';
import { CurrencySelector } from './CurrencySelector';
import { InteractiveQuotePortal } from './InteractiveQuotePortal';

interface LandingPageProps {
  rateState: ExchangeRateState;
  isAuthenticated: boolean;
  onStartTrial: () => void;
  onLogin: () => void;
  onOpenDashboard: () => void;
  onOpenPWAInstall: () => void;
  onOpenPublicDemo: () => void;
  onOpenFirebaseConfig: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  rateState,
  isAuthenticated,
  onStartTrial,
  onLogin,
  onOpenDashboard,
  onOpenPWAInstall,
  onOpenPublicDemo,
  onOpenFirebaseConfig,
}) => {
  const [pricingCurrency, setPricingCurrency] = useState('USD');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const proMonthlyConverted = convertAmount(149, 'USD', pricingCurrency, rateState.rates);
  const kesEquivalent = convertAmount(149, 'USD', 'KES', rateState.rates);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            QuoteSnap
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#live-demo"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Live Demo
            </a>
            <a
              href="#pricing"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <button
              type="button"
              onClick={onOpenPWAInstall}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Install App
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0"
              >
                Open Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartTrial}
                className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg whitespace-nowrap shrink-0"
              >
                Start Free Trial
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span>Contractors</span>
                <span aria-hidden="true">·</span>
                <span>Agencies</span>
                <span aria-hidden="true">·</span>
                <span>Freelancers</span>
                <span aria-hidden="true">·</span>
                <span>Event Planners</span>
              </div>

              <h1
                className="font-display font-extrabold tracking-tight text-slate-900 leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Turn Website Visitors into Paying Clients in 60 Seconds
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Generate branded instant quotes, multi-currency proposals, digital signatures, and upfront deposit links automatically—built for mobile-first service teams worldwide.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={isAuthenticated ? onOpenDashboard : onStartTrial}
                  className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>
                    {isAuthenticated ? 'Go to Your Workspace' : 'Start Your 1-Week Free Trial'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenPWAInstall}
                  className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Install App (PWA)</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                <span>7-day free trial with instant signup</span>
                <span aria-hidden="true">·</span>
                <span>No upfront payment</span>
                {!isAuthenticated && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={onLogin}
                      className="font-semibold text-slate-800 hover:underline"
                    >
                      Existing member? Sign in
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/quotesnap_studio_hero_1796046098906.jpg"
                    alt="Agency principal and client reviewing a proposal and instant quote on a tablet"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-900 to-slate-800 text-white text-center space-y-3">
                    <ImageOff className="w-8 h-8 text-emerald-400" />
                    <p className="font-display font-bold text-lg">
                      Instant Branded Proposals & Deposit Links
                    </p>
                    <p className="text-xs text-slate-300 max-w-xs">
                      Configure scope, convert to any global currency, capture a digital signature, and collect booking deposits automatically.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip below Hero */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/50">
            <div className="p-5">
              <p className="text-xs text-slate-500">Quote Generation Speed</p>
              <p className="text-xl font-bold text-slate-900 mt-1 font-mono-nums">60 Seconds</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Global Currencies</p>
              <p className="text-xl font-bold text-slate-900 mt-1 font-mono-nums">24+ Live Rates</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Trial Access Window</p>
              <p className="text-xl font-bold text-slate-900 mt-1 font-mono-nums">7 Days Free</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Offline Readiness</p>
              <p className="text-xl font-bold text-slate-900 mt-1 font-mono-nums">Standalone PWA</p>
            </div>
          </div>
        </section>

        {/* Capabilities Section */}
        <section id="capabilities" className="border-t border-slate-200 bg-slate-50/60 py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Built to turn inbound inquiries into signed deposits without manual back-and-forth
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
                <h3 className="text-base font-bold text-slate-900">
                  01. Custom Interactive Quote Calculators
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Build branded pricing calculators with service dropdowns, quantity steppers, scope sliders, and optional add-ons. Share via WhatsApp, email, or embed directly on your website via a clean public <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">/quote/[slug]</code> URL.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
                <h3 className="text-base font-bold text-slate-900">
                  02. Built-in Worldwide Currency Converter
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Quote in your home currency (USD, KES, EUR, GBP, NGN, ZAR, INR, AED, and more) while letting international clients toggle their local currency in real time with cached offline fallback exchange rates.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
                <h3 className="text-base font-bold text-slate-900">
                  03. Instant PDF Proposals & Digital Signatures
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Every selection produces an itemized proposal summary ready for PDF print export, typed legal signature with timestamp, and automatic upfront deposit calculation (30% or 50%) to lock in the booking.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5">
                <h3 className="text-base font-bold text-slate-900">
                  04. Real-Time Pipeline & M-Pesa Pochi Billing
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Monitor total quotes generated, conversion rate, signature status, and total pipeline value in your primary currency. Renew effortlessly via M-Pesa Pochi la Biashara with rapid verification.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Interactive Quote & Currency Converter Sandbox */}
        <section id="live-demo" className="border-t border-slate-200 py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Try a Live Client Quote Portal
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Toggle currencies, adjust project scope, and test the live deposit calculator below.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPublicDemo}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <span>Open Standalone /quote/apex-studio-demo</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <InteractiveQuotePortal
              calculator={DEMO_CALCULATOR}
              rateState={rateState}
              isDemo={true}
            />
          </div>
        </section>

        {/* Pricing Section with Worldwide Currency Converter */}
        <section id="pricing" className="border-t border-slate-200 bg-slate-50/60 py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Transparent Global Pricing
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Every new workspace starts with a full 7-day free trial—no card required upfront. Preview the monthly Pro Plan in your local currency below.
                </p>

                <div className="pt-2">
                  <CurrencySelector
                    value={pricingCurrency}
                    onChange={setPricingCurrency}
                    baseCurrency="USD"
                    rates={rateState.rates}
                    rateSource={rateState.source}
                    label="Convert $149/month to your local currency"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-5 border-b border-slate-200">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      QuoteSnap Pro — For Growing Service Businesses
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      7 days free, then billed monthly ({formatCurrency(19500, 'KES')} via M-Pesa Pochi la Biashara or $149 USD)
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-3xl font-extrabold text-slate-900 font-mono-nums">
                      {formatCurrency(proMonthlyConverted, pricingCurrency)}
                    </span>
                    <span className="text-sm text-slate-500"> / month</span>
                    {pricingCurrency !== 'USD' && (
                      <p className="text-xs text-slate-500 font-mono-nums">
                        Base price: $149.00 USD (~{formatCurrency(kesEquivalent, 'KES')})
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                  <div className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Unlimited branded quote calculators & public /quote/[slug] links</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Live 24+ Worldwide Currency Converter with offline rate cache</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Digital client signatures, timestamps & instant PDF proposal export</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Automated Deals & Leads Pipeline synced in real time</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={isAuthenticated ? onOpenDashboard : onStartTrial}
                    className="min-h-[48px] px-6 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl whitespace-nowrap"
                  >
                    {isAuthenticated ? 'Manage Subscription in Dashboard' : 'Start Your 1-Week Free Trial'}
                  </button>
                  <span className="text-xs text-slate-500">
                    M-Pesa Pochi la Biashara: 0707312715
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-slate-900">QuoteSnap</span>
            <span aria-hidden="true">·</span>
            <span>Automated Proposal & Instant Quote Engine</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onOpenPublicDemo}
              className="hover:text-slate-900 underline"
            >
              Demo Quote Portal
            </button>
            <button
              type="button"
              onClick={onOpenPWAInstall}
              className="hover:text-slate-900 underline"
            >
              Install App (PWA)
            </button>
            <button
              type="button"
              onClick={onOpenFirebaseConfig}
              className="hover:text-slate-900 underline"
            >
              Firebase Config
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
