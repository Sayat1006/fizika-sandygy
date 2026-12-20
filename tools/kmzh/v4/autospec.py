#!/usr/bin/env python3
"""Слайд жинағынан ҚМЖ/КСП спегін (.k) жасау.

  python3 tools/kmzh/v4/autospec.py 9 1-69          # қазақша: spec/9-N.k
  python3 tools/kmzh/v4/autospec.py ru/9 1-69       # орысша:  spec/ru/9-N.k

Сабақ барысы, тапсырмалар, жауаптар, үй тапсырмасы, рефлексия – бәрі
materials/decks/[ru/]V-N.json жинағынан алынады. БЖБ/ТЖБ (СОР/СОЧ) тапсырмалары
бөлімнің (тоқсанның) алдыңғы сабақтарының тапсырмаларынан құралады.
Дайын .k файлды қолмен түзетуге болады: --force берілмесе, бар файл қайта жазылмайды.
"""
import json, os, re, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))

T = {
 'kk': dict(
  start='Сабақ басы', new='Жаңа тақырып', lab='Зертханалық жұмыс', prac='Практика', end='Қорытынды, рефлексия',
  bjb='БЖБ №{}', tjb='ТЖБ №{}', instr='Нұсқаулық', fin='Аяқтау, рефлексия',
  org='**Ұйымдастыру.** Сәлемдесу, сабаққа дайындықты тексеру. //Жұмыс түрі: ұжымдық, жұптық және жеке.//',
  recall='**Өткенді еске түсіру – «{}»:** {}',
  problem='**Проблемалық сұрақ (сл. {}):** //«{}»//',
  s_start='Болжам айтады, сабақ мақсаттарымен танысады.', fo='**ҚБ:** «Бас бармақ».',
  method='**«{}» әдісі:** {}', model='**Модель (сл. {}):** {}', link='**Виртуалды зертхана (сл. {}):** {} – параметрлерді өзгертіп, нәтижені бақылау.',
  chart='**Графикпен жұмыс (сл. {}):** «{}» графигін талдау.', s_new='Тірек конспект жазады, формулаларды дәптерге түсіреді.',
  oral='Ауызша – **1**', book='Оқулық: «{}»', slide='Слайд {}',
  equip='**Құралдар (сл. {}):** {}.', proc='**Жұмыс барысы (сл. {}):**', table='**Өлшеу кестесі (сл. {}):** дәптерге сызып, толтыру.',
  safety='**Қауіпсіздік ережесі:** құралдарды мұқият пайдалану, жұмыс орнын таза ұстау.',
  s_lab='Топта өлшейді, кестені толтырады.', a_meas='Өлшеу – **2**', a_calc='Есептеу – **2**', r_equip='Құрал-жабдықтар',
  quick='**Жылдам тексеріс (сл. {}):** {}', pmethod='**Практикалық жұмыс – «{}»:** {}', diff='**Саралау:** {}', sen='**ЕББҚ:** {}',
  pause='**Сергіту сәті – «{}»:** {}',
  bloom={'A': 'білу', 'B': 'қолдану', 'C': 'талдау'},
  s_prac='A-ны жұпта, B мен C-ны жеке орындайды.', s_prac2='A-ны жұпта, B-ны жеке орындайды.', res1='Қосымша 1',
  summary='**Қорытынды (сл. {}):** негізгі ұғымдарды атау – {}.',
  ai='**ЖИ-мен жұмыс (3 мин):** ChatGPT немесе Gemini-ден «{}» тақырыбы бойынша 3 тексеру сұрағын құрастыруды сұраймыз; жауаптарды оқулықпен салыстырып, ЖИ қатесін іздейміз.',
  home='**Үй тапсырмасы:** A – {}; B – {}; C – {}', refl='**Рефлексия «{}».** {}', fb='Кері байланыс: {}.',
  s_end='Қорытынды жасайды, өзін бағалайды.', total='Барлығы: **9**', ai_res='ChatGPT, Gemini',
  rub_quick='Жылдам тексеріс сұрақтарына дұрыс жауап береді',
  bjb_intro='**Жеке орындалады (15 мин).** Бөлім: «{}».', bjb_s='БЖБ-ны жеке орындайды.', bjb_a='**БЖБ: 12 балл**', bjb_r='БЖБ парағы',
  pts='//[{} балл]//', choose='Дұрыс жауапты таңда: {}', ans_sheet='**Жауап парағы ({}).**',
  scale12='11–12 – «өте жақсы», 8–10 – «жақсы», 5–7 – «қанағаттанарлық»',
  scale25='23–25 – «өте жақсы», 18–22 – «жақсы», 13–17 – «қанағаттанарлық»',
  tjb_org='**Ұйымдастыру.** Оқушылар жеке отырады. //Жұмыс түрі: жеке.//',
  tjb_rules='ТЖБ уақыты – 40 мин; тапсырмалар 2 нұсқада; балл қою тәртібі түсіндіріледі. 10 және 5 минут қалғанда ескертіледі.',
  tjb_sen='**ЕББҚ оқушыларына:** терминдер сөздігі (қазақша – орысша), формулалар парағы; спецификацияға сәйкес бейімделген нұсқа.',
  tjb_s0='Нұсқаулықты тыңдайды.', tjb_a0='Нұсқаулықты түсінгенін ауызша тексеру', tjb_r0='ТЖБ спецификациясы',
  tjb_intro='**Тапсырмалар ҚР ОАМ «Бағалау шараларының спецификациясы» бойынша беріледі.** Төменде – //дайындыққа арналған үлгі нұсқа (25 балл)//:',
  tjb_s='ТЖБ-ны жеке орындайды.', tjb_a='**ТЖБ: 25 балл** (балл қою кестесі бойынша)', tjb_r='ТЖБ парағы', timer='Таймер',
  tjb_end='Жұмыстарды жинау. **Рефлексия «Бағдаршам».**', tjb_home='**Үй тапсырмасы:** ТЖБ-да қиын болған тапсырма түрлерін оқулықтан қайталау.',
  tjb_next='ТЖБ нәтижесі мен қателерді талдау келесі сабақта жүргізіледі.', tjb_s2='Жұмысын тапсырады, рефлексия жасайды.',
  self='Өзін-өзі бағалау', stickers='Стикерлер', sample='үлгі нұсқа',
  tjb_aim=['тоқсан бойы өткен ұғымдар мен заңдарды қолданады;', 'есептерді бірліктерді дұрыс пайдаланып шығарады;', 'тапсырмаларды берілген уақытта өз бетінше орындайды.'],
  bjb_aim='«{}» бөлімі бойынша БЖБ №{} тапсырмаларын орындайды.',
  ws_quick='**{}.** {}', ws_ans='Жауабы: ______',
 ),
 'ru': dict(
  start='Начало урока', new='Новая тема', lab='Лабораторная работа', prac='Практика', end='Закрепление, рефлексия',
  bjb='СОР №{}', tjb='СОЧ №{}', instr='Инструктаж', fin='Завершение, рефлексия',
  org='**Организационный момент.** Приветствие, проверка готовности к уроку. //Форма работы: коллективная, парная и индивидуальная.//',
  recall='**Повторение пройденного – «{}»:** {}',
  problem='**Проблемный вопрос (сл. {}):** //«{}»//',
  s_start='Высказывают предположения, знакомятся с целями урока.', fo='**ФО:** «Большой палец».',
  method='**Метод «{}»:** {}', model='**Модель (сл. {}):** {}', link='**Виртуальная лаборатория (сл. {}):** {} – изменять параметры и наблюдать результат.',
  chart='**Работа с графиком (сл. {}):** анализ графика «{}».', s_new='Составляют опорный конспект, записывают формулы в тетрадь.',
  oral='Устно – **1**', book='Учебник: «{}»', slide='Слайд {}',
  equip='**Оборудование (сл. {}):** {}.', proc='**Ход работы (сл. {}):**', table='**Таблица измерений (сл. {}):** начертить в тетради и заполнить.',
  safety='**Техника безопасности:** аккуратно обращаться с оборудованием, содержать рабочее место в порядке.',
  s_lab='Измеряют в группе, заполняют таблицу.', a_meas='Измерения – **2**', a_calc='Вычисления – **2**', r_equip='Оборудование',
  quick='**Быстрая проверка (сл. {}):** {}', pmethod='**Практическая работа – «{}»:** {}', diff='**Дифференциация:** {}', sen='**ООП:** {}',
  pause='**Физминутка – «{}»:** {}',
  bloom={'A': 'знание', 'B': 'применение', 'C': 'анализ'},
  s_prac='A выполняют в паре, B и C – индивидуально.', s_prac2='A выполняют в паре, B – индивидуально.', res1='Приложение 1',
  summary='**Итог (сл. {}):** назвать основные понятия – {}.',
  ai='**Работа с ИИ (3 мин):** просим ChatGPT или Gemini составить 3 проверочных вопроса по теме «{}»; сверяем ответы с учебником и ищем ошибки ИИ.',
  home='**Домашнее задание:** A – {}; B – {}; C – {}', refl='**Рефлексия «{}».** {}', fb='Обратная связь: {}.',
  s_end='Подводят итоги, оценивают себя.', total='Итого: **9**', ai_res='ChatGPT, Gemini',
  rub_quick='Правильно отвечает на вопросы быстрой проверки',
  bjb_intro='**Выполняется индивидуально (15 мин).** Раздел: «{}».', bjb_s='Выполняют СОР индивидуально.', bjb_a='**СОР: 12 баллов**', bjb_r='Лист СОР',
  pts='//[{} б.]//', choose='Выбери правильный ответ: {}', ans_sheet='**Лист ответов ({}).**',
  scale12='11–12 – «отлично», 8–10 – «хорошо», 5–7 – «удовлетворительно»',
  scale25='23–25 – «отлично», 18–22 – «хорошо», 13–17 – «удовлетворительно»',
  tjb_org='**Организационный момент.** Ученики сидят по одному. //Форма работы: индивидуальная.//',
  tjb_rules='Время СОЧ – 40 мин; задания в 2 вариантах; объясняется порядок выставления баллов. Предупреждение за 10 и 5 минут до конца.',
  tjb_sen='**Для учащихся с ООП:** словарь терминов (казахский – русский), лист формул; адаптированный вариант по спецификации.',
  tjb_s0='Слушают инструктаж.', tjb_a0='Устная проверка понимания инструкции', tjb_r0='Спецификация СОЧ',
  tjb_intro='**Задания выдаются по «Спецификации суммативного оценивания» МП РК.** Ниже – //образец варианта для подготовки (25 баллов)//:',
  tjb_s='Выполняют СОЧ индивидуально.', tjb_a='**СОЧ: 25 баллов** (по схеме выставления баллов)', tjb_r='Лист СОЧ', timer='Таймер',
  tjb_end='Сбор работ. **Рефлексия «Светофор».**', tjb_home='**Домашнее задание:** повторить по учебнику типы заданий, вызвавшие трудности в СОЧ.',
  tjb_next='Разбор результатов и ошибок СОЧ проводится на следующем уроке.', tjb_s2='Сдают работы, проводят рефлексию.',
  self='Самооценивание', stickers='Стикеры', sample='образец варианта',
  tjb_aim=['применяют понятия и законы, изученные в течение четверти;', 'решают задачи, правильно используя единицы измерения;', 'самостоятельно выполняют задания в отведённое время.'],
  bjb_aim='выполняют задания СОР №{1} по разделу «{0}».',
  ws_quick='**{}.** {}', ws_ans='Ответ: ______',
 ),
}
TJB = {}  # {сабақ нөмірі: ТЖБ нөмірі} – слайд жинағы жоқ «жиынтық бағалау» сабақтары


