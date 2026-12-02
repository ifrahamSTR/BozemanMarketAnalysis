"""Build js/buybox_data.js (window.BB) for buybox.html: the Paradise Valley–Gardiner 3BR+ whole-house
buy box (2026-12-03). Run with the str env:  python scripts/build_buybox.py

Inputs
  ../notebooks/pvg_market.py          subregions, seasonal supplement, river / entrance distances, zoning
  ../research/pvg/bb_set.json         the 54 3BR+ homes in the core + comparable subregions (25+4 cleaned, 22+3 seasonal)
  ../research/pvg/look.json           style / finish judged by eye from the first 8 Airbnb photos (look_raw.py)
  ../research/pvg/thumbs/<id>/page.json   photo lists from each listing page (fetch_photos.py)
  ../research/pvg/reviews_summary.json    theme shares of the 24 most recent reviews per home (only aggregates published)
  ../research/pvg/fin.json            the four sheets solved with the page's own math (uw-math.js): break-even, 5% / 8% / 10% CoC revenue
  ../research/pvg/regulatory_checks.json  zoning / parcel checks (2026-12-03)
  data/underwritten.json, data/geo.json   from scripts/build_underwritten.py
Outputs
  js/buybox_data.js, assets/buybox/ladder/<id>.jpg (640 px covers), assets/buybox/amen/<id>_<k>.jpg (800 px)
"""
import io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image
from scipy.spatial import ConvexHull
from sklearn.cluster import DBSCAN
from matplotlib.path import Path as MPath

ROOT = Path(__file__).resolve().parent.parent
NB = ROOT.parent / "notebooks"
RS = ROOT.parent / "research" / "pvg"
sys.path.insert(0, str(NB))
import market_common as mc  # noqa: E402
import pvg_market as pm  # noqa: E402

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
r0 = lambda x: None if x is None or (isinstance(x, float) and np.isnan(x)) else int(round(float(x)))
r2 = lambda x, n=2: None if x is None or (isinstance(x, float) and np.isnan(x)) else round(float(x), n)

df = pm.load_market()
se = pm.load_seasonal()
size_med = df.groupby("size")["Revenue Potential"].median()
se["size"] = se["Bedrooms"].apply(mc.size_bucket)
se["idx"] = se["Revenue Potential"] / se["size"].map(size_med)
KEEP = pm.CORE + pm.COMPARABLE
SET = json.loads((RS / "bb_set.json").read_text())
LOOK = json.loads((RS / "look.json").read_text())
REV = json.loads((RS / "reviews_summary.json").read_text())
FIN = json.loads((RS / "fin.json").read_text())
REG = json.loads((RS / "regulatory_checks.json").read_text())
UWJ = json.loads((ROOT / "data" / "underwritten.json").read_text())
GEO = json.loads((ROOT / "data" / "geo.json").read_text())

# ---------------------------------------------------------------- 1. market by subregion
def q(s, p):
    return r0(s.quantile(p)) if len(s) else None


sub = []
for k, *_ in pm.SUBREGIONS:
    d = df[df["sr"] == k]
    d3 = d[d["Bedrooms"] >= 3]
    s3 = se[(se["sr"] == k) & (se["Bedrooms"] >= 3)]
    sub.append({"key": k, "name": pm.SR[k]["name"], "status": pm.SR[k]["status"], "sub": pm.SR[k]["sub"], "color": pm.SR[k]["color"],
                "n": len(d), "med": r0(d["Revenue Potential"].median()), "idx": r2(d["idx"].median()),
                "n3": len(d3), "med3": r0(d3["Revenue Potential"].median()) if len(d3) else None, "p25_3": q(d3["Revenue Potential"], .25), "p75_3": q(d3["Revenue Potential"], .75),
                "idx3": r2(d3["idx"].median()) if len(d3) else None, "seas": int((se["sr"] == k).sum()), "seas3": len(s3), "seasMed3": r0(s3["Revenue Potential"].median()) if len(s3) else None,
                "tub3": r2(d3["HAS_hot_tub"].mean()) if len(d3) else None})
ref = []
outside = df[df["sr"].isna()].copy()
outside["Area"] = outside["Area"].replace({"Livingston": "Bozeman"})
for a in ["Bozeman", "Belgrade & Manhattan", "Big Sky & Gallatin Canyon"]:
    d = outside[outside["Area"] == a]
    d3 = d[d["Bedrooms"] >= 3]
    ref.append({"name": a, "n": len(d), "med": r0(d["Revenue Potential"].median()), "idx": r2(d["idx"].median()), "n3": len(d3), "med3": r0(d3["Revenue Potential"].median()), "idx3": r2(d3["idx"].median())})

