import { initializeApp } from "firebase/app";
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

const app = initializeApp(useEmulators
  ? { ...firebaseConfig, apiKey: 'demo-key', projectId: 'demo-stockspace', authDomain: 'localhost' }
  : firebaseConfig);
export const db   = getFirestore(app);
export const auth = getAuth(app);

if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
