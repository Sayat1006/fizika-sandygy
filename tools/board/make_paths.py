#!/usr/bin/env python3
"""«Сабақ жолы» (тақта): ҚМЖ-ның «Сабақтың барысы» кестесінен кезеңдер, минуттар және слайд аралықтары.

    python3 tools/board/make_paths.py      # materials/*/kmzh_*.docx → materials/paths.json

Кілт: '8:5' / 'ru:8:5'. Мән: [{"s": кезең, "a": басталу минуты, "b": аяқталу минуты, "f": бірінші слайд, "l": соңғы слайд, "d": [мұғалімнің әрекеті]}]
ҚМЖ қайта жиналса (tools/kmzh/v4/make.py), осыны да іске қосыңыз.
"""
import html, json, os, re, sys, zipfile
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
MIN = re.compile(r'^(\d+)\s*[–-]\s*(\d+)\s*мин$')
SL = re.compile(r'^Слайд\s*(\d+)(?:\s*[–-]\s*(\d+))?$')


def text(p):
    return html.unescape(re.sub(r'<[^>]+>', '', re.sub(r'<w:(?:tab|br)[^>]*/>', ' ', p))).strip()


def stages(path):
    x = zipfile.ZipFile(path).read('word/document.xml').decode()
    # кестенің ішіндегі кесте (формула қорабы) кезең жолын бөліп тастамауы үшін оның шекарасын аламыз
    out, cur = [], None
    for c in re.finditer(r'<w:p[ >].*?</w:p>|<w:tc[ >]', x, re.S):
        s = c.group(0)
        if s.startswith('<w:tc'):
            if cur:
                cur['c'] += 1
            continue
        t = text(s)
        if not t:
            continue
        m = MIN.match(t)
        if m:
            cur = {'s': prev, 'a': int(m[1]), 'b': int(m[2]), 'f': 0, 'l': 0, 'd': [], 'c': 0}
            out.append(cur)
        elif cur:
            k = SL.match(t)
            if k and not cur['f'] and cur['c'] == 0:
                cur['f'] = int(k[1]); cur['l'] = int(k[2] or k[1])
            elif cur['c'] == 1 and sum(map(len, cur['d'])) < 800:
                cur['d'].append(t)
        prev = t
    for s in out:
        s.pop('c')
    return out


def job(a):
    k, p = a
    try:
        return k, stages(os.path.join(ROOT, 'materials', p))
    except Exception as e:  # noqa: BLE001
        return k, str(e)


if __name__ == '__main__':
    man = json.load(open(os.path.join(ROOT, 'materials/manifest.json'), encoding='utf-8'))
    jobs = [(k, e['kmzh']['path']) for k, e in man.items() if e.get('kmzh')]
    with ProcessPoolExecutor() as ex:
        res = dict(ex.map(job, jobs, chunksize=20))
    bad = {k: v for k, v in res.items() if isinstance(v, str) or len(v) < 3 or v[0]['a'] != 0 or any(x['b'] != y['a'] for x, y in zip(v, v[1:]))}
    for k, v in list(bad.items())[:20]:
        print('ҚАТЕ', k, v if isinstance(v, str) else [(s['s'], s['a'], s['b'], s['f'], s['l']) for s in v])
    json.dump({k: v for k, v in res.items() if k not in bad}, open(os.path.join(ROOT, 'materials/paths.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('сабақ:', len(res), 'қате:', len(bad))