# Gardiner sample check against the statewide discovery data (Montana STR Revenue Discovery, Snowflake 2026-09)
disc = pd.DataFrame(json.loads(Path("/Users/ifraham/Work/STRWork/Tools/STRClusterDiscovery/Montana/webpage/data/listings.json").read_text())["listings"])
disc = disc[disc["region"] == "paradise-valley-yellowstone-north"].copy()
disc["sr"] = [pm.assign(a, b) for a, b in zip(disc["lat"], disc["lng"])]
discx = []
for k in pm.CORE:
    g = disc[(disc["sr"] == k) & (disc["bd"] >= 3)]
    discx.append({"key": k, "n3": len(g), "medP": r0(g["revP"].median()), "medA": r0(g["revA"].median()), "all": int((disc["sr"] == k).sum())})

# ---------------------------------------------------------------- 2. the 3BR+ segment
core = df[df["sr"].isin(pm.CORE)]
c3 = core[core["Bedrooms"] >= 3].copy()
c12 = core[core["Bedrooms"].between(1, 2)]
s3 = se[se["sr"].isin(pm.CORE) & (se["Bedrooms"] >= 3)]
both = pd.concat([c3["Revenue Potential"], s3["Revenue Potential"]])
seg = {
    "n": len(c3), "med": r0(c3["Revenue Potential"].median()), "p25": q(c3["Revenue Potential"], .25), "p75": q(c3["Revenue Potential"], .75), "p90": q(c3["Revenue Potential"], .9),
    "adr": r0(c3["ADR"].median()), "occ": r2(c3["Occupancy"].median() * 100, 1), "rating": r2(c3["Ratings"].median()), "idx": r2(c3["idx"].median()),
    "nAll": len(core), "medAll": r0(core["Revenue Potential"].median()), "n12": len(c12), "med12": r0(c12["Revenue Potential"].median()),
    "nSeas": len(s3), "nBoth": len(both), "medBoth": r0(both.median()), "p25Both": q(both, .25), "p75Both": q(both, .75),
    "ge90": int((c3["Revenue Potential"] >= 90000).sum()), "ge100": int((c3["Revenue Potential"] >= 100000).sum()),
    "kids": r2(c3["pct_stayed_with_kids"].median(), 0), "group": r2(c3["pct_group_trip"].median(), 0), "pet": r2(c3["pct_stayed_with_a_pet"].median(), 0),
}
byBr = []
for lab, m in [("1BR", core["Bedrooms"] <= 1), ("2BR", core["Bedrooms"] == 2), ("3BR", core["Bedrooms"] == 3), ("4BR", core["Bedrooms"] == 4), ("5BR+", core["Bedrooms"] >= 5)]:
    d = core[m]
    byBr.append({"label": lab, "n": len(d), "med": r0(d["Revenue Potential"].median()), "p25": q(d["Revenue Potential"], .25), "p75": q(d["Revenue Potential"], .75),
                 "sleeps": r0(d["Sleeps"].median()), "baths": r2(d["Baths"].median(), 1), "adr": r0(d["ADR"].median()), "occ": r2(d["Occupancy"].median() * 100, 1)})
def bands(col, edges, labels, d=c3):
    out = []
    for (lo, hi), lab in zip(zip(edges, edges[1:]), labels):
        g = d[(d[col] > lo) & (d[col] <= hi)]
        out.append({"label": lab, "n": len(g), "med": r0(g["Revenue Potential"].median()) if len(g) else None})
    return out
bySleeps = bands("Sleeps", [0, 6, 8, 10, 99], ["Sleeps up to 6", "7–8", "9–10", "11+"])
byBaths = bands("Baths", [0, 2, 2.5, 99], ["2 baths or fewer", "2.5", "3+"])
byRiver = bands("river_km", [-1, 0.3, 1, 3, 99], ["Under 0.3 km (river lots)", "0.3–1 km", "1–3 km", "3 km+"])
AMEN = [("hot_tub", "HAS_hot_tub", "Hot tub"), ("sauna", "HAS_sauna", "Sauna"), ("game_room", "HAS_game_room", "Game room"), ("fire_pit", "HAS_fire_pit", "Fire pit"),
        ("outdoor_dining_area", "HAS_outdoor_dining_area", "Outdoor dining"), ("waterfront", "HAS_waterfront", "Waterfront (river)"), ("crib", "HAS_crib", "Crib")]
