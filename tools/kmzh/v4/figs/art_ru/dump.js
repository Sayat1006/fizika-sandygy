const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [url, need, out] = process.argv.slice(2);
  const ids = fs.readFileSync(need, 'utf8').trim().split('\n');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1100 } });
  await p.goto(url); await p.waitForSelector('[data-art]'); await p.waitForTimeout(800);
  const res = await p.evaluate((ids) => {
    const o = {};
    for (const id of ids) {
      const el = id.startsWith('model_') ? document.querySelector(`[data-model="${id.slice(6)}"]`) : document.querySelector(`[data-art="${id}"]`);
      if (!el) { o[id] = null; continue; }
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const t = []; let n;
      while ((n = w.nextNode())) { const s = n.nodeValue.trim(); if (s) t.push(s); }
      o[id] = t;
    }
    return o;
  }, ids);
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  await b.close();
})();
