import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Your Firebase configuration is now active.
const firebaseConfig = {
  apiKey: "AIzaSyDBYPLjf5B41tTUhxwqIU43s84S3DU_yvU",
  authDomain: "audio-prep-app.firebaseapp.com",
  projectId: "audio-prep-app",
  storageBucket: "audio-prep-app.appspot.com",
  messagingSenderId: "25942414971",
  appId: "1:25942414971:web:c8ef2025c1f2aa3f8b34de",
  measurementId: "G-W5D9JRFS30"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});