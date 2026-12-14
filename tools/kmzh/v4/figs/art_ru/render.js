const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [url, need, dictf, out] = process.argv.slice(2);
  const ids = fs.readFileSync(need, 'utf8').trim().split('\n');
  const dict = JSON.parse(fs.readFileSync(dictf, 'utf8'));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1100 } });
  await p.goto(url); await p.waitForSelector('[data-art]'); await p.waitForTimeout(800);
  await p.evaluate((dict) => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const ns = [];
    while ((n = w.nextNode())) ns.push(n);
    for (const n of ns) { const s = n.nodeValue.trim(); if (dict[s] !== undefined) n.nodeValue = n.nodeValue.replace(s, dict[s]); }
  }, dict);
  await p.waitForTimeout(300);
  for (const id of ids) {
    if (id.startsWith('model_')) { const el = await p.$(`[data-model="${id.slice(6)}"]`); const s = await el.$('svg'); await s.screenshot({ path: `${out}/${id}_ru.png` }); }
    else { const el = await p.$(`[data-art="${id}"]`); await el.screenshot({ path: `${out}/${id}_ru.png` }); }
  }
  await b.close();
})();
