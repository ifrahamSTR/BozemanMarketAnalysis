"""Build js/buybox_data.js (window.BB) for buybox.html: Paradise Valley–Gardiner, Buy Box 1 (3BR+ whole house).
Second pass (2026-12-03): blind photo ratings, deduplicated homes, seasonal listings in the default evidence set,
no revenue hotspots (they fail a permutation test), comp-set and price checks against the user's four sheets.
Run with the str env:  python scripts/build_buybox.py

Inputs
  ../notebooks/pvg_market.py              subregions, seasonal supplement, distances, zoning
  ../research/pvg/bb_set.json             the 54 3BR+ homes in the core + comparable subregions (before deduplication)
  ../research/pvg/look_blind.json         architecture / finish / build level / view / deck / setting, judged from the photos without revenue
  ../research/pvg/site.json               parcel, bench height, bank, actual trailing revenue (enrich_site.py)
  ../research/pvg/reassess.json           tests: pool homogeneity, seasonal check, model, hotspot robustness (reassess.py)
  ../research/pvg/reviews_summary.json, reviews/<id>.json   review themes and months
  ../research/pvg/fin.json                the four sheets solved with uw-math.js
  ../research/pvg/regulatory_checks.json  zoning / parcel checks
  data/underwritten.json, data/geo.json   from scripts/build_underwritten.py
Outputs
  js/buybox_data.js, assets/buybox/ladder/<id>.jpg (640 px covers), assets/buybox/amen/<id>_<k>.jpg (800 px)
"""
import json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image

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
SET = json.loads((RS / "bb_set.json").read_text())
BL = json.loads((RS / "look_blind.json").read_text())
SITE = {o["id"]: o for o in json.loads((RS / "site.json").read_text())}
RA = json.loads((RS / "reassess.json").read_text())
REV = json.loads((RS / "reviews_summary.json").read_text())
FIN = json.loads((RS / "fin.json").read_text())
REG = json.loads((RS / "regulatory_checks.json").read_text())
UWJ = json.loads((ROOT / "data" / "underwritten.json").read_text())
GEO = json.loads((ROOT / "data" / "geo.json").read_text())
DUP = RA["dup"]

# ---------------------------------------------------------------- 1. the homes
KEEP = pm.CORE + pm.COMPARABLE
A = pd.concat([df[df["sr"].isin(KEEP) & (df["Bedrooms"] >= 3)].assign(src="cleaned"), se[se["sr"].isin(KEEP) & (se["Bedrooms"] >= 3)].assign(src="seasonal")], ignore_index=True)
A["rid"] = A["Listing URL"].astype(str).str.extract(r"rooms/(\d+)")[0]
assert set(A["rid"]) == {x["id"] for x in SET} and len(A) == 54, len(A)
A = A[~A["rid"].isin(DUP)].reset_index(drop=True)
FLAGS = [("hot_tub", "HAS_hot_tub"), ("sauna", "HAS_sauna"), ("game_room", "HAS_game_room"), ("fire_pit", "HAS_fire_pit"), ("waterfront", "HAS_waterfront"),
         ("outdoor_dining_area", "HAS_outdoor_dining_area"), ("pool_table", "HAS_pool_table")]
ARCH = {"ranch": "ranch", "twostorey": "twostorey", "log": "log", "cabin": "log", "modern": "modern", "lodge": "lodge", "barn": "other", "manufactured": "manufactured", "other": "other"}


def cls_of(b):
    if b["lux"] == 3 or not b["achievable"]:
        return "lux"
    return "upd" if b["finish"] in ("updated", "designer") else "std"


