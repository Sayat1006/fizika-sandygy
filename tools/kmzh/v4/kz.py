#!/usr/bin/env python3
"""Қысқа мәтіндік формат (.k) → ҚМЖ v4 spec (dict).
Жолдар:
  n 3 | topic … | bolim … | value … | goal … (бірнеше) | aim … | scale …   (topic/bolim/goal/value бос болса – lessons.json мен деректен)
  == Кезең | 0–5 мин | Слайд 1–3          (бірінші кезеңге QR автоматты)
  t мәтін · t# нөмірлі · t! сурет w h [қолтаңба] · tf формула ;; түсіндірме ;; … · tt бас|бас · tr ұяшық|ұяшық · ts кіші мәтін
  s оқушы · a бағалау · r ресурс
  k … (кілт: k k# k! kt kr kf) · rub критерий | балл
  w … (жұмыс парағы: w w# w! wt wr wf, wl N – сызық, wg – тор)
"""
import json, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
FIX = {'салыстырма-лылығы': 'салыстырмалылығы', 'жылдам-дығы': 'жылдамдығы', 'мағына-сын': 'мағынасын', '7.1.3.1-': '7.1.3.1 –', '7.2.4.4–': '7.2.4.4 –'}

def auto(v, n):
    L = [l for l in json.load(open(f'{ROOT}/public/lessons.json')) if str(l['v']) == str(v) and l['n'] == n][0]
    out = {'topic': re.sub(r'"([^"]+)"', r'«\1»', L['topic']), 'bolim': L['bolim'].replace(' - ', ' – ')}
    try: d = json.load(open(f'{ROOT}/materials/decks/{v}-{n}.json'))
    except Exception: return out
    c = d['slides'][0].get('notes', '')
    m = re.search(r'Құндылық:\s*([^.]+)\.\s*(.*)', c)
    if m: out['value'] = f'«Адал азамат» бағдарламасы: **{m.group(1).strip()}.** {m.group(2).strip()}'
    out['goals'] = goals(d)
    return out

CODE = r'\d+\.\s*\d+\.\s*\d+\.\s*\d+'
def goals(d):
    """Оқу мақсаттары: «Мақсат» слайдының ескертпесінен. Код ішіндегі бос орын («9.2.2. 4»), сызықшасыз жазу да танылады;
    коды жоқ сабақта (қайталау, практикум) сол мәтіннің өзі алынады."""
    a = next((s.get('notes', '') for s in d['slides'] if s.get('t') == 'aims'), '')
    a = re.split(r'Бағалау критерийі|Критери[йи] оценивания', a)[0]
    a = re.sub(r'^\s*(Оқу мақсаты|Цель обучения):', '', a).strip()
    for k, x in FIX.items(): a = a.replace(k, x)
    out = []
    for g in re.split(r';;|;\s*(?=\d+\.\s*\d)', a):
        g = g.strip(' ;')
        r = re.match(rf'({CODE}\s*[–-]\s*{CODE})\s*[–-]\s*(.*)', g, re.S)  # «8.5.1.1–8.5.1.16 – …»
        if r: out.append(f"**{re.sub(r'\s', '', r.group(1)).replace('-', '–')}** – {r.group(2).strip().rstrip('.;:')}."); continue
        m = re.match(rf'({CODE})\.?\s*[–-]?\s*(?:[–-]\s*)?(\D.*)', g, re.S)
        if m: out.append(f"**{re.sub(r'\s', '', m.group(1))}** – {m.group(2).strip().rstrip('.;:')}.")
    if not out and a and not re.match(CODE, a):
        t = re.sub(r'\s*\((КТЖ-да|код цели)[^)]*\)', '', a).strip(' .;'); out = [t[0].upper() + t[1:] + '.']
    return out

def blk(kind, x):
    if kind == '': return x
    if kind == '#': return {'num': [x]}
    if kind == 's': return {'small': x}
    if kind == '!':
        p = x.split(None, 3); b = {'img': p[0], 'w': int(p[1]), 'h': int(p[2])}
        if len(p) > 3: b['cap'] = p[3]
        return b
    if kind == 'f':
        p = [y.strip() for y in x.split(';;')]; return {'formula': p[0], 'parts': p[1:]}
    if kind == 'l': return {'lines': int(x or 1)}
    if kind == 'g': return {'grid': True}
    raise ValueError(kind)

def add(lst, kind, x):
    if kind == '#' and lst and isinstance(lst[-1], dict) and 'num' in lst[-1]: lst[-1]['num'].append(x); return
    if kind == 't':
        lst.append({'table': {'head': [h.strip() for h in x.split('|')], 'rows': [], 'size': 21}}); return
    if kind == 'r':
        lst[-1]['table']['rows'].append([c.strip() for c in x.split('|')]); return
    lst.append(blk(kind, x))

def parse(path, v='7', lang='kk'):
    sp = {'grade': int(str(v).split('-')[0]), 'v': v, 'stages': [], 'rubric': [], 'aims': [], 'goals': []}
    key, ws, st = [], [], None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.lstrip().startswith('//#'): continue
        if line.startswith('=='):
            p = [y.strip() for y in line[2:].split('|')]
            st = {'name': p[0], 'time': p[1], 'slides': p[2] if len(p) > 2 else '', 'teacher': [], 'student': [], 'assess': [], 'res': []}
            if not sp['stages']: st['qr'] = True
            sp['stages'].append(st); continue
        m = re.match(r'(\S+)\s?(.*)', line); tag, x = m.group(1), m.group(2).strip()
        if tag == 'n': sp['n'] = int(x)
        elif tag == 'noqr': sp['noqr'] = True
        elif tag in ('topic', 'bolim', 'value', 'scale'): sp[tag] = x
        elif tag == 'goal': sp['goals'].append(x)
        elif tag == 'aim': sp['aims'].append(x)
        elif tag == 'rub':
            a, b = x.rsplit('|', 1); b = b.strip(); sp['rubric'].append([a.strip(), int(b) if b.lstrip('-').isdigit() else b])
        elif tag in ('s', 'a', 'r'): st[{'s': 'student', 'a': 'assess', 'r': 'res'}[tag]].append(x)
        elif tag[0] in 'tkw' and len(tag) <= 2:
            lst = st['teacher'] if tag[0] == 't' else key if tag[0] == 'k' else ws
            add(lst, tag[1:] if len(tag) > 1 else '', x)
        else: raise ValueError(f'{path}: {line}')
    a = auto(v, sp['n']) if lang == 'kk' else {}
    if lang == 'ru' and not sp['goals']:
        dk = f"{ROOT}/materials/decks/ru/{v}-{sp['n']}.json"
        if os.path.exists(dk): a = {'goals': goals(json.load(open(dk)))}
    for k in ('topic', 'bolim', 'value'):
        sp.setdefault(k, a.get(k, ''))
    if not sp['goals']: sp['goals'] = a.get('goals', [])
    if sp.pop('noqr', False) and sp['stages']: sp['stages'][0]['qr'] = False
    if key:
        imgs = [b for b in key if isinstance(b, dict) and 'img' in b]
        sp['key'] = {'left': [b for b in key if b not in imgs]}
        if imgs: sp['key']['img'] = imgs[0]
    if ws: sp['ws'] = ws
    return sp

if __name__ == '__main__':
    import sys; print(json.dumps(parse(sys.argv[1]), ensure_ascii=False, indent=1))
