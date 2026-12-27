# -*- coding: utf-8 -*-
"""
Сборка веб-ассетов для портфолио Atomic Vision.

Постеры берутся из папки «Новая папка» на рабочем столе (четыре раздела:
Graphic Deisgn, Photo Experiments, Typography, Visual Experiments).
Леттеринг и мокапы — из D:\\ATM06VIS (PROJECTS\\FAVORITE и PROJECTS\\POSTERS).
Логотипы — из D:\\ATM06VIS\\PNG.

Результат: оптимизированные .webp в assets/works и assets/works/card,
манифест размеров, логотипы/фавикон и OG-картинка.

Запуск:  python tools/build_assets.py
"""
import json
import os
from datetime import datetime
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFile

ImageFile.LOAD_TRUNCATED_IMAGES = True
Image.MAX_IMAGE_PIXELS = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = r"D:\ATM06VIS"
DESKTOP = os.path.join(os.path.expanduser("~"), "Desktop")
NEW = os.path.join(DESKTOP, "Новая папка")

FOLDERS = {
    "graphic": os.path.join(NEW, "Graphic Deisgn"),
    "photo": os.path.join(NEW, "Photo Experiments"),
    "type": os.path.join(NEW, "Typography"),
    "visual": os.path.join(NEW, "Visual Experiments"),
    "favorite": os.path.join(SRC, "PROJECTS", "FAVORITE"),
    "posters": os.path.join(SRC, "PROJECTS", "POSTERS"),
    "png": os.path.join(SRC, "PNG"),
}

WORKS_OUT = os.path.join(ROOT, "assets", "works")
CARD_OUT = os.path.join(WORKS_OUT, "card")
ASSETS = os.path.join(ROOT, "assets")
os.makedirs(WORKS_OUT, exist_ok=True)
os.makedirs(CARD_OUT, exist_ok=True)

PAPER = (242, 240, 234)

