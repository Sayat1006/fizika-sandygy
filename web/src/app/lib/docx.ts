/* ЖИ жауабын Word (.docx) файлына айналдыру — қосымша кітапханасыз (fflate арқылы zip). */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const run = (t: string, bold = false, size = 28) =>
  `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${bold ? '<w:b/>' : ''}<w:sz w:val="${size}"/><w:szCs w:val="${size}"/><w:lang w:val="kk-KZ"/></w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
const para = (inner: string, after = 80) => `<w:p><w:pPr><w:spacing w:after="${after}" w:line="276" w:lineRule="auto"/></w:pPr>${inner}</w:p>`;

/** title — тақырып жолы (қалың), text — ЖИ жауабы (әр жол — жеке абзац; «...:» деп біткен қысқа жол қалың). */
export async function makeDocx(title: string, text: string): Promise<Blob> {
  const body = [
    para(run(title, true, 32), 200),
    ...text.replace(/\r/g, '').split('\n').map((line) => {
      const l = line.trimEnd();
      if (!l.trim()) return para('', 0);
      const x = l.trim(); // бөлім аты: «...:», «A деңгейі · Түсінемін», «Тест», «Мұғалімге: жауаптар», «1. ... / 3 балл»
      const head = x.length < 80 && ((/:$/.test(x) && !/^\d+[.)]/.test(x))
        || /^([ABC] деңгейі|Уровень [ABC])( ·|$)/.test(x) || /^(Тест|Мұғалімге: жауаптар|Учителю: ответы)$/.test(x) || /^\d+\. .*\/ \d+ балл\p{L}*$/u.test(x));
      return para(run(l, head));
    }),
  ].join('');
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const { zipSync, strToU8 } = await import('fflate');
  const z = zipSync({ '[Content_Types].xml': strToU8(types), '_rels/.rels': strToU8(rels), 'word/document.xml': strToU8(doc) });
  return new Blob([z as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
