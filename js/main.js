import { getPublishedHeritage, applyFilters } from "./database.js";
import { cardEl, esc } from "./ui.js";
import { whenUser } from "./auth.js";
import { getProfile } from "./userdata.js";

const grid = document.getElementById("grid");
const status = document.getElementById("status");
const search = document.getElementById("search");
let all = [];

function render(items) {
  grid.innerHTML = "";
  if (!items.length) { status.textContent = "No destinations match your search. Try a different name or state."; return; }
  status.textContent = `${items.length} destination${items.length > 1 ? "s" : ""}`;
  items.slice(0, 6).forEach(h => grid.appendChild(cardEl(h)));
}

let timer;
search.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => render(applyFilters(all, { text: search.value })), 250);
});

// "Welcome back" for signed-in people who agreed to history saving. Fails quietly.
async function welcomeBack() {
  try {
    const user = await whenUser();
    if (!user) return;
    const p = await getProfile(user.uid);
    if (!p?.historyConsent) return;
    const s = p.recentSearches || [], v = p.recentViews || [];
    if (!s.length && !v.length) return;
    let html = "";
    if (v.length) html += `<p>Last time you looked at <a href="heritage-detail.html?id=${encodeURIComponent(v[0].id)}"><strong>${esc(v[0].title)}</strong></a>.</p>`;
    if (s.length) html += `<p>Your recent searches: ${s.map(t => `<a class="chip" href="explore.html?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join("")}</p>`;
    if (v.length > 1) html += `<p>Recently viewed: ${v.slice(1, 6).map(x => `<a class="chip" href="heritage-detail.html?id=${encodeURIComponent(x.id)}">${esc(x.title)}</a>`).join("")}</p>`;
    document.getElementById("welcome-body").innerHTML = html;
    document.getElementById("welcome").hidden = false;
  } catch { /* optional feature */ }
}

try {
  status.textContent = "Loading heritage records…";
  all = await getPublishedHeritage();
  render(all);
} catch (e) {
  status.textContent = e.message === "NOT_CONFIGURED"
    ? "Firebase is not configured yet. Paste your web config into js/firebase.js (see README)."
    : "Could not load heritage records. Check your connection and Firestore rules.";
}
welcomeBack();
