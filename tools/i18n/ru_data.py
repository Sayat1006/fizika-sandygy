#!/usr/bin/env python3
"""Орысша КСП-ны сайт деректеріне қосады (spec/ru/*.k бойынша):
  materials/manifest.json  → 'ru:{v}:{n}': {date, kmzh: {path: ru/{v}/kmzh_NNN.docx, name}}
  materials/plans.json     → 'ru:{v}:{n}': тақтаның кезеңдері (орысша)
  public/lessons.json      → әр сабаққа topic_ru, bolim_ru, ru: ['kmzh']
Превьюлер: python3 tools/kmzh/v4/previews.py ru/7
Іске қосу (репо түбірінен): python3 tools/i18n/ru_data.py"""
import glob, json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
V4 = os.path.join(ROOT, 'tools/kmzh/v4'); sys.path.insert(0, V4); import kz

def plain(s):
    s = re.sub(r'\{\{(.*?)\}\}', r'(→ \1)', s)
    return re.sub(r'\s+', ' ', s.replace('**', '').replace('//', '')).strip()

def items(lst):
    out = []
    for t in lst:
        if isinstance(t, str): out.append(plain(t))
        elif 'num' in t: out += [f'{i}) {plain(x)}' for i, x in enumerate(t['num'], 1)]
        elif 'formula' in t: out.append(' ; '.join([t['formula'], *t.get('parts', [])]))
        elif 'table' in t: out += [' | '.join(r) for r in [t['table']['head'], *t['table']['rows']] if any(r)]
    return out

def safe(s): return re.sub(r'[\\/:*?"<>|]', '', s).replace(' ', '_')

man_p, plans_p, les_p = f'{ROOT}/materials/manifest.json', f'{ROOT}/materials/plans.json', f'{ROOT}/public/lessons.json'
man, plans, les = (json.load(open(p, encoding='utf-8')) for p in (man_p, plans_p, les_p))
done = 0
for k in sorted(glob.glob(f'{V4}/spec/ru/*.k')):
    base = os.path.basename(k)[:-2]
    sp = kz.parse(k, base.rsplit('-', 1)[0], 'ru')
    v, n = str(sp['v']), int(sp['n'])
    path = f'ru/{v}/kmzh_{n:03d}.docx'
    if not os.path.exists(f'{ROOT}/materials/{path}'): print('нет файла', path); continue
    kk = man.get(f'{v}:{n}', {})
    topic = sp['topic'].strip().rstrip('.')
    old = man.get(f'ru:{v}:{n}', {})  # орысша слайдтар (tools/deck/build_ru.py) сақталады
    man[f'ru:{v}:{n}'] = {**old, 'date': kk.get('date', ''), 'kmzh': {'path': path, 'name': f'КСП_{v.split("-")[0]}_{n:02d}_{safe(topic)}.docx'}}
    st = []
    for s in sp['stages']:
        m = re.findall(r'\d+', s.get('time', ''))
        mins = int(m[1]) - int(m[0]) if len(m) >= 2 else 5
        st.append({'stage': s['name'], 'min': mins, 'sub': s.get('slides', ''),
                   'teacher': items(s.get('teacher', [])), 'student': items(s.get('student', []))})
    plans[f'ru:{v}:{n}'] = st
    for l in les:
        if l['v'] == v and l['n'] == n:
            l['topic_ru'], l['bolim_ru'], l['ru'] = topic, sp['bolim'].strip(), [k for k in ('kmzh', 'pres', 'ws') if k in man[f'ru:{v}:{n}']]
    done += 1
json.dump(man, open(man_p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(plans, open(plans_p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(les, open(les_p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('готово:', done)
