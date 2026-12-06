import random
import string

rng = random.Random(1)
flag = "PASOK{hugis_ng_lihim_abc123}"
m = int.from_bytes(flag.encode(), "big")
print("m bits", len(bin(m)) - 2, "m^3 bits", len(bin(m ** 3)) - 2)
for i in range(5):
    p = rng.getrandbits(512) | (1 << 511) | 1
    q = rng.getrandbits(512) | (1 << 511) | 1
    n = p * q
    print(i, "n bits", len(bin(n)) - 2, "m3<n", m ** 3 < n, "eq", len(bin(n)) - 2 == 1024)
