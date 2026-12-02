/**
 * Buy Boxes page, Paradise Valley–Gardiner (2026-12-03): renders every section from window.BB
 * (js/buybox_data.js, written by scripts/build_buybox.py). One buy box: 3BR+ Whole House.
 * Reuses Island Park's ladder (bb-ladder.js) and buybox.css; the rest is this market's own.
 */
/* global BB, BBX, L, openLightbox */
(function () {
  const E = BBX.esc, K = BBX.k, X = BBX.x;
  const $ = (id) => document.getElementById(id);
  const G = BBX.GROUP;
  const SR = Object.fromEntries(BB.subregions.map((s) => [s.key, s]));
  const CORE = ["pinecreek", "emigrant", "gardiner"];
  const STATUS = { core: ["Approved core", "pvg-pill--core"], comparable: ["Comparable: consider", "pvg-pill--comp"], excluded: ["Excluded", "pvg-pill--out"] };
  const pill = (st) => '<span class="pvg-pill ' + STATUS[st][1] + '">' + STATUS[st][0] + "</span>";
  const air = (id, t) => '<a href="https://www.airbnb.com/rooms/' + id + '" target="_blank" rel="noopener">' + E(t) + " ↗</a>";
  const P = Object.fromEntries(BB.pts.map((p) => [p.id, p]));
  const seg = BB.seg, D = BB.design;
  const bar = (v, max, cls, label) => '<span class="pvg-bar ' + (cls || "") + '"><i style="width:' + Math.max(2, Math.round((100 * v) / max)) + '%"></i><b>' + label + "</b></span>";
  const stat = (v, l, gold) => '<div class="bbx-stat' + (gold ? " bbx-stat--gold" : "") + '"><div class="bbx-stat__v">' + v + '</div><div class="bbx-stat__l">' + l + "</div></div>";
  const months = BB.reviews.months, mTot = Object.values(months).reduce((a, b) => a + b, 0);
  const summer = [6, 7, 8, 9, 10].reduce((a, m) => a + (months[m] || 0), 0) / mTot;
  const fin = Object.fromEntries(BB.fin.map((f) => [f.file, f]));
  const ceil = Object.fromEntries(BB.ceil.map((c) => [c.rev, c]));

  // ---------------------------------------------------------------- hero
  $("bbx-hero-sub").innerHTML = "One buy box for the approved Paradise Valley–Gardiner market: <strong>3BR+ whole houses</strong>, ideally ordinary or dated homes on a view lot that an interior update, a hot tub and a bunk room lift into the $105–120k band. " +
    "Built from the " + seg.n + " cleaned 3BR+ homes in the core subregions (" + seg.nBoth + " with seasonal listings), " + BB.reviews.n.toLocaleString() + " recent guest reviews and underwriting sheets 121–124.";
  $("bbx-hero-stats").innerHTML = stat(K(seg.med), "core 3BR+ median revenue (" + seg.n + " homes)", true) + stat(K(seg.p25) + "–" + K(seg.p75), "middle half") +
    stat(K(D.all.upd.med), "ordinary house, updated interior (" + D.all.upd.n + ")") + stat("$105–120k", "revenue target") + stat("$550–800k", "preliminary price range", true);

  // ---------------------------------------------------------------- market
  const subRows = BB.subregions.map((s) => "<tr><td><span class=\"pvg-sw\" style=\"--c:" + s.color + '"></span><b>' + E(s.name) + '</b><div class="muted pvg-small">' + E(s.sub) + "</div></td><td>" + pill(s.status) +
    "</td><td>" + s.n + "</td><td>" + K(s.med) + "</td><td>" + X(s.idx) + "</td><td><b>" + s.n3 + "</b></td><td>" + (s.med3 ? "<b>" + K(s.med3) + "</b>" : "—") + "</td><td>" + (s.p25_3 && s.n3 >= 4 ? K(s.p25_3) + "–" + K(s.p75_3) : '<span class="muted">n &lt; 4</span>') +
    "</td><td>" + (s.idx3 ? X(s.idx3) : "—") + "</td><td>" + s.seas3 + (s.seasMed3 ? ' <span class="muted">(' + K(s.seasMed3) + ")</span>" : "") + "</td></tr>").join("");
  const refRows = BB.reference.map((r) => '<tr class="pvg-ref"><td>' + E(r.name) + ' <span class="muted pvg-small">broader-market reference</span></td><td><span class="pvg-pill pvg-pill--ref">Reference only</span></td><td>' + r.n + "</td><td>" + K(r.med) + "</td><td>" + X(r.idx) +
    "</td><td>" + r.n3 + "</td><td>" + K(r.med3) + "</td><td></td><td>" + X(r.idx3) + "</td><td></td></tr>").join("");
  const gd = BB.disc.find((d) => d.key === "gardiner");
  $("mk-table").innerHTML = '<div class="bbx-table-wrap"><table class="bbx-table pvg-table"><thead><tr><th>Subregion</th><th>Status</th><th>Homes</th><th>Median</th><th>vs size</th><th>3BR+</th><th>3BR+ median</th><th>3BR+ middle half</th><th>3BR+ vs size</th><th>Seasonal 3BR+</th></tr></thead><tbody>' +
    subRows + refRows + "</tbody></table></div>" +
    '<p class="bbx-note">Cleaned_Data entire homes, revenue potential. “vs size” = revenue ÷ the whole workbook’s median for the same bedroom count. “Seasonal” = ' + E(BB.seasonalRule) + "; shown beside the cleaned figures, never mixed into them.</p>";
  $("mk-read").innerHTML = [
    ["One market, three core subregions", "Within the valley, revenue doesn’t fall with distance to Yellowstone (correlation 0.05 across the core 3BR+ homes) and the subregions’ 3BR+ medians overlap, so Pine Creek &amp; Pray, Emigrant, Chico &amp; Upper Valley and Gardiner Gateway form one comp pool. The underwriting page ranks that pool nearest first, so a Gardiner target sees Gardiner comps before valley ones."],
    ["Gardiner: a sample problem, not a weak market", "Cleaned_Data keeps only " + SR.gardiner.n + " Gardiner Gateway homes (" + SR.gardiner.n3 + " 3BR+): the review-history test drops most of them for missing months, which seasonal park-gate rentals naturally have (" + SR.gardiner.seas + " seasonal homes come back under the rule above). The statewide discovery data (Snowflake, no quality filter) has " + gd.n3 + " Gardiner 3BR+ homes at a " + K(gd.medP) + " median revenue potential, in line with Emigrant and Pine Creek."],
    ["Comparable pockets", "Hoppers &amp; Bozeman Pass (the “Hooper” area: OpenStreetMap’s hamlet of Hoppers on I-90, 12 km west of Livingston) has strong rural acreage homes but a Bozeman-facing demand base; keep it as its own comp pool. North Valley &amp; Livingston rural is mostly small units at 0.91× size-typical."],
    ["Excluded", "Livingston town (inside the city limits or 3 km of downtown) earns 0.59× size-typical, its 3BR+ median is " + K(SR.livingston.med3) + ", and it has its own permit system. Bozeman, Belgrade and Big Sky stay on the site as broader-market reference."],
  ].map(([t, b]) => '<div class="bbx-read"><p class="bbx-read__title">' + t + "</p><p>" + b + "</p></div>").join("");

  // ---------------------------------------------------------------- performance (does 3BR+ hold up?)
  const maxBr = Math.max(...BB.byBr.map((b) => b.med || 0));
  $("pf-br").innerHTML = '<table class="bbx-table pvg-table"><thead><tr><th>Core, all homes</th><th>Homes</th><th>Median revenue</th><th>Middle half</th><th>Sleeps</th><th>Baths</th><th>ADR · occupancy</th></tr></thead><tbody>' +
    BB.byBr.map((b) => '<tr class="' + (b.label >= "3" ? "pvg-in" : "") + '"><td><b>' + b.label + "</b></td><td>" + b.n + "</td><td>" + bar(b.med, maxBr, b.label >= "3" ? "pvg-bar--in" : "", K(b.med)) + "</td><td>" + (b.n >= 4 ? K(b.p25) + "–" + K(b.p75) : "—") + "</td><td>" + b.sleeps + "</td><td>" + b.baths + "</td><td>" + K(b.adr).replace("k", "") + (b.adr < 1000 ? "" : "") + " · " + b.occ + "%</td></tr>").join("") +
    "</tbody></table>";
  $("pf-br").querySelectorAll("td:nth-child(7)").forEach((td, i) => { const b = BB.byBr[i]; td.textContent = "$" + b.adr + " · " + b.occ + "%"; });
  const mx2 = Math.max(...BB.bySleeps.concat(BB.byBaths).map((b) => b.med || 0));
  $("pf-cap").innerHTML = '<div class="bbx-2col"><div><h4>By sleeping capacity (core 3BR+)</h4>' + BB.bySleeps.map((b) => '<div class="pvg-row"><span>' + b.label + ' <span class="muted">(' + b.n + ")</span></span>" + bar(b.med, mx2, "pvg-bar--in", K(b.med)) + "</div>").join("") +
    '</div><div><h4>By bathrooms (core 3BR+)</h4>' + BB.byBaths.map((b) => '<div class="pvg-row"><span>' + b.label + ' <span class="muted">(' + b.n + ")</span></span>" + bar(b.med, mx2, "pvg-bar--in", K(b.med)) + "</div>").join("") + "</div></div>";
  const b2 = BB.byBr[1], b3 = BB.byBr[2], b4 = BB.byBr[3];
  $("pf-verdict").innerHTML = '<div class="bbx-read"><p class="bbx-read__title">Verdict: the data supports one 3BR+ box</p><p>A 3BR earns ' + K(b3.med) + " (" + b3.n + " homes) against " + K(b2.med) + " for a 2BR, a " + Math.round((b3.med / b2.med - 1) * 100) + "% step; 4BRs reach " + K(b4.med) + " (" + b4.n + " homes). Capacity and baths carry the step: sleeps 7–8 earns " + K(BB.bySleeps[1].med) + " vs " + K(BB.bySleeps[0].med) + " at up to 6, and 3+ baths " + K(BB.byBaths[2].med) + ". " +
    "No second box is warranted yet: 1–2BR homes (" + seg.n12 + ", " + K(seg.med12) + " median) are a different, lower-revenue product, and the 4BR+ and 5BR+ samples (" + b4.n + " and " + BB.byBr[4].n + ") are too small to split off. The core 3BR+ middle half runs " + K(seg.p25) + "–" + K(seg.p75) + " at a $" + seg.adr + " median rate and " + seg.occ + "% occupancy.</p></div>";

  // ---------------------------------------------------------------- design
  const gtile = (g, n) => '<div class="pvg-gtile" style="--c:' + G[g].color + '"><p class="pvg-gtile__k">' + G[g].label + '</p><p class="pvg-gtile__v">' + K(D.all[g].med) + '</p><p class="muted">' + D.all[g].n + " core homes · " + D.all[g].ge100 + " at $100k+ · 3BR: " + K(D.byBr["3"][g].med) + " (" + D.byBr["3"][g].n + ")</p>" + (n ? '<p class="pvg-small">' + n + "</p>" : "") + "</div>";
  $("ds-groups").innerHTML = '<div class="pvg-gtiles">' + gtile("lux", "Exceptional, but the build is the product; not the underwriting base.") + gtile("upd", "<b>The target:</b> an ordinary shell with an updated interior matches a luxury build at 3BR.") + gtile("ord", "Still earns when size and view are right; the cheapest entry and the value-add pool.") + "</div>";
  const fF = D.finish, fS = D.style, mxf = Math.max(...Object.values(fF).map((x) => x.med || 0));
  $("ds-finish").innerHTML = '<div class="bbx-2col"><div><h4>Interior finish (core 3BR+, by eye)</h4>' + [["D", "Dated"], ["S", "Standard"], ["U", "Updated"], ["P", "Designer"]].map(([k, l]) => '<div class="pvg-row"><span>' + l + ' <span class="muted">(' + fF[k].n + ")</span></span>" + bar(fF[k].med, mxf, "pvg-bar--in", K(fF[k].med)) + "</div>").join("") +
    '</div><div><h4>Building style (core 3BR+)</h4>' + ["H", "L", "B", "M", "R"].map((k) => '<div class="pvg-row"><span>' + BBX.STYLE[k] + ' <span class="muted">(' + fS[k].n + ")</span></span>" + bar(fS[k].med, mxf, "", K(fS[k].med)) + "</div>").join("") + "</div></div>" +
    '<p class="bbx-note">Style and finish judged by eye from each listing’s first eight Airbnb photos (all 54 3BR+ homes in the core and comparable subregions, 2026-12-03). Island Park’s chalet / A-frame split was not assumed: none of these homes is a glazed-gable chalet. Log homes earn no premium over ordinary houses; finish does.</p>';
  const compCard = (c, tag) => { const p = P[c.id]; return '<article class="bbx-comp pvg-comp"><div class="bbx-comp__photos">' + c.photos.map((s) => '<button type="button" data-lightbox="' + s + '" data-caption="' + E(p.t + " · " + K(p.rev)) + '"><img loading="lazy" src="' + s + '" alt="' + E(p.t) + '" /></button>').join("") +
    '</div><div class="bbx-comp__body"><span class="pvg-tag" style="--c:' + G[tag].color + '">' + G[tag].short + "</span> " + air(p.id, p.t) + '<div class="pvg-comp__rev"><b>' + K(p.rev) + "</b> · " + p.br + " BR · " + p.ba + " BA · sleeps " + p.sl + (p.src === "seasonal" ? ' · <span class="pvg-seas">seasonal</span>' : "") + "</div>" +
    '<div class="muted pvg-small">' + E(BBX.areaName(p.area)) + " · " + E(BB.look[p.id].note) + "</div>" + (p.f.length ? '<div class="bbx-lcard__chips">' + p.f.map((f) => "<span>" + BB.flagLabel[f] + "</span>").join("") + "</div>" : "") + "</div></article>"; };
  $("ds-comps").innerHTML = [["upd", "Achievable: ordinary houses with updated interiors", "The comps to underwrite against. Same shells as the ordinary group, with new kitchens, light walls and soft goods."],
    ["ord", "Ordinary, standard or dated, still strong", "Proof that size, view and a hot tub carry revenue before any renovation: the value-add pool."],
    ["lux", "Exceptional performers", "Shown for the ceiling, not the base case: designer builds whose cost is the product."]].map(([g, h, d]) =>
    '<h4 class="pvg-h4">' + h + '</h4><p class="muted pvg-small">' + d + '</p><div class="pvg-comps">' + BB.comps[g].map((c) => compCard(c, g)).join("") + "</div>").join("");

  // ---------------------------------------------------------------- ladder (reused component)
  const lstate = { scope: "core", seas: false };
  function drawLadder() {
    const old = $("ld-ladder"), host = old.cloneNode(false);
    old.replaceWith(host);
    const pts = BB.pts.filter((p) => (lstate.scope === "core" ? CORE.includes(p.area) : true) && (lstate.seas || p.src === "cleaned"));
    BBX.ladder(host, {
      pts, groups: G, order: ["lux", "upd", "ord"], groupOf: (p) => p.grp,
      sizes: [["all", "All", () => true], ["3", "3 BR", (p) => p.br === 3], ["4", "4 BR", (p) => p.br === 4], ["5", "5 BR+", (p) => p.br >= 5]],
      sleeps: [["all", "All", () => true], ["s6", "Up to 6", (p) => p.sl <= 6], ["s8", "7–8", (p) => p.sl >= 7 && p.sl <= 8], ["s10", "9–10", (p) => p.sl >= 9 && p.sl <= 10], ["s11", "11+", (p) => p.sl >= 11]],
      isRef: (p) => p.src === "seasonal", refTag: () => "Seasonal listing", refLabel: "Seasonal listings only", refLegend: "Seasonal listing (dropped by the review-history test)",
      targets: [{ lo: 80000, hi: 95000, label: "Base, as-is", size: "all" }, { lo: 105000, hi: 120000, label: "Target", size: "all" }, { lo: 135000, hi: 1e9, label: "Stretch", size: "all" }],
      noun: "3BR+ homes", skipEmptyAbove: 250000,
    });
  }
  $("ld-ctl").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-k]");
    if (!b) return;
    lstate[b.dataset.k] = b.dataset.k === "seas" ? b.dataset.v === "1" : b.dataset.v;
    b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("is-on", x === b));
    drawLadder();
  });
  drawLadder();

  // ---------------------------------------------------------------- amenities
  const mxA = Math.max(...BB.amen.map((a) => a.med || 0));
  $("am-table").innerHTML = '<table class="bbx-table pvg-table"><thead><tr><th>Listed amenity (core 3BR+)</th><th>Homes with</th><th>Median with</th><th>Median without</th><th>vs size: with · without</th></tr></thead><tbody>' +
    BB.amen.map((a) => "<tr><td><b>" + a.label + "</b></td><td>" + a.n + " of " + (a.n + a.nWo) + "</td><td>" + (a.med ? bar(a.med, mxA, "pvg-bar--in", K(a.med)) : "—") + "</td><td>" + (a.medWo ? bar(a.medWo, mxA, "", K(a.medWo)) : "—") + "</td><td>" + X(a.idx) + " · " + X(a.idxWo) + "</td></tr>").join("") +
    '</tbody></table><p class="bbx-note">Listed amenity flags from Cleaned_Data, 25 homes: read as associations, not effects (the homes with a hot tub are also larger and better finished).</p>';
  const VER = { essential: ["Must have", "bbx-verdict--essential"], add: ["Add for differentiation", "bbx-verdict--add"], nice: ["Nice to have", "bbx-verdict--diff"] };
  const KIND = { buy: "Buy it (structural)", fix: "Fix it (cosmetic)", add: "Add it (amenity)" };
  $("am-lib").innerHTML = '<div class="bbx-lib">' + BB.lib.map((r) => '<div class="bbx-lib__row"><div class="bbx-lib__head"><span class="bbx-verdict ' + VER[r.verdict][1] + '">' + VER[r.verdict][0] + '</span> <span class="pvg-kind pvg-kind--' + r.kind + '">' + KIND[r.kind] + "</span><h4>" + E(r.title) + "</h4><p>" + E(r.why) + "</p></div>" +
    '<div class="bbx-lib__shots">' + r.shots.map((s) => '<figure class="bbx-shot"><button type="button" data-lightbox="' + s.src + '" data-caption="' + E(s.cap) + '"><img loading="lazy" src="' + s.src + '" alt="' + E(s.cap) + '" /></button><figcaption>' + E(s.cap) + " · " + air(s.id, "listing") + "</figcaption></figure>").join("") + "</div></div>").join("") + "</div>";
  $("am-bfa").innerHTML = '<div class="bbx-3col">' + [["buy", "Buy it", ["3–4 bedrooms (or a room that converts to a bunk room) and 2+ baths", "the view and a deck or porch facing it", "2–20 acres with privacy", "year-round access", "a core subregion, ideally a hotspot bench", "zoning and covenants that allow nightly rental"]],
    ["fix", "Fix it", ["kitchen fronts, counters, lighting", "paint over knotty pine where it darkens rooms", "flooring, furniture and soft goods", "bunk-room conversion (~$20k in the sheets)"]],
    ["add", "Add it", ["hot tub with the view (~$17k)", "barrel sauna (~$25k)", "fire-pit circle (~$9k)", "game room / pool table (~$20k)", "outdoor dining for 8–10", "family gear: crib, high chair, pack-and-play"]]].map(([k, t, xs]) =>
    '<div class="bbx-card pvg-bfa pvg-bfa--' + k + '"><h4>' + t + "</h4><ul>" + xs.map((x) => "<li>" + x + "</li>").join("") + "</ul></div>").join("") + "</div>";

  // ---------------------------------------------------------------- location map
  const mstate = { br: "all", seas: true };
  let map, dotLayer;
  function initMap() {
    map = L.map("lc-map", { zoomSnap: 1, scrollWheelZoom: false }).setView([45.33, -110.72], 10);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 16, attribution: "Tiles © Esri · River, towns: © OpenStreetMap contributors · Zoning: Park County" }).addTo(map);
    BB.geo.subregions.forEach((s) => {
      L.polygon(s.rings, { color: s.color, weight: s.status === "core" ? 2.4 : 1.5, dashArray: s.status === "core" ? null : "6 4", fillColor: s.color, fillOpacity: s.status === "core" ? 0.07 : 0.03, interactive: false }).addTo(map);
    });
    BB.geo.river.forEach((ln) => L.polyline(ln, { color: "#2b6ca3", weight: 2.2, opacity: 0.85, interactive: false }).addTo(map));
    BB.geo.zoning.forEach((z) => L.polygon(z.rings, { color: "#7c3aed", weight: 1.6, dashArray: "4 3", fillColor: "#a78bfa", fillOpacity: 0.2 }).bindTooltip(E(z.name) + ": zoning lists no short-term or commercial use").addTo(map));
    BB.hot.forEach((h) => L.polygon(h.hull, { color: "#c2410c", weight: 2, dashArray: "6 4", fillColor: "#f97316", fillOpacity: 0.1 }).bindTooltip("<b>Hotspot · " + E(h.name) + "</b><br>" + h.n + " 3BR+ homes · " + h.medIdx.toFixed(2) + "× size-typical · " + K(h.medRev) + " median").addTo(map));
    L.marker([BB.geo.anchor.lat, BB.geo.anchor.lng], { icon: L.divIcon({ className: "pvg-mk", html: "<span>Yellowstone North Entrance</span>" }) }).addTo(map);
    L.marker([45.33771, -110.69216], { icon: L.divIcon({ className: "pvg-mk", html: "<span>Chico Hot Springs</span>" }) }).addTo(map);
    BB.fin.forEach((f) => {
      if (f.lat == null) return;
      L.marker([f.lat, f.lng], { icon: L.divIcon({ className: "pvg-house", iconSize: [22, 22], html: '<svg viewBox="0 0 32 32" width="22" height="22"><path d="M16 3 29 14v15H3V14Z" fill="' + (f.coc.mid >= 4 ? "#15803d" : f.coc.mid >= 0 ? "#d97706" : "#b91c1c") + '" stroke="#fff" stroke-width="2"/></svg>' }) })
        .bindPopup('<b>Sheet ' + f.file + " · " + E(f.street) + "</b><br>" + BBX.money(f.price) + " · revenue " + K(f.rev.low) + " / " + K(f.rev.mid) + " / " + K(f.rev.high) + "<br>CoC " + f.coc.low + "% / " + f.coc.mid + "% / " + f.coc.high + "%<br>Break-even " + K(f.be) + (f.nearHot ? "<br>In or next to the " + E(f.nearHot) + " hotspot" : "") + '<br><a href="underwritten.html">Open in underwriting ↗</a>').addTo(map);
    });
    dotLayer = L.layerGroup().addTo(map);
    drawDots();
  }
  function drawDots() {
    dotLayer.clearLayers();
    const pts = BB.pts.filter((p) => (mstate.br === "all" || (mstate.br === "5" ? p.br >= 5 : p.br === +mstate.br)) && (mstate.seas || p.src === "cleaned"));
    pts.forEach((p) => {
      L.circleMarker([p.lat, p.lng], { radius: 6 + Math.min(6, (p.rev - 50000) / 30000), color: p.src === "seasonal" ? G[p.grp].color : "#fff", weight: p.src === "seasonal" ? 2.5 : 1.2, fillColor: G[p.grp].color, fillOpacity: p.src === "seasonal" ? 0.25 : 0.9 })
        .bindPopup("<b>" + air(p.id, p.t) + "</b><br>" + K(p.rev) + " · " + p.br + " BR · " + p.ba + " BA · sleeps " + p.sl + "<br>" + G[p.grp].short + " · " + E(BBX.areaName(p.area)) + (p.hot ? "<br>" + E(BBX.hotName(p.hot)) : "") + (p.src === "seasonal" ? "<br><i>Seasonal listing (dropped by the review-history test)</i>" : "") + (p.strict ? "<br><b>Inside " + E(p.zoning) + "</b>" : ""))
        .addTo(dotLayer);
    });
    $("lc-count").textContent = pts.length + " of " + BB.pts.length + " 3BR+ homes shown";
  }
  $("lc-ctl").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-k]");
    if (!b) return;
    mstate[b.dataset.k] = b.dataset.k === "seas" ? b.dataset.v === "1" : b.dataset.v;
    b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("is-on", x === b));
    drawDots();
  });
  $("lc-legend").innerHTML = ["lux", "upd", "ord"].map((g) => '<span><i class="pvg-dot" style="--c:' + G[g].color + '"></i>' + G[g].short + "</span>").join("") + '<span><i class="pvg-dot pvg-dot--hollow"></i>Seasonal listing</span><span><i class="pvg-line" style="--c:#c2410c"></i>Revenue hotspot</span><span><i class="pvg-line" style="--c:#7c3aed"></i>Zoning listing no STR use</span><span><i class="pvg-line pvg-line--solid" style="--c:#2b6ca3"></i>Yellowstone River</span><span>⌂ underwritten target (colour = mid-case CoC)</span>';
  $("lc-hot").innerHTML = BB.hot.map((h) => '<div class="bbx-read"><p class="bbx-read__title">Hotspot · ' + E(h.name) + "</p><p>" + h.n + " 3BR+ homes inside the outline, " + h.medIdx.toFixed(2) + "× their size’s typical revenue (segment " + X(1.25) + "), " + K(h.medRev) + " median, " + Math.round(h.top * 100) + "% in the segment’s top quarter. " +
    "Targets: " + (BB.fin.filter((f) => f.nearHot === h.name).map((f) => f.file + " " + E(f.street)).join(", ") || "none") + ".</p></div>").join("") +
    '<p class="bbx-note">Rule (Island Park’s, adapted): DBSCAN (4 km, 3 homes) on the 3BR+ homes in the top quarter for their size, cleaned and seasonal; outline = the cluster’s hull pushed out 0.8 km; it counts when the homes inside have a median of at least 1.10× the segment’s and at least 40% are top-quarter homes. Samples are small (10 and 6 homes).</p>';
  if (window.L) initMap();

  // ---------------------------------------------------------------- guests
  const rs = BB.reviews.share, order = Object.entries(rs).sort((a, b) => b[1] - a[1]), mxR = order[0][1];
  $("gu-themes").innerHTML = order.map(([k, v]) => '<div class="pvg-row"><span>' + E(k) + "</span>" + bar(v, mxR, "pvg-bar--in", Math.round(v * 100) + "%") + "</div>").join("");
  const mxM = Math.max(...Object.values(months));
  $("gu-months").innerHTML = '<div class="pvg-months">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => '<div class="pvg-month' + (m >= 6 && m <= 10 ? " is-peak" : "") + '"><i style="height:' + Math.round((100 * (months[m] || 0)) / mxM) + '%"></i><span>' + "JFMAMJJASOND"[m - 1] + "</span></div>").join("") + "</div>" +
    '<p class="bbx-note">' + Math.round(summer * 100) + "% of the " + BB.reviews.n.toLocaleString() + " recent reviews fall June–October.</p>";
  $("gu-icp").innerHTML = '<div class="bbx-read"><p class="bbx-read__title">Traveller ICP</p><p><b>Families and multi-generational groups on a Yellowstone summer trip</b>: two or three households sharing one house, a park day at Mammoth or Lamar, then the deck, the view and the hot tub. Airbnb’s trip tags on the core 3BR+ homes: ' + seg.kids + "% stayed with kids, " + seg.group + "% group trips (medians). " +
    "They book space (sleeps 8–10), quiet and a view over a river address, and judge a home by what they see from the deck. Secondary: friends and fly-fishing groups (river and fishing in " + Math.round(rs["River / fishing"] * 100) + "% of reviews), and shoulder-season wildlife watchers using the North Entrance road, which stays open to cars all year.</p></div>";

  // ---------------------------------------------------------------- financials
  $("fi-table").innerHTML = '<div class="bbx-table-wrap"><table class="bbx-table pvg-table"><thead><tr><th>Sheet</th><th>Subregion · hotspot</th><th>Price</th><th>Setup budget</th><th>Revenue low / mid / high</th><th>Cash on cash</th><th>Break-even</th><th>5% CoC needs</th><th>Mid ÷ price</th></tr></thead><tbody>' +
    BB.fin.slice().sort((a, b) => a.file - b.file).map((f) => "<tr><td><b>" + f.file + '</b><div class="pvg-small"><a href="' + E(f.url) + '" target="_blank" rel="noopener">' + E(f.street) + " ↗</a></div></td><td>" + E(f.areaName) + '<div class="muted pvg-small">' + (f.nearHot ? E(f.nearHot) + " hotspot" : "—") + "</div></td><td>" + BBX.money(f.price) + "</td><td>" + K(f.setup) + "</td><td>" +
      K(f.rev.low) + " / <b>" + K(f.rev.mid) + "</b> / " + K(f.rev.high) + "</td><td>" + ["low", "mid", "high"].map((c) => '<span class="pvg-coc pvg-coc--' + (f.coc[c] >= 4 ? "good" : f.coc[c] >= 0 ? "warn" : "bad") + '">' + f.coc[c].toFixed(1) + "%</span>").join(" ") + "</td><td><b>" + K(f.be) + "</b></td><td>" + K(f.r5) + "</td><td>" + ((100 * f.rev.mid) / f.price).toFixed(1) + "%</td></tr>").join("") +
    '</tbody></table></div><p class="bbx-note">Each sheet’s own inputs (10% down, 7.50%, 30 years, its setup list and OPEX), recalculated with the underwriting page’s math; break-even and 5% CoC solve the same sheet for revenue. The sheets’ comps are their own selections and are not replaced.</p>';
  const rowC = (r) => "<tr><td><b>" + K(r) + "</b></td><td>" + K(ceil[r].be) + "</td><td>" + K(ceil[r].r5) + "</td><td>" + K(ceil[r].r8) + "</td></tr>";
  $("fi-ceil").innerHTML = '<div class="bbx-2col"><div><h4>Price ceilings by realistic revenue</h4><table class="bbx-table pvg-table"><thead><tr><th>Revenue</th><th>Break-even price</th><th>5% CoC</th><th>8% CoC</th></tr></thead><tbody>' + [85000, 95000, 105000, 120000, 135000].map(rowC).join("") + "</tbody></table>" +
    '<p class="bbx-note">From straight lines through the four sheets: break-even revenue ≈ ' + K(BB.fit.be.a) + " + " + (BB.fit.be.b * 100).toFixed(1) + "% of price (r² " + BB.fit.be.r2 + "); 5% CoC ≈ " + K(BB.fit.r5.a) + " + " + (BB.fit.r5.b * 100).toFixed(1) + "% of price (r² " + BB.fit.r5.r2 + "). A lighter setup budget than the sheets’ $210–260k raises every ceiling.</p></div>" +
    '<div><h4>What it means for the buy box</h4><div class="bbx-read"><p><b>Preliminary price range: $550–800k</b> for a 3–4BR that reaches $105–120k after the upgrades. At the segment median (' + K(seg.med) + ") break-even needs a price under " + K(ceil[105000].be) + " and a 5% return under " + K(ceil[105000].r5) + ". " +
    "Sheets 121 (" + K(fin[121].price) + ") and 122 (" + K(fin[122].price) + ") sit at the top of the range and need " + K(fin[121].be) + " and " + K(fin[122].be) + " to break even; 123 and 124 (" + K(fin[123].price) + ", " + K(fin[124].price) + ") need " + K(fin[123].be) + "–" + K(fin[124].be) + ", above the updated-ordinary median, so they only work as stretch cases. " +
    "No sheet clears Island Park’s 20% gross-yield screen (mid ÷ price runs " + ((100 * fin[124].rev.mid) / fin[124].price).toFixed(1) + "–" + ((100 * fin[122].rev.mid) / fin[122].price).toFixed(1) + "%); about 15% is what a 5% cash-on-cash return needs here.</p></div></div></div>";
  $("fi-flags").innerHTML = '<div class="bbx-risks">' + [
    ["Main_Sheet vs the tabs", "Main_Sheet lists 123 = 40 Obsidian Rd ($975k) and 124 = 10 Sapphire Ln ($950k), but tab 123’s Zillow link is 10 Sapphire Ln and tab 124’s is 40 Obsidian Rd; prices and revenue follow the tab numbers. Which address is the $975k house? Not changed here: the page reads the tabs."],
    ["Copied property details", "All four sheets give the lot as 226,947 sqft (5.2 acres); Montana cadastral parcels are 4.11 (Cascade), 2.51 (Obsidian), 2.56 (Aquila) and 2.54 acres (Sapphire). 123 and 124 also share 4 / 2 and 1,940 sqft."],
    ["Interest rate", "Main_Sheet’s rate filter reads 7.25%; all four tabs use 7.50% (the CoC on Main_Sheet matches the tabs)."],
    ["Big Houses Comp tab", "Its three listings (Bison Meadows Lodge, Bighorn Lodge, Huck’s Hideaway) are Island Park lodges, not Montana comps."],
    ["Total Paydown column", "As on every UW sheet, the amortization block’s Total Paydown runs $7–9 ahead of principal repaid from month 2; Principal Pay Down reads it. Reported, not changed."],
    ["Inherited assumptions", "Setup lines (Galveston file 101), OPEX defaults by size (the Blue Ridge tables set for Flagstaff) and the blank template (Island Park 112) are not yet validated for Park County; the four sheets’ own numbers are used as entered."],
  ].map(([t, b]) => '<div class="bbx-risk bbx-risk--data"><b>' + t + "</b><p>" + b + "</p></div>").join("") + "</div>";

  // ---------------------------------------------------------------- risks & regs
  const reg = BB.reg;
  const tg = (reg.targets || []).map((t) => "<li><b>" + E(t.address.split(",")[0]) + "</b>: " + E(t.subdivision || "—") + (t.acres ? ", " + t.acres + " acres" : "") + " · zoning: " + E((BB.fin.find((f) => t.address.startsWith(f.street)) || {}).zoning || "no county district") + "</li>").join("");
  $("rk-regs").innerHTML = '<div class="bbx-2col"><div class="bbx-read"><p class="bbx-read__title">What applies across the approved market</p><ul>' +
    "<li><b>No county STR permit or cap</b> in unincorporated Park County; the state Public Accommodations License (Park County Environmental Health) applies.</li>" +
    "<li><b>Taxes:</b> 8% state lodging tax; Gardiner Resort Tax 4% inside the resort district (district FAQ; the state list still shows 3%; boundary not confirmed).</li>" +
    "<li><b>Zoning:</b> the Paradise Valley Zoning District (two small areas near Mill Creek Rd / East River Rd) and O’Rea Creek list no short-term or commercial use; whole-home nightly rental is arguably not permitted there (our reading of the regulation text, not a county ruling). 2 of the 89 core listings sit inside the PVZD. The US-89 S / East River Rd district covers signs only.</li>" +
    "<li><b>Covenants:</b> <i>Myers v. Kleinhans</i> (Mont. 2024) treats Airbnb use as commercial use under “no commercial use” covenants. Pull recorded covenants for every subdivision lot.</li>" +
    "<li><b>Livingston town</b> (excluded) runs its own Chapter 30 permit since 2026-01-01.</li></ul></div>" +
    '<div class="bbx-read"><p class="bbx-read__title">The four underwritten targets</p><ul>' + tg + '</ul><p class="muted pvg-small">Parcels: Montana cadastral (Montana State Library); zoning: Park County ParkCountyZoning_2025 layer. No covenant text was found for any of the four subdivisions; that is not a clearance.</p></div></div>';
  $("rk-list").innerHTML = '<div class="bbx-risks">' + [
    ["Small samples", seg.n + " cleaned 3BR+ homes in the core; Gardiner Gateway " + SR.gardiner.n3 + ". Medians move with one or two homes; treat the bands as ranges."],
    ["Seasonality", Math.round(summer * 100) + "% of stays June–October. Winter revenue depends on the North Entrance road and wildlife tourism; budget cash for the shoulder months."],
    ["Revenue is revenue potential", "Cleaned_Data’s revenue potential runs about 10% above trailing actual revenue on average in this workbook (Base_Table: actual ÷ potential 0.88–0.91)."],
    ["Luxury comps pull averages up", "The top of the ladder is designer builds (Eagles Wings $403k, Calamity Ridge $228k). Underwrite ordinary targets against the updated-ordinary comps."],
    ["Access and services", "Gravel roads, snow and well/septic are normal on the benches; check winter plowing and internet before an offer."],
    ["Regulation drift", "Gardiner shows political pressure over STR housing loss; the loose county regime may tighten."],
  ].map(([t, b]) => '<div class="bbx-risk"><b>' + t + "</b><p>" + b + "</p></div>").join("") + "</div>";

  // ---------------------------------------------------------------- lightbox + footer
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-lightbox]");
    if (!b || typeof openLightbox !== "function") return;
    ev.preventDefault();
    openLightbox(b.dataset.lightbox, b.querySelector("img") ? b.querySelector("img").alt : "", b.dataset.caption || "");
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && typeof closeLightbox === "function") closeLightbox(); });
  $("bbx-footer").innerHTML = "Data: Bozeman / Big Sky / Paradise Valley workbook, Cleaned_Data snapshot " + BB.snapshot + " (entire homes); seasonal supplement from Base_Table; statewide discovery data (Snowflake) for the Gardiner check; underwriting sheets 121–124 (Google Sheet, 2026-12-03). Photos: Airbnb listing pages. Built " + BB.generated + ".";
})();
