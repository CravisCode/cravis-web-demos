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
  function loadVideo(video, name, theme) {
    const at = video.currentTime, playing = !video.paused && !video.ended;
    video.poster = `videos/${name}-${theme}.jpg`;
    video.src = `videos/${name}-${theme}.mp4`;
    if (at > 0) video.addEventListener("loadedmetadata", () => {
      video.currentTime = at;
      if (playing) video.play().catch(() => {});
    }, { once: true });
  }

  function setTheme(theme) {
    html.dataset.theme = theme;
    try { localStorage.setItem("cravis-tema", theme); } catch (e) { /* private mode */ }
    moveScene(theme);
    loadVideo(film, "marca", theme);
  }
  const initial = THEMES.includes(html.dataset.theme) ? html.dataset.theme : THEMES[0];
  $$("input[name=tema]").forEach((input) => {
    input.checked = input.value === initial;
    input.addEventListener("change", () => setTheme(input.value));
  });
  moveScene(initial);
  loadVideo(film, "marca", initial);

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
    $("#ad-title").textContent = name === "nexo" ? "Nexo" : "Pulso";
    dialog.classList.toggle("vertical", name === "pulso");
    adVideo.poster = `videos/${name}-${html.dataset.theme}.jpg`;
    adVideo.src = `videos/${name}-${html.dataset.theme}.mp4`;
    dialog.showModal();
    adVideo.play().catch(() => {});
  }));
  $("#ad-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => adVideo.pause());

  /* Contact: no server, so the form opens the visitor's mail app with the text ready. */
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
    const body = `${idea}\n\n${nombre}\n${correo}`;
    $(".status", form).textContent = "Abrimos tu aplicación de correo con el mensaje listo. Solo falta que lo envíes.";
    location.href = `mailto:hola@craviscode.example?subject=${encodeURIComponent("Idea de " + nombre)}&body=${encodeURIComponent(body)}`;
  });
})();
