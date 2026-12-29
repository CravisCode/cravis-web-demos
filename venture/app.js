"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* The mark: one bracket turned six times around an open hexagon "C". */
const BRACKET = [[287,-407],[499,-284],[499,-19],[420,25],[420,-237],[367,-269],[367,54],[287,99]];
const OUTLINE = [[287,-407],[499,-284],[499,-19],[287,99]];
const CORE = "M229-127L0-260L-228-130V130L0 260L229 127L152 80L0 167L-144 84V-84L0-167L152-80Z";
const turn = (pts, k) => { const a = k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
  return "M" + pts.map(([x, y]) => `${(x * c - y * s).toFixed(1)} ${(x * s + y * c).toFixed(1)}`).join("L") + "Z"; };
const PIECES = [0,1,2,3,4,5].map(k => turn(BRACKET, k));
const dir = k => { const a = (-21 + 60 * k) * Math.PI / 180; return [Math.cos(a).toFixed(3), Math.sin(a).toFixed(3)]; };
const VB = 'viewBox="-580 -580 1160 1160"';
$$("[data-mark]").forEach(el => el.innerHTML = `<svg ${VB} aria-hidden="true">${PIECES.map((d, k) => `<path class="piece-${k % 2 ? "a" : "b"}" d="${d}"/>`).join("")}<path class="core" d="${CORE}"/></svg>`);

