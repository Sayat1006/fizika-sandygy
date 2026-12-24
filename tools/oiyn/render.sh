# python = bpy бар орта. Соңында: python3 sprites.py g3 <img қалтасы> <зат…>; base бөлек түсіріледі: game.py base g3/base 3400 1912 44 0
for s in "$@"; do for m in obj full empty; do MODE=$m python game.py $s g3/${s}_$m 3400 1912 64 0 2>&1 | grep "Error"; done; echo done $s; done

# 7–9-сынып ойындары (jol, tejeu, arba, keme, aina)
P=${P:-python3}; mkdir -p g4
for s in car truck cart weight barge block sub chest laser candle; do $P game.py $s g4/$s 512 512 96 0; done
for s in mirror board glass; do for m in obj full empty; do MODE=$m $P game.py $s g4/${s}_$m 3400 1912 48 0; done; done
MODE=full $P game.py tank g4/tank 3400 1912 64 0   # фоны кейін қолмен қиылады: ыдыстың сырты мөлдір, судан жоғарғы әйнегі жартылай мөлдір
for s in basecm base0; do $P game.py $s g4/$s 3400 1912 44 0; done
python3 sprites.py g4 ../../web/src/app/oiyn/img mirror board glass   # mirror.webp сосын ашықтау етіледі (-modulate 210,55)

# tarazy, kotergish, sham, mayatnik
mkdir -p g6; for s in kir press plat pump lampb bulb stand; do $P game.py $s g6/$s 512 512 80 0; done
$P game.py beam g6/beam 1800 1800 64 0   # ортасынан 1800x120 қиылады
for m in obj full empty; do MODE=$m $P game.py stange g6/stange_$m 3400 1912 40 0; done
python3 sprites.py g6 ../../web/src/app/oiyn/img stange
