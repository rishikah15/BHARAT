import { esc } from "./ui.js";
import { fmtKm } from "./geo.js";

// Needs Leaflet (global L) loaded from cdnjs before this module runs.
export function createMap(el, center = [22.5, 79], zoom = 5) {
  const map = L.map(el).setView(center, zoom);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
  }).addTo(map);
  return map;
}

export function markerFor(h, km = null) {
  const c = h.coordinates;
  return L.circleMarker([c.latitude, c.longitude], { radius: 8, color: "#6e1423", weight: 2, fillColor: "#b8923a", fillOpacity: 0.9 })
    .bindPopup(`<strong>${esc(h.title)}</strong><br>${esc(h.districtId)}, ${esc(h.stateId)}` +
      (km != null ? `<br>About ${fmtKm(km)} from you (straight line)` : "") +
      `<br><a href="heritage-detail.html?id=${encodeURIComponent(h.id)}">View details</a>`);
}

// Only called when the person clicks the button. Asks once; never tracks continuously.
export function locateUser(onOk, onFail) {
  if (!("geolocation" in navigator)) return onFail("Your browser does not support location.");
  navigator.geolocation.getCurrentPosition(
    p => onOk({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
    e => onFail(e.code === 1 ? "Location permission was denied. The map still works without it." : "Could not get your location."),
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
}
