import { db, isConfigured } from "./firebase.js";
import { collection, query, where, limit, getDocs, doc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export async function getPublishedHeritage(max = 200) {
  if (!isConfigured) throw new Error("NOT_CONFIGURED");
  const q = query(collection(db, "heritage"),
    where("isPublished", "==", true), limit(max));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.title || "").localeCompare(b.title || ""));
}

export async function getHeritageById(id) {
  if (!isConfigured) throw new Error("NOT_CONFIGURED");
  const snap = await getDoc(doc(db, "heritage", id));
  if (!snap.exists()) return null;
  const data = snap.data();
  return data.isPublished ? { id: snap.id, ...data } : null;
}

export function applyFilters(items, { text = "", state = "", district = "", category = "", sort = "title" } = {}) {
  const t = text.trim().toLowerCase();
  let out = items.filter(h =>
    (!state || h.stateId === state) &&
    (!district || h.districtId === district) &&
    (!category || (h.categoryIds || []).includes(category)) &&
    (!t || [h.title, h.stateId, h.districtId].some(v => (v || "").toLowerCase().includes(t))));
  if (sort === "state") out = [...out].sort((a, b) => (a.stateId || "").localeCompare(b.stateId || "") || a.title.localeCompare(b.title));
  return out;
}