/* Scenes use the dark band colours so they work in every theme. */
const L = 'fill="none" stroke-linecap="round" stroke-linejoin="round"', acc = "var(--band-acc)", soft = "var(--band-soft)", cell = "var(--band-cell)", ink = "var(--band-ink)";
const line = (d, c, w = 5, x = "") => `<path class="draw" pathLength="1" d="${d}" ${L} stroke="${c}" stroke-width="${w}" ${x}/>`;
const wave = (n, f) => "M" + Array.from({ length: n + 1 }, (_, i) => f(i / n).map(v => v.toFixed(1)).join(" ")).join("L");
const scenes = {
  apex() { const v = [150,170,140,185,160,120,-60,95,130,165];
    return `<text x="20" y="34">Caja al cierre de cada semana</text>` + v.map((h, i) => `<rect x="${20 + i * 57}" y="${h > 0 ? 290 - h : 290}" width="42" height="${Math.abs(h)}" rx="3" fill="${h < 0 ? acc : i > 5 ? "none" : soft}" ${i > 6 ? `stroke="${soft}" stroke-width="3" stroke-dasharray="7 6"` : ""}/>`).join("") + `<path d="M10 290H590" stroke="${ink}" stroke-width="3"/><text x="362" y="386" text-anchor="middle" style="fill:${acc}">Semana 7: faltarán $3,2 millones</text>`; },
  quantis() { const w = [230,250,190,250,215,240,160,250,205];
    return `<rect x="20" y="20" width="300" height="360" rx="6" fill="${ink}"/>` + w.map((x, i) => `<rect x="45" y="${52 + i * 35}" width="${x}" height="13" fill="${[2,5,7].includes(i) ? acc : "var(--band-soft)"}"/>`).join("") + [["Vence","14 mar 2028",128],["Multa","8 % mensual",233],["Renovación","Automática",303]].map(([a, b, y], i) => line(`M${45 + w[[2,5,7][i]]} ${y}H340L370 ${75 + i * 115}`, acc, 3) + `<text x="385" y="${70 + i * 115}" style="fill:${soft}">${a}</text><text x="385" y="${97 + i * 115}" style="font-size:23px">${b}</text>`).join(""); },
  helix() { const p = s => wave(60, t => [20 + t * 560, 200 + s * 105 * Math.sin(t * Math.PI * 3)]);
    let r = ""; for (let i = 1; i < 30; i++) { const t = i / 30, y = 105 * Math.sin(t * Math.PI * 3), x = 20 + t * 560; if (Math.abs(y) > 14) r += `<path d="M${x} ${200 - y}V${200 + y}" stroke="${i === 14 || i === 15 ? acc : cell}" stroke-width="8"/>`; }
    return r + line(p(1), ink, 11) + line(p(-1), soft, 11) + `<text x="300" y="372" text-anchor="middle" style="fill:${acc}">Una variante relevante encontrada</text>`; },
  solaris() { let g = ""; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = 40 + c * 88 - r * 14, y = 230 + r * 50; g += `<path d="M${x} ${y}h80l-13 43h-80z" fill="${soft}" opacity="${1 - r * .22}"/><path d="M${x + 40} ${y}l-13 43M${x - 6} ${y + 21}h80" stroke="var(--band)" stroke-width="2"/>`; }
    return `<circle cx="300" cy="92" r="30" fill="${acc}"/>` + line("M30 200C130 200 190 92 300 92S470 200 570 200", ink, 5) + g + `<text x="30" y="185">6:00</text><text x="570" y="185" text-anchor="end">18:00</text><text x="345" y="80" style="fill:${acc}">Mediodía: 41 kW</text>`; },
  neuro() { return `<rect x="342" y="25" width="92" height="330" fill="${cell}"/>` + [0,1,2,3,4].map(c => line(wave(170, t => { const e = Math.exp(-(((t - .67) / .055) ** 2)); return [20 + t * 560, 62 + c * 64 + 9 * Math.sin(t * (60 + c * 13) + c) + 5 * Math.sin(t * 131 + c * 2) + e * 25 * Math.sin(t * 190 + c)]; }), c === 2 ? acc : soft, 3.5)).join("") + `<text x="388" y="386" text-anchor="middle" style="fill:${acc}">Evento a las 02:14</text>`; },
  velo() { return line("M90 70C190 60 150 170 260 180S330 300 510 330", cell, 16) + line("M90 70C190 60 150 170 260 180", acc, 8) + line("M260 180C370 190 330 300 510 330", ink, 8) + [[90,70,"Barranquilla",118,66],[260,180,"Aguachica",288,176],[510,330,"Bogotá",478,376]].map(([x, y, t, a, b]) => `<circle cx="${x}" cy="${y}" r="13" fill="var(--band)" stroke="${ink}" stroke-width="6"/><text x="${a}" y="${b}" style="font-size:22px">${t}</text>`).join("") + `<text x="20" y="150" style="fill:${acc}">12 t de arroz</text><text x="410" y="250">9 t de aceite</text>`; },
};
/* k: which piece of the mark belongs to the company (clockwise from the top). */
const ventures = [
  { id: "apex", k: 5, name: "Apex Fintech", short: "Avisa a las tiendas cuándo se van a quedar sin caja.", text: "Lee las ventas y los pagos de una tienda y avisa con tres semanas de anticipación si va a faltar dinero.", since: 2020, nums: [["US$12 M","levantados"],["38.000","tiendas"]] },
  { id: "quantis", k: 0, name: "Quantis AI", short: "Encuentra los riesgos escondidos en un contrato.", text: "Revisa contratos en español y señala vencimientos, multas y renovaciones que suelen pasarse por alto.", since: 2022, nums: [["US$12 M","levantados"],["1,4 M","contratos leídos"]] },
  { id: "helix", k: 1, name: "Helix Health", short: "Pruebas genéticas con resultado en cinco días.", text: "Conecta laboratorios y hospitales para que una prueba genética llegue al médico en cinco días y no en dos meses.", since: 2021, nums: [["US$9,4 M","levantados"],["61","hospitales"]] },
  { id: "solaris", k: 2, name: "Solaris Energy", short: "Techos solares pagados con el ahorro de la factura.", text: "Instala paneles en bodegas y colegios sin cuota inicial. El cliente paga con lo que deja de gastar en energía.", since: 2021, nums: [["US$8,4 M","levantados"],["940","techos"]] },
  { id: "neuro", k: 3, name: "NeuroData", short: "Detecta crisis epilépticas mientras el paciente duerme.", text: "Una diadema registra la actividad cerebral en casa y marca los momentos que el neurólogo necesita ver.", since: 2023, nums: [["US$6,1 M","levantados"],["7.200","pacientes"]] },
  { id: "velo", k: 4, name: "Velo Logistics", short: "Le encuentra carga a los camiones que vuelven vacíos.", text: "Busca carga para el viaje de regreso antes de que el camión descargue, y arma la ruta con las paradas.", since: 2019, nums: [["US$20 M","levantados"],["11 %","de km vacíos, antes 48 %"]] },
];

