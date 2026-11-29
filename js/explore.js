import { getPublishedHeritage, applyFilters } from "./database.js";
import { cardEl } from "./ui.js";
import { STATES, UNION_TERRITORIES } from "./states.js";
import { CATEGORIES } from "./categories.js";
import { trackSearch } from "./userdata.js";

const $ = id => document.getElementById(id);
const grid = $("grid"), status = $("status"), more = $("more");
const PAGE = 12;
let all = [], shown = 0, current = [];

const opt = (v, t = v) => `<option value="${v}">${t}</option>`;
$("state").innerHTML = opt("", "All states and territories") +
  `<optgroup label="States">${STATES.map(s => opt(s)).join("")}</optgroup>` +
  `<optgroup label="Union Territories">${UNION_TERRITORIES.map(s => opt(s)).join("")}</optgroup>`;
$("category").innerHTML = opt("", "All categories") + CATEGORIES.map(c => opt(c.id, c.label)).join("");

function fillDistricts() {
  const state = $("state").value, sel = $("district");
  if (!state) { sel.disabled = true; sel.innerHTML = opt("", "Choose a state first"); return; }
  const names = [...new Set(all.filter(h => h.stateId === state).map(h => h.districtId).filter(Boolean))].sort();
  sel.disabled = names.length === 0;
  sel.innerHTML = opt("", names.length ? "All districts" : "No districts listed yet") + names.map(n => opt(n)).join("");
}

function draw(reset) {
  if (reset) { grid.innerHTML = ""; shown = 0; }
  current.slice(shown, shown + PAGE).forEach(h => grid.appendChild(cardEl(h)));
  shown = Math.min(shown + PAGE, current.length);
  more.hidden = shown >= current.length;
  status.textContent = current.length
    ? `Showing ${shown} of ${current.length} destinations`
    : "No destinations match these filters. Clear the search or choose another option.";
}

function update() {
  current = applyFilters(all, {
    text: $("search").value, state: $("state").value, district: $("district").value,
    category: $("category").value, sort: $("sort").value
  });
  draw(true);
}

let timer, saveTimer;
$("search").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(update, 250); clearTimeout(saveTimer); saveTimer = setTimeout(() => trackSearch($("search").value), 1500); });
$("state").addEventListener("change", () => { fillDistricts(); update(); });
["district", "category", "sort"].forEach(id => $(id).addEventListener("change", update));
more.addEventListener("click", () => draw(false));

const q0 = new URLSearchParams(location.search).get("q");
if (q0) $("search").value = q0.slice(0, 80);

try {
  status.textContent = "Loading heritage records…";
  all = await getPublishedHeritage();
  update();
} catch (e) {
  status.textContent = e.message === "NOT_CONFIGURED"
    ? "Firebase is not configured yet. Paste your web config into js/firebase.js."
    : "Could not load heritage records. Check your connection and Firestore rules.";
}
