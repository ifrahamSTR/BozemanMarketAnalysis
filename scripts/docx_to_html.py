"""Render ../BuyBox-Paradise Valley-Gardiner.docx into buybox.html (the collapsible buy-box document
block) and copy the file next to the page for download. The DOCX is written by
../research/pvg/make_buybox_docx.py from js/buybox_data.js (one table: the 3BR+ Whole House box).
Kept: table structure, cell shading, bold, bullets and every hyperlink.
Ported from Island Park's scripts/docx_to_html.py (2026-12-03).

Run: python scripts/docx_to_html.py
"""
import html
import re
import shutil
import urllib.parse
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
WEB = HERE.parent
SRC = WEB.parent / "BuyBox-Paradise Valley-Gardiner.docx"
PAGE = WEB / "buybox.html"
DOC_OUT = WEB / "assets" / "buybox" / "BuyBox-Paradise-Valley-Gardiner.docx"
START, END = "<!-- BUYBOX-DOC:START (scripts/docx_to_html.py) -->", "<!-- BUYBOX-DOC:END -->"

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def load(src=SRC):
    z = zipfile.ZipFile(src)
    doc = ET.fromstring(z.read("word/document.xml"))
    rels = ET.fromstring(z.read("word/_rels/document.xml.rels"))
    rmap = {r.get("Id"): r.get("Target") for r in rels}
    return doc, rmap


def clean_url(u):
    u = html.unescape(u)
    if re.match(r"https?://(www\.)?google\.com/url\?", u):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get("q")
        if q:
            return q[0]
    return u


def run_html(r):
    t = "".join((x.text or "") if x.tag == W + "t" else ("\n" if x.tag in (W + "br",) else "\t" if x.tag == W + "tab" else "")
                for x in r if x.tag in (W + "t", W + "br", W + "tab"))
    if not t:
        return ""
    s = html.escape(t).replace("\n", "<br>").replace("\t", " ")
    rpr = r.find(W + "rPr")
    if rpr is not None:
        b = rpr.find(W + "b")
        if b is not None and b.get(W + "val") not in ("0", "false"):
            s = "<strong>" + s + "</strong>"
        i = rpr.find(W + "i")
        if i is not None and i.get(W + "val") not in ("0", "false"):
            s = "<em>" + s + "</em>"
    return s


def para_html(p, rmap):
    out = []
    for ch in p:
        if ch.tag == W + "r":
            out.append(run_html(ch))
        elif ch.tag == W + "hyperlink":
            inner = "".join(run_html(r) for r in ch.findall(W + "r"))
            rid = ch.get(R + "id")
            if rid and rid in rmap and inner.strip():
                out.append('<a href="' + html.escape(clean_url(rmap[rid])) + '" target="_blank" rel="noopener">' + inner + "</a>")
            else:
                out.append(inner)
    return "".join(out).strip()


def para_size(p):
    sz = [int(x.get(W + "val")) for x in p.iter(W + "sz") if x.get(W + "val")]
    return max(sz) if sz else 0


def is_list(p):
    ppr = p.find(W + "pPr")
    return ppr is not None and ppr.find(W + "numPr") is not None


def cell_body(tc, rmap):
    parts, lst = [], []
    for p in tc.findall(W + "p"):
        h = para_html(p, rmap)
        if is_list(p):
            if h:
                lst.append("<li>" + h + "</li>")
            continue
        if lst:
            parts.append("<ul>" + "".join(lst) + "</ul>")
            lst = []
        if h:
            parts.append("<p>" + h + "</p>")
    if lst:
        parts.append("<ul>" + "".join(lst) + "</ul>")
    return "".join(parts)


def table_html(tbl, rmap):
    cols = [int(g.get(W + "w")) for g in tbl.find(W + "tblGrid").findall(W + "gridCol")]
    total = sum(cols)
    rows = tbl.findall(W + "tr")
    grid = []  # rows of [cell-dict or None]
    for tr in rows:
        cells = []
        for tc in tr.findall(W + "tc"):
            pr = tc.find(W + "tcPr")
            vm = pr.find(W + "vMerge") if pr is not None else None
            shd = pr.find(W + "shd") if pr is not None else None
            fill = shd.get(W + "fill") if shd is not None else None
            span = pr.find(W + "gridSpan") if pr is not None else None
            cells.append({"html": cell_body(tc, rmap), "vm": None if vm is None else (vm.get(W + "val") or "continue"),
                          "fill": fill if fill and fill.lower() not in ("auto", "ffffff") else None,
                          "span": int(span.get(W + "val")) if span is not None else 1, "rowspan": 1})
        grid.append(cells)
    # vertical merges -> rowspan (column position by grid index)
    owner = {}
    for ri, cells in enumerate(grid):
        col = 0
        for c in cells:
            if c["vm"] == "continue" and col in owner:
                owner[col]["rowspan"] += 1
                c["skip"] = True
            else:
                owner[col] = c
            col += c["span"]
    out = ['<div class="docx-table-wrap"><table class="docx-table"><colgroup>' +
           "".join('<col style="width:%.1f%%">' % (100 * w / total) for w in cols) + "</colgroup>"]
    for ri, cells in enumerate(grid):
        tag = "th" if ri == 0 else "td"
        if ri == 0:
            out.append("<thead>")
        elif ri == 1:
            out.append("<tbody>")
        out.append("<tr>")
        for c in cells:
            if c.get("skip"):
                continue
            attrs = ""
            if c["rowspan"] > 1:
                attrs += ' rowspan="%d"' % c["rowspan"]
            if c["span"] > 1:
                attrs += ' colspan="%d"' % c["span"]
            if c["fill"] and ri > 0:
                attrs += ' style="background:#%s"' % c["fill"].lower()
            body = c["html"]
            if ri == 0:
                body = re.sub(r"</?p>", "", body)
            out.append("<%s%s>%s</%s>" % (tag, attrs, body, tag))
        out.append("</tr>")
        if ri == 0:
            out.append("</thead>")
    out.append("</tbody></table></div>")
    return "".join(out)


def blocks_of(src):
    doc, rmap = load(src)
    blocks = []  # ("p", html, size) | ("tbl", html)
    for ch in doc.find(W + "body"):
        if ch.tag == W + "p":
            h = para_html(ch, rmap)
            if h:
                blocks.append(("p", h, para_size(ch)))
        elif ch.tag == W + "tbl":
            blocks.append(("tbl", table_html(ch, rmap)))
    return blocks


def main():
    blocks = blocks_of(SRC)
    tables = [i for i, b in enumerate(blocks) if b[0] == "tbl"]
    assert len(tables) == 1, tables
    h = ['<section class="docx-part" id="doc-bb1"><p class="docx-part__label">Buy Box 1 · 3BR+ Whole House · Paradise Valley–Gardiner</p>']
    for b in blocks:
        if b[0] == "tbl":
            h.append(b[1])
        elif b[2] >= 40:
            h.append('<h3 class="docx-title">' + b[1] + "</h3>")
        else:
            h.append('<p class="docx-subtitle">' + b[1] + "</p>")
    h.append("</section>")
    frag = "".join(h)
    page = PAGE.read_text(encoding="utf-8")
    a, b = page.index(START) + len(START), page.index(END)
    PAGE.write_text(page[:a] + "\n" + frag + "\n" + page[b:], encoding="utf-8")
    DOC_OUT.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(SRC, DOC_OUT)
    links = re.findall(r'<a href="([^"]+)"', frag)
    print("doc fragment", len(frag), "chars,", len(links), "links; copied", DOC_OUT.name)


if __name__ == "__main__":
    main()
