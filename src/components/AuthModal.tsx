import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { X, AlertCircle, CheckCircle2, Database } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../firebase';
import { createOrSyncUserProfile } from '../services/firestoreService';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'signup' | 'login' | 'reset';
  onClose: () => void;
  onSuccess: () => void;
  onOpenFirebaseConfig: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'signup',
  onClose,
  onSuccess,
  onOpenFirebaseConfig,
}) => {
  const [mode, setMode] = useState<'signup' | 'login' | 'reset'>(initialMode);
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  React.useEffect(() => {
    setMode(initialMode);
    setError('');
    setInfoMessage('');
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const configured = isFirebaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!configured || !auth) {
      onOpenFirebaseConfig();
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await createOrSyncUserProfile(cred.user.uid, email.trim(), businessName.trim());
        onSuccess();
        onClose();
      } else if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await createOrSyncUserProfile(cred.user.uid, cred.user.email || email.trim());
        onSuccess();
        onClose();
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setInfoMessage('Password reset instructions sent to your email address.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg.replace('Firebase: ', '').replace(/\(auth\/.*?\)\.?/, '').trim() || msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-bold text-slate-900">
              {mode === 'signup'
                ? 'Start Your 7-Day Free Trial'
                : mode === 'login'
                ? 'Sign in to QuoteSnap'
                : 'Reset Your Password'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'signup'
                ? 'Instant access · No upfront payment required'
                : mode === 'login'
                ? 'Access your quote calculators and pipeline'
                : 'Enter your account email to receive a reset link'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {!configured && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-amber-900">
                <Database className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <div>
                  <p className="font-semibold">Firebase configuration required</p>
                  <p className="text-amber-800 mt-0.5">
                    Paste your Firebase Web App <code className="font-mono">firebaseConfig</code> to enable live Auth & Firestore sync.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenFirebaseConfig}
                className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                Paste firebaseConfig Now
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-business" className="block text-xs font-semibold text-slate-700 mb-1">
                  Business / Agency Name
                </label>
                <input
                  id="auth-business"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Horizon Contractors Ltd"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Work Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError('');
                      }}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div className="flex items-start gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors"
            >
              {loading
                ? 'Processing...'
                : mode === 'signup'
                ? 'Create Free Trial Account'
                : mode === 'login'
                ? 'Sign In'
                : 'Send Reset Link'}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            {mode === 'signup' ? (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  Log in
                </button>
              </span>
            ) : (
              <span>
                New to QuoteSnap?{' '}
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  Start 7-day free trial
                </button>
              </span>
            )}

            <button
              type="button"
              onClick={onOpenFirebaseConfig}
              className="text-slate-500 hover:text-slate-900 underline"
            >
              Firebase Config
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
