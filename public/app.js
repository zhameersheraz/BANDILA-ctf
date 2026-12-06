/* BANDILA front end.
   The dial is the one control. It sets the heat colour of the page, how hard
   the display type leans, and which challenges the catalogue shows.

   The live panel reads one endpoint that returns the board, the per challenge
   counts and the latest solves, and it polls it every few seconds. The board
   is in D1, which reads its own writes straight away, so what the page shows
   is what just landed.
*/

const HEAT_WORDS = [
  "cold",
  "warm up",
  "warm",
  "spicy",
  "hot",
  "hotter",
  "proper hot",
  "very hot",
  "scorching",
  "incendiary",
];

// The ramp runs cold to hot in five steps, the dial picks one of them.
const RAMP = ["--hot-1", "--hot-2", "--hot-3", "--hot-4", "--hot-5"];

const state = {
  drop: null,
  dial: 2,
  seen: new Set(),
  counts: {},
};

const $ = (id) => document.getElementById(id);

function stepFor(heat) {
  const index = Math.min(RAMP.length - 1, Math.floor((heat - 1) / 2));
  return RAMP[index];
}

function paint(heat) {
  const root = document.documentElement;
  const colour = stepFor(heat);
  root.style.setProperty("--heat", String(heat));
  root.style.setProperty("--heat-colour", `var(${colour})`);

  const word = HEAT_WORDS[Math.min(heat, HEAT_WORDS.length) - 1];
  $("dialRead").textContent = `Heat ${heat} · ${word}`;

  const scale = $("heatScale");
  scale.innerHTML = "";
  for (let i = 1; i <= 10; i++) {
    const cell = document.createElement("span");
    if (i <= heat) cell.style.background = `var(${stepFor(i)})`;
    scale.appendChild(cell);
  }

  const fill = $("dialFill");
  if (fill) {
    const h = 130 * (heat / 10);
    fill.setAttribute("height", String(h));
    fill.setAttribute("y", String(166 - h));
    fill.setAttribute("fill", `var(${colour})`);
  }

  renderBotes();
}

function heatChip(c) {
  const n = state.counts[c.id] || 0;
  const solved = n === 1 ? "1 solved" : `${n} solved`;
  return `<span class="heat-chip" style="background: var(${stepFor(c.heat)})">Heat ${c.heat} / 10</span>
          <span class="solved-tag">${solved}</span>`;
}

function renderBotes() {
  if (!state.drop) return;
  const grid = $("boteGrid");
  grid.innerHTML = "";
  let shown = 0;

  for (const c of state.drop.challenges) {
    if (c.heat > state.dial) continue;
    shown++;
    const a = document.createElement("a");
    a.className = "card";
    a.href = `/challenge?id=${encodeURIComponent(c.id)}`;
    a.innerHTML = `
      <div class="card-top">
        <span class="no">No.${String(state.drop.challenges.indexOf(c) + 1).padStart(2, "0")} · ${c.tag}</span>
        ${heatChip(c)}
      </div>
      <h3>${c.title}</h3>
      <p class="quote">“${c.quote}”</p>
      <dl>
        <dt>Heat</dt><dd>${c.heat} / 10 · ${c.heatLabel}</dd>
        <dt>Best on</dt><dd>${c.bestOn}</dd>
        <dt>How</dt><dd>${c.blurb}</dd>
      </dl>
      <div class="points"><b>${c.points}</b><span>points</span></div>
    `;
    grid.appendChild(a);
  }

  if (shown === 0) {
    const note = document.createElement("div");
    note.className = "card locked";
    note.innerHTML = `<h3>No bottle yet</h3><p class="quote">This heat is below the coldest challenge. Move the dial.</p>`;
    grid.appendChild(note);
  }

  $("boteCount").textContent =
    shown === state.drop.challenges.length
      ? `${shown} bottles`
      : `${shown} of ${state.drop.challenges.length} bottles at heat ${state.dial}`;
}

/** The time left before the batch closes. */
function renderCountdown() {
  if (!state.drop || !state.drop.closes_at) return;
  const left = new Date(state.drop.closes_at).getTime() - Date.now();
  const el = $("closes");
  if (left <= 0) {
    el.textContent = "This batch is closed";
    return;
  }
  const days = Math.floor(left / 86400000);
  const hours = Math.floor((left % 86400000) / 3600000);
  const mins = Math.floor((left % 3600000) / 60000);
  el.textContent =
    days > 0
      ? `closes in ${days} days ${hours} hours`
      : `closes in ${hours} hours ${mins} minutes`;
}

