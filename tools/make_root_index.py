# -*- coding: utf-8 -*-
"""
Собирает корневой index.html (в папке над atomic-vision-portfolio) —
это точная копия основного index.html, но все пути к css/js/fonts/assets
в ней дополнены префиксом "atomic-vision-portfolio/".

Зачем: чтобы сайт открывался сразу по корневому index.html рабочей папки.
Основной сайт остаётся в atomic-vision-portfolio/ и работает самостоятельно.

Запуск после правок в atomic-vision-portfolio/index.html:
    python tools/make_root_index.py
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # .../atomic-vision-portfolio
WORKDIR = os.path.dirname(ROOT)
PREFIX = os.path.basename(ROOT).replace("\\", "/") + "/"

src_path = os.path.join(ROOT, "index.html")
dst_path = os.path.join(WORKDIR, "index.html")

html = open(src_path, encoding="utf-8").read()

# 1) data-base на <html> — по нему app.js строит пути к картинкам
html, count = re.subn(
    r'<html\b([^>]*)>',
    lambda m: '<html' + m.group(1) + ' data-base="' + PREFIX + '">' if 'data-base=' not in m.group(1) else m.group(0),
    html,
    count=1,
)

if not count or 'data-base="' not in html:
    raise SystemExit("Не найден тег <html> в index.html")

# 2) пути в href/src/content, которые начинаются с папок сайта
pattern = re.compile(r'\b(href|src|content)="((?:assets|css|js|fonts)/)')
html = pattern.sub(lambda m: m.group(1) + '="' + PREFIX + m.group(2), html)

with open(dst_path, "w", encoding="utf-8", newline="\n") as f:
    f.write(html)

print("Готово:", dst_path)
