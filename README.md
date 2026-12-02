# Paradise Valley–Gardiner, MT (approved market) · Bozeman, Big Sky & Paradise Valley research

Static site (no build step), the same template as the Galveston and Island Park sites. Live: https://ifrahamstr.github.io/BozemanMarketAnalysis/ (repo `ifrahamSTR/BozemanMarketAnalysis`).

- `index.html`: the **approved acquisition market** (Paradise Valley–Gardiner, 2026-12-03) right under the hero, then Sections 2–6 of the original Bozeman / Big Sky / Paradise Valley study, kept as **broader-market reference**.
- `buybox.html`: **Buy Box 1, 3BR+ Whole House** (first iteration, 2026-12-03).
- `underwritten.html`: underwriting map and comp picker (Island Park / Flagstaff code, ported 2026-12-03) with sheets 121–124.

## The approved market (`../notebooks/pvg_market.py`)

Six non-overlapping subregion polygons along the Yellowstone River (US-89), not postal cities; every listing in the corridor sits in exactly one:

| Subregion | Status | Rule |
|---|---|---|
| Pine Creek & Pray | approved core | 45.37–45.56 N, both banks |
| Emigrant, Chico & Upper Valley | approved core | 45.37 N south to Yankee Jim Canyon (incl. Tom Miner Basin) |
| Gardiner Gateway | approved core | south of 45.165 N and east of −110.88 (Corwin Springs, Jardine, Gardiner) |
| Hoppers & Bozeman Pass | comparable | I-90 west of Livingston, east of the Bozeman Pass divide (−110.81) |
| North Valley & Livingston rural | comparable | rural land around Livingston north of 45.56 N |
| Livingston town | excluded | TIGER city limits ∪ 3 km of downtown |

Everything outside the corridor envelope keeps its Ward area (Bozeman, Belgrade & Manhattan, Big Sky & Gallatin Canyon) as reference. "Hooper" was read as OpenStreetMap's hamlet of **Hoppers** (45.666, −110.718).

- **Seasonal supplement:** the workbook's review-history test drops seasonal listings for missing months (most of Gardiner). `pvg_market.load_seasonal()` brings back Base_Table entire homes marked Not Good Data with ≥12 months of history and ≥2 high-season reviews. They are shown beside the cleaned figures (toggles, separate columns), never mixed into the base statistics.
- **Zoning:** Park County's ParkCountyZoning_2025 layer (`../research/pvg/zoning_districts.geojson`). PVZD and O'Rea Creek are "strict" (their use lists leave out whole-home nightly rental; our reading, not a county ruling); the US-89 corridor district is signs only.
- **Distances:** km to Yellowstone's North Entrance and to the Yellowstone River (OSM centreline, `../notebooks/pvg_river_osm.json`).

## Buy Box page (`buybox.html`)

Rebuild:
1. `python scripts/build_underwritten.py` (if sheets or listings changed).
2. `python scripts/build_buybox.py` (str env) → `js/buybox_data.js`, `assets/buybox/ladder/` (640 px covers), `assets/buybox/amen/` (800 px comp and amenity photos).
3. `/Users/ifraham/anaconda3/envs/DLEx/bin/python -I ../research/pvg/make_buybox_docx.py` → `../BuyBox-Paradise Valley-Gardiner.docx` (every figure read from `buybox_data.js`).
4. `python scripts/docx_to_html.py` renders it between the `BUYBOX-DOC` markers and copies it to `assets/buybox/` for download.

Research inputs (`../research/pvg/`, not published): `bb_set.json` (the 54 3BR+ homes in the core + comparable subregions: 25 + 4 cleaned, 22 + 3 seasonal), `fetch_photos.py` (listing pages, first 8 photos, contact sheets), `look_raw.py` → `look.json` (style and finish judged by eye: M modern, R timber-and-stone lodge, L log, B barn/farmhouse, H ordinary house; finish D/S/U/P), `fetch_reviews.js` → `reviews/` and `reviews_summary.json` (1,245 recent reviews; only aggregate shares are published), `fin.json` (the four sheets solved with `uw-math.js`), `regulatory_checks.json` (zoning, parcels, Gardiner tax).