pts = []
for _, r in A.iterrows():
    b, s = BL[r["rid"]], SITE.get(r["rid"], {})
    pts.append({"id": r["rid"], "t": str(r["Listing_Title"]), "rev": r0(r["Revenue Potential"]), "act": r0(s.get("revActual")),
                "br": int(r["Bedrooms"]), "ba": r2(r["Baths"], 1), "sl": int(r["Sleeps"]), "adr": r0(r["ADR"]), "occ": r2(r["Occupancy"] * 100, 0), "vs": r2(r["idx"]),
                "area": r["sr"], "core": bool(r["sr"] in pm.CORE), "src": r["src"], "lat": r2(r["Lat"], 5), "lng": r2(r["Long"], 5), "riverKm": r2(r["river_km"], 1),
                "f": [k for k, c in FLAGS if r.get(c, 0) == 1], "cls": cls_of(b), "arch": ARCH[b["arch"]], "lux": b["lux"], "fin": b["finish"], "view": b["view"],
                "vfrom": b["viewFrom"], "deck": b["deck"], "setting": b["setting"], "ach": bool(b["achievable"]), "note": b["note"],
                "img": f"assets/buybox/ladder/{r['rid']}.jpg", "zoning": r["zoning"] or None, "strict": bool(r["zoning_strict"]),
                "bench": r0(s.get("above_river_m")), "bank": s.get("bank"), "parcelAc": r2(s.get("parcel_ac"), 1)})
pts.sort(key=lambda p: -p["rev"])
P = pd.DataFrame(pts)
core = P[P["core"]]


def qs(s):
    s = pd.Series(s).dropna()
    return [r0(s.quantile(p)) for p in (.25, .5, .75, .9)] if len(s) else [None] * 4


def grp(d):
    return {"n": len(d), "q": qs(d["rev"]), "act": r0(d["act"].median()) if len(d) else None, "ge105": r2((d["rev"] >= 105000).mean()), "ge120": r2((d["rev"] >= 120000).mean())}


ach = core[core["ach"]]
tub = ach["f"].apply(lambda f: "hot_tub" in f)
seg = {"all": grp(core), "clean": grp(core[core["src"] == "cleaned"]), "ach": grp(ach), "achTub": grp(ach[tub]), "achNoTub": grp(ach[~tub]),
       "achTubView": grp(ach[tub & (ach["view"] >= 2)]), "lux": grp(core[core["cls"] == "lux"]),
       "lfl": grp(ach[ach["br"].between(3, 4) & ach["ba"].between(2, 3) & ach["sl"].between(8, 12)]),
       "ach4sl11": grp(ach[(ach["br"] >= 4) & (ach["sl"] >= 11)]),
       "actPot": r2((core["act"] / core["rev"]).median()), "nSeas": int((core["src"] == "seasonal").sum()), "nComp": int((~P["core"]).sum())}
seg["cls"] = {k: int((core["cls"] == k).sum()) for k in ("upd", "std", "lux")}

# all sizes in the core (cleaned): does 3BR+ hold?
call = df[df["sr"].isin(pm.CORE)]
byBr = []
for lab, m in [("1BR", call["Bedrooms"] <= 1), ("2BR", call["Bedrooms"] == 2), ("3BR", call["Bedrooms"] == 3), ("4BR", call["Bedrooms"] == 4), ("5BR+", call["Bedrooms"] >= 5)]:
    d = call[m]
    byBr.append({"label": lab, "n": len(d), "med": r0(d["Revenue Potential"].median()), "p25": r0(d["Revenue Potential"].quantile(.25)), "p75": r0(d["Revenue Potential"].quantile(.75)),
                 "sleeps": r0(d["Sleeps"].median()), "adr": r0(d["ADR"].median()), "occ": r2(d["Occupancy"].median() * 100, 0)})

