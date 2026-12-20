// ҚМЖ v4 шаблоны (бекітілген үлгі: 7-сынып №27). Қолданылуы:
//   node tools/kmzh/v4/build.js tools/kmzh/v4/spec/7-27.json materials/7/kmzh_027.docx
// Spec: сабақтың мазмұны (JSON). Мәтін белгілері: **қалың**, //курсив//, {{жауап (жасыл)}}, X_индекс.
// Блоктар: "мәтін" | {num:[...]} | {img, w, h, cap} | {formula, parts:[...]} | {table:{head, w, rows}} | {lines:n} | {grid:true} | {small:"мәтін"}
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, VerticalAlign, ImageRun, LevelFormat, TableLayoutType,
} = require('docx');

const ROOT = path.join(__dirname, '../../..');
const DIRS = [path.join(__dirname, 'img'), path.join(ROOT, 'tools/deck/art')];
const IMG = (f) => { if (LANG === 'ru' && !f.includes('_ru.')) { const r = f.replace(/\.png$/, '_ru.png'); for (const d of DIRS) { const p = path.join(d, r); if (fs.existsSync(p)) return fs.readFileSync(p); } const a = path.join(ROOT, 'tools/deck/art_ru', f); if (fs.existsSync(a)) return fs.readFileSync(a); } for (const d of DIRS) { const p = path.join(d, f); if (fs.existsSync(p)) return fs.readFileSync(p); } throw new Error('сурет жоқ: ' + f); };
const FONT = 'Times New Roman';
const W = 11340; // A4 ені 11906 − екі жақтағы 0,5 см (283 + 283)
// Кестелер қара-ақ: сызықтары қара, бояу жоқ (басып шығаруға ыңғайлы)
const C = { label: undefined, head: '1E3A8A', green: '15803D', amberBg: undefined, line: '000000' };
const STAGE = [['000000', undefined]];
const border = { style: BorderStyle.SINGLE, size: 4, color: C.line };
const borders = { top: border, bottom: border, left: border, right: border };
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noBorders = { top: none, bottom: none, left: none, right: none };

function runs(text, base = {}) {
  const out = [];
  const push = (t, extra) => {
    for (const q of t.split(/(_[A-Za-zА-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі0-9]+)/)) {
      if (!q) continue;
      if (q.startsWith('_')) out.push(new TextRun({ ...base, ...extra, text: q.slice(1), font: FONT, subScript: true }));
      else out.push(new TextRun({ ...base, ...extra, text: q, font: FONT }));
    }
  };
  for (const part of String(text).split(/(\*\*[^*]+\*\*|\/\/(?:(?!\/\/).)+\/\/|\{\{[^}]+\}\})/)) {
    if (!part) continue;
    if (part.startsWith('**')) push(part.slice(2, -2), { bold: true });
    else if (part.startsWith('//')) for (const q of part.slice(2, -2).split(/(\*\*[^*]+\*\*)/)) { if (q) push(q.startsWith('**') ? q.slice(2, -2) : q, { italics: true, bold: q.startsWith('**') || undefined, color: base.color || '374151' }); }
    else if (part.startsWith('{{')) push(part.slice(2, -2), { bold: true, color: C.green });
    else push(part, {});
  }
  return out;
}
const P = (text, o = {}) => new Paragraph({ children: runs(text, { size: o.size || 24, color: o.color, bold: o.bold }), alignment: o.align, spacing: { before: o.before ?? 0, after: o.after ?? 60, line: o.line ?? 264 }, keepNext: o.keepNext, pageBreakBefore: o.pageBreak });
let numInst = 0;
const NUM = (items, size = 24) => { const inst = ++numInst; return items.map((t) => new Paragraph({ children: runs(t, { size }), numbering: { reference: 'num', level: 0, instance: inst }, spacing: { after: 30, line: 260 } })); };
const H = (text, o = {}) => new Paragraph({ children: [new TextRun({ text, bold: true, font: FONT, size: 26, color: C.head })], spacing: { before: o.before ?? 200, after: 100 }, keepNext: true });
const img = (f, w, h, alt) => new Paragraph({ children: [new ImageRun({ type: 'png', data: IMG(f), transformation: { width: w, height: h }, altText: { title: alt || f, description: alt || f, name: f } })], alignment: AlignmentType.CENTER, spacing: { before: 40, after: 40 } });
const cap = (t) => P(`//${t}//`, { size: 20, align: AlignmentType.CENTER, after: 80 });

