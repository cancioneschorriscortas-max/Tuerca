"""As pezas soltas para o estoupido: só o cadro de REPOUSO, 8 direccións, as cinco clases e os dous bandos,
nun atlas pequeno. As z_*.webp enteiras son 10 MB e só fan falla para montar robots no taller.
Uso: python tools/xerar_anacos.py   (dende a raíz do proxecto)"""
import json, re
from PIL import Image
P = json.loads(re.search(r'const PEZAS_TINTA=(\{.*\});?', open('i/js/19d2-pezas-tinta.js', encoding='utf-8').read(), re.S).group(1))
W = 1024; L = []
for c, q in P['cls'].items():
    for n, k in enumerate(P['cad']):
        d, e, f = k.split('/')
        if e != 'REPOUSO': continue
        for capa, fr in q['fr'].items(): L.append((c, capa, int(d), q['an'][fr[n][0]]))
uniq = {}
for c, capa, d, a in L: uniq.setdefault((c, tuple(a)), []).append((capa, d))
orde = sorted(uniq, key=lambda k: -k[1][3]); x = y = h = 0; pos = {}
for k in orde:
    w, b = k[1][2], k[1][3]
    if x + w + 2 > W: x, y, h = 0, y + h + 2, 0
    pos[k] = (x, y); x += w + 2; h = max(h, b)
H = y + h; im = Image.new('RGBA', (W, H * 2)); fon = {}
for k, (x, y) in pos.items():
    for eq in (0, 1):
        f = fon.setdefault((k[0], eq), None) or Image.open(f'i/ui/hd/z_{k[0]}_{eq}.webp').convert('RGBA'); fon[(k[0], eq)] = f
        a = k[1]; im.paste(f.crop((a[0], a[1], a[0] + a[2], a[1] + a[3])), (x, y + eq * H))
im.save('i/ui/hd/anacos.webp', quality=88, method=6)
T = {}
for k, usos in uniq.items():
    for capa, d in usos: T.setdefault(k[0], {}).setdefault(capa, [0] * 8)[d] = [*pos[k], k[1][2], k[1][3]]
open('i/js/19d3-anacos.js', 'w', encoding='utf-8', newline='\n').write('/* XERADO por tools/xerar_anacos.py — onde está cada peza solta en ui/hd/anacos.webp: clase > capa > dirección > [x, y, ancho, alto]; o bando vermello, `h` píxeles máis abaixo */\nconst ANACOS=' + json.dumps({'h': H, 'cls': T}, separators=(',', ':')) + ';\n')
print(im.size, len(uniq), 'pezas')