amen = []
for key, col, lab in AMEN:
    w, wo = c3[c3[col] == 1], c3[c3[col] != 1]
    amen.append({"key": key, "label": lab, "n": len(w), "nWo": len(wo), "med": r0(w["Revenue Potential"].median()) if len(w) else None,
                 "medWo": r0(wo["Revenue Potential"].median()) if len(wo) else None, "idx": r2(w["idx"].median()) if len(w) else None, "idxWo": r2(wo["idx"].median()) if len(wo) else None})

# ---------------------------------------------------------------- 3. the 54 homes (ladder, map, design)
allc = pd.concat([df[df["sr"].isin(KEEP) & (df["Bedrooms"] >= 3)].assign(src="cleaned"), se[se["sr"].isin(KEEP) & (se["Bedrooms"] >= 3)].assign(src="seasonal")])
allc["rid"] = allc["Listing URL"].astype(str).str.extract(r"rooms/(\d+)")[0]
assert set(allc["rid"]) == {x["id"] for x in SET} and len(allc) == 54, len(allc)
q75 = allc["idx"].quantile(0.75)
FLAGS = [("hot_tub", "HAS_hot_tub"), ("sauna", "HAS_sauna"), ("game_room", "HAS_game_room"), ("fire_pit", "HAS_fire_pit"), ("waterfront", "HAS_waterfront"),
         ("outdoor_dining_area", "HAS_outdoor_dining_area"), ("pool_table", "HAS_pool_table")]
FIN_MAP = {"P": "updated", "U": "updated", "S": "standard", "D": "dated"}
def group(lk):
    if lk["s"] in ("M", "R"):
        return "lux"
    return "upd" if lk["f"] in ("P", "U") else "ord"


# hotspots (3BR+, Island Park's rule adapted): DBSCAN 4 km / 3 homes on the top-quarter homes for their size;
# outline = hull pushed out 0.8 km; counts when the homes inside have a median >= 1.10x the segment's and >= 40% top-quarter.
top = allc[allc["idx"] >= q75]
X = np.c_[top["Lat"] * 111, top["Long"] * 111 * np.cos(np.radians(45.5))]
lab = DBSCAN(eps=4.0, min_samples=3).fit_predict(X)
HOT, segIdx = [], allc["idx"].median()
for c in sorted(set(lab) - {-1}):
    t = top[lab == c]
    pts = t[["Lat", "Long"]].to_numpy()
    h = pts[ConvexHull(pts).vertices]
    cen, kk = h.mean(0), np.array([111.0, 111 * np.cos(np.radians(45.5))])
    hb = np.array([p + (p - cen) * kk / (np.linalg.norm((p - cen) * kk) + 1e-9) * 0.8 / kk for p in h])
    ins = allc[MPath(hb).contains_points(allc[["Lat", "Long"]].to_numpy())]
    ok = ins["idx"].median() >= 1.10 * segIdx and (ins["idx"] >= q75).mean() >= 0.4
    if ok:
        nm = "Pray & East River bench" if cen[1] > -110.75 else "Emigrant west bench"
        HOT.append({"id": "h" + str(c), "name": nm, "n": len(ins), "medIdx": r2(ins["idx"].median()), "medRev": r0(ins["Revenue Potential"].median()),
                    "top": r2((ins["idx"] >= q75).mean()), "hull": [[r2(a, 5), r2(b, 5)] for a, b in hb], "ids": sorted(ins["rid"].tolist())})
HOT_OF = {i: h["id"] for h in HOT for i in h["ids"]}

def perf(v):
    return "top" if v >= q75 else "mid" if v >= allc["idx"].quantile(0.25) else "low"

pts = []
for _, r in allc.iterrows():
    lk = LOOK[r["rid"]]
    pts.append({"id": r["rid"], "t": str(r["Listing_Title"]), "rev": r0(r["Revenue Potential"]), "br": int(r["Bedrooms"]), "ba": r2(r["Baths"], 1), "sl": int(r["Sleeps"]),
                "adr": r0(r["ADR"]), "occ": r2(r["Occupancy"] * 100, 0), "vs": r2(r["idx"]), "perf": perf(r["idx"]), "area": r["sr"], "src": r["src"],
                "lat": r2(r["Lat"], 5), "lng": r2(r["Long"], 5), "riverKm": r2(r["river_km"], 1), "yneKm": r0(r["yne_km"]),
                "f": [k for k, c in FLAGS if r.get(c, 0) == 1], "style": lk["s"], "fin": lk["f"], "grp": group(lk), "hot": HOT_OF.get(r["rid"]),
                "zoning": r["zoning"] or None, "strict": bool(r["zoning_strict"])})
