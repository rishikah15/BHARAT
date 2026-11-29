// PUBLIC web config: safe to expose. Paste your values from
// Firebase Console > Project settings > Your apps > Web app.
// Never put service account keys here.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAkgZdHzb-nog68LDR_jZMcykQ9F_3PCRA",
  authDomain: "bharat-heritage-4b0e2.firebaseapp.com",
  projectId:"bharat-heritage-4b0e2",
  storageBucket: "bharat-heritage-4b0e2.firebasestorage.app",
  messagingSenderId: "927912029149",
  appId: "1:927912029149:web:8ba03c0506ffe4e0d46434"
};

export const isConfigured = !firebaseConfig.apiKey.startsWith("YOUR_");
export const db = isConfigured ? getFirestore(initializeApp(firebaseConfig)) : null;
