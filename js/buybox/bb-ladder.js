/**
 * Buy Boxes page: the $10k revenue ladders (Large Houses, Medium Cabins).
 * Every home of the box in $10k bands, split into design groups by what its
 * photos show (BB.look). Each square is one home and carries its sleeping
 * capacity (the dataset's Sleeps field, never estimated from bedrooms).
 * Filters: bedrooms, sleeping capacity, document references only. The summary
 * line compares median revenue by design group, bedrooms and capacity for the
 * homes selected; each band shows its capacity range and opens to its homes.
 */
(function () {
  const STYLE = {
    chalet: { label: "Chalet or chalet-style lodge", short: "Chalet", color: "#075646", ink: "#fff" },
    other: { label: "Other cabin or house", short: "Other", color: "#8fbcae", ink: "#0d2b24" },
    unclassified: { label: "Unclassified (photos don’t show the building)", short: "Unclassified", color: "#c5ccd4", ink: "#2b3440" },
  };
  // Medium Cabins: the document's three design tiers, read from the photos
  const DESIGN3 = {
    distinct: { label: "Chalet or A-frame", short: "Chalet / A-frame", color: "#075646", ink: "#fff" },
    attractive: { label: "Cabin or house, updated interior", short: "Updated cabin", color: "#d99132", ink: "#2b1d05" },
    traditional: { label: "Cabin or house, standard or dated interior", short: "Traditional", color: "#8fbcae", ink: "#0d2b24" },
    unclassified: { label: "Unclassified (photos don’t show the building)", short: "Unclassified", color: "#c5ccd4", ink: "#2b3440" },
  };
  const FINISH = { dated: "Dated interior", standard: "Standard interior", updated: "Updated or designer interior" };
  BBX.STYLE = STYLE;
  BBX.DESIGN3 = DESIGN3;
  BBX.FINISH = FINISH;
  const AMEN = ["hot_tub", "sauna", "game_room", "pool_table", "pickleball", "fire_pit", "lake_access", "waterfront"];
  const median = (a) => { if (!a.length) return null; const v = a.slice().sort((x, y) => x - y), m = (v.length - 1) / 2; return (v[Math.floor(m)] + v[Math.ceil(m)]) / 2; };

  function card(p, cfg) {
    const lk = BB.look[p.id] || {}, P = BBX.PERF[p.perf];
    const name = BBX.displayName(p), isRef = cfg.isRef(p);
    const am = p.f.filter((f) => AMEN.includes(f)).map((f) => BB.flagLabel[f].replace(" (listed)", ""));
    (BBC.pageAmen[p.id] || []).forEach((f) => am.push(BB.flagLabel[f] + "*"));
    const img = lk.ext || lk.int, cap = name + " · " + BBX.money(p.rev) + " · sleeps " + p.sl + (lk.ext ? "" : " (interior; the photos don’t show the exterior)");
    return '<article class="bbx-lcard' + (isRef ? " is-ref" : "") + '">' +
      (img ? '<button type="button" class="bbx-lcard__img' + (lk.ext ? "" : " is-int") + '" data-lightbox="' + img + '" data-caption="' + BBX.esc(cap) + '"><img src="' + img + '" alt="' + BBX.esc(name + (lk.ext ? " exterior" : " interior")) + '" loading="lazy" decoding="async">' + (lk.ext ? "" : "<span>Interior</span>") + "</button>"
        : '<div class="bbx-lcard__img bbx-lcard__img--none">' + (lk.gone ? "Listing removed" : "No photo") + "</div>") +
      '<div class="bbx-lcard__body">' + (isRef ? '<span class="bbx-lcard__ref">' + cfg.refTag(p) + "</span>" : "") +
      (lk.gone ? '<span class="bbx-lcard__name">' + BBX.esc(name) + '</span><span class="bbx-lcard__meta">Listing no longer on Airbnb (404)</span>'
        : '<a href="https://www.airbnb.com/rooms/' + p.id + '" target="_blank" rel="noopener" class="bbx-lcard__name">' + BBX.esc(name) + " ↗</a>") +
      '<div class="bbx-lcard__rev"><b>' + BBX.money(p.rev) + "</b> · " + p.br + ' BR · <span class="bbx-lcard__sl">sleeps ' + p.sl + "</span></div>" +
      '<div class="bbx-lcard__meta">' + p.ba + " BA · " + BBX.money(p.adr) + " ADR · " + p.occ + '% occ. · <span class="bbx-dot" style="--c:' + P.color + '"></span>' + BBX.x(p.vs) + " its size</div>" +
      '<div class="bbx-lcard__meta">' + BBX.esc(BBX.areaName(p.area)) + (p.hot ? " · " + BBX.esc(BBX.hotName(p.hot)) : "") + "</div>" +
      (lk.finish ? '<div class="bbx-lcard__meta"><span class="bbx-finish bbx-finish--' + lk.finish + '">' + FINISH[lk.finish] + "</span>" + (lk.note ? " " + BBX.esc(lk.note) : "") + "</div>" : "") +
      (am.length ? '<div class="bbx-lcard__chips">' + am.map((a) => "<span>" + a + "</span>").join("") + "</div>" : "") +
      "</div></article>";
  }

  /**
   * cfg: { pts, groups: {key: {label, short, color, ink}}, order: [main group keys], rest: key shown under the columns,
   *        groupOf(p), sizes: [[key, label, fn]], sleeps: [[key, label, fn]], isRef(p), refTag(p), refLabel,
   *        targets: [{lo, hi, label, size}], noun }
   */
  BBX.ladder = function (host, cfg) {
    const all = cfg.pts, G = cfg.groups, keys = cfg.order.concat(cfg.rest ? [cfg.rest] : []);
    const state = { size: "all", sleeps: "all", refsOnly: false, open: new Set() };
    const step = 10000;
    const maxB = Math.floor(Math.max(...all.map((p) => p.rev)) / step), minB = Math.floor(Math.min(...all.map((p) => p.rev)) / step);
    const sizeFn = (k) => cfg.sizes.find((s) => s[0] === k)[2], sleepFn = (k) => cfg.sleeps.find((s) => s[0] === k)[2];
    const chips = (k, list) => '<div class="bbx-chips" data-k="' + k + '" role="group" aria-label="' + (k === "size" ? "Bedrooms" : "Sleeps") + '"><span class="bbx-chips__l">' + (k === "size" ? "Bedrooms" : "Sleeps") + "</span>" +
      list.map(([v, l, f]) => '<button type="button" class="bbx-chip' + (v === "all" ? " is-on" : "") + '" data-v="' + v + '">' + l + ' <span class="muted">' + all.filter(f).length + "</span></button>").join("") + "</div>";

    host.innerHTML = '<div class="bbx-ladder__bar">' + chips("size", cfg.sizes) + chips("sleeps", cfg.sleeps) +
      '<div class="bbx-chips"><button type="button" class="bbx-chip" data-v="refsOnly"><span class="bbx-dot bbx-dot--ref"></span>' + cfg.refLabel + '</button><button type="button" class="bbx-chip" data-v="openAll">Open all bands</button></div>' +
      '<div class="bbx-legend bbx-ladder__legend">' + keys.map((k) => '<span><span class="bbx-sq" style="--c:' + G[k].color + '"></span>' + G[k].label + "</span>").join("") +
      '<span><span class="bbx-sq bbx-sq--ref"></span>' + cfg.refLegend + '</span><span class="muted">Number in a square = sleeps</span></div></div>' +
      '<div class="bbx-ladder__sum" aria-live="polite"></div><div class="bbx-ladder__rows"></div><p class="bbx-ladder__foot"></p>';
    const rowsEl = host.querySelector(".bbx-ladder__rows"), sumEl = host.querySelector(".bbx-ladder__sum");

    const pick = (p) => sizeFn(state.size)(p) && sleepFn(state.sleeps)(p);
    const medTxt = (arr) => (arr.length ? BBX.k(median(arr.map((p) => p.rev))) + ' <span class="muted">(' + arr.length + ")</span>" : '<span class="muted">none</span>');
    function summary(pts) {
      const parts = [];
      parts.push("<b>" + pts.length + " homes</b> · median " + (pts.length ? BBX.k(median(pts.map((p) => p.rev))) : "—"));
      parts.push('<span class="bbx-sum__g">By design: ' + keys.filter((k) => pts.some((p) => cfg.groupOf(p) === k)).map((k) => '<span><span class="bbx-sq" style="--c:' + G[k].color + '"></span>' + G[k].short + " " + medTxt(pts.filter((p) => cfg.groupOf(p) === k)) + "</span>").join("") + "</span>");
      if (state.size === "all") parts.push('<span class="bbx-sum__g">By bedrooms: ' + cfg.sizes.slice(1).map(([, l, f]) => "<span>" + l + " " + medTxt(pts.filter(f)) + "</span>").join("") + "</span>");
      if (state.sleeps === "all") parts.push('<span class="bbx-sum__g">By sleeps: ' + cfg.sleeps.slice(1).map(([, l, f]) => "<span>" + l + " " + medTxt(pts.filter(f)) + "</span>").join("") + "</span>");
      return parts.join("");
    }
    function sleepsRange(arr) {
      if (!arr.length) return "";
      const v = arr.map((p) => p.sl), lo = Math.min(...v), hi = Math.max(...v);
      return "sleeps " + (lo === hi ? lo : lo + "–" + hi) + " · med " + median(v);
    }
    function draw() {
      const pts = all.filter(pick);
      const maxN = Math.max(1, ...Array.from({ length: maxB - minB + 1 }, (_, i) => pts.filter((p) => Math.floor(p.rev / step) === maxB - i).length));
      let html = "", gap = 0;
      for (let b = maxB; b >= minB; b--) {
        const lo = b * step, hi = lo + step;
        const inB = pts.filter((p) => p.rev >= lo && p.rev < hi).sort((a, c) => c.rev - a.rev);
        // cfg.skipEmptyAbove (Paradise Valley-Gardiner, 2026-12-03): empty bands above it fold into one marker row
        if (cfg.skipEmptyAbove != null && lo >= cfg.skipEmptyAbove && !inB.length) { gap++; continue; }
        if (gap) { html += '<div class="bbx-lrow is-empty pvg-gaprow"><span class="muted">⋮ ' + gap + " empty $10k band" + (gap > 1 ? "s" : "") + " skipped</span></div>"; gap = 0; }
        const groups = {};
        keys.forEach((k) => (groups[k] = inB.filter((p) => cfg.groupOf(p) === k)));
        const tg = (cfg.targets || []).filter((t) => (state.size === "all" || t.size === state.size || t.size === "all") && lo < (t.hi || 1e9) && hi > t.lo);
        const open = state.open.has(b);
        const sq = (p, k) => '<span class="bbx-sq bbx-sq--n' + (cfg.isRef(p) ? " bbx-sq--ref" : "") + (state.refsOnly && !cfg.isRef(p) ? " is-dim" : "") + '" style="--c:' + G[k].color + ";--ink:" + G[k].ink + '" data-tip="' + p.id + '">' + p.sl + "</span>";
        html += '<div class="bbx-lrow' + (open ? " is-open" : "") + (inB.length ? "" : " is-empty") + '" data-b="' + b + '">' +
          '<button type="button" class="bbx-lrow__head" aria-expanded="' + open + '"' + (inB.length ? "" : " disabled") + ">" +
          '<span class="bbx-lrow__band">' + BBX.k(lo) + "–" + BBX.k(hi) + "</span>" +
          '<span class="bbx-lrow__units" style="--w:' + maxN + '">' + keys.map((k) => groups[k].map((p) => sq(p, k)).join("")).join("") + "</span>" +
          '<span class="bbx-lrow__n">' + (inB.length ? "<b>" + inB.length + " home" + (inB.length > 1 ? "s" : "") + "</b>" + keys.filter((k) => groups[k].length).map((k) => '<span class="bbx-lrow__g" title="' + G[k].label + '"><i style="--c:' + G[k].color + '"></i>' + groups[k].length + "</span>").join("") : '<span class="muted">none</span>') + "</span>" +
          '<span class="bbx-lrow__sl">' + sleepsRange(inB) + "</span>" +
          '<span class="bbx-lrow__tg">' + tg.map((t) => '<span class="bbx-tg">' + t.label + "</span>").join("") + "</span>" +
          '<span class="bbx-lrow__caret" aria-hidden="true">' + (inB.length ? (open ? "▾" : "▸") : "") + "</span></button>";
        if (open && inB.length) {
          const list = (arr) => (state.refsOnly ? arr.filter(cfg.isRef) : arr);
          const capLine = cfg.sleeps.slice(1).map(([, l, f]) => { const n = inB.filter(f).length; return n ? l + " ×" + n : ""; }).filter(Boolean).join(" · ");
          const medBy = cfg.order.filter((k) => groups[k].length).map((k) => G[k].short + " " + median(groups[k].map((p) => p.sl))).join(" · ");
          html += '<div class="bbx-lrow__panel"><p class="bbx-lrow__cap"><b>Sleeping capacity in this band:</b> ' + capLine + (medBy ? ' <span class="muted">· median sleeps by design: ' + medBy + "</span>" : "") + "</p>" +
            '<div class="bbx-lcols" style="--cols:' + cfg.order.length + '">' +
            cfg.order.map((k) => '<div class="bbx-lcol"><h5><span class="bbx-sq" style="--c:' + G[k].color + '"></span>' + G[k].label + " · " + groups[k].length + '</h5><div class="bbx-lcards">' + (list(groups[k]).map((p) => card(p, cfg)).join("") || '<p class="muted">None in this band' + (state.refsOnly && groups[k].length ? " (no document reference)" : "") + ".</p>") + "</div></div>").join("") +
            "</div>" + (cfg.rest && groups[cfg.rest].length ? '<div class="bbx-lcol bbx-lcol--un"><h5><span class="bbx-sq" style="--c:' + G[cfg.rest].color + '"></span>' + G[cfg.rest].label + " · " + groups[cfg.rest].length + '</h5><div class="bbx-lcards">' + list(groups[cfg.rest]).map((p) => card(p, cfg)).join("") + "</div></div>" : "") + "</div>";
        }
        html += "</div>";
      }
      rowsEl.innerHTML = html;
      sumEl.innerHTML = summary(pts);
      host.querySelector(".bbx-ladder__foot").innerHTML = pts.length + " of " + all.length + " " + cfg.noun + " shown: " + keys.map((k) => pts.filter((p) => cfg.groupOf(p) === k).length + " " + G[k].short.toLowerCase()).join(", ") + ". Click a band to see its homes; click a photo to enlarge it.";
    }
    host.addEventListener("click", (ev) => {
      const chip = ev.target.closest(".bbx-chip");
      if (chip) {
        const v = chip.dataset.v, k = chip.parentElement.dataset.k;
        if (k === "size" || k === "sleeps") {
          state[k] = v;
          chip.parentElement.querySelectorAll(".bbx-chip").forEach((c) => c.classList.toggle("is-on", c === chip));
        } else if (v === "refsOnly") {
          state.refsOnly = !state.refsOnly; chip.classList.toggle("is-on", state.refsOnly);
        } else if (v === "openAll") {
          const opening = state.open.size === 0;
          state.open = new Set(opening ? Array.from({ length: maxB - minB + 1 }, (_, i) => maxB - i) : []);
          chip.textContent = opening ? "Close all bands" : "Open all bands";
        }
        draw();
        return;
      }
      const head = ev.target.closest(".bbx-lrow__head");
      if (head && !head.disabled) {
        const b = +head.parentElement.dataset.b;
        if (state.open.has(b)) state.open.delete(b); else state.open.add(b);
        draw();
      }
    });
    // tooltip on unit squares
    const byId = {}; all.forEach((p) => (byId[p.id] = p));
    rowsEl.addEventListener("pointermove", (ev) => {
      const s = ev.target.closest(".bbx-sq[data-tip]");
      if (!s) { BBX.tip.hide(); return; }
      const p = byId[s.dataset.tip], lk = BB.look[p.id] || {};
      BBX.tip.show('<div class="bbx-tip__t">' + BBX.esc(BBX.displayName(p)) + "</div>" + '<div class="bbx-tip__r"><strong>' + BBX.money(p.rev) + "</strong> · " + p.br + " BR · " + p.ba + " BA · sleeps " + p.sl + "</div>" +
        '<div class="bbx-tip__r">' + G[cfg.groupOf(p)].label + (lk.finish ? " · " + FINISH[lk.finish].toLowerCase() : "") + "</div>" + '<div class="bbx-tip__r">' + BBX.esc(BBX.areaName(p.area)) + (p.hot ? " · " + BBX.esc(BBX.hotName(p.hot)) : "") + "</div>", ev);
    });
    rowsEl.addEventListener("pointerleave", () => BBX.tip.hide());
    host._open = (b) => { state.open.add(b); draw(); };
    draw();
  };
  // open a band of the ladder in the box a link points into
  BBX.ladderOpen = (b, box) => { const h = document.getElementById((box || "bb2") + "-ladder"); if (h && h._open) h._open(b); };
})();
