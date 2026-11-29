import { getHeritageById, getPublishedHeritage } from "./database.js";
import { esc, FALLBACK, cardEl } from "./ui.js";
import { validCoords, nearby, fmtKm } from "./geo.js";
import { createMap } from "./maps.js";
import { trackView } from "./userdata.js";

const root = document.getElementById("detail");
const id = new URLSearchParams(location.search).get("id");
const section = (title, text) => text ? `<section><h2>${title}</h2><p>${esc(text)}</p></section>` : "";

function render(h) {
  document.title = `${h.title} – BHARAT`;
  const c = h.coordinates, valid = validCoords(c);
  const imgs = h.images?.length ? h.images : [{ url: FALLBACK, caption: "" }];
  const lic = i => i.license ? (i.sourceUrl ? ` (<a href="${esc(i.sourceUrl)}" target="_blank" rel="noopener">${esc(i.license)}</a>)` : ` (${esc(i.license)})`) : "";
  root.innerHTML = `
    <h1>${esc(h.title)}</h1>
    <p class="meta">${esc(h.districtId)}, ${esc(h.stateId)}${h.historicalPeriod ? " · " + esc(h.historicalPeriod) : ""}</p>
    ${h.needsVerification ? '<p class="notice">This entry is awaiting verification against published sources.</p>' : ""}
    <div class="gallery">${imgs.map(i => `<figure><img loading="lazy" src="${esc(i.url)}" alt="${esc(i.caption || h.title)}"><figcaption>${esc(i.caption || "")}${i.credit ? " Photo: " + esc(i.credit) : ""}${lic(i)}</figcaption></figure>`).join("")}</div>
    ${section("Overview", h.description)}
    ${section("Historical background", h.history)}
    ${section("Cultural significance", h.culturalSignificance)}
    ${section("Architecture", h.architecture)}
    ${section("Visiting information", h.visitingInformation)}
    <section><h2>Location</h2>
    ${valid ? `<p>Coordinates: ${c.latitude}, ${c.longitude}</p>
      <div id="detail-map" class="map-box" role="region" aria-label="Map showing ${esc(h.title)}"></div>
      <p><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${c.latitude},${c.longitude}">Directions (Google Maps)</a>
      <a class="btn alt" target="_blank" rel="noopener" href="https://www.openstreetmap.org/directions?route=%3B${c.latitude}%2C${c.longitude}">Directions (OpenStreetMap)</a></p>`
      : "<p>Coordinates are not available for this place.</p>"}</section>
    <section id="nearby"><h2>Nearby heritage</h2>
    ${valid ? `<label for="radius">Search radius</label>
      <select id="radius"><option value="25">25 km</option><option value="50">50 km</option><option value="100">100 km</option><option value="250" selected>250 km</option><option value="500">500 km</option><option value="1000">1000 km</option></select>
      <p id="nearby-status" role="status" aria-live="polite"></p><div id="nearby-list" class="grid"></div>`
      : "<p>Nearby places cannot be shown because this place has no valid coordinates.</p>"}</section>
    ${h.sourceReferences?.length ? `<section><h2>Sources</h2><ul>${h.sourceReferences.map(s => `<li>${esc(s)}</li>`).join("")}</ul></section>` : ""}`;
  root.querySelectorAll(".gallery img").forEach(im => im.onerror = () => { im.src = FALLBACK; });
  if (valid) { drawMap(h); loadNearby(h); }
}

function drawMap(h) {
  const el = document.getElementById("detail-map");
  if (typeof L === "undefined") { el.textContent = "The map could not load. Check your internet connection."; return; }
  const c = h.coordinates, map = createMap(el, [c.latitude, c.longitude], 13);
  L.circleMarker([c.latitude, c.longitude], { radius: 9, color: "#6e1423", weight: 2, fillColor: "#b8923a", fillOpacity: 0.9 }).addTo(map).bindPopup(esc(h.title)).openPopup();
}

async function loadNearby(h) {
  const list = document.getElementById("nearby-list"), st = document.getElementById("nearby-status"), sel = document.getElementById("radius");
  let all = [];
  try { all = await getPublishedHeritage(); } catch { st.textContent = "Could not load nearby places."; return; }
  const show = () => {
    const km = Number(sel.value), res = nearby(h.coordinates, all, km, h.id);
    list.innerHTML = "";
    st.textContent = res.length
      ? `${res.length} place${res.length > 1 ? "s" : ""} within ${km} km (approximate straight-line distances).`
      : `No other places in the database within ${km} km. Try a larger radius.`;
    res.forEach(({ item, km: d }) => {
      const a = cardEl(item);
      a.querySelector(".meta").insertAdjacentHTML("afterend", `<p class="dist">About ${fmtKm(d)} away</p>`);
      list.appendChild(a);
    });
  };
  sel.addEventListener("change", show);
  show();
}

try {
  if (!id) root.textContent = "No destination selected. Go back to Explore and choose one.";
  else {
    root.textContent = "Loading…";
    const h = await getHeritageById(id);
    if (h) { render(h); trackView(h); } else root.textContent = "This destination was not found or is not published yet.";
  }
} catch (e) {
  root.textContent = e.message === "NOT_CONFIGURED"
    ? "Firebase is not configured yet. Paste your web config into js/firebase.js."
    : "Could not load this destination. Check your connection and Firestore rules.";
}
