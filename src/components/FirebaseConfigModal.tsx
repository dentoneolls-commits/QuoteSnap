import React, { useState } from 'react';
import { X, Check, AlertCircle, Database } from 'lucide-react';
import {
  saveManualFirebaseConfig,
  clearManualFirebaseConfig,
  getActiveFirebaseConfig,
  getFirebaseConfigSource,
  isFirebaseConfigured,
  testFirestoreConnection,
} from '../firebase';

interface FirebaseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigured: () => void;
}

const SAMPLE_SNIPPET = `{
  "apiKey": "AIzaSy...",
  "authDomain": "your-project.firebaseapp.com",
  "projectId": "your-project",
  "storageBucket": "your-project.firebasestorage.app",
  "messagingSenderId": "1234567890",
  "appId": "1:1234567890:web:abcdef123456"
}`;

export const FirebaseConfigModal: React.FC<FirebaseConfigModalProps> = ({
  isOpen,
  onClose,
  onConfigured,
}) => {
  const existing = getActiveFirebaseConfig();
  const source = getFirebaseConfigSource();
  const [rawInput, setRawInput] = useState(
    existing ? JSON.stringify(existing, null, 2) : ''
  );
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setTestResult(null);
    try {
      saveManualFirebaseConfig(rawInput);
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onConfigured();
        onClose();
        if (isFirebaseConfigured() && existing && existing.projectId) {
          window.location.reload();
        }
      }, 450);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid firebaseConfig format.');
    }
  };

  const handleTestConnection = async () => {
    setError('');
    setTestResult(null);
    setTesting(true);
    try {
      const res = await testFirestoreConnection();
      if (res.connected) {
        setTestResult('Cloud Firestore connection verified.');
      } else {
        setError(res.message || 'Firestore is currently unreachable.');
      }
    } finally {
      setTesting(false);
    }
  };

  const handleReset = () => {
    clearManualFirebaseConfig();
    setRawInput('');
    setError('');
    setTestResult(null);
    window.location.reload();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="firebase-config-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-emerald-600" />
            <h2 id="firebase-config-title" className="text-lg font-bold text-slate-900">
              Connect Firebase Project
            </h2>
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

        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div className="text-sm text-slate-600 space-y-2">
            <p>
              Paste your Firebase Web App <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">firebaseConfig</code> object below (JSON or JS snippet from Firebase Console &rarr; Project Settings), or configure <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">VITE_FIREBASE_*</code> environment variables.
            </p>
            {source === 'env' && (
              <p className="text-xs text-emerald-700 font-medium">
                Active configuration loaded from environment variables ({existing?.projectId}).
              </p>
            )}
            {source === 'manual' && existing && (
              <p className="text-xs text-emerald-700 font-medium">
                Active manual configuration: project "{existing.projectId}".
              </p>
            )}
          </div>

          <div>
            <label htmlFor="firebase-config-textarea" className="block text-xs font-semibold text-slate-700 mb-1.5">
              firebaseConfig Object
            </label>
            <textarea
              id="firebase-config-textarea"
              rows={8}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={SAMPLE_SNIPPET}
              className="w-full font-mono text-xs bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {(saved || testResult) && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              <Check className="w-4 h-4 shrink-0" />
              <span>{testResult || 'Firebase configuration saved and initialized.'}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              {source === 'manual' && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[40px] px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg border border-red-200"
                >
                  Clear Config
                </button>
              )}
              {isFirebaseConfigured() && (
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestConnection}
                  className="min-h-[40px] px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg border border-slate-200"
                >
                  {testing ? 'Testing...' : 'Test Connection'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                Save & Connect
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
