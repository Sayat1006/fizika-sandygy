# body_sub.png, phen6.png → *_ru.png: төменгі жазуларды орысшаға ауыстыру (540×530 тайлдар)
from PIL import Image, ImageDraw, ImageFont
B = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf', 46)
R = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf', 34)
def redo(src, labels, cols, size=(540, 530), y0=408):
    im = Image.open(f'img/{src}.png').convert('RGB'); d = ImageDraw.Draw(im); w, h = size
    for k, (t, sub) in enumerate(labels):
        x, y = (k % cols) * w, (k // cols) * h
        d.rectangle([x, y + y0, x + w - 1, y + h - 1], fill='white')
        for txt, f, yy, c in [(t, B, y + y0 + 14, '#1E3A8A'), (sub, R, y + y0 + 70, '#4B5563')]:
            tw = d.textlength(txt, font=f); d.text((x + (w - tw) / 2, yy), txt, font=f, fill=c)
    im.save(f'img/{src}_ru.png')
redo('body_sub', [('Тело', 'ложка, книга'), ('Вещество', 'медь, вода, воздух'), ('Явление', 'молния')], 3)
redo('phen6', [('Механические', 'падение яблока'), ('Тепловые', 'кипение воды'), ('Электрические', 'свечение лампы'),
               ('Магнитные', 'стрелка компаса'), ('Световые', 'радуга'), ('Звуковые', 'эхо')], 3)
# арт ішіндегі шағын жазулар
S = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17)
def cap(src, tile, cols, text, band, bg, fg, size=(540, 530)):
    im = Image.open(f'img/{src}_ru.png').convert('RGB'); d = ImageDraw.Draw(im); w, h = size
    x, y = (tile % cols) * w, (tile // cols) * h
    d.rectangle([x + 20, y + band[0], x + w - 20, y + band[1]], fill=bg)
    tw = d.textlength(text, font=S); d.text((x + (w - tw) / 2, y + (band[0] + band[1]) / 2 - 10), text, font=S, fill=fg)
    im.save(f'img/{src}_ru.png')
cap('body_sub', 1, 3, 'частицы сами перемешиваются', (360, 390), (247, 249, 250), '#111827')
cap('phen6', 3, 3, 'линии выходят из N, входят в S', (366, 392), (242, 244, 247), '#111827')
cap('phen6', 4, 3, 'белый свет = 7 цветов (дисперсия)', (345, 372), (20, 25, 45), '#FFFFFF')
cap('phen6', 5, 3, 'звук – продольная волна в воздухе, 340 м/с', (356, 383), (242, 244, 247), '#111827')
# method_cycle_ru
im = Image.open('img/method_cycle.png').convert('RGB'); d = ImageDraw.Draw(im)
F = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf', 44)
for (x0, x1, y0, y1), c, t in [((446, 833, 52, 206), (37, 99, 235), '1. Наблюдение'), ((878, 1264, 362, 517), (124, 58, 237), '2. Гипотеза'),
                               ((446, 833, 673, 827), (22, 163, 74), '3. Эксперимент'), ((15, 401, 362, 517), (217, 119, 6), '4. Вывод')]:
    d.rectangle([x0 + 14, y0 + 14, x1 - 14, y1 - 14], fill=c)
    tw = d.textlength(t, font=F); d.text(((x0 + x1 - tw) / 2, (y0 + y1) / 2 - 26), t, font=F, fill='white')
bg = im.getpixel((640, 380)); d.rectangle([520, 385, 760, 485], fill=bg)
for i, t in enumerate(['Научное', 'познание']):
    tw = d.textlength(t, font=F); d.text((640 - tw / 2, 390 + i * 48), t, font=F, fill='#1E2A5A')
im.save('img/method_cycle_ru.png')
