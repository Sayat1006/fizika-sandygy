"""«Сабақта ашу»: сабақтың сайттағы құралдары (ойын, тірі сахна, миссия, 3D зертхана).

Презентациядағы сілтемелі слайд (build_pptx3.py) пен жұмыс парағының QR-коды (ws/build_ws.py) осыны оқиды.
Тізімнің түпкі орны — сайттың өзі: oiyn/games.ts, sahna/scenes.ts, missiya/missions.ts, lib/config.ts (LAB3D).
Сілтеме: /go/{p|w}/{сабақ}/{не} — p: презентациядан, w: жұмыс парағынан. Файл мұғалімнің қолында қалады,
сондықтан бұл мекенжайлар өзгермеуі керек (web/src/app/pages/Go.tsx).
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
APP = os.path.join(REPO, 'web/src/app')
SITE = 'https://sabaqtas-kz.vercel.app'


def _src(p):
    return open(os.path.join(APP, p), encoding='utf-8').read()


_g = _src('oiyn/games.ts')
NAMES = {k: (a, b) for k, a, b in re.findall(r"(\w+): \['([^']+)', '([^']+)'\]", _g.split('NAMES', 1)[1].split('};', 1)[0])}
GAMES = dict(re.findall(r"'([\w-]+:\d+)': '(\w+)'", _g))
_s = _src('sahna/scenes.ts')
# сабақ → сахнаның суреті: әр сабақтан кейінгі бірінші import('./<қапшық>/…')
SCENE_IMG = {k: f for k, f in re.findall(r"'((?:\d|1[01]-[\w-]+):\d+)'(?:(?!'(?:\d|1[01]-[\w-]+):\d+': )[\s\S])*?import\('\./(\w+)/", _s.split('SCENES', 1)[1])}
SCENES = set(SCENE_IMG)
MISSIONS = {k: (a, b) for k, a, b in re.findall(r"^add\('([\w-]+:\d+)', \['([^']+)', '([^']+)'\]", _src('missiya/missions.ts'), re.M)}
MIS_IMG = {k: k for k in MISSIONS}
for _k, _a, _b in re.findall(r"^for \(const k of \[([^\]]+)\]\) add\(k, \['([^']+)', '([^']+)'\]", _src('missiya/missions.ts'), re.M):  # бір миссия — бірнеше бағыт
    _ks = re.findall(r"'([^']+)'", _k)
    for _x in _ks:
        MISSIONS[_x], MIS_IMG[_x] = (_a, _b), _ks[0]
LAB = {v.strip("'"): dict(re.findall(r"(\d+): '([\w-]+)'", b)) for v, b in re.findall(r"^  ('?[\w-]+'?): \{([^}]*)\},$", _src('lib/config.ts').split('LAB3D', 1)[1].split('};', 1)[0], re.M)}


def url(src, key, what, lang='kk'):
    return f"{SITE}/go/{src}/{key.replace(':', '-')}/{what}" + ('?lang=ru' if lang == 'ru' else '')


def lab(key):
    v, n = key.split(':')
    t = next((x['topic'] for x in json.load(open(os.path.join(REPO, 'public/lessons.json'), encoding='utf-8')) if str(x['v']) == v and x['n'] == int(n)), '')
    m = re.search(r'№\s*(\d+)[\s.\-–]*зертханалық\s+жұмыс', t, re.I)
    return LAB.get(v, {}).get(m.group(1)) if m else None


def tools(key, lang='kk'):
    """сабақтың ойыны және басқа құралдары: {game: {...}, more: [{what, name, kind, img, login}]}; ойыны жоқ болса — None"""
    if key not in GAMES:
        return None
    k, g = (1 if lang == 'ru' else 0), GAMES[key]
    more = []
    if key in SCENES:
        more.append(dict(what='sahna', kind=('Тірі сахна', 'Живая сцена')[k], img=f'show/scene_{SCENE_IMG[key]}.webp', login=True))
    if key in MISSIONS:
        more.append(dict(what='missiya', kind=(f'Миссия: «{MISSIONS[key][0]}»', f'Миссия: «{MISSIONS[key][1]}»')[k], img=f'show/missiya-{MIS_IMG[key].replace(":", "-")}.webp', login=key != '8:37'))  # 8:37 — ашық үлгі
    e = lab(key)
    if e:
        more.append(dict(what=e, kind=('3D зертхана', '3D-лаборатория')[k], img=f'lab-img/{e}.webp', login=False))
    return dict(game=dict(what='oiyn', name=NAMES[g][k], img=f'show/oiyn-{g}.webp'), more=more[:2])