/* Company tabs */
const tabs = $(".tabs"), panel = $("#venture-panel");
tabs.innerHTML = ventures.map(v => `<button type="button" role="tab" id="tab-${v.id}" aria-controls="venture-panel"><svg ${VB} aria-hidden="true">${PIECES.map((d, k) => `<path d="${d}"${k === v.k ? ' class="me"' : ""}/>`).join("")}</svg>${v.name}</button>`).join("");
function show(i, focus) {
  const v = ventures[i];
  $$("button", tabs).forEach((b, j) => { b.setAttribute("aria-selected", j === i); b.tabIndex = j === i ? 0 : -1; if (focus && j === i) b.focus(); });
  panel.setAttribute("aria-labelledby", "tab-" + v.id);
  panel.innerHTML = `<div class="scene"><svg viewBox="0 0 600 400" aria-hidden="true">${scenes[v.id]()}</svg></div><div class="about"><h3>${v.name}</h3><p>${v.text}</p><p class="since">Salió del estudio en ${v.since}.</p><dl class="nums">${v.nums.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join("")}</dl></div>`;
}
tabs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show($$("button", tabs).indexOf(b)); });
tabs.addEventListener("keydown", e => {
  const now = $$("button", tabs).findIndex(b => b.tabIndex === 0), n = ventures.length;
  const to = { ArrowDown: now + 1, ArrowRight: now + 1, ArrowUp: now - 1, ArrowLeft: now - 1, Home: 0, End: n - 1 }[e.key];
  if (to !== undefined) { e.preventDefault(); show((to + n) % n, true); }
});
show(0);

/* Hero mark: each piece is a company */
const caption = $("#mark-caption"), rest = "Cada pieza es una empresa que salió del estudio. Elige una.";
caption.textContent = rest;
$("#big-mark").innerHTML = `<svg ${VB} role="group" aria-label="Las seis empresas de CravisCode"><path class="core" d="${CORE}"/>${ventures.map((v, i) => { const [x, y] = dir(v.k);
  return `<a href="#empresas" data-i="${i}" aria-label="${v.name}: ${v.short}" style="--dx:${x};--dy:${y};--i:${i}"><g class="fly"><g class="move"><path class="piece-${v.k % 2 ? "a" : "b"}" d="${PIECES[v.k]}"/></g></g><polygon points="${turn(OUTLINE, v.k).slice(1, -1).replaceAll("L", " ")}" fill="transparent"/></a>`; }).join("")}</svg>`;
$$("#big-mark a").forEach(a => {
  const i = +a.dataset.i, v = ventures[i], on = () => { caption.innerHTML = `<b>${v.name}</b>${v.short}`; }, off = () => { caption.textContent = rest; };
  a.addEventListener("pointerenter", on); a.addEventListener("focus", on); a.addEventListener("pointerleave", off); a.addEventListener("blur", off);
  a.addEventListener("click", () => show(i));
});

/* Method cells */
$$(".cells").forEach(c => c.innerHTML = "<i></i>".repeat(+c.style.getPropertyValue("--n")));

