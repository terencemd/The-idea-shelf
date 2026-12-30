import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';

export const ADMIN_EMAIL = 'burgoterence@gmail.com';

const MEDNOTE_APP_NAME = 'mednote-ph-app';

function getOrInitMedNoteApp(): FirebaseApp {
  const existing = getApps().find((a) => a.name === MEDNOTE_APP_NAME);
  if (existing) return existing;
  return initializeApp(firebaseConfig, MEDNOTE_APP_NAME);
}

const app = getOrInitMedNoteApp();
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('MedNote Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your MedNote Firebase configuration.');
    }
  }
}

export async function signInDoctorWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutDoctor() {
  return signOut(auth);
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|Twitter|LinkedInApp|Snapchat|musical_ly|BytedanceWebview/i.test(
    ua
  );
}

export function formatFirebaseQuotaOrPermissionMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Quota exceeded')) {
    return 'Daily free database quota reached. Quotas reset daily at midnight Pacific Time.';
  }
  if (raw.includes('permission') || raw.includes('PERMISSION_DENIED')) {
    return 'Missing or insufficient database permissions. Please ensure you are signed in with the authorized clinic Google account.';
  }
  if (raw.includes('offline') || raw.includes('unavailable')) {
    return 'Network connection issue. Please check your internet connection and try again.';
  }
  return 'Unable to sync with the clinic database right now. Please try again.';
}