pts.sort(key=lambda p: -p["rev"])

# design groups (core only, cleaned and with seasonal)
def grp_stats(d):
    out = {}
    for g in ("lux", "upd", "ord"):
        x = [p["rev"] for p in d if p["grp"] == g]
        out[g] = {"n": len(x), "med": r0(np.median(x)) if x else None, "ge100": sum(v >= 100000 for v in x)}
    return out
corePts = [p for p in pts if p["area"] in pm.CORE]
design = {"clean": grp_stats([p for p in corePts if p["src"] == "cleaned"]), "all": grp_stats(corePts),
          "byBr": {b: grp_stats([p for p in corePts if (p["br"] if p["br"] < 5 else 5) == b]) for b in (3, 4, 5)},
          "finish": {f: {"n": sum(p["fin"] == f for p in corePts), "med": r0(np.median([p["rev"] for p in corePts if p["fin"] == f])) if any(p["fin"] == f for p in corePts) else None} for f in ("D", "S", "U", "P")},
          "style": {s: {"n": sum(p["style"] == s for p in corePts), "med": r0(np.median([p["rev"] for p in corePts if p["style"] == s]))} for s in ("H", "L", "B", "M", "R")}}

# ---------------------------------------------------------------- 4. photos
LAD, AMD = ROOT / "assets" / "buybox" / "ladder", ROOT / "assets" / "buybox" / "amen"
LAD.mkdir(parents=True, exist_ok=True); AMD.mkdir(parents=True, exist_ok=True)
CACHE = RS / "photos"; CACHE.mkdir(exist_ok=True)
IDX = {x["id"]: n for n, x in enumerate(SET)}
BYN = {n: x["id"] for n, x in enumerate(SET)}
def photo_url(lid, k):
    return json.loads((RS / "thumbs" / lid / "page.json").read_text())["photos"][k]

def fetch(job):
    lid, k, w, dest = job
    if dest.exists():
        return None
    c = CACHE / f"{lid}_{k}_{w}.jpg"
    try:
        if not c.exists():
            c.write_bytes(urllib.request.urlopen(urllib.request.Request(photo_url(lid, k) + f"?im_w={1200 if w > 640 else 720}", headers={"User-Agent": UA}), timeout=40).read())
        im = Image.open(c).convert("RGB")
        im.thumbnail((w, w))
        im.save(dest, quality=80, optimize=True)
    except Exception as e:
        return f"{lid}/{k}: {e}"

