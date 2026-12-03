/**
 * Main page, "Buy Box market" section (2026-12-03; expanded the same day): the twelve pockets on a map
 * with every listing in its one pocket (data/comps.json + data/geo.json from scripts/build_underwritten.py;
 * polygons from ../notebooks/pvg_market.py), and the pocket table (window.BB from js/buybox_data.js).
 */
/* global L, BB */
(function () {
  const host = document.getElementById("pvg-map");
  if (!host || !window.L) return;
  const E = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const K = (v) => (v == null ? "—" : "$" + Math.round(v / 1000) + "k");
  const ST = { core: ["Core market", "pvg-pill--core"], expansion: ["Expansion pocket", "pvg-pill--comp"], outside: ["Outside the box", "pvg-pill--out"] };
  Promise.all([fetch("data/comps.json?v=20261203-pvg4").then((r) => r.json()), fetch("data/geo.json?v=20261203-pvg4").then((r) => r.json())]).then(([C, G]) => {
    const map = L.map(host, { zoomSnap: 0.5, scrollWheelZoom: false });
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "Tiles © Esri · River, towns: © OpenStreetMap contributors · City limits: US Census TIGER" }).addTo(map);
    const col = {};
    // Each pocket drawn as the outline of its own Airbnb listings (data/comps.json areas[].hull, as on the underwriting map).
    C.areas.forEach((s) => {
      const out = s.status === "outside";
      col[s.id] = out ? "#9aa3ad" : s.color;
      L.polygon(s.hull, { color: out ? "#8a939c" : s.color, weight: s.status === "core" ? 2.2 : out ? 1.2 : 2, dashArray: s.status === "core" ? null : "6 4", fillColor: out ? "#8a939c" : s.color, fillOpacity: s.status === "core" ? 0.1 : out ? 0.04 : 0.07 })
        .bindTooltip("<b>" + E(s.name) + "</b> · " + ST[s.status][0] + "<br>" + E(s.sub), { sticky: true }).addTo(map);
      L.marker(s.label, { interactive: false, keyboard: false, icon: L.divIcon({ className: "pvg-alab" + (out ? " is-out" : ""), iconSize: [220, 18], iconAnchor: [{ hoppers: 190, livrural: 20 }[s.key || s.id] || 110, -8],
        html: '<span style="color:' + (out ? "#5d6670" : s.color) + '">' + E(s.name.replace(" & south foothills", "").replace(" & Bridger Bowl", "")) + "</span>" }) }).addTo(map);
    });
    G.river.forEach((ln) => L.polyline(ln, { color: "#2b6ca3", weight: 2.2, opacity: 0.85, interactive: false }).addTo(map));
    const box = new Set(C.areas.filter((s) => s.status !== "outside").map((s) => s.id));
    map.fitBounds(L.latLngBounds(C.listings.map((l) => [l.lat, l.lng])).pad(0.02));
    C.listings.forEach((l) => {
      const inC = box.has(l.area);
      L.circleMarker([l.lat, l.lng], { radius: l.bedrooms >= 3 ? 5.5 : 3.8, color: "#fff", weight: 1, fillColor: inC ? col[l.area] : "#9aa3ad", fillOpacity: inC ? 0.95 : 0.55 })
        .bindPopup('<b><a href="' + E(l.url) + '" target="_blank" rel="noopener">' + E(l.title) + " ↗</a></b><br>" + K(l.revenue) + " · " + l.bedrooms + " BR · sleeps " + l.sleeps + "<br>" + E((C.areas.find((a) => a.id === l.area) || {}).name || l.area) + " · " + E(l.loc)).addTo(map);
    });
    document.getElementById("pvg-map-legend").innerHTML = C.areas.filter((s) => s.status !== "outside").map((s) => '<span><i class="pvg-dot" style="--c:' + s.color + '"></i>' + E(s.name) + ' <span class="pvg-pill ' + ST[s.status][1] + '">' + ST[s.status][0] + "</span></span>").join("") +
      '<span><i class="pvg-dot" style="--c:#9aa3ad"></i>Outside the box: Livingston town, Bozeman, the Gallatin Valley, Bridger Canyon, Belgrade &amp; Manhattan, Big Sky (reference)</span><span><i class="pvg-line pvg-line--solid" style="--c:#2b6ca3"></i>Yellowstone River</span><span class="muted">Larger dots: 3BR+</span>';
  });
  const t = document.getElementById("pvg-table");
  if (t && window.BB) {
    t.innerHTML = '<div class="bbx-table-wrap"><table class="bbx-table pvg-table"><thead><tr><th>Pocket</th><th>Status</th><th>Comp pool</th><th>Homes</th><th>Median</th><th>3BR+</th><th>3BR+ median</th><th>Why</th></tr></thead><tbody>' +
      BB.subregions.map((s) => '<tr><td><span class="pvg-sw" style="--c:' + (s.status === "outside" ? "#9aa3ad" : s.color) + '"></span><b>' + E(s.name) + '</b></td><td><span class="pvg-pill ' + ST[s.status][1] + '">' + ST[s.status][0] + "</span></td><td class=\"pvg-small\">" + E(s.poolNote) + "</td><td>" + s.n + "</td><td>" + K(s.med) + "</td><td>" + s.n3 + "</td><td>" + K(s.med3) + '</td><td class="pvg-small">' + E(s.why) + "</td></tr>").join("") +
      '</tbody></table></div><p class="pvg-note">Homes and medians: cleaned entire homes (all sizes, then 3BR+). The Buy Box page scores every pocket on photos, same-product revenue, demand, zoning and price, with the seasonal listings included.</p>';
  }
})();
