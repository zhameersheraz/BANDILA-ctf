/* PASOK front end.
   The dial is the one control. It sets the page palette, the display type and
   which challenges the catalogue shows, then the live panel and the flag
   form read from the same drop file.
*/

const HEAT_WORDS = [
  "malakas pa",
  "mainit pa",
  "mainit na",
  "nasisiwal",
  "spicy",
  "malakas",
  "matang",
  "matang na",
  "sabog na",
  "kamat",
];

const PALETTES = [
  { max: 2, ground: "#ffd400", accent: "#2fb8b0" },
  { max: 4, ground: "#ffb62b", accent: "#ff85c0" },
  { max: 6, ground: "#ff8a3d", accent: "#ffd400" },
  { max: 8, ground: "#ff5b3d", accent: "#fff7e6" },
  { max: 10, ground: "#ff3b3b", accent: "#2fb8b0" },
];

const state = {
  drop: null,
  dial: 2,
};

const $ = (id) => document.getElementById(id);

function paletteFor(heat) {
  for (const p of PALETTES) if (heat <= p.max) return p;
  return PALETTES[PALETTES.length - 1];
}

function paint(heat) {
  const p = paletteFor(heat);
  const root = document.documentElement;
  root.style.setProperty("--hot", String(heat));
  root.style.setProperty("--ground", p.ground);
  root.style.setProperty("--accent", p.accent);

  const word = HEAT_WORDS[Math.min(heat, HEAT_WORDS.length) - 1];
  $("dialRead").textContent = `Init ${heat} · ${word}`;

  const scale = $("heatScale");
  scale.innerHTML = "";
  for (let i = 1; i <= 10; i++) {
    const cell = document.createElement("span");
    if (i <= heat) cell.className = "on";
    scale.appendChild(cell);
  }

  const fill = $("dialFill");
  if (fill) {
    const h = 130 * (heat / 10);
    fill.setAttribute("height", String(h));
    fill.setAttribute("y", String(166 - h));
    fill.setAttribute("fill", p.accent);
  }

  renderBotes();
}

function heatChip(c) {
  return `<span class="heat-chip">Init ${c.heat} / 10</span>`;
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
    a.href = `/challenge.html?id=${encodeURIComponent(c.id)}`;
    a.innerHTML = `
      <div class="card-top">
        <span class="no">No.${String(state.drop.challenges.indexOf(c) + 1).padStart(2, "0")} · ${c.tag}</span>
        ${heatChip(c)}
      </div>
      <h3>${c.title}</h3>
      <p class="quote">“${c.quote}”</p>
      <dl>
        <dt>Init</dt><dd>${c.heat} / 10 · ${c.heatLabel}</dd>
        <dt>Best on</dt><dd>${c.bestOn}</dd>
        <dt>Paano</dt><dd>${c.blurb}</dd>
      </dl>
      <div class="points"><b>${c.points}</b><span>puntos</span></div>
    `;
    grid.appendChild(a);
  }

  $("boteCount").textContent =
    shown === state.drop.challenges.length
      ? `${shown} na bote`
      : `${shown} na bote mula sa ${state.drop.challenges.length}, init ${state.dial}`;
}

function renderFeed(items) {
  const feed = $("feed");
  if (!items || items.length === 0) {
    feed.innerHTML = '<div class="empty">Wala pang naka-solve. Akin ang una.</div>';
    return;
  }
  feed.innerHTML = "";
  for (const s of items) {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.innerHTML = `<b>${s.handle}</b> sinolve ang <b>${s.challengeId}</b> · +${s.points}`;
    feed.appendChild(cell);
  }
}

function renderBoard(rows) {
  const body = $("board");
  if (!rows || rows.length === 0) {
    body.innerHTML = '<tr><td colspan="4" class="empty">Wala pang naka-solve.</td></tr>';
    return;
  }
  body.innerHTML = "";
  rows.forEach((r, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td class="num">${i + 1}</td><td>${r.handle}</td><td>${r.solved.length}</td><td class="num">${r.points}</td>`;
    body.appendChild(tr);
  });
}

async function poll() {
  try {
    const [feed, board] = await Promise.all([
      fetch("/api/feed").then((r) => r.json()),
      fetch("/api/leaderboard").then((r) => r.json()),
    ]);
    renderFeed(feed.items);
    renderBoard(board.rows);
  } catch {
    // the live panel is a nicety, it can fail quietly
  }
}

function buildTicker() {
  const track = $("ticker");
  const items = [
    "Isang bandila, isang linggo",
    "One flag, one week",
    "Walang bayad",
    "Lote 001",
    "450 puntos",
    "Isang flag, isang linggo",
    "Three bottles, one week",
    "Sulat mula sa tunay na CTF",
    "Isang bandila, isang linggo",
    "One flag, one week",
    "Walang bayad",
    "Lote 001",
    "450 puntos",
    "Isang bandila, isang linggo",
    "Three bottles, one week",
    "Sulat mula sa tunay na CTF",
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
    opt.textContent = `${c.title} · init ${c.heat}`;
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
  verdict.textContent = "Sinusuri...";
  try {
    const res = await fetch("/api/solve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data.ok) {
      verdict.className = "verdict ok";
      verdict.textContent = `Pasok. +${data.points} puntos. Total ng batch: ${data.total}.`;
      $("flag").value = "";
      poll();
    } else if (data.error) {
      verdict.className = "verdict bad";
      verdict.textContent = data.error;
    } else {
      verdict.className = "verdict bad";
      verdict.textContent = "Hindi. Subukan ulit.";
    }
  } catch {
    verdict.className = "verdict bad";
    verdict.textContent = "Hindi makausap ang server.";
  }
}

async function boot() {
  buildTicker();
  const res = await fetch("/data/drop.json");
  state.drop = await res.json();

  const dial = $("dial");
  dial.addEventListener("input", () => {
    state.dial = Number(dial.value);
    paint(state.dial);
  });

  $("flagForm").addEventListener("submit", submitFlag);

  buildForm();
  paint(state.dial);
  poll();
  setInterval(poll, 5000);
}

boot();
