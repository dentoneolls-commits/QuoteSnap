import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Wrench,
  CreditCard,
  ShieldCheck,
  LogOut,
  Download,
  Database,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
} from 'lucide-react';
import type {
  UserProfile,
  QuoteCalculator,
  QuoteRecord,
  LeadRecord,
  PaymentRecord,
  SeoSettings,
} from '../types';
import {
  convertAmount,
  formatCurrency,
  SUPPORTED_CURRENCIES,
  type ExchangeRateState,
} from '../services/currencyService';
import {
  updateUserPrimaryCurrency,
  updateQuoteDepositStatus,
  toggleSelfAdminRole,
} from '../services/firestoreService';
import { QuoteBuilder } from './QuoteBuilder';
import { BillingView } from './BillingView';
import { AdminPanel } from './AdminPanel';

interface DashboardProps {
  profile: UserProfile;
  calculators: QuoteCalculator[];
  quotes: QuoteRecord[];
  leads: LeadRecord[];
  userPayments: PaymentRecord[];
  allPayments: PaymentRecord[];
  seoSettings: SeoSettings | null;
  rateState: ExchangeRateState;
  onLogout: () => void;
  onOpenLanding: () => void;
  onOpenPWAInstall: () => void;
  onOpenFirebaseConfig: () => void;
  onOpenPublicQuote: (slug: string) => void;
}

