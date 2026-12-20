#!/usr/bin/env python3
"""ҚМЖ v4: spec/*.k|json → materials/{v}/kmzh_NNN.docx; орысша: ru/7-1 → spec/ru/7-1.k → materials/ru/{v}/kmzh_NNN.docx.
Қолданылуы: python3 tools/kmzh/v4/make.py 7-27 ru/7-1 ..."""
import json, os, subprocess, sys, glob, zipfile, qrcode
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kz
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(H, '../../..'))
MAN = json.load(open(f'{ROOT}/materials/manifest.json'))
names = sys.argv[1:] or sorted({os.path.basename(p).rsplit('.',1)[0] for p in glob.glob(f'{H}/spec/*.*')})
for nm in names:
    lang = 'ru' if nm.startswith('ru/') else 'kk'; base = nm.split('/')[-1]
    kp = f'{H}/spec/{nm}.k'
    v0 = base.rsplit('-', 1)[0]
    sp = kz.parse(kp, v0, lang) if os.path.exists(kp) else json.load(open(f'{H}/spec/{nm}.json'))
    sp['lang'] = lang
    v, n = sp['v'], sp['n']
    qr = f'qr_{v}_{n}' + ('_ru' if lang == 'ru' else '') + '.png'
    q = qrcode.QRCode(border=1, box_size=12); q.add_data(f'https://sabaqtas-kz.vercel.app/board?v={v}&n={n}' + ('&lang=ru' if lang == 'ru' else '')); q.make()
    q.make_image(fill_color='#0b1f3a', back_color='white').convert('RGB').save(f'{H}/img/{qr}')
    sp['qr'] = qr
    tmp = f"/tmp/spec_{nm.replace('/', '_')}.json"; json.dump(sp, open(tmp, 'w'), ensure_ascii=False)
    mk = MAN.get(('ru:' if lang == 'ru' else '') + f'{v}:{n}', {}).get('kmzh', {}).get('path')
    out = sp.get('out') or f'{ROOT}/materials/' + (mk or ('ru/' if lang == 'ru' else '') + f'{v}/kmzh_{n:03d}.docx')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(['node', f'{H}/build.js', tmp, out], check=True)
    # ZIP ішіндегі папка жазбаларын алып тастау (Word кейде ашпайды)
    z = zipfile.ZipFile(out); items = [(i, z.read(i.filename)) for i in z.infolist() if not i.filename.endswith('/')]; z.close()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as w:
        for i, d in items: w.writestr(i, d)
