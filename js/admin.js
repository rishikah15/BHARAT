import { db } from "./firebase.js";
import { watchAdmin, signIn, signOutUser } from "./auth.js";
import { collection, getDocs, doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { STATES, UNION_TERRITORIES } from "./states.js";
import { CATEGORIES } from "./categories.js";
import { esc } from "./ui.js";

const $ = id => document.getElementById(id);
const opt = (v, t = v) => `<option value="${esc(v)}">${esc(t)}</option>`;
let records = [], editingId = null, note = "", slugTouched = false;

function msg(text, ok = false) { const m = $("msg"); m.textContent = text; m.className = ok ? "ok" : "error"; m.hidden = !text; }

$("f-state").innerHTML = opt("", "Select…") +
  `<optgroup label="States">${STATES.map(s => opt(s)).join("")}</optgroup>` +
  `<optgroup label="Union Territories">${UNION_TERRITORIES.map(s => opt(s)).join("")}</optgroup>`;
$("f-cats").innerHTML = CATEGORIES.map(c => `<label class="chk"><input type="checkbox" name="cat" value="${c.id}"> ${esc(c.label)}</label>`).join("");

watchAdmin(s => {
  if (s.status === "notAdmin") { note = `${s.email} is not an authorized administrator.`; signOutUser(); return; }
  $("login").hidden = s.status === "admin";
  $("dash").hidden = s.status !== "admin";
  if (s.status === "notConfigured") $("login-msg").textContent = "Firebase is not configured yet. Paste your web config into js/firebase.js.";
  else if (s.status === "signedOut") { $("login-msg").textContent = note; note = ""; }
  else if (s.status === "admin") { $("who").textContent = s.email; load(); }
});

$("login-form").addEventListener("submit", async e => {
  e.preventDefault(); $("login-msg").textContent = "Signing in…";
  try { await signIn($("email").value.trim(), $("password").value); $("password").value = ""; }
  catch { $("login-msg").textContent = "Sign-in failed. Check your email and password."; }
});
$("signout").addEventListener("click", () => signOutUser());

async function load() {
  try {
    const snap = await getDocs(collection(db, "heritage"));
    records = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    renderRows();
  } catch { msg("Could not load records. Check your connection and that your account has admin access."); }
}

function renderRows() {
  const t = $("q").value.trim().toLowerCase();
  const rows = records.filter(r => !t || [r.title, r.stateId, r.districtId].some(v => (v || "").toLowerCase().includes(t)));
  $("rows").innerHTML = rows.length ? rows.map(r => `<tr>
    <td>${esc(r.title)}</td><td>${esc(r.stateId)}</td><td>${esc(r.districtId)}</td>
    <td><span class="badge ${r.isPublished ? "pub" : "draft"}">${r.isPublished ? "Published" : "Draft"}</span></td>
    <td><button class="btn sm" data-a="edit" data-id="${esc(r.id)}">Edit</button>
        <button class="btn sm alt" data-a="toggle" data-id="${esc(r.id)}">${r.isPublished ? "Unpublish" : "Publish"}</button>
        <button class="btn sm danger" data-a="delete" data-id="${esc(r.id)}">Delete</button></td></tr>`).join("")
    : '<tr><td colspan="5">No records match.</td></tr>';
}
$("q").addEventListener("input", renderRows);

$("rows").addEventListener("click", async e => {
  const b = e.target.closest("button[data-a]"); if (!b) return;
  const r = records.find(x => x.id === b.dataset.id); if (!r) return;
  msg("");
  try {
    if (b.dataset.a === "edit") openEditor(r);
    else if (b.dataset.a === "toggle") { await updateDoc(doc(db, "heritage", r.id), { isPublished: !r.isPublished, updatedAt: serverTimestamp() }); msg(`"${r.title}" is now ${r.isPublished ? "a draft" : "published"}.`, true); await load(); }
    else if (b.dataset.a === "delete" && confirm(`Delete "${r.title}"? This cannot be undone.`)) { await deleteDoc(doc(db, "heritage", r.id)); msg(`Deleted "${r.title}".`, true); await load(); }
  } catch { msg("That action failed. You may not have permission, or the connection dropped."); }
});

const slugify = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
$("f-title").addEventListener("input", () => { if (!editingId && !slugTouched) $("f-slug").value = slugify($("f-title").value); });
$("f-slug").addEventListener("input", () => { slugTouched = true; });

function openEditor(r) {
  editingId = r ? r.id : null; slugTouched = !!r;
  $("form-title").textContent = r ? `Edit: ${r.title}` : "Add destination";
  $("f-title").value = r?.title || ""; $("f-slug").value = r?.slug || r?.id || ""; $("f-slug").disabled = !!r;
  $("f-state").value = r?.stateId || ""; $("f-district").value = r?.districtId || "";
  $("f-lat").value = r?.coordinates?.latitude ?? ""; $("f-lng").value = r?.coordinates?.longitude ?? "";
  $("f-period").value = r?.historicalPeriod || ""; $("f-description").value = r?.description || "";
  $("f-history").value = r?.history || ""; $("f-culture").value = r?.culturalSignificance || "";
  $("f-arch").value = r?.architecture || ""; $("f-visit").value = r?.visitingInformation || "";
  $("f-sources").value = (r?.sourceReferences || []).join("\n");
  $("f-published").checked = !!r?.isPublished; $("f-verify").checked = r ? !!r.needsVerification : true;
  document.querySelectorAll('input[name="cat"]').forEach(c => c.checked = (r?.categoryIds || []).includes(c.value));
  $("list-view").hidden = true; $("form").hidden = false; $("f-title").focus();
}
function closeEditor() { $("form").hidden = true; $("list-view").hidden = false; editingId = null; }
$("add").addEventListener("click", () => { msg(""); openEditor(null); });
$("cancel").addEventListener("click", closeEditor);

function readForm() {
  return {
    title: $("f-title").value.trim(), slug: $("f-slug").value.trim(),
    description: $("f-description").value.trim(), history: $("f-history").value.trim(),
    culturalSignificance: $("f-culture").value.trim(), architecture: $("f-arch").value.trim(),
    stateId: $("f-state").value, districtId: $("f-district").value.trim(),
    categoryIds: [...document.querySelectorAll('input[name="cat"]:checked')].map(c => c.value),
    coordinates: { latitude: Number($("f-lat").value), longitude: Number($("f-lng").value) },
    historicalPeriod: $("f-period").value.trim(), visitingInformation: $("f-visit").value.trim(),
    sourceReferences: $("f-sources").value.split("\n").map(s => s.trim()).filter(Boolean),
    isPublished: $("f-published").checked, needsVerification: $("f-verify").checked
  };
}
function validate(r) {
  if (!r.title || !r.description || !r.stateId || !r.districtId) return "Title, description, state and district are required.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.slug)) return "The slug may contain only lowercase letters, numbers and hyphens.";
  const { latitude: la, longitude: lo } = r.coordinates;
  if ($("f-lat").value === "" || $("f-lng").value === "" || !Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return "Enter valid coordinates (latitude -90 to 90, longitude -180 to 180).";
  return "";
}

$("form").addEventListener("submit", async e => {
  e.preventDefault(); msg("");
  const r = readForm(), err = validate(r); if (err) return msg(err);
  try {
    const ref = doc(db, "heritage", r.slug);
    if (!editingId) {
      if ((await getDoc(ref)).exists()) return msg("That slug is already used by another record. Choose a different one.");
      await setDoc(ref, { ...r, images: [], createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    } else await updateDoc(ref, { ...r, updatedAt: serverTimestamp() });
    closeEditor(); msg(`Saved "${r.title}".`, true); await load();
  } catch { msg("Could not save. You may not have permission, or the connection dropped."); }
});
