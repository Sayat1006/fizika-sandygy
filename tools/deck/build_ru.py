"""Орысша слайдтар (.pptx) және олардың «Қарау» превьюлері:

    python3 tools/deck/build_ru.py 7          # 7-сыныптың барлығы
    python3 tools/deck/build_ru.py 7 7-5 7-29  # тек осылар

materials/decks/ru/{v}-{n}.json → materials/ru/{v}/pres_NNN.pptx (+ public/pv/<hash>/ WebP),
manifest 'ru:{v}:{n}'.pres, previews 'ru:{v}:{n}:pres', lessons.json → ru: [..., 'pres'].
Алдымен: python3 tools/i18n/deck_ru.py {v} (орысша презентация JSON) және tools/deck/art_png.py ru (суреттер).
"""
import glob, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from build_all import render  # noqa: E402


def safe(s): return re.sub(r'[\\/:*?"<>|«»]', '', s).strip().replace(' ', '_')


def main(v, only):
    mp, pj, lp = (os.path.join(REPO, p) for p in ('materials/manifest.json', 'materials/previews.json', 'public/lessons.json'))
    man, prev, les = (json.load(open(p, encoding='utf-8')) for p in (mp, pj, lp))
    jobs = []
    for dp in sorted(glob.glob(os.path.join(REPO, f'materials/decks/ru/{v}-*.json'))):
        key = os.path.basename(dp)[:-5]
        if only and key not in only:
            continue
        n = int(key.rsplit('-', 1)[1])
        e = man.get(f'ru:{v}:{n}')
        if not e:
            print('manifest-те ru жоқ (алдымен tools/i18n/ru_data.py):', key); continue
        topic = json.load(open(dp, encoding='utf-8'))['topic']
        e['pres'] = {'path': f'ru/{v}/pres_{n:03d}.pptx', 'name': f'Презентация_{v.split("-")[0]}_{n:02d}_{safe(topic)[:60]}.pptx'}
        jobs.append((dp, e['pres']['path'], f'ru:{v}:{n}:pres', 'ru'))
    with ProcessPoolExecutor(int(os.environ.get('JOBS', '4'))) as ex:
        for k, val in ex.map(render, jobs):
            prev[k] = val
    done = {j[2].rsplit(':', 1)[0] for j in jobs}
    for x in les:
        if f"ru:{x['v']}:{x['n']}" in done and 'pres' not in x.get('ru', []):
            x['ru'] = [*x.get('ru', []), 'pres']
    json.dump(prev, open(pj, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(man, open(mp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(les, open(lp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('дайын:', len(jobs))


if __name__ == '__main__':
    main(sys.argv[1], set(sys.argv[2:]))
