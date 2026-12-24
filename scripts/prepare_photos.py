"""Скачивает исходные фотографии с Unsplash (Unsplash License) и готовит WebP трёх размеров.

Запуск: python3 scripts/prepare_photos.py [имя ...]
Чтобы заменить кадр, поменяйте идентификатор в PHOTOS и запустите скрипт с его именем.
"""
import io, os, sys, urllib.request
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

PHOTOS = {
    "ocean-aerial": "1613690399151-65ea69478674",
    "port-tugs": "1606185540834-d6e7483ee1a4",
    "terminal-aerial": "1494412574643-ff11b0a5c1c3",
    "ship-side": "1634638022845-1ab614a94128",
    "aircraft-dusk": "1520437358207-323b43b50729",
    "apron-front": "1569154941061-e231b4725ef1",
    "apron-sunset": "1542296332-2e4473faf563",
    "truck-desert": "1592838064575-70ed626d3a0e",
    "truck-mountains": "1519003722824-194d4455a60c",
    "truck-dusk": "1616432043562-3671ea2e5242",
    "trailers-aerial": "1565793298595-6a879b1d9492",
    "train-freight": "1474487548417-781cb71495f3",
    "gantry-blue": "1587149185211-28a2ef4c9a10",
    "warehouse-racks": "1587293852726-70cdb56c2866",
    "warehouse-highbay": "1644079446600-219068676743",
    "warehouse-aisle": "1553413077-190dd305871c",
    "container-wall": "1494961104209-3c223057bd26",
    "van-loading": "1612630741022-b29ec17d013d",
    "ops-office": "1531973576160-7125cd663d86",
    "wind-hills": "1532601224476-15c79f2f7a51",
}
# Чужие логотипы, которые закрашиваются соседним цветом: доли ширины и высоты (x0, y0, x1, y1)
LOGOS = {
    "truck-mountains": [(0.6775, 0.664, 0.713, 0.7125), (0.724, 0.680, 0.819, 0.708), (0.727, 0.808, 0.762, 0.832), (0.718, 0.775, 0.771, 0.797)],
    "gantry-blue": [(0.304, 0.655, 0.3835, 0.700)],
}
# Кадры с бирюзовым фильтром: небо возвращается к обычному синему
TEAL = {"truck-mountains", "ship-side"}
WIDTHS = (720, 1280, 2200)
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "photos")


def clean(im, boxes):
    """Закрашивает прямоугольник переходом между строками над ним и под ним"""
    a = np.asarray(im).astype(float).copy()
    h, w, _ = a.shape
    rng = np.random.default_rng(3)
    for x0, y0, x1, y1 in boxes:
        l, t, r, b = int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)
        top, bot = a[t - 5 : t, l:r].mean(0), a[b : b + 5, l:r].mean(0)
        k = np.linspace(0, 1, b - t)[:, None, None]
        a[t:b, l:r] = top[None] * (1 - k) + bot[None] * k + rng.normal(0, 2.5, (b - t, r - l, 1))
    return Image.fromarray(a.clip(0, 255).astype("uint8"))


def cool(im):
    """Сдвигает бирюзовые тона к синему и немного гасит их"""
    hsv = np.asarray(im.convert("HSV")).astype(float).copy()
    H, S = hsv[..., 0], hsv[..., 1]
    m = np.clip(1 - np.abs(H - 126) / 32, 0, 1) * np.clip(S / 60, 0, 1)
    hsv[..., 0] = H + m * 18
    hsv[..., 1] = S * (1 - 0.42 * m)
    return Image.fromarray(hsv.clip(0, 255).astype("uint8"), "HSV").convert("RGB")


def run(name):
    url = f"https://images.unsplash.com/photo-{PHOTOS[name]}?w=2600&q=88&fm=jpg&fit=max"
    im = Image.open(io.BytesIO(urllib.request.urlopen(url, timeout=60).read())).convert("RGB")
    if name in LOGOS:
        im = clean(im, LOGOS[name])
    if name in TEAL:
        im = cool(im)
    for w in WIDTHS:
        # вертикальным кадрам самый большой размер не нужен
        if w == 2200 and im.height > im.width:
            w_out = 1600
        else:
            w_out = w
        r = im.resize((w_out, round(im.height * w_out / im.width)), Image.LANCZOS)
        r.save(os.path.join(OUT, f"{name}-{w}.webp"), quality=76, method=6)
    return name, im.size


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    with ThreadPoolExecutor(8) as ex:
        for name, size in ex.map(run, sys.argv[1:] or PHOTOS):
            print(name, size)
