/* Logo, isometric scene and product mockups as SVG. Shared by the site and the videos. */
(function (root) {
  "use strict";

  const mark = (cls = "") => `
<svg class="mark ${cls}" viewBox="78 333 337 233" aria-hidden="true">
  <path class="c c-small" d="M226 411H164.500A66.500 66.500 0 0 0 164.500 544H190L272 432" />
  <path class="link" d="M130 552Q160 552 178 528L250 429L270 466L199 564H168Q146 564 130 552Z" />
  <path class="c c-big" d="M413 354H341A69 69 0 0 0 341 492H413" />
</svg>`;

  /* ---------- Isometric scene ---------- */
  const COS = 0.8660254;
  const project = (x, y, z) => [(x - y) * COS, (x + y) / 2 - z];

  const ICONS = {
    code: "M-13 -11L-25 0L-13 11M13 -11L25 0L13 11M5 -16L-5 16",
    db: "M-15 -12A15 6 0 0 0 15 -12A15 6 0 0 0 -15 -12V12A15 6 0 0 0 15 12V-12M-15 -4A15 6 0 0 0 15 -4M-15 4A15 6 0 0 0 15 4",
    cloud: "M-14 11H13A9 9 0 0 0 15 -7A13 13 0 0 0 -9 -9A10 10 0 0 0 -14 11Z",
    bars: "M-19 15V4H-10V15ZM-5 15V-5H4V15ZM9 15V-15H18V15Z",
    gear: "M-4 -18H4L5 -12L10 -10L15 -14L20 -8L16 -3L17 3L21 7L17 14L11 12L6 15L5 20H-4L-6 15L-11 12L-17 14L-21 7L-17 3L-16 -3L-20 -8L-15 -14L-10 -10L-5 -12ZM-7 1A7 7 0 1 0 7 1A7 7 0 1 0 -7 1",
  };

  // Boxes are [x, y, z, width, depth, height, face] with x/y at the box centre.
  // Array order is paint order, back to front.
  const LAYOUTS = {
    salvia: {
      base: [0, 0, 0, 150, 150, 20, "top"],
      gear: [-122, -122, 0, 66, 66, 14, "top"],
      db: [-62, 142, 0, 34, 86, 104, "right"],
      cloud: [142, -62, 0, 86, 34, 104, "left"],
      code: [0, 0, 112, 112, 112, 24, "top"],
      bars: [128, 128, 0, 100, 34, 78, "left"],
    },
    onix: {
      base: [0, 0, 0, 140, 140, 16, "top"],
      db: [-148, 20, 0, 82, 82, 12, "top"],
      cloud: [20, -148, 0, 82, 82, 12, "top"],
      code: [0, 0, 16, 92, 92, 72, "top"],
      bars: [-20, 160, 0, 88, 88, 12, "top"],
      gear: [160, -20, 0, 88, 88, 12, "top"],
    },
    petroleo: {
      base: [0, 0, 0, 132, 132, 34, "top"],
      db: [-160, 0, 0, 74, 74, 32, "top"],
      cloud: [0, -160, 0, 74, 74, 32, "top"],
      code: [0, 0, 34, 86, 86, 46, "top"],
      bars: [0, 160, 0, 78, 78, 32, "top"],
      gear: [160, 0, 0, 78, 78, 32, "top"],
    },
  };
  const FACE = {
    top: [1.08, 0, 0, 0.7], // icon turned 45° on the face so it reads upright
    left: [COS, 0.5, 0, 1],
    right: [COS, -0.5, 0, 1],
  };

  // Flat numeric state so two layouts can be interpolated.
  function isoState(theme) {
    const state = {};
    for (const [id, [x, y, z, w, d, h, face]] of Object.entries(LAYOUTS[theme])) {
      const centre =
        face === "top" ? project(x, y, z + h)
        : face === "left" ? project(x, y + d / 2, z + h / 2)
        : project(x + w / 2, y, z + h / 2);
      state[id] = [x, y, z, w, d, h, ...FACE[face], ...centre];
    }
    return state;
  }

  function isoMix(a, b, t) {
    const out = {};
    for (const id of Object.keys(b)) out[id] = b[id].map((v, i) => a[id][i] + (v - a[id][i]) * t);
    return out;
  }

  const pts = (list) => list.map((p) => p.map((n) => n.toFixed(1)).join()).join(" ");

  function isoInner(state) {
    const wires = ["db", "cloud", "bars", "gear"].map((id) => {
      const [x, y] = state[id];
      return `<path class="wire" d="M${pts([project(0, 0, 0)])}L${pts([project(x, y, 0)])}" />`;
    });
    const ring = ["db", "cloud", "gear", "bars"].map((id) => project(state[id][0], state[id][1], 0));
    wires.push(`<polygon class="wire" points="${pts(ring)}" />`);

    const boxes = Object.entries(state).map(([id, v]) => {
      const [cx, cy, z, w, d, h] = v;
      const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - d / 2, y1 = cy + d / 2;
      const p = (x, y, up) => project(x, y, up ? z + h : z);
      const icon = ICONS[id]
        ? `<path class="icon" transform="matrix(${v.slice(6).map((n) => n.toFixed(3)).join(" ")})" d="${ICONS[id]}" />`
        : "";
      return `<g class="piece" data-piece="${id}">
<polygon class="face" points="${pts([p(x0, y1, 1), p(x1, y1, 1), p(x1, y1, 0), p(x0, y1, 0)])}" />
<polygon class="face" points="${pts([p(x1, y0, 1), p(x1, y1, 1), p(x1, y1, 0), p(x1, y0, 0)])}" />
<polygon class="face" points="${pts([p(x0, y0, 1), p(x1, y0, 1), p(x1, y1, 1), p(x0, y1, 1)])}" />
${icon}</g>`;
    });
    return `<g class="wires">${wires.join("")}</g>${boxes.join("")}`;
  }

  const iso = (theme) =>
    `<svg class="iso" viewBox="-225 -170 450 360" aria-hidden="true">${isoInner(isoState(theme))}</svg>`;

  /* ---------- Interface icons, 24px grid ---------- */
  const GLYPH = {
    box: "M12 2.500L20.500 7V17L12 21.500L3.500 17V7ZM3.500 7L12 11.500L20.500 7M12 11.500V21.500",
    truck: "M2 6H14V17H2ZM14 10H18.500L22 13.500V17H14M5 17A2 2 0 1 0 9 17A2 2 0 1 0 5 17M15.500 17A2 2 0 1 0 19.500 17A2 2 0 1 0 15.500 17",
    home: "M3.500 11L12 4L20.500 11V20H14.500V14H9.500V20H3.500Z",
    chart: "M4 20V13H7V20ZM10.500 20V9H13.500V20ZM17 20V4H20V20Z",
    clock: "M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3M12 7.500V12L15 14",
    bell: "M6 16V11A6 6 0 0 1 18 11V16L20 18H4ZM10 21H14",
    user: "M12 4A4 4 0 1 0 12 12A4 4 0 1 0 12 4M4.500 21A7.500 7.500 0 0 1 19.500 21",
    search: "M10.500 4A6.500 6.500 0 1 0 10.500 17A6.500 6.500 0 1 0 10.500 4M15.500 15.500L20.500 20.500",
    heart: "M12 20.500L4 12.500A5 5 0 0 1 12 6.500A5 5 0 0 1 20 12.500Z",
    moon: "M19.500 14.500A8.500 8.500 0 1 1 9.500 4.500A7 7 0 0 0 19.500 14.500Z",
    drop: "M12 3C9 7.500 6 11 6 14.500A6 6 0 0 0 18 14.500C18 11 15 7.500 12 3Z",
    run: "M14 5A1.800 1.800 0 1 0 17.600 5A1.800 1.800 0 1 0 14 5M7 9.500L11 7.500L14.500 10L12 14.500L15.500 17L14.500 21.500M12 14.500L9.500 18H5M14.500 10L17 12H20",
    calendar: "M4 6H20V20H4ZM4 10.500H20M8.500 3.500V7.500M15.500 3.500V7.500",
    target: "M12 3A9 9 0 1 0 21 12M12 7.500A4.500 4.500 0 1 0 16.500 12M12 12L20 4M17 4H20V7",
    layers: "M12 3L21 8L12 13L3 8ZM3 12L12 17L21 12M3 16L12 21L21 16",
    code: "M7.500 6.500L2 12L7.500 17.500M16.500 6.500L22 12L16.500 17.500M14 4L10 20",
    play: "M8 5.500V18.500L18.500 12Z",
  };
  const glyph = (name, x = 0, y = 0, size = 24, cls = "ico") =>
    `<path class="${cls}" transform="translate(${x} ${y}) scale(${size / 24})" d="${GLYPH[name]}" />`;
  const icon = (name) => `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPH[name]}" /></svg>`;

  /* ---------- Nexo: fleet dashboard ---------- */
  function roads() {
    const thin = [
      "M0 60L420 -10", "M0 150L420 40", "M0 260L420 130", "M0 330L420 240", "M60 0L130 330",
      "M150 0L190 330", "M240 0L300 330", "M330 0L390 330", "M0 20L240 330", "M110 0L420 300",
      "M0 200L90 330", "M250 0L420 160", "M0 110L210 0", "M140 330L420 90",
    ];
    return thin.map((d, i) => `<path class="road" stroke-width="${i % 4 === 1 ? 9 : 3.500}" d="${d}" />`).join("");
  }
  const pin = (x, y, id) =>
    `<g class="pin" data-pin="${id}"><path class="f-accent" d="M${x} ${y}C${x - 6} ${y - 14} ${x - 18} ${y - 20} ${x - 18} ${y - 34}A18 18 0 0 1 ${x + 18} ${y - 34}C${x + 18} ${y - 20} ${x + 6} ${y - 14} ${x} ${y}Z" /><circle class="f-bg" cx="${x}" cy="${y - 34}" r="7" /></g>`;

  const nexoScreen = (id) => `
<rect class="f-bg" width="820" height="500" />
<rect class="f-side" width="160" height="500" />
${glyph("box", 22, 22, 32, "ico side")}
<text x="64" y="46" font-size="24" style="fill:var(--ui-side-ink)">Nexo</text>
<rect class="f-active" x="14" y="84" width="132" height="44" rx="7" />
${glyph("home", 30, 94, 25, "ico on-active")}
${["truck", "box", "chart", "clock"].map((g, i) => glyph(g, 30, 152 + i * 56, 25, "ico side")).join("")}
${glyph("search", 670, 24)}${glyph("bell", 716, 24)}${glyph("user", 764, 24)}
${[["truck", "247", "en ruta"], ["box", "1.436", "entregas"], ["clock", "98%", "a tiempo"]].map(([g, n, l], i) => `
<g class="kpi"><rect class="f-card" x="${182 + i * 208}" y="72" width="194" height="72" rx="8" />
${glyph(g, 198 + i * 208, 94, 28)}
<text class="kpi-n" x="${240 + i * 208}" y="117" font-size="25" font-weight="700">${n}</text>
<text x="${(i === 1 ? 308 : 296) + i * 208}" y="116" font-size="13" style="fill:var(--soft);font-weight:500">${l}</text></g>`).join("")}
<g transform="translate(182 162)">
<clipPath id="${id}-map"><rect width="420" height="318" rx="8" /></clipPath>
<g clip-path="url(#${id}-map)"><rect class="f-map" width="420" height="330" />${roads()}</g>
<path class="route" pathLength="1" d="M66 262L108 218L186 204L236 146L306 130L352 82" />
<circle class="stop" cx="108" cy="218" r="8" /><circle class="stop" cx="186" cy="204" r="8" /><circle class="stop" cx="236" cy="146" r="8" /><circle class="stop" cx="306" cy="130" r="8" />
${pin(66, 262, "a")}${pin(352, 82, "b")}
</g>
${[0.86, 0.62, 0.78, 0.4].map((v, i) => `
<g class="job"><rect class="f-card" x="618" y="${162 + i * 81}" width="180" height="70" rx="8" />
${glyph("truck", 632, 184 + i * 81, 27)}
<rect class="f-track" x="674" y="${186 + i * 81}" width="108" height="8" rx="4" />
<rect class="f-accent bar" x="674" y="${186 + i * 81}" width="${108 * v}" height="8" rx="4" />
<rect class="f-track" x="674" y="${204 + i * 81}" width="58" height="7" rx="3.500" /></g>`).join("")}`;

  const nexo = (id = "nexo") => `
<svg class="ui nexo" viewBox="0 0 940 580" role="img" aria-label="Panel de Nexo con el mapa de una ruta, 247 vehículos en ruta y 98% de entregas a tiempo">
<rect class="shell" x="44" y="4" width="852" height="540" rx="22" />
<svg x="60" y="24" width="820" height="500" viewBox="0 0 820 500">${nexoScreen(id)}</svg>
<path class="metal" d="M0 544H940V556Q936 568 912 568H28Q4 568 0 556Z" />
<path class="metal-dark" d="M390 544H550Q548 554 536 554H404Q392 554 390 544Z" />
</svg>`;

  /* ---------- Pulso: heart-health phone app ---------- */
  const RING = 2 * Math.PI * 78;
  const phone = (inner) => `
<rect class="shell" x="2" y="2" width="296" height="616" rx="46" />
<rect class="f-bg" x="12" y="12" width="276" height="596" rx="37" />
<rect x="104" y="24" width="92" height="26" rx="13" fill="#0c0d0e" />
<text x="36" y="43" font-size="14">9:41</text>
<rect class="ico" x="238" y="33" width="22" height="11" rx="3" /><rect x="240" y="35" width="15" height="7" rx="1.500" style="fill:var(--ink)" />
${inner}`;

  const pulsoHome = `
${glyph("heart", 32, 76, 28)}<text x="68" y="98" font-size="23">Pulso</text>${glyph("user", 242, 78)}
<circle class="ring-track" cx="150" cy="232" r="78" />
<circle class="ring" cx="150" cy="232" r="78" transform="rotate(-90 150 232)" stroke-dasharray="${(RING * 0.68).toFixed(1)} ${RING.toFixed(1)}" />
${glyph("heart", 136, 176, 28, "ico beat")}
<text class="bpm" x="150" y="253" font-size="50" font-weight="700" text-anchor="middle">72</text>
<text x="150" y="277" font-size="15" text-anchor="middle" style="fill:var(--soft)">lpm</text>
<rect class="f-card" x="28" y="350" width="244" height="92" rx="14" />
<path class="wave" pathLength="1" d="M40 398H64L72 388L80 398H92L98 404L106 366L116 424L124 398H146L154 388L162 398H174L180 404L188 366L198 424L206 398H228L236 388L244 398H260" />
<rect class="f-card" x="28" y="456" width="244" height="62" rx="14" />
${glyph("moon", 44, 475)}<text x="80" y="493" font-size="16">Sueño</text><text x="256" y="493" font-size="16" text-anchor="end" style="fill:var(--soft)">7 h 20 min</text>
${glyph("home", 50, 552, 26)}${glyph("chart", 107, 552, 26)}${glyph("calendar", 167, 552, 26)}${glyph("user", 224, 552, 26)}
<rect class="f-accent" x="52" y="586" width="22" height="4" rx="2" />`;

  const pulsoWeek = `
<text x="32" y="98" font-size="23">Tu semana</text>
<rect class="f-card" x="28" y="122" width="244" height="180" rx="14" />
${[58, 84, 66, 98, 76, 112, 128].map((h, i) => `<rect class="${i === 6 ? "f-accent" : "f-mid"} col" x="${46 + i * 31}" y="${268 - h}" width="19" height="${h}" rx="3" /><text x="${55.500 + i * 31}" y="289" font-size="12" text-anchor="middle" style="fill:var(--soft);font-weight:500">${"LMXJVSD"[i]}</text>`).join("")}
${[["heart", "Frecuencia", "72 lpm"], ["moon", "Sueño", "7 h 20 min"], ["run", "Actividad", "42 min"], ["drop", "Hidratación", "1,8 L"]].map(([g, t, v], i) => `
<g class="row"><rect class="f-card" x="28" y="${318 + i * 66}" width="244" height="56" rx="14" />${glyph(g, 42, 334 + i * 66)}
<text x="76" y="${352 + i * 66}" font-size="15.500">${t}</text><text x="258" y="${352 + i * 66}" font-size="14.500" text-anchor="end" style="fill:var(--soft)">${v}</text></g>`).join("")}`;

  const pulsoPhone = (which) =>
    `<svg class="ui phone" viewBox="0 0 300 620" aria-hidden="true">${phone(which === "week" ? pulsoWeek : pulsoHome)}</svg>`;

  const pulso = () => `
<svg class="ui pulso" viewBox="0 0 640 620" role="img" aria-label="Aplicación Pulso en dos teléfonos: 72 latidos por minuto y el resumen de la semana">
<svg x="322" y="56" width="272" height="562" viewBox="0 0 300 620">${phone(pulsoWeek)}</svg>
<svg x="46" y="0" width="300" height="620" viewBox="0 0 300 620">${phone(pulsoHome)}</svg>
</svg>`;

  root.Brand = { mark, iso, isoInner, isoState, isoMix, icon, nexo, pulso, pulsoPhone, THEMES: ["salvia", "onix", "petroleo"] };
})(typeof window === "undefined" ? globalThis : window);