Page JS: `js/buybox/bb-core.js` (helpers the reused ladder needs), `js/buybox/bb-ladder.js` (Island Park's ladder + `skipEmptyAbove`), `js/buybox/bb-pvg.js` (everything else). CSS: Island Park's `buybox.css` plus `css/pvg.css`.

Findings (2026-12-03):
- Core 3BR+ (cleaned, n = 25): median $105k, middle half $77–151k; 3BR $92k vs 2BR $57k; 4BR $188k (n = 6). With the seasonal homes (n = 47) the median is still $105k.
- Within the valley, revenue does not vary with distance to Yellowstone (r = 0.05): one market, one comp pool.
- Design: luxury new builds $151k (9), ordinary houses with updated interiors $121k (7, all 3BR, equal to luxury at 3BR), ordinary standard / dated $90k (31). Finish moves revenue (dated $77k → designer $228k); log vs ordinary house does not.
- Hot tub: 13 of 25 have one, $151k vs $75k without. Sleeps 9–10 $137k vs up to 6 $77k; 3+ baths $137k+.
- Hotspots (DBSCAN 4 km / 3 homes on top-quarter homes, hull + 0.8 km, inside median ≥ 1.10× segment and ≥ 40% top quarter): Pray & East River bench (10 homes, 1.80×, $135k) and Emigrant west bench (6, 1.72×, $115k). All four targets sit in or next to them.
- Gardiner Gateway has only 2 cleaned 3BR+ homes; the statewide discovery data has 19 at a $87k median revenue potential.
- Sheet economics (10% down, 7.50%, $210–260k setup): break-even revenue ≈ $27.8k + 9.4% of price, 5% CoC ≈ $41k + 9.9% of price. Preliminary price range $550–800k.

## Underwriting (`underwritten.html`, ported from Island Park 2026-12-03)

`scripts/build_underwritten.py` imports `../notebooks/uw_market.py` as `mc`: the Island Park market_common API built on this workbook and `pvg_market`.
- **area** = subregion (or reference Ward area); **zone** (what Match by location keeps to) = comp pool: the three core subregions are ONE pool ranked nearest first, every other area its own pool, so Bozeman, Big Sky and Livingston-town comps never reach a valley target; **setting / loc** = market status (Approved core / Comparable / Outside); beachKm = km to the North Entrance; snowKm = km to the river.
- **No default revenue floor.** The old $90k floor kept 17 of the 25 core 3BR+ homes and selected comps on the outcome; set one in the page if wanted.
- Sheets: Google Sheet "Livingston Bozeman Big Sky Underwriting Iqbal" tabs 121–124, downloaded as CSV on 2026-12-03 (unchanged) into `underwriting/source_csv/`; the original xlsx and every tab are kept in `../underwriting_source/2026-12-03/`. The sheets' own comp sets are used, never replaced.
- 29 Cascade Ln needs the pin in `data/geocode_overrides.json` (the Census geocoder matches it only as Livingston, MT 59047).
- Storage keys stay `bozemanUW.*`.
- Inherited, not yet validated for Park County: the standard setup lines (Galveston 101), the OPEX size defaults (Blue Ridge tables set for Flagstaff), the blank template (Island Park 112).
- Tests: `node tests/test_underwritten.mjs` (78 checks, run by the build); `NODE_PATH=<playwright-core node_modules> PORT=<port> node tests/test_underwritten_browser.mjs` against a local `python3 -m http.server` (browser smoke test).

### Sheet checks (flagged, not changed)
- Main_Sheet lists 123 = 40 Obsidian Rd ($975k) and 124 = 10 Sapphire Ln ($950k); the tabs' Zillow links say the opposite (prices follow the tab numbers).
- All four sheets carry the same lot, 226,947 sqft; cadastral parcels are 2.5–4.1 acres. 123 and 124 share 4 / 2 and 1,940 sqft.
- Main_Sheet's rate filter says 7.25%; the tabs use 7.50%.
- "Big Houses Comp" holds three Island Park lodges.
- The amortization block's Total Paydown column runs $7–9 ahead, as on every UW sheet.

## Original study (Sections 2–6, 2026-10-14)

- Listings: `../Bozeman Big Sky Paradise Valley - MT - Greater Area.xlsx` (snapshot 2026-10-14) → Cleaned_Data entire homes, 419 of 446.
- Reused from the Montana STR Revenue Discovery site (`Tools/STRClusterDiscovery/Montana/webpage`): Section 6 regulations (verified 2026-09-18) and the statewide comparison. Section 6's Park County block now also carries the 2026-12-03 zoning findings.
- Location model (`../notebooks/market_common.py`): distance to the nearest town or resort centre (<3 / 3–15 / 15+ km) and six Ward areas.
- Pipeline: `python ../notebooks/build_overview_notebook.py`, execute the notebook with `--ExecutePreprocessor.kernel_name=str`, then `python scripts/generate_webpage_data.py`.
