"""Орысша .pptx: дайын презентациядағы қазақша жазуларды (жинағыштың өз жазулары — «Сұрақ», «1 тор» т.б.)
орысшаға ауыстырады. Слайд мазмұны materials/decks/ru/*.json-нан келеді, мұнда тек қалғаны.
Сөздік — тақтаныкімен ортақ (web/src/app/deck/ru.ts: RU, WORDS) + осы файлдағы EXTRA."""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
TS = os.path.join(HERE, '../../web/src/app/deck/ru.ts')
KK = re.compile(r'[ӘәҒғҚқҢңӨөҰұҮүҺһІі]|\b(Жоқ|Мектеп|Жол|Саябақ|тор|Мәре|Сұрақ)\b')

EXTRA = {
    'Сұрақ': 'Вопрос', '✕  Қате пікір': '✕  Миф', '✓  Шындығында': '✓  На самом деле', 'ЖАУАБЫ': 'ОТВЕТ',
    'Жауабы\n': 'Ответ\n', 'ТАПСЫРМА\n': 'ЗАДАНИЕ\n', 'Суретпен жұмыс': 'Работа с рисунком',
    'Суретте не бейнеленген?': 'Что изображено на рисунке?', 'Қандай физикалық шамалар көрсетілген?': 'Какие физические величины показаны?',
    'Олар қалай байланысқан?': 'Как они связаны?', 'Өз сөзіңмен түсіндір.': 'Объясни своими словами.',
    'Скаляр': 'Скалярная', 'Векторлық': 'Векторная', '\nтек сан мәні': '\nтолько числовое значение', '\nсан + бағыт': '\nчисло + направление',
    'Жол': 'Путь',
}
# мәтін ішіндегі бөліктер (f-жолдар)
PARTS = [('Оқу мақсаты: ', 'Цель обучения: '), ('1 тор = ', '1 клетка = '), (' деңгейі', ' уровень'),
         (' тор оңға', ' кл. вправо'), (' тор солға', ' кл. влево'), (' тор жоғары', ' кл. вверх'), (' тор төмен', ' кл. вниз'),
         ('Түсінемін', 'Понимаю'), ('Қолданамын', 'Применяю'), ('Талдаймын', 'Анализирую')]


def _load():
    src = open(TS, encoding='utf-8').read()
    ru = dict(re.findall(r'^\s*"((?:[^"\\]|\\.)*)":\s*"((?:[^"\\]|\\.)*)",?\s*$', src.split('const WORDS')[0], re.M))
    words = json.loads(re.search(r'const WORDS[^=]*=\s*(\{.*?\});', src, re.S).group(1))
    return {json.loads(f'"{k}"'): json.loads(f'"{v}"') for k, v in ru.items()}, words


RU, WORDS = _load()
RU.update(EXTRA)
WORD_RE = re.compile(r'(?<![^\W\d_])(?<!_)(' + '|'.join(map(re.escape, sorted(WORDS, key=len, reverse=True))) + r')(?![^\W\d_])')


def tr(s):
    if not re.search('[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]', s):
        return s
    t = s.strip()
    if t in RU:
        return s.replace(t, RU[t]) if t else s
    if s in RU:
        return RU[s]
    for a, b in PARTS:
        s = s.replace(a, b)
    return WORD_RE.sub(lambda m: WORDS[m.group(1)], s)


def translate(prs):
    """барлық мәтін бөліктерін (run) аударады; қазақ әрпі қалған жолдарды қайтарады"""
    left = []

    def frames(shapes):
        for sh in shapes:
            if sh.shape_type == 6:  # топ
                yield from frames(sh.shapes)
            if getattr(sh, 'has_text_frame', False) and sh.has_text_frame:
                yield sh.text_frame
            if getattr(sh, 'has_table', False) and sh.has_table:
                for row in sh.table.rows:
                    for c in row.cells:
                        yield c.text_frame
    for sl in prs.slides:
        for tf in frames(sl.shapes):
            for p in tf.paragraphs:
                for r in p.runs:
                    r.text = tr(r.text)
                    if KK.search(r.text):
                        left.append(r.text)
    return left
