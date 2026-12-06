"""Finish the English pass on the challenge page."""

import pathlib

REPO = pathlib.Path(
    r"C:\Users\ASUS\.mavis\sessions\mvs_559b131d4a87422abff686df88813e2b"
    r"\workspace\pasok-ctf"
)

PAIRS = [
    ("<title>Bote · BANDILA</title>", "<title>Bottle · BANDILA</title>"),
    ('<label for="flag">Ang flag</label>', '<label for="flag">The flag</label>'),
    ("<span>Ginawa ni zham · Isang flag kada linggo</span>",
     "<span>Made by zham · One flag a week</span>"),
    ('$("title").textContent = "WALANG BOTE";', '$("title").textContent = "NO BOTTLE";'),
    ("· ${c.tag} · init ${c.heat}`;", "· ${c.tag} · heat ${c.heat}`;"),
    ('<a href="/#kwento">', '<a href="/#kwento">'),
]

p = REPO / "public" / "challenge.html"
t = p.read_text(encoding="utf-8")
for a, b in PAIRS:
    if a not in t:
        print("NOT FOUND:", a[:60])
    t = t.replace(a, b)
p.write_text(t, encoding="utf-8", newline="")
print("updated challenge.html")
