(function () {
  "use strict";
  const { mark, icon, nexo, pulso, isoInner, isoState, isoMix, THEMES } = window.Brand;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const html = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const drawings = { mark, nexo, pulso };
  $$("[data-svg]").forEach((el) => (el.innerHTML = drawings[el.dataset.svg]()));
  $$("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));

  /* The hero scene rebuilds itself into the arrangement of the chosen theme. */
  const scene = $("#scene");
  let state = null;
  let frame = 0;
  const draw = (s) => { state = s; scene.innerHTML = isoInner(s); };
  function moveScene(theme) {
    cancelAnimationFrame(frame);
    const from = state, to = isoState(theme);
    if (!from || calm.matches) return draw(to);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1100));
      draw(isoMix(from, to, t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  /* Each ad exists once per theme; swapping keeps the playback position. */
  const film = $("#film");
  let selected = "marca";
  const names = { marca:"CravisCode", nexo:"Nexo", pulso:"Pulso" };
  const scripts = {
  "marca": [
    [
      0.3,
      4.7,
      "Toda empresa empieza igual: con un problema que alguien conoce de memoria."
    ],
    [
      4.95,
      8.7,
      "En CravisCode ponemos el equipo, el diseño y el código."
    ],
    [
      9,
      11.8,
      "Así nacieron Nexo, y Pulso."
    ],
    [
      12.1,
      15.4,
      "De idea a empresa, en dieciocho meses."
    ],
    [
      15.8,
      20,
      "CravisCode. Diseñamos y construimos software."
    ]
  ],
  "nexo": [
    [
      0.3,
      5.2,
      "Son las siete. Doscientos cuarenta y siete vehículos salen a la calle."
    ],
    [
      5.5,
      8.7,
      "Con Nexo los ves todos, en un solo mapa."
    ],
    [
      9,
      12.4,
      "Cada ruta y cada entrega, a tiempo."
    ],
    [
      12.8,
      16,
      "Nexo. Tu flota, en orden."
    ]
  ],
  "pulso": [
    [
      0.4,
      3.2,
      "Tu corazón habla todo el día."
    ],
    [
      3.5,
      7,
      "Pulso lo traduce a palabras que se entienden."
    ],
    [
      7.3,
      11.4,
      "Frecuencia, sueño y actividad, en una sola semana."
    ],
    [
      11.8,
      15,
      "Pulso. Escúchate mejor."
    ]
  ]
};
  function loadVideo(video, name, theme) {
    const same = video.dataset.name === name && !video.ended;
    const at = same ? video.currentTime : 0;
    const playing = same && !video.paused;
    video.dataset.name = name;
    video.setAttribute("aria-label", "Anuncio de " + names[name]);
    const path = "videos/" + name + "-" + theme;
    video.poster = path + ".jpg";
    video.src = path + ".mp4";
    video.onloadedmetadata = () => {
      if (at) video.currentTime = at;
      if (playing) video.play().catch(() => {});
    };
    const track = video.textTracks[0] || video.addTextTrack("captions","Español","es");
    if (track.mode === "disabled") track.mode = "hidden";
    for (const cue of Array.from(track.cues)) track.removeCue(cue);
    for (const line of scripts[name]) track.addCue(new VTTCue(...line));
    if (video === film) {
      $("#save").href = path + ".mp4";
      film.classList.toggle("portrait", name === "pulso");
    }
  }
  $$("[data-film]").forEach(btn => btn.onclick = () => {
    if (btn.dataset.film === selected) return;
    selected = btn.dataset.film;
    $$("[data-film]").forEach(b => b.setAttribute("aria-pressed", b === btn));
    loadVideo(film, selected, html.dataset.theme);
  });

  function setTheme(theme) {
    html.dataset.theme = theme;
    try { localStorage.setItem("cravis-tema", theme); } catch (e) { /* private mode */ }
    moveScene(theme);
    loadVideo(film, selected, theme);
  }
  const initial = THEMES.includes(html.dataset.theme) ? html.dataset.theme : THEMES[0];
  $$("input[name=tema]").forEach((input) => {
    input.checked = input.value === initial;
    input.addEventListener("change", () => setTheme(input.value));
  });
  moveScene(initial);
  loadVideo(film, selected, initial);

  /* Mobile menu */
  const menu = $("#menu"), menuBtn = $(".menu-btn");
  const toggle = (open) => { menu.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", open); };
  menuBtn.addEventListener("click", () => toggle(!menu.classList.contains("open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) toggle(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) { toggle(false); menuBtn.focus(); }
  });

  /* Product ads */
  const dialog = $("#ad"), adVideo = $("video", dialog);
  $$("[data-ad]").forEach((btn) => btn.addEventListener("click", () => {
    const name = btn.dataset.ad;
    film.pause();
    $("#ad-title").textContent = names[name];
    dialog.classList.toggle("vertical", name === "pulso");
    loadVideo(adVideo, name, html.dataset.theme);
    dialog.showModal();
    adVideo.play().catch(() => {});
  }));
  $("#ad-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => adVideo.pause());

  // Export a local brief.
  const form = $("#form");
  const messages = {
    nombre: "Escribe tu nombre para saber a quién responder.",
    correo: "Escribe un correo completo, como ana@empresa.com.",
    idea: "Cuéntanos la idea en una o dos frases.",
  };
  const check = (field) => {
    const ok = field.value.trim() !== "" && field.checkValidity();
    field.setAttribute("aria-invalid", !ok);
    field.setAttribute("aria-describedby", `${field.id}-e`);
    $(`#${field.id}-e`).textContent = ok ? "" : messages[field.id];
    return ok;
  };
  const fields = [form.nombre, form.correo, form.idea];
  fields.forEach((f) => f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true") check(f); }));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = fields.filter((f) => !check(f));
    if (bad.length) { $(".status", form).textContent = ""; return bad[0].focus(); }
    const [nombre, correo, idea] = fields.map((f) => f.value.trim());
    const blob = new Blob(["Propuesta para CravisCode\n\n",nombre," · ",correo,"\n\n",idea],{type:"text/plain;charset=utf-8"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "propuesta-craviscode.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    $(".status", form).textContent = "Borrador preparado. No se envió ningún dato.";
  });
})();

