"""ЖИ-көмекшіге үлгі: сайттың өз тапсырмалары (презентация, жұмыс парағы, БЖБ/ТЖБ) бір файлға жиналады.

    python3 tools/ai/make_style.py      # → materials/ai_kk.json, materials/ai_ru.json

Сабақ немесе БЖБ өзгерсе, қайта жүргізу керек. Оқитын жері: api/_style.js"""
import json, os, re, subprocess

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
M = os.path.join(REPO, 'materials')
rj = lambda p: json.load(open(p, encoding='utf-8'))


def sa_text(p):
    """БЖБ: 1-нұсқаның тапсырмалары және мұғалімнің көмек парағы (мақсаттар, жауаптар)"""
    t = subprocess.run(['pdftotext', '-layout', p, '-'], capture_output=True, text=True, check=True).stdout
    i = t.find('Мұғалімге арналған')
    head, key = (t[:i], t[i:]) if i > 0 else (t, '')
    two = [m.start() for m in re.finditer(r'^.*сынып · Физика · \d+ минут.*$', head, re.M)]
    if len(two) > 1: head = head[:two[1]]
    def tidy(x, cap):
        out = []
        for l in x.replace('\f', '\n').split('\n'):
            l = re.sub(r'\s{3,}', ' | ', l.strip())
            if not l or re.search(r'Аты-жөні|Мұғалім толтырады|Жалғасы келесі|^\d$|^нұсқа$|^\| ', l) or re.fullmatch(r'[\W\d]*', l): continue
            out.append(l)
        r = '\n'.join(out)
        return r if len(r) <= cap else r[:cap].rsplit('\n', 1)[0]
    return tidy(head, 4500) + '\n' + tidy(key, 3500)


def lesson(D):
    S = D['slides']; get = lambda t: [s for s in S if s['t'] == t]
    aims = (get('aims') or [{}])[0]
    ideas = []
    for s in get('idea'):
        t = s.get('text') or '; '.join(x if isinstance(x, str) else str(x) for x in s.get('list') or [])
        if t: ideas.append(f"{s['title']}: {t}"[:220])
    return dict(t=D['topic'], g=aims.get('notes', '')[:260], a=aims.get('items', [])[:4], d=ideas[:5],
                f=[f"{s['f']} ({'; '.join(', '.join(p) for p in s['parts'])})" for s in get('bigf')[:3]],
                j=[[s['level'], s['q'], s['answer']] for s in get('job')], z=[q for q in (D.get('quiz') or [])[:4]])


def main():
    man = rj(os.path.join(M, 'manifest.json')); L = rj(os.path.join(REPO, 'public/lessons.json'))
    sa, link = {}, {}
    for v in {str(x['v']) for x in L}:
        ls = sorted((x for x in L if str(x['v']) == v), key=lambda x: x['n'])
        have = [x['n'] for x in ls if 'sa' in man.get(f"{v}:{x['n']}", {})]
        for n in have: sa[f'{v}:{n}'] = sa_text(os.path.join(M, man[f'{v}:{n}']['sa']['path']))
        bjb = [n for n in have if 'ТЖБ' not in man[f'{v}:{n}']['sa']['name']]
        for x in ls:  # бөлімнің келесі БЖБ-сы, болмаса соңғысы
            nx = [n for n in bjb if n >= x['n']] or bjb[-1:]
            if nx: link[f"{v}:{x['n']}"] = f'{v}:{nx[0]}'
    for lang in ('kk', 'ru'):
        out = {}
        for x in L:
            k = f"{x['v']}:{x['n']}"; f = f"{x['v']}-{x['n']}.json"
            p = os.path.join(M, 'decks', *(['ru'] if lang == 'ru' else []), f)
            if os.path.exists(p): out[k] = dict(lesson(rj(p)), s=link.get(k, ''))
        # ТЖБ сабағының өз презентациясы жоқ: тоқсан сабақтарының есептері кезекпен A, B, C
        for x in L:
            k = f"{x['v']}:{x['n']}"
            if k in out: continue
            prev = []
            for n in range(x['n'] - 1, 0, -1):
                p = f"{x['v']}:{n}"
                if p not in out or not out[p]['a']: break
                prev.append(out[p])
            prev = prev[::-1]; pick = prev[::max(1, len(prev) // 6)][:6]
            out[k] = dict(t=(x.get('topic_ru') if lang == 'ru' else None) or x['topic'], g='', a=[], d=[], f=[],
                          j=[e['j'][i % len(e['j'])] for i, e in enumerate(pick)], z=[e['z'][0] for e in pick[:4] if e['z']], s=k if k in sa else link.get(k, ''))
        r = dict(lessons=out, sa=sa)
        fn = os.path.join(M, f'ai_{lang}.json'); json.dump(r, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(lang, len(out), 'сабақ,', len(sa), 'БЖБ/ТЖБ,', os.path.getsize(fn) // 1024, 'КБ; тапсырмасы жоқ:', sum(not e['j'] for e in out.values()))


main()
