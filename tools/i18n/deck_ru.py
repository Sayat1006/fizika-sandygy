"""Анимациялы презентацияның (materials/decks/{v}-{n}.json) орысша нұсқасы.

    python3 tools/i18n/deck_ru.py 7        # → materials/decks/ru/7-*.json

Аударма сөздігі: tools/i18n/deck/{v}.json ({"қазақша жол": "орысша жол"}).
Деккадағы әр мәтін сөздіктен ауыстырылады; art, url, qr, сан т.б. өзгермейді.
Сөздікте жоқ жол болса, тізімі шығарылады да, файл жазылмайды.
"""
import glob, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
DECKS = os.path.join(REPO, 'materials', 'decks')
SKIP = {'art', 'url', 'qr', 't', 'level', 'illus', 'flip', 'ok'}
KK = re.compile('[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]')


def tr(o, D, miss, k=''):
    if isinstance(o, str):
        if k in SKIP or o.startswith(('data:', 'http')) or not KK.search(o): return o
        if o in D: return D[o]
        miss.add(o); return o
    if isinstance(o, dict): return {kk: tr(v, D, miss, kk) if kk not in ('v', 'n', 'grade', 'ver') else v for kk, v in o.items()}
    if isinstance(o, list): return [tr(v, D, miss, k) for v in o]
    return o


def main(v):
    D = json.load(open(os.path.join(HERE, 'deck', f'{v}.json'), encoding='utf-8'))
    out = os.path.join(DECKS, 'ru'); os.makedirs(out, exist_ok=True)
    miss, done = set(), {}
    for f in sorted(glob.glob(os.path.join(DECKS, f'{v}-*.json'))):
        name = os.path.basename(f)
        if not re.fullmatch(rf'{re.escape(v)}-\d+\.json', name): continue
        done[name] = tr(json.load(open(f, encoding='utf-8')), D, miss)
    if miss:
        print('сөздікте жоқ:', len(miss)); [print(' ', m[:100]) for m in sorted(miss)[:40]]; sys.exit(1)
    for name, d in done.items():
        json.dump(d, open(os.path.join(out, name), 'w', encoding='utf-8'), ensure_ascii=False)
    if v == '7':  # басты беттегі үлгі тақта (web/src/app/ui/HeroBoard.tsx)
        json.dump(done['7-5.json'], open(os.path.join(REPO, 'public', 'demo', 'deck_ru.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print('готово:', len(done))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '7')
