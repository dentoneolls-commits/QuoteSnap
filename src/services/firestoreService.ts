import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../firebase';
import type {
  UserProfile,
  QuoteCalculator,
  QuoteRecord,
  LeadRecord,
  PaymentRecord,
  SeoSettings,
} from '../types';

const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || 'dentoneolls@gmail.com').toLowerCase();

export async function createOrSyncUserProfile(
  uid: string,
  email: string,
  businessName?: string
): Promise<UserProfile> {
  if (!db) throw new Error('Firebase is not configured.');
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const now = new Date();
    const trialEnds = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const isAdminEmail = email.trim().toLowerCase() === ADMIN_EMAIL;

    const newProfile: UserProfile = {
      uid,
      email,
      businessName: businessName?.trim() || email.split('@')[0] || 'My Business',
      primaryCurrency: 'USD',
      trial_starts_at: now.toISOString(),
      trial_ends_at: trialEnds.toISOString(),
      subscription_status: 'trial',
      subscription_expires_at: null,
      role: isAdminEmail ? 'admin' : 'user',
      createdAt: now.toISOString(),
    };

    await setDoc(userRef, newProfile);
    return newProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export function subscribeUserProfile(
  uid: string,
  onChange: (profile: UserProfile | null) => void,
  onError?: (err: Error) => void
) {
  if (!db) return () => {};
  const userRef = doc(db, 'users', uid);
  return onSnapshot(
    userRef,
    (snap) => {
      onChange(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => {
      if (onError) onError(error);
      else console.error('User profile listener error:', error);
    }
  );
}

export async function updateUserPrimaryCurrency(uid: string, primaryCurrency: string) {
  if (!db) throw new Error('Firebase is not configured.');
  try {
    await updateDoc(doc(db, 'users', uid), { primaryCurrency });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export function subscribeCalculatorsByUid(
  uid: string,
  onChange: (calculators: QuoteCalculator[]) => void,
  onError?: (err: Error) => void
) {
  if (!db) return () => {};
  const q = query(collection(db, 'calculators'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<QuoteCalculator, 'id'>), id: d.id }))
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onChange(items);
    },
    (error) => {
      if (onError) onError(error);
      else console.error('Calculators listener error:', error);
    }
  );
}

export async function getCalculatorBySlug(slug: string): Promise<QuoteCalculator | null> {
  if (!db) return null;
  try {
    const q = query(
      collection(db, 'calculators'),
      where('slug', '==', slug),
      where('isPublished', '==', true),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { ...(d.data() as Omit<QuoteCalculator, 'id'>), id: d.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `calculators?slug=${slug}`);
  }
}

export async function saveCalculator(
  calc: Omit<QuoteCalculator, 'id'> & { id?: string }
): Promise<string> {
  if (!db) throw new Error('Firebase is not configured.');
  const now = new Date().toISOString();
  try {
    if (calc.id) {
      const { id, ...rest } = calc;
      await setDoc(doc(db, 'calculators', id), {
        ...rest,
        updatedAt: now,
      });
      return id;
    } else {
      const docRef = await addDoc(collection(db, 'calculators'), {
        ...calc,
        createdAt: calc.createdAt || now,
        updatedAt: now,
      });
      return docRef.id;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'calculators');
  }
}

export async function deleteCalculator(calcId: string) {
  if (!db) throw new Error('Firebase is not configured.');
  try {
    await deleteDoc(doc(db, 'calculators', calcId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `calculators/${calcId}`);
  }
}

export function subscribeQuotesByUid(
  uid: string,
  onChange: (quotes: QuoteRecord[]) => void,
  onError?: (err: Error) => void
) {
  if (!db) return () => {};
  const q = query(collection(db, 'quotes'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<QuoteRecord, 'id'>), id: d.id }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onChange(items);
    },
    (error) => {
      if (onError) onError(error);
      else console.error('Quotes listener error:', error);
    }
  );
}

export function subscribeLeadsByUid(
  uid: string,
  onChange: (leads: LeadRecord[]) => void,
  onError?: (err: Error) => void
) {
  if (!db) return () => {};
  const q = query(collection(db, 'leads'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<LeadRecord, 'id'>), id: d.id }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onChange(items);
    },
    (error) => {
      if (onError) onError(error);
      else console.error('Leads listener error:', error);
    }
  );
}

