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
SCENES = set(re.findall(r"^  '([\w-]+:\d+)'", _src('sahna/scenes.ts'), re.M))
MISSIONS = {k: (a, b) for k, a, b in re.findall(r"^add\('([\w-]+:\d+)', \['([^']+)', '([^']+)'\]", _src('missiya/missions.ts'), re.M)}
LAB = {v.strip("'"): dict(re.findall(r"(\d+): '([\w-]+)'", b)) for v, b in re.findall(r"^  ('?[\w-]+'?): \{([^}]*)\},$", _src('lib/config.ts').split('LAB3D', 1)[1].split('};', 1)[0], re.M)}
SCENE_IMG = {'8:4': 'heat', '7:44': 'archi', '8:37': 'ohm', '8:54': 'ecl', '8:58': 'refr'}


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
        more.append(dict(what='missiya', kind=(f'Миссия: «{MISSIONS[key][0]}»', f'Миссия: «{MISSIONS[key][1]}»')[k], img=f'show/missiya-{key.replace(":", "-")}.webp', login=key != '8:37'))  # 8:37 — ашық үлгі
    e = lab(key)
    if e:
        more.append(dict(what=e, kind=('3D зертхана', '3D-лаборатория')[k], img=f'lab-img/{e}.webp', login=False))
    return dict(game=dict(what='oiyn', name=NAMES[g][k], img=f'show/oiyn-{g}.webp'), more=more[:2])
