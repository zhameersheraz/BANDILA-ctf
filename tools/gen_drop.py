"""
Generate one weekly drop of BANDILA challenges.

Every challenge is a fresh instance built from a technique zham has written up
before, so nothing from another CTF is redistributed. The plaintext flag is
hashed here and only the hash goes into the worker, so the answer never sits
in the page or in the repository.
"""

import hashlib
import json
import random
import string
from pathlib import Path

BASE = Path(
    r"C:\Users\ASUS\.mavis\sessions\mvs_559b131d4a87422abff686df88813e2b\workspace\pasok-ctf"
)
OUT = BASE / "public" / "data"
OUT.mkdir(parents=True, exist_ok=True)

rng = random.Random(20261207)
B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"


def b32(data: bytes) -> str:
    bits = "".join(f"{b:08b}" for b in data)
    pad = (-len(bits)) % 5
    bits += "0" * pad
    return "".join(B32[int(bits[i:i + 5], 2)] for i in range(0, len(bits), 5))


def words(n: int) -> list[str]:
    pool = [
        "banay", "kape", "saging", "ligtas", "tapis", "dugo", "sablay", "lupa",
        "baka", "tala", "huli", "unaga", "bayan", "palay", "dagat", "pusod",
    ]
    return [rng.choice(pool) for _ in range(n)]


def slug(s: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in s.lower()).strip("-")


def flag_for(title: str, rng_: random.Random) -> str:
    body = []
    for _ in range(3):
        body.append("".join(rng_.choice(string.ascii_lowercase + string.digits)
                            for _ in range(rng_.randint(4, 6))))
    slug = title.lower().replace(" ", "_").replace("'", "")
    return f"BANDILA{{{slug}_{'_'.join(body)}}}"


def sha(s: str) -> str:
    return hashlib.sha256(s.encode()).hexdigest()


# ---------------------------------------------------------------- challenge 1
def beaufort():
    """Beaufort: P = (K - C) mod 26. The key is a word, the cipher is base32."""
    title = "The Weight of a Secret"
    key = rng.choice(["BISLIT", "PUNTO", "LANGIT", "KURYENTE", "SILIP"])
    flag = flag_for(title, rng)
    body = flag[len("BANDILA{"):-1]
    cipher = "".join(
        chr((ord(key[i % len(key)]) - ord(c)) % 26 + 65) for i, c in enumerate(body)
    )
    return {
        "id": slug(title),
        "title": title,
        "tag": "Cipher",
        "heat": 2,
        "heatLabel": "warm up",
        "points": 100,
        "quote": "a firm handshake",
        "bestOn": "cryptographers who like a clean alphabet",
        "blurb": "The message is locked with Beaufort. The key is a Filipino word, "
                 "spelled the way a Filipino would spell it, and the whole thing is "
                 "base32.",
        "how": "Beaufort: P = (K - C) mod 26, letters only. The braces are around it.",
        "data": {
            "cipher_b32": b32(cipher.encode()),
            "key": key,
            "alphabet": "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
        },
        "flag": flag,
    }


# ---------------------------------------------------------------- challenge 2
def toy_rsa():
    """e = 3 RSA with a short message. Recover it with an integer cube root."""
    title = "The Notary's Seal"
    flag = flag_for(title, rng)
    m = int.from_bytes(flag.encode(), "big")
    while True:
        p = rng.getrandbits(1024) | (1 << 1023) | 1
        q = rng.getrandbits(1024) | (1 << 1023) | 1
        if p == q:
            continue
        n = p * q
        if m ** 3 < n and len(bin(n)) - 2 == 2048:
            break
    c = pow(m, 3, n)
    return {
        "id": slug(title),
        "title": title,
        "tag": "Seal",
        "heat": 4,
        "heatLabel": "spicy",
        "points": 150,
        "quote": "a stamp that forgives",
        "bestOn": "anyone who remembers that a cube root is a cube root",
        "blurb": "The notary sealed the message with exponent 3. The modulus is "
                 "big enough to look serious. The message is not.",
        "how": "The message cubed, reduced mod n. The message is small enough "
               "that m^3 never reached n, so an integer cube root of c is the answer.",
        "data": {
            "n_hex": hex(n),
            "c_hex": hex(c),
            "e": 3,
        },
        "flag": flag,
    }


# ---------------------------------------------------------------- challenge 3
def xor_crib():
    """Repeating key XOR with a known plaintext crib to recover the key."""
    title = "Yesterday's Chilli"
    flag = flag_for(title, rng)
    key = "".join(rng.choice(string.ascii_uppercase) for _ in range(5))
    crib = "BANDILA{"
    ct = bytes(a ^ b for a, b in zip(crib.encode(), (key * 10).encode()))
    full = bytes(a ^ b for a, b in zip(flag.encode(), (key * 40).encode()))
    return {
        "id": slug(title),
        "title": title,
        "tag": "Chilli",
        "heat": 6,
        "heatLabel": "spicy",
        "points": 200,
        "quote": "call the locksmith first",
        "bestOn": "people who know that a crib is a gift",
        "blurb": "A single byte key, repeated, over the whole flag. You are also "
                 "given the first five bytes of the message, encrypted with the same key.",
        "how": "XOR the known prefix against its own ciphertext, that is the key, "
               "then XOR the whole thing again.",
        "data": {
            "cipher_hex": full.hex(),
            "crib_cipher_hex": ct.hex(),
            "key_length": 5,
        },
        "flag": flag,
    }


challenges = []
for maker in (beaufort, toy_rsa, xor_crib):
    print("building", maker.__name__, flush=True)
    challenges.append(maker())
    print("  done", maker.__name__, flush=True)

for c in challenges:
    c["flag_sha256"] = sha(c["flag"])

manifest = {
    "league": "BANDILA",
    "batch": "Batch 001",
    "batch_id": 1,
    "drop_at": "2026-12-11T20:00:00+08:00",
    "closes_at": "2026-12-18T20:00:00+08:00",
    "total_points": sum(c["points"] for c in challenges),
    "challenges": [
        {k: v for k, v in c.items() if k != "flag"} for c in challenges
    ],
}

(OUT / "drop.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

hashes = {c["id"]: c["flag_sha256"] for c in challenges}
(BASE / "src").mkdir(parents=True, exist_ok=True)
(BASE / "src" / "flags.json").write_text(json.dumps(hashes, indent=2), encoding="utf-8")
# The worker imports a module, not a JSON file, so the hash table is emitted
# as JavaScript and bundled with the worker.
(BASE / "src" / "flags.js").write_text(
    "// sha256 of each flag, the flag itself never leaves the generator.\n"
    "export default " + json.dumps(hashes, indent=2) + ";\n",
    encoding="utf-8",
)

print("drop", manifest["batch"], "with", len(challenges), "challenges")
for c in challenges:
    print(f"  {c['id']:22} heat {c['heat']}  {c['points']:4} pts  {c['flag']}")