def set_tjb(v):
    TJB.clear()
    ls = sorted((l for l in json.load(open(f'{ROOT}/public/lessons.json', encoding='utf-8')) if str(l['v']) == v), key=lambda l: l['n'])
    for l in ls:
        if not os.path.exists(f'{ROOT}/materials/decks/{v}-{l["n"]}.json') and 'жиынтық' in l['topic'].lower():
            TJB[l['n']] = len(TJB) + 1
TOP_RU = 'Суммативное оценивание за четверть №{}'


def deck(lang, v, n):
    p = f'{ROOT}/materials/decks/{"ru/" if lang == "ru" else ""}{v}-{n}.json'
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None


def after(s, sep=' — '):
    return s.split(sep, 1)[1] if sep in s else s


def meth(note):
    """«M»: desc  →  (M, desc)"""
    m = re.match(r'\s*«([^»]+)»(?:\s*\([^)]*\))?:\s*(.*)', note)
    if m: return m.group(1), m.group(2).strip()
    if ': ' in note:
        a, b = note.split(': ', 1)
        if len(a) < 70: return a.strip().strip('«»'), b.strip()
    m = re.match(r'.*?«([^»]+)»(?:\s*\([^)]*\))?:\s*(.*)', note)
    return (m.group(1), m.group(2).strip()) if m else ('', note)


