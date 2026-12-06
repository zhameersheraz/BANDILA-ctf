"""Translate the challenge page."""

import pathlib

REPO = pathlib.Path(
    r"C:\Users\ASUS\.mavis\sessions\mvs_559b131d4a87422abff686df88813e2b"
    r"\workspace\pasok-ctf"
)

PAIRS = [
    ('<a href="/#bote">Mga bote</a>', '<a href="/#bote">Bottles</a>'),
    ('<a href="/#init">Init</a>', '<a href="/#init">Heat</a>'),
    ('<a href="/#submit">I-submit</a>', '<a href="/#submit">Submit</a>'),
    ('<span class="sticker" id="tag">Bote</span>',
     '<span class="sticker" id="tag">Bottle</span>'),
    ("<span>BANDILA · Linggo 001 · 2026</span>",
     "<span>BANDILA · Week 001 · 2026</span>"),
    ("<span>Ginawa ni zham · Isang bandila kada linggo</span>",
     "<span>Made by zham · One flag a week</span>"),
    ("<h2 id=\"howTitle\">Paano ito</h2>", "<h2 id=\"howTitle\">How to do it</h2>"),
    ('<label for="handle">Iyong handle</label>',
     '<label for="handle">Your handle</label>'),
    ('placeholder="halimbawa: zham"', 'placeholder="for example zham"'),
    ('<label for="flag">Ang bandila</label>',
     '<label for="flag">The flag</label>'),
    ('<button class="go" type="submit">Pasok</button>',
     '<button class="go" type="submit">Submit</button>'),
    ('<div class="verdict" id="verdict"></div>',
     '<div class="verdict" id="verdict">Hint: the flag looks like BANDILA{...}.</div>'),
    ('<div class="label">Ciphertext, base32</div>', '<div class="label">Ciphertext, base32</div>'),
    ('<div class="label">Susi</div>', '<div class="label">Key</div>'),
    ('<div class="label">Alpabeto</div>', '<div class="label">Alphabet</div>'),
    ('<div class="label">c = m^${d.e} mod n</div>', '<div class="label">c = m^${d.e} mod n</div>'),
    ('<div class="label">e</div>', '<div class="label">Exponent</div>'),
    ('<div class="label">Ang unang bytes ng menshe, naka-encrypt din</div>',
     '<div class="label">The first bytes of the message, encrypted with the same key</div>'),
    ('<div class="label">Haba ng susi</div>', '<div class="label">Key length</div>'),
    ('verdict.textContent = `Pasok. +${data.points} puntos.`;',
     'verdict.textContent = `Correct. +${data.points} points.`;'),
    ('verdict.textContent = "Hindi. Subukan ulit.";',
     'verdict.textContent = "Not that one. Try again.";'),
    ('verdict.textContent = "Hindi makausap ang server.";',
     'verdict.textContent = "Could not reach the server.";'),
    ('$("best").textContent = `Best on: ${c.bestOn}. ${c.points} puntos.`;',
     '$("best").textContent = `Best on: ${c.bestOn}. ${c.points} points.`;'),
]

p = REPO / "public" / "challenge.html"
t = p.read_text(encoding="utf-8")
for a, b in PAIRS:
    if a not in t:
        print("NOT FOUND:", a[:60])
    t = t.replace(a, b)
p.write_text(t, encoding="utf-8", newline="")
print("updated challenge.html")
