import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
}

export declare const OperationType: {
  CREATE: 'create';
  UPDATE: 'update';
  DELETE: 'delete';
  LIST: 'list';
  GET: 'get';
  WRITE: 'write';
};

export declare const app: FirebaseApp | null;
export declare const auth: Auth | null;
export declare const db: Firestore | null;

export declare function isFirebaseConfigured(): boolean;
export declare function getFirebaseConfigSource(): 'env' | 'manual' | 'none';
export declare function getActiveFirebaseConfig(): FirebaseWebConfig | null;
export declare function getManualFirebaseConfig(): FirebaseWebConfig | null;
export declare function parseFirebaseConfigInput(rawInput: string): FirebaseWebConfig;
export declare function saveManualFirebaseConfig(rawInput: string): FirebaseWebConfig;
export declare function clearManualFirebaseConfig(): void;
export declare function testFirestoreConnection(): Promise<{
  connected: boolean;
  reason?: string;
  message?: string;
}>;
export declare function handleFirestoreError(error: unknown, operationType: string, path: string | null): never;
