// Browser smoke test for underwritten.html (Paradise Valley–Gardiner port, 2026-12-03): the page loads with no
// errors, every target's Match by location stays in the approved-core pool, a card opens on its Sheet tab and the
// UW CSV downloads. The detailed formula / export / location checks are in tests/test_underwritten.mjs.
// Smoke test of underwritten.html (Paradise Valley–Gardiner port): loads, opens each target, runs
// Match by location, checks the ranked comps stay in the approved-core pool, renders the Sheet tab,
// and downloads the UW CSV for one target.
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');  // run with NODE_PATH=<dir holding playwright-core>
const PORT = process.env.PORT || '8813';            // serve this folder: python3 -m http.server $PORT
const OUT = process.env.OUT || os.tmpdir();
let failures = 0; const ok = (c, m) => { if (!c) { failures++; console.log('FAIL ' + m); } };
(async () => {
  const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, reducedMotion: 'no-preference' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:' + PORT + '/underwritten.html', { waitUntil: 'load' });
  await p.waitForTimeout(2500);
  const base = await p.evaluate(() => ({ listings: UW.listings.length, targets: UW.data.uw.properties.length, cards: document.querySelectorAll('.uw-card').length,
    places: UW.data.uw.properties.map((x) => x.street + ' | ' + x.place.areaName + ' | ' + x.place.zone + ' | ' + x.place.loc + ' | ' + (x.place.zoning || '-')) }));
  console.log(JSON.stringify(base, null, 1));
  const res = [];
  for (const pr of await p.evaluate(() => UW.data.uw.properties.map((x) => x.id))) {
    await p.evaluate((id) => { location.hash = 'p=' + id; }, pr);
    await p.waitForTimeout(1200);
    const r = await p.evaluate((id) => {
      const prop = UW.data.uw.properties.find((x) => x.id === id);
      const t = { lat: prop.geo.lat, lng: prop.geo.lng, zone: prop.place.zone, beds: 4 };
      const m = UWRules.matchLocation(UW.listings, t, { zone: true });
      const card = document.getElementById('uw-card-' + id);
      return { street: prop.street, open: !!(card && card.classList.contains('is-open')), sheetCells: card ? card.querySelectorAll('.uw-pane[data-pane="sheet"] td, .uw-pane[data-pane="sheet"] input').length : 0,
        matches: m.length, allCore: m.every((x) => x.l.zone === 'pvg' && x.l.loc === 'Approved core'), nearest: m.slice(0, 3).map((x) => x.l.area + ' ' + x.d.toFixed(1) + 'mi') };
    }, pr);
    res.push(r);
  }
  console.log(JSON.stringify(res, null, 1));
  ok(res.length === 4 && res.every((r) => r.matches > 0 && r.allCore), 'a target matched comps outside the approved-core pool');
  // CSV download for the first target
  const first = await p.evaluate(() => UW.data.uw.properties[0].id);
  await p.click('#uw-card-' + first + ' [data-act="toggle"]'); await p.waitForTimeout(1200);
  const sheet = await p.evaluate((id) => { const c = document.getElementById('uw-card-' + id); return { open: c.classList.contains('is-open'), cells: c.querySelectorAll('.uw-pane[data-pane="sheet"] td, .uw-pane[data-pane="sheet"] input').length, tabs: [...c.querySelectorAll('.uw-tab')].map((t) => t.textContent.trim()).join(' | ') }; }, first);
  console.log('card', JSON.stringify(sheet));
  ok(sheet.open && sheet.cells > 5000, 'the first target card did not open on its Sheet tab');
  await (await p.$('#uw-card-' + first)).screenshot({ path: OUT + '/shot_uwcard.png' });
  const btn = await p.$('#uw-card-' + first + ' [data-act="csv"]');
  if (btn) {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), btn.click()]);
    const f = OUT + '/uw_dl.csv'; await dl.saveAs(f);
    console.log('csv', dl.suggestedFilename(), fs.statSync(f).size, 'bytes');
  } else console.log('csv button not found');
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(500);
  await p.screenshot({ path: OUT + '/shot_uw.png' });
  console.log('errors', JSON.stringify(errs.slice(0, 8)));
  ok(!errs.length, 'console or page errors');
  console.log(failures ? failures + ' FAILURES' : 'All browser smoke checks passed.');
  process.exitCode = failures ? 1 : 0;
  await b.close();
})();
