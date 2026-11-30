import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Globe,
  Download,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import type {
  PaymentRecord,
  SeoSettings,
  QuoteCalculator,
  UserProfile,
} from '../types';
import {
  approvePayment,
  rejectPayment,
  saveSeoSettings,
} from '../services/firestoreService';

interface AdminPanelProps {
  profile: UserProfile;
  allPayments: PaymentRecord[];
  calculators: QuoteCalculator[];
  seoSettings: SeoSettings | null;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  profile,
  allPayments,
  calculators,
  seoSettings,
}) => {
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  // Google Search Console & SEO State
  const [verificationCode, setVerificationCode] = useState(
    seoSettings?.googleSiteVerification || 'ZUUd5e-XCyNfSoGddmdyZ2jhKIJxr1fKt9aVWX_qN9k'
  );
  const [liveDomain, setLiveDomain] = useState(
    seoSettings?.canonicalDomain ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://quotesnap.app')
  );
  const [savingSeo, setSavingSeo] = useState(false);
  const [seoSavedMsg, setSeoSavedMsg] = useState('');
  const [copiedRobots, setCopiedRobots] = useState(false);

  useEffect(() => {
    if (seoSettings) {
      setVerificationCode(seoSettings.googleSiteVerification || '');
      if (seoSettings.canonicalDomain) setLiveDomain(seoSettings.canonicalDomain);
    }
  }, [seoSettings]);

  const displayedPayments =
    filter === 'pending'
      ? allPayments.filter((p) => p.status === 'pending')
      : allPayments;

  const handleApprove = async (payment: PaymentRecord) => {
    setActionError('');
    setBusyId(payment.id);
    try {
      await approvePayment(payment, profile.email);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (payment: PaymentRecord) => {
    setActionError('');
    setBusyId(payment.id);
    try {
      await rejectPayment(payment, profile.email);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Rejection failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeo(true);
    setSeoSavedMsg('');
    setActionError('');

    try {
      const cleanDomain = liveDomain.trim().replace(/\/+$/, '');
      await saveSeoSettings({
        googleSiteVerification: verificationCode.trim(),
        canonicalDomain: cleanDomain || window.location.origin,
        updatedBy: profile.email,
      });
      setSeoSavedMsg('Google Search Console verification code saved to Firestore settings/seo.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save SEO settings.');
    } finally {
      setSavingSeo(false);
    }
  };

  const handleDownloadSitemap = () => {
    const base = (liveDomain || window.location.origin).trim().replace(/\/+$/, '');
    const today = new Date().toISOString().split('T')[0];

    const urls = [
      { loc: `${base}/`, priority: '1.0', changefreq: 'weekly' },
      { loc: `${base}/quote/apex-studio-demo`, priority: '0.8', changefreq: 'weekly' },
      ...calculators
        .filter((c) => c.isPublished)
        .map((c) => ({
          loc: `${base}/quote/${c.slug}`,
          priority: '0.8',
          changefreq: 'weekly',
        })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyRobots = async () => {
    const base = (liveDomain || window.location.origin).trim().replace(/\/+$/, '');
    const content = `User-agent: *\nAllow: /\nAllow: /quote/\nDisallow: /dashboard\nDisallow: /admin\n\nSitemap: ${base}/sitemap.xml`;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedRobots(true);
      setTimeout(() => setCopiedRobots(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Real-time M-Pesa Admin Payment Approval */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                M-Pesa Pochi la Biashara Admin Approvals
              </h2>
              <p className="text-xs text-slate-500">
                One-click approval updates payment status to approved and activates user Pro plan for 30 days.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                filter === 'pending'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pending ({allPayments.filter((p) => p.status === 'pending').length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({allPayments.length})
            </button>
          </div>
        </div>

        {actionError && (
          <div className="m-4 flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{actionError}</span>
          </div>
        )}

        {displayedPayments.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No {filter === 'pending' ? 'pending' : ''} M-Pesa verification requests found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">User Email</th>
                  <th className="py-3 px-4">M-Pesa Code</th>
                  <th className="py-3 px-4">Sender Phone</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-900 font-medium">{p.userEmail}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {p.mpesaCode}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{p.senderPhone}</td>
                    <td className="py-3 px-4 text-right font-mono-nums text-slate-900">
                      KES {p.amountKES.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      {p.status === 'approved' ? (
                        <span className="text-emerald-700">Approved</span>
                      ) : p.status === 'rejected' ? (
                        <span className="text-red-700">Rejected</span>
                      ) : (
                        <span className="text-amber-700">Pending</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {p.status === 'pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleApprove(p)}
                            className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{busyId === p.id ? 'Approving...' : 'Approve'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleReject(p)}
                            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 border border-red-200 rounded-lg"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {p.approvedAt ? new Date(p.approvedAt).toLocaleDateString() : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 2: Google Search Console & SEO Settings */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex items-start gap-3 pb-4 border-b border-slate-200">
          <Globe className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Google Search Console & SEO Readiness
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Saved to Firestore <code className="font-mono">settings/seo</code>. Automatically injects your verification meta tag on load and generates a live-domain <code className="font-mono">sitemap.xml</code>.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveSeo} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="gsc-code" className="block text-xs font-semibold text-slate-700 mb-1">
              Google Site Verification Code
            </label>
            <input
              id="gsc-code"
              type="text"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="e.g. abc123XYZ_google_verification_token"
              className="w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <p className="text-[11px] text-slate-500 mt-1 font-mono truncate">
              &lt;meta name="google-site-verification" content="{verificationCode || 'YOUR_CODE'}" /&gt;
            </p>
          </div>

          <div>
            <label htmlFor="live-domain" className="block text-xs font-semibold text-slate-700 mb-1">
              Live Production Domain URL
            </label>
            <input
              id="live-domain"
              type="url"
              value={liveDomain}
              onChange={(e) => setLiveDomain(e.target.value)}
              placeholder="https://quotesnap.app"
              className="w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="md:col-span-2 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={savingSeo}
              className="min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
            >
              {savingSeo ? 'Saving SEO Settings...' : 'Save Search Console Settings'}
            </button>

            <button
              type="button"
              onClick={handleDownloadSitemap}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
            >
              <Download className="w-4 h-4" />
              <span>Download sitemap.xml ({liveDomain.replace(/^https?:\/\//, '')})</span>
            </button>

            <button
              type="button"
              onClick={handleCopyRobots}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              {copiedRobots ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied robots.txt</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy robots.txt</span>
                </>
              )}
            </button>
          </div>
        </form>

        {seoSavedMsg && (
          <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{seoSavedMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
