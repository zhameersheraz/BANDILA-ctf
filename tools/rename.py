"""Switch the project over to the new name."""

import pathlib

REPO = pathlib.Path(
    r"C:\Users\ASUS\.mavis\sessions\mvs_559b131d4a87422abff686df88813e2b"
    r"\workspace\pasok-ctf"
)

EDITS = {
    "tools/gen_drop.py": [
        ("Generate one weekly drop of PASOK challenges.",
         "Generate one weekly drop of BANDILA challenges."),
        ("PASOK{", "BANDILA{"),
        ('"league": "PASOK"', '"league": "BANDILA"'),
    ],
    "public/challenge.html": [
        ("PASOK · Linggo 001", "BANDILA · Linggo 001"),
        ("· PASOK`;", "· BANDILA`;"),
        ('href="/#pasok"', 'href="/#submit"'),
    ],
    "public/index.html": [
        ('href="#pasok"', 'href="#submit"'),
        ('id="pasok"', 'id="submit"'),
    ],
    "README.md": [
        ("# PASOK", "# BANDILA"),
        ("https://pasok.tampugao.workers.dev", "https://bandila.pages.dev"),
        ('"flag": "PASOK{...}"', '"flag": "BANDILA{...}"'),
    ],
}

for rel, pairs in EDITS.items():
    p = REPO / rel
    t = p.read_text(encoding="utf-8")
    for a, b in pairs:
        t = t.replace(a, b)
    p.write_text(t, encoding="utf-8", newline="")
    print("updated", rel)

print()
for rel in ("public/challenge.html", "public/index.html", "public/app.js"):
    p = REPO / rel
    for i, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
        if "PASOK" in line or "pasok" in line:
            print(f"left over {rel}:{i}: {line.strip()}")
