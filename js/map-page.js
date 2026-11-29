import { getPublishedHeritage } from "./database.js";
import { createMap, markerFor, locateUser } from "./maps.js";
import { validCoords, distanceKm } from "./geo.js";
import { CATEGORIES } from "./categories.js";

const $ = id => document.getElementById(id);
const status = $("status");
const opt = (v, t = v) => `<option value="${v}">${t}</option>`;
let all = [], user = null;

if (typeof L === "undefined") {
  status.textContent = "The map library could not load. Check your internet connection and refresh.";
  throw new Error("Leaflet missing");
}
const map = createMap($("map"));
const layer = L.layerGroup().addTo(map);
const youLayer = L.layerGroup().addTo(map);
$("category").innerHTML = opt("", "All categories") + CATEGORIES.map(c => opt(c.id, c.label)).join("");

function fillStates() {
  const s = [...new Set(all.map(h => h.stateId).filter(Boolean))].sort();
  $("state").innerHTML = opt("", "All states") + s.map(x => opt(x)).join("");
}
function fillDistricts() {
  const st = $("state").value, sel = $("district");
  if (!st) { sel.disabled = true; sel.innerHTML = opt("", "Choose a state first"); return; }
  const d = [...new Set(all.filter(h => h.stateId === st).map(h => h.districtId).filter(Boolean))].sort();
  sel.disabled = !d.length;
  sel.innerHTML = opt("", "All districts") + d.map(x => opt(x)).join("");
}

function render(fit = true) {
  layer.clearLayers();
  const st = $("state").value, d = $("district").value, c = $("category").value;
  const items = all.filter(h => validCoords(h.coordinates) && (!st || h.stateId === st) &&
    (!d || h.districtId === d) && (!c || (h.categoryIds || []).includes(c)));
  items.forEach(h => markerFor(h, user ? distanceKm(user, h.coordinates) : null).addTo(layer));
  const skipped = all.filter(h => !validCoords(h.coordinates)).length;
  status.textContent = (items.length ? `Showing ${items.length} place${items.length > 1 ? "s" : ""} on the map.` : "No places match these filters.") +
    (skipped ? ` ${skipped} place${skipped > 1 ? "s have" : " has"} no valid coordinates and ${skipped > 1 ? "are" : "is"} not shown.` : "");
  if (fit && items.length) map.fitBounds(L.latLngBounds(items.map(h => [h.coordinates.latitude, h.coordinates.longitude])).pad(0.3), { maxZoom: 12 });
}

$("state").addEventListener("change", () => { fillDistricts(); render(); });
["district", "category"].forEach(id => $(id).addEventListener("change", () => render()));

$("locate").addEventListener("click", () => {
  $("locmsg").textContent = "Asking for your location…";
  locateUser(pos => {
    user = pos;
    youLayer.clearLayers();
    L.circleMarker([pos.latitude, pos.longitude], { radius: 9, color: "#1b4f9c", fillColor: "#3b82f6", fillOpacity: 0.9 }).bindPopup("You are here (approximate)").addTo(youLayer);
    map.setView([pos.latitude, pos.longitude], 8);
    $("locmsg").textContent = "Location found. Click any marker to see its approximate distance from you.";
    render(false);
  }, msg => { $("locmsg").textContent = msg; });
});

try {
  status.textContent = "Loading places…";
  all = await getPublishedHeritage();
  fillStates(); fillDistricts(); render();
} catch (e) {
  status.textContent = e.message === "NOT_CONFIGURED"
    ? "Firebase is not configured yet. Paste your web config into js/firebase.js."
    : "Could not load places. Check your connection and Firestore rules.";
}