# ---------------------------------------------------------------- 2. subregions, Gardiner, seasonality
seasM = RA["pool"]["seasonality"]
sub = []
for k, *_ in pm.SUBREGIONS:
    d = df[df["sr"] == k]
    d3 = d[d["Bedrooms"] >= 3]
    h = P[P["area"] == k]
    sub.append({"key": k, "name": pm.SR[k]["name"], "status": pm.SR[k]["status"], "sub": pm.SR[k]["sub"], "color": pm.SR[k]["color"],
                "n": len(d), "med": r0(d["Revenue Potential"].median()), "idx": r2(d["idx"].median()), "n3": len(d3), "med3": r0(d3["Revenue Potential"].median()) if len(d3) else None,
                "idx3": r2(d3["idx"].median()) if len(d3) else None, "nSet": len(h), "medSet": r0(h["rev"].median()) if len(h) else None,
                "summer": (seasM.get(k) or {}).get("jjas"), "winter": (seasM.get(k) or {}).get("winter"), "nRev": (seasM.get(k) or {}).get("n")})
disc = RA["pool"]["disc"]

# ---------------------------------------------------------------- 3. design references and amenity library (photo picks checked on the contact sheets)
IDX = {x["id"]: n for n, x in enumerate(SET)}
BYN = {n: x["id"] for n, x in enumerate(SET)}
REFS = [(4, [0, 1, 7]), (14, [2, 0, 4]), (34, [0, 1, 2]), (16, [1, 3, 0]), (45, [1, 0, 7]), (46, [1, 5, 7]),
        (3, [1, 0, 3]), (10, [2, 1, 6]), (47, [0, 4, 2]), (11, [1, 0, 6]), (15, [0, 1, 4]), (17, [0, 1, 2]),
        (0, [0, 2, 3]), (1, [0, 2, 4]), (53, [1, 2, 4]), (7, [0, 5, 6])]
LIB = [
    {"key": "view", "title": "A deck or porch that faces the view", "call": "Buy it", "kind": "buy",
     "why": "The structural item. Homes whose photos show a clear mountain view from the deck or great room earn more after size, finish and hot tub are allowed for; a view seen only from the living room, with no outdoor space facing it, does not carry the same premium.",
     "shots": [(3, 1, "Plain stamped-concrete patio with Adirondack chairs, ordinary house at Corwin Springs", "ordinary"), (11, 0, "Covered deck above the river on an ordinary single-storey house", "ordinary"),
               (21, 5, "Covered porch along a barn-style cabin", "upgraded"), (33, 2, "Wraparound porch with rockers near Chico (seasonal listing)", "upgraded")]},
    {"key": "hot_tub", "title": "Hot tub on the view side", "call": "Must have", "kind": "add",
     "why": "The most robust signal in the data: listed in 19 of 46 core homes and worth about a third more revenue after size, finish and view are allowed for. Every successful example here is an ordinary open tub on a deck; a roof over it helps in winter.",
     "shots": [(4, 1, "Open tub on the deck edge, ordinary house on the Emigrant bench", "ordinary"), (14, 0, "Open tub in the snow facing Emigrant Peak", "ordinary"),
               (10, 1, "Standard tub on a 1990s two-storey's deck", "ordinary"), (34, 0, "Tub under a timber roof, ordinary Gardiner house (seasonal listing)", "upgraded")]},
    {"key": "fire_pit", "title": "Fire pit with seating", "call": "Add", "kind": "add",
     "why": "Cheap ($6.5–9k in the sheets) and common among the stronger ordinary homes. A stone ring and chairs is all the successful examples use.",
     "shots": [(19, 3, "Stone ring and Adirondack chairs by the creek", "ordinary"), (8, 5, "Stone ring on open range (luxury home, ordinary pit)", "ordinary"), (38, 2, "Gas fire table under string lights", "upgraded")]},
    {"key": "game_room", "title": "Bunk room or game room", "call": "Add where a room converts", "kind": "fix",
     "why": "How a 3BR sleeps 8–10: the sheets convert an office, den or garage ($10–60k). Game rooms show up in only 5 ordinary homes, too few to price.",
     "shots": [(50, 6, "Twin bunks in a plain bedroom (seasonal listing)", "ordinary"), (23, 3, "Pool table in a knotty-pine family room", "ordinary"), (5, 1, "Ping-pong and foosball in a dark-painted game room", "upgraded")]},
    {"key": "sauna", "title": "Sauna", "call": "Optional", "kind": "add",
     "why": "Two ordinary homes list one: an anecdote, not evidence. The sheets budget $16–25k for a barrel sauna; treat it as a differentiator after the hot tub, not before.",
     "shots": [(6, 4, "Cedar cabinet sauna on a covered patio, Hoppers", "ordinary"), (4, 2, "Barrel sauna with a view window", "upgraded")]},
    {"key": "interior", "title": "Interior refresh", "call": "Fix", "kind": "fix",
     "why": "Updated interiors earn more in the raw medians, but much of that gap travels with hot tubs and views: after those, a finish step adds an estimated 13% (uncertain). A clean, warm standard interior is enough; spend on the outdoor package first.",
     "shots": [(3, 4, "Standard honey-pine kitchen in a house that earns $192k", "ordinary"), (15, 0, "Knotty-pine vault with big view windows", "ordinary"),
               (11, 6, "Grey-and-white kitchen refresh in an ordinary single-storey house", "upgraded"), (14, 4, "White kitchen with open shelving", "upgraded")]},
]
# the photo indexes above were chosen on the first-pass contact sheets; n = position in bb_set.json
WEAK = []  # filled below: ordinary homes earning the least, for contrast