function cell(children, o = {}) {
  return new TableCell({
    children: Array.isArray(children) ? children : [children], width: { size: o.w, type: WidthType.DXA }, columnSpan: o.span,
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 70, bottom: 70, left: 100, right: 100 }, verticalAlign: o.v || VerticalAlign.TOP, borders: o.noBorder ? noBorders : borders,
  });
}
function table(widths, rows, o = {}) {
  return new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
    rows: rows.map((r, i) => new TableRow({ children: r, tableHeader: o.header && i === 0, cantSplit: !o.split || i === 0 })) });
}

/* блок → абзацтар/кестелер; width – қолжетімді ені (twip) */
function blocks(list, width, size = 24) {
  const out = [];
  for (const b of list || []) {
    if (typeof b === 'string') out.push(P(b, { size }));
    else if (b.num) out.push(...NUM(b.num, size));
    else if (b.small) out.push(P(b.small, { size: 21 }));
    else if (b.img) { out.push(img(b.img, b.w, b.h, b.cap)); if (b.cap) out.push(cap(b.cap)); }
    else if (b.formula) {
      const a = Math.round((width - 200) * 0.62), c = width - 200 - a;
      out.push(table([a, c], [[
        cell(P(`**${b.formula}**`, { size: 30, align: AlignmentType.CENTER, after: 0 }), { w: a, fill: C.amberBg, v: VerticalAlign.CENTER }),
        cell((b.parts || []).map((t) => P(t, { after: 0, size: 21 })), { w: c }),
      ]]));
      out.push(P('', { after: 40 }));
    } else if (b.table) {
      const t = b.table, ws = t.w || t.head.map(() => Math.floor((width - 200) / t.head.length));
      out.push(table(ws, [
        t.head.map((h, i) => cell(P(`**${h}**`, { after: 0, size: 20, align: AlignmentType.CENTER }), { w: ws[i], fill: C.label, v: VerticalAlign.CENTER })),
        ...t.rows.map((r) => r.map((x, i) => cell(P(String(x), { after: 0, size: t.size || 20, align: AlignmentType.CENTER }), { w: ws[i] }))),
      ]));
      out.push(P('', { after: 40 }));
    } else if (b.lines) {
      for (let i = 0; i < b.lines; i++) out.push(new Paragraph({ children: [], border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: '9CA3AF', space: 1 } }, spacing: { before: 230, after: 40 } }));
    } else if (b.grid) { out.push(img(b.grid === true ? 'grid_blank.png' : b.grid, b.w || 390, b.h || 280, T().grid)); }
    else if (b.qr) {
      out.push(new Paragraph({ children: [new ImageRun({ type: 'png', data: IMG(b.qr), transformation: { width: 66, height: 66 }, altText: { title: 'QR', description: T().qr, name: 'qr' } })], spacing: { before: 60, after: 20 } }));
      out.push(P(`//${T().qr}//`, { size: 18, after: 0 }));
    }
  }
  return out;
}


