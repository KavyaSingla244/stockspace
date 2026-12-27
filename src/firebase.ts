import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { GoogleAuthProvider, GithubAuthProvider } from 'firebase/auth';

export const googleProvider = new GoogleAuthProvider();
export const githubProvider = new GithubAuthProvider();

const firebaseConfig = {
  apiKey:            import.meta.env.REACT_APP_FIREBASE_API_KEY,
  authDomain:        import.meta.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.REACT_APP_FIREBASE_APP_ID,
};

// `npm run start:emulators` runs the app against local Auth + Firestore
// emulators (with firestore.rules applied), so nothing touches production.
const useEmulators = import.meta.env.REACT_APP_USE_EMULATORS === 'true';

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
const recaptchaSiteKey = import.meta.env.REACT_APP_RECAPTCHA_SITE_KEY;
if (!useEmulators && recaptchaSiteKey) {
  if (import.meta.env.REACT_APP_APPCHECK_DEBUG === 'true') {
     
    (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}
