export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

export const FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='400' height='260'><rect width='100%' height='100%' fill='#e9dcc3'/><text x='50%' y='50%' text-anchor='middle' fill='#6e1423' font-family='serif' font-size='18'>Photograph unavailable</text></svg>");

export function cardEl(h) {
  const a = document.createElement("a");
  a.className = "card";
  a.href = "heritage-detail.html?id=" + encodeURIComponent(h.id);
  const img = h.images?.[0]?.url || FALLBACK;
  a.innerHTML = `<img loading="lazy" alt="${esc(h.images?.[0]?.caption || h.title)}" src="${esc(img)}">
    <div class="card-body"><h3>${esc(h.title)}</h3>
    <p class="meta">${esc(h.districtId)}, ${esc(h.stateId)}</p>
    <p>${esc(h.description)}</p></div>`;
  a.querySelector("img").onerror = e => { e.target.src = FALLBACK; };
  return a;
}
