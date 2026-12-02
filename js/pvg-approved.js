/**
 * Main page, "Approved market" section (2026-12-03): the Paradise Valley–Gardiner subregions on a map
 * with every listing of the corridor in its one subregion (data/comps.json + data/geo.json from
 * scripts/build_underwritten.py; polygons from ../notebooks/pvg_market.py), and the subregion table
 * (window.BB from js/buybox_data.js).
 */
/* global L, BB */
(function () {
  const host = document.getElementById("pvg-map");
  if (!host || !window.L) return;
  const E = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const K = (v) => (v == null ? "—" : "$" + Math.round(v / 1000) + "k");
  const ST = { core: ["Approved core", "pvg-pill--core"], comparable: ["Comparable: consider", "pvg-pill--comp"], excluded: ["Excluded", "pvg-pill--out"] };
  Promise.all([fetch("data/comps.json?v=20261203-pvg1").then((r) => r.json()), fetch("data/geo.json?v=20261203-pvg1").then((r) => r.json())]).then(([C, G]) => {
    const map = L.map(host, { zoomSnap: 1, scrollWheelZoom: false }).setView([45.37, -110.70], 10);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "Tiles © Esri · River, towns: © OpenStreetMap contributors · City limits: US Census TIGER" }).addTo(map);
    const col = {};
    G.subregions.forEach((s) => {
      col[s.key] = s.color;
      L.polygon(s.rings, { color: s.color, weight: s.status === "core" ? 2.6 : 1.6, dashArray: s.status === "core" ? null : "6 4", fillColor: s.color, fillOpacity: s.status === "core" ? 0.1 : 0.04 })
        .bindTooltip("<b>" + E(s.name) + "</b> · " + ST[s.status][0] + "<br>" + E(s.sub), { sticky: true }).addTo(map);
    });
    G.river.forEach((ln) => L.polyline(ln, { color: "#2b6ca3", weight: 2.2, opacity: 0.85, interactive: false }).addTo(map));
    G.communities.concat(G.landmarks).forEach((m) => L.marker([m.lat, m.lng], { interactive: false, icon: L.divIcon({ className: "pvg-mk", html: "<span>" + E(m.name.replace(" (Roosevelt Arch)", "")) + "</span>" }) }).addTo(map));
    const sub = new Set(G.subregions.map((s) => s.key));
    C.listings.forEach((l) => {
      const inC = sub.has(l.area);
      L.circleMarker([l.lat, l.lng], { radius: l.bedrooms >= 3 ? 5.5 : 3.8, color: "#fff", weight: 1, fillColor: inC ? col[l.area] : "#9aa3ad", fillOpacity: inC ? 0.95 : 0.55 })
        .bindPopup('<b><a href="' + E(l.url) + '" target="_blank" rel="noopener">' + E(l.title) + " ↗</a></b><br>" + K(l.revenue) + " · " + l.bedrooms + " BR · sleeps " + l.sleeps + "<br>" + E((C.areas.find((a) => a.id === l.area) || {}).name || l.area) + " · " + E(l.loc)).addTo(map);
    });
    document.getElementById("pvg-map-legend").innerHTML = G.subregions.map((s) => '<span><i class="pvg-dot" style="--c:' + s.color + '"></i>' + E(s.name) + ' <span class="pvg-pill ' + ST[s.status][1] + '">' + ST[s.status][0] + "</span></span>").join("") +
      '<span><i class="pvg-dot" style="--c:#9aa3ad"></i>Bozeman, Belgrade, Big Sky (reference)</span><span><i class="pvg-line pvg-line--solid" style="--c:#2b6ca3"></i>Yellowstone River</span><span class="muted">Larger dots: 3BR+</span>';
  });
  const t = document.getElementById("pvg-table");
  if (t && window.BB) {
    t.innerHTML = '<div class="bbx-table-wrap"><table class="bbx-table pvg-table"><thead><tr><th>Subregion</th><th>Status</th><th>Homes</th><th>Median</th><th>3BR+</th><th>3BR+ median</th><th>Why</th></tr></thead><tbody>' +
      BB.subregions.map((s) => "<tr><td><span class=\"pvg-sw\" style=\"--c:" + s.color + '"></span><b>' + E(s.name) + "</b></td><td><span class=\"pvg-pill " + ST[s.status][1] + '">' + ST[s.status][0] + "</span></td><td>" + s.n + "</td><td>" + K(s.med) + "</td><td>" + s.n3 + "</td><td>" + K(s.med3) + '</td><td class="pvg-small">' +
        ({ pinecreek: "Valley benches and river lots on both banks; 3BR+ at 1.47× size-typical; the most 3BR+ stock", emigrant: "Benches under Emigrant Peak, Chico Hot Springs; 3BR+ at 1.42×", gardiner: "Yellowstone's North Entrance; same revenue level on a summer calendar (79% of reviews June–September); thin cleaned sample",
          hoppers: "Strong rural acreage homes, but Bozeman-facing demand (the “Hooper” area)", northvalley: "Mostly small units, 0.91× size-typical", livingston: "Urban, 0.59× size-typical, own permit system" })[s.key] + "</td></tr>").join("") + "</tbody></table></div>";
  }
})();
