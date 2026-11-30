import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Code2,
  Lock,
  Edit3,
  AlertCircle,
} from 'lucide-react';
import type { QuoteCalculator, QuoteQuestion, QuestionType } from '../types';
import { SUPPORTED_CURRENCIES } from '../services/currencyService';
import { createStarterCalculator } from '../data/demoData';
import { saveCalculator, deleteCalculator } from '../services/firestoreService';

interface QuoteBuilderProps {
  uid: string;
  businessName: string;
  email: string;
  primaryCurrency: string;
  calculators: QuoteCalculator[];
  isTrialLocked: boolean;
  onGoToUpgrade: () => void;
  onOpenPublicQuote: (slug: string) => void;
}

export const QuoteBuilder: React.FC<QuoteBuilderProps> = ({
  uid,
  businessName,
  email,
  primaryCurrency,
  calculators,
  isTrialLocked,
  onGoToUpgrade,
  onOpenPublicQuote,
}) => {
  const [editing, setEditing] = useState<
    (Omit<QuoteCalculator, 'id'> & { id?: string }) | null
  >(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [embedCalc, setEmbedCalc] = useState<QuoteCalculator | null>(null);

  const handleStartNew = () => {
    if (isTrialLocked) {
      onGoToUpgrade();
      return;
    }
    setError('');
    setEditing(createStarterCalculator(uid, businessName, email, primaryCurrency));
  };

  const handleEditExisting = (calc: QuoteCalculator) => {
    setError('');
    setEditing(JSON.parse(JSON.stringify(calc)));
  };

  const handleCopyLink = async (slug: string, id: string) => {
    const url = `${window.location.origin}/quote/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleAddQuestion = (type: QuestionType) => {
    if (!editing) return;
    const id = `q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    let newQ: QuoteQuestion;

    if (type === 'select') {
      newQ = {
        id,
        label: 'Service Option',
        type: 'select',
        required: true,
        options: [
          { id: `opt-${Date.now()}-1`, label: 'Standard Option', price: 250 },
          { id: `opt-${Date.now()}-2`, label: 'Premium Option', price: 650 },
        ],
      };
    } else if (type === 'slider') {
      newQ = {
        id,
        label: 'Scope Volume',
        type: 'slider',
        min: 1,
        max: 20,
        step: 1,
        defaultValue: 5,
        unitLabel: 'hours',
        unitPrice: 75,
      };
    } else if (type === 'quantity') {
      newQ = {
        id,
        label: 'Additional Units',
        type: 'quantity',
        min: 0,
        max: 25,
        step: 1,
        defaultValue: 1,
        unitLabel: 'units',
        unitPrice: 120,
      };
    } else {
      newQ = {
        id,
        label: 'Optional Add-on',
        type: 'addon',
        price: 195,
      };
    }

    setEditing({
      ...editing,
      questions: [...editing.questions, newQ],
    });
  };

  const handleUpdateQuestion = (index: number, patch: Partial<QuoteQuestion>) => {
    if (!editing) return;
    const next = [...editing.questions];
    next[index] = { ...next[index], ...patch };
    setEditing({ ...editing, questions: next });
  };

  const handleRemoveQuestion = (index: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      questions: editing.questions.filter((_, i) => i !== index),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError('');

    if (!editing.id && isTrialLocked) {
      setError('Your 7-day trial has expired. Upgrade via M-Pesa to publish new quote links.');
      return;
    }

    const cleanSlug = editing.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!cleanSlug) {
      setError('Please enter a valid URL slug.');
      return;
    }

    setSaving(true);
    try {
      await saveCalculator({
        ...editing,
        slug: cleanSlug,
      });
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save quote calculator.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCalculator(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete calculator.');
    }
  };

  if (editing) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {editing.id ? 'Edit Quote Calculator' : 'New Custom Quote Calculator'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize branding, worldwide currency conversion, deposit %, and interactive pricing questions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Back to Calculators
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              1. Branding & Public Link
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Calculator Title
                </label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Public URL Slug (/quote/[slug])
                </label>
                <input
                  type="text"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Name
                </label>
                <input
                  type="text"
                  required
                  value={editing.businessName}
                  onChange={(e) => setEditing({ ...editing, businessName: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Brand Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={editing.brandColor}
                      onChange={(e) => setEditing({ ...editing, brandColor: e.target.value })}
                      className="w-11 h-10 p-1 border border-slate-300 rounded-lg cursor-pointer"
                    />
                    <input
                      type="text"
                      value={editing.brandColor}
                      onChange={(e) => setEditing({ ...editing, brandColor: e.target.value })}
                      className="w-full min-h-[42px] px-2.5 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Logo URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={editing.logoUrl}
                    onChange={(e) => setEditing({ ...editing, logoUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={editing.contactEmail}
                  onChange={(e) => setEditing({ ...editing, contactEmail: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  value={editing.contactPhone}
                  onChange={(e) => setEditing({ ...editing, contactPhone: e.target.value })}
                  placeholder="+254 707 312 715"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Short Intro Description
              </label>
              <textarea
                rows={2}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              2. Currency Converter & Deposit Settings
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Base Pricing Currency
                </label>
                <select
                  value={editing.baseCurrency}
                  onChange={(e) => setEditing({ ...editing, baseCurrency: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Required Deposit (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editing.depositPercentage}
                  onChange={(e) =>
                    setEditing({ ...editing, depositPercentage: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex items-end">
                <label className="w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2 border border-slate-300 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.allowCurrencyToggle}
                    onChange={(e) =>
                      setEditing({ ...editing, allowCurrencyToggle: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    Enable Worldwide Currency Toggle for Clients
                  </span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deposit Payment Instructions (Shown After Signing)
                </label>
                <textarea
                  rows={2}
                  value={editing.paymentInstructions}
                  onChange={(e) =>
                    setEditing({ ...editing, paymentInstructions: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  External Payment / Checkout Link (Optional)
                </label>
                <input
                  type="url"
                  value={editing.depositLink}
                  onChange={(e) => setEditing({ ...editing, depositLink: e.target.value })}
                  placeholder="https://pay.example.com/deposit"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Interactive Pricing Questions */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                3. Interactive Pricing Questions ({editing.baseCurrency})
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddQuestion('select')}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-lg"
                >
                  + Dropdown
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuestion('slider')}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-lg"
                >
                  + Slider
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuestion('quantity')}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-lg"
                >
                  + Quantity
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuestion('addon')}
                  className="min-h-[36px] px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-lg"
                >
                  + Add-on
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {editing.questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500 uppercase">
                      Question {idx + 1} · {q.type}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center text-red-600 hover:bg-red-50 rounded-lg"
                      aria-label="Remove question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Question Label
                    </label>
                    <input
                      type="text"
                      required
                      value={q.label}
                      onChange={(e) => handleUpdateQuestion(idx, { label: e.target.value })}
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  {q.type === 'select' && q.options && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-700">Options & Base Price</p>
                      {q.options.map((opt, optIdx) => (
                        <div key={opt.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={opt.label}
                            onChange={(e) => {
                              const nextOpts = [...(q.options || [])];
                              nextOpts[optIdx] = { ...opt, label: e.target.value };
                              handleUpdateQuestion(idx, { options: nextOpts });
                            }}
                            className="flex-1 min-h-[38px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                            placeholder="Option label"
                          />
                          <input
                            type="number"
                            value={opt.price}
                            onChange={(e) => {
                              const nextOpts = [...(q.options || [])];
                              nextOpts[optIdx] = { ...opt, price: Number(e.target.value) };
                              handleUpdateQuestion(idx, { options: nextOpts });
                            }}
                            className="w-28 min-h-[38px] px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                            placeholder="Price"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextOpts = (q.options || []).filter((_, i) => i !== optIdx);
                              handleUpdateQuestion(idx, { options: nextOpts });
                            }}
                            className="min-h-[38px] px-2.5 text-xs text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const nextOpts = [
                            ...(q.options || []),
                            {
                              id: `opt-${Date.now()}`,
                              label: 'New Tier',
                              price: 300,
                            },
                          ];
                          handleUpdateQuestion(idx, { options: nextOpts });
                        }}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        + Add Option
                      </button>
                    </div>
                  )}

                  {(q.type === 'slider' || q.type === 'quantity') && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">Unit Label</label>
                        <input
                          type="text"
                          value={q.unitLabel || ''}
                          onChange={(e) => handleUpdateQuestion(idx, { unitLabel: e.target.value })}
                          className="w-full min-h-[38px] px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">
                          Price / Unit ({editing.baseCurrency})
                        </label>
                        <input
                          type="number"
                          value={q.unitPrice || 0}
                          onChange={(e) =>
                            handleUpdateQuestion(idx, { unitPrice: Number(e.target.value) })
                          }
                          className="w-full min-h-[38px] px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">Min</label>
                        <input
                          type="number"
                          value={q.min ?? 0}
                          onChange={(e) =>
                            handleUpdateQuestion(idx, { min: Number(e.target.value) })
                          }
                          className="w-full min-h-[38px] px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 mb-1">Max</label>
                        <input
                          type="number"
                          value={q.max ?? 20}
                          onChange={(e) =>
                            handleUpdateQuestion(idx, { max: Number(e.target.value) })
                          }
                          className="w-full min-h-[38px] px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  )}

                  {q.type === 'addon' && (
                    <div className="w-48">
                      <label className="block text-xs text-slate-600 mb-1">
                        Add-on Price ({editing.baseCurrency})
                      </label>
                      <input
                        type="number"
                        value={q.price || 0}
                        onChange={(e) =>
                          handleUpdateQuestion(idx, { price: Number(e.target.value) })
                        }
                        className="w-full min-h-[38px] px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl"
            >
              {saving ? 'Saving Calculator...' : 'Publish Quote Calculator'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Custom Quote Calculators</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Create interactive pricing calculators and share public <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">/quote/[slug]</code> links with clients.
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartNew}
          className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 ${
            isTrialLocked
              ? 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
              : 'bg-emerald-600 text-white hover:bg-emerald-700'
          }`}
        >
          {isTrialLocked ? <Lock className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{isTrialLocked ? 'Trial Expired — Upgrade to Create' : 'New Quote Calculator'}</span>
        </button>
      </div>

      {isTrialLocked && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">New Quote Link Creation Locked</p>
              <p className="text-xs text-amber-800 mt-0.5">
                Your 7-day free trial has ended. Activate Pro via M-Pesa Pochi la Biashara to unlock new public quote links.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToUpgrade}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0"
          >
            Upgrade Now ($149 / KES 19,500)
          </button>
        </div>
      )}

      {calculators.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">No quote calculators created yet</p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Launch your first interactive quote form in 60 seconds with your brand colors, worldwide currency toggle, and deposit percentage.
          </p>
          <button
            type="button"
            onClick={handleStartNew}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Quote Calculator</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {calculators.map((calc) => (
            <div
              key={calc.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono">{calc.baseCurrency} · {calc.depositPercentage}% deposit</span>
                  <span>{calc.questions.length} pricing items</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{calc.title}</h3>
                <p className="text-xs font-mono text-emerald-700 truncate">
                  /quote/{calc.slug}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenPublicQuote(calc.slug)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Portal</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyLink(calc.slug, calc.id)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  {copiedId === calc.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setEmbedCalc(calc)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Embed</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleEditExisting(calc)}
                  className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg ml-auto"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(calc.id)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center text-red-600 hover:bg-red-50 rounded-lg"
                  aria-label={`Delete ${calc.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {embedCalc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Embed "{embedCalc.title}"</h3>
            <p className="text-xs text-slate-600">
              Paste this responsive iframe snippet onto your WordPress, Webflow, or custom website.
            </p>
            <textarea
              readOnly
              rows={4}
              value={`<iframe src="${window.location.origin}/quote/${embedCalc.slug}" width="100%" height="780" style="border:1px solid #e2e8f0;border-radius:16px;" title="${embedCalc.title}"></iframe>`}
              className="w-full font-mono text-xs bg-slate-50 border border-slate-300 rounded-xl p-3"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEmbedCalc(null)}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