# design comps (n = sheet number in sheets/s0x.jpg -> listing id), photo indexes checked on the contact sheets
COMPS = {
    "lux": [(0, [0, 2, 3]), (1, [0, 2, 4]), (53, [1, 2, 4]), (7, [0, 5, 6])],
    "upd": [(4, [0, 1, 7]), (11, [1, 0, 6]), (46, [1, 5, 7]), (14, [2, 0, 4]), (45, [1, 0, 7]), (16, [1, 3, 0])],
    "ord": [(3, [1, 0, 3]), (10, [2, 1, 6]), (34, [1, 0, 2]), (15, [0, 1, 4]), (47, [0, 4, 2]), (17, [0, 1, 2])],
}
LIB = [
    {"key": "view", "title": "Mountain-view deck or covered porch", "verdict": "essential", "kind": "buy",
     "why": "Views are the most-mentioned thing in reviews (43%). A deck or porch facing the Absarokas or Gallatins is structural: it comes with the lot and the house, not the budget.",
     "shots": [(3, 1, "Ordinary house, Corwin Springs: a plain deck with Adirondack chairs facing the river and peaks ($192k)"), (11, 0, "Covered deck above the river, ordinary single-storey house ($121k)"),
               (21, 5, "Covered porch on a barn-style cabin ($74k)"), (33, 2, "Wraparound farmhouse porch near Chico ($111k, seasonal)")]},
    {"key": "hot_tub", "title": "Hot tub with the view", "verdict": "essential", "kind": "add",
     "why": "13 of the 25 core 3BR+ homes list one; they earn a median $151k vs $75k without (1.79× vs 1.12× size-typical). Addable for about $17k (the sheets' own line).",
     "shots": [(4, 1, "Hot tub on the deck edge, Emigrant west bench ($189k)"), (14, 0, "Winter hot tub facing Emigrant Peak ($105k)"), (10, 1, "Hot tub on a deck, ordinary 1990s house ($137k)"),
               (34, 0, "Covered hot tub on an ordinary Gardiner house ($110k, seasonal)")]},
    {"key": "sauna", "title": "Barrel or cedar sauna", "verdict": "add", "kind": "add",
     "why": "Five core 3BR+ homes list a sauna (median $144k); it is a differentiator on top of the hot tub, budgeted at about $25k in the sheets.",
     "shots": [(4, 2, "Barrel sauna with a view window ($189k)"), (6, 4, "Indoor cedar sauna, Hoppers ($164k)")]},
    {"key": "fire_pit", "title": "Fire-pit circle", "verdict": "add", "kind": "add",
     "why": "13 of 25 list a fire pit (median $137k vs $91k without). Cheap ($9k in the sheets) and photographs well at dusk.",
     "shots": [(8, 5, "Stone fire-pit circle on open range ($144k)"), (19, 3, "Creekside fire pit with Adirondack chairs ($84k)"), (38, 2, "Fire pit at night, ordinary house ($72k, seasonal)")]},
    {"key": "game_room", "title": "Game room or bunk space for groups", "verdict": "add", "kind": "fix",
     "why": "Four core 3BR+ homes list a game room (median $183k). The sheets convert an office or bonus room to a bunk room (~$20k) and add a pool table (~$20k): this is how a 3BR reaches sleeps 8–10.",
     "shots": [(5, 1, "Ping-pong and foosball in a barn-style house ($177k)"), (23, 3, "Pool table in an ordinary knotty-pine house ($72k)"), (50, 6, "Bunk room in a group lodge ($209k, seasonal)")]},
    {"key": "river", "title": "River frontage", "verdict": "nice", "kind": "buy",
     "why": "Not needed: homes within 0.3 km of the river earn no more than those 1–3 km back ($91k vs $113k median, small samples). Buy it only when the price doesn't carry a waterfront premium.",
     "shots": [(52, 0, "Log home on the Yellowstone, private fly fishing ($151k, seasonal)"), (46, 0, "River-frontage ranch house on 25 acres ($126k, seasonal)"), (11, 1, "Ordinary house on the river bluff ($121k)")]},
    {"key": "interior", "title": "Updated interior inside an ordinary shell", "verdict": "essential", "kind": "fix",
     "why": "The cosmetic lever: ordinary houses with updated interiors earn $121k median (n=7, all 3BR) vs $90k for standard or dated ones. White or warm-wood kitchens, new soft goods and lighting; no new architecture needed.",
     "shots": [(11, 6, "Updated grey-and-white kitchen in an ordinary single-storey house ($121k)"), (14, 4, "White kitchen and open shelving, ordinary dark-sided house ($105k)"),
               (15, 0, "Dated but earning: knotty-pine vault with big view windows ($96k)"), (3, 4, "Standard honey-pine kitchen that still earns $192k with 5BR and a view")]},
]
jobs = [(x["id"], 0, 640, LAD / f"{x['id']}.jpg") for x in SET]
for g in COMPS.values():
    for n, ks in g:
        jobs += [(BYN[n], k, 800, AMD / f"{BYN[n]}_{k}.jpg") for k in ks]
for row in LIB:
    jobs += [(BYN[n], k, 800, AMD / f"{BYN[n]}_{k}.jpg") for n, k, _ in row["shots"]]
with ThreadPoolExecutor(10) as ex:
    errs = [e for e in ex.map(fetch, jobs) if e]
print("photos:", len(jobs), "jobs,", len(errs), "errors", errs[:3])

look = {x["id"]: {"ext": f"assets/buybox/ladder/{x['id']}.jpg", "finish": FIN_MAP.get(LOOK[x["id"]]["f"]), "note": LOOK[x["id"]]["n"], "style": LOOK[x["id"]]["s"]} for x in SET}
comps = {g: [{"id": BYN[n], "photos": [f"assets/buybox/amen/{BYN[n]}_{k}.jpg" for k in ks]} for n, ks in v] for g, v in COMPS.items()}
lib = [dict(row, shots=[{"id": BYN[n], "src": f"assets/buybox/amen/{BYN[n]}_{k}.jpg", "cap": cap} for n, k, cap in row["shots"]]) for row in LIB]

