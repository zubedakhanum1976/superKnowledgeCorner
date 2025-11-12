
// services/firebase.ts
// Fix: Switched to Firebase v9 compatibility API to resolve type errors.
import firebase from "firebase/compat/app";
import "firebase/compat/firestore";

// IMPORTANT: Replace this with the config object from your Firebase project
const firebaseConfig = {
  apiKey: "AIzaSyDTEsF7zjtYMkPmNtOzrNpG4fFCKVleYAo",
  authDomain: "superknowledgecorner.firebaseapp.com",
  projectId: "superknowledgecorner",
  storageBucket: "superknowledgecorner.firebasestorage.app",
  messagingSenderId: "1056504602930",
  appId: "1:1056504602930:web:5cbf5a4a71b030d1b6b72b",
  measurementId: "G-C434MNNL33"
}

// Fix: Switched to Firebase v8 compatibility API based on build errors indicating
// that the v9 modular functions were not available.
// Initialize Firebase only if it hasn't been initialized yet.
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

/**
 * The Firestore database instance, initialized using the Firebase v8 API.
 */
export const db = firebase.firestore();