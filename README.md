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

## Buy Box page (`buybox.html`, second iteration 2026-12-03)

One evidence-set control (approved core / + comparable areas; cleaned + seasonal / cleaned only / seasonal only) drives every count, chart, the ladder, the amenity table and the map. Sections: hero spec card, the document (Island Park format), 1 market (strip chart of every 3BR+ home with the sheets' cases, size and capacity tables), 2 design (factor panel with regression badges, reference homes by design class, bottom-quarter contrast, buy / fix / add), 3 revenue ladder ($10k bands; bedroom, sleeps, design, hot tub and view filters; CSV export for comp sets), 4 amenities (ordinary homes only, sheet costs, installation photos tagged ordinary / upgraded), 5 location (map, subregion table, tested location factors), 6 guests, 7 underwriting and price (cash breakdown, comp-set review, what each price needs on booked revenue, sheet flags), 8 risks, 9 review notes.

Rebuild:
1. `python scripts/build_underwritten.py` (if sheets or listings changed).
2. Research inputs (only when re-running the review): `../research/pvg/enrich_site.py` (cadastral parcel, parcels within 400 m, USGS elevation above the river, bank, Base_Table booked revenue → `site.json`) and `../research/pvg/reassess.py` (tests → `reassess.json`), both with the str env.
3. `python scripts/build_buybox.py` (str env) → `js/buybox_data.js`, `assets/buybox/ladder/`, `assets/buybox/amen/`.
4. `/Users/ifraham/anaconda3/envs/DLEx/bin/python -I ../research/pvg/make_buybox_docx.py` → `../BuyBox-Paradise Valley-Gardiner.docx`, written into the Island Park document (`../../Island Park - Idaho/BuyBox-Island Park.docx`) as template: same table, categories, shading and Ex. 1–3 link columns.
5. `python scripts/docx_to_html.py` renders it between the `BUYBOX-DOC` markers and copies it to `assets/buybox/`.

Research inputs (`../research/pvg/`, not published): `bb_set.json` (54 3BR+ homes before deduplication), `look_blind.json` (architecture, finish, build level, view 0–3, view from, deck, setting, achievable; rated by a separate pass from `sheets_blind/` contact sheets that carry no revenue), `look.json` (first-pass labels, made on sheets that showed revenue; kept for comparison only), `site.json`, `reassess.json`, `reviews/` and `reviews_summary.json`, `fin.json`, `regulatory_checks.json`. Page JS: `js/buybox/bb-pvg.js` only; CSS: `buybox.css` (Island Park) + `css/pvg.css`.

Findings (second review, 2026-12-03; core, cleaned + seasonal, 46 homes after removing two duplicate listings):
- Seasonal listings book 86% of modelled revenue vs 88% for cleaned homes and add nothing in the regression: now in the default evidence set.
- Core 3BR+ median $103k (middle half $77–142k); booked revenue runs 87% of modelled.
- Ordinary (achievable) homes: with a listed hot tub $122k median (13), without $83k (25). Regression (52 homes, R² 0.53): hot tub +32% (clear), clear view +22% (likely), custom luxury build +44%, finish +13% a step (uncertain); architecture, bench height, parcel size and the host's view tag show nothing.
- Revenue hotspots dropped: the DBSCAN rule finds a qualifying hotspot in 92% of random shuffles.
- Gardiner: same revenue level (discovery data), 79% of reviews June–September vs 56–58% in the valley.
- Sheets: break-even ≈ $27.8k + 9.4% of price (does not depend on the setup budget); a $105–120k house breaks even up to $675–814k on booked revenue, $820–979k on modelled. Like-for-like comps (ordinary 3–4BR, 2–3 BA, sleeps 8–12): 18 homes, median $91k.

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
- 121, 123 and 124 carry the same 12 comps (5 luxury builds, incl. Eagles Wings $403k); 122's include a Big Sky listing and three 1–2BR homes.
- 122's property tax is 0.29% of price; the other three 0.66%.
- Every setup budget carries $50k Misc + $25k design/PM + $18,250 install/staging.
- "Big Houses Comp" holds three Island Park lodges.
- The amortization block's Total Paydown column runs $7–9 ahead, as on every UW sheet.

## Original study (Sections 2–6, 2026-10-14)

- Listings: `../Bozeman Big Sky Paradise Valley - MT - Greater Area.xlsx` (snapshot 2026-10-14) → Cleaned_Data entire homes, 419 of 446.
- Reused from the Montana STR Revenue Discovery site (`Tools/STRClusterDiscovery/Montana/webpage`): Section 6 regulations (verified 2026-09-18) and the statewide comparison. Section 6's Park County block now also carries the 2026-12-03 zoning findings.
- Location model (`../notebooks/market_common.py`): distance to the nearest town or resort centre (<3 / 3–15 / 15+ km) and six Ward areas.
- Pipeline: `python ../notebooks/build_overview_notebook.py`, execute the notebook with `--ExecutePreprocessor.kernel_name=str`, then `python scripts/generate_webpage_data.py`.
