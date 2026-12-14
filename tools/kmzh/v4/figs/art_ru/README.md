# Деккадағы суреттердің орысша нұсқасы (КСП RU үшін)

1. `cd web && ART_OUT=/tmp/artsite npx vite build --config art/vite.config.ts`
2. `cd /tmp/artsite && python3 -m http.server 8765`
3. `NODE_PATH=$(npm root -g) node tools/kmzh/v4/figs/art_ru/render.js http://127.0.0.1:8765/index.html need.txt dict.json OUT`
4. Шыққан `*_ru.png` файлдарын 1080 px / 160 түске қысып, `tools/kmzh/v4/img/`-ге сал. build.js `lang=ru` кезінде `*_ru.png`-ді өзі таңдайды.

`dict.json` – суреттегі қазақша жазу → орысша. Жаңа сурет қосылса, `dump.js` арқылы мәтінін шығарып, сөздікке қос.
