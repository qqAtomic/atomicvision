# -*- coding: utf-8 -*-
"""
Сборка веб-ассетов для портфолио Atomic Vision.

Берёт исходники из D:\\ATM06VIS (только PROJECTS и логотипы), кладёт
оптимизированные .webp в assets/works и готовит логотипы/фавикон/OG-картинку.

Запуск:  python tools/build_assets.py
"""
import json
import os
import sys
from datetime import datetime
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFile

ImageFile.LOAD_TRUNCATED_IMAGES = True
Image.MAX_IMAGE_PIXELS = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r"D:\ATM06VIS"
POSTERS = os.path.join(SRC, "PROJECTS", "POSTERS")
FAVORITE = os.path.join(SRC, "PROJECTS", "FAVORITE")
PNG = os.path.join(SRC, "PNG")
WORKS_OUT = os.path.join(ROOT, "assets", "works")
CARD_OUT = os.path.join(WORKS_OUT, "card")
ASSETS = os.path.join(ROOT, "assets")
os.makedirs(WORKS_OUT, exist_ok=True)
os.makedirs(CARD_OUT, exist_ok=True)

PAPER = (242, 240, 234)

# out name -> (source folder, source file, max side, mode)
# mode: "fit" — вписать в квадрат max side; "w" — ограничить по ширине; "h" — по высоте
ITEMS = {
    # --- posters ---
    "stay-geeky":      (POSTERS, "Без имвфывени-1@3x.jpg", 1800, "fit"),
    "missing":         (POSTERS, "Без имени-2.png", 1800, "fit"),
    "passport-01":     (POSTERS, "Без именddasasи-1@3x@3x.jpg", 1800, "h"),
    "passport-02":     (POSTERS, "Без имевфывни-1@3x.jpg", 1800, "h"),
    "passport-03":     (POSTERS, "Паспортный портрет дdadsaевушки с пирсингом.png", 1800, "h"),
    "watch":           (POSTERS, "322332.png", 1800, "fit"),
    "graphic-design":  (POSTERS, "Без им123123ени-1.png", 1800, "fit"),
    "growing-pains":   (POSTERS, "Без-им11ени-1.jpg", 1800, "fit"),
    "mogul":           (POSTERS, "Без имени123123312123123-1.png", 1800, "fit"),
    # --- mockups: три дизайна джинсовой куртки ---
    "denim":           (POSTERS, "test2.jpg", 1500, "fit"),
    "denim-morfi":     (POSTERS, "morfi.jpg", 1500, "fit"),
    "denim-vintage":   (POSTERS, "Design-After-Death---Vintage-Denim-Jacket---Mock-up-Template.jpg", 1500, "fit"),
    # --- lettering (FAVORITE) ---
    "lettering-thorn":   (FAVORITE, "2323.jpg", 1600, "w"),
    "lettering-steel":   (FAVORITE, "авпавпвапавп-1.jpg", 1600, "w"),
    "lettering-cobalt":  (FAVORITE, "Без иывфмени-1.png", 1600, "w"),
    "lettering-acid":    (FAVORITE, "Бежэз имени-2@3x.png", 1600, "w"),
    "lettering-violet":  (FAVORITE, "мфвыорфи хуйня.png", 1600, "w"),
    "lettering-mint":    (FAVORITE, "Без ивыфвфывмени-1.png", 1600, "w"),
    "lettering-drip":    (FAVORITE, "Без имеdasни-1.png", 1600, "w"),
    "lettering-duo":     (FAVORITE, "Без-fdsfsdимени-1.jpg", 1600, "w"),
    "lettering-deluxe":  (FAVORITE, "sda.jpg", 1600, "w"),
    "lettering-glitch":  (FAVORITE, "Безasd имени-1@3x.png", 1600, "w"),
}


def flatten(im):
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, PAPER + (255,))
        bg.alpha_composite(im)
        im = bg.convert("RGB")
    else:
        im = im.convert("RGB")
    return im


def resize(im, max_side, mode):
    w, h = im.size
    if mode == "w":
        scale = max_side / w
    elif mode == "h":
        scale = max_side / h
    else:
        scale = max_side / max(w, h)
    if scale >= 1:
        return im
    nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
    return im.resize((nw, nh), Image.Resampling.LANCZOS)