/* 412 ideas. A fixed shuffle spreads the survivors over the field. */
{ const cols = 24, r = 11, w = r * Math.sqrt(3), N = 412, order = Array.from({ length: N }, (_, i) => i); let s = 11;
  for (let i = N - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  const rank = []; order.forEach((cellIndex, n) => rank[cellIndex] = n);
  const rows = Math.ceil(N / cols), h = r * .84;
  $("#ideas").innerHTML = `<svg viewBox="0 0 ${(cols + .5) * w} ${(rows - 1) * r * 1.5 + 2 * r}">${rank.map((n, i) => { const row = i / cols | 0, x = (i % cols + .5 + (row % 2) / 2) * w, y = r + row * r * 1.5, a = h * .866;
    return `<path data-r="${n}" d="M${x} ${y - h}l${a} ${h / 2}v${h}l${-a} ${h / 2}l${-a} ${-h / 2}v${-h}z"/>`; }).join("")}</svg>`;
  const cells = $$("#ideas path"), light = n => cells.forEach(c => c.classList.toggle("on", +c.dataset.r < n)); light(6);
  $$(".steps button").forEach(b => b.addEventListener("click", () => { $$(".steps button").forEach(o => o.setAttribute("aria-pressed", o === b)); light(+b.dataset.n); $("#ideas").setAttribute("aria-label", `412 hexágonos, uno por idea; ${b.dataset.n} están resaltados`); }));
}

/* Theme: colours plus the matching cut of each ad */
const root = document.documentElement, themeBtn = $(".theme-btn"), themePanel = $("#theme-panel"), films = $$("video[data-film]");
function setFilms() {
  const pal = root.dataset.theme.startsWith("cobre") ? "teal" : "navy";
  films.forEach(v => { const src = `videos/${v.dataset.film}-${pal}.mp4`; if (v.getAttribute("src") === src) return;
    const t = v.currentTime, playing = !v.paused && !v.ended; v.poster = src.replace(".mp4", ".jpg"); v.src = src;
    if (t) v.addEventListener("loadedmetadata", () => { v.currentTime = t; if (playing) v.play().catch(() => {}); }, { once: true });
    if (t) v.load(); });
}
setFilms();
$$("input[name=tema]").forEach(i => { i.checked = i.value === root.dataset.theme;
  i.addEventListener("change", () => { root.dataset.theme = i.value; try { localStorage.setItem("craviscode-tema", i.value); } catch {} setFilms(); }); });
films.forEach(v => v.addEventListener("play", () => films.forEach(o => o !== v && o.pause())));
const openTheme = o => { themePanel.hidden = !o; themeBtn.setAttribute("aria-expanded", o); if (o) $("input:checked", themePanel)?.focus({ preventScroll: true }); };
themeBtn.addEventListener("click", () => openTheme(themePanel.hidden));
document.addEventListener("click", e => { if (!e.target.closest(".theme")) openTheme(false); });

/* Menu */
const menu = $("#menu"), menuBtn = $(".menu-btn"), openMenu = o => { menu.classList.toggle("open", o); menuBtn.setAttribute("aria-expanded", o); };
menuBtn.addEventListener("click", () => openMenu(!menu.classList.contains("open")));
menu.addEventListener("click", e => { if (e.target.closest("a")) openMenu(false); });
document.addEventListener("keydown", e => { if (e.key !== "Escape") return; if (!themePanel.hidden) { openTheme(false); themeBtn.focus(); } if (menu.classList.contains("open")) { openMenu(false); menuBtn.focus(); } });

/* Form (demo: nothing leaves the page) */
const form = $("form"), done = $(".done");
function check(f) {
  const id = f.id + "-error", bad = !f.value.trim() || !f.checkValidity(); $("#" + id)?.remove();
  f.setAttribute("aria-invalid", bad);
  if (bad) { f.insertAdjacentHTML("afterend", `<p class="err" id="${id}">${f.dataset.error}</p>`); f.setAttribute("aria-describedby", id); } else f.removeAttribute("aria-describedby");
  return !bad;
}
form.addEventListener("submit", e => { e.preventDefault(); const fields = $$("input,textarea", form), bad = fields.filter(f => !check(f));
  if (bad.length) { done.textContent = ""; return bad[0].focus(); }
  const name = form.nombre.value.trim().split(" ")[0]; form.reset(); done.textContent = `Todo en orden, ${name}. Como este sitio es una demostración, tu idea no se envió a nadie.`; });
form.addEventListener("input", e => { if (e.target.getAttribute("aria-invalid") === "true") check(e.target); });
