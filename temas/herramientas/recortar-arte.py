"""Extrae la ilustración de marca de cada propuesta sin su fondo.

Uso: python recortar-arte.py <carpeta de demos> <carpeta de salida>
El motor recolorea estos recortes en el navegador; las imágenes originales no se tocan.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out = sys.argv[1], sys.argv[2]


def poly(size, points, blur=.8):
    m = Image.new('L', (size[0] * 4, size[1] * 4))
    for p in points:
        ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in p], fill=255)
    return np.asarray(m.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur)), float) / 255


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fade(h, w, m):
    y, x = np.mgrid[0:h, 0:w]
    return step(np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)), 0, m)


def save(rgb, a, name, q=88, qa=88):
    im = np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).round().astype('uint8')
    Image.fromarray(im, 'RGBA').save(f'{out}/{name}.webp', quality=q, alpha_quality=qa, method=6)


def glow(rgb, floor, gain):
    """Luz sobre fondo oscuro: el brillo pasa a transparencia y el color se conserva."""
    a = np.clip((rgb.max(2) - floor) / gain, 0, 1)
    k = np.maximum(rgb.max(2, keepdims=True), 1)
    return rgb / k * 255, a


# Prisma: cubos sobre azul marino.
im = Image.open(f'{src}/prisma/assets/noche.png').convert('RGB')
rgb = np.asarray(im, float)
solid = poly(im.size, [
    [(207, 44), (309, 21), (384, 42), (406, 31), (511, 56), (511, 146), (521, 145), (618, 170), (616, 295), (566, 310), (565, 430), (471, 461), (374, 434), (372, 425), (278, 402), (237, 420), (146, 401), (145, 304), (94, 285), (93, 166), (207, 139)]])
g, ga = glow(rgb, 62, 190)
ga *= fade(*rgb.shape[:2], 60) * step(rgb[..., 1] - rgb[..., 0], 14, 60) * step(np.mgrid[0:im.height, 0:im.width][0], 380, 420)
save(np.where(solid[..., None] > .5, rgb, g), np.maximum(solid, ga * .85), 'prisma')

# Estudio Codex: emblema metálico; se conserva el lienzo de 1536 px para respetar su encuadre.
im = Image.open(f'{src}/estudio-codex/azul.png').convert('RGB')
rgb = np.asarray(im, float).copy()
h, w = rgb.shape[:2]
piezas = [  # contornos leídos sobre un recorte al doble de tamaño que empieza en x = 820
    [(560, 140), (758, 252), (758, 326), (560, 212), (514, 238), (756, 378), (756, 490), (393, 283), (393, 235)],
    [(347, 263), (426, 307), (426, 322), (211, 434), (211, 483), (467, 332), (533, 371), (533, 405), (136, 630), (134, 386)],
    [(210, 602), (210, 818), (253, 842), (253, 577), (324, 538), (328, 1002), (132, 895), (132, 646)],
    [(359, 768), (732, 990), (732, 1038), (560, 1138), (360, 1025), (360, 900), (557, 1015), (602, 990), (359, 857)],
    [(985, 650), (985, 893), (778, 1018), (715, 984), (715, 930), (910, 816), (910, 767), (672, 903), (672, 938), (601, 900), (601, 864)],
    [(793, 276), (982, 383), (982, 605), (912, 645), (912, 415), (863, 388), (863, 690), (793, 728)],
    [(573, 403), (744, 503), (744, 522), (684, 555), (573, 492), (446, 562), (446, 695), (557, 757), (685, 676), (750, 712), (750, 732), (557, 845), (374, 740), (374, 523)]]
emblema = poly(im.size, [[(820 + x / 2, y / 2) for x, y in p] for p in piezas], .6)
g, ga = glow(rgb, 48, 200)
y, x = np.mgrid[0:h, 0:w]
ga *= step(rgb[..., 1] - rgb[..., 0], 20, 60) * step(x, 930, 980) * step(1340 - x, 0, 60) * step(y, 480, 515) * step(576 - y, 0, 40)
a = np.maximum(emblema, ga * .8)
crop = slice(0, 580)
save(np.where(emblema[..., None] > .02, rgb, g)[crop], a[crop], 'estudio-codex')

# Lab: tres placas sobre celeste. Las sombras quedan como negro translúcido.
im = Image.open(f'{src}/lab/0.jpg').convert('RGB')
rgb = np.asarray(im, float)
solid = poly(im.size, [
    [(93, 142), (100, 130), (290, 48), (316, 42), (342, 47), (525, 127), (536, 142), (535, 190), (520, 204), (345, 284), (316, 290), (290, 284), (105, 202), (93, 188)],
    [(97, 285), (106, 268), (170, 236), (290, 284), (316, 290), (345, 284), (462, 232), (522, 262), (530, 278), (528, 322), (512, 338), (345, 410), (316, 416), (290, 410), (112, 334), (98, 318)],
    [(100, 410), (112, 398), (182, 366), (290, 410), (316, 416), (345, 410), (440, 370), (515, 398), (529, 412), (527, 460), (512, 474), (340, 548), (305, 553), (280, 546), (112, 470), (101, 458)]], .7)
H, W = rgb.shape[:2]
bg = np.array([205, 223, 243.])
warm = np.clip((rgb[..., 0] - rgb[..., 2] + 6) / 90, 0, 1) * step(np.mgrid[0:H, 0:W][0], 455, 490)
dark = np.clip((190 - rgb.mean(2)) / 190, 0, 1) * step(np.mgrid[0:H, 0:W][0], 440, 480)
edge = fade(H, W, 50)
soft = np.where(warm[..., None] > .05, rgb, [10, 14, 24.])
a = np.maximum(solid, np.maximum(warm, dark * .75) * edge)
save(np.where(solid[..., None] > .5, rgb, soft), a, 'lab')

# Órbita: líneas de luz sobre negro.
im = Image.open(f'{src}/orbita/0.webp').convert('RGB')
rgb = np.asarray(im, float)
g, ga = glow(rgb, 26, 170)
save(g, ga, 'orbita', 62)
