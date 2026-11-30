import React, { useState } from 'react';
import { CheckCircle2, Clock, AlertCircle, Smartphone } from 'lucide-react';
import type { UserProfile, PaymentRecord } from '../types';
import {
  convertAmount,
  formatCurrency,
  type ExchangeRateState,
} from '../services/currencyService';
import { CurrencySelector } from './CurrencySelector';
import { submitMpesaPayment } from '../services/firestoreService';

interface BillingViewProps {
  profile: UserProfile;
  payments: PaymentRecord[];
  rateState: ExchangeRateState;
}

export const BillingView: React.FC<BillingViewProps> = ({
  profile,
  payments,
  rateState,
}) => {
  const [displayCurrency, setDisplayCurrency] = useState('KES');
  const [mpesaCode, setMpesaCode] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const convertedPrice = convertAmount(149, 'USD', displayCurrency, rateState.rates);
  const fixedKesAmount = 19500;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const code = mpesaCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{6,20}$/.test(code)) {
      setError('Enter a valid M-Pesa Transaction Code (e.g. SJK892L10P).');
      return;
    }
    if (senderPhone.trim().length < 9) {
      setError('Enter the sender M-Pesa phone number.');
      return;
    }

    setSubmitting(true);
    try {
      await submitMpesaPayment({
        uid: profile.uid,
        userEmail: profile.email,
        mpesaCode: code,
        senderPhone: senderPhone.trim(),
        amountKES: fixedKesAmount,
        amountUSD: 149,
      });
      setMpesaCode('');
      setSenderPhone('');
      setSuccessMsg(
        `Transaction ${code} submitted! An administrator will verify and activate your 30-day Pro plan shortly.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Subscription & M-Pesa Pochi la Biashara Billing
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Upgrade to QuoteSnap Pro ($149/month or KES 19,500/month) for 30 days of unlimited quote links.
          </p>
        </div>
        <CurrencySelector
          value={displayCurrency}
          onChange={setDisplayCurrency}
          baseCurrency="USD"
          rates={rateState.rates}
          rateSource={rateState.source}
          label="Preview Pro Plan in Currency"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* M-Pesa Pochi la Biashara Payment Instructions */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                M-Pesa Direct Settlement
              </p>
              <h3 className="text-lg font-bold text-slate-900 mt-1">
                Pay via M-Pesa Pochi la Biashara
              </h3>
            </div>
            <div className="text-right">
              <p className="text-xl font-extrabold text-slate-900 font-mono-nums">
                {formatCurrency(convertedPrice, displayCurrency)}
              </p>
              <p className="text-xs text-slate-500 font-mono-nums">$149 USD / month</p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Payment Method</span>
              <span className="font-bold text-slate-900">M-Pesa &rarr; Pochi la Biashara</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Pochi la Biashara Number</span>
              <span className="font-bold text-emerald-700 font-mono text-base">0707312715</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Amount Payable</span>
              <span className="font-bold text-slate-900 font-mono-nums">
                KES 19,500 ($149 USD equivalent)
              </span>
            </div>
          </div>

          <ol className="space-y-2 text-xs text-slate-600 leading-relaxed">
            <li>1. Open M-Pesa on your phone (SIM Toolkit or M-Pesa App).</li>
            <li>2. Select <strong>Lipa na M-Pesa</strong> &rarr; <strong>Pochi la Biashara</strong>.</li>
            <li>3. Enter Phone Number <strong className="font-mono text-slate-900">0707312715</strong>.</li>
            <li>4. Enter Amount <strong className="font-mono text-slate-900">19500</strong> and confirm with your M-Pesa PIN.</li>
            <li>5. Paste the SMS confirmation code (e.g., <strong className="font-mono">SJK892L10P</strong>) in the verification form.</li>
          </ol>
        </div>

        {/* Verification Form */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Submit M-Pesa Payment Verification
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Submissions are recorded to Firestore <code className="font-mono">payments</code> with status <code className="font-mono">pending</code> for 1-click admin activation.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="mpesa-code" className="block text-xs font-semibold text-slate-700 mb-1">
                M-Pesa Transaction Code
              </label>
              <input
                id="mpesa-code"
                type="text"
                required
                value={mpesaCode}
                onChange={(e) => setMpesaCode(e.target.value.toUpperCase())}
                placeholder="e.g. SJK892L10P"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="sender-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Sender M-Pesa Phone Number
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="sender-phone"
                  type="tel"
                  required
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="0712345678"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl"
            >
              {submitting ? 'Submitting Verification...' : 'Submit M-Pesa Code for Verification'}
            </button>
          </form>
        </div>
      </div>

      {/* User's Payment Submissions */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Your Payment Submissions</h3>
        </div>
        {payments.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No M-Pesa verification codes submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">M-Pesa Code</th>
                  <th className="py-3 px-4">Sender Phone</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                      {p.mpesaCode}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{p.senderPhone}</td>
                    <td className="py-3 px-4 text-right font-mono-nums text-slate-900">
                      KES {p.amountKES.toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      {p.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approved (30d Active)
                        </span>
                      ) : p.status === 'rejected' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Rejected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                          <Clock className="w-3.5 h-3.5" />
                          Pending Review
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 font-mono-nums">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