# id (имя файла ассета) -> (папка из FOLDERS, исходник, тип)
# тип: "poster" — постер (полная 1800 px, карточка 1100 px)
#      "lettering" — леттеринг (по ширине 1600 / карточка 760 px)
#      "mockup" — мокап (1500 px / карточка 1100 px)
ITEMS = {
    # ===== Graphic Deisgn (18) =====
    "16-songs":            ("graphic", "16 SONGS.jpg", "poster"),
    "addicted":            ("graphic", "Addicted.jpg", "poster"),
    "atomic-vision":       ("graphic", "Atomic Vision.jpg", "poster"),
    "away-from-it":        ("graphic", "AwayFromIt.jpg", "poster"),
    "back-home":           ("graphic", "Back Home.jpg", "poster"),
    "censored":            ("graphic", "Censored.jpg", "poster"),
    "growing-pains":       ("graphic", "GROWING PAINS.jpg", "poster"),
    "juice-wrld":          ("graphic", "Juice Wrld.jpg", "poster"),
    "missing":             ("graphic", "MISSING.png", "poster"),
    "morfi-morfi":         ("graphic", "Morfi Morfi.jpg", "poster"),
    "physical-touch":      ("graphic", "Pcysical Touch.jpg", "poster"),
    "pink-lyfe":           ("graphic", "Pink Lyfe.jpg", "poster"),
    "something-missing":   ("graphic", "SOMETHING MISSING.jpg", "poster"),
    "sad-n-saint":         ("graphic", "Sad n Saint.jpg", "poster"),
    "stay-geeky":          ("graphic", "Stay Geeky.jpg", "poster"),
    "to-pimp-a-butterfly": ("graphic", "To Pimp a Butterfly.jpg", "poster"),
    "vision":              ("graphic", "Vision.jpg", "poster"),
    "yeat-dead":           ("graphic", "Yeat.jpg", "poster"),

    # ===== Photo Experiments (13) =====
    "3x3":                     ("photo", "3x3.jpg", "poster"),
    "6093":                    ("photo", "6093.jpg", "poster"),
    "first-blood":             ("photo", "First Blood.jpg", "poster"),
    "gleesh-place":            ("photo", "Gleesh Place.jpg", "poster"),
    "low-hearts":              ("photo", "Low Hearts.jpg", "poster"),
    "luh-geek":                ("photo", "Luh Geek.png", "poster"),
    "minecraft-portal":        ("photo", "Minecraft Portal.jpg", "poster"),
    "money-morfi":             ("photo", "Money Morfi.jpg", "poster"),
    "morfi-morfi-manifesto":   ("photo", "Morfi Morfi.png", "poster"),
    "paranoid":                ("photo", "Paranoid.jpg", "poster"),
    "stylelyfe-negative":      ("photo", "StyleLyfe.jpg", "poster"),
    "vampheats":               ("photo", "VampHeats.jpg", "poster"),
    "xray":                    ("photo", "Xray.jpg", "poster"),

    # ===== Typography (12) =====
    "2y2k-atomic-vision":   ("type", "2Y2K Atomic Vision.png", "poster"),
    "blast-atomic":         ("type", "Blast Atomic.png", "poster"),
    "chrome-atomic":        ("type", "Chrome Atomic.jpg", "poster"),
    "fire-atomic":          ("type", "Fire Atomic.png", "poster"),
    "glass-atomic":         ("type", "Glass Atomic.jpg", "poster"),
    "internet-atomic":      ("type", "Internet Atomic.jpg", "poster"),
    "joke-atomic":          ("type", "Joke Atomic.png", "poster"),
    "joke-lineup":          ("type", "Joke.jpg", "poster"),
    "luff-n-sip-records":   ("type", "Luff n sip Records.jpg", "poster"),
    "rock-ur-atomicy":      ("type", "ROCK UR ATOMICy.png", "poster"),
    "stars-atomic":         ("type", "Stars Atomic.png", "poster"),
    "y2k-atomic":           ("type", "Y2K Atomic.jpg", "poster"),

    # ===== Visual Experiments (10) =====
    "always-alive":             ("visual", "Always Alive.jpg", "poster"),
    "atomic-vision-experiment": ("visual", "Atomic Vision experiment.jpg", "poster"),
    "idk":                      ("visual", "Idk.jpg", "poster"),
    "interlude":                ("visual", "Interlude.jpg", "poster"),
    "lyfe-party":               ("visual", "LYFE PARTY.jpg", "poster"),
    "morfi-experiment":         ("visual", "Morfi experiment.png", "poster"),
    "sad-n-saint-experiment":   ("visual", "Sad n Saint experiment.jpg", "poster"),
    "stylelyfe-blue":           ("visual", "StyleLyfe.jpg", "poster"),
    "ultimate-pain":            ("visual", "ULTIMATEPAIN.png", "poster"),
    "x2":                       ("visual", "X2.jpg", "poster"),

    # ===== Леттеринг (FAVORITE) =====
    "lettering-thorn":   ("favorite", "2323.jpg", "lettering"),
    "lettering-steel":   ("favorite", "авпавпвапавп-1.jpg", "lettering"),
    "lettering-cobalt":  ("favorite", "Без иывфмени-1.png", "lettering"),
    "lettering-acid":    ("favorite", "Бежэз имени-2@3x.png", "lettering"),
    "lettering-violet":  ("favorite", "мфвыорфи хуйня.png", "lettering"),
    "lettering-mint":    ("favorite", "Без ивыфвфывмени-1.png", "lettering"),
    "lettering-drip":    ("favorite", "Без имеdasни-1.png", "lettering"),
    "lettering-duo":     ("favorite", "Без-fdsfsdимени-1.jpg", "lettering"),
    "lettering-deluxe":  ("favorite", "sda.jpg", "lettering"),
    "lettering-glitch":  ("favorite", "Безasd имени-1@3x.png", "lettering"),

    # ===== Мокапы (три дизайна джинсовки) =====
    "denim":           ("posters", "test2.jpg", "mockup"),
    "denim-morfi":     ("posters", "morfi.jpg", "mockup"),
    "denim-vintage":   ("posters", "Design-After-Death---Vintage-Denim-Jacket---Mock-up-Template.jpg", "mockup"),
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
    for out, (folder_key, fname, kind) in ITEMS.items():
        src = os.path.join(FOLDERS[folder_key], fname)
        if not os.path.exists(src):
            print(f"SKIP {out}: исходник не найден — {src}")
            if out in old:
                manifest[out] = old[out]
            continue
        src_im = flatten(Image.open(src))
        if kind == "lettering":
            full = resize(src_im, 1600, "w")
            card = resize(src_im, 760, "w")
        elif kind == "mockup":
            full = resize(src_im, 1500, "fit")
            card = resize(src_im, 1100, "fit")
        else:
            full = resize(src_im, 1600, "fit")
            card = resize(src_im, 1000, "fit")
        full_q = 82 if kind == "poster" else 84
        dst = os.path.join(WORKS_OUT, out + ".webp")
        full.save(dst, "WEBP", quality=full_q, method=6)
        card_dst = os.path.join(CARD_OUT, out + ".webp")
        card.save(card_dst, "WEBP", quality=78 if kind == "poster" else 80, method=6)
        year = datetime.fromtimestamp(os.path.getmtime(src)).year
        manifest[out] = {"w": card.width, "h": card.height, "fullW": full.width, "fullH": full.height,
                         "year": year, "kb": round(os.path.getsize(card_dst) / 1024),
                         "fullKb": round(os.path.getsize(dst) / 1024)}
        print(f"{out:24s} card {card.width}x{card.height} {manifest[out]['kb']} KB | "
              f"full {full.width}x{full.height} {manifest[out]['fullKb']} KB  ({year})")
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
    src = os.path.join(FOLDERS["png"], "Logo v22.png")
    heart = trim_alpha(Image.open(src).convert("RGBA"))
    heart = heart.resize((768, round(768 * heart.height / heart.width)), Image.Resampling.LANCZOS)
    heart.save(os.path.join(ASSETS, "logo-heart.png"), optimize=True)
    recolor(heart, (242, 240, 234)).save(os.path.join(ASSETS, "logo-heart-light.png"), optimize=True)
    recolor(heart, (200, 245, 60)).save(os.path.join(ASSETS, "logo-heart-lime.png"), optimize=True)

    # Secondary small mark: classic atom (for favicon)
    atom_src = os.path.join(FOLDERS["png"], "Atomic", "Atmc.png")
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

    d.text((64, H - 96), "POSTERS  /  LETTERING  /  COVERS", font=f_small, fill=ink)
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