def build_works():
    manifest_path = os.path.join(WORKS_OUT, "manifest.json")
    old = {}
    if os.path.exists(manifest_path):
        try:
            with open(manifest_path, encoding="utf-8") as f:
                old = json.load(f)
        except Exception:
            old = {}
    manifest = {}
    for out, (folder, fname, max_side, mode) in ITEMS.items():
        src = os.path.join(folder, fname)
        if not os.path.exists(src):
            # Исходники в D:\ATM06VIS могут переименовываться/исчезать.
            # Уже собранный ассет не трогаем, просто сохраняем его данные.
            print(f"SKIP {out}: исходник не найден — {src}")
            if out in old:
                manifest[out] = old[out]
            continue
        im = src_im = flatten(Image.open(src))
        im = resize(im, max_side, mode)
        dst = os.path.join(WORKS_OUT, out + ".webp")
        im.save(dst, "WEBP", quality=84, method=6)
        # облегчённая версия для сетки и ленты
        card_side = 760 if out.startswith("lettering") else 1100
        card = resize(src_im, card_side, "w" if out.startswith("lettering") else "fit")
        card_dst = os.path.join(CARD_OUT, out + ".webp")
        card.save(card_dst, "WEBP", quality=80, method=6)
        year = datetime.fromtimestamp(os.path.getmtime(src)).year
        manifest[out] = {"w": card.width, "h": card.height, "fullW": im.width, "fullH": im.height,
                         "year": year, "kb": round(os.path.getsize(card_dst) / 1024),
                         "fullKb": round(os.path.getsize(dst) / 1024)}
        print(f"{out:18s} card {card.width}x{card.height} {manifest[out]['kb']} KB | "
              f"full {im.width}x{im.height} {manifest[out]['fullKb']} KB  ({year})")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    return manifest


def trim_alpha(im, pad_ratio=0.04):
    bbox = im.getchannel("A").getbbox()
    im = im.crop(bbox)
    pad = round(max(im.size) * pad_ratio)
    out = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0))
    out.alpha_composite(im, (pad, pad))
    return out


def recolor(im, rgb):
    r, g, b, a = im.split()
    return Image.merge("RGBA", (Image.new("L", im.size, rgb[0]), Image.new("L", im.size, rgb[1]),
                                Image.new("L", im.size, rgb[2]), a))


def build_logos():
    # Primary mark: heart-atom (transparent, trimmed)
    src = os.path.join(PNG, "Logo v22.png")
    heart = trim_alpha(Image.open(src).convert("RGBA"))
    heart = heart.resize((768, round(768 * heart.height / heart.width)), Image.Resampling.LANCZOS)
    heart.save(os.path.join(ASSETS, "logo-heart.png"), optimize=True)
    recolor(heart, (242, 240, 234)).save(os.path.join(ASSETS, "logo-heart-light.png"), optimize=True)
    recolor(heart, (200, 245, 60)).save(os.path.join(ASSETS, "logo-heart-lime.png"), optimize=True)

    # Secondary small mark: classic atom (for favicon)
    atom_src = os.path.join(PNG, "Atomic", "Atmc.png")
    atom = Image.open(atom_src).convert("RGBA")
    atom = trim_alpha(atom, 0.0)
    atom.resize((64, round(64 * atom.height / atom.width)), Image.Resampling.LANCZOS).save(
        os.path.join(ASSETS, "favicon.png"), optimize=True)

    # Apple touch icon: paper + ink heart
    canvas = Image.new("RGB", (180, 180), PAPER)
    mark = recolor(heart, (14, 14, 12))
    mark.thumbnail((120, 120), Image.Resampling.LANCZOS)
    canvas.paste(mark, ((180 - mark.width) // 2, (180 - mark.height) // 2), mark)
    canvas.save(os.path.join(ASSETS, "apple-touch-icon.png"), optimize=True)
    print("logos built")


def build_og():
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    ink = (14, 14, 12)
    lime = (200, 245, 60)

    def font(path, size):
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            return ImageFont.load_default()

    f_big = font(r"C:\Windows\Fonts\ariblk.ttf", 152)
    f_small = font(r"C:\Windows\Fonts\consola.ttf", 22)
    f_mid = font(r"C:\Windows\Fonts\arialbd.ttf", 30)

    d.text((64, 56), "PORTFOLIO — 2026", font=f_small, fill=ink)
    d.text((W - 64, 56), "GRAPHIC DESIGNER", font=f_small, fill=ink, anchor="ra")
    d.text((58, 168), "ATOMIC", font=f_big, fill=ink)
    d.text((58, 318), "VISION", font=f_big, fill=ink)
    d.rectangle([W - 64 - 260, 150, W - 64, 154], fill=ink)

    heart = Image.open(os.path.join(ASSETS, "logo-heart.png")).convert("RGBA")
    mark = recolor(heart, ink)
    mark.thumbnail((190, 190), Image.Resampling.LANCZOS)
    img.paste(mark, (W - 64 - mark.width, 186), mark)

    d.text((64, H - 96), "LETTERING  /  POSTERS  /  VISUAL IDENTITY", font=f_small, fill=ink)
    d.rectangle([64, H - 54, 64 + 96, H - 48], fill=lime)
    d.text((W - 64, H - 96), "UKRAINE · REMOTE", font=f_small, fill=ink, anchor="ra")
    img.save(os.path.join(ASSETS, "og.jpg"), quality=88, optimize=True)
    print("og built")


if __name__ == "__main__":
    build_works()
    build_logos()
    build_og()
    total = sum(os.path.getsize(os.path.join(CARD_OUT, f)) for f in os.listdir(CARD_OUT) if f.endswith(".webp"))
    print(f"TOTAL card webp: {total/1024/1024:.2f} MB")
