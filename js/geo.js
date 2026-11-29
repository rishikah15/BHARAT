export const validCoords = c => !!c && Number.isFinite(c.latitude) && Number.isFinite(c.longitude)
  && Math.abs(c.latitude) <= 90 && Math.abs(c.longitude) <= 180;

// Straight-line (great-circle) distance in km. It is approximate, not a driving distance.
export function distanceKm(a, b) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude), dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const fmtKm = km => km < 10 ? km.toFixed(1) + " km" : Math.round(km) + " km";

// Places within radiusKm of origin. Places without valid coordinates are never included.
export function nearby(origin, items, radiusKm, excludeId) {
  return items.filter(h => h.id !== excludeId && validCoords(h.coordinates))
    .map(h => ({ item: h, km: distanceKm(origin, h.coordinates) }))
    .filter(x => x.km <= radiusKm)
    .sort((a, b) => a.km - b.km);
}
