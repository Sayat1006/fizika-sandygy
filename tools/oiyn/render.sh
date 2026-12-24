# python = bpy бар орта. Соңында: python3 sprites.py g3 <img қалтасы> <зат…>; base бөлек түсіріледі: game.py base g3/base 3400 1912 44 0
for s in "$@"; do for m in obj full empty; do MODE=$m python game.py $s g3/${s}_$m 3400 1912 64 0 2>&1 | grep "Error"; done; echo done $s; done
