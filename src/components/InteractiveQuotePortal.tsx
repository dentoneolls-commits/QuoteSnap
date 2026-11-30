import React, { useState, useMemo } from 'react';
import {
  Printer,
  CheckCircle2,
  ExternalLink,
  Minus,
  Plus,
  FileSignature,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import type { QuoteCalculator, QuoteSelectedItem, QuoteRecord } from '../types';
import {
  convertAmount,
  formatCurrency,
  getExchangeMultiplier,
  type ExchangeRateState,
} from '../services/currencyService';
import { CurrencySelector } from './CurrencySelector';
import { createPublicQuoteAndLead } from '../services/firestoreService';
import { isFirebaseConfigured } from '../firebase';

interface InteractiveQuotePortalProps {
  calculator: QuoteCalculator;
  rateState: ExchangeRateState;
  isDemo?: boolean;
  onNavigateHome?: () => void;
}

function getSafeExternalUrl(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export const InteractiveQuotePortal: React.FC<InteractiveQuotePortalProps> = ({
  calculator,
  rateState,
  isDemo = false,
  onNavigateHome,
}) => {
  const [clientCurrency, setClientCurrency] = useState<string>(calculator.baseCurrency || 'USD');

  const [answers, setAnswers] = useState<Record<string, string | number | boolean>>(() => {
    const initial: Record<string, string | number | boolean> = {};
    for (const q of calculator.questions) {
      if (q.type === 'select' && q.options && q.options.length > 0) {
        initial[q.id] = q.options[0].id;
      } else if (q.type === 'slider' || q.type === 'quantity') {
        initial[q.id] = q.defaultValue ?? q.min ?? 1;
      } else if (q.type === 'addon') {
        initial[q.id] = false;
      }
    }
    return initial;
  });

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [signatureName, setSignatureName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [acceptedQuote, setAcceptedQuote] = useState<QuoteRecord | null>(null);

  const selectedItems: QuoteSelectedItem[] = useMemo(() => {
    const items: QuoteSelectedItem[] = [];
    for (const q of calculator.questions) {
      const val = answers[q.id];
      if (q.type === 'select' && q.options) {
        const opt = q.options.find((o) => o.id === val) || q.options[0];
        if (opt) {
          items.push({
            questionId: q.id,
            questionLabel: q.label,
            selectionLabel: opt.label,
            amountBase: Number(opt.price) || 0,
          });
        }
      } else if (q.type === 'slider' || q.type === 'quantity') {
        const qty = Number(val) || 0;
        const unitPrice = Number(q.unitPrice) || 0;
        if (qty > 0) {
          items.push({
            questionId: q.id,
            questionLabel: q.label,
            selectionLabel: `${qty} ${q.unitLabel || 'units'}`,
            amountBase: qty * unitPrice,
          });
        }
      } else if (q.type === 'addon') {
        if (val === true) {
          items.push({
            questionId: q.id,
            questionLabel: q.label,
            selectionLabel: 'Included',
            amountBase: Number(q.price) || 0,
          });
        }
      }
    }
    return items;
  }, [calculator.questions, answers]);

  const baseTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.amountBase, 0),
    [selectedItems]
  );

  const exchangeRate = getExchangeMultiplier(
    calculator.baseCurrency,
    clientCurrency,
    rateState.rates
  );

  const convertedTotal = convertAmount(
    baseTotal,
    calculator.baseCurrency,
    clientCurrency,
    rateState.rates
  );

  const depositPct = Math.min(100, Math.max(0, Number(calculator.depositPercentage) || 30));
  const depositAmountConverted = (convertedTotal * depositPct) / 100;

  const brandColor = /^#[0-9A-Fa-f]{6}$/.test(calculator.brandColor || '')
    ? calculator.brandColor
    : '#059669';

  const safeDepositLink = getSafeExternalUrl(calculator.depositLink);

  const handleAcceptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!clientName.trim() || !clientEmail.trim()) {
      setSubmitError('Please enter your full name and email address.');
      return;
    }
    if (!signatureName.trim()) {
      setSubmitError('Please type your full legal name to digitally sign this proposal.');
      return;
    }

    setSubmitting(true);
    const now = new Date().toISOString();

    const payload: Omit<QuoteRecord, 'id'> = {
      uid: calculator.uid,
      calculatorId: calculator.id,
      calculatorSlug: calculator.slug,
      calculatorTitle: calculator.title,
      businessName: calculator.businessName,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: clientPhone.trim(),
      notes: notes.trim(),
      selectedItems,
      baseCurrency: calculator.baseCurrency,
      baseTotal,
      clientCurrency,
      exchangeRate,
      convertedTotal,
      depositPercentage: depositPct,
      depositAmountConverted,
      signatureName: signatureName.trim(),
      signedAt: now,
      status: 'accepted',
      depositStatus: 'pending_verification',
      createdAt: now,
    };

    try {
      if (!isDemo && isFirebaseConfigured() && calculator.uid !== 'demo-owner') {
        const quoteId = await createPublicQuoteAndLead(payload);
        setAcceptedQuote({ ...payload, id: quoteId });
      } else {
        setAcceptedQuote({ ...payload, id: `demo-${Date.now()}` });
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit quote. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummary = encodeURIComponent(
    `Hi ${calculator.businessName}, I have digitally signed and accepted the proposal "${calculator.title}" for ${formatCurrency(
      convertedTotal,
      clientCurrency
    )} (${depositPct}% deposit: ${formatCurrency(
      depositAmountConverted,
      clientCurrency
    )}). Signed by: ${acceptedQuote?.signatureName || signatureName}.`
  );

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden print-container">
      {/* Branded Header */}
      <div className="px-6 py-6 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          {getSafeExternalUrl(calculator.logoUrl) ? (
            <img
              src={getSafeExternalUrl(calculator.logoUrl) || ''}
              alt={`${calculator.businessName} logo`}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
            />
          ) : (
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0"
              style={{ backgroundColor: brandColor }}
            >
              {calculator.businessName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">{calculator.businessName}</span>
              {calculator.contactEmail && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{calculator.contactEmail}</span>
                </>
              )}
              {calculator.contactPhone && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{calculator.contactPhone}</span>
                </>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
              {calculator.title}
            </h2>
            {calculator.description && (
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">{calculator.description}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          {calculator.allowCurrencyToggle && (
            <CurrencySelector
              value={clientCurrency}
              onChange={setClientCurrency}
              baseCurrency={calculator.baseCurrency}
              rates={rateState.rates}
              rateSource={rateState.source}
              label="View quote in your currency"
            />
          )}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Interactive Configurator */}
        <div className="lg:col-span-7 p-6 space-y-6 border-b lg:border-b-0 lg:border-r border-slate-200 no-print">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              1. Configure Your Scope
            </h3>
            <span className="text-xs text-slate-500 font-mono-nums">
              Base: {calculator.baseCurrency}
            </span>
          </div>

          <div className="space-y-5">
            {calculator.questions.map((q) => {
              const val = answers[q.id];

              if (q.type === 'select' && q.options) {
                return (
                  <div key={q.id} className="space-y-2">
                    <label className="block text-sm font-semibold text-slate-900">
                      {q.label}
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt) => {
                        const selected = val === opt.id;
                        const convertedOptPrice = convertAmount(
                          opt.price,
                          calculator.baseCurrency,
                          clientCurrency,
                          rateState.rates
                        );
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            className={`min-h-[48px] w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-colors ${
                              selected
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400'
                            }`}
                          >
                            <span className="text-sm font-medium pr-3">{opt.label}</span>
                            <span
                              className={`text-sm font-semibold font-mono-nums shrink-0 ${
                                selected ? 'text-emerald-300' : 'text-slate-700'
                              }`}
                            >
                              {formatCurrency(convertedOptPrice, clientCurrency)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              if (q.type === 'slider') {
                const currentNum = Number(val) ?? q.min ?? 1;
                const unitConverted = convertAmount(
                  q.unitPrice || 0,
                  calculator.baseCurrency,
                  clientCurrency,
                  rateState.rates
                );
                return (
                  <div key={q.id} className="space-y-2.5 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={`slider-${q.id}`} className="text-sm font-semibold text-slate-900">
                        {q.label}
                      </label>
                      <span className="text-sm font-bold text-slate-900 font-mono-nums">
                        {currentNum} {q.unitLabel || 'units'}
                      </span>
                    </div>
                    <input
                      id={`slider-${q.id}`}
                      type="range"
                      min={q.min ?? 0}
                      max={q.max ?? 20}
                      step={q.step ?? 1}
                      value={currentNum}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: Number(e.target.value) }))
                      }
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                    <div className="flex items-center justify-between text-xs text-slate-500 font-mono-nums">
                      <span>
                        {q.min ?? 0} {q.unitLabel || 'units'}
                      </span>
                      <span>
                        {formatCurrency(unitConverted, clientCurrency)} / {q.unitLabel || 'unit'}
                      </span>
                      <span>
                        {q.max ?? 20} {q.unitLabel || 'units'}
                      </span>
                    </div>
                  </div>
                );
              }

              if (q.type === 'quantity') {
                const currentQty = Number(val) ?? 0;
                const min = q.min ?? 0;
                const max = q.max ?? 50;
                const unitConverted = convertAmount(
                  q.unitPrice || 0,
                  calculator.baseCurrency,
                  clientCurrency,
                  rateState.rates
                );
                return (
                  <div
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-200"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{q.label}</p>
                      <p className="text-xs text-slate-500 font-mono-nums">
                        {formatCurrency(unitConverted, clientCurrency)} per {q.unitLabel || 'unit'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease ${q.label}`}
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: Math.max(min, currentQty - (q.step ?? 1)),
                          }))
                        }
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-12 text-center text-sm font-bold text-slate-900 font-mono-nums">
                        {currentQty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${q.label}`}
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: Math.min(max, currentQty + (q.step ?? 1)),
                          }))
                        }
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              }

              if (q.type === 'addon') {
                const checked = val === true;
                const addonConverted = convertAmount(
                  q.price || 0,
                  calculator.baseCurrency,
                  clientCurrency,
                  rateState.rates
                );
                return (
                  <label
                    key={q.id}
                    className={`min-h-[52px] flex items-center justify-between gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? 'border-emerald-600 bg-emerald-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.checked }))
                        }
                        className="w-5 h-5 rounded accent-emerald-600 cursor-pointer"
                      />
                      <span className="text-sm font-semibold text-slate-900">{q.label}</span>
                    </div>
                    <span className="text-sm font-semibold text-slate-900 font-mono-nums shrink-0">
                      + {formatCurrency(addonConverted, clientCurrency)}
                    </span>
                  </label>
                );
              }

              return null;
            })}
          </div>
        </div>

        {/* Right: Live Proposal Summary, PDF Export, Digital Signature & Deposit */}
        <div className="lg:col-span-5 p-6 flex flex-col justify-between bg-slate-50/40 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                2. Instant Proposal Summary
              </h3>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 no-print"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Download / Print PDF</span>
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {selectedItems.length === 0 ? (
                <p className="p-4 text-sm text-slate-500">
                  Select at least one option to compute your live quote.
                </p>
              ) : (
                selectedItems.map((item) => {
                  const itemConverted = convertAmount(
                    item.amountBase,
                    calculator.baseCurrency,
                    clientCurrency,
                    rateState.rates
                  );
                  return (
                    <div
                      key={item.questionId}
                      className="px-4 py-3 flex items-start justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{item.questionLabel}</p>
                        <p className="text-xs text-slate-500">{item.selectionLabel}</p>
                      </div>
                      <span className="font-semibold text-slate-900 font-mono-nums shrink-0">
                        {formatCurrency(itemConverted, clientCurrency)}
                      </span>
                    </div>
                  );
                })
              )}

              <div className="p-4 bg-slate-50/80 space-y-2">
                <div className="flex items-center justify-between text-base font-bold text-slate-900">
                  <span>Total Estimate ({clientCurrency})</span>
                  <span className="text-xl font-mono-nums">
                    {formatCurrency(convertedTotal, clientCurrency)}
                  </span>
                </div>

                {clientCurrency !== calculator.baseCurrency && (
                  <div className="flex items-center justify-between text-xs text-slate-500 font-mono-nums">
                    <span>Base Currency Equivalent ({calculator.baseCurrency})</span>
                    <span>{formatCurrency(baseTotal, calculator.baseCurrency)}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm">
                  <span className="font-medium text-emerald-800">
                    Required Booking Deposit ({depositPct}%)
                  </span>
                  <span className="font-bold text-emerald-700 font-mono-nums">
                    {formatCurrency(depositAmountConverted, clientCurrency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Client Sign & Accept Form OR Accepted Confirmation */}
          {acceptedQuote ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    Proposal Accepted & Digitally Signed
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5 font-mono-nums">
                    Signed by {acceptedQuote.signatureName} ·{' '}
                    {new Date(acceptedQuote.signedAt || '').toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-emerald-200 rounded-lg p-4 space-y-2 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">
                  Deposit Due to Lock Booking: {formatCurrency(depositAmountConverted, clientCurrency)}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                  {calculator.paymentInstructions}
                </p>
                {safeDepositLink && (
                  <a
                    href={safeDepositLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                  >
                    <span>Pay Deposit Now</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Signed PDF</span>
                </button>
                <a
                  href={`https://wa.me/?text=${whatsappSummary}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 rounded-lg"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Send via WhatsApp</span>
                </a>
                {onNavigateHome && (
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    className="min-h-[40px] px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 underline ml-auto"
                  >
                    Back to Home
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleAcceptSubmit} className="space-y-3.5 no-print">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <FileSignature className="w-4 h-4 text-emerald-600" />
                <span>3. Digital Signature & Deposit Lock</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Alex Mwangi"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="alex@client.com"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+254 712 345 678"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Typed Digital Signature
                  </label>
                  <input
                    type="text"
                    required
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                    placeholder="Type full name to sign"
                    className="w-full min-h-[42px] px-3 py-2 text-sm italic bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Project Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred start date or special requirements"
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {submitError && (
                <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || baseTotal <= 0}
                className="w-full min-h-[48px] px-5 py-3 text-sm font-semibold text-white rounded-xl transition-colors disabled:opacity-60"
                style={{ backgroundColor: brandColor }}
              >
                {submitting
                  ? 'Recording Signed Proposal...'
                  : `Accept Quote & Pay ${formatCurrency(depositAmountConverted, clientCurrency)} Deposit`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
