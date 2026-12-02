import { isConfigured } from "./firebase.js";
import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail,
  deleteUser, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const auth = isConfigured ? getAuth(getApp()) : null;
if (auth && ["localhost", "127.0.0.1"].includes(location.hostname)) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}

export const authAvailable = !!auth;
export const signIn = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const createAccount = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const resetPassword = email => sendPasswordResetEmail(auth, email);
export const signOutUser = () => signOut(auth);
export const removeAccount = () => deleteUser(auth.currentUser);

// Calls cb(user or null) now and whenever the signed-in person changes.
export function watchUser(cb) { if (!auth) return cb(null); onAuthStateChanged(auth, cb); }

// Resolves once with the current user (or null) after Firebase has restored any saved sign-in.
export function whenUser() {
  return new Promise(resolve => {
    if (!auth) return resolve(null);
    const off = onAuthStateChanged(auth, u => { off(); resolve(u); });
  });
}

// Admin rights come from a server-side custom claim, never from anything the browser can set.
export function watchAdmin(cb) {
  if (!auth) return cb({ status: "notConfigured" });
  onAuthStateChanged(auth, async user => {
    if (!user) return cb({ status: "signedOut" });
    const token = await user.getIdTokenResult(true);
    cb(token.claims.admin === true ? { status: "admin", email: user.email } : { status: "notAdmin", email: user.email });
  });
}

