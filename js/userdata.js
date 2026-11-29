import { db } from "./firebase.js";
import { whenUser } from "./auth.js";
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Saved at users/{uid}. Only signed-in people who agreed to history saving are ever written.
const ref = uid => doc(db, "users", uid);
const MAX = 10;

export async function getProfile(uid) { const s = await getDoc(ref(uid)); return s.exists() ? s.data() : null; }
export const saveConsent = uid => setDoc(ref(uid), { historyConsent: true, recentSearches: [], recentViews: [], updatedAt: serverTimestamp() });
export const clearHistory = saveConsent;
export const deleteProfile = uid => deleteDoc(ref(uid));

async function mutate(change) {
  try {
    const user = await whenUser();
    if (!user || !db) return;
    const p = await getProfile(user.uid);
    if (!p?.historyConsent) return;
    const next = change({ recentSearches: p.recentSearches || [], recentViews: p.recentViews || [] });
    await setDoc(ref(user.uid), { ...next, historyConsent: true, updatedAt: serverTimestamp() });
  } catch { /* history is optional; never break the page */ }
}

export function trackSearch(text) {
  const t = String(text || "").trim().slice(0, 80);
  if (t.length < 3) return;
  return mutate(p => ({ ...p, recentSearches: [t, ...p.recentSearches.filter(x => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX) }));
}

export function trackView(h) {
  const v = { id: h.id, title: String(h.title || "").slice(0, 120), stateId: h.stateId || "", districtId: h.districtId || "" };
  return mutate(p => ({ ...p, recentViews: [v, ...p.recentViews.filter(x => x.id !== h.id)].slice(0, MAX) }));
}
