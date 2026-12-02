/**
 * Buy Boxes page (Paradise Valley–Gardiner): the small helper set the reused Island Park ladder
 * (bb-ladder.js) expects: window.BBX (formatting, names, tooltip) and window.BBC. Load before bb-ladder.js.
 */
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const SR = {};
  (window.BB.subregions || []).forEach((s) => (SR[s.key] = s));
  const BBX = (window.BBX = {
    esc,
    money: (v) => (v == null ? "—" : "$" + Math.round(v).toLocaleString("en-US")),
    k: (v) => (v == null ? "—" : "$" + Math.round(v / 1000) + "k"),
    x: (v) => (v == null ? "—" : v.toFixed(2) + "×"),
    pct: (v, d) => (v == null ? "—" : (v * 100).toFixed(d == null ? 0 : d) + "%"),
    displayName: (p) => p.t,
    areaName: (a) => (SR[a] ? SR[a].name : a),
    hotName: (h) => { const x = (window.BB.hot || []).find((z) => z.id === h); return x ? x.name + " hotspot" : ""; },
    PERF: { top: { color: "#075646", label: "Top quarter for its size" }, mid: { color: "#8fbcae", label: "Middle half" }, low: { color: "#c9a227", label: "Bottom quarter" } },
    GROUP: {
      lux: { label: "Luxury new build (modern or timber-and-stone)", short: "Luxury", color: "#1f3b57", ink: "#fff" },
      upd: { label: "Ordinary house or cabin, updated interior", short: "Updated ordinary", color: "#d99132", ink: "#2b1d05" },
      ord: { label: "Ordinary house or cabin, standard or dated interior", short: "Ordinary", color: "#8fbcae", ink: "#0d2b24" },
    },
    STYLE: { M: "Modern / contemporary", R: "Timber-and-stone lodge", L: "Log home or log-sided cabin", B: "Barn-style or farmhouse", H: "Ordinary house" },
  });
  window.BBC = { pageAmen: {}, names: {} };
  // tooltip
  let tipEl = null;
  BBX.tip = {
    show(html, ev) {
      tipEl = tipEl || document.getElementById("bbx-tip");
      if (!tipEl) return;
      tipEl.innerHTML = html; tipEl.hidden = false;
      const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
      let x = ev.clientX + 14, y = ev.clientY + 14;
      if (x + w > innerWidth - 8) x = ev.clientX - w - 14;
      if (y + h > innerHeight - 8) y = ev.clientY - h - 14;
      tipEl.style.left = x + "px"; tipEl.style.top = y + "px";
    },
    hide() { if (tipEl) tipEl.hidden = true; },
  };
})();
