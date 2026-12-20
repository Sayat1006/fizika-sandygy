"""ҚТЖ / КТП: сайттағы сабақтар (public/lessons.json) мен ҚМЖ спектерінен (tools/kmzh/v4/spec) жасалады.
python3 tools/ktzh/build_ktzh.py <шығару_бумасы>  → 9 нұсқа × (қаз, орыс) = 18 .docx
python3 tools/ktzh/build_ktzh.py --site          → materials/ktzh/{нұсқа}.docx, materials/ktzh/ru/{нұсқа}.docx + index.json (кабинеттен жүктеу)"""
import json, os, re, sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.section import WD_ORIENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SPEC = os.path.join(ROOT, 'tools/kmzh/v4/spec')
sys.path.insert(0, os.path.join(ROOT, 'tools/kmzh/v4'))
import kz  # noqa: E402
SITE = '--site' in sys.argv
OUT = os.path.join(ROOT, 'materials/ktzh') if SITE else (sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'out_ktzh'))
YEAR = '2026–2027'
VARS = {  # нұсқа: (сынып, бағыт kk, бағыт ru, апталық сағат)
    '7': (7, '', '', 2), '8': (8, '', '', 2), '9': (9, '', '', 2),
    '10-zhmb-2': (10, 'жаратылыстану-математикалық бағыт (ЖМБ)', 'естественно-математическое направление (ЕМН)', 2),
    '10-zhmb-3': (10, 'жаратылыстану-математикалық бағыт (ЖМБ)', 'естественно-математическое направление (ЕМН)', 3),
    '10-kgb-2': (10, 'қоғамдық-гуманитарлық бағыт (ҚГБ)', 'общественно-гуманитарное направление (ОГН)', 2),
    '11-zhmb-3': (11, 'жаратылыстану-математикалық бағыт (ЖМБ)', 'естественно-математическое направление (ЕМН)', 3),
    '11-kgb-2': (11, 'қоғамдық-гуманитарлық бағыт (ҚГБ)', 'общественно-гуманитарное направление (ОГН)', 2),
    '11-kgb-1': (11, 'қоғамдық-гуманитарлық бағыт (ҚГБ)', 'общественно-гуманитарное направление (ОГН)', 1),
}
T = {
    'kk': dict(title='Күнтізбелік-тақырыптық жоспар', subj='Пәні: Физика', grade='Сынып: {g}', dir='Бағыты: {d}',
               load='Оқу жүктемесі: аптасына {h} сағат, оқу жылында {n} сағат', year=f'Оқу жылы: {YEAR}',
               teacher='Мұғалімі: ______________________________',
               cols=['№', 'Бөлім', 'Сабақ тақырыбы', 'Оқу мақсаттары', 'Сағат', 'Күні', 'Ескерту'],
               q='{i}-тоқсан ({n} сағат)', total='Барлығы: {n} сағат',
               note='Ескерту: ҚТЖ Сабақтас сайтындағы сабақтар мен ҚМЖ-ға сәйкес жасалды; күндері – үлгі, мектеп кестесіне қарай түзетіледі.',
               fn='ҚТЖ_{g}-сынып{s}.docx'),
    'ru': dict(title='Календарно-тематическое планирование', subj='Предмет: Физика', grade='Класс: {g}', dir='Направление: {d}',
               load='Учебная нагрузка: {h} ч в неделю, {n} ч в учебном году', year=f'Учебный год: {YEAR}',
               teacher='Учитель: ______________________________',
               cols=['№', 'Раздел', 'Тема урока', 'Цели обучения', 'Часы', 'Дата', 'Примечание'],
               q='{i} четверть ({n} ч)', total='Итого: {n} ч',
               note='Примечание: КТП составлено в соответствии с уроками и КСП сайта Сабақтас; даты – примерные, уточняются по расписанию школы.',
               fn='КТП_{g}_класс{s}.docx'),
}
SUF = {'zhmb': ('_ЖМБ', '_ЕМН'), 'kgb': ('_ҚГБ', '_ОГН')}


def hours(disp):
    m = re.match(r'^(\d+)\s*[–-]\s*(\d+)$', disp)
    return int(m.group(2)) - int(m.group(1)) + 1 if m else 1


def quarter(d):
    return 1 if d < '2026-11-01' else 2 if d < '2027-01-07' else 3 if d < '2027-03-26' else 4


