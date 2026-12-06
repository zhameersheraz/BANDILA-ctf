"""Switch the drop into English and give the challenges English names."""

import pathlib

REPO = pathlib.Path(
    r"C:\Users\ASUS\.mavis\sessions\mvs_559b131d4a87422abff686df88813e2b"
    r"\workspace\pasok-ctf"
)

EDITS = {
    "tools/gen_drop.py": [
        ('title = "Hugis ng Lihim"', 'title = "The Weight of a Secret"'),
        ('"tag": "Lihim"', '"tag": "Cipher"'),
        ('"heatLabel": "mainit pa"', '"heatLabel": "warm up"'),
        ('title = "Selyo ng Tagapagamos"', 'title = "The Notary\'s Seal"'),
        ('"tag": "Selyo"', '"tag": "Seal"'),
        ('"heatLabel": "nasisiwal na"', '"heatLabel": "spicy"'),
        ('title = "Susi ng Kahapon"', 'title = "Yesterday\'s Chilli"'),
        ('"tag": "Susi"', '"tag": "Chilli"'),
        ('"batch": "Lote 001"', '"batch": "Batch 001"'),
    ],
}

for rel, pairs in EDITS.items():
    p = REPO / rel
    t = p.read_text(encoding="utf-8")
    for a, b in pairs:
        if a not in t:
            print("NOT FOUND:", a)
        t = t.replace(a, b)
    p.write_text(t, encoding="utf-8", newline="")
    print("updated", rel)
