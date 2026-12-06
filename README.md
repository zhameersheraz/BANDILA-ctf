# PASOK

A weekly CTF league for the Philippines. One batch of three challenges every week, built from
techniques that were solved in real CTFs, with a live board and a write-up when the batch closes.

Live site: https://pasok.tampugao.workers.dev

## How a week works

- **Lote 001** is live now, three challenges, 450 points in total.
- Every week a new batch drops with fresh instances. The instances are generated, so nothing from
  another CTF is redistributed and the same technique never has the same ciphertext twice.
- Solve a challenge, submit the flag with a handle, and the board updates. The solve feed is
  live, it polls every five seconds.
- When the batch closes, the write-up goes up: the real solve, with the terminal output.

## The dial

The dial on the landing page is the one control. It sets how hot the page is, which colours are
in play, how hard the display type leans, and it filters the catalogue to the challenges up to
the heat you can handle. It is the same idea as a chilli thermometer, except the heat is a
difficulty.

## The challenges in this drop

| Challenge | Heat | Points | What it is |
|---|---|---|---|
| Hugis ng Lihim | 2 | 100 | Beaufort cipher, base32, key given |
| Selyo ng Tagapagamos | 4 | 150 | RSA with e = 3, integer cube root |
| Susi ng Kahapon | 6 | 200 | Repeating key XOR with a known plaintext crib |

Every one of them comes from a technique in zham's own CTF write-ups, most of them from the
Pointer Overflow 2026 set he solved alone.

## Running it

The site is a Cloudflare Worker: static assets for the pages, and three API routes for the flag
check, the board and the feed. Scores live in Workers KV.

```
npm install
npx wrangler dev          # local, with a local KV
npx wrangler deploy       # live
```

## Adding a week

The generator writes the drop, the challenge instances and the hash table. It never writes the
flag into the site, only its sha256.

```
python tools/gen_drop.py
npx wrangler deploy
```

Then edit `public/data/drop.json` for the batch name and the dates, and the new instances and
their hashes are in place.

## The API

```
POST /api/solve        {"id": "hugis-ng-lihim", "handle": "zham", "flag": "PASOK{...}"}
GET  /api/leaderboard  the board and the number of solves
GET  /api/feed         the last twelve solves
```

A flag is only ever compared as a sha256 hash on the worker. The plaintext never leaves the
generator, and the page only ever gets the ciphertext.

## Layout

```
public/          the site, style.css and app.js hold the whole design
public/data/     drop.json, the batch manifest
src/index.js     the worker: flag check, leaderboard, feed
src/flags.js     sha256 of each flag, generated
tools/           the generator
```