LAD, AMD = ROOT / "assets" / "buybox" / "ladder", ROOT / "assets" / "buybox" / "amen"
LAD.mkdir(parents=True, exist_ok=True); AMD.mkdir(parents=True, exist_ok=True)
CACHE = RS / "photos"; CACHE.mkdir(exist_ok=True)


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
    except Exception as e:  # noqa: BLE001
        return f"{lid}/{k}: {e}"


def shot_home(n):
    return BYN[n]


jobs = [(x["id"], 0, 640, LAD / f"{x['id']}.jpg") for x in SET]
for n, ks in REFS:
    jobs += [(BYN[n], k, 800, AMD / f"{BYN[n]}_{k}.jpg") for k in ks]
for row in LIB:
    jobs += [(shot_home(n), k, 800, AMD / f"{shot_home(n)}_{k}.jpg") for n, k, *_ in row["shots"]]
with ThreadPoolExecutor(10) as ex:
    errs = [e for e in ex.map(fetch, jobs) if e]
print("photos:", len(jobs), "jobs,", len(errs), "errors", errs[:3])

PT = {p["id"]: p for p in pts}
refs = [{"id": BYN[n], "photos": [f"assets/buybox/amen/{BYN[n]}_{k}.jpg" for k in ks]} for n, ks in REFS if BYN[n] in PT]
lib = []
for row in LIB:
    shots = []
    for n, k, cap, tier in row["shots"]:
        hid = shot_home(n)
        shots.append({"id": hid, "src": f"assets/buybox/amen/{hid}_{k}.jpg", "cap": cap, "tier": tier})
    lib.append(dict(row, shots=shots))
# contrast: ordinary (achievable) core homes in the bottom quarter, with what they lack
lowq = core[core["ach"]]["rev"].quantile(0.25)
weak = core[core["ach"] & (core["rev"] <= lowq)].sort_values("rev")
WEAK = [p for p in weak["id"].tolist()][:4]

# ---------------------------------------------------------------- 4. underwriting: sheets, comp sets, price
props = {}
for p in UWJ["properties"]:
    v = p["versions"][0]
    props[v["number"]] = {"street": p["street"], "url": p["url"], "lat": p["geo"]["lat"] if p.get("geo") else None, "lng": p["geo"]["lng"] if p.get("geo") else None,
                          "area": p["place"]["area"], "areaName": p["place"]["areaName"], "zoning": p["place"].get("zoning"), "details": v.get("details"),
                          "setupLines": [{"label": s["label"].strip(), "amount": s["amount"]} for s in v["inputs"]["setup"]],
                          "opex": v["inputs"]["opex"], "inputs": {k: v["inputs"][k] for k in ("price", "dpPct", "rate", "closingPct", "amortYears", "pmPct")},
                          "comps": [{"id": c["id"], "rev": c.get("revenue"), "br": c.get("bedrooms"), "sl": c.get("sleeps")} for c in v["comps"]]}
