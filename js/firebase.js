// Firebase web config is public; never put Gemini or service account keys here.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, connectFirestoreEmulator } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBZh_Bxiai2KDAkf3QAX1ZFpMIcR19gl8k",
  authDomain: "bharath-c4f51.firebaseapp.com",
  projectId: "bharath-c4f51",
  storageBucket: "bharath-c4f51.firebasestorage.app",
  messagingSenderId: "524479724664",
  appId: "1:524479724664:web:640d6b354cf7ee5981c18d",
  measurementId: "G-WTPLZG9L8P"
};

export const isConfigured = !firebaseConfig.apiKey.startsWith("YOUR_");
const app = isConfigured ? initializeApp(firebaseConfig) : null;
export const db = app ? getFirestore(app) : null;

const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
if (db && isLocal) connectFirestoreEmulator(db, "127.0.0.1", 8080);
