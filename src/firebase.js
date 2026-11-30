import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';

const STORAGE_KEY = 'quotesnap_firebase_config';

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

function getEnvFirebaseConfig() {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) return null;

  return {
    apiKey,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
    ...(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
      ? { measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID }
      : {}),
    ...(import.meta.env.VITE_FIREBASE_DATABASE_ID
      ? { firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID }
      : {}),
  };
}

export function getManualFirebaseConfig() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.apiKey === 'string' && typeof parsed.projectId === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function parseFirebaseConfigInput(rawInput) {
  let text = String(rawInput || '').trim();
  if (!text) {
    throw new Error('Please paste your firebaseConfig object.');
  }

  // Strip JS assignment prefix like `const firebaseConfig =` or `export default`
  text = text
    .replace(/^(?:export\s+)?(?:const|let|var)\s+\w+\s*=\s*/, '')
    .replace(/;\s*$/, '')
    .trim();

  // Extract first {...} block if extra snippet lines were included
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Convert unquoted JS object keys and single quotes safely into JSON
    const normalized = text
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"')
      .replace(/,\s*([}\]])/g, '$1');
    parsed = JSON.parse(normalized);
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid configuration object.');
  }
  if (!parsed.apiKey || !parsed.projectId) {
    throw new Error('Configuration must include at least "apiKey" and "projectId".');
  }

  return {
    apiKey: String(parsed.apiKey).trim(),
    authDomain: String(parsed.authDomain || `${parsed.projectId}.firebaseapp.com`).trim(),
    projectId: String(parsed.projectId).trim(),
    storageBucket: String(parsed.storageBucket || `${parsed.projectId}.firebasestorage.app`).trim(),
    messagingSenderId: String(parsed.messagingSenderId || '').trim(),
    appId: String(parsed.appId || '').trim(),
    ...(parsed.measurementId ? { measurementId: String(parsed.measurementId).trim() } : {}),
    ...(parsed.firestoreDatabaseId
      ? { firestoreDatabaseId: String(parsed.firestoreDatabaseId).trim() }
      : {}),
  };
}

let app = null;
let auth = null;
let db = null;
let activeConfig = getEnvFirebaseConfig() || getManualFirebaseConfig();
let configSource = getEnvFirebaseConfig() ? 'env' : activeConfig ? 'manual' : 'none';

function initFirebaseServices(config) {
  if (!config || !config.apiKey || !config.projectId) return;
  const existing = getApps().find((a) => a.name === '[DEFAULT]');
  app = existing || initializeApp(config);
  auth = getAuth(app);
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('Auth persistence setup notice:', err);
  });
  try {
    db = initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      config.firestoreDatabaseId || undefined
    );
  } catch {
    db = config.firestoreDatabaseId
      ? getFirestore(app, config.firestoreDatabaseId)
      : getFirestore(app);
  }
}

if (activeConfig) {
  try {
    initFirebaseServices(activeConfig);
  } catch (err) {
    console.warn('Failed to initialize Firebase:', err);
  }
}

export function isFirebaseConfigured() {
  return Boolean(app && auth && db);
}

export function getFirebaseConfigSource() {
  return configSource;
}

export function getActiveFirebaseConfig() {
  return activeConfig;
}

export function saveManualFirebaseConfig(rawInput) {
  const validated = parseFirebaseConfigInput(rawInput);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));
  activeConfig = validated;
  configSource = 'manual';
  if (!app) {
    initFirebaseServices(validated);
  }
  return validated;
}

export function clearManualFirebaseConfig() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

export async function testFirestoreConnection() {
  if (!db) return { connected: false, reason: 'not_configured' };
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { connected: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('client is offline') || msg.includes('unavailable')) {
      return {
        connected: false,
        reason: 'offline',
        message: 'Could not reach Cloud Firestore. Verify your projectId, network connection, and that Cloud Firestore is enabled in Firebase Console.',
      };
    }
    // Permission denied or missing test doc still confirms server reachability
    return { connected: true };
  }
}

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
    },
    operationType,
    path,
  };
  console.warn('Firestore Operation Notice:', JSON.stringify(errInfo));
  throw new Error(error instanceof Error ? error.message : JSON.stringify(errInfo));
}

export { app, auth, db };