LIST = {str(l["id"]): l for l in json.loads((ROOT / "data" / "comps.json").read_text())["listings"]}
compsets = {}
fin = []
for f in FIN:
    pr = props[f["file"]]
    ids = [c["id"] for c in pr["comps"]]
    key = ",".join(sorted(ids))
    compsets.setdefault(key, []).append(f["file"])
    revs = [c["rev"] for c in pr["comps"] if c["rev"]]
    cl = [PT[i]["cls"] if i in PT else None for i in ids]
    outside = [i for i in ids if (LIST.get(i) or {}).get("loc") != "Approved core"]
    small = [c for c in pr["comps"] if (c["br"] or 0) < 3]
    down = f["price"] * f["dp"]
    closing = f["price"] * pr["inputs"]["closingPct"]
    cash = down + closing + f["setup"]
    tax = next((o["amount"] for o in pr["opex"] if o["label"].startswith("Property Taxes")), None)
    fin.append(dict(f, url=pr["url"], lat=pr["lat"], lng=pr["lng"], areaName=pr["areaName"], zoning=pr["zoning"], bb=pr["details"].get("bedBathText"), sqft=pr["details"].get("size"),
                    setupLines=[s for s in pr["setupLines"] if s["amount"]], down=r0(down), closing=r0(closing), cashIn=r0(cash), setupShare=r2(f["setup"] / cash),
                    taxMo=tax, taxPct=r2(tax * 12 / f["price"] * 100, 2) if tax else None,
                    comp={"n": len(ids), "med": r0(np.median(revs)), "lux": sum(c == "lux" for c in cl), "outside": len(outside), "small": len(small),
                          "top": r0(max(revs)), "medNoTop": r0(np.median(sorted(revs)[:-1]))},
                    beAct=r0(f["be"] / seg["actPot"]), site=next((t for t in RA["lot"]["targets"] if t["id"] == "uw" + str(f["file"])), None)))
for f in fin:
    f["comp"]["sharedWith"] = [x for x in next(v for v in compsets.values() if f["file"] in v) if x != f["file"]]
x = np.array([f["price"] for f in fin], float)
fit = {}
for key in ("be", "r5", "r8"):
    y = np.array([f[key] for f in fin], float)
    b, a = np.polyfit(x, y, 1)
    fit[key] = {"a": r0(a), "b": r2(b, 4), "r2": r2(1 - ((y - (a + b * x)) ** 2).sum() / ((y - y.mean()) ** 2).sum(), 3)}
# what each price needs (the sheets' own financing, OPEX and setup, fitted across the four sheets)
ladder_ach = core[core["ach"]]
price = []
for pr_ in (600000, 700000, 759000, 799000, 900000, 975000):
    be = fit["be"]["a"] + fit["be"]["b"] * pr_
    r5 = fit["r5"]["a"] + fit["r5"]["b"] * pr_
    price.append({"price": pr_, "be": r0(be), "beAct": r0(be / seg["actPot"]), "r5": r0(r5),
                  "shareAch": r2((ladder_ach["act"].dropna() >= be).mean()), "shareAchTub": r2((ladder_ach[ladder_ach["f"].apply(lambda f: "hot_tub" in f)]["act"].dropna() >= be).mean())})
ceil = {"be105": r0((105000 - fit["be"]["a"]) / fit["be"]["b"]), "be120": r0((120000 - fit["be"]["a"]) / fit["be"]["b"]),
        "beAct105": r0((105000 * seg["actPot"] - fit["be"]["a"]) / fit["be"]["b"]), "beAct120": r0((120000 * seg["actPot"] - fit["be"]["a"]) / fit["be"]["b"])}