type DashboardTab = 'pipeline' | 'builder' | 'billing' | 'admin';

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  calculators,
  quotes,
  userPayments,
  allPayments,
  seoSettings,
  rateState,
  onLogout,
  onOpenLanding,
  onOpenPWAInstall,
  onOpenFirebaseConfig,
  onOpenPublicQuote,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('pipeline');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'accepted' | 'paid'>('all');

  const nowMs = Date.now();
  const trialEndsMs = new Date(profile.trial_ends_at).getTime();
  const subExpiresMs = profile.subscription_expires_at
    ? new Date(profile.subscription_expires_at).getTime()
    : 0;

  const isProActive =
    profile.subscription_status === 'active' && subExpiresMs > nowMs;
  const trialDaysLeft = Math.max(
    0,
    Math.ceil((trialEndsMs - nowMs) / (1000 * 60 * 60 * 24))
  );
  const proDaysLeft = isProActive
    ? Math.max(0, Math.ceil((subExpiresMs - nowMs) / (1000 * 60 * 60 * 24)))
    : 0;
  const isTrialExpired = !isProActive && nowMs > trialEndsMs;
  const isTrialLocked = isTrialExpired;

  const primaryCurrency = profile.primaryCurrency || 'USD';

  const kpis = useMemo(() => {
    const totalQuotes = quotes.length;
    const acceptedQuotes = quotes.filter((q) => q.status === 'accepted').length;
    const conversionRate =
      totalQuotes > 0 ? Math.round((acceptedQuotes / totalQuotes) * 100) : 0;

    const totalPipelinePrimary = quotes.reduce((sum, q) => {
      return (
        sum +
        convertAmount(q.baseTotal, q.baseCurrency, primaryCurrency, rateState.rates)
      );
    }, 0);

    return {
      totalQuotes,
      acceptedQuotes,
      conversionRate,
      totalPipelinePrimary,
    };
  }, [quotes, primaryCurrency, rateState.rates]);

  const filteredQuotes = useMemo(() => {
    return quotes.filter((q) => {
      if (statusFilter === 'accepted' && q.status !== 'accepted') return false;
      if (statusFilter === 'paid' && q.depositStatus !== 'paid') return false;
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        return (
          q.clientName.toLowerCase().includes(term) ||
          q.clientEmail.toLowerCase().includes(term) ||
          q.calculatorTitle.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [quotes, searchTerm, statusFilter]);

  const isAdmin =
    profile.role === 'admin' ||
    profile.email.toLowerCase() ===
      (import.meta.env.VITE_ADMIN_EMAIL || 'dentoneolls@gmail.com').toLowerCase();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col pb-20 lg:pb-0">
      {/* Top Trial / Subscription Countdown Banner */}
      <div
        className={`px-4 py-2 text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
          isProActive
            ? 'bg-emerald-950 text-emerald-100'
            : isTrialExpired
            ? 'bg-red-900 text-red-50'
            : 'bg-slate-900 text-slate-100'
        }`}
      >
        <div className="flex items-center gap-2">
          {isProActive ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                QuoteSnap Pro Active · <span className="font-mono-nums">{proDaysLeft}</span> Days Remaining
              </span>
            </>
          ) : profile.subscription_status === 'pending' ? (
            <>
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                M-Pesa payment submitted · Pending admin verification ({trialDaysLeft} trial days left)
              </span>
            </>
          ) : isTrialExpired ? (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                Your 7-Day Free Trial has expired — Upgrade via M-Pesa Pochi la Biashara to unlock new public quote links
              </span>
            </>
          ) : (
            <>
              <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <span className="font-mono-nums font-bold">{trialDaysLeft}</span> Days Left in Your Free Trial
              </span>
            </>
          )}
        </div>

        {!isProActive && (
          <button
            type="button"
            onClick={() => setActiveTab('billing')}
            className="underline font-semibold hover:text-emerald-300 whitespace-nowrap"
          >
            Upgrade to Pro ($149 / KES 19,500)
          </button>
        )}
      </div>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-5">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onOpenLanding}
                className="text-lg font-extrabold tracking-tight text-slate-900"
              >
                QuoteSnap
              </button>
              <span className="text-xs text-slate-500 truncate max-w-[100px]">
                {profile.businessName}
              </span>
            </div>

            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab('pipeline')}
                className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 text-sm font-semibold rounded-xl transition-colors ${
                  activeTab === 'pipeline'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Deals Pipeline</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('builder')}
                className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 text-sm font-semibold rounded-xl transition-colors ${
                  activeTab === 'builder'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>Quote Builder</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('billing')}
                className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 text-sm font-semibold rounded-xl transition-colors ${
                  activeTab === 'billing'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>Billing & M-Pesa</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 text-sm font-semibold rounded-xl transition-colors ${
                  activeTab === 'admin'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin & SEO</span>
              </button>
            </nav>
          </div>

          <div className="space-y-2 pt-5 border-t border-slate-200">
            <p className="text-xs text-slate-500 truncate px-2">{profile.email}</p>
            <button
              type="button"
              onClick={onOpenPWAInstall}
              className="w-full min-h-[38px] flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install App (PWA)</span>
            </button>
            <button
              type="button"
              onClick={onOpenFirebaseConfig}
              className="w-full min-h-[38px] flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Firebase Config</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full min-h-[38px] flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Mobile Header */}
          <header className="lg:hidden bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onOpenLanding}
              className="text-base font-extrabold text-slate-900 whitespace-nowrap"
            >
              QuoteSnap
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenPWAInstall}
                className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg"
              >
                Install
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-red-700 border border-red-200 rounded-lg"
              >
                Logout
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
            {activeTab === 'pipeline' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                      Quotes & Deals Pipeline
                    </h1>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Real-time client proposals, digital signatures, and deposit tracking.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor="primary-cur" className="text-xs font-medium text-slate-600">
                      Pipeline Currency:
                    </label>
                    <select
                      id="primary-cur"
                      value={primaryCurrency}
                      onChange={(e) =>
                        updateUserPrimaryCurrency(profile.uid, e.target.value)
                      }
                      className="min-h-[38px] px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
                    >
                      {SUPPORTED_CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 4 KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <p className="text-xs text-slate-500">Total Quotes Generated</p>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1 font-mono-nums">
                      {kpis.totalQuotes}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <p className="text-xs text-slate-500">Quotes Accepted</p>
                    <p className="text-2xl font-extrabold text-emerald-700 mt-1 font-mono-nums">
                      {kpis.acceptedQuotes}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <p className="text-xs text-slate-500">Conversion Rate</p>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1 font-mono-nums">
                      {kpis.conversionRate}%
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <p className="text-xs text-slate-500">
                      Total Pipeline ({primaryCurrency})
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900 mt-1 font-mono-nums truncate">
                      {formatCurrency(kpis.totalPipelinePrimary, primaryCurrency)}
                    </p>
                  </div>
                </div>

                {/* Search & Segmented Filter */}
                <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search client name, email, or service..."
                        className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setStatusFilter('all')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                          statusFilter === 'all'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        All Quotes
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatusFilter('accepted')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                          statusFilter === 'accepted'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        Signed
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatusFilter('paid')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                          statusFilter === 'paid'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        Deposit Paid
                      </button>
                    </div>
                  </div>

                  {filteredQuotes.length === 0 ? (
                    <div className="p-10 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-900">
                        No client quotes recorded yet
                      </p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto">
                        Create a quote calculator in the Quote Builder tab and share your public link so clients can configure scope and sign proposals.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('builder')}
                        className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                      >
                        Open Quote Builder
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <th className="py-3 px-4">Client Lead</th>
                            <th className="py-3 px-4">Selected Services</th>
                            <th className="py-3 px-4 text-right">Quote Amount</th>
                            <th className="py-3 px-4">Currency</th>
                            <th className="py-3 px-4">Signature</th>
                            <th className="py-3 px-4">Deposit Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredQuotes.map((q) => (
                            <tr key={q.id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-slate-900">{q.clientName}</p>
                                <p className="text-xs text-slate-500">
                                  {q.clientEmail}
                                  {q.clientPhone ? ` · ${q.clientPhone}` : ''}
                                </p>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                                {q.selectedItems
                                  .map((i) => `${i.questionLabel}: ${i.selectionLabel}`)
                                  .join(', ')}
                              </td>
                              <td className="py-3 px-4 text-right font-mono-nums font-bold text-slate-900">
                                {formatCurrency(q.convertedTotal, q.clientCurrency)}
                              </td>
                              <td className="py-3 px-4 font-mono text-xs text-slate-600">
                                {q.clientCurrency}
                              </td>
                              <td className="py-3 px-4 text-xs">
                                {q.signatureName ? (
                                  <div>
                                    <p className="font-semibold text-emerald-700">
                                      Signed: {q.signatureName}
                                    </p>
                                    <p className="text-slate-400 font-mono-nums">
                                      {q.signedAt
                                        ? new Date(q.signedAt).toLocaleDateString()
                                        : ''}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="text-slate-500">Unsigned</span>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuoteDepositStatus(
                                      q.id,
                                      q.depositStatus === 'paid'
                                        ? 'pending_verification'
                                        : 'paid'
                                    )
                                  }
                                  className={`min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-lg border ${
                                    q.depositStatus === 'paid'
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                      : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                                  }`}
                                >
                                  {q.depositStatus === 'paid'
                                    ? 'Deposit Paid'
                                    : 'Mark Deposit Paid'}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'builder' && (
              <QuoteBuilder
                uid={profile.uid}
                businessName={profile.businessName}
                email={profile.email}
                primaryCurrency={primaryCurrency}
                calculators={calculators}
                isTrialLocked={isTrialLocked}
                onGoToUpgrade={() => setActiveTab('billing')}
                onOpenPublicQuote={onOpenPublicQuote}
              />
            )}

            {activeTab === 'billing' && (
              <BillingView
                profile={profile}
                payments={userPayments}
                rateState={rateState}
              />
            )}

            {activeTab === 'admin' && (
              <div className="space-y-4">
                {!isAdmin && (
                  <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <span className="text-slate-700">
                      Current account role is <strong>user</strong>. Enable admin mode for your Firebase profile to verify M-Pesa payments and edit Google Search Console SEO settings (subject to your Firestore Rules).
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSelfAdminRole(profile.uid, profile.role)}
                      className="min-h-[36px] px-3 py-1.5 font-semibold text-white bg-slate-900 rounded-lg whitespace-nowrap shrink-0"
                    >
                      Switch to Admin Role
                    </button>
                  </div>
                )}
                <AdminPanel
                  profile={profile}
                  allPayments={allPayments}
                  calculators={calculators}
                  seoSettings={seoSettings}
                />
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 h-16">
        <button
          type="button"
          onClick={() => setActiveTab('pipeline')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeTab === 'pipeline' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span>Pipeline</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('builder')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeTab === 'builder' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <Wrench className="w-5 h-5" />
          <span>Builder</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('billing')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeTab === 'billing' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <CreditCard className="w-5 h-5" />
          <span>Billing</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('admin')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeTab === 'admin' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span>Admin</span>
        </button>
      </nav>
    </div>
  );
};
