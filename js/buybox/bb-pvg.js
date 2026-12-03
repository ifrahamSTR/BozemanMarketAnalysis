/**
 * Paradise Valley–Gardiner Buy Box 1 (3BR+ whole house): second iteration and expansion pass, 2026-12-03.
 * Renders every section of buybox.html from window.BB (js/buybox_data.js, scripts/build_buybox.py).
 * One evidence-set control (whole box / one comp pool; cleaned + seasonal / cleaned only / seasonal only)
 * drives every count, chart, the ladder and the map, so the numbers on the page always describe the same homes.
 * "Where the box applies" scores all twelve pockets of the workbook on the expansion tests (research/pvg/expand.py).
 */
/* global BB, L, openLightbox */
(function () {
  "use strict";
  if (!window.BB) return;
  // ------------------------------------------------------------------ helpers
  const E = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const K = (v) => (v == null ? "—" : "$" + Math.round(v / 1000) + "k");
  const M = (v) => (v == null ? "—" : "$" + Math.round(v).toLocaleString("en-US"));
  const PCT = (v, d) => (v == null ? "—" : (v * 100).toFixed(d || 0) + "%");
  const $ = (id) => document.getElementById(id);
  const median = (a) => { if (!a.length) return null; const v = a.slice().sort((x, y) => x - y), m = (v.length - 1) / 2; return (v[Math.floor(m)] + v[Math.ceil(m)]) / 2; };
  const quant = (a, q) => { if (!a.length) return null; const v = a.slice().sort((x, y) => x - y), i = (v.length - 1) * q, lo = Math.floor(i); return v[lo] + (v[Math.min(lo + 1, v.length - 1)] - v[lo]) * (i - lo); };
  const air = (id) => "https://www.airbnb.com/rooms/" + id;
  const P = {}; BB.pts.forEach((p) => (P[p.id] = p));
  const SR = {}; BB.subregions.forEach((s) => (SR[s.key] = s));
  const POOLS = [["core", "Core market"], ["hoppers", SR.hoppers.name], ["livrural", SR.livrural.name], ["gateway", SR.gateway.name]];
  const POOLNAME = Object.fromEntries(POOLS);
  const STATUS = { core: ["Core market", "pvg-pill--core"], expansion: ["Expansion pocket", "pvg-pill--comp"], outside: ["Outside the box", "pvg-pill--out"] };
  const seg = BB.seg, model = BB.tests.model;
  const hasTub = (p) => p.f.includes("hot_tub");
  const CLS = {
    upd: { label: "Ordinary house, updated interior", short: "Updated ordinary", color: "#d99132", ink: "#2b1d05" },
    std: { label: "Ordinary house, standard or dated interior", short: "Standard ordinary", color: "#6fa898", ink: "#0d2b24" },
    lux: { label: "Custom or luxury build", short: "Luxury build", color: "#1f3b57", ink: "#ffffff" },
  };
  const ORDER = ["upd", "std", "lux"];
  const CASES = [
    { key: "base", lo: 80000, hi: 90000, label: "Base, as bought", color: "rgba(217,145,50,0.16)" },
    { key: "target", lo: 105000, hi: 120000, label: "Target", color: "rgba(7,86,70,0.16)" },
    { key: "stretch", lo: 135000, hi: 260000, label: "Stretch", color: "rgba(7,86,70,0.06)" },
  ];
  const FIN = { dated: "Dated interior", standard: "Standard interior", updated: "Updated interior", designer: "Designer interior" };
  const VIEW = ["No view in the photos", "Partial or distant view", "Clear mountain view", "Panoramic view"];
  const VFROM = { both: "deck and great room", deck: "the deck", living: "the great room only", yard: "the yard only", none: "nowhere" };
  const ARCH = { ranch: "Ranch / single-storey", twostorey: "Two-storey house", log: "Log home or log-sided cabin", modern: "Modern or contemporary", lodge: "Timber lodge", other: "Barn-style or other", manufactured: "Manufactured" };
  const SRC = { cleaned: "Cleaned data", seasonal: "Seasonal listing" };
  const caseOf = (v) => (v >= 135000 ? "stretch" : v >= 105000 ? "target" : v >= 80000 ? "base" : "below");
  const tCall = (t) => (Math.abs(t) >= 2 ? "clear" : Math.abs(t) >= 1.6 ? "likely" : "uncertain");
  const read = (title, html, cls) => '<div class="bbx-read' + (cls ? " " + cls : "") + '">' + (title ? '<p class="bbx-read__title">' + title + "</p>" : "") + html + "</div>";
  const table = (head, rows, cls) => '<div class="pvg-tablewrap"><table class="pvg-table ' + (cls || "") + '"><thead><tr>' + head.map((h) => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
  const few = (n, s) => (n < 4 ? '<span class="pvg-few" title="fewer than 4 homes">' + s + "</span>" : s);
  const clsTag = (c) => '<span class="pvg-cls" style="--c:' + CLS[c].color + ";--ink:" + CLS[c].ink + '">' + CLS[c].short + "</span>";
  const photoBtn = (src, cap, alt) => '<button type="button" class="pvg-ph" data-lightbox="' + E(src) + '" data-caption="' + E(cap) + '"><img loading="lazy" decoding="async" src="' + E(src) + '" alt="' + E(alt || cap) + '" /></button>';

  // tooltip
  const tipEl = $("bbx-tip");
  const tip = {
    show(html, ev) {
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
  const tipHome = (p) => '<div class="bbx-tip__t">' + E(p.t) + '</div><div class="bbx-tip__r"><strong>' + K(p.rev) + "</strong> modelled · " + K(p.act) + " booked · " + p.br + " BR · " + p.ba + " BA · sleeps " + p.sl + "</div>" +
    '<div class="bbx-tip__r">' + CLS[p.cls].label + " · " + FIN[p.fin].toLowerCase() + (hasTub(p) ? " · hot tub" : "") + "</div>" +
    '<div class="bbx-tip__r">' + E(SR[p.area].name) + (p.core ? "" : " · own comp pool") + (p.src === "seasonal" ? " · seasonal listing" : "") + "</div>";

  // ------------------------------------------------------------------ evidence set (global scope)
  const S = { area: "box", data: "both" };
  const inArea = (p, a) => a === "box" || p.pool === a;
  const inScope = (p) => inArea(p, S.area) && (S.data === "both" ? true : p.src === S.data);
  const scoped = () => BB.pts.filter(inScope);
  const listeners = [];
  function renderScope() {
    const host = document.querySelector("#pvg-scope .pvg-scope__inner");
    const n = (f) => BB.pts.filter(f).length;
    const chip = (k, v, l, c) => '<button type="button" class="pvg-chip' + (S[k] === v ? " is-on" : "") + '" data-k="' + k + '" data-v="' + v + '">' + l + ' <span class="muted">' + c + "</span></button>";
    const nArea = (a) => n((p) => inArea(p, a) && (S.data === "both" || p.src === S.data));
    const nData = (d) => n((p) => inArea(p, S.area) && (d === "both" || p.src === d));
    host.innerHTML = '<span class="pvg-scope__l">Evidence set</span>' +
      '<div class="pvg-chips" role="group" aria-label="Comp pool">' + chip("area", "box", "Whole box", nArea("box")) + POOLS.map(([k, l]) => chip("area", k, k === "core" ? l : l.replace(" & south foothills", ""), nArea(k))).join("") + "</div>" +
      '<div class="pvg-chips" role="group" aria-label="Data">' + chip("data", "both", "Cleaned + seasonal", nData("both")) + chip("data", "cleaned", "Cleaned only", nData("cleaned")) + chip("data", "seasonal", "Seasonal only", nData("seasonal")) + "</div>" +
      '<span class="pvg-scope__n"><b>' + scoped().length + "</b> homes in every section below</span>";
  }
  document.addEventListener("click", (ev) => {
    const c = ev.target.closest("#pvg-scope .pvg-chip");
    if (!c) return;
    S[c.dataset.k] = c.dataset.v;
    renderScope();
    listeners.forEach((f) => f());
  });
  const onScope = (f) => { listeners.push(f); f(); };

  // ------------------------------------------------------------------ hero
  function renderHero() {
    const a = seg.achTub, b = seg.achNoTub, pc = BB.segPool;
    $("pvg-hero-sub").innerHTML = "Buy an <b>ordinary 3–4 bedroom house</b> (ranch, two-storey or log) whose deck faces the mountains, then add the <b>hot tub</b>, a fire pit and bunks to sleep 8–10. " +
      "The box now runs from Gallatin Gateway to Gardiner: the Paradise Valley–Gardiner core plus <b>three expansion pockets</b>, each with its own comps. Across the box, ordinary 3BR+ homes with a listed hot tub earn a median <b>" + K(a.q[1]) + "</b> (" + a.n + " homes; " +
      K(pc.core.achTub.q[1]) + " in the core, " + K(pc.gateway.achTub.q[1]) + " at Gallatin Gateway) against " + K(b.q[1]) + " without (" + b.n + ").";
    $("pvg-hero-chips").innerHTML = ["3–4 BR · 2+ BA", "Sleeps 8–10", "Ordinary build", "Hot tub + view deck", "$105–120k target", "Up to ~$800k"].map((t, i) => '<span class="pvg-pill' + (i >= 4 ? " pvg-pill--gold" : "") + '">' + t + "</span>").join("");
    const rows = [
      ["Bedrooms / baths", "3–4 BR (5 welcome), 2+ baths; a 3BR with a room that converts to bunks"],
      ["Sleeps", "8–10; 11+ only at 4BR+"],
      ["The house", "Ordinary ranch, two-storey or log home. No style premium; luxury builds are not the base case"],
      ["Must-haves", "Hot tub on the view side; a deck or porch facing the mountains"],
      ["Add", "Fire pit, outdoor dining for 10, bunk room, family gear; sauna later"],
      ["Revenue", "Target $105–120k modelled (≈ " + K(105000 * seg.actPot) + "–" + K(120000 * seg.actPot) + " booked); as bought $80–90k"],
      ["Price", "Up to about $800k: where the target breaks even on booked revenue with the sheets’ financing and OPEX"],
      ["Where", "Core: Pine Creek & Pray, Emigrant–Chico–Upper Valley, Gardiner Gateway (one comp pool). Expansion, own comps: Hoppers & Bozeman Pass, Livingston outskirts, Gallatin Gateway & south foothills (price-limited)"],
      ["Not here", "Bozeman city (closed to investor STRs), the Gallatin Valley floor, Bridger Bowl, Big Sky, Livingston, Belgrade and Manhattan towns"],
      ["Rules", "Zoning must list the use: open in Park County outside two districts; in Gallatin County only unzoned land or a conditional-use permit (Bozeman Pass). Covenants clear"],
    ];
    $("pvg-spec").innerHTML = '<p class="pvg-spec__eyebrow">The box in brief</p><dl>' + rows.map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>").join("") + "</dl>";
    const kpi = (v, l, cls) => '<div class="pvg-kpi' + (cls ? " " + cls : "") + '"><div class="pvg-kpi__v">' + v + '</div><div class="pvg-kpi__l">' + l + "</div></div>";
    $("pvg-kpis").innerHTML = kpi(K(seg.all.q[1]), seg.all.n + " 3BR+ homes in the box (" + seg.nCore + " core, " + seg.nExp + " expansion), median") + kpi(K(a.q[1]), "ordinary homes with a hot tub (" + a.n + ")", "is-good") +
      kpi(K(b.q[1]), "ordinary homes without one (" + b.n + ")") + kpi("$105–120k", "revenue target; booked revenue runs " + PCT(seg.actPot) + " of modelled", "is-gold") +
      kpi("≤ " + K(BB.ceil.beAct120), "break-even price at $120k on booked revenue (" + K(BB.ceil.beAct105) + " at $105k)");
  }

  // ------------------------------------------------------------------ 1. market
  function renderMarket() {
    const pts = scoped(), revs = pts.map((p) => p.rev), acts = pts.map((p) => p.act).filter((v) => v != null);
    const nS = pts.filter((p) => p.src === "seasonal").length;
    const kpi = (v, l) => '<div class="pvg-kpi"><div class="pvg-kpi__v">' + v + '</div><div class="pvg-kpi__l">' + l + "</div></div>";
    $("mk-kpis").innerHTML = kpi(pts.length, "3BR+ homes (" + (pts.length - nS) + " cleaned, " + nS + " seasonal)") + kpi(K(median(revs)), "median modelled revenue") +
      kpi(K(quant(revs, 0.25)) + "–" + K(quant(revs, 0.75)), "middle half") + kpi(PCT(pts.filter((p) => p.rev >= 105000).length / (pts.length || 1)), "reach $105k") +
      kpi(K(median(acts)), "median booked revenue (trailing year)") + kpi(ORDER.map((c) => pts.filter((p) => p.cls === c).length).join(" / "), "updated / standard / luxury");
    strip($("mk-strip"), pts);
    const cap = [["3BR sleeping up to 8", (p) => p.br === 3 && p.sl <= 8], ["3BR sleeping 9–10", (p) => p.br === 3 && p.sl >= 9 && p.sl <= 10], ["3BR sleeping 11+", (p) => p.br === 3 && p.sl >= 11],
      ["4BR sleeping up to 10", (p) => p.br === 4 && p.sl <= 10], ["4BR sleeping 11+", (p) => p.br === 4 && p.sl >= 11], ["5BR+", (p) => p.br >= 5]];
    $("mk-cap").innerHTML = table(["Homes", "n", "Median", "Ordinary only", "With hot tub"], cap.map(([l, f]) => {
      const g = pts.filter(f), o = g.filter((p) => p.cls !== "lux"), t = g.filter(hasTub);
      return "<tr><td>" + l + "</td><td>" + g.length + "</td><td><b>" + few(g.length, K(median(g.map((p) => p.rev)))) + "</b></td><td>" + few(o.length, K(median(o.map((p) => p.rev)))) + ' <span class="muted">(' + o.length + ")</span></td><td>" + few(t.length, K(median(t.map((p) => p.rev)))) + ' <span class="muted">(' + t.length + ")</span></td></tr>";
    }), "pvg-table--num");
  }
  function renderMarketStatic() {
    const mx = Math.max(...BB.byBr.map((b) => b.med));
    $("mk-size").innerHTML = table(["Size", "Homes", "Median revenue", "Middle half", "Sleeps", "ADR · occ."], BB.byBr.map((b) =>
      '<tr class="' + (b.label.startsWith("1") || b.label.startsWith("2") ? "is-dim" : "") + '"><td><b>' + b.label + "</b></td><td>" + b.n + '</td><td><span class="pvg-bar"><i style="width:' + (b.med / mx) * 100 + '%"></i><b>' + K(b.med) + "</b></span></td><td>" +
      (b.n >= 4 ? K(b.p25) + "–" + K(b.p75) : "—") + "</td><td>" + b.sleeps + "</td><td>$" + b.adr + " · " + b.occ + "%</td></tr>"), "pvg-table--size") +
      '<p class="pvg-note">Every cleaned entire home in the box’s six pockets, all sizes. A 3BR earns about 1.5× a 2BR; past 3BR, capacity matters more than the bedroom count.</p>';
    $("mk-read").innerHTML = read("One box, 3BR+, holds.",
      "<p>A 3BR earns " + K(BB.byBr[2].med) + " against " + K(BB.byBr[1].med) + " for a 2BR in the box. Above that, what sleeps 9–10 earns: a 3BR with bunks matches a 4BR that sleeps up to 10, and 4BRs pull ahead only when they sleep 11+. " +
      "The like-for-like set (ordinary 3–4BR, 2–3 baths, sleeps 8–12) has " + seg.lfl.n + " homes across the box at a median " + K(seg.lfl.q[1]) + " today; the same kind of house with a hot tub earns " + K(seg.achTub.q[1]) + ". No second box is warranted: 1–2BRs are a lower-revenue product, and luxury builds (" + seg.cls.lux + " homes) are too few and too costly to target.</p>");
  }

  function strip(host, pts) {
    const W = Math.max(640, host.clientWidth - 32), XMAX = 260000, L0 = 118, R0 = 24, T0 = 44, RH = 62;
    const rows = [["3BR", (p) => p.br === 3], ["4BR", (p) => p.br === 4], ["5BR+", (p) => p.br >= 5]];
    const H = T0 + RH * (rows.length + 1) + 34;
    const x = (v) => L0 + (Math.min(v, XMAX) / XMAX) * (W - L0 - R0);
    const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
    let svg = '<svg class="pvg-strip" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Revenue of each 3BR+ home by bedroom count">';
    CASES.forEach((c) => {
      svg += '<rect x="' + x(c.lo) + '" y="' + (T0 - 8) + '" width="' + (x(c.hi) - x(c.lo)) + '" height="' + (RH * (rows.length + 1) + 8) + '" fill="' + c.color + '"/>' +
        '<text class="pvg-strip__case" x="' + (x(c.lo) + 3) + '" y="' + (c.key === "target" ? T0 - 13 : T0 - 27) + '">' + c.label + " " + K(c.lo) + (c.key === "stretch" ? "+" : "–" + K(c.hi)) + "</text>";
    });
    for (let v = 0; v <= XMAX; v += 50000) svg += '<line class="pvg-strip__grid" x1="' + x(v) + '" x2="' + x(v) + '" y1="' + T0 + '" y2="' + (T0 + RH * (rows.length + 1)) + '"/><text class="pvg-strip__tick" x="' + x(v) + '" y="' + (H - 16) + '">' + (v ? K(v) : "$0") + (v === XMAX ? "+" : "") + "</text>";
    svg += '<text class="pvg-strip__axis" x="' + (L0 + (W - L0 - R0) / 2) + '" y="' + (H - 2) + '">Revenue Potential, trailing year (homes above $260k sit on the right edge)</text>';
    rows.forEach(([lab, f], i) => {
      const y0 = T0 + RH * i + RH / 2, g = pts.filter(f), med = median(g.map((p) => p.rev));
      svg += '<line class="pvg-strip__row" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y0 + '" y2="' + y0 + '"/>' +
        '<text class="pvg-strip__lab" x="8" y="' + (y0 - 2) + '">' + lab + '</text><text class="pvg-strip__sub" x="8" y="' + (y0 + 13) + '">' + g.length + " homes" + (med ? " · med " + K(med) : "") + "</text>";
      if (med) svg += '<line class="pvg-strip__med" x1="' + x(med) + '" x2="' + x(med) + '" y1="' + (y0 - 22) + '" y2="' + (y0 + 22) + '"/>';
      g.slice().sort((a, b) => (a.cls === "lux") - (b.cls === "lux")).forEach((p) => {
        const j = ((hash(p.id) % 1000) / 1000 - 0.5) * 30, c = CLS[p.cls].color, seas = p.src === "seasonal";
        svg += '<circle class="pvg-strip__dot" data-id="' + p.id + '" cx="' + x(p.rev) + '" cy="' + (y0 + j) + '" r="6.5" fill="' + (seas ? "#fff" : c) + '" stroke="' + (seas ? c : "#fff") + '" stroke-width="' + (seas ? 2.6 : 1.2) + '"/>';
        if (p.rev > XMAX) svg += '<text class="pvg-strip__over" x="' + (x(XMAX) - 8) + '" y="' + (y0 + j - 9) + '">' + K(p.rev) + "</text>";
      });
    });
    const ys = T0 + RH * rows.length + RH / 2;
    svg += '<line class="pvg-strip__row" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + ys + '" y2="' + ys + '"/><text class="pvg-strip__lab" x="8" y="' + (ys - 2) + '">Your sheets</text><text class="pvg-strip__sub" x="8" y="' + (ys + 13) + '">low · mid · high case</text>';
    BB.fin.slice().sort((a, b) => a.rev.mid - b.rev.mid).forEach((f, i) => {
      const y = ys - 18 + i * 12;
      svg += '<line class="pvg-strip__case-line" x1="' + x(f.rev.low) + '" x2="' + x(f.rev.high) + '" y1="' + y + '" y2="' + y + '"/>' +
        '<rect class="pvg-strip__sheet" data-sheet="' + f.file + '" x="' + (x(f.rev.mid) - 5) + '" y="' + (y - 5) + '" width="10" height="10" transform="rotate(45 ' + x(f.rev.mid) + " " + y + ')"/>' +
        '<text class="pvg-strip__sheetlab" x="' + (x(f.rev.high) + 6) + '" y="' + (y + 4) + '">' + f.file + "</text>";
    });
    svg += "</svg>";
    host.innerHTML = svg + '<div class="pvg-legend">' + ORDER.map((c) => '<span><i class="pvg-dot" style="--c:' + CLS[c].color + '"></i>' + CLS[c].label + "</span>").join("") +
      '<span><i class="pvg-dot pvg-dot--ring"></i>Seasonal listing</span><span><i class="pvg-med"></i>Median</span><span><i class="pvg-diamond"></i>Sheet mid case (line: low–high)</span></div>';
    host.querySelectorAll(".pvg-strip__dot").forEach((d) => {
      d.addEventListener("pointermove", (ev) => tip.show(tipHome(P[d.dataset.id]), ev));
      d.addEventListener("pointerleave", tip.hide);
      d.addEventListener("click", () => window.open(air(d.dataset.id), "_blank", "noopener"));
    });
    host.querySelectorAll(".pvg-strip__sheet").forEach((d) => {
      const f = BB.fin.find((z) => z.file === +d.dataset.sheet);
      d.addEventListener("pointermove", (ev) => tip.show('<div class="bbx-tip__t">Sheet ' + f.file + " · " + E(f.street) + '</div><div class="bbx-tip__r">' + M(f.price) + " · " + E(f.bb) + " · revenue " + K(f.rev.low) + " / <b>" + K(f.rev.mid) + "</b> / " + K(f.rev.high) + "</div>", ev));
      d.addEventListener("pointerleave", tip.hide);
    });
  }

  // ------------------------------------------------------------------ 2. design
  const FACTORS = [
    { title: "Hot tub listed", m: "HAS_hot_tub", fx: "hot tub", rows: [["With a hot tub", hasTub], ["Without", (p) => !hasTub(p)]] },
    { title: "View in the photos", m: "view23", fx: "clear or panoramic view", rows: [3, 2, 1, 0].map((v) => [VIEW[v], (p) => p.view === v]) },
    { title: "Where the view is enjoyed", rows: [["From the deck and the great room", (p) => p.vfrom === "both"], ["From the deck", (p) => p.vfrom === "deck"], ["From the great room only", (p) => p.vfrom === "living"], ["Yard only, or no view", (p) => p.vfrom === "yard" || p.vfrom === "none"]] },
    { title: "Deck or porch", rows: [["Large, wraparound or covered", (p) => p.deck === "large"], ["Basic deck or patio", (p) => p.deck === "basic"], ["None in the photos", (p) => p.deck === "none"]] },
    { title: "Interior finish", m: "bf", fx: "each finish step", rows: [["Designer", (p) => p.fin === "designer"], ["Updated", (p) => p.fin === "updated"], ["Standard", (p) => p.fin === "standard"], ["Dated", (p) => p.fin === "dated"]] },
    { title: "Build level", m: "lux3", fx: "custom luxury build", rows: [["Custom luxury build", (p) => p.lux === 3], ["Above-average custom", (p) => p.lux === 2], ["Ordinary construction", (p) => p.lux === 1]] },
    { title: "Architecture", note: "no pattern once size and finish are allowed for", rows: Object.keys(ARCH).map((k) => [ARCH[k], (p) => p.arch === k]) },
    { title: "Lot setting", note: "acreage and open land show no premium", rows: [["Open acreage", (p) => p.setting === "open"], ["Rural subdivision", (p) => p.setting === "subdivision"], ["Riverbank", (p) => p.setting === "river"], ["In the trees", (p) => p.setting === "forest"]] },
  ];
  function renderFactors() {
    const pts = scoped(), mx = 220000;
    $("ds-factors").innerHTML = FACTORS.map((g) => {
      const m = g.m && model[g.m];
      const badge = m ? '<span class="pvg-fx pvg-fx--' + tCall(m.t) + '" title="Regression on the ' + model.n + ' Buy Box homes: log revenue on finish, luxury build, hot tub, view, 4BR+, sleeps, data source and a dummy per expansion pocket">' + (m.pct > 0 ? "+" : "") + m.pct + "% " + g.fx + " · " + tCall(m.t) + "</span>" : g.note ? '<span class="pvg-fx pvg-fx--none">' + g.note + "</span>" : "";
      const rows = g.rows.map(([l, f]) => { const s = pts.filter(f); return [l, s.length, median(s.map((p) => p.rev))]; }).filter((r) => r[1] > 0);
      return '<div class="pvg-factor"><div class="pvg-factor__h"><h4>' + g.title + "</h4>" + badge + "</div>" + rows.map(([l, n, md]) =>
        '<div class="pvg-frow' + (n < 4 ? " is-few" : "") + '"><span class="pvg-frow__l">' + l + ' <span class="muted">' + n + '</span></span><span class="pvg-frow__bar"><i style="width:' + Math.min(100, (md / mx) * 100) + '%"></i></span><span class="pvg-frow__v">' + K(md) + "</span></div>").join("") + "</div>";
    }).join("") + '<p class="pvg-note pvg-factors__note">Bars: median revenue of the homes in the evidence set (lighter rows: fewer than 4 homes). Badges: the Buy Box homes’ log revenue regressed on all the factors with a badge plus 4BR+, sleeps, data source and a dummy per expansion pocket (' + model.n + " homes, R² " + model.r2 + "); “clear” means about two standard errors from zero.</p>";
  }
  function renderDesignStatic() {
    const vt = BB.tests;
    $("ds-read").innerHTML = '<div class="pvg-reads">' +
      read("What carries revenue", "<p>A <b>hot tub</b> (+" + model.HAS_hot_tub.pct + "% after the other factors) and a <b>clear view enjoyed from the deck</b> (+" + model.view23.pct + "%). Guests say the same thing: the share of a home’s reviews that mention the view tracks its revenue (ρ " + vt.views.rho_reviews + "). A view seen only through the great-room windows, with no deck facing it, earns like no view at all.</p>") +
      read("What doesn’t", "<p><b>Architecture</b>: ranch, two-storey and log homes earn alike. <b>Interior finish</b> is weaker than the first pass said: about " + model.bf.pct + "% a step once the hot tub and view are allowed for, and uncertain. <b>Lot size</b>: none (ρ " + vt.lot.rho_acres + " with parcel acres). A <b>luxury build</b> earns more (+" + model.lux3.pct + "%) but is a different product at a different price.</p>") +
      read("So the box buys", "<p>An ordinary house in a good position: the outdoor space facing the mountains is the structural item to buy; the hot tub, fire pit and bunks are the cheap things to add; a clean, warm interior is enough. Spend on the outdoor package before the kitchen.</p>", "bbx-read--good") + "</div>";
    const groups = [["upd", "Ordinary house, updated interior", "The target product: what a refresh plus the outdoor package looks like."],
      ["std", "Ordinary house, standard interior, still strong", "The value-add pool: size, view and a hot tub carry these before any renovation."],
      ["lux", "Custom and luxury builds", "The ceiling, not the base case: the build is the product and it is priced in."]];
    const refCard = (r) => {
      const p = P[r.id]; if (!p) return "";
      const cap = p.t + " · " + K(p.rev);
      return '<article class="pvg-ref"><div class="pvg-ref__ph">' + r.photos.map((s, i) => photoBtn(s, cap, p.t + " photo " + (i + 1))).join("") + '</div><div class="pvg-ref__b">' +
        '<div class="pvg-ref__top">' + clsTag(p.cls) + (p.src === "seasonal" ? '<span class="pvg-tag pvg-tag--seas">Seasonal listing</span>' : "") + "</div>" +
        '<a class="pvg-ref__name" href="' + air(p.id) + '" target="_blank" rel="noopener">' + E(p.t) + " ↗</a>" +
        '<p class="pvg-ref__rev"><b>' + K(p.rev) + "</b> modelled · " + K(p.act) + " booked · " + p.br + " BR · " + p.ba + " BA · sleeps " + p.sl + "</p>" +
        '<p class="pvg-ref__meta">' + E(SR[p.area].name) + " · " + E(ARCH[p.arch]) + " · " + FIN[p.fin].toLowerCase() + "</p>" +
        '<p class="pvg-ref__note">' + E(p.note) + "</p>" +
        '<p class="pvg-ref__chips">' + p.f.filter((f) => f !== "outdoor_dining_area").map((f) => "<span>" + BB.flagLabel[f] + "</span>").join("") + '<span class="is-view">View ' + p.view + "/3, from " + VFROM[p.vfrom] + "</span></p></div></article>";
    };
    let html = groups.map(([c, h, sub]) => {
      const rs = BB.refs.filter((r) => P[r.id] && P[r.id].cls === c);
      return rs.length ? '<div class="pvg-refgroup"><h4 class="pvg-h4"><i class="pvg-dot" style="--c:' + CLS[c].color + '"></i>' + h + ' <span class="muted">· ' + rs.length + '</span></h4><p class="pvg-note">' + sub + '</p><div class="pvg-refs">' + rs.map(refCard).join("") + "</div></div>" : "";
    }).join("");
    const weak = BB.weak.map((id) => P[id]).filter(Boolean);
    html += '<div class="pvg-refgroup"><h4 class="pvg-h4"><i class="pvg-dot" style="--c:#b5482e"></i>Same kind of house, bottom quarter <span class="muted">· ' + weak.length + '</span></h4><p class="pvg-note">Ordinary Buy Box homes earning the least: what they lack is the contrast.</p><div class="pvg-weak">' +
      weak.map((p) => {
        const miss = [hasTub(p) ? "" : "no hot tub listed", p.view <= 1 ? (p.view ? "partial view" : "no view") : "", p.deck !== "large" ? (p.deck === "none" ? "no deck" : "basic deck") : "", p.sl <= 6 ? "sleeps " + p.sl : ""].filter(Boolean);
        return '<article class="pvg-wk">' + photoBtn(p.img, p.t + " · " + K(p.rev), p.t) + '<div><a href="' + air(p.id) + '" target="_blank" rel="noopener">' + E(p.t) + ' ↗</a><p><b>' + K(p.rev) + "</b> · " + p.br + " BR · sleeps " + p.sl + " · " + E(SR[p.area].name) + '</p><p class="pvg-wk__miss">' + (miss.length ? miss.join(" · ") : "has the package; earns little anyway") + "</p></div></article>";
      }).join("") + "</div></div>";
    $("ds-refs").innerHTML = html;
    const shot = (k, i) => { const r = BB.lib.find((x) => x.key === k); return r && r.shots[i]; };
    const item = (t, ev, s) => '<div class="pvg-bfa__item">' + (s ? photoBtn(s.src, s.cap, s.cap) : '<span class="pvg-bfa__noph"></span>') + "<div><h5>" + t + "</h5><p>" + ev + "</p></div></div>";
    const c = BB.costs;
    $("ds-bfa").innerHTML = '<div class="pvg-bfa">' +
      '<div class="pvg-bfa__col pvg-bfa__col--buy"><h4>Buy it <span>structural: screen for it</span></h4>' +
      item("A deck or porch facing the mountains", "The view enjoyed from outside is the one that pays; check the deck’s orientation and what sits in its sightline.", shot("view", 1)) +
      item("3–4 bedrooms, or 3 plus a room that converts", "3BRs sleeping 9–10 earn like 4BRs; an office, den or garage that takes bunks is worth more than a fourth small bedroom.", shot("game_room", 0)) +
      item("Year-round access, clean zoning and covenants", "Gravel is normal; steep or unplowed is not. Parcel by parcel: see Regulations.", null) + "</div>" +
      '<div class="pvg-bfa__col pvg-bfa__col--fix"><h4>Fix it <span>cosmetic: budget for it</span></h4>' +
      item("A clean, warm interior", "Standard honey pine still earns when the outdoor package is right; refresh what is tired (paint, lighting, soft goods) rather than rebuild.", shot("interior", 0)) +
      item("Bunks to sleep 8–10", "The sheets budget $" + Math.round(c.bunk[0] / 1000) + "–" + Math.round(c.bunk[1] / 1000) + "k for a conversion; furniture $" + Math.round(c.furniture[0] / 1000) + "–" + Math.round(c.furniture[1] / 1000) + "k.", shot("game_room", 1)) + "</div>" +
      '<div class="pvg-bfa__col pvg-bfa__col--add"><h4>Add it <span>amenities: install after purchase</span></h4>' +
      item("Hot tub on the view side", "$" + Math.round(c.hot_tub[0] / 1000) + "k in all four sheets. The clearest amenity signal in the data.", shot("hot_tub", 0)) +
      item("Fire pit and outdoor dining", "$" + (c.fire_pit[0] / 1000).toFixed(1) + "–" + Math.round(c.fire_pit[1] / 1000) + "k and $" + Math.round(c.dining[0] / 1000) + "k in the sheets. A stone ring and chairs is enough.", shot("fire_pit", 0)) +
      item("Sauna or game room, later", "Sauna $" + Math.round(c.sauna[0] / 1000) + "–" + Math.round(c.sauna[1] / 1000) + "k: too few ordinary homes have one to price it. Add once the hot tub and deck are right.", shot("sauna", 0)) + "</div></div>";
  }

  // ------------------------------------------------------------------ 3. ladder
  const LD = { br: "all", sl: "all", cls: "all", tub: "all", view: "all", open: new Set() };
  const LF = {
    br: [["all", "All", () => true], ["3", "3 BR", (p) => p.br === 3], ["4", "4 BR", (p) => p.br === 4], ["5", "5 BR+", (p) => p.br >= 5]],
    sl: [["all", "All", () => true], ["6", "Up to 6", (p) => p.sl <= 6], ["8", "7–8", (p) => p.sl >= 7 && p.sl <= 8], ["10", "9–10", (p) => p.sl >= 9 && p.sl <= 10], ["11", "11+", (p) => p.sl >= 11]],
    cls: [["all", "All", () => true]].concat(ORDER.map((c) => [c, CLS[c].short, (p) => p.cls === c])),
    tub: [["all", "All", () => true], ["yes", "Hot tub", hasTub], ["no", "No hot tub", (p) => !hasTub(p)]],
    view: [["all", "All", () => true], ["clear", "Clear or panoramic", (p) => p.view >= 2], ["limited", "Partial or none", (p) => p.view <= 1]],
  };
  const LFL = { br: "Bedrooms", sl: "Sleeps", cls: "Design", tub: "Hot tub", view: "View" };
  const ldPick = (p) => Object.keys(LF).every((k) => LF[k].find((x) => x[0] === LD[k])[2](p));
  function renderLadder() {
    const host = $("ld"), base = scoped(), pts = base.filter(ldPick), step = 10000;
    const bar = Object.keys(LF).map((k) => '<div class="pvg-chips" data-k="' + k + '"><span class="pvg-chips__l">' + LFL[k] + "</span>" +
      LF[k].map(([v, l, f]) => '<button type="button" class="pvg-chip' + (LD[k] === v ? " is-on" : "") + '" data-v="' + v + '">' + l + ' <span class="muted">' + base.filter(f).length + "</span></button>").join("") + "</div>").join("");
    const revs = pts.map((p) => p.rev), acts = pts.map((p) => p.act).filter((v) => v != null);
    const sum = pts.length ? "<b>" + pts.length + " homes</b> · median <b>" + K(median(revs)) + "</b> · middle half " + K(quant(revs, 0.25)) + "–" + K(quant(revs, 0.75)) + " · booked " + K(median(acts)) +
      '<span class="pvg-ld__g">' + ORDER.filter((c) => pts.some((p) => p.cls === c)).map((c) => { const g = pts.filter((p) => p.cls === c); return '<span><i class="pvg-sq" style="--c:' + CLS[c].color + '"></i>' + CLS[c].short + " " + K(median(g.map((p) => p.rev))) + ' <span class="muted">(' + g.length + ")</span></span>"; }).join("") + "</span>"
      : '<span class="muted">No homes match these filters.</span>';
    let rows = "";
    if (pts.length) {
      const hiB = Math.floor(Math.max(...pts.map((p) => p.rev)) / step), loB = Math.floor(Math.min(...pts.map((p) => p.rev)) / step);
      const maxN = Math.max(1, ...Array.from({ length: hiB - loB + 1 }, (_, i) => pts.filter((p) => Math.floor(p.rev / step) === hiB - i).length));
      let gap = 0;
      for (let b = hiB; b >= loB; b--) {
        const lo = b * step, hi = lo + step, inB = pts.filter((p) => p.rev >= lo && p.rev < hi).sort((a, c) => c.rev - a.rev);
        if (!inB.length && lo >= 200000) { gap++; continue; }
        if (gap) { rows += '<div class="pvg-lrow is-gap"><span class="muted">⋮ ' + gap + " empty $10k band" + (gap > 1 ? "s" : "") + " folded</span></div>"; gap = 0; }
        const cs = CASES.filter((c) => lo < c.hi && hi > c.lo && !(c.key === "stretch" && lo >= 200000)).map((c) => '<span class="pvg-case pvg-case--' + c.key + '">' + c.label + "</span>");
        const open = LD.open.has(b) && inB.length;
        const sq = (p) => '<span class="pvg-sqn' + (p.src === "seasonal" ? " is-seas" : "") + '" style="--c:' + CLS[p.cls].color + ";--ink:" + CLS[p.cls].ink + '" data-id="' + p.id + '">' + p.sl + (hasTub(p) ? "<i></i>" : "") + "</span>";
        const sl = inB.map((p) => p.sl);
        rows += '<div class="pvg-lrow' + (open ? " is-open" : "") + (inB.length ? "" : " is-empty") + '" data-b="' + b + '"><button type="button" class="pvg-lrow__h"' + (inB.length ? "" : " disabled") + ' aria-expanded="' + !!open + '">' +
          '<span class="pvg-lrow__band">' + K(lo) + "–" + K(hi) + '</span><span class="pvg-lrow__sq" style="--w:' + maxN + '">' + inB.map(sq).join("") + "</span>" +
          '<span class="pvg-lrow__n">' + (inB.length ? inB.length + " home" + (inB.length > 1 ? "s" : "") : '<span class="muted">none</span>') + "</span>" +
          '<span class="pvg-lrow__sl">' + (inB.length ? "sleeps " + (Math.min(...sl) === Math.max(...sl) ? sl[0] : Math.min(...sl) + "–" + Math.max(...sl)) : "") + "</span>" +
          '<span class="pvg-lrow__cases">' + cs.join("") + '</span><span class="pvg-lrow__caret">' + (inB.length ? (open ? "▾" : "▸") : "") + "</span></button>" +
          (open ? '<div class="pvg-lrow__panel">' + inB.map(ldCard).join("") + "</div>" : "") + "</div>";
      }
    }
    host.innerHTML = '<div class="pvg-ld__bar">' + bar + '<div class="pvg-chips"><button type="button" class="pvg-chip" data-act="reset">Reset filters</button><button type="button" class="pvg-chip" data-act="open">' + (LD.open.size ? "Close all bands" : "Open all bands") + '</button><button type="button" class="pvg-chip pvg-chip--dl" data-act="csv">Export selection (CSV)</button></div>' +
      '<div class="pvg-legend">' + ORDER.map((c) => '<span><i class="pvg-sq" style="--c:' + CLS[c].color + '"></i>' + CLS[c].label + "</span>").join("") + '<span><i class="pvg-sq pvg-sq--seas"></i>Seasonal listing</span><span><i class="pvg-sq pvg-sq--tub"></i>Hot tub listed</span><span class="muted">Number = sleeps</span></div></div>' +
      '<div class="pvg-ld__sum" aria-live="polite">' + sum + '</div><div class="pvg-ld__rows">' + rows + '</div><p class="pvg-note">' + pts.length + " of " + base.length + " homes in the evidence set shown. Revenue is Revenue Potential (modelled, trailing year); “booked” is the same listing’s trailing booked revenue. Click a band for its homes; click a photo to enlarge.</p>";
  }
  function ldCard(p) {
    const am = p.f.filter((f) => f !== "outdoor_dining_area").map((f) => BB.flagLabel[f]);
    return '<article class="pvg-lcard">' + photoBtn(p.img, p.t + " · " + K(p.rev), p.t) + '<div class="pvg-lcard__b">' +
      '<div class="pvg-ref__top">' + clsTag(p.cls) + (p.src === "seasonal" ? '<span class="pvg-tag pvg-tag--seas">Seasonal</span>' : "") + (p.core ? "" : '<span class="pvg-tag pvg-tag--exp">' + E(SR[p.area].name) + "</span>") + "</div>" +
      '<a class="pvg-lcard__name" href="' + air(p.id) + '" target="_blank" rel="noopener">' + E(p.t) + " ↗</a>" +
      '<p class="pvg-lcard__rev"><b>' + K(p.rev) + "</b> · booked " + K(p.act) + " · " + p.br + " BR · " + p.ba + " BA · <b>sleeps " + p.sl + "</b></p>" +
      '<p class="pvg-lcard__meta">' + FIN[p.fin] + " · view " + p.view + "/3 from " + VFROM[p.vfrom] + " · " + (p.deck === "large" ? "large deck" : p.deck === "basic" ? "basic deck" : "no deck") + "</p>" +
      '<p class="pvg-lcard__meta">' + E(SR[p.area].name) + " · $" + p.adr + " ADR · " + p.occ + "% occ.</p>" +
      '<p class="pvg-lcard__note">' + E(p.note) + "</p>" + (am.length ? '<p class="pvg-ref__chips">' + am.map((a) => "<span>" + a + "</span>").join("") + "</p>" : "") + "</div></article>";
  }
  function ldCsv() {
    const pts = scoped().filter(ldPick);
    const head = ["airbnb_url", "title", "subregion", "comp_pool", "data", "revenue_potential", "booked_revenue", "bedrooms", "baths", "sleeps", "adr", "occupancy_pct", "design_class", "interior", "view_0_3", "view_from", "deck", "hot_tub", "fire_pit", "sauna", "game_room", "lat", "lng"];
    const q = (v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const lines = [head.join(",")].concat(pts.map((p) => [air(p.id), p.t, SR[p.area].name, POOLNAME[p.pool], p.src, p.rev, p.act, p.br, p.ba, p.sl, p.adr, p.occ, CLS[p.cls].short, p.fin, p.view, p.vfrom, p.deck,
      hasTub(p) ? 1 : 0, p.f.includes("fire_pit") ? 1 : 0, p.f.includes("sauna") ? 1 : 0, p.f.includes("game_room") || p.f.includes("pool_table") ? 1 : 0, p.lat, p.lng].map(q).join(",")));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "pvg-buybox-3br-comps" + (S.area === "box" ? "" : "-" + S.area) + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  }
  function initLadder() {
    const host = $("ld");
    host.addEventListener("click", (ev) => {
      const c = ev.target.closest(".pvg-chip");
      if (c) {
        if (c.dataset.act === "reset") { Object.keys(LF).forEach((k) => (LD[k] = "all")); }
        else if (c.dataset.act === "open") {
          if (LD.open.size) LD.open.clear(); else scoped().filter(ldPick).forEach((p) => LD.open.add(Math.floor(p.rev / 10000)));
        } else if (c.dataset.act === "csv") { ldCsv(); return; }
        else { LD[c.parentElement.dataset.k] = c.dataset.v; }
        renderLadder(); return;
      }
      const h = ev.target.closest(".pvg-lrow__h");
      if (h && !h.disabled) { const b = +h.parentElement.dataset.b; if (LD.open.has(b)) LD.open.delete(b); else LD.open.add(b); renderLadder(); }
    });
    host.addEventListener("pointermove", (ev) => { const s = ev.target.closest(".pvg-sqn"); if (s) tip.show(tipHome(P[s.dataset.id]), ev); else tip.hide(); });
    host.addEventListener("pointerleave", tip.hide);
  }

  // ------------------------------------------------------------------ 4. amenities
  const AMEN = [
    { k: "hot_tub", l: "Hot tub", f: hasTub, cost: "hot_tub", call: "Must have", cls: "must", m: "HAS_hot_tub" },
    { k: "fire_pit", l: "Fire pit", f: (p) => p.f.includes("fire_pit"), cost: "fire_pit", call: "Add", cls: "add" },
    { k: "dining", l: "Outdoor dining area", f: (p) => p.f.includes("outdoor_dining_area"), cost: "dining", call: "Add", cls: "add" },
    { k: "game", l: "Game room or pool table", f: (p) => p.f.includes("game_room") || p.f.includes("pool_table"), cost: "game", call: "Where a room converts", cls: "opt" },
    { k: "sauna", l: "Sauna", f: (p) => p.f.includes("sauna"), cost: "sauna", call: "Optional", cls: "opt" },
    { k: "river", l: "River frontage (listed waterfront)", f: (p) => p.f.includes("waterfront"), cost: null, call: "Not needed", cls: "no" },
  ];
  function renderAmenTable() {
    const pts = scoped().filter((p) => p.cls !== "lux");
    const c = BB.costs;
    $("am-table").innerHTML = table(["Amenity", "Listed in", "Median with", "Median without", "After controls", "Cost in the sheets", "Call"], AMEN.map((a) => {
      const w = pts.filter(a.f), wo = pts.filter((p) => !a.f(p)), m = a.m && model[a.m];
      const cc = a.cost && c[a.cost] ? (c[a.cost][0] === c[a.cost][1] ? K(c[a.cost][0]) : K(c[a.cost][0]) + "–" + K(c[a.cost][1])) + ' <span class="muted">(' + c[a.cost][2] + " sheet" + (c[a.cost][2] > 1 ? "s" : "") + ")</span>" : "—";
      return "<tr><td><b>" + a.l + "</b></td><td>" + w.length + " of " + pts.length + "</td><td>" + few(w.length, K(median(w.map((p) => p.rev)))) + "</td><td>" + few(wo.length, K(median(wo.map((p) => p.rev)))) + "</td><td>" +
        (m ? '<span class="pvg-fx pvg-fx--' + tCall(m.t) + '">+' + m.pct + "% · " + tCall(m.t) + "</span>" : '<span class="muted">too few to test</span>') + "</td><td>" + cc + '</td><td><span class="pvg-call pvg-call--' + a.cls + '">' + a.call + "</span></td></tr>";
    }), "pvg-table--amen") + '<p class="pvg-note">Ordinary homes only (design classes updated and standard), in the evidence set above. Listed amenities come from the listing data and miss some features (the photos show hot tubs at a few homes that don’t list one). “With / without” compares different homes, not the same home before and after; the hot tub is the only amenity common enough to test with the other factors held constant.</p>';
  }
  function renderAmenLib() {
    const TIER = { ordinary: "Ordinary setup", upgraded: "Upgraded" };
    $("am-lib").innerHTML = BB.lib.filter((r) => r.key !== "interior").map((r) => '<div class="pvg-lib"><div class="pvg-lib__h"><span class="pvg-call pvg-call--' + (r.call === "Must have" ? "must" : r.call === "Buy it" ? "buy" : r.call === "Optional" ? "opt" : "add") + '">' + r.call + "</span><h4>" + r.title + "</h4><p>" + r.why + "</p></div>" +
      '<div class="pvg-lib__shots">' + r.shots.map((s) => { const p = P[s.id] || BB.pts.find((z) => z.id === s.id); return '<figure class="pvg-shot">' + photoBtn(s.src, s.cap, s.cap) + '<figcaption><span class="pvg-tier pvg-tier--' + s.tier + '">' + TIER[s.tier] + "</span>" + E(s.cap) +
        (p ? ' · <a href="' + air(p.id) + '" target="_blank" rel="noopener">' + E(p.t) + " ↗</a> " + K(p.rev) : ' · <a href="' + air(s.id) + '" target="_blank" rel="noopener">listing ↗</a>') + "</figcaption></figure>"; }).join("") + "</div></div>").join("");
  }

  // ------------------------------------------------------------------ 5. where the box applies
  let map = null, homeLayer = null;
  const CASECOL = { below: "#b9c1c8", base: "#e3b46a", target: "#3f8f7a", stretch: "#075646" };
  const CASELAB = { below: "Under $80k", base: "$80–105k (base)", target: "$105–135k (target)", stretch: "$135k+ (stretch)" };
  const RULECOL = { "not listed": "#6d3fb5", conditional: "#c07a12", unclear: "#7d8792" };
  const AH = {}; BB.allh.forEach((h) => (AH[h.id] = h));
  const BOXKEYS = BB.subregions.filter((s) => s.status !== "outside").map((s) => s.key);
  function initMap() {
    if (!window.L) return;
    map = L.map("lc-map", { zoomSnap: 0.5, scrollWheelZoom: false });
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "Tiles © Esri · River, towns: © OpenStreetMap contributors · City limits: US Census TIGER · Zoning: Park County, Gallatin County" }).addTo(map);
    map.on("click", () => map.scrollWheelZoom.enable());
    // Each pocket drawn as the outline of its own Airbnb listings (as on the underwriting map): core solid, expansion dashed, outside thin grey.
    BB.geo.subregions.forEach((s) => {
      const out = s.status === "outside", core = s.status === "core";
      L.polygon(s.rings, { color: out ? "#8a939c" : s.color, weight: core ? 2.2 : out ? 1.2 : 2, dashArray: core ? null : "6 4", fillColor: out ? "#8a939c" : s.color, fillOpacity: core ? 0.09 : out ? 0.04 : 0.07 })
        .bindTooltip("<b>" + E(s.name) + "</b> · " + STATUS[s.status][0] + "<br>" + E(SR[s.key].poolNote), { sticky: true }).addTo(map);
      L.marker(s.label, { interactive: false, keyboard: false, icon: L.divIcon({ className: "pvg-alab" + (out ? " is-out" : ""), iconSize: [220, 18], iconAnchor: [{ hoppers: 190, livrural: 20 }[s.key || s.id] || 110, -8],
        html: '<span style="color:' + (out ? "#5d6670" : s.color) + '">' + E(s.name.replace(" & south foothills", "").replace(" & Bridger Bowl", "")) + "</span>" }) }).addTo(map);
    });
    BB.geo.river.forEach((ln) => L.polyline(ln, { color: "#2b6ca3", weight: 2, opacity: 0.8, interactive: false }).addTo(map));
    const zl = L.layerGroup();
    BB.geo.zoning.forEach((z) => (z.rings || []).forEach((rg) => L.polygon(rg, { color: RULECOL[z.rule], weight: 1.2, dashArray: "4 3", fillColor: RULECOL[z.rule], fillOpacity: 0.12 })
      .bindTooltip(E(z.name) + ": " + E(BB.expand.ruleLabel[z.rule].toLowerCase()) + (z.county === "Park" ? " (our reading of the district text)" : " (Gallatin County: an STR use the district does not list is not permitted)"), { sticky: true }).addTo(zl)));
    L.control.layers(null, { "Zoning districts that limit STRs": zl }, { collapsed: false, position: "topright" }).addTo(map);
    const ctx = L.layerGroup().addTo(map);
    BB.allh.filter((h) => !BOXKEYS.includes(h.area)).forEach((h) => {
      L.circleMarker([h.lat, h.lng], { radius: 3, color: "#fff", weight: 0.6, fillColor: "#7d8792", fillOpacity: 0.7 })
        .bindTooltip(E(h.t) + " · " + K(h.rev) + " · " + h.br + " BR · " + E(SR[h.area].name), { sticky: true }).addTo(ctx);
    });
    BB.fin.forEach((f) => {
      if (f.lat == null) return;
      L.marker([f.lat, f.lng], { zIndexOffset: 1000, icon: L.divIcon({ className: "pvg-house", html: '<span class="pvg-house__m">' + f.file + "</span>", iconSize: [30, 30], iconAnchor: [15, 15] }) })
        .bindPopup("<b>Sheet " + f.file + " · " + E(f.street) + "</b><br>" + M(f.price) + " · " + E(f.bb) + " · " + E(f.areaName) + "<br>Revenue cases " + K(f.rev.low) + " / " + K(f.rev.mid) + " / " + K(f.rev.high) + "<br>Break-even " + K(f.be) + ' · <a href="underwritten.html#p=' + f.file + '">underwriting ↗</a>').addTo(map);
    });
    homeLayer = L.layerGroup().addTo(map);
    map.fitBounds(L.latLngBounds(BB.pts.map((p) => [p.lat, p.lng])).pad(0.04));
    $("lc-legend").innerHTML = Object.keys(CASECOL).map((k) => '<span><i class="pvg-dot" style="--c:' + CASECOL[k] + '"></i>' + CASELAB[k] + "</span>").join("") +
      '<span><i class="pvg-dot pvg-dot--ring"></i>Seasonal listing</span><span><i class="pvg-dot pvg-dot--sm" style="--c:#7d8792"></i>3BR+ home outside the box</span><span><i class="pvg-house__lg">12</i>Underwritten sheet</span>' +
      '<span><i class="pvg-line" style="--c:#c0473f"></i>Outline of each pocket’s listings: core (solid), expansion pocket (dashed), outside the box (grey)</span><span class="muted">Zoning limits: tick the box on the map · click the map to enable scroll-zoom</span>';
  }
  function renderMapHomes() {
    if (!homeLayer) return;
    homeLayer.clearLayers();
    scoped().forEach((p) => {
      const c = CASECOL[caseOf(p.rev)], seas = p.src === "seasonal";
      L.circleMarker([p.lat, p.lng], { radius: p.br >= 4 ? 8 : 6.5, color: seas ? c : "#fff", weight: seas ? 3 : 1.4, fillColor: seas ? "#fff" : c, fillOpacity: 0.95 })
        .bindPopup('<div class="pvg-pop"><img src="' + E(p.img) + '" alt="" loading="lazy"><a href="' + air(p.id) + '" target="_blank" rel="noopener"><b>' + E(p.t) + " ↗</b></a><br><b>" + K(p.rev) + "</b> · booked " + K(p.act) + " · " + p.br + " BR · sleeps " + p.sl + "<br>" + CLS[p.cls].short + " · view " + p.view + "/3" + (hasTub(p) ? " · hot tub" : "") + "<br>" + E(SR[p.area].name) + (seas ? " · seasonal listing" : "") + "</div>", { maxWidth: 260 })
        .addTo(homeLayer);
    });
  }
  // the five tests, one row per pocket (the core's three subregions as one row: one comp pool)
  function renderScore() {
    const cx = BB.coreX, mb = BB.expand.model;
    const row = (key, name, st, x, poolNote, why) => {
      const d = x.demand || {}, th = d.themes || {}, st8 = x.stock || {}, ru = x.rules || {};
      const eff = key === "core" ? '<span class="muted">reference</span>' : x.effect ? '<span class="pvg-fx pvg-fx--' + tCall(x.effect.t) + '">' + (x.effect.pct > 0 ? "+" : "") + x.effect.pct + "% · " + tCall(x.effect.t) + "</span>" : '<span class="muted">not rated</span>';
      const drv = d.nRev ? [["Yellowstone", th.Yellowstone], ["skiing", th["Skiing / Big Sky / Bridger"]], ["Bozeman town", th["Bozeman town / MSU"]], ["river", th["River / fishing"]]].filter((t) => t[1] >= 0.08).map((t) => t[0] + " " + PCT(t[1])).join(" · ") : "";
      const rules = ["open", "permit", "conditional", "unclear", "not listed", "closed"].filter((r) => ru[r]).map((r) => '<span class="pvg-rule pvg-rule--' + r.replace(" ", "") + '">' + ru[r] + " " + { open: "open", permit: "city permit", conditional: "CUP", unclear: "unclear", "not listed": "not listed", closed: "closed" }[r] + "</span>").join(" ");
      return '<tr class="pvg-score__' + st + ' pvg-score__main"><td><b>' + E(name) + '</b><br><span class="pvg-pill ' + STATUS[st][1] + '">' + STATUS[st][0] + "</span></td>" +
        "<td>" + x.n3 + '<br><span class="pvg-small">' + K(x.med3) + " · " + (x.idx3 != null ? x.idx3.toFixed(2) + "×" : "—") + "</span></td>" +
        "<td>" + (x.rated ? PCT(x.ach) + ' ordinary<br><span class="pvg-small">' + PCT(x.view23) + " clear view (" + x.rated + ")</span>" : '<span class="muted">not rated</span>') + "</td>" +
        "<td>" + eff + "</td><td>" + (x.ordTub && x.ordTub.n ? few(x.ordTub.n, K(x.ordTub.med)) + ' <span class="muted">(' + x.ordTub.n + ")</span>" : '<span class="muted">none</span>') + "</td>" +
        "<td>" + (d.nRev ? PCT(d.summer) + ' Jun–Sep<br><span class="pvg-small">' + (drv || "views, family") + "</span>" : '<span class="muted">—</span>') + "</td>" +
        '<td class="pvg-small">' + rules + "</td>" +
        "<td>" + (st8.le800 != null ? '<span class="pvg-bar pvg-bar--price"><i style="width:' + st8.le800 * 100 + '%"></i><b>' + PCT(st8.le800) + "</b></span>" : "—") + "</td></tr>" +
        '<tr class="pvg-score__why pvg-score__' + st + '"><td colspan="8"><b>' + E(poolNote) + ".</b> " + why + "</td></tr>";
    };
    const rows = [row("core", "Core market (Pine Creek, Emigrant, Gardiner)", "core", cx, "One comp pool", "The reference: ordinary houses with views, Yellowstone families, a summer calendar.")]
      .concat(BB.subregions.filter((s) => s.status !== "core").map((s) => row(s.key, s.name, s.status, s.x, s.poolNote, s.why)));
    $("lc-score").innerHTML = '<h3 class="subsection-title">Five tests per pocket</h3>' +
      table(["Pocket", "3BR+ homes<br><span class=\"pvg-small\">median · size-adj.</span>", "Product<br><span class=\"pvg-small\">blind photo ratings</span>", "Same house vs core<br><span class=\"pvg-small\">after product</span>", "Ordinary + hot tub<br><span class=\"pvg-small\">median</span>", "Demand<br><span class=\"pvg-small\">reviews</span>", "STR rules<br><span class=\"pvg-small\">3BR+ homes</span>", "Price<br><span class=\"pvg-small\">parcels under $800k</span>"], rows, "pvg-table--score") +
      '<p class="pvg-note"><b>Homes:</b> 3BR+ entire homes, cleaned + seasonal, deduplicated; size-adj. = revenue ÷ the workbook median for the size. <b>Product:</b> ' + BB.expand.nRated + " homes rated from 8 photos each without revenue. <b>Same house vs core:</b> log revenue on finish, luxury build, hot tub, clear view, 4BR+, sleeps and data source plus a dummy per pocket (" + mb.n + " rated homes, R² " + mb.r2 + "); the percentage is what the pocket earns against the core for the same product. " +
      "<b>Demand:</b> the 24 most recent reviews of " + BB.expand.nReviewHomes + " homes (" + BB.expand.nReviews.toLocaleString() + " reviews), each home weighted equally; themes shown when 8%+ of reviews mention them. <b>Rules:</b> local rules at each home’s map point (CUP = conditional-use permit); covenants not covered. " +
      "<b>Price:</b> improved parcels in the pocket assessed under $800k by the Montana Department of Revenue (valuation date 2024-01-01; assessed, not sale prices).</p>";
  }
  // revenue of every 3BR+ home in each pocket
  function renderPocketStrip() {
    const host = $("lc-strip"), XMAX = 300000, W = Math.max(720, host.clientWidth - 32), L0 = 210, R0 = 24, T0 = 30, RH = 34;
    const rowsDef = [["core", "Core market", (h) => ["pinecreek", "emigrant", "gardiner"].includes(h.area), "core"]].concat(BB.subregions.filter((s) => s.status !== "core").map((s) => [s.key, s.name, (h) => h.area === s.key, s.status]));
    const H = T0 + RH * rowsDef.length + 30;
    const x = (v) => L0 + (Math.min(v, XMAX) / XMAX) * (W - L0 - R0);
    const hash = (str) => { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
    let svg = '<svg class="pvg-strip" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Revenue of every 3BR+ home by pocket">' +
      '<rect x="' + x(105000) + '" y="' + (T0 - 6) + '" width="' + (x(120000) - x(105000)) + '" height="' + (RH * rowsDef.length + 6) + '" fill="rgba(7,86,70,0.16)"/><text class="pvg-strip__case" x="' + (x(105000) + 3) + '" y="' + (T0 - 10) + '">Target $105–120k</text>';
    for (let v = 0; v <= XMAX; v += 50000) svg += '<line class="pvg-strip__grid" x1="' + x(v) + '" x2="' + x(v) + '" y1="' + T0 + '" y2="' + (T0 + RH * rowsDef.length) + '"/><text class="pvg-strip__tick" x="' + x(v) + '" y="' + (H - 12) + '">' + (v ? K(v) : "$0") + (v === XMAX ? "+" : "") + "</text>";
    rowsDef.forEach(([k, name, f, st], i) => {
      const y0 = T0 + RH * i + RH / 2, g = BB.allh.filter(f), md = median(g.map((h) => h.rev));
      if (i && rowsDef[i - 1][3] !== st) svg += '<line class="pvg-strip__sep" x1="8" x2="' + (W - R0) + '" y1="' + (T0 + RH * i) + '" y2="' + (T0 + RH * i) + '"/>';
      svg += '<text class="pvg-strip__lab' + (st === "outside" ? " is-out" : "") + '" x="8" y="' + (y0 + 1) + '">' + E(name.replace(" & south foothills", "")) + '</text><text class="pvg-strip__sub" x="8" y="' + (y0 + 13) + '">' + g.length + " homes · med " + K(md) + "</text>" +
        '<line class="pvg-strip__row" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y0 + '" y2="' + y0 + '"/>';
      g.forEach((h) => {
        const j = ((hash(h.id) % 1000) / 1000 - 0.5) * 16, c = h.cls ? CLS[h.cls].color : "#9aa3ad";
        svg += '<circle class="pvg-strip__dot" data-h="' + h.id + '" cx="' + x(h.rev) + '" cy="' + (y0 + j) + '" r="4.2" fill="' + (st === "outside" && !h.cls ? "#b7c0c8" : c) + '" fill-opacity="' + (st === "outside" ? 0.75 : 0.95) + '" stroke="#fff" stroke-width="0.8"/>';
      });
      if (md) svg += '<line class="pvg-strip__med" x1="' + x(md) + '" x2="' + x(md) + '" y1="' + (y0 - 13) + '" y2="' + (y0 + 13) + '"/>';
    });
    svg += '<text class="pvg-strip__axis" x="' + (L0 + (W - L0 - R0) / 2) + '" y="' + (H - 0) + '">Revenue Potential, trailing year (homes above $300k sit on the right edge)</text></svg>';
    host.innerHTML = '<h3 class="subsection-title">Every 3BR+ home in the workbook, by pocket</h3>' + svg + '<div class="pvg-legend">' + ORDER.map((c) => '<span><i class="pvg-dot" style="--c:' + CLS[c].color + '"></i>' + CLS[c].label + "</span>").join("") +
      '<span><i class="pvg-dot" style="--c:#b7c0c8"></i>Not photo-rated (city, resort and town pockets)</span><span><i class="pvg-med"></i>Median</span></div>';
    host.querySelectorAll(".pvg-strip__dot").forEach((d) => {
      const h = AH[d.dataset.h];
      d.addEventListener("pointermove", (ev) => tip.show('<div class="bbx-tip__t">' + E(h.t) + '</div><div class="bbx-tip__r"><strong>' + K(h.rev) + "</strong> · " + h.br + " BR · sleeps " + h.sl + (h.tub ? " · hot tub" : "") + '</div><div class="bbx-tip__r">' + E(SR[h.area].name) + (h.cls ? " · " + CLS[h.cls].short : "") + (h.src === "seasonal" ? " · seasonal listing" : "") + "</div>", ev));
      d.addEventListener("pointerleave", tip.hide);
      d.addEventListener("click", () => window.open(air(h.id), "_blank", "noopener"));
    });
  }
  // what a typical ordinary 3BR+ home looks like in each photo-rated pocket
  function renderPocketCards() {
    const ks = ["hoppers", "livrural", "gateway", "gvalley", "bridger"].filter((k) => BB.typ[k]);
    $("lc-cards").innerHTML = '<h3 class="subsection-title">What a typical ordinary 3BR+ looks like in each pocket</h3><p class="pvg-note">The three ordinary homes nearest each pocket’s median revenue (photos: each listing’s cover). The core’s are throughout the Design and Ladder sections.</p><div class="pvg-pcards">' +
      ks.map((k) => {
        const s = SR[k];
        return '<article class="pvg-pcard pvg-pcard--' + s.status + '"><div class="pvg-pcard__h"><i class="pvg-sw" style="--c:' + s.color + '"></i><b>' + E(s.name) + '</b> <span class="pvg-pill ' + STATUS[s.status][1] + '">' + STATUS[s.status][0] + '</span></div><div class="pvg-pcard__ph">' +
          BB.typ[k].map((id) => { const h = AH[id]; return '<figure>' + photoBtn("assets/buybox/ladder/" + id + ".jpg", h.t + " · " + K(h.rev), h.t) + '<figcaption><a href="' + air(id) + '" target="_blank" rel="noopener">' + E(h.t) + " ↗</a><br><b>" + K(h.rev) + "</b> · " + h.br + " BR · sleeps " + h.sl + (h.tub ? " · hot tub" : "") + "</figcaption></figure>"; }).join("") +
          '</div><p class="pvg-pcard__why">' + E(s.why) + "</p></article>";
      }).join("") + "</div>";
  }
  function renderBozeman() {
    const g = SR.gvalley.x, bz = SR.bozeman.x, gw = SR.gateway.x;
    $("lc-bzn").innerHTML = '<div class="pvg-reads pvg-reads--3">' +
      read("Bozeman: no second buy box", "<p><b>The city is closed</b> to new non-owner-occupied STRs (Ordinance 2149, December 2023); its " + bz.n3 + " 3BR+ listings are a different product anyway: in-town houses (" + PCT(bz.tub) + " list a hot tub, sleeps " + bz.sleeps + "), booked for downtown and MSU (" + PCT(bz.demand.themes["Bozeman town / MSU"]) + " of reviews) at " + bz.idx3.toFixed(2) + "× their size’s typical revenue.</p>", "bbx-read--warn") +
      read("Its outskirts split in two", "<p><b>The valley floor and the ring around the city</b> (" + g.n3 + " homes) earn " + Math.abs(g.effect.pct) + "% less than the core for the same house (a clear result), only " + PCT(g.view23) + " have a clear view, and most of the land sits in districts that do not list STRs or are pending (Four Corners). <b>The foothills at Gallatin Gateway</b> earn like the core for the same house (" + gw.effect.pct + "%, within error) on unzoned land: they join this box, with their own comps.</p>") +
      read("Ski pockets stay out for now", "<p><b>Bridger Bowl</b> (3 homes) and <b>Big Sky</b> are ski products: forest lots, winter stays, skiing in " + PCT(SR.bridger.x.demand.themes["Skiing / Big Sky / Bridger"]) + " and " + PCT(SR.bigsky.x.demand.themes["Skiing / Big Sky / Bridger"]) + " of reviews. Big Sky’s houses mostly assess above $1.2M. Too few homes, or too costly, to support a second box today.</p>") + "</div>";
  }
  function renderLocTests() {
    const t = BB.tests, d = BB.disc, b = t.views.bank;
    const li = (h, p, st) => '<li><span class="pvg-st pvg-st--' + st + '">' + { no: "No effect", some: "Small, uncertain", yes: "Matters", drop: "Dropped" }[st] + "</span><b>" + h + "</b> " + p + "</li>";
    $("lc-tests").innerHTML = '<h3 class="subsection-title">Inside the core, the house matters more than the address</h3><ul class="pvg-tests">' +
      li("Distance to Yellowstone.", "Revenue doesn’t fall with distance to the North Entrance across the valley (r 0.05 on the cleaned 3BR+ homes).", "no") +
      li("Bench height above the river.", "No relationship (ρ " + t.views.rho_bench + "; USGS elevation at each home minus the river’s). A high lot is not the same as a usable view.", "no") +
      li("Parcel size.", "No relationship (ρ " + t.lot.rho_acres + " with the acres of the parcel under each mapped home). 2–5 acre subdivision lots do as well as 20+ acres, so the first pass’s 2–20 acre rule is dropped.", "no") +
      li("East vs west bank.", "East-bank homes (Pray, East River Rd, Pine Creek) earn " + (b.east ? b.east.idx : "—") + "× their size’s typical revenue against " + (b.west ? b.west.idx : "—") + "× on the west bank: a small edge on small samples.", "some") +
      li("Revenue hotspots.", "The first pass outlined two (Pray–East River, Emigrant west bench). The same rule finds a qualifying “hotspot” in " + PCT(t.hot.perm.p_any) + " of random shuffles of revenue across the same homes, and the Emigrant one disappears on cleaned data only: not evidence.", "drop") +
      li("Gardiner Gateway.", "Same revenue level in the statewide discovery data (3BR+ " + K(d.gardiner.medP3) + " modelled vs " + K(d.pinecreek.medP3) + " Pine Creek, " + K(d.emigrant.medP3) + " Emigrant) but " + PCT(SR.gardiner.summer) + " of reviews fall June–September against " + PCT(SR.pinecreek.summer) + " in Pine Creek. One revenue pool, a different calendar: underwrite a Gardiner house with Gardiner comps first and a summer-weighted cash flow.", "yes") +
      "</ul>";
  }

  // ------------------------------------------------------------------ 6. guests
  function renderGuests() {
    const sh = BB.reviews.share, keys = Object.keys(sh).sort((a, b) => sh[b] - sh[a]).slice(0, 12), mx = sh[keys[0]];
    const ba = BB.reviews.byArea, tot = (a) => a.reduce((s, v) => s + v, 0);
    const v = ba.valley || [], g = ba.gardiner || [], xp = Array.from({ length: 12 }, (_, i) => ["hoppers", "livrural", "gateway"].reduce((a, k) => a + ((ba[k] || [])[i] || 0), 0));
    const tv = tot(v) || 1, tg = tot(g) || 1, tx = tot(xp) || 1, mxm = Math.max(...v.map((x) => x / tv), ...g.map((x) => x / tg), ...xp.map((x) => x / tx));
    const MON = "JFMAMJJASOND";
    $("gs").innerHTML = '<div><h3 class="subsection-title">What guests write about</h3><div class="pvg-mentions">' + keys.map((k) => '<div class="pvg-frow"><span class="pvg-frow__l">' + E(k) + '</span><span class="pvg-frow__bar"><i style="width:' + (sh[k] / mx) * 100 + '%"></i></span><span class="pvg-frow__v">' + PCT(sh[k]) + "</span></div>").join("") +
      '</div><p class="pvg-note">Share of ' + BB.reviews.n + " recent reviews (the 24 most recent of each of " + BB.reviews.listings + " homes) that mention each theme.</p></div>" +
      '<div><h3 class="subsection-title">When they come: valley, Gardiner and the expansion pockets</h3><div class="pvg-months2">' + MON.split("").map((m, i) => '<div class="pvg-m2"><span class="pvg-m2__bars"><i class="is-v" style="height:' + (v[i] / tv / mxm) * 100 + '%"></i><i class="is-g" style="height:' + (g[i] / tg / mxm) * 100 + '%"></i><i class="is-x" style="height:' + (xp[i] / tx / mxm) * 100 + '%"></i></span><span>' + m + "</span></div>").join("") + "</div>" +
      '<div class="pvg-legend"><span><i class="pvg-sq" style="--c:#3f8f7a"></i>Valley core (' + tv + ' reviews)</span><span><i class="pvg-sq" style="--c:#c0873a"></i>Gardiner Gateway (' + tg + ' reviews)</span><span><i class="pvg-sq" style="--c:#3C6E9E"></i>Expansion pockets (' + tx + " reviews)</span></div>" +
      read("Traveller ICP", "<p><b>Families and multi-generational groups on a Yellowstone summer trip</b>: two or three households in one house, a park day at Mammoth or Lamar, then the deck, the view and the hot tub. Views are the most-mentioned theme (" + PCT(sh.Views) + "), then Yellowstone (" + PCT(sh["Yellowstone / the park"]) + ") and family (" + PCT(sh["Family / kids"]) + "). Secondary: friends and fly-fishing groups, and shoulder-season wildlife watchers; Gardiner leans harder on the summer than the valley does.</p>") +
      read("The expansion pockets add a second guest", "<p><b>Hoppers & Bozeman Pass and Gallatin Gateway</b> host a Bozeman-side guest: views, quiet and family again, but Yellowstone comes up in only " + PCT(SR.hoppers.x.demand.themes.Yellowstone) + " and " + PCT(SR.gateway.x.demand.themes.Yellowstone) + " of their reviews (core " + PCT(BB.coreX.demand.themes.Yellowstone) + "), and Gateway adds skiing (" + PCT(SR.gateway.x.demand.themes["Skiing / Big Sky / Bridger"]) + "; " + PCT(SR.gateway.x.demand.ski) + " of stays December–March). <b>Livingston outskirts</b> look like the valley: Yellowstone and the river, " + PCT(SR.livrural.x.demand.summer) + " of stays June–September. That split is why each pocket keeps its own comps.</p>") + "</div>";
  }

  // ------------------------------------------------------------------ 7. financials
  function renderFin() {
    const fin = BB.fin.slice().sort((a, b) => a.file - b.file), ap = seg.actPot;
    const coc = (v) => '<span class="pvg-coc pvg-coc--' + (v >= 4 ? "good" : v >= 0 ? "warn" : "bad") + '">' + v.toFixed(1) + "%</span>";
    const mxCash = Math.max(...fin.map((f) => f.cashIn));
    $("fn-sheets").innerHTML = table(["Sheet", "House", "Price", "Cash in: down · closing · setup", "Revenue low / mid / high", "Cash on cash", "Break-even revenue", "Comps: median"], fin.map((f) =>
      "<tr><td><b>" + f.file + '</b><br><a href="' + E(f.url) + '" target="_blank" rel="noopener">' + E(f.street) + " ↗</a></td><td>" + E(f.bb) + " · " + (f.sqft ? Math.round(f.sqft).toLocaleString() + " sqft" : "") + '<br><span class="pvg-small">' + E(f.areaName) + "</span></td><td><b>" + K(f.price) + "</b></td>" +
      '<td><span class="pvg-cash" style="width:' + (f.cashIn / mxCash) * 100 + '%"><i style="flex:' + f.down + '" title="Down payment ' + M(f.down) + '"></i><i style="flex:' + f.closing + '" title="Closing ' + M(f.closing) + '"></i><i style="flex:' + f.setup + '" title="Setup ' + M(f.setup) + '"></i></span><span class="pvg-small">' + K(f.cashIn) + " · setup " + PCT(f.setupShare) + "</span></td>" +
      "<td>" + K(f.rev.low) + " / <b>" + K(f.rev.mid) + "</b> / " + K(f.rev.high) + "</td><td>" + coc(f.coc.low) + coc(f.coc.mid) + coc(f.coc.high) + "</td>" +
      "<td><b>" + K(f.be) + '</b><br><span class="pvg-small">comps at ' + K(f.beAct) + " modelled</span></td><td>" + K(f.comp.med) + ' <span class="pvg-small">(' + f.comp.n + ", " + f.comp.lux + " luxury)</span></td></tr>"), "pvg-table--fin") +
      '<p class="pvg-note">Cash bar: down payment (dark), closing (mid), setup (light). Break-even = the revenue at which the sheet’s cash flow is zero (its own mortgage and OPEX); it does not depend on the setup budget. Cash on cash divides cash flow by all the cash in, so with setup at 63–71% of it, CoC mostly measures the setup budget. Second line: the Revenue Potential a comp would need to show for the house to book the break-even, at the market’s booked-to-modelled ratio (' + PCT(ap) + ").</p>";
    const a = BB.segCore.achTub, lfl = BB.segCore.lfl, f121 = fin.find((f) => f.file === 121), f122 = fin.find((f) => f.file === 122);
    $("fn-comps").innerHTML = '<h3 class="subsection-title">Are the selected comps representative?</h3><div class="pvg-reads pvg-reads--3">' +
      read("121, 123 and 124 share one comp set", "<p>The same 12 listings on all three sheets, although 123 is in Emigrant and 121/124 in Pine Creek. Median " + K(f121.comp.med) + "; " + f121.comp.lux + " of 12 are luxury builds, including Eagles Wings (" + K(f121.comp.top) + ", the market’s top earner), and one is a 2BR. Kept as selected.</p>", "bbx-read--warn") +
      read("122 reaches outside the market", "<p>Its set includes a Big Sky listing (outside the buy box, 28 miles away) and " + f122.comp.small + " homes of 1–2 bedrooms, among them a yurt. Median " + K(f122.comp.med) + ". Kept as selected; flagged on the underwriting page.</p>", "bbx-read--warn") +
      read("The like-for-like yardstick", "<p>All four sheets are core targets, so the yardstick is the core’s own: ordinary 3–4BR homes with 2–3 baths sleeping 8–12: <b>" + lfl.n + " homes, median " + K(lfl.q[1]) + "</b> (middle half " + K(lfl.q[0]) + "–" + K(lfl.q[2]) + "). Ordinary homes with a hot tub: " + a.n + ", median <b>" + K(a.q[1]) + "</b>, quarter " + K(a.q[0]) + ". The sheets’ mid cases (" + K(Math.min(...fin.map((f) => f.rev.mid))) + "–" + K(Math.max(...fin.map((f) => f.rev.mid))) + ") match the with-hot-tub homes, not their own comp medians: reasonable for a house that gets the package, above what the same houses earn without it.</p>", "bbx-read--good") + "</div>";
    const pr = BB.price;
    $("fn-price").innerHTML = '<h3 class="subsection-title">What each price needs</h3>' + table(["Price", "Break-even (booked)", "Comp potential needed", "Booked for 5% CoC", "Ordinary homes booking it", "…with a hot tub"], pr.map((r) =>
      '<tr class="' + ([759000, 799000, 975000].includes(r.price) ? "is-sheet" : "") + '"><td><b>' + K(r.price) + "</b>" + (r.price === 759000 ? ' <span class="pvg-small">sheet 121</span>' : r.price === 799000 ? ' <span class="pvg-small">sheet 122</span>' : r.price === 975000 ? ' <span class="pvg-small">sheet 123</span>' : "") + "</td><td>" + K(r.be) + "</td><td>" + K(r.beAct) + "</td><td>" + K(r.r5) + "</td><td>" + PCT(r.shareAch) + "</td><td>" + PCT(r.shareAchTub) + "</td></tr>"), "pvg-table--num") +
      '<p class="pvg-note">Straight lines through the four sheets (break-even ≈ ' + K(BB.fit.be.a) + " + " + (BB.fit.be.b * 100).toFixed(1) + "% of price, R² " + BB.fit.be.r2 + "; 5% CoC ≈ " + K(BB.fit.r5.a) + " + " + (BB.fit.r5.b * 100).toFixed(1) + "% of price with the sheets’ setup budgets). Second column: the break-even divided by the market’s booked-to-modelled ratio (" + PCT(ap) + "), i.e. what a comp’s Revenue Potential would have to show. Shares: ordinary 3BR+ homes across the box whose trailing booked revenue reached the break-even. The 5% column is a reference point, not a screen.</p>" +
      read("Price guide: up to about $800k", "<p>A house that reaches the $105–120k target breaks even at up to <b>" + K(BB.ceil.be105) + "–" + K(BB.ceil.be120) + "</b> if it books its modelled revenue, or <b>" + K(BB.ceil.beAct105) + "–" + K(BB.ceil.beAct120) + "</b> if it books what comparable homes actually booked (" + PCT(ap) + " of modelled). Sheets 121 and 122 ($759k, $799k) sit inside that range. The guide applies in every pocket; it is what limits Gallatin Gateway and the Gallatin side of Bozeman Pass, where most houses assess above it. 123 and 124 ($975k, $950k) break even only at the top of the target on modelled revenue (" + K(fin.find((f) => f.file === 124).be) + "–" + K(fin.find((f) => f.file === 123).be) + ") and need the stretch case (" + K(fin.find((f) => f.file === 124).beAct) + "–" + K(fin.find((f) => f.file === 123).beAct) + ") on booked terms. Every dollar paid below break-even becomes cash flow; how much margin to require is your call, not set here.</p>");
    $("fn-flags").innerHTML = '<h3 class="subsection-title">Sheet checks (flagged, not changed)</h3><div class="pvg-flags">' + [
      ["Addresses 123 / 124", "Main_Sheet lists 123 = 40 Obsidian Rd ($975k) and 124 = 10 Sapphire Ln ($950k); the tabs’ Zillow links say the opposite. The page reads the tabs."],
      ["Copied property details", "All four sheets carry a 226,947 sqft lot; Montana cadastral parcels are 4.11, 2.56, 2.54 and 2.51 acres. 123 and 124 also share 4 / 2 and 1,940 sqft."],
      ["Property tax on 122", "122 carries $" + f122.taxMo + "/month (" + f122.taxPct + "% of price); the other three carry " + fin.find((f) => f.file === 121).taxPct + "%. At 0.66% it would be about $" + Math.round((f122.price * 0.0066) / 12) + "/month, lowering 122’s mid CoC."],
      ["Interest rate", "Main_Sheet’s rate filter reads 7.25%; all four tabs use 7.50%."],
      ["Setup contingency", "Every sheet carries a $50k “Misc” line plus $25k design / project management and $18,250 install / staging (the Galveston 101 standard lines): $93k of the $213–263k setup."],
      ["Inherited OPEX and template", "OPEX defaults by size (the Blue Ridge tables set for Flagstaff), insurance at $350/month and the blank template (Island Park 112) are not yet validated for Park County."],
      ["Comp sets", "121, 123 and 124 share one comp set; 122 includes a Big Sky listing and three 1–2BR homes (see above)."],
      ["Big Houses Comp tab", "Its three listings (Bison Meadows Lodge, Bighorn Lodge, Huck’s Hideaway) are Island Park lodges, not Montana comps."],
      ["Total Paydown column", "As on every UW sheet, the amortization block’s Total Paydown runs $7–9 ahead of principal repaid from month 2."],
    ].map(([h, t]) => '<div class="pvg-flag"><h5>' + h + "</h5><p>" + t + "</p></div>").join("") + "</div>";
  }

  // ------------------------------------------------------------------ 8. risks
  function renderRisks() {
    const r = BB.reg;
    const tg = (r.targets || []).map((t) => "<li><b>" + E(t.address.split(",")[0]) + "</b>: " + E(t.subdivision) + "; " + E(t.acres) + " acres; zoning: " + E(t.zoningDistrict.replace(" (county ArcGIS layer)", "")) + "</li>").join("");
    $("rk").innerHTML = '<div class="pvg-2col"><div>' + read("Across the buy box", "<ul><li><b>Park County</b> (core, Hoppers, Livingston outskirts): no county STR permit or cap; the state Public Accommodations License (Park County Environmental Health) applies.</li>" +
      "<li><b>Gallatin County</b> (Gallatin Gateway, the west side of Bozeman Pass): unzoned land has no use limits; inside a zoning district an STR the regulation does not list is not permitted (county STR FAQ). Bozeman Pass lists vacation rentals as a conditional use; Bear Canyon, Trail Creek, Hyalite, South Cottonwood and Bridger Canyon’s ranch zones don’t list them (purple on the map). The FAQ page moved in the county’s 2026 website change; a court challenge to the “not listed” reading (Morrison v. Gallatin County) is pending.</li>" +
      "<li><b>Taxes:</b> 8% state lodging tax; Gardiner Resort Tax 4% inside the resort district (district FAQ; the state list still shows 3%; boundary not confirmed).</li>" +
      "<li><b>Zoning:</b> the Paradise Valley Zoning District (two small areas near Mill Creek Rd / East River Rd) and O’Rea Creek list no short-term or commercial use; whole-home nightly rental is arguably not permitted there (our reading, not a county ruling; purple on the map). The US-89 S / East River Rd district regulates signs only.</li>" +
      "<li><b>Covenants:</b> <i>Myers v. Kleinhans</i> (Mont. 2024) treats Airbnb use as commercial use under “no commercial use” covenants. Pull the recorded covenants for every subdivision lot.</li>" +
      "<li><b>Livingston town</b> (outside the box) runs its own permit system since 2026-01-01; <b>Bozeman city</b> is closed to new non-owner-occupied STRs.</li></ul>") + "</div><div>" +
      read("The four underwritten targets", "<ul>" + tg + '</ul><p class="pvg-note">Parcels: Montana cadastral; zoning: Park County ParkCountyZoning_2025. No covenant text was found for any of the four subdivisions: that is not a clearance.</p>') + "</div></div>" +
      '<div class="pvg-risks">' + [
        ["Small samples", seg.all.n + " 3BR+ homes in the box (" + seg.clean.n + " cleaned); Gardiner has 5, Hoppers & Bozeman Pass 9, Livingston outskirts 4. Medians move with one or two homes: treat bands as ranges and the pocket effects as indicative."],
        ["Price in the Gallatin pockets", "At Gallatin Gateway " + PCT(1 - SR.gateway.x.stock.le800) + " of improved parcels assess above $800k (core " + PCT(1 - BB.coreX.stock.le800) + "). The same product earns the same there, so the box’s price guide, not the revenue, decides whether a Gateway house works."],
        ["Modelled vs booked", "Revenue Potential is modelled; the same homes booked " + PCT(seg.actPot) + " of it in the trailing year. Underwrite on both."],
        ["Seasonality", "Over half of stays fall June–September (four in five in Gardiner). Budget cash for November–April."],
        ["Photo-judged classes", "Design class, finish and view come from eight listing photos each, rated without revenue; they agree with the first pass’s labels on 61% of finishes (most others one step apart)."],
        ["Access and services", "Gravel roads, snow, well and septic are normal on the benches; check plowing, internet and septic capacity for 8–10 guests before an offer."],
        ["Regulation drift", "Gardiner shows political pressure over STR housing loss; the loose county regime may tighten."],
      ].map(([h, t]) => '<div class="pvg-risk"><h5>' + h + "</h5><p>" + t + "</p></div>").join("") + "</div>";
  }

  // ------------------------------------------------------------------ 9. review notes
  function renderReview() {
    const t = BB.tests, s = t.seasonal, xm = BB.expand.model, X = (k) => SR[k].x;
    const ex = [
      ["Hoppers & Bozeman Pass (comparable: consider)", "In the box, own comp pool, now both sides of the pass up to Bozeman’s east edge. Ordinary houses; the same product earns " + X("hoppers").effect.pct + "% vs the core (uncertain, 9 homes); ordinary homes with a hot tub " + K(X("hoppers").ordTub.med) + ". Guests rarely mention Yellowstone. The Gallatin side needs a conditional-use permit or is barred.", "Changed"],
      ["North Valley & Livingston rural (comparable) + Livingston’s 3 km ring (excluded)", "Merged into Livingston outskirts, in the box with its own pool: Livingston town is now the city limits only. Paradise Valley demand on the most affordable land in the box; 4 homes, none lists a hot tub.", "Changed"],
      ["Gallatin Gateway & south foothills (not studied)", "Added, own pool: all 16 rated homes are ordinary builds; same product " + X("gateway").effect.pct + "% vs the core (uncertain); ordinary + hot tub " + K(X("gateway").ordTub.med) + " (core " + K(BB.coreX.ordTub.med) + "). Unzoned land. Price-limited: " + PCT(X("gateway").stock.le800) + " of improved parcels assess under $800k.", "New"],
      ["Bozeman (reference)", "No second box. The city is closed to investor STRs; the valley floor and ring earn " + Math.abs(X("gvalley").effect.pct) + "% less for the same house (clear) and are mostly zoned without STRs; Bridger Bowl and Big Sky are ski products.", "Held"],
      ["Gallatin County STR rule", "Our regulations section said the county names STRs in two districts; the county’s own FAQ table lists six (Bozeman Pass, Bridger Canyon, Big Sky, Hebgen Lake, South and North Gallatin). Corrected on the market page.", "Fixed"],
      ["Factor model", "Re-run on the " + t.model.n + " Buy Box homes with a dummy per expansion pocket: hot tub +" + t.model.HAS_hot_tub.pct + "%, clear view +" + t.model.view23.pct + "%, finish step +" + t.model.bf.pct + "%. The same drivers, now on the whole box.", "Held"],
      ["Targets and price", "Revenue target $105–120k holds across the box (ordinary + hot tub " + K(BB.seg.achTub.q[0]) + "–" + K(BB.seg.achTub.q[1]) + ", " + BB.seg.achTub.n + " homes); price guide up to about $800k unchanged. Sheets 121–124 and their comp sets unchanged.", "Held"],
    ];
    const rows = [
      ["One market, one comp pool", "Holds for Pine Creek and Emigrant (3BR+ at " + SR.pinecreek.idx3 + "× and " + SR.emigrant.idx3 + "× their size’s typical revenue). Gardiner earns at the same level but on a summer calendar (" + PCT(SR.gardiner.summer) + " of reviews June–September). Gardiner targets see Gardiner comps first.", "Refined"],
      ["Seasonal listings shown beside the cleaned data", "They book " + PCT(s.seasonal.actPot) + " of modelled revenue against " + PCT(s.cleaned.actPot) + " for cleaned homes, and add nothing once size and design are allowed for (" + t.model2.seas.pct + "%). Now in the default evidence set, with a toggle back to cleaned only.", "Changed"],
      ["Duplicate inventory", "Two seasonal listings re-list homes already counted (Quinn Peaks’ whole-property listing; a two-cabin listing in the Moose Horn compound). Removed: 54 → 52 homes.", "Fixed"],
      ["Finish is the lever (updated $121k vs $90k)", "The first labels were made on contact sheets that printed each home’s revenue. Blind ratings agree on 61% of finishes; with them, and with the hot tub and view held constant, a finish step is worth about " + t.model2.bf.pct + "% (uncertain; " + t.model.bf.pct + "% in the expansion re-run).", "Changed"],
      ["Updated ordinary = luxury at 3BR", "Luxury builds are a separate product: +" + t.model2.lux3.pct + "% after the other factors, on 8 homes.", "Changed"],
      ["Hot tub $151k vs $75k", "Holds among ordinary core homes (" + K(BB.segCore.achTub.q[1]) + " with vs " + K(BB.segCore.achNoTub.q[1]) + " without) and after the other factors (+" + t.model2.HAS_hot_tub.pct + "%).", "Held"],
      ["Views (43% of reviews)", "Now measured: photo view score and review mentions both track revenue; bench height and the host’s “mountain view” tag don’t. A view from the deck pays; one from the great room only does not.", "New"],
      ["2–20 acres with privacy", "No relationship between parcel size and revenue (ρ " + t.lot.rho_acres + "); 2–5 acre subdivision lots do as well. Dropped; privacy of the view corridor kept.", "Dropped"],
      ["Two revenue hotspots", "A permutation test finds a qualifying “hotspot” in " + PCT(t.hot.perm.p_any) + " of random shuffles; the Emigrant one disappears on cleaned data. Removed from the map and the criteria.", "Dropped"],
      ["Revenue target $105–120k", "Re-derived: the quarter-to-median of ordinary core homes with a hot tub (" + K(BB.segCore.achTub.q[0]) + "–" + K(BB.segCore.achTub.q[1]) + "). Base as bought " + K(BB.segCore.achNoTub.q[1]) + ". Booked revenue shown beside modelled everywhere.", "Held"],
      ["Price range $550–800k", "Replaced by what each price needs on the sheets’ own economics, with no return threshold imposed. Corrected: break-even doesn’t depend on the setup budget (only cash on cash does).", "Changed"],
      ["Island Park’s 20% gross-yield screen", "Removed: an Island Park convention, not a criterion for this market.", "Dropped"],
      ["Page defects", "Setup column showed “$NaNk”; building-style labels read “undefined”; the seasonal-only filter and the counts disagreed between sections; empty ladder bands. All replaced: one evidence-set control drives every section.", "Fixed"],
    ];
    $("rv").innerHTML = '<h3 class="subsection-title">Expansion pass: market boundaries</h3>' + table(["Before", "Expansion pass", ""], ex.map(([a, b, st]) => "<tr><td><b>" + a + "</b></td><td>" + b + '</td><td><span class="pvg-st pvg-st--' + st.toLowerCase() + '">' + st + "</span></td></tr>"), "pvg-table--review") +
      '<p class="pvg-note">Method: research/pvg/expand.py (pockets, five tests), look_blind_ex1/ex2.json (96 more homes rated from photos without revenue), stock_counts.py and enrich_cost.py (Montana cadastral assessed values), gallatin_zoning.geojson and gallatin_str_rules.json (Gallatin County zoning and STR rules).</p>' +
      '<h3 class="subsection-title">Second review of the first iteration</h3>' + table(["First iteration", "Second review", ""], rows.map(([a, b, st]) => "<tr><td><b>" + a + "</b></td><td>" + b + '</td><td><span class="pvg-st pvg-st--' + st.toLowerCase() + '">' + st + "</span></td></tr>"), "pvg-table--review") +
      '<p class="pvg-note">Method: research/pvg/reassess.py (tests), enrich_site.py (Montana cadastral parcels, USGS 3DEP elevation, booked revenue from Base_Table), look_blind.json (photo ratings made without revenue). The second review’s regression ran on the 52 homes of the first corridor (R² 0.53); the page now shows the expansion pass’s re-run on the ' + t.model.n + " Buy Box homes (R² " + t.model.r2 + ").</p>";
  }

  // ------------------------------------------------------------------ wiring
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-lightbox]");
    if (!b || typeof openLightbox !== "function") return;
    ev.preventDefault();
    openLightbox(b.dataset.lightbox, b.querySelector("img") ? b.querySelector("img").alt : "", E(b.dataset.caption || ""));
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && typeof closeLightbox === "function") closeLightbox(); }); // eslint-disable-line no-undef
  const hdr = document.querySelector(".site-header");
  const setTop = () => document.documentElement.style.setProperty("--hdr", (hdr && getComputedStyle(hdr).position === "sticky" ? hdr.offsetHeight : 0) + "px");
  setTop(); addEventListener("resize", setTop);

  renderHero();
  renderMarketStatic();
  renderDesignStatic();
  renderAmenLib();
  renderGuests();
  renderFin();
  renderRisks();
  renderReview();
  initLadder();
  initMap();
  renderScope();
  onScope(renderMarket);
  onScope(renderFactors);
  onScope(renderLadder);
  onScope(renderAmenTable);
  onScope(renderMapHomes);
  renderLocTests();
  renderScore();
  renderPocketStrip();
  renderPocketCards();
  renderBozeman();
  let rt = null;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { strip($("mk-strip"), scoped()); renderPocketStrip(); }, 150); });
  $("bbx-footer").innerHTML = "Data: Bozeman / Big Sky / Paradise Valley workbook, Cleaned_Data snapshot " + E(BB.snapshot) + " (entire homes) plus seasonal listings from Base_Table (" + E(BB.seasonalRule) + "); booked revenue from Base_Table; statewide discovery data for the Gardiner check; " +
    "photo ratings made without revenue (2026-12-03; 147 homes); Airbnb reviews (24 most recent per home); Montana cadastral parcels and assessed values; USGS 3DEP elevation; Park County and Gallatin County zoning layers and the Gallatin County STR FAQ; underwriting sheets 121–124 (Google Sheet, 2026-12-03, unchanged). Photos: Airbnb listing pages. Built " + E(BB.generated) + ".";
})();