# ---------------------------------------------------------------- 5. underwriting
props = {}
for p in UWJ["properties"]:
    v = p["versions"][0]
    props[v["number"]] = {"street": p["street"], "url": p["url"], "lat": p["geo"]["lat"] if p.get("geo") else None, "lng": p["geo"]["lng"] if p.get("geo") else None,
                          "area": p["place"]["area"], "areaName": p["place"]["areaName"], "zoning": p["place"].get("zoning"), "details": v.get("details"),
                          "setup": [{"label": s["label"], "amount": s["amount"]} for s in v["inputs"]["setup"] if s.get("amount")],
                          "nComps": len(v["comps"]), "compRevs": [c.get("revenue") for c in v["comps"] if c.get("revenue")]}
fin = []
for f in FIN:
    pr = props[f["file"]]
    fin.append(dict(f, **{k: pr[k] for k in ("url", "lat", "lng", "areaName", "zoning", "setup", "nComps", "compRevs")}, hot=None))
x = np.array([f["price"] for f in fin], float)
fit = {}
for key in ("be", "r5", "r8"):
    y = np.array([f[key] for f in fin], float)
    b, a = np.polyfit(x, y, 1)
    fit[key] = {"a": r0(a), "b": r2(b, 4), "r2": r2(1 - ((y - (a + b * x)) ** 2).sum() / ((y - y.mean()) ** 2).sum(), 3)}
# price ceilings at realistic revenue levels
ceil = []
for rev in (85000, 95000, 105000, 120000, 135000):
    ceil.append({"rev": rev, "be": r0((rev - fit["be"]["a"]) / fit["be"]["b"]), "r5": r0((rev - fit["r5"]["a"]) / fit["r5"]["b"]), "r8": r0((rev - fit["r8"]["a"]) / fit["r8"]["b"])})
# which hotspot each target sits in
for f in fin:
    if f["lat"] is not None:
        f["hot"] = next((h["name"] for h in HOT if MPath(np.array(h["hull"])).contains_point((f["lat"], f["lng"]))), None)
        f["nearHot"] = next((h["name"] for h in HOT if MPath(np.array(h["hull"])).contains_point((f["lat"], f["lng"]), radius=0.012)), None)

BB = {
    "generated": "2026-12-03", "snapshot": mc.SNAPSHOT, "seasonalRule": pm.SEASONAL_RULE,
    "subregions": sub, "reference": ref, "disc": discx, "seg": seg, "byBr": byBr, "bySleeps": bySleeps, "byBaths": byBaths, "byRiver": byRiver, "amen": amen,
    "pts": pts, "look": look, "design": design, "comps": comps, "lib": lib, "hot": HOT, "q75": r2(q75),
    "reviews": {"n": REV["n"], "listings": REV["listings"], "share": REV["share"], "months": REV["months"]},
    "fin": fin, "fit": fit, "ceil": ceil, "reg": REG,
    "geo": {"subregions": GEO["subregions"], "river": GEO["river"], "zoning": [z for z in GEO["zoning"] if z["strict"]], "anchor": GEO["anchor"]},
    "flagLabel": {"hot_tub": "Hot tub", "sauna": "Sauna", "game_room": "Game room", "fire_pit": "Fire pit", "waterfront": "Waterfront", "outdoor_dining_area": "Outdoor dining",
                  "pool_table": "Pool table", "pickleball": "Pickleball", "lake_access": "Lake access"},
}
(ROOT / "js" / "buybox_data.js").write_text("/* generated by scripts/build_buybox.py — do not edit */\nwindow.BB = " + json.dumps(BB, separators=(",", ":"), ensure_ascii=False) + ";\n", encoding="utf-8")
print("buybox_data.js:", round((ROOT / "js" / "buybox_data.js").stat().st_size / 1024), "KB;", len(pts), "homes;", len(HOT), "hotspots:",
      [(h["name"], h["n"], h["medIdx"], h["medRev"]) for h in HOT])
print("segment:", {k: seg[k] for k in ("n", "med", "p25", "p75", "nBoth", "medBoth")}, "design core:", design["all"])
print("fit:", fit, "ceilings:", ceil)
print("targets:", [(f["file"], f["street"], f["hot"], f["nearHot"]) for f in fin])