GEN = os.path.join(ROOT, 'tools/kmzh/gen')
SRC = {}  # нұсқа → {n: [бастапқы ҚТЖ-дағы мақсаттар]}
for f, keys in (('ktzh.json', {'7': '7', '8': '8', '9': '9'}), ('ktzh2.json', {'10': '10-zhmb-2', '11': '11-zhmb-3'}),
                ('ktzh_v2.json', None)):
    d = json.load(open(os.path.join(GEN, f), encoding='utf-8'))
    for k, lst in d.items():
        v = keys.get(k) if keys else k
        if v: SRC[v] = {x['n']: x.get('codes', []) for x in lst}
CODE = re.compile(r'^((?:\d+\s?\.\s?)+\d+)\.?\s*[–-]?\s*(.*)$')
LIST = re.compile(r'^(?:\d+(?:\.\d+)+)(?:\s*,\s*\d+(?:\.\d+)+)*$')


def clean(g):
    g = re.sub(r'\*\*|//', '', g).strip()
    m = CODE.match(g)
    return (re.sub(r'\s', '', m.group(1)), m.group(2).strip().rstrip('.;')) if m else (None, g)


def spec_goals(v, n, lang):
    p = os.path.join(SPEC, 'ru' if lang == 'ru' else '', f'{v}-{n}.k')
    return [clean(g) for g in kz.parse(p, v, lang).get('goals', [])] if os.path.exists(p) else []


TEXT = {'kk': {}, 'ru': {}}  # мақсат коды → мәтін (барлық спектерден)
for lang in TEXT:
    for f in os.listdir(os.path.join(SPEC, 'ru' if lang == 'ru' else '')):
        if f.endswith('.k'):
            b = f[:-2]; v, n = b.rsplit('-', 1)
            for c, t in spec_goals(v, int(n), lang):
                if c: TEXT[lang].setdefault(c, t)
REP = {'kk': 'Бөлім/тоқсан бойынша өтілген оқу мақсаттарын қайталау және бекіту',
       'ru': 'Повторение и закрепление целей обучения, изученных в разделе/четверти'}
PRAC = {'kk': 'Физикалық практикум: өтілген оқу мақсаттарын тәжірибеде қолдану',
        'ru': 'Физический практикум: применение изученных целей обучения на практике'}


def raw_goals(v, n, lang):
    gs = spec_goals(v, n, lang)
    if gs: return gs
    out = []
    for raw in SRC.get(v, {}).get(n, []):
        c, t = clean(raw)
        if c is None and LIST.match(t.replace(' ', '')):
            for cc in t.replace(' ', '').split(','):
                if TEXT[lang].get(cc): out.append((cc, TEXT[lang][cc]))
            continue
        if c and (lang == 'ru' or not t):
            t = TEXT[lang].get(c) or TEXT[lang].get(c.rstrip('.'))
            if not t: continue
        out.append((c, t))
    return out


def goals(v, n, lang, topic_kk='', prev=None):
    gs = raw_goals(v, n, lang)
    if not gs:
        tl = topic_kk.lower()
        if 'практикум' in tl: return [PRAC[lang]]
        if any(w in tl for w in ('қайталау', 'қатемен', 'қорытынды', 'жиынтық')) or prev is None: return [REP[lang]]
        return prev
    return [f'{c} – {t}' if c else t for c, t in gs]


def borders(tbl):
    tblPr = tbl._tbl.tblPr
    b = OxmlElement('w:tblBorders')
    for e in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        x = OxmlElement(f'w:{e}'); x.set(qn('w:val'), 'single'); x.set(qn('w:sz'), '4'); x.set(qn('w:color'), '000000'); b.append(x)
    tblPr.append(b)


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr(); s = OxmlElement('w:shd')
    s.set(qn('w:val'), 'clear'); s.set(qn('w:color'), 'auto'); s.set(qn('w:fill'), fill); tcPr.append(s)


def put(cell, text, bold=False, center=False, size=10):
    cell.text = ''
    lines = text if isinstance(text, list) else [text]
    for i, t in enumerate(lines):
        p = cell.paragraphs[0] if i == 0 else cell.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        if center: p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(t); r.bold = bold; r.font.size = Pt(size)