const L10N = {
  kk: { qr: 'Сабақты тақтада ашу', grid: 'Миллиметрлік тор', bolim: 'Бөлім:', teacher: 'Педагогтің тегі, аты, әкесінің аты:', date: 'Күні:', grade: 'Сынып:', present: 'Қатысушылар саны:', absent: 'Қатыспағандар саны:',
    topic: 'Сабақтың тақырыбы:', goals: 'Оқу бағдарламасына сәйкес оқу мақсаттары:', aims: 'Сабақтың мақсаты:', value: 'Құндылықтарға баулу:',
    c1: 'Кезең / уақыт', c2: 'Педагогтің әрекеті', c3: 'Оқушының әрекеті', c4: 'Бағалау', c5: 'Ресурстар', rub: ['№', 'Критерий', 'Балл', 'Менің балым'], total: 'Барлығы',
    scale: 'шкала: 90–100% – «өте жақсы», 70–89% – «жақсы», 50–69% – «қанағаттанарлық»', ws: 'Қосымша 1. Оқушының жұмыс парағы',
    wsname: 'Аты-жөні: ________________________________   Сынып: ______   Күні: ____________', self: '**Өзімді бағалаймын:**   ☐ бәрін түсіндім     ☐ сұрағым бар     ☐ көмек керек',
    approve: 'Бекітемін: _______________________', deputy: 'Оқу ісі жөніндегі орынбасары', title: 'ҚЫСҚА МЕРЗІМДІ ЖОСПАР', course: 'Сабақтың барысы', key: 'Жауаптар кілті (мұғалімге)', rubric: 'Бағалау парағы' },
  ru: { qr: 'Открыть урок на доске', grid: 'Миллиметровая сетка', bolim: 'Раздел:', teacher: 'ФИО педагога:', date: 'Дата:', grade: 'Класс:', present: 'Количество присутствующих:', absent: 'Количество отсутствующих:',
    topic: 'Тема урока:', goals: 'Цели обучения в соответствии с учебной программой:', aims: 'Цели урока:', value: 'Воспитание ценностей:',
    c1: 'Этап / время', c2: 'Действия педагога', c3: 'Действия ученика', c4: 'Оцени\u00ADвание', c5: 'Ресурсы', rub: ['№', 'Критерий', 'Балл', 'Мой балл'], total: 'Итого',
    scale: 'шкала: 90–100% – «отлично», 70–89% – «хорошо», 50–69% – «удовлетворительно»', ws: 'Приложение 1. Рабочий лист ученика',
    wsname: 'ФИО: ________________________________   Класс: ______   Дата: ____________', self: '**Оцениваю себя:**   ☐ всё понял(а)     ☐ есть вопрос     ☐ нужна помощь',
    approve: 'Утверждаю: _______________________', deputy: 'Заместитель директора по учебной работе', title: 'КРАТКОСРОЧНЫЙ ПЛАН', course: 'Ход урока', key: 'Ключ ответов (для учителя)', rubric: 'Лист оценивания' },
};
let LANG = 'kk';
const T = () => L10N[LANG];
function build(spec) {
  LANG = spec.lang || 'kk';
  numInst = 0;
  const L = 3300, V1 = 4000, V2 = W - L - V1;
  const lab = (t) => cell(P(`**${t}**`, { after: 0 }), { w: L, fill: C.label });
  const val = (ch) => cell(ch, { w: V1 + V2, span: 2 });
  const lastP = (arr) => arr.map((t, i) => P(t, { after: i === arr.length - 1 ? 0 : 30 }));
  const header = table([L, V1, V2], [
    [lab(T().bolim), val(P(spec.bolim, { after: 0 }))],
    [lab(T().teacher), val(P('', { after: 0 }))],
    [lab(T().date), val(P('', { after: 0 }))],
    [cell(P(`**${T().grade}** ${spec.grade}`, { after: 0 }), { w: L, fill: C.label }), cell(P(`**${T().present}**`, { after: 0 }), { w: V1 }), cell(P(`**${T().absent}**`, { after: 0 }), { w: V2 })],
    [lab(T().topic), val([P(`**${spec.topic}**`, { after: 0 })])],
    [lab(T().goals), val(lastP(spec.goals))],
    [lab(T().aims), val(lastP(spec.aims.map((a) => `- ${a}`)))],
    [lab(T().value), val(P(spec.value, { after: 0 }))],
  ]);

  const c1 = 1720, c2 = 5230, c3 = 1560, c4 = 1440, c5 = W - c1 - c2 - c3 - c4;
  const th = (t, w) => cell(P(`**${t}**`, { after: 0, size: 21, align: AlignmentType.CENTER }), { w, fill: C.label, v: VerticalAlign.CENTER });
  const small = (arr, w) => cell(blocks(arr, w, 21), { w });
  const rows = [[th(T().c1, c1), th(T().c2, c2), th(T().c3, c3), th(T().c4, c4), th(T().c5, c5)]];
  spec.stages.forEach((s, i) => {
    const [fg, bg] = STAGE[s.color ?? i % STAGE.length];
    rows.push([
      cell([P(`**${s.name}**`, { after: 40, size: 22 }), new Paragraph({ children: [new TextRun({ text: s.time, bold: true, font: FONT, size: 26, color: fg })], spacing: { after: 40 } }), P(`//${s.slides || ''}//`, { size: 21, after: 0 })], { w: c1, fill: bg }),
      cell(blocks(s.teacher, c2), { w: c2 }),
      small(s.student, c3), small(s.assess, c4), small([...(s.res || []), ...(s.qr ? [{ qr: spec.qr }] : [])], c5),
    ]);
  });

  const keyL = 5560, keyR = W - keyL;
  const key = spec.key && (spec.key.img
    ? table([keyL, keyR], [[cell(blocks(spec.key.left, keyL), { w: keyL, noBorder: true }), cell(blocks([spec.key.img], keyR), { w: keyR, noBorder: true })]])
    : table([W], [[cell(blocks(spec.key.left, W), { w: W, noBorder: true })]]));

  const rw = [760, W - 760 - 1600 - 1700, 1600, 1700];
  const total = spec.rubric.reduce((a, [, b]) => a + (typeof b === 'number' ? b : 0), 0);
  const rubric = table(rw, [
    T().rub.map((t, i) => cell(P(`**${t}**`, { after: 0, align: AlignmentType.CENTER, keepNext: true }), { w: rw[i], fill: C.label })),
    ...spec.rubric.map(([t, b], i) => [cell(P(String(i + 1), { after: 0, align: AlignmentType.CENTER, keepNext: true }), { w: rw[0] }), cell(P(t, { after: 0, keepNext: true }), { w: rw[1] }), cell(P(String(b), { after: 0, align: AlignmentType.CENTER, keepNext: true }), { w: rw[2] }), cell(P('', { after: 0 }), { w: rw[3] })]),
    [cell(P('', { after: 0 }), { w: rw[0] }), cell(P(`**${T().total}** (${spec.scale || T().scale})`, { after: 0 }), { w: rw[1] }), cell(P(`**${total}**`, { after: 0, align: AlignmentType.CENTER }), { w: rw[2] }), cell(P('', { after: 0 }), { w: rw[3] })],
  ]);

  const ws = spec.ws ? [
    P(`**${T().ws}**`, { size: 28, align: AlignmentType.CENTER, after: 40, color: C.head, pageBreak: true }),
    P(spec.topic, { align: AlignmentType.CENTER, after: 120 }),
    P(T().wsname, { after: 160 }),
    ...blocks(spec.ws, W),
    P(T().self, { before: 120, after: 0 }),
  ] : [];

  return new Document({
    creator: 'Sabaqtas', title: `ҚМЖ: ${spec.grade}-сынып, №${spec.n}. ${spec.topic}`,
    styles: { default: { document: { run: { font: FONT, size: 24 } } } },
    numbering: { config: [{ reference: 'num', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1)', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 320, hanging: 280 } } } }] }] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 283, right: 283 } } },
      children: [
        P(T().approve, { align: AlignmentType.RIGHT, size: 20, after: 0 }),
        P(T().deputy, { align: AlignmentType.RIGHT, size: 20, after: 120 }),
        P(`**${T().title}**`, { align: AlignmentType.CENTER, size: 28, after: 120, color: C.head }),
        header,
        H(T().course, { before: 160 }),
        table([c1, c2, c3, c4, c5], rows, { header: true, split: true }),
        ...(key ? [H(T().key), key] : []),
        H(T().rubric), rubric,
        ...ws,
      ],
    }],
  });
}

if (require.main === module) {
  const [specPath, out] = process.argv.slice(2);
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  Packer.toBuffer(build(spec)).then((b) => { fs.writeFileSync(out, b); console.log('ok', out, b.length); });
}
module.exports = { build };