export async function createPublicQuoteAndLead(
  quotePayload: Omit<QuoteRecord, 'id'>
): Promise<string> {
  if (!db) throw new Error('Firebase is not configured.');
  try {
    const quoteRef = doc(collection(db, 'quotes'));
    const leadRef = doc(collection(db, 'leads'));
    const batch = writeBatch(db);

    batch.set(quoteRef, quotePayload);

    const serviceSummary = quotePayload.selectedItems
      .map((item) => `${item.questionLabel}: ${item.selectionLabel}`)
      .join(' · ')
      .slice(0, 400);

    const leadPayload: Omit<LeadRecord, 'id'> = {
      uid: quotePayload.uid,
      quoteId: quoteRef.id,
      clientName: quotePayload.clientName,
      clientEmail: quotePayload.clientEmail,
      clientPhone: quotePayload.clientPhone,
      serviceSummary: serviceSummary || quotePayload.calculatorTitle,
      amountBase: quotePayload.baseTotal,
      baseCurrency: quotePayload.baseCurrency,
      clientCurrency: quotePayload.clientCurrency,
      convertedTotal: quotePayload.convertedTotal,
      status: quotePayload.status === 'accepted' ? 'accepted' : 'new',
      createdAt: quotePayload.createdAt,
    };

    batch.set(leadRef, leadPayload);
    await batch.commit();
    return quoteRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'quotes');
  }
}

export async function updateQuoteDepositStatus(
  quoteId: string,
  depositStatus: QuoteRecord['depositStatus']
) {
  if (!db) throw new Error('Firebase is not configured.');
  try {
    await updateDoc(doc(db, 'quotes', quoteId), { depositStatus });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `quotes/${quoteId}`);
  }
}

export async function submitMpesaPayment(input: {
  uid: string;
  userEmail: string;
  mpesaCode: string;
  senderPhone: string;
  amountKES: number;
  amountUSD: number;
}): Promise<string> {
  if (!db) throw new Error('Firebase is not configured.');
  const now = new Date().toISOString();
  try {
    const batch = writeBatch(db);
    const payRef = doc(collection(db, 'payments'));
    const paymentDoc: Omit<PaymentRecord, 'id'> = {
      uid: input.uid,
      userEmail: input.userEmail,
      appName: 'QuoteSnap',
      mpesaCode: input.mpesaCode.trim().toUpperCase(),
      senderPhone: input.senderPhone.trim(),
      amountKES: input.amountKES,
      amountUSD: input.amountUSD,
      status: 'pending',
      createdAt: now,
      approvedAt: null,
      approvedBy: null,
    };
    batch.set(payRef, paymentDoc);
    batch.update(doc(db, 'users', input.uid), {
      subscription_status: 'pending',
    });
    await batch.commit();
    return payRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'payments');
  }
}

export function subscribeUserPayments(
  uid: string,
  onChange: (payments: PaymentRecord[]) => void,
  onError?: (err: Error) => void
) {
  if (!db) return () => {};
  const q = query(collection(db, 'payments'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<PaymentRecord, 'id'>), id: d.id }))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onChange(items);
    },
    (error) => {
      if (onError) onError(error);
      else console.error('User payments listener error:', error);
    }
  );
}

export function subscribeAllPayments(
  onChange: (payments: PaymentRecord[]) => void,
  onError?: (err: Error) => void
) {
  if (!db) return () => {};
  const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        ...(d.data() as Omit<PaymentRecord, 'id'>),
        id: d.id,
      }));
      onChange(items);
    },
    (error) => {
      if (onError) onError(error);
      else console.error('Admin payments listener error:', error);
    }
  );
}

export async function approvePayment(payment: PaymentRecord, adminEmail: string) {
  if (!db) throw new Error('Firebase is not configured.');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'payments', payment.id), {
      status: 'approved',
      approvedAt: now.toISOString(),
      approvedBy: adminEmail,
    });
    batch.update(doc(db, 'users', payment.uid), {
      subscription_status: 'active',
      subscription_expires_at: expiresAt,
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `payments/${payment.id}`);
  }
}

export async function rejectPayment(payment: PaymentRecord, adminEmail: string) {
  if (!db) throw new Error('Firebase is not configured.');
  try {
    await updateDoc(doc(db, 'payments', payment.id), {
      status: 'rejected',
      approvedAt: new Date().toISOString(),
      approvedBy: adminEmail,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `payments/${payment.id}`);
  }
}

export function subscribeSeoSettings(
  onChange: (seo: SeoSettings | null) => void,
  onError?: (err: Error) => void
) {
  if (!db) return () => {};
  return onSnapshot(
    doc(db, 'settings', 'seo'),
    (snap) => {
      onChange(snap.exists() ? (snap.data() as SeoSettings) : null);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveSeoSettings(seo: SeoSettings) {
  if (!db) throw new Error('Firebase is not configured.');
  try {
    await setDoc(doc(db, 'settings', 'seo'), {
      ...seo,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/seo');
  }
}

export async function toggleSelfAdminRole(uid: string, currentRole: 'user' | 'admin') {
  if (!db) throw new Error('Firebase is not configured.');
  try {
    await updateDoc(doc(db, 'users', uid), {
      role: currentRole === 'admin' ? 'user' : 'admin',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}