def build(v, lang, lessons):
    g, dk, dr, h = VARS[v]; t = T[lang]
    X = sorted([x for x in lessons if x['v'] == v], key=lambda x: x['n'])
    H = sum(hours(x['disp']) for x in X)
    doc = Document()
    st = doc.styles['Normal']; st.font.name = 'Times New Roman'; st.font.size = Pt(11)
    st.element.rPr.rFonts.set(qn('w:eastAsia'), 'Times New Roman')
    sec = doc.sections[0]
    sec.orientation = WD_ORIENT.LANDSCAPE; sec.page_width, sec.page_height = Cm(29.7), Cm(21)
    sec.left_margin = sec.right_margin = Cm(0.5); sec.top_margin = sec.bottom_margin = Cm(1.5)
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(t['title']); r.bold = True; r.font.size = Pt(14)
    head = [t['subj'], t['grade'].format(g=g)]
    if dk: head.append(t['dir'].format(d=dk if lang == 'kk' else dr))
    head += [t['load'].format(h=h, n=H), t['year'], t['teacher']]
    for s in head:
        q = doc.add_paragraph(s); q.paragraph_format.space_after = Pt(0)
    doc.add_paragraph()
    W = [Cm(1.1), Cm(4.2), Cm(6.6), Cm(11.0), Cm(1.3), Cm(1.8), Cm(2.6)]
    tbl = doc.add_table(rows=1, cols=7); tbl.alignment = WD_TABLE_ALIGNMENT.CENTER; borders(tbl); tbl.autofit = False
    for i, w in enumerate(W): tbl.columns[i].width = w
    lay = OxmlElement('w:tblLayout'); lay.set(qn('w:type'), 'fixed'); tbl._tbl.tblPr.append(lay)
    for i, c in enumerate(tbl.rows[0].cells):
        put(c, t['cols'][i], bold=True, center=True); c.width = W[i]; shade(c, 'E7E6E6')
    tr = tbl.rows[0]._tr.get_or_add_trPr(); x = OxmlElement('w:tblHeader'); x.set(qn('w:val'), 'true'); tr.append(x)
    qn_cnt = {}
    for x in X: qn_cnt[quarter(x['date'])] = qn_cnt.get(quarter(x['date']), 0) + hours(x['disp'])
    curq, prev_b, bcell = None, None, None
    last_g, prev_b2 = None, None
    for x in X:
        qq = quarter(x['date'])
        if qq != curq:
            curq = qq; row = tbl.add_row().cells; m = row[0].merge(row[6])
            put(m, t['q'].format(i=qq, n=qn_cnt[qq]), bold=True, center=True); shade(m, 'F2F2F2'); prev_b = None
        row = tbl.add_row().cells
        for i, c in enumerate(row): c.width = W[i]
        topic = x.get('topic_ru') if lang == 'ru' else x['topic']
        bol = (x.get('bolim_ru') if lang == 'ru' else x['bolim']) or ''
        put(row[0], x['disp'], center=True)
        if bol == prev_b and bcell is not None:
            bcell = bcell.merge(row[1])
            for para in bcell.paragraphs[1:]:
                if not para.text.strip(): para._p.getparent().remove(para._p)
        else:
            put(row[1], bol); bcell = row[1]; prev_b = bol
        put(row[2], topic)
        gl = goals(v, x['n'], lang, x['topic'] + ' ' + x['bolim'], last_g if bol == prev_b2 else None); last_g, prev_b2 = gl, bol
        put(row[3], gl, size=9)
        put(row[4], str(hours(x['disp'])), center=True)
        d = x['date']; put(row[5], f'{d[8:10]}.{d[5:7]}' if d else '', center=True)
        put(row[6], '')
    row = tbl.add_row().cells; m = row[0].merge(row[6]); put(m, t['total'].format(n=H), bold=True)
    doc.add_paragraph()
    q = doc.add_paragraph(); r = q.add_run(t['note']); r.italic = True; r.font.size = Pt(9)
    var = v.split('-')
    s = ''
    if len(var) == 3:
        s = SUF[var[1]][0 if lang == 'kk' else 1] + (f'_{var[2]}сағ' if lang == 'kk' else f'_{var[2]}ч')
    name = t['fn'].format(g=g, s=s)
    f = os.path.join(OUT, 'ru' if lang == 'ru' else '', f'{v}.docx') if SITE else os.path.join(OUT, name)
    os.makedirs(os.path.dirname(f), exist_ok=True); doc.save(f); return f, H, name


if __name__ == '__main__':
    L = json.load(open(os.path.join(ROOT, 'public/lessons.json'), encoding='utf-8'))
    idx = {'kk': {}, 'ru': {}}
    for v in VARS:
        for lang in ('kk', 'ru'):
            f, h, name = build(v, lang, L); idx[lang][v] = name; print(f, h)
    if SITE:
        json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
