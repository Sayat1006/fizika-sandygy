"""Сабақ суреттері: презентация превьюлерінен (public/pv) шағын суреттер жасайды.
  public/th/<нұсқа>-<n>.webp — әр сабақтың бірінші слайдындағы сурет (кабинет тізімі)
  public/show/<тіл>_<сынып>_<түр>_<бет>.webp — басты беттегі көрме (тегін үлгі сабақтар)
Слайдтардың бірінші беті немесе үлгі сабақтар өзгерсе, қайта іске қосыңыз: python3 tools/site/thumbs.py
public/show/fam_*.webp пен public/lab-img — қолмен таңдалған суреттер, бұл құрал оларға тимейді."""
import json
from pathlib import Path
from PIL import Image

R = Path(__file__).resolve().parents[2]
PV = json.loads((R / 'materials/previews.json').read_text())
SAMPLES = [(7, '7', 5), (8, '8', 4), (9, '9', 7), (10, '10-zhmb-2', 6), (11, '11-zhmb-3', 1)]
PAGES = {'pres': [0, 4, 5, 6, 8, 10], 'kmzh': [0, 1], 'ws': [0, 1]}  # web/src/app/ui/Showcase.tsx-пен бірдей


def page(key, i):
    x = PV[key]
    return Image.open(R / 'public/pv' / x['dir'] / x['files'][i]).convert('RGB')


def main():
    (R / 'public/th').mkdir(exist_ok=True)
    (R / 'public/show').mkdir(exist_ok=True)
    n = 0
    for key in PV:
        if key.startswith('ru:') or not key.endswith(':pres'):
            continue
        v, k, _ = key.split(':')
        page(key, 0).crop((464, 31, 970, 531)).resize((176, 176), Image.LANCZOS).save(R / f'public/th/{v}-{k}.webp', quality=72, method=6)
        n += 1
    for g, v, k in SAMPLES:
        for lang, pre in (('kk', ''), ('ru', 'ru:')):
            for kind, idx in PAGES.items():
                for i in idx:
                    im = page(f'{pre}{v}:{k}:{kind}', i)
                    if kind != 'pres':
                        im = im.resize((620, round(im.height * 620 / im.width)), Image.LANCZOS)
                    im.save(R / f'public/show/{lang}_{g}_{kind}_{i}.webp', quality=74, method=6)
    print(n, 'сабақ суреті')


if __name__ == '__main__':
    main()