costs = {}
for p in props.values():
    for s in p["setupLines"]:
        lab = s["label"].lower()
        k = "hot_tub" if "hot tub" in lab else "sauna" if "sauna" in lab else "fire_pit" if "firepit" in lab or "fire pit" in lab else "dining" if "dining" in lab else \
            "bunk" if "bunk" in lab or "bedroom" in lab else "game" if "pool table" in lab else "furniture" if "furniture" in lab else None
        if k and s["amount"]:
            costs.setdefault(k, []).append(s["amount"])
costs = {k: [r0(min(v)), r0(max(v)), len(v)] for k, v in costs.items()}

# ---------------------------------------------------------------- 5. reviews by area
mon_sub = {}
for p in pts:
    fp = RS / "reviews" / f"{p['id']}.json"
    if fp.exists():
        for rv in json.loads(fp.read_text()).get("reviews", []):
            g = "gardiner" if p["area"] == "gardiner" else "valley" if p["core"] else "other"
            mon_sub.setdefault(g, [0] * 12)[int(rv["date"][5:7]) - 1] += 1
share = REV["share"] if isinstance(REV["share"], dict) else json.loads(REV["share"].replace("'", '"'))

BB = {
    "generated": "2026-12-03", "snapshot": mc.SNAPSHOT, "seasonalRule": pm.SEASONAL_RULE, "dup": DUP,
    "pts": pts, "seg": seg, "byBr": byBr, "subregions": sub, "disc": disc,
    "tests": {"pool": RA["pool"]["tests"], "seasonal": RA["seasonal"], "model": RA["blind"]["model"], "modelCore": RA["blind"]["model_core"],
              "hot": {"variants": {k: [{"name": h["name"], "n": h["n"], "ratio": h["ratio"]} for h in v if h["ok"]] for k, v in RA["hotspots"]["variants"].items()}, "perm": RA["hotspots"]["perm"]},
              "views": {k: RA["views"][k] for k in ("rho_bench", "p_bench", "rho_reviews", "p_reviews", "bank")}, "viewRho": RA["blind"]["rho_view"], "viewP": RA["blind"]["p_view"],
              "lot": {"rho_acres": RA["lot"]["rho_acres"], "acres": RA["lot"]["acres"]}},
    "refs": refs, "lib": lib, "weak": WEAK, "costs": costs,
    "reviews": {"n": REV["n"], "listings": REV["listings"], "share": share, "months": REV["months"], "byArea": mon_sub},
    "fin": fin, "fit": fit, "price": price, "ceil": ceil, "reg": REG,
    "geo": {"subregions": GEO["subregions"], "river": GEO["river"], "zoning": [z for z in GEO["zoning"] if z["strict"]], "anchor": GEO["anchor"]},
    "flagLabel": {"hot_tub": "Hot tub", "sauna": "Sauna", "game_room": "Game room", "fire_pit": "Fire pit", "waterfront": "Waterfront", "outdoor_dining_area": "Outdoor dining", "pool_table": "Pool table"},
}
(ROOT / "js" / "buybox_data.js").write_text("/* generated by scripts/build_buybox.py — do not edit */\nwindow.BB = " + json.dumps(BB, separators=(",", ":"), ensure_ascii=False) + ";\n", encoding="utf-8")
print("buybox_data.js:", round((ROOT / "js" / "buybox_data.js").stat().st_size / 1024), "KB;", len(pts), "homes (", len(core), "core )")
print("seg:", json.dumps({k: seg[k] for k in ("all", "clean", "ach", "achTub", "achNoTub", "lfl", "actPot", "cls")}))
print("ceil:", ceil, "fit:", fit)
print("sheets:", [(f["file"], f["comp"], f["cashIn"], f["setupShare"], f["taxPct"], f["beAct"]) for f in fin])
print("costs:", costs, "weak:", WEAK)
