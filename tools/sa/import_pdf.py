#!/usr/bin/env python3
"""Дайын БЖБ/ТЖБ PDF-терін сайтқа қою (бұрынғы docx БЖБ/ТЖБ-лардың орнына).

Қолданылуы:
  python3 tools/sa/import_pdf.py <7–9 бумасы> <10–11 бумасы>
Бумалардың құрылымы (архивтен ашылған күйі):
  <7–9>/7-сынып/1-тоқсан/7-сынып БЖБ 1 - оқушыға.pdf, … - мұғалімге.pdf, 7-сынып ТЖБ 1-тоқсан - …
  <10–11>/10-сынып ЖМБ 3 сағат/2-тоқсан/10-сынып ЖМБ БЖБ 4 - оқушыға.pdf, …

Әр БЖБ/ТЖБ → бір PDF: алдымен «оқушыға» парақтары (екі нұсқа), соңында «мұғалімге» (жауаптар, балл қою).
Сабаққа байлау: бұрынғы манифесттегі сол БЖБ/ТЖБ нөмірі тұрған сабақ (ҚТЖ бойынша).
Бұрынғы БЖБ-сы бар, бірақ жаңа жинақта жоқ сабақтан БЖБ алынады (мыс. 11 ҚГБ 2 сағ, 54-сабақ).
Шығатыны: materials/<бума>/sa_NNN.pdf, materials/manifest.json, public/lessons.json, public/pv/<hash>/*.webp, materials/previews.json.
"""
import glob, hashlib, json, os, re, subprocess, sys, tempfile
from PIL import Image

H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(H, '../..'))
S, TAG, W = 'sabaqtas-pv-7f3a91', 'sa-pdf1', 910  # превью: ҚМЖ превьюлерімен бірдей тұз
LOW, HIGH = sys.argv[1], sys.argv[2]
SRC = {
    '7': f'{LOW}/7-сынып', '8': f'{LOW}/8-сынып', '9': f'{LOW}/9-сынып',
    '10-zhmb-2': f'{HIGH}/10-сынып ЖМБ 2 сағат', '10-zhmb-3': f'{HIGH}/10-сынып ЖМБ 3 сағат', '10-kgb-2': f'{HIGH}/10-сынып ҚГБ 2 сағат',
    '11-zhmb-3': f'{HIGH}/11-сынып ЖМБ 3 сағат', '11-kgb-1': f'{HIGH}/11-сынып ҚГБ 1 сағат', '11-kgb-2': f'{HIGH}/11-сынып ҚГБ 2 сағат',
}
# Бұрынғы манифестте нөмірленуі ҚТЖ-дан ауытқыған бағыттар: БЖБ k → сабақ (ҚТЖ тақырыптарындағы «БЖБ №k» бойынша)
BJB_AT = {'11-kgb-2': [3, 5, 14, 22, 31, 39, 49, 66]}

man_p, pv_p = f'{ROOT}/materials/manifest.json', f'{ROOT}/materials/previews.json'
man, prev = json.load(open(man_p)), json.load(open(pv_p))


def key_of(name):
    m = re.match(r'(БЖБ|ТЖБ)_(\d+)', name)
    return m and m.group(1) + m.group(2)


def text1(pdf):
    return subprocess.run(['pdftotext', '-l', '1', pdf, '-'], capture_output=True, text=True, check=True).stdout


def clean(s):
    return re.sub(r'_+', '_', re.sub(r'[^\w–-]+', '_', s)).strip('_')