def clean(s):
    return re.sub(r'\.\.+', '.', s).strip()


def rng(a, b):
    return f'{a}–{b}' if b > a else f'{a}'


def img_line(art, lang):
    for d in (['tools/deck/art_ru'] if lang == 'ru' else []) + ['tools/deck/art']:
        p = f'{ROOT}/{d}/{art}.png'
        if os.path.exists(p):
            w, h = Image.open(p).size
            W = 230; return f't! {art}.png {W} {round(W * h / w)}'
    return None


def bjb_no(topic):
    m = re.search(r'(?:БЖБ|СОР)\s*№\s*(\d+)', topic)
    return int(m.group(1)) if m else None


def pool(lang, v, ns):
    """алдыңғы сабақтардың тапсырмалары: quiz + job"""
    Q, J = [], {'A': [], 'B': [], 'C': []}
    for n in ns:
        d = deck(lang, v, n)
        if not d: continue
        for q in d.get('quiz', []):
            Q.append((n, q))
        for s in d['slides']:
            if s['t'] == 'job' and s.get('answer') and not any(x['t'] == 'equip' for x in d['slides']): J[s['level']].append((n, s))
    return Q, J


def spread(lst, k):
    if len(lst) <= k: return lst
    return [lst[round(i * (len(lst) - 1) / (k - 1))] for i in range(k)] if k > 1 else [lst[len(lst) // 2]]


def assess_items(lang, v, ns, plan):
    """plan: [('Q',1),('A',2),...] → [(text, answer, pts, bloom, n)]"""
    L = T[lang]; Q, J = pool(lang, v, ns)
    need = {k: sum(1 for p in plan if p[0] == k) for k in 'QABC'}
    pick = {'Q': spread(Q, need['Q'])}
    for k in 'ABC': pick[k] = spread(J[k], need[k])
    # жетпесе – көрші деңгейден
    for k, alt in (('C', 'B'), ('B', 'A'), ('A', 'B')):
        while len(pick[k]) < need[k] and J[alt]:
            c = [x for x in J[alt] if x not in pick[alt] and x not in pick[k]]
            if not c: break
            pick[k].append(c[len(c) // 2])
    if any(len(pick[k]) < need[k] for k in 'QABC') and ns[0] > 1:
        return assess_items(lang, v, list(range(max(1, ns[0] - 6), ns[-1] + 1)), plan)
    out, idx = [], {k: 0 for k in 'QABC'}
    bl = {'Q': 'білу' if lang == 'kk' else 'знание', 'A': 'түсіну' if lang == 'kk' else 'понимание', 'B': L['bloom']['B'], 'C': L['bloom']['C']}
    for k, p in plan:
        n, x = pick[k][idx[k]]; idx[k] += 1
        if k == 'Q':
            q, opts, ans = x
            txt = q.rstrip() + ('' if q.rstrip()[-1:] in ':?' else ':') + ' ' + '  '.join(f'{"ABCD"[i]}) {o}' for i, o in enumerate(opts))
            out.append((txt, f'{"ABCD"[opts.index(ans)]}) {ans}', p, bl[k], n))
        else:
            out.append((x['q'], x['answer'].rstrip('.'), p, bl[k], n))
    return out


def short(s, n=70):
    s = s.rstrip('.?:')
    return s if len(s) <= n else s[:n].rsplit(' ', 1)[0] + '…'


def goals_of(lang, v, n):
    d = deck(lang, v, n)
    if not d: return []
    a = next((s.get('notes', '') for s in d['slides'] if s.get('t') == 'aims'), '')
    a = re.split('Бағалау критерийі|Критерий оценивания', a)[0]
    a = re.sub(r'^(Оқу мақсаты|Цель обучения):', '', a).strip()
    out = []
    for g in [g.strip(' ;') for g in re.split(r';;|;\s*(?=\d\.\d)', a) if g.strip(' ;')]:
        m = re.match(r'(\d+\.\d+\.\d+\.\d+)\s*[–-]\s*(.*)', g.replace('экспери-мент', 'эксперимент'))
        if m: out.append((m.group(1), m.group(2).rstrip('.;:')))
    return out


def header_ru(v, n, d, L):
    """орысша тақырып жолдары (қазақшада kz.py өзі толтырады)"""
    out = []
    kick = d['slides'][0].get('kicker', '') if d else ''
    out.append('bolim ' + kick.split('·', 1)[-1].strip())
    out.append('topic ' + re.sub(r'"([^"]+)"', r'«\1»', d.get('topic') or d['slides'][0]['title']).strip())
    c = d['slides'][0].get('notes', '')
    m = re.search(r'Ценность:\s*([^.]+)\.\s*(.*)', c)
    if m:
        x = m.group(1).strip(); out.append(f'value Программа «Адал азамат»: **{x[0].upper() + x[1:]}.** {m.group(2).strip()}')
    for c_, t in goals_of('ru', v, n): out.append(f'goal **{c_}** – {t}.')
    return out


def lower1(s):
    return s[0].lower() + s[1:] if s and not s[:2].isupper() else s


def lesson(lang, v, n):
    L = T[lang]; d = deck(lang, v, n); o = [f'n {n}']
    if n in TJB: return tjb(lang, v, n, L, o)
    S = d['slides']; topic = re.sub(r'"([^"]+)"', r'«\1»', d.get('topic') or S[0]['title']).strip()
    if lang == 'ru': o += header_ru(v, n, d, L)
    aims = next(s for s in S if s['t'] == 'aims')['items']
    bno = bjb_no(d.get('topic', ''))
    for a in aims[:3]: o.append('aim ' + lower1(a.rstrip('.')) + ';')
    if bno:
        o[-1] = o[-1].rstrip(';') + ';'
        bol = S[0].get('kicker', '').split('·', 1)[-1].strip()
        o.append('aim ' + (L['bjb_aim'].format(bol, bno)))
    else:
        o[-1] = o[-1].rstrip(';') + '.'
    idx = {i + 1: s for i, s in enumerate(S)}
    num = lambda t: [i for i, s in idx.items() if s['t'] == t]
    ask = num('ask')[0]; aimi = num('aims')[0]
    polls, jobs = num('poll'), num('job')
    sumi, homei, starsi, byei = (num('sum') or num('home'))[0], num('home')[0], num('stars')[0], num('bye')[0]
    theory = [i for i in range(aimi + 1, min(polls + jobs) if polls + jobs else sumi) if idx[i]['t'] not in ('equip', 'procedure', 'table')]
    labs = [i for i in idx if idx[i]['t'] in ('equip', 'procedure', 'table')]
    is_lab = bool(labs) and not bno  # БЖБ сабағында зертхана практика кезеңіне кіреді
    # уақыт
    if bno: tm = ['0–4', '4–11', '11–22', '22–38', '38–45']
    elif is_lab: tm = ['0–4', '4–10', '10–30', '30–45']
    else: tm = ['0–5', '5–17', '17–35', '35–45']
    # 1. Сабақ басы
    o += ['', f'== {L["start"]} | {tm[0]} мин | ' + L['slide'].format(f'1–{aimi}'), 't ' + L['org']]
    an = idx[ask].get('notes', '')
    if '—' in an:
        M, desc = meth(after(an)); o.append('t ' + L['recall'].format(M, clean(desc)))
    o.append('t ' + L['problem'].format(ask, idx[ask]['q'].rstrip()))
    o += ['s ' + L['s_start'], 'a ' + L['fo'], 'r ' + L['slide'].format(f'1–{aimi}')]
    # 2. Жаңа тақырып
    if theory:
        a0, a1 = theory[0], theory[-1]
        o += ['', f'== {L["new"]} | {tm[1]} мин | ' + L['slide'].format(rng(a0, a1))]
        first = next((idx[i] for i in theory if idx[i].get('notes')), None)
        if first:
            M, desc = meth(after(first['notes'])); o.append('t ' + L['method'].format(M, clean(desc)))
        forms, art, k = [], None, 0
        for i in theory:
            s = idx[i]
            if s['t'] == 'idea' and k < 4:
                body = s.get('text') or ' '.join(x if x.rstrip()[-1:] in '.!?' else x + '.' for x in s.get('list', []))
                o.append(f't **{s["title"].rstrip(".")}.** {body.strip()}'.rstrip()); k += 1
                art = art or s.get('art')
            elif s['t'] == 'bigf' and s['f'] not in forms: forms.append(s['f'])
            elif s['t'] == 'model': o.append('t ' + L['model'].format(i, f'{s["title"]} – {s.get("text", "").rstrip(".")}.'))
            elif s['t'] == 'link': o.append('t ' + L['link'].format(i, s['title']))
            elif s['t'] == 'chart': o.append('t ' + L['chart'].format(i, s['title']))
        if forms: o.append('tf ' + ' ;; '.join(forms[:3]))
        if art and not is_lab and not bno:
            il = img_line(art, lang)
            if il: o.append(il)
        o += ['s ' + L['s_new'], 'a ' + L['oral'], 'r ' + L['slide'].format(rng(a0, a1)), 'r ' + L['book'].format(topic)]
    # 2b. Зертханалық жұмыс
    if is_lab:
        l0, l1 = labs[0], labs[-1]
        o += ['', f'== {L["lab"]} | {tm[2]} мин | ' + L['slide'].format(rng(l0, l1)), 't ' + L['safety']]
        for i in labs:
            s = idx[i]
            if s['t'] == 'equip': o.append('t ' + L['equip'].format(i, ', '.join(s['items'])))
            elif s['t'] == 'procedure':
                o.append('t ' + L['proc'].format(i)); o += ['t# ' + x for x in s['items']]
            elif s['t'] == 'table': o.append('t ' + L['table'].format(i))
        o += ['s ' + L['s_lab'], 'a ' + L['a_meas'], 'a ' + L['a_calc'], 'r ' + L['slide'].format(rng(l0, l1)), 'r ' + L['r_equip'], 'r ' + L['res1']]
    # 3. Практика (зертханада – қорытындымен бірге)
    pj = sorted(polls[:2] + jobs + (labs if bno else []))
    p0, p1 = pj[0], pj[-1]
    JB = {idx[i]['level']: (i, idx[i]) for i in jobs}
    if not is_lab:
        o += ['', f'== {L["prac"]} | {tm[2]} мин | ' + L['slide'].format(rng(p0, p1))]
    else:
        o += ['', f'== {L["end"]} | {tm[-1]} мин | ' + L['slide'].format(rng(p0, byei))]
    if labs and not is_lab:
        for i in labs:
            s_ = idx[i]
            if s_['t'] == 'equip': o.append('t ' + L['equip'].format(i, ', '.join(s_['items'])))
            elif s_['t'] == 'procedure': o.append('t ' + L['proc'].format(i)); o += ['t# ' + x for x in s_['items']]
    qs = [idx[i] for i in polls[:2]]
    if qs:
        o.append('t ' + L['quick'].format(rng(polls[0], polls[min(1, len(polls) - 1)]),
                 ' '.join(f'{q["q"].rstrip()} {{{{{q["opts"][q["ok"]]}}}}}' for q in qs)))
    if bno: JB = {k: x for k, x in JB.items() if k != 'C'}
    ja = JB.get('A', (0, {}))[1]
    if ja.get('notes'):
        parts = [clean(x) for x in re.split(r'\.\.\s*|\.\s+(?=(?:Саралау|ЕББҚ|Дифференциация|ООП):)', ja['notes'])]
        M, desc = meth(after(parts[0])); o.append('t ' + L['pmethod'].format(M, clean(desc).rstrip('.') + '.'))
        for p in parts[1:]:
            if bno: continue
            if p.startswith(('Саралау', 'Дифференциация')): o.append('t ' + L['diff'].format(after(p, ': ').rstrip('.') + '.'))
            elif p.startswith(('ЕББҚ', 'ООП')): o.append('t ' + L['sen'].format(after(p, ': ').rstrip('.') + '.'))
    for lv in 'ABC':
        if lv in JB:
            s = JB[lv][1]
            o.append(f't **{lv}.** {s["q"].strip()} //[{L["bloom"][lv]}]// {{{{{s["answer"].rstrip(".")}}}}}')
    jb = JB.get('B', (0, {}))[1]
    if jb.get('notes') and ('«' in jb['notes']) and not bno:
        m = re.match(r'[^:]*:\s*«([^»]+)»\.?\s*(.*)', jb['notes'])
        if m: o.append('t ' + L['pause'].format(m.group(1), clean(m.group(2))))
    if not is_lab:
        o += ['s ' + L['s_prac2' if bno else 's_prac'], 'a A – **2**', 'a B – **3**'] + ([] if bno else ['a C – **3**']) + [ 'r ' + L['slide'].format(rng(p0, p1)), 'r ' + L['res1']]
    # 4. БЖБ
    if bno:
        st = [i for i in range(1, n)]
        prev = [x for x in range(n - 1, 0, -1) if bjb_no((deck(lang, v, x) or {}).get('topic', '')) or x in TJB]
        lo = (prev[0] + 1) if prev else 1
        ns = [x for x in range(lo, n + 1)]
        bol = S[0].get('kicker', '').split('·', 1)[-1].strip()
        items = assess_items(lang, v, ns, [('Q', 1), ('Q', 1), ('Q', 1), ('A', 2), ('B', 3), ('C', 4)])
        o += ['', f'== {L["bjb"].format(bno)} | {tm[3]} мин | –', 't ' + L['bjb_intro'].format(bol)]
        for j, (tx, an_, p, b, _) in enumerate(items, 1):
            o.append(f't **{j}.** {tx} //[{b}]// {L["pts"].format(p)}')
        o += ['s ' + L['bjb_s'], 'a ' + L['bjb_a'], 'r ' + L['bjb_r']]
    # 5. Қорытынды
    if not is_lab:
        e0 = p1 + 1
        o += ['', f'== {L["end"]} | {tm[-1]} мин | ' + L['slide'].format(rng(e0, byei))]
    si = idx[sumi]['items'] if idx[sumi]['t'] == 'sum' else []
    tl = [idx[i]['title'].rstrip('.') for i in theory if idx[i]['t'] == 'idea'][:4] or [x['text'].split(' — ')[0].rstrip('.…') for x in si[:3]]
    o.append('t ' + L['summary'].format(sumi, '; '.join(tl)))
    o.append('t ' + L['ai'].format(topic.rstrip('.')))
    hm = {k: x for k, x in idx[homei]['items']}
    o.append('t ' + L['home'].format(*(lower1(hm.get(k, '–').rstrip('.')) for k in 'ABC')) + '.')
    sn = idx[starsi].get('notes', '')
    parts = [clean(x) for x in re.split(r'\.\.\s*|\.\s+(?=(?:Кері байланыс|Обратная связь):)', sn)]
    rd = after(parts[0], ': ') if parts else ''
    rd = rd[:1].upper() + rd[1:]
    o.append('t ' + L['refl'].format(idx[starsi]['title'], rd.rstrip('.') + '.'))
    if len(parts) > 1: o[-1] += ' ' + L['fb'].format(after(parts[1], ': ').rstrip('.'))
    o += ['s ' + L['s_end']]
    if is_lab: o += ['a A – **1**', 'a B, C – **3**']
    elif not bno: pass
    o += ([] if bno else ['a ' + L['total']]) + ['r ' + L['slide'].format(rng(e0 if not is_lab else p0, byei)), 'r ' + L['ai_res']]
    # кілт
    o.append('')
    for lv in 'ABC':
        if lv in JB: o.append(f'k **{lv}:** {{{{{JB[lv][1]["answer"].rstrip(".")}.}}}}')
    if bno:
        for j, (tx, an_, p, b, _) in enumerate(items, 1):
            o.append(f'k **{L["bjb"].format(bno).split(" №")[0]} {j}:** {{{{{an_}.}}}}')
    # бағалау
    o.append('')
    if bno:
        for j, (tx, an_, p, b, _) in enumerate(items, 1): o.append(f'rub {j}. {short(tx.split(" A) ")[0], 60)} | {p}')
        o.append('scale ' + L['scale12'])
    elif is_lab:
        rub = [(aims[0], 2), (aims[1] if len(aims) > 1 else aims[0], 3), (aims[2] if len(aims) > 2 else L['rub_quick'], 2), (L['rub_quick'], 2)]
        for t, p in rub: o.append(f'rub {t.rstrip(".")} | {p}')
    else:
        rub = [(L['rub_quick'], 1)] + [(aims[i] if i < len(aims) else aims[-1], p) for i, p in ((0, 2), (1, 3), (2, 3))]
        for t, p in rub: o.append(f'rub {t.rstrip(".")} | {p}')
    # жұмыс парағы
    o.append('')
    if bno:
        o.append('w ' + L['ans_sheet'].format(L['bjb'].format(bno)))
        for j, (tx, an_, p, b, _) in enumerate(items, 1):
            o.append(f'w **{j}.** {tx}'); o.append('wl ' + ('1' if j <= 3 else '2'))
    else:
        if is_lab:
            tb = next((idx[i] for i in labs if idx[i]['t'] == 'table'), None)
            if tb:
                o.append('w **1. ' + tb['title'].rstrip('.') + '.**')
                o.append('wt ' + ' | '.join(tb['head']))
                for r in range(min(int(tb.get('rows', 3)), 4)):
                    o.append('wr ' + ' | '.join([str(r + 1)] + [''] * (len(tb['head']) - 1)) if tb['head'][0] == '№' else 'wr ' + ' | '.join([''] * len(tb['head'])))
                o.append('w **2.** ' + (tb.get('note') or '').strip())
                o.append('wl 2')
        for j, q in enumerate(qs, 1):
            o.append(f'w **{j}.** {q["q"].strip()}  ' + '  '.join(f'{"ABCD"[i]}) {x}' for i, x in enumerate(q['opts'])))
        for lv in 'ABC':
            if lv in JB:
                o.append(f'w **{lv}.** {JB[lv][1]["q"].strip()}'); o.append('wl ' + {'A': '2', 'B': '3', 'C': '3'}[lv])
    return '\n'.join(o) + '\n'


def tjb(lang, v, n, L, o):
    q = TJB[n]
    starts = [1] + [x + 1 for x in TJB if x < n]
    lo = max(starts); ns = list(range(lo, n))
    if lang == 'ru':
        d0 = deck('ru', v, n - 1)
        o.append('bolim ' + d0['slides'][0].get('kicker', '').split('·', 1)[-1].strip())
        o.append('topic ' + TOP_RU.format(q))
    o.append('noqr')
    vd = deck(lang, v, n - 1); c = vd['slides'][0].get('notes', '')
    m = re.search(r'(?:Құндылық|Ценность):\s*([^.]+)\.\s*(.*)', c)
    if m:
        x = m.group(1).strip(); x = x[0].upper() + x[1:]
        o.append(('value «Адал азамат» бағдарламасы: ' if lang == 'kk' else 'value Программа «Адал азамат»: ') + f'**{x}.** {m.group(2).strip()}')
    plan = [('Q', 1), ('Q', 1), ('Q', 1), ('A', 2), ('A', 2), ('A', 2), ('B', 3), ('B', 3), ('C', 5), ('C', 5)]
    items = assess_items(lang, v, ns, plan)
    gs, seen = [], set()
    for *_, src in sorted(items, key=lambda x: x[4]):
        for c_, t in goals_of(lang, v, src)[:1]:
            if c_ not in seen: seen.add(c_); gs.append((c_, t))
    for c_, t in sorted(gs)[:6]: o.append(f'goal **{c_}** – {t}.')
    for a in L['tjb_aim']: o.append('aim ' + a)
    o += ['', f'== {L["instr"]} | 0–3 мин | –', 't ' + L['tjb_org'], 't ' + L['tjb_rules'], 't ' + L['tjb_sen'],
          's ' + L['tjb_s0'], 'a ' + L['tjb_a0'], 'r ' + L['tjb_r0'],
          '', f'== {L["tjb"].format(q)} | 3–43 мин | –', 't ' + L['tjb_intro']]
    for j, (tx, an_, p, b, _) in enumerate(items, 1): o.append(f't **{j}.** {tx} //[{b}]// //[{p}]//')
    o += ['s ' + L['tjb_s'], 'a ' + L['tjb_a'], 'r ' + L['tjb_r'], 'r ' + L['timer'],
          '', f'== {L["fin"]} | 43–45 мин | –', 't ' + L['tjb_end'], 't ' + L['tjb_home'], 't ' + L['tjb_next'],
          's ' + L['tjb_s2'], 'a ' + L['self'], 'r ' + L['stickers'], '']
    for j, (tx, an_, p, b, _) in enumerate(items, 1): o.append(f'k **{j}:** {{{{{an_}.}}}}')
    o.append('')
    for j, (tx, an_, p, b, _) in enumerate(items, 1): o.append(f'rub {j}. {short(tx.split(" A) ")[0], 60)} | {p}')
    o += ['scale ' + L['scale25'], '', 'w ' + L['ans_sheet'].format(L['sample'])]
    for j, (tx, an_, p, b, _) in enumerate(items, 1):
        o.append(f'w **{j}.** ' + ('______' if j <= 3 else '__________________________________________________________'))
    return '\n'.join(o) + '\n'


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    force = '--force' in sys.argv
    lang, v = ('ru', a[0][3:]) if a[0].startswith('ru/') else ('kk', a[0])
    set_tjb(v)
    ns = []
    for part in a[1:]:
        if '-' in part: x, y = map(int, part.split('-')); ns += range(x, y + 1)
        else: ns.append(int(part))
    for n in ns:
        out = f'{HERE}/spec/{"ru/" if lang == "ru" else ""}{v}-{n}.k'
        if os.path.exists(out) and not force: print('бар:', out); continue
        open(out, 'w', encoding='utf-8').write(lesson(lang, v, n))
        print('жазылды:', os.path.relpath(out, ROOT))


if __name__ == '__main__':
    main()
