(() => {
  const root = document.documentElement, $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const NAMES = { marino: 'Marino', petroleo: 'Petróleo', esmeralda: 'Esmeralda', claro: 'Claro' };
  const MARK = { marino: 8, petroleo: 12, esmeralda: 12, claro: 8 };
  const NS = 'http://www.w3.org/2000/svg';

  // Logo: the same twelve squares rearrange between the 8-piece and 12-piece marks.
  $$('.mark').forEach((svg) => { for (let i = 0; i < 12; i++) { const r = document.createElementNS(NS, 'rect'); r.setAttribute('class', i % 3 ? 'w' : 'g'); r.setAttribute('x', -25); r.setAttribute('y', -25); r.setAttribute('width', 50); r.setAttribute('height', 50); svg.append(r); } });
  function drawMark(count) {
    $$('.mark').forEach((svg) => [...svg.children].forEach((r, i) => { const p = CravisScene.markPose(i, count); r.style.transform = `translate(${p.x}px,${-p.y}px) rotate(${-p.r}rad)`; }));
  }

  // Hero scene
  const hero = $('.hero'), canvas = $('.cubes');
  let cubes = null, build = 0, from = 0, to = 1, start = 0, span = 2400, pending = null, visible = true, raf = 0, px = 0, py = 0, tx = 0, ty = 0;
  const flat = (t) => { hero.classList.add('flat'); hero.style.backgroundImage = `url(assets/hero-${t}.webp)`; };
  try { cubes = CravisScene.createCubes(canvas, { theme: root.dataset.theme, pixelRatio: Math.min(devicePixelRatio || 1, 1.5) }); } catch (e) { flat(root.dataset.theme); }
  function paint(now) {
    const w = canvas.clientWidth, h = canvas.clientHeight, tall = w < 921;
    // On narrow screens the stack sits below the copy.
    cubes.render({ build, yaw: px * 0.22, pitch: py * 0.06, time: calm.matches ? 0 : now / 1000, dist: tall ? 11.6 * h / Math.min(w, 460) : 14 * Math.max(1, 1.5 / (w / h)), shiftX: tall ? 0 : 0.2, shiftY: tall ? 0.5 - Math.min(w, 460) / h * 0.5 : 0 });
  }
  function tick(now) {
    raf = 0; if (!cubes || !visible || document.hidden) return;
    const p = Math.min(1, (now - start) / span); build = from + (to - from) * p;
    px += (tx - px) * 0.06; py += (ty - py) * 0.06; paint(now);
    if (p === 1 && pending) { cubes.setTheme(pending); pending = null; from = 0; to = 1; start = now + 250; span = 1900; }
    if (build < 1 || pending || Math.abs(tx - px) + Math.abs(ty - py) > 0.002) wake();
  }
  const wake = () => { if (cubes && !raf) raf = requestAnimationFrame(tick); };
  function resize() { if (!cubes) return; cubes.resize(canvas.clientWidth, canvas.clientHeight); paint(performance.now()); wake(); }
  if (cubes) {
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(hero);
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('webglcontextlost', () => { cubes = null; flat(root.dataset.theme); });
    if (matchMedia('(hover:hover)').matches && !calm.matches) hero.addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = (e.clientY - hero.getBoundingClientRect().top) / hero.clientHeight * 2 - 1; wake(); });
    if (calm.matches) { build = from = 1; } else { start = performance.now() + 700; }
    wake();
  }

  // Theme selector
  function setTheme(t, first) {
    root.dataset.theme = t; drawMark(MARK[t]); $('.theme-name').textContent = NAMES[t];
    $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--hero-bg').trim();
    const input = $(`.themes input[value=${t}]`); input.checked = true;
    if (!first) {
      try { localStorage.setItem('craviscode-tema', t); } catch (e) { /* private mode: the theme lasts for this visit */ }
      if (!cubes) { if (hero.classList.contains('flat')) flat(t); }
      else if (calm.matches || !visible) { cubes.setTheme(t); pending = null; build = from = to = 1; paint(0); }
      else { cubes.setTheme(t); from = build; to = 0; start = performance.now(); span = 900 * Math.max(build, 0.05); pending = t; wake(); }
    }
    syncVideo(t);
  }
  $$('.themes input').forEach((i) => i.addEventListener('change', () => setTheme(i.value)));

  // Twelve-month dial
  const ring = $('.ring');
  for (let i = 0; i < 12; i++) { const r = document.createElementNS(NS, 'rect'), a = i * 30 + 15; r.setAttribute('x', -29); r.setAttribute('y', -29); r.setAttribute('width', 58); r.setAttribute('height', 58); r.setAttribute('transform', `rotate(${a}) translate(0 -160)`); r.style.transitionDelay = `${(i % 3) * 70}ms`; ring.append(r); }
  const PHASES = {
    3: 'Entrevistas, números y un prototipo que se pueda tocar. Al final del mes tres decidimos juntos si la idea sigue. Una de cada tres no pasa, y tu parte del trabajo te la llevas.',
    6: 'La primera versión sale al público en el mes cinco, con lo mínimo para que alguien pague. Desde ahí se publica una mejora cada semana.',
    9: 'Contratamos a la primera persona de ventas y buscamos que cien clientes paguen todos los meses. Entra la segunda mitad del capital.',
    12: 'La startup arma su propio equipo, abre su ronda y se muda. El estudio conserva un lugar en el consejo, sin voto de bloqueo.',
  };
  function setPhase(v) { [...ring.children].forEach((r, i) => r.classList.toggle('on', i < v)); $('.dial-txt b').textContent = v; $('.phase-txt').textContent = PHASES[v]; }
  $$('[name=fase]').forEach((i) => i.addEventListener('change', () => setPhase(+i.value))); setPhase(+$('[name=fase]:checked').value);

  // Ads. "cero" has one version per brand palette and follows the active theme.
  const VIDEOS = [
    { id: 'cero', title: 'Desde cero', text: 'De una sola pieza a una empresa.' },
    { id: 'portafolio', title: 'Tres empresas', text: 'Nexo, Ruta y Pulso, en vertical para redes.' },
    { id: 'convocatoria', title: 'Convocatoria 2027', text: 'Lo que ponemos y lo que pones tú.' },
  ];
  const video = $('.screen video'), list = $('.list'); let current = 'cero';
  const file = (id, t) => (id === 'cero' ? `cero-${MARK[t] === 12 ? 'petroleo' : 'marino'}` : id);
  function load(id, play) {
    current = id; const f = file(id, root.dataset.theme);
    video.poster = `media/${f}.webp`; video.src = `media/${f}.mp4`; video.setAttribute('aria-label', VIDEOS.find((v) => v.id === id).title);
    $$('button', list).forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
    if (play) video.play().catch(() => {});
  }
  VIDEOS.forEach((v) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = v.id; b.innerHTML = `<b>${v.title}</b>${v.text}`; b.addEventListener('click', () => load(v.id, true)); list.append(b); });
  function syncVideo(t) { if (current === 'cero' && video.paused && !video.src.endsWith(`${file('cero', t)}.mp4`)) load('cero'); }

  // Menu
  const burger = $('.burger'), nav = $('nav');
  const menu = (open) => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

  // Demo form: validates, never sends anything.
  const form = $('form'), msg = $('.form-msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const fields = [...form.elements].filter((f) => f.name); fields.forEach((f) => f.setAttribute('aria-invalid', !f.checkValidity() || !f.value.trim()));
    const bad = fields.find((f) => f.getAttribute('aria-invalid') === 'true');
    if (bad) { msg.textContent = bad.name === 'correo' && bad.value ? 'Revisa el correo: falta algo, como la @ o el dominio.' : 'Completa los campos marcados para enviar tu idea.'; bad.focus(); return; }
    msg.textContent = 'Tu idea está completa. Este sitio es una demostración, así que no se envió a nadie.'; form.reset();
  });

  setTheme(root.dataset.theme, true);
})();
