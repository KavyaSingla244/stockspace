import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { GoogleAuthProvider, GithubAuthProvider } from 'firebase/auth';

export const googleProvider = new GoogleAuthProvider();
export const githubProvider = new GithubAuthProvider();

const firebaseConfig = {
  apiKey:            process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain:        process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.REACT_APP_FIREBASE_APP_ID,
};

// `npm run start:emulators` runs the app against local Auth + Firestore
// emulators (with firestore.rules applied), so nothing touches production.
const useEmulators = process.env.REACT_APP_USE_EMULATORS === 'true';

export const app = initializeApp(useEmulators
  ? { ...firebaseConfig, apiKey: 'demo-key', projectId: 'demo-stockspace', authDomain: 'localhost' }
  : firebaseConfig);
export const db   = getFirestore(app);
export const auth = getAuth(app);

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

// App Check proves requests come from this app, not a script reusing its
// config. Once it's enforced for Firebase AI Logic in the console, Gemini
// requests without a valid token are rejected.
//  - Production: REACT_APP_RECAPTCHA_SITE_KEY = the Fraud Defense (formerly
//    reCAPTCHA Enterprise) site key. reCAPTCHA v3 "Classic" is deprecated
//    and Firebase no longer accepts new Classic registrations.
//  - Local dev:  REACT_APP_APPCHECK_DEBUG=true prints a debug token in the
//    browser console; register it under App Check → Manage debug tokens.
const recaptchaSiteKey = process.env.REACT_APP_RECAPTCHA_SITE_KEY;
if (!useEmulators && recaptchaSiteKey) {
  if (process.env.REACT_APP_APPCHECK_DEBUG === 'true') {
    // eslint-disable-next-line no-restricted-globals
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}
