import { getApp, getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import appletConfig from '../../firebase-applet-config.json';

function pickConfigValue(envValue, fallbackValue) {
  if (typeof envValue === 'string' && envValue.trim().length > 0) {
    return envValue.trim();
  }
  if (typeof fallbackValue === 'string' && fallbackValue.trim().length > 0) {
    return fallbackValue.trim();
  }
  return '';
}

const resolvedConfig = {
  apiKey: pickConfigValue(import.meta.env.VITE_FIREBASE_API_KEY, appletConfig.apiKey),
  authDomain: pickConfigValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, appletConfig.authDomain),
  projectId: pickConfigValue(import.meta.env.VITE_FIREBASE_PROJECT_ID, appletConfig.projectId),
  storageBucket: pickConfigValue(
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    appletConfig.storageBucket
  ),
  messagingSenderId: pickConfigValue(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appletConfig.messagingSenderId
  ),
  appId: pickConfigValue(import.meta.env.VITE_FIREBASE_APP_ID, appletConfig.appId),
  firestoreDatabaseId: pickConfigValue(
    import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID,
    appletConfig.firestoreDatabaseId
  ),
};

const REQUIRED_FIELDS = ['apiKey', 'authDomain', 'projectId', 'appId'];

export const missingFirebaseEnvKeys = REQUIRED_FIELDS.filter(
  (field) => !resolvedConfig[field]
).map((field) => `VITE_FIREBASE_${field.replace(/[A-Z]/g, (m) => `_${m}`).toUpperCase()}`);

export const isFirebaseConfigured = missingFirebaseEnvKeys.length === 0;

let firebaseApp = null;
let firebaseAuth = null;
let googleProvider = null;
let db = null;

if (isFirebaseConfigured) {
  const sdkConfig = {
    apiKey: resolvedConfig.apiKey,
    authDomain: resolvedConfig.authDomain,
    projectId: resolvedConfig.projectId,
    storageBucket: resolvedConfig.storageBucket,
    messagingSenderId: resolvedConfig.messagingSenderId,
    appId: resolvedConfig.appId,
  };

  firebaseApp = getApps().length > 0 ? getApp() : initializeApp(sdkConfig);
  firebaseAuth = getAuth(firebaseApp);
  db = resolvedConfig.firestoreDatabaseId
    ? getFirestore(firebaseApp, resolvedConfig.firestoreDatabaseId)
    : getFirestore(firebaseApp);

  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({
    prompt: 'select_account',
  });
}

export { db, firebaseApp, firebaseAuth, googleProvider };
