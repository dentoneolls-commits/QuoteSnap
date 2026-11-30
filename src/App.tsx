import React, { useEffect, useState, Component, type ReactNode } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase';
import type {
  UserProfile,
  QuoteCalculator,
  QuoteRecord,
  LeadRecord,
  PaymentRecord,
  SeoSettings,
} from './types';
import {
  createOrSyncUserProfile,
  subscribeUserProfile,
  subscribeCalculatorsByUid,
  subscribeQuotesByUid,
  subscribeLeadsByUid,
  subscribeUserPayments,
  subscribeAllPayments,
  subscribeSeoSettings,
} from './services/firestoreService';
import {
  fetchLiveRates,
  getCachedRates,
  type ExchangeRateState,
} from './services/currencyService';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { PublicQuoteRoute } from './components/PublicQuoteRoute';
import { AuthModal } from './components/AuthModal';
import { FirebaseConfigModal } from './components/FirebaseConfigModal';
import { PWAInstallModal, OfflineIndicator } from './components/PWAInstallModal';

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 space-y-3 text-center">
            <h1 className="text-lg font-bold text-slate-900">Something went wrong</h1>
            <p className="text-xs text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function updateHeadSeoMeta(seo: SeoSettings | null) {
  if (typeof document === 'undefined') return;
  const code = seo?.googleSiteVerification?.trim();
  if (code) {
    let meta = document.querySelector('meta[name="google-site-verification"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'google-site-verification');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', code);
  }

  const canonicalBase = (seo?.canonicalDomain || window.location.origin).replace(/\/+$/, '');
  const fullCanonical = `${canonicalBase}${window.location.pathname}`;
  const canonicalLink = document.querySelector('link[rel="canonical"]');
  if (canonicalLink) {
    canonicalLink.setAttribute('href', fullCanonical);
  }
  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl) {
    ogUrl.setAttribute('content', fullCanonical);
  }
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [rateState, setRateState] = useState<ExchangeRateState>(() => getCachedRates());

  const [firebaseReady, setFirebaseReady] = useState<boolean>(() => isFirebaseConfigured());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState<boolean>(!isFirebaseConfigured());
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [calculators, setCalculators] = useState<QuoteCalculator[]>([]);
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [userPayments, setUserPayments] = useState<PaymentRecord[]>([]);
  const [allPayments, setAllPayments] = useState<PaymentRecord[]>([]);
  const [seoSettings, setSeoSettings] = useState<SeoSettings | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signup' | 'login' | 'reset'>('signup');
  const [firebaseModalOpen, setFirebaseModalOpen] = useState(false);
  const [pwaModalOpen, setPwaModalOpen] = useState(false);

  const navigate = (to: string) => {
    if (typeof window !== 'undefined' && window.location.pathname !== to) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load live worldwide exchange rates (with offline cached fallback)
  useEffect(() => {
    fetchLiveRates().then(setRateState);
  }, []);

  // Subscribe to SEO settings from Firestore settings/seo on load
  useEffect(() => {
    updateHeadSeoMeta(null);
    if (!firebaseReady) return;
    const unsub = subscribeSeoSettings((seo) => {
      setSeoSettings(seo);
      updateHeadSeoMeta(seo);
    });
    return () => unsub();
  }, [firebaseReady]);

  // Listen to Firebase Auth state
  useEffect(() => {
    if (!firebaseReady || !auth) {
      setAuthChecked(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthChecked(true);
      if (user) {
        try {
          const prof = await createOrSyncUserProfile(user.uid, user.email || '');
          setProfile(prof);
        } catch (err) {
          console.warn('User profile sync deferred:', err instanceof Error ? err.message : err);
        }
      } else {
        setProfile(null);
      }
    });
    return () => unsub();
  }, [firebaseReady]);

  // Real-time Firestore listeners scoped by uid
  useEffect(() => {
    if (!firebaseReady || !firebaseUser) {
      setCalculators([]);
      setQuotes([]);
      setLeads([]);
      setUserPayments([]);
      setAllPayments([]);
      return;
    }

    const uid = firebaseUser.uid;
    const unsubProfile = subscribeUserProfile(uid, (next) => {
      if (next) setProfile(next);
    });
    const unsubCalcs = subscribeCalculatorsByUid(uid, setCalculators);
    const unsubQuotes = subscribeQuotesByUid(uid, setQuotes);
    const unsubLeads = subscribeLeadsByUid(uid, setLeads);
    const unsubUserPay = subscribeUserPayments(uid, setUserPayments);

    return () => {
      unsubProfile();
      unsubCalcs();
      unsubQuotes();
      unsubLeads();
      unsubUserPay();
    };
  }, [firebaseReady, firebaseUser]);

  // Admin payment queue subscription when admin role or admin email is active
  useEffect(() => {
    const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'dentoneolls@gmail.com').toLowerCase();
    const isAdmin =
      profile?.role === 'admin' ||
      profile?.email?.toLowerCase() === adminEmail;

    if (!firebaseReady || !firebaseUser || !isAdmin) {
      setAllPayments([]);
      return;
    }

    const unsubAdminPay = subscribeAllPayments(setAllPayments, (err) => {
      console.warn('Admin payments listener notice:', err.message);
    });
    return () => unsubAdminPay();
  }, [firebaseReady, firebaseUser, profile?.role, profile?.email]);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    }
    setProfile(null);
    navigate('/');
  };

  const handleOpenAuth = (mode: 'signup' | 'login' | 'reset') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  // Public Quote Route: /quote/[slug]
  const quoteMatch = pathname.match(/^\/quote\/([^/]+)\/?$/);

  let content: ReactNode;

  if (quoteMatch) {
    const slug = decodeURIComponent(quoteMatch[1]);
    content = (
      <PublicQuoteRoute
        slug={slug}
        rateState={rateState}
        onNavigateHome={() => navigate('/')}
        onOpenFirebaseConfig={() => setFirebaseModalOpen(true)}
      />
    );
  } else if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin')) {
    if (!authChecked) {
      content = (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
          Connecting workspace...
        </div>
      );
    } else if (firebaseUser && profile) {
      content = (
        <Dashboard
          profile={profile}
          calculators={calculators}
          quotes={quotes}
          leads={leads}
          userPayments={userPayments}
          allPayments={allPayments}
          seoSettings={seoSettings}
          rateState={rateState}
          onLogout={handleLogout}
          onOpenLanding={() => navigate('/')}
          onOpenPWAInstall={() => setPwaModalOpen(true)}
          onOpenFirebaseConfig={() => setFirebaseModalOpen(true)}
          onOpenPublicQuote={(slug) => navigate(`/quote/${slug}`)}
        />
      );
    } else {
      content = (
        <LandingPage
          rateState={rateState}
          isAuthenticated={Boolean(firebaseUser)}
          onStartTrial={() => handleOpenAuth('signup')}
          onLogin={() => handleOpenAuth('login')}
          onOpenDashboard={() => navigate('/dashboard')}
          onOpenPWAInstall={() => setPwaModalOpen(true)}
          onOpenPublicDemo={() => navigate('/quote/apex-studio-demo')}
          onOpenFirebaseConfig={() => setFirebaseModalOpen(true)}
        />
      );
    }
  } else {
    content = (
      <LandingPage
        rateState={rateState}
        isAuthenticated={Boolean(firebaseUser)}
        onStartTrial={() => handleOpenAuth('signup')}
        onLogin={() => handleOpenAuth('login')}
        onOpenDashboard={() => navigate('/dashboard')}
        onOpenPWAInstall={() => setPwaModalOpen(true)}
        onOpenPublicDemo={() => navigate('/quote/apex-studio-demo')}
        onOpenFirebaseConfig={() => setFirebaseModalOpen(true)}
      />
    );
  }

  return (
    <ErrorBoundary>
      {content}

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => navigate('/dashboard')}
        onOpenFirebaseConfig={() => {
          setAuthModalOpen(false);
          setFirebaseModalOpen(true);
        }}
      />

      <FirebaseConfigModal
        isOpen={firebaseModalOpen}
        onClose={() => setFirebaseModalOpen(false)}
        onConfigured={() => {
          setFirebaseReady(isFirebaseConfigured());
        }}
      />

      <PWAInstallModal
        isOpen={pwaModalOpen}
        onClose={() => setPwaModalOpen(false)}
      />

      <OfflineIndicator />
    </ErrorBoundary>
  );
}