function renderFeed(items) {
  const feed = $("feed");
  if (!items || items.length === 0) {
    feed.innerHTML = '<div class="empty">Nobody has solved one yet. Go and be first.</div>';
    return;
  }
  feed.innerHTML = "";
  for (const s of items) {
    const cell = document.createElement("div");
    const id = `${s.handle}-${s.challengeId}-${s.at}`;
    if (!state.seen.has(id)) {
      cell.className = "cell fresh";
      state.seen.add(id);
    } else {
      cell.className = "cell";
    }
    const when = new Date(s.at).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    cell.innerHTML = `<b>${s.handle}</b> solved <b>${s.challengeId}</b> · +${s.points} <span class="when">${when}</span>`;
    feed.appendChild(cell);
  }
}

function renderBoard(rows) {
  const body = $("board");
  if (!rows || rows.length === 0) {
    body.innerHTML = '<tr><td colspan="4" class="empty">Nobody has solved one yet.</td></tr>';
    return;
  }
  body.innerHTML = "";
  rows.forEach((r, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td class="num">${i + 1}</td><td>${r.handle}</td><td>${r.solved}</td><td class="num">${r.points}</td>`;
    body.appendChild(tr);
  });
}

async function poll() {
  try {
    const data = await fetch("/api/board").then((r) => r.json());
    state.counts = data.counts || {};
    renderBotes();
    renderFeed(data.recent);
    renderBoard(data.rows);
    $("liveStat").textContent = data.active
      ? `${data.active} solving in the last hour · ${data.total} solves so far`
      : `${data.total} solves so far`;
  } catch {
    // the live panel is a nicety, it can fail quietly
  }
}

function buildTicker() {
  const track = $("ticker");
  const items = [
    "One flag, one week",
    "Three bottles, one week",
    "No cost, no account",
    "Batch 001",
    "450 points",
    "One flag, one week",
    "Three bottles, one week",
    "From a real CTF solve",
    "One flag, one week",
    "Three bottles, one week",
    "No cost, no account",
    "Batch 001",
    "450 points",
    "One flag, one week",
    "Three bottles, one week",
    "From a real CTF solve",
  ];
  track.innerHTML = items
    .map((t) => `<span>${t}</span><span class="star">★</span>`)
    .join("");
}

function buildForm() {
  const select = $("challenge");
  if (!state.drop) return;
  select.innerHTML = "";
  for (const c of state.drop.challenges) {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = `${c.title} · heat ${c.heat}`;
    select.appendChild(opt);
  }
}

async function submitFlag(event) {
  event.preventDefault();
  const verdict = $("verdict");
  const body = {
    id: $("challenge").value,
    handle: $("handle").value.trim(),
    flag: $("flag").value,
  };
  verdict.className = "verdict";
  verdict.textContent = "Checking...";
  try {
    const res = await fetch("/api/solve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data.ok) {
      verdict.className = "verdict ok";
      verdict.textContent = `Correct. +${data.points} points. Batch total: ${data.total}.`;
      $("flag").value = "";
      poll();
    } else if (data.error) {
      verdict.className = "verdict bad";
      verdict.textContent = data.error;
    } else {
      verdict.className = "verdict bad";
      verdict.textContent = "Not that one. Try again.";
    }
  } catch {
    verdict.className = "verdict bad";
    verdict.textContent = "Could not reach the server.";
  }
}

async function boot() {
  buildTicker();
  const res = await fetch("/data/drop.json");
  state.drop = await res.json();

  $("batchTag").textContent = `${state.drop.batch} · Week ${state.drop.batch_id}`;
  $("batchName").textContent = state.drop.batch;

  const dial = $("dial");
  dial.addEventListener("input", () => {
    state.dial = Number(dial.value);
    paint(state.dial);
  });

  $("flagForm").addEventListener("submit", submitFlag);

  buildForm();
  paint(state.dial);
  renderCountdown();
  poll();
  setInterval(poll, 4000);
  setInterval(renderCountdown, 30000);
}

boot();
