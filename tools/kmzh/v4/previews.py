#!/usr/bin/env python3
"""ҚМЖ v4 превьюлері: materials/{v}/kmzh_NNN.docx → public/pv/<hash>/*.webp + materials/previews.json.
Қолданылуы: python3 tools/kmzh/v4/previews.py 7 [1 2 ...]  (тег 'v4' – кэшті жаңарту үшін)
Орысша КСП: python3 tools/kmzh/v4/previews.py ru/7 [1 2 ...] → кілт 'ru:7:N:kmzh' (алдымен tools/i18n/ru_data.py)"""
import json, os, sys, glob, hashlib, subprocess, tempfile
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(H, '../../..'))
S, TAG, W = 'sabaqtas-pv-7f3a91', 'v4', 820
v = sys.argv[1]; pre = 'ru:' if v.startswith('ru/') else ''; v = v.split('/')[-1]; ns = [int(x) for x in sys.argv[2:]]
man = json.load(open(f'{ROOT}/materials/manifest.json'))
pj = f'{ROOT}/materials/previews.json'; prev = json.load(open(pj))
keys = [k for k in man if (k.startswith('ru:') if pre else not k.startswith('ru:')) and k.split(':')[-2] == v and 'kmzh' in man[k] and (not ns or int(k.split(':')[-1]) in ns)]
for key in sorted(keys, key=lambda k: int(k.split(':')[-1])):
    path = man[key]['kmzh']['path']; h = hashlib.sha256((S + path).encode()).hexdigest()[:20]
    out = f'{ROOT}/public/pv/{h}'; os.makedirs(out, exist_ok=True)
    for f in glob.glob(f'{out}/*.webp'): os.remove(f)
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', t, f'{ROOT}/materials/{path}'], check=True, capture_output=True)
        pdf = glob.glob(f'{t}/*.pdf')[0]
        subprocess.run(['pdftoppm', '-r', '100', '-png', pdf, f'{t}/p'], check=True)
        files = []
        for i, p in enumerate(sorted(glob.glob(f'{t}/p*.png')), 1):
            im = Image.open(p).convert('RGB')
            if im.width > W: im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
            fn = f"{i}-{hashlib.sha256((S + path + TAG + str(i)).encode()).hexdigest()[:10]}.webp"
            im.save(f'{out}/{fn}', 'WEBP', quality=58, method=5); files.append(fn)
    prev[f'{key}:kmzh'] = {'dir': h, 'files': files, 'w': im.width, 'h': im.height}
    print(key, len(files))
json.dump(prev, open(pj, 'w'), ensure_ascii=False, separators=(',', ':'))
