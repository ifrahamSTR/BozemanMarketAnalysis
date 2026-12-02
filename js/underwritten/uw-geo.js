/**
 * Location rules for underwritten.html (Paradise Valley–Gardiner, MT on the Bozeman site), the same
 * as the Python pipeline (../notebooks/pvg_market.py, uw_market.py and scripts/build_underwritten.py):
 *  - area: the approved-market subregion polygon holding the point (data/geo.json subregions,
 *    even-odd on [lat, lng] rings); outside the corridor, the nearest reference listing's Ward area
 *    (Bozeman, Belgrade & Manhattan, Big Sky & Gallatin Canyon);
 *  - zone (what Match by location keeps to): the area's comp pool. The three approved core
 *    subregions share one pool; every other area is its own;
 *  - setting ("waterfront" key in the shared code): market status, Core / Comparable / Outside,
 *    from the area; a status chosen on the card wins;
 *  - km to Yellowstone's North Entrance (haversine; kept in the field the shared code calls beachKm);
 *  - km to the Yellowstone River: the nearest vertex of the densified OpenStreetMap line on the
 *    market_common km grid (cos 45.5; kept in the field called snowKm);
 *  - zoning: the Park County zoning district(s) holding the point (data/geo.json zoning);
 *  - Zillow address from the URL slug.
 * Runs in the browser (window.UWGeo) and in Node; tests/test_underwritten.mjs checks it
 * against the build on every point of tests/fixtures/place_check.json.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.UWGeo = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const COS = Math.cos((45.5 * Math.PI) / 180);
  const xy = (lat, lng) => [lat * 111, lng * 111 * COS];  // market_common.coords_km / uw_market._xy
  const CITIES = ["Livingston", "Emigrant", "Pray", "Gardiner", "Bozeman", "Big Sky", "Belgrade", "Gallatin Gateway", "Manhattan", "Corwin Springs", "Jardine"];
  const CORE = "Approved core", COMP = "Comparable", OUT = "Outside the approved market";
  const WATERFRONT_LOC = { Core: CORE, Comparable: COMP, Outside: OUT };
  const LOC_KEY = { [CORE]: "Core", [COMP]: "Comparable", [OUT]: "Outside" };
  const LOC_OF = { core: CORE, comparable: COMP, excluded: OUT, outside: OUT };

  let anchor = null, river = [], subs = [], zon = [], pools = {}, status = {}, refPts = null;
  function init(geo, listings) {
    anchor = geo.anchor;
    river = [].concat(...geo.lakes[0].rings).map((p) => xy(p[0], p[1]));
    subs = geo.subregions.map((s) => ({ key: s.key, rings: s.rings }));
    zon = (geo.zoning || []).map((z) => ({ name: z.name, strict: z.strict, rings: z.rings }));
    pools = geo.pools; status = geo.status;
    const keys = new Set(subs.map((s) => s.key));
    refPts = listings.filter((l) => !keys.has(l.area)).map((l) => ({ xy: xy(l.lat, l.lng), area: l.area }));
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const rad = Math.PI / 180;
    const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(a));
  }
  const entranceKm = (lat, lng) => haversineKm(lat, lng, anchor.lat, anchor.lng);
  function riverKm(lat, lng) {
    const [x, y] = xy(lat, lng);
    let best = Infinity;
    for (const q of river) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < best) best = d; }
    return Math.sqrt(best);
  }
  // Even-odd point in polygon on [lat, lng] rings.
  function inRing(lat, lng, r) {
    let inside = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const a = r[i][0], b = r[i][1], c = r[j][0], d = r[j][1];
      if ((a > lat) !== (c > lat) && lng < ((d - b) * (lat - a)) / (c - a + 1e-300) + b) inside = !inside;
    }
    return inside;
  }
  // Even-odd across all of a feature's rings (outer parts and holes alike), as the Python polygons.
  const inAny = (lat, lng, rings) => rings.reduce((n, r) => n + (inRing(lat, lng, r) ? 1 : 0), 0) % 2 === 1;

  function areaOf(lat, lng) {
    const s = subs.find((x) => inAny(lat, lng, x.rings));
    if (s) return s.key;
    const [x, y] = xy(lat, lng);
    let best = null, bestD = Infinity;
    refPts.forEach((p) => {
      const d = (p.xy[0] - x) ** 2 + (p.xy[1] - y) ** 2;
      if (d < bestD) { bestD = d; best = p.area; }
    });
    return best;
  }
  function zoningOf(lat, lng) {
    const hits = zon.filter((z) => inAny(lat, lng, z.rings));
    const names = [...new Map(hits.map((z) => [z.name, z])).values()].sort((a, b) => (b.strict - a.strict) || (a.name < b.name ? -1 : 1));
    return { name: names.length ? names.map((z) => z.name).join("; ") : null, strict: names.some((z) => z.strict) };
  }

  /** waterfront (= status key): "Core" | "Comparable" | "Outside" | null (null = from the area). */
  function classify(lat, lng, notesText, waterfront) {
    const km = entranceKm(lat, lng), area = areaOf(lat, lng), z = zoningOf(lat, lng);
    const auto = LOC_OF[status[area]] || OUT;
    const loc = waterfront && WATERFRONT_LOC[waterfront] ? WATERFRONT_LOC[waterfront] : auto;
    return { beachKm: Math.round(km * 1000) / 1000, snowKm: Math.round(riverKm(lat, lng) * 100) / 100, lake: "Yellowstone River", hot: null, inCity: false,
      area, town: false, zone: pools[area], loc, waterfrontDefault: LOC_KEY[auto], zoning: z.name, zoningStrict: z.strict };
  }

  // Great-circle miles, for the nearest-comp list.
  const miles = (lat1, lng1, lat2, lng2) => haversineKm(lat1, lng1, lat2, lng2) / 1.609344;

  function zillowAddress(url) {
    let path = "";
    try { path = new URL(url).pathname; } catch (e) { return null; }
    const m = path.match(/\/homedetails\/([^/]+)\/(\d+)_zpid/);
    if (!m) return null;
    let tok = m[1].split("-");
    let state = "MT", zip = null;
    if (tok.length >= 4 && /^[A-Z]{2}$/.test(tok[tok.length - 2]) && /^\d{5}$/.test(tok[tok.length - 1])) {
      state = tok[tok.length - 2]; zip = tok[tok.length - 1]; tok = tok.slice(0, -2);
    }
    let city = null;
    for (const c of CITIES) {
      const ct = c.split(" ");
      if (tok.slice(-ct.length).map((t) => t.toLowerCase()).join(" ") === c.toLowerCase()) { city = c; tok = tok.slice(0, -ct.length); break; }
    }
    if (!city && tok.length > 1) { city = tok[tok.length - 1]; tok = tok.slice(0, -1); }
    const st = [];
    tok.forEach((t) => { if (st.length && t === "2" && st[st.length - 1] === "1") st[st.length - 1] = "1/2"; else st.push(t); });
    const street = st.join(" ");
    return { zpid: m[2], street, city, state, zip, address: street + ", " + city + ", " + state + (zip ? " " + zip : "") };
  }

  function zillowKey(url) {
    try {
      const u = new URL(url);
      return (u.host.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "")).toLowerCase();
    } catch (e) { return null; }
  }

  const inCity = () => false;
  const hotOf = () => null;
  return { xy, init, beachKm: entranceKm, entranceKm, snowKm: riverKm, riverKm, lakeKm: (lat, lng) => ({ km: riverKm(lat, lng), lake: "Yellowstone River" }), hotOf, inCity, areaOf, zoningOf, classify, miles, zillowAddress, zillowKey, WATERFRONT_LOC };
});
