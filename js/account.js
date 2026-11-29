import { authAvailable, watchUser, whenUser, signIn, createAccount, resetPassword, signOutUser, removeAccount } from "./auth.js";
import { getProfile, saveConsent, clearHistory, deleteProfile } from "./userdata.js";
import { esc } from "./ui.js";

const $ = id => document.getElementById(id);
let creating = false;

const say = (id, text, ok = false) => { const el = $(id); el.textContent = text; el.className = ok ? "ok" : "error"; };
function errText(e) {
  const c = e?.code || "";
  if (c === "auth/email-already-in-use") return "An account with this email already exists. Try signing in.";
  if (c === "auth/weak-password") return "Choose a stronger password (at least 8 characters).";
  if (c === "auth/invalid-email") return "That email address does not look right.";
  if (c === "auth/too-many-requests") return "Too many attempts. Please wait a few minutes and try again.";
  if (c === "auth/requires-recent-login") return "For safety, please sign out, sign in again, and then retry.";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(c)) return "Sign-in failed. Check your email and password.";
  return "Something went wrong. Please try again.";
}

async function showAccount(user) {
  $("forms").hidden = true; $("account").hidden = false;
  $("who").textContent = user.email;
  const body = $("history");
  body.textContent = "Loading…";
  let p = null;
  try { p = await getProfile(user.uid); } catch { body.textContent = "Could not load your history right now."; return; }
  if (!p?.historyConsent) {
    body.innerHTML = '<p>History saving is off for this account.</p><button id="turnon" class="btn" type="button">Save my recent searches and views</button>';
    $("turnon").onclick = async () => { await saveConsent(user.uid); showAccount(user); };
    return;
  }
  const s = p.recentSearches || [], v = p.recentViews || [];
  body.innerHTML = `<h3>Recent searches</h3>${s.length ? `<p>${s.map(t => `<a class="chip" href="explore.html?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join("")}</p>` : "<p>None yet.</p>"}
    <h3>Recently viewed places</h3>${v.length ? `<ul>${v.map(x => `<li><a href="heritage-detail.html?id=${encodeURIComponent(x.id)}">${esc(x.title)}</a>${x.districtId ? " – " + esc(x.districtId) + ", " + esc(x.stateId) : ""}</li>`).join("")}</ul>` : "<p>None yet.</p>"}
    <button id="clear" class="btn alt" type="button">Clear my history</button>`;
  $("clear").onclick = async () => { await clearHistory(user.uid); showAccount(user); };
}

watchUser(user => {
  if (creating) return;
  if (!authAvailable) { $("forms").hidden = false; say("login-msg", "Firebase is not configured yet. Paste your web config into js/firebase.js."); return; }
  if (user) showAccount(user); else { $("account").hidden = true; $("forms").hidden = false; }
});

$("login-form").addEventListener("submit", async e => {
  e.preventDefault(); say("login-msg", "Signing in…", true);
  try { await signIn($("l-email").value.trim(), $("l-password").value); $("l-password").value = ""; say("login-msg", ""); }
  catch (err) { say("login-msg", errText(err)); }
});

$("reset").addEventListener("click", async () => {
  const email = $("l-email").value.trim();
  if (!email) return say("login-msg", "Type your email in the box above first, then click this again.");
  try { await resetPassword(email); } catch { /* do not reveal whether the account exists */ }
  say("login-msg", "If an account exists for that email, a password reset link has been sent. Check your spam folder too.", true);
});

$("signup-form").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("s-email").value.trim(), pw = $("s-password").value;
  if (pw.length < 8) return say("signup-msg", "Choose a password with at least 8 characters.");
  if (pw !== $("s-password2").value) return say("signup-msg", "The two passwords do not match.");
  if (!$("s-consent").checked) return say("signup-msg", "Please tick the box to agree to history saving, or skip creating an account.");
  say("signup-msg", "Creating your account…", true);
  creating = true;
  try {
    const cred = await createAccount(email, pw);
    await saveConsent(cred.user.uid);
    creating = false; $("s-password").value = ""; $("s-password2").value = ""; say("signup-msg", "");
    showAccount(cred.user);
  } catch (err) { creating = false; say("signup-msg", errText(err)); }
});

$("signout").addEventListener("click", () => signOutUser());
$("delete").addEventListener("click", async () => {
  if (!confirm("Delete your account and saved history? This cannot be undone.")) return;
  try {
    const u = await whenUser();
    await deleteProfile(u.uid); await removeAccount();
  } catch (err) { say("acct-msg", errText(err)); }
});