total, dropped = 0, []
for v, src in SRC.items():
    grade = v.split('-')[0]
    old = {}  # 'БЖБ3' → n
    for k, e in man.items():
        if not k.startswith('ru:') and k.split(':')[0] == v and 'sa' in e:
            old[key_of(e['sa']['name'])] = int(k.split(':')[1])
    new = {}
    for f in glob.glob(f'{src}/*/*оқушыға.pdf'):
        b = os.path.basename(f)
        m = re.search(r'БЖБ (\d+)', b) or re.search(r'ТЖБ (\d+)-тоқсан', b)
        kk = ('БЖБ' if 'БЖБ' in b else 'ТЖБ') + m.group(1)
        teacher = f.replace('оқушыға.pdf', 'мұғалімге.pdf')
        assert os.path.exists(teacher), teacher
        new[kk] = (f, teacher)
    place = dict(old)
    if v in BJB_AT:
        place = {k: n for k, n in old.items() if k.startswith('ТЖБ')}
        place.update({f'БЖБ{i}': n for i, n in enumerate(BJB_AT[v], 1)})
    missing = set(new) - set(place)
    assert not missing, (v, missing)
    keep = {place[k] for k in new}
    # жаңа жинақта жоқ БЖБ/ТЖБ: сабақтан алынады
    for k, n in old.items():
        if n not in keep:
            e = man[f'{v}:{n}']; p = prev.pop(f'{v}:{n}:sa', None)
            if os.path.exists(f'{ROOT}/materials/{e["sa"]["path"]}'): os.remove(f'{ROOT}/materials/{e["sa"]["path"]}')
            if p: subprocess.run(['rm', '-rf', f'{ROOT}/public/pv/{p["dir"]}'])
            del e['sa']; dropped.append((v, n)); print(f'  {v}:{n} — {k} алынды (жаңа жинақта жоқ)')
    for kk, (stu, tea) in sorted(new.items(), key=lambda x: place[x[0]]):
        n = place[kk]; e = man[f'{v}:{n}']
        folder = (e.get('sa') or e.get('kmzh'))['path'].split('/')[0]
        # ескі файл мен превьюді өшіру
        if e.get('sa'):
            op = f'{ROOT}/materials/{e["sa"]["path"]}'
            if os.path.exists(op): os.remove(op)
        p = prev.pop(f'{v}:{n}:sa', None)
        if p: subprocess.run(['rm', '-rf', f'{ROOT}/public/pv/{p["dir"]}'])
        path = f'{folder}/sa_{n:03d}.pdf'
        subprocess.run(['pdfunite', stu, tea, f'{ROOT}/materials/{path}'], check=True)
        if kk.startswith('БЖБ'):
            t = re.search(r'«([^»]+)»', text1(stu).replace('\n', ' '))
            name = f'БЖБ_{kk[3:]}_{clean(t.group(1)) if t else ""}_{grade}-сынып.pdf'.replace('__', '_')
        else:
            name = f'ТЖБ_{kk[3:]}-тоқсан_{grade}-сынып.pdf'
        e['sa'] = {'path': path, 'name': name}
        # превью: барлық бет (жазылымсыз тек 1-беті ашылады — мұғалім парағы соңында)
        h = hashlib.sha256((S + path).encode()).hexdigest()[:20]
        out = f'{ROOT}/public/pv/{h}'; os.makedirs(out, exist_ok=True)
        for f in glob.glob(f'{out}/*.webp'): os.remove(f)
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(['pdftoppm', '-r', '110', '-png', f'{ROOT}/materials/{path}', f'{tmp}/p'], check=True)
            files = []
            for i, pp in enumerate(sorted(glob.glob(f'{tmp}/p*.png')), 1):
                im = Image.open(pp).convert('RGB')
                if im.width > W: im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
                fn = f"{i}-{hashlib.sha256((S + path + TAG + str(i)).encode()).hexdigest()[:10]}.webp"
                im.save(f'{out}/{fn}', 'WEBP', quality=62, method=5); files.append(fn)
        prev[f'{v}:{n}:sa'] = {'dir': h, 'files': files, 'w': im.width, 'h': im.height}
        total += 1
        print(f'  {v}:{n:<3} {kk:6} → {name} ({len(files)} бет)')

json.dump(man, open(man_p, 'w'), ensure_ascii=False, indent=1)
# сабақтар тізімінде «БЖБ/ТЖБ» белгісін алу
lp = f'{ROOT}/public/lessons.json'; les = json.load(open(lp))
for l in les:
    if (l['v'], l['n']) in dropped: l.pop('sa', None)
json.dump(les, open(lp, 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(prev, open(pv_p, 'w'), ensure_ascii=False, separators=(',', ':'))
print('барлығы:', total)
