// Genera los SVG del README en assets/.
// Uso: cd scripts && npm install && npm run build
//
// Idea: colores flúor del cartel chicha limeño + cuadrícula de tocapus,
// donde cada tocapu es una estructura de datos o un algoritmo.
// El texto se convierte a trazos porque GitHub no carga fuentes dentro de un SVG.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

const AQUI = dirname(fileURLToPath(import.meta.url));
const MOD = join(AQUI, "node_modules");
const OUT = join(AQUI, "..", "assets");
mkdirSync(OUT, { recursive: true });

// ---------- tokens ----------
const K = "#0A0A0A", W = "#FFFFFF", GRIS = "#B4B4B4";
const ROSA = "#FF4FA3", AMAR = "#FFE500", VERDE = "#1FE07A", NARA = "#FF7A1A", CIAN = "#2CC8FF";

const fuente = (dir, n) => opentype.loadSync(join(MOD, "geist/dist/fonts", dir, `${n}.ttf`));
const F = {
  black: fuente("geist-sans", "Geist-Black"),
  bold: fuente("geist-sans", "Geist-Bold"),
  med: fuente("geist-sans", "Geist-Medium"),
  mono: fuente("geist-mono", "GeistMono-SemiBold"),
};

// ---------- texto y formas ----------
const n = (v) => +v.toFixed(2);
function glifos(s, size, f, track) {
  const font = F[f], k = size / font.unitsPerEm, gs = font.stringToGlyphs(s);
  let x = 0;
  const pos = gs.map((g, i) => {
    const px = x;
    x += g.advanceWidth * k + track * size;
    if (gs[i + 1]) x += font.getKerningValue(g, gs[i + 1]) * k;
    return [g, px];
  });
  return { pos, ancho: x - track * size };
}
const ancho = (s, size, f = "med", track = 0) => glifos(s, size, f, track).ancho;
function T(x, y, s, size, { fill = K, f = "med", track = 0, anchor = "l", max } = {}) {
  const { pos, ancho: w } = glifos(s, size, f, track);
  if (max && w > max) throw new Error(`No cabe (${Math.round(w)} > ${max}): ${s}`);
  const x0 = anchor === "m" ? x - w / 2 : anchor === "r" ? x - w : x;
  return `<path fill="${fill}" d="${pos.map(([g, px]) => g.getPath(x0 + px, y, size).toPathData(1)).join("")}"/>`;
}
const R = (x, y, w, h, fill, r = 0, extra = "") =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${r}"` : ""} fill="${fill}" ${extra}/>`;
const C = (x, y, r, fill) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${fill}"/>`;
const P = (d, stroke, w = 5) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
const flecha = (x, y, s, c, w = 3) => P(`M${x} ${y + s}L${x + s} ${y}M${x + s * 0.2} ${y}H${x + s}V${y + s * 0.8}`, c, w);

function guardar(nombre, w, h, titulo, cuerpo, css = "", r = 16) {
  // El borde translúcido mantiene nítido el contorno en tema claro y oscuro.
  writeFileSync(join(OUT, nombre),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${titulo}</title>` +
    (css ? `<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` : "") +
    `<clipPath id="c"><rect width="${w}" height="${h}" rx="${r}"/></clipPath><g clip-path="url(#c)">${cuerpo}</g>` +
    `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${r - 0.5}" fill="none" stroke="#808080" stroke-opacity=".35"/></svg>\n`);
}

// ---------- tocapus (celda de 80 × 80) ----------
const ordenar = [[0, 3], [1, 0], [2, 4], [3, 1], [4, 2]]; // [posición final, posición inicial]
const TOCAPU = {
  chakana: (a, b) => R(0, 0, 80, 80, a) + `<path fill="${b}" d="M30 10H50V20H60V30H70V50H60V60H50V70H30V60H20V50H10V30H20V20H30Z"/>` + R(32, 32, 16, 16, a),
  arbol: (a, b) => R(0, 0, 80, 80, a) + P("M40 18L22 40M40 18L58 40M22 40L12 62M22 40L32 62M58 40L68 62", b, 4) +
    [[40, 18, 8], [22, 40, 7], [58, 40, 7], [12, 62, 6], [32, 62, 6], [68, 62, 6]].map(([x, y, r]) => C(x, y, r, b)).join(""),
  barras: (a, b) => R(0, 0, 80, 80, a) + ordenar.map(([fin, ini], i) =>
    `<g class="o" style="--d:${(ini - fin) * 13}px;animation-delay:${(1.6 + i * 0.35).toFixed(2)}s">${R(9 + fin * 13, 58 - fin * 11, 10, 12 + fin * 11, b)}</g>`).join(""),
  pila: (a, b) => R(0, 0, 80, 80, a) + [0, 1, 2, 3].map((i) => R(14, 12 + i * 15, 52, 11, b)).join(""),
  rombo: (a, b) => R(0, 0, 80, 80, a) + `<path fill="${b}" d="M40 6L74 40L40 74L6 40Z"/><path fill="${a}" d="M40 22L58 40L40 58L22 40Z"/>` + R(35, 35, 10, 10, b),
  bits: (a, b) => R(0, 0, 80, 80, a) + [0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3].filter((j) => (i * 3 + j * 5 + i * j) % 3 !== 1).map((j) => R(8 + i * 17, 8 + j * 17, 13, 13, b))).join(""),
  grafo: (a, b) => R(0, 0, 80, 80, a) + P("M18 20H62V60H18ZM18 20L62 60", b, 4) + [[18, 20], [62, 20], [62, 60], [18, 60]].map(([x, y]) => C(x, y, 9, b)).join(""),
  escalera: (a, b) => R(0, 0, 80, 80, a) + `<path fill="${b}" d="M0 80V64H16V48H32V32H48V16H64V0H80V80Z"/>` + `<path fill="${a}" d="M40 80V64H56V48H72V80Z"/>`,
  marcos: (a, b) => R(0, 0, 80, 80, a) + R(10, 10, 60, 60, b) + R(20, 20, 40, 40, a) + R(30, 30, 20, 20, b),
  lista: (a, b) => R(0, 0, 80, 80, a) + R(8, 12, 24, 24, b) + R(48, 12, 24, 24, b) + R(48, 46, 24, 24, b) + R(8, 46, 24, 24, b) + P("M32 24H48M60 36V46M48 58H32", b, 5),
};
// Aparecen por distancia a la esquina: el mismo orden en que un BFS recorre la cuadrícula.
const mosaico = (x, y, filas, lado) => `<g transform="translate(${x} ${y}) scale(${lado / 80})">` +
  filas.flatMap((fila, j) => fila.map(([t, a, b], i) =>
    `<g transform="translate(${i * 80} ${j * 80})"><g class="t" style="animation-delay:${((i + j) * 0.12).toFixed(2)}s">${TOCAPU[t](a, b)}</g></g>`)).join("") + "</g>";
// Todo termina antes de 5 s: GitHub no permite poner un botón de pausa.
const CSS_MOSAICO =
  ".t,.o{transform-box:fill-box;transform-origin:center}.t{animation:t .6s cubic-bezier(.2,.8,.2,1) both}@keyframes t{0%{opacity:0;transform:scale(.4) rotate(-45deg)}}" +
  ".o{animation:o .7s cubic-bezier(.6,0,.2,1) both}@keyframes o{0%{transform:translateX(var(--d))}}";

const FILAS = [
  [["chakana", ROSA, K], ["bits", K, CIAN], ["arbol", AMAR, K], ["rombo", K, NARA], ["pila", VERDE, K]],
  [["grafo", K, VERDE], ["escalera", NARA, K], ["marcos", K, ROSA], ["lista", CIAN, K], ["chakana", K, AMAR]],
  [["barras", CIAN, K], ["rombo", K, AMAR], ["grafo", ROSA, K], ["bits", K, VERDE], ["escalera", AMAR, ROSA]],
  [["marcos", K, NARA], ["arbol", VERDE, K], ["pila", K, CIAN], ["chakana", NARA, K], ["grafo", K, ROSA]],
  [["lista", AMAR, K], ["chakana", K, ROSA], ["barras", NARA, K], ["arbol", K, AMAR], ["marcos", CIAN, K]],
];

// ---------- portada ----------
const TIT = { f: "black", track: -0.045 };
guardar("hero.svg", 860, 360, "Joaquín Berrospi",
  R(0, 0, 860, 360, K) + mosaico(500, 0, FILAS, 72) +
  T(32, 154, "Joaquín", 100, { ...TIT, fill: W, max: 440 }) + T(32, 244, "Berrospi", 100, { ...TIT, fill: ROSA, max: 440 }) +
  T(37, 300, "Ingeniería de Sistemas, FIIS UNI", 22, { fill: W, max: 440 }),
  CSS_MOSAICO);
guardar("hero-mobile.svg", 400, 480, "Joaquín Berrospi",
  R(0, 0, 400, 480, K) + mosaico(0, 0, FILAS.slice(0, 3), 80) +
  T(24, 322, "Joaquín", 82, { ...TIT, fill: W, max: 352 }) + T(24, 396, "Berrospi", 82, { ...TIT, fill: ROSA, max: 352 }) +
  T(26, 444, "Ingeniería de Sistemas, FIIS UNI", 20, { fill: W, max: 352 }),
  CSS_MOSAICO);

// ---------- logros ----------
const LOGROS = [
  [AMAR, "5.º", ["Puesto general en el", "examen IEN UNI 2025-1"]],
  [ROSA, "1.er", ["Puesto de la facultad", "en el ciclo 2025-2"]],
  [VERDE, "19.4", ["De 20 en Algoritmia y", "Estructura de Datos"]],
  [CIAN, "18.6", ["De 20 en Programación", "Orientada a Objetos"]],
];
const logro = ([c, num, txt], x, y, w, h, sz, ts) => R(x, y, w, h, c) +
  T(x + 18, y + h - 74, num, sz, { ...TIT, max: w - 30 }) + txt.map((l, i) => T(x + 18, y + h - 40 + i * (ts + 5), l, ts, { max: w - 28 })).join("");
const altLogros = "Logros académicos";
guardar("logros.svg", 860, 200, altLogros, LOGROS.map((l, i) => logro(l, i * 215, 0, 215, 200, 84, 16)).join(""));
guardar("logros-mobile.svg", 400, 360, altLogros, LOGROS.map((l, i) => logro(l, (i % 2) * 200, (i >> 1) * 180, 200, 180, 74, 15)).join(""));

// ---------- proyectos grandes ----------
const etiquetas = (x, y, items, bg, fg) => items.map((s) => {
  const w = ancho(s, 15, "bold") + 24, o = R(x, y, w, 32, bg, 6) + T(x + 12, y + 21.5, s, 15, { f: "bold", fill: fg });
  x += w + 8;
  return o;
}).join("");
const cta = (x, y, c, s = "Ver repositorio") => T(x, y, s, 17, { f: "bold", fill: c }) + flecha(x + ancho(s, 17, "bold") + 10, y - 11, 11, c, 2.5);

function proyecto(id, color, titulo, sub, tags, arte, vista, accion, tinta = K) {
  const y0 = 304 + (2 - titulo.length) * 18; // centra los títulos de una línea en móvil
  const lineas = (x, y, t, s, o) => t.map((l, i) => T(x, y + i * s * (o.lh ?? 1.35), l, s, o)).join("");
  guardar(`${id}.svg`, 860, 320, titulo.join(" "),
    R(0, 0, 860, 320, color) + `<g transform="translate(540 0)">${arte}</g>` +
    lineas(32, 72, titulo, 52, { ...TIT, fill: tinta, lh: 0.96, max: 490 }) +
    lineas(34, 72 + titulo.length * 50 + 2, sub, 19, { fill: tinta, max: 480 }) +
    etiquetas(34, 226, tags, K, W) + cta(34, 292, tinta, accion));
  guardar(`${id}-mobile.svg`, 400, 540, titulo.join(" "),
    R(0, 0, 400, 540, color) + R(0, 0, 400, 250, K) + `<svg width="400" height="250" viewBox="${vista}">${arte}</svg>` +
    lineas(24, y0, titulo, 43, { ...TIT, fill: tinta, lh: 0.96, max: 356 }) +
    lineas(25, y0 + titulo.length * 41, sub, 17.5, { fill: tinta, max: 352 }) +
    etiquetas(25, 446, tags, K, W) + cta(25, 512, tinta, accion));
}

// Las imágenes van incrustadas: un SVG dentro del README no puede cargar otros archivos.
const incrustar = (archivo) => `data:image/${archivo.endsWith(".png") ? "png" : "jpeg"};base64,${readFileSync(join(AQUI, "capturas", archivo)).toString("base64")}`;

// Tres pantallas de la app, publicadas en su repositorio y reducidas a 270 × 600.
const arteMusica = R(-100, 0, 420, 320, K) +
  ["reproductor", "busqueda", "perfil-artista"].map((p, i) =>
    `<svg x="${-90 + i * 137}" y="20" width="126" height="280" viewBox="0 0 270 600"><clipPath id="tel${i}"><rect width="270" height="600" rx="22"/></clipPath><image clip-path="url(#tel${i})" href="${incrustar(`oms-${p}.jpg`)}" width="270" height="600"/></svg>`).join("");
proyecto("openmusic", AMAR, ["Open Music", "Streaming"], ["Escucha y descarga música en Android,", "sin cuenta ni publicidad."],
  ["Kotlin", "Jetpack Compose", "GPLv3"], arteMusica, "-100 0 420 320");

// Diagrama de Gantt de un Round Robin real: ráfagas 5, 3, 4 y 2 con quantum 2.
function roundRobin(rafagas, q) {
  const cola = rafagas.map((r, i) => [i, r]), out = [];
  let t = 0;
  while (cola.length) {
    const [p, r] = cola.shift(), d = Math.min(q, r);
    out.push([p, t, d]);
    t += d;
    if (r > d) cola.push([p, r - d]);
  }
  return out;
}
const colP = [ROSA, AMAR, VERDE, NARA];
const arteOS = R(0, 0, 320, 320, K) +
  Array.from({ length: 15 }, (_, i) => R(55.5 + i * 17, 52, 1, 216, "#3A3A3A")).join("") +
  colP.map((c, i) => T(18, 88 + i * 54, `P${i + 1}`, 18, { f: "mono", fill: c })).join("") +
  roundRobin([5, 3, 4, 2], 2).map(([p, t, d]) => R(56 + t * 17, 62 + p * 54, d * 17, 40, colP[p])).join("");
proyecto("nexusos", CIAN, ["NexusOS-Sim"], ["Simula el sistema operativo de un banco:", "procesos, memoria y seguridad."],
  ["Python", "Round Robin", "LRU"], arteOS, "0 45 320 230");

// Capturas reales de la HP Prime: cuatro pantallas (320 × 240) recortadas del mosaico que publica cada repositorio.
function arteCalculadora(archivo, w, h, recortes) {
  const id = archivo.split(".")[0];
  return R(-100, 0, 420, 320, K) + `<defs><image id="${id}" href="${incrustar(archivo)}" width="${w}" height="${h}"/></defs>` + recortes.map(([cx, cy], i) =>
    `<svg x="${-90 + (i % 2) * 204}" y="${9 + (i >> 1) * 155}" width="196" height="147" viewBox="${cx} ${cy} 320 240"><use href="#${id}"/></svg>`).join("");
}
// Test Z, índices estacionales, ANOVA y Runge-Kutta 4.
const arteHP = arteCalculadora("hpprime.png", 984, 990, [[332, 6], [332, 498], [658, 252], [332, 744]]);
proyecto("hpprime", ROSA, ["Estadística", "en HP Prime"], ["19 programas de estadística aplicada", "y cálculo numérico, paso a paso."],
  ["FB405", "FB402", "PPL"], arteHP, "-100 0 420 320");

// Fórmulas, intervalo de confianza, dos curvas y región factible.
proyecto("graflib", AMAR, ["GRAFLIB"], ["Librería para mostrar fórmulas, tablas", "y gráficos en la HP Prime."],
  ["PPL", "HP Prime", "Python"], arteCalculadora("graflib.png", 1615, 729, [[1, 1], [324, 244], [324, 487], [647, 487]]), "-100 0 420 320");

// ---------- certificación ----------
// Esquema en estrella con el icono de SQL Server 2025 como tabla de hechos. Azules del propio icono.
// Icono: Microsoft, vía Wikimedia Commons (File:Microsoft_SQL_Server_2025_icon.svg).
const tabla = (x, y, w, filas, c) => R(x, y, w, 26 + filas * 18, W, 6) + `<path fill="${c}" d="M${x} ${y + 22}V${y + 6}a6 6 0 0 1 6-6H${x + w - 6}a6 6 0 0 1 6 6V${y + 22}Z"/>` +
  Array.from({ length: filas }, (_, i) => R(x + 10, y + 31 + i * 18, 8, 8, i ? "#C4C4C4" : c) + R(x + 25, y + 31 + i * 18, (w - 36) * [1, 0.7, 0.85, 0.6][i], 8, i ? "#C4C4C4" : K)).join("");
const SQL = "#2052CB";
// Los id del logo llevan prefijo para no chocar con el clipPath de la tarjeta.
const logoSQL = (x, y, s) => readFileSync(join(AQUI, "marcas/sqlserver.svg"), "utf8").trim()
  .replace(/id="(\w+)"/g, 'id="sql-$1"').replace(/url\(#(\w+)\)/g, "url(#sql-$1)").replace(/href="#(\w+)"/g, 'href="#sql-$1"')
  .replace(/<svg width="48" height="48"/, `<svg x="${x}" y="${y}" width="${s}" height="${s}"`);
const arteSQL = R(0, 0, 320, 320, K) + P("M66 80V160H254V80M66 240V160M254 240V160", GRIS, 3) +
  tabla(20, 24, 92, 2, "#0FAFFF") + tabla(208, 24, 92, 2, "#3BD5FF") + tabla(20, 234, 92, 2, "#3BD5FF") + tabla(208, 234, 92, 2, "#0FAFFF") +
  R(94, 94, 132, 132, W, 14) + logoSQL(106, 106, 108);
proyecto("sqlserver", SQL, ["Microsoft", "SQL Server"], ["Certificado profesional de Microsoft,", "5 cursos en Coursera, agosto de 2026."],
  ["T-SQL", "Star Schema", "Power BI"], arteSQL, "0 0 320 320", "Ver certificado", W);

// ---------- proyectos de curso ----------
function curso(id, color, titulo, sub, lang, arte) {
  guardar(`${id}.svg`, 424, 300, titulo.join(" "),
    R(0, 0, 424, 300, color) + R(264, 0, 160, 300, K) + arte(264, 0) +
    titulo.map((l, i) => T(24, 58 + i * 35, l, 36, { ...TIT, max: 232 })).join("") +
    sub.map((l, i) => T(25, 158 + i * 24, l, 17, { max: 228 })).join("") +
    etiquetas(25, 204, [lang], K, W) + cta(25, 274, K));
  guardar(`${id}-mobile.svg`, 200, 260, titulo.join(" "),
    R(0, 0, 200, 260, color) + R(0, 0, 200, 66, K) + arte(0, 0, true) +
    titulo.map((l, i) => T(14, 118 + i * 26, l, 26, { ...TIT, max: 176 })).join("") +
    etiquetas(14, 166, [lang], K, W) + T(14, 238, "Ver código", 16, { f: "bold" }) + flecha(14 + ancho("Ver código", 16, "bold") + 9, 227, 11, K, 2.5), "", 12);
}
const celdas = (lista) => (x, y, movil) => lista.slice(0, movil ? 3 : 8).map(([t, a, b], i) => movil
  ? `<g transform="translate(${n(x + (i * 200) / 3)} ${y}) scale(.8334)">${TOCAPU[t](a, b)}</g>`
  : `<g transform="translate(${x + (i % 2) * 80} ${y + (i >> 1) * 80 - 10})">${TOCAPU[t](a, b)}</g>`).join("");
curso("algoritmia", VERDE, ["Códigos de", "Algoritmia"], ["Mi colección del curso", "SI205 de la FIIS."], "C++",
  celdas([["arbol", K, VERDE], ["pila", AMAR, K], ["grafo", ROSA, K], ["lista", K, CIAN], ["barras", K, AMAR], ["bits", CIAN, K], ["escalera", NARA, K], ["rombo", K, ROSA]]));
curso("poo", NARA, ["Pruebas", "de POO"], ["Mis prácticas del curso", "SI302 de la FIIS."], "Java",
  celdas([["marcos", K, NARA], ["chakana", CIAN, K], ["lista", AMAR, K], ["marcos", K, ROSA], ["chakana", K, VERDE], ["marcos", ROSA, K], ["rombo", VERDE, K], ["lista", K, AMAR]]));

// ---------- tecnologías ----------
const GRUPOS = [
  [ROSA, "Lenguajes", [["cplusplus", "C++"], ["java", "Java"], ["kotlin", "Kotlin"], ["python", "Python"], ["javascript", "JavaScript"], ["typescript", "TypeScript"]]],
  [AMAR, "Web y backend", [["html5", "HTML5"], ["css", "CSS3"], ["ejs", "EJS"], ["nodedotjs", "Node.js"], ["express", "Express"], ["nestjs", "NestJS"], ["spring", "Spring"], ["jsonwebtokens", "JWT"], ["electron", "Electron"]]],
  [VERDE, "Datos", [["sqlserver", "SQL Server"], ["numpy", "NumPy"], ["pandas", "Pandas"], ["matplotlib", "Matplotlib"], ["scipy", "SciPy"], ["scikitlearn", "scikit-learn"]]],
  [CIAN, "Herramientas", [["git", "Git"], ["github", "GitHub"], ["docker", "Docker"], ["npm", "npm"], ["postman", "Postman"], ["heroku", "Heroku"], ["ffmpeg", "FFmpeg"], ["markdown", "Markdown"], ["notion", "Notion"], ["canva", "Canva"]]],
];
// Logos: Simple Icons (CC0); los que faltan ahí, Devicon (MIT). Se pintan de un solo color.
const DEVICON = { java: "java/java-plain", matplotlib: "matplotlib/matplotlib-plain", heroku: "heroku/heroku-plain", linkedin: "linkedin/linkedin-plain" };
function icono(id, x, y, s, color) {
  if (id === "canva") return C(x + s / 2, y + s / 2, s / 2, color) + T(x + s / 2, y + s * 0.74, "C", s * 0.7, { f: "bold", fill: color === W ? K : W, anchor: "m" });
  if (id === "sqlserver") { // versión de un color: las caras del fondo van atenuadas
    const ps = [...readFileSync(join(AQUI, "marcas/sqlserver.svg"), "utf8").matchAll(/<path d="([^"]+)" fill="url/g)].map((m) => m[1]);
    return `<svg x="${n(x)}" y="${n(y)}" width="${s}" height="${s}" viewBox="0 0 48 48" fill="${color}">` +
      [[0, 0.5], [3, 0.5], [1, 1], [4, 1]].map(([i, o]) => `<path fill-opacity="${o}" d="${ps[i]}"/>`).join("") + "</svg>";
  }
  const src = readFileSync(DEVICON[id] ? join(MOD, "devicon/icons", `${DEVICON[id]}.svg`) : join(MOD, "simple-icons/icons", `${id}.svg`), "utf8");
  const vb = src.match(/viewBox="([^"]+)"/)[1];
  const ds = [...src.matchAll(/<path[^>]*?\sd="([^"]+)"/g)].map((m) => `<path d="${m[1]}"/>`).join("");
  return `<svg x="${n(x)}" y="${n(y)}" width="${s}" height="${s}" viewBox="${vb}" fill="${color}">${ds}</svg>`;
}
function stack(nombre, w, x0, arriba, etiqueta) {
  let y = 0, o = "";
  for (const [c, grupo, items] of GRUPOS) {
    let x = x0, cy = y + arriba, chips = "";
    for (const [id, s] of items) {
      const cw = ancho(s, 16, "bold") + 50;
      if (x + cw > w - 20) { x = x0; cy += 48; }
      chips += R(x, cy, cw, 40, K, 8) + icono(id, x + 12, cy + 11, 18, W) + T(x + 38, cy + 25.7, s, 16, { f: "bold", fill: W });
      x += cw + 8;
    }
    const h = cy + 40 + 24 - y;
    o += R(0, y, w, h, c) + T(24, y + etiqueta, grupo, 26, { ...TIT, track: -0.03 }) + chips;
    y += h;
  }
  guardar(nombre, w, y, "Tecnologías", o);
}
stack("stack.svg", 860, 236, 24, 53);
stack("stack-mobile.svg", 400, 24, 62, 42);

// ---------- botones ----------
for (const [id, ic, s, c] of [["blog", null, "Blog", AMAR], ["linkedin", "linkedin", "LinkedIn", CIAN], ["correo", "gmail", "Correo", ROSA]]) {
  const w = Math.round(ancho(s, 17, "bold") + 66);
  guardar(`btn-${id}.svg`, w, 48, s, R(0, 0, w, 48, c) + (ic ? icono(ic, 18, 14, 20, K) : flecha(21, 17, 14, K, 3)) + T(48, 30, s, 17, { f: "bold" }), "", 10);
}

// ---------- organizaciones ----------
// Símbolos oficiales vectorizados desde los PNG de cada marca (scripts/marcas/), sin alterar su forma.
// Solo se usan los colores de cada manual: índigo de Núcleo, Deep Teal y Bright Aqua de AIS.
function simbolo(id, cx, cy, alto, color) {
  const [, vb, d] = readFileSync(join(AQUI, "marcas", `${id}.svg`), "utf8").match(/viewBox="([^"]+)".*? d="([^"]+)"/s);
  const [, , w, h] = vb.split(" ").map(Number), a = (alto * w) / h;
  return `<svg x="${n(cx - a / 2)}" y="${n(cy - alto / 2)}" width="${n(a)}" height="${n(alto)}" viewBox="${vb}"><path fill="${color}" fill-rule="evenodd" d="${d}"/></svg>`;
}
function organizacion(id, { fondo, claro, tinta, nombre, rol, enlace, alto, tiles }) {
  const titulo = nombre.join(" ");
  const lineas = (x, y, t, s, lh, o) => t.map((l, i) => T(x, y + i * lh, l, s, { fill: W, ...o })).join("");
  const boton = (x, y, s) => T(x, y, enlace, s, { f: "bold", fill: W }) + flecha(x + ancho(enlace, s, "bold") + 10, y - 11, 11, W, 2.5);
  guardar(`${id}.svg`, 424, 320, titulo,
    R(0, 0, 424, 320, fondo) + R(264, 0, 160, 160, claro) + simbolo(id, 344, 80, alto, tinta) +
    tiles.map(([t, a, b], i) => `<g transform="translate(${264 + (i % 2) * 80} ${160 + (i >> 1) * 80})">${TOCAPU[t](a, b)}</g>`).join("") +
    lineas(24, 58, nombre, 36, 35, { ...TIT, max: 232 }) +
    lineas(25, 202, rol, 17, 24, { max: 228 }) + boton(25, 292, 17));
  guardar(`${id}-mobile.svg`, 200, 310, titulo,
    R(0, 0, 200, 310, fondo) + R(0, 0, 200, 110, claro) + simbolo(id, 100, 55, alto * 0.7, tinta) +
    lineas(14, 146, nombre, 26, 26, { ...TIT, max: 176 }) +
    lineas(14, 232, rol, 15.5, 20, { max: 178 }) + boton(14, 290, 15.5), "", 12);
}
const INDIGO = "#443493", LILA = "#D6D3F6", LAVANDA = "#A39EE7";
organizacion("nucleo", {
  fondo: INDIGO, claro: LILA, tinta: INDIGO, alto: 112, enlace: "Ver GitHub",
  nombre: ["Centro", "Cultural", "Núcleo"], rol: ["Director", "académico"],
  tiles: [["arbol", INDIGO, LAVANDA], ["chakana", LAVANDA, INDIGO], ["lista", LAVANDA, INDIGO], ["rombo", INDIGO, LILA]],
});
const TEAL = "#08415C", AQUA = "#36CFC9", MENTA = "#4FD3C4", ESMERALDA = "#0E6068";
organizacion("ais", {
  fondo: TEAL, claro: AQUA, tinta: "#000000", alto: 122, enlace: "Ver LinkedIn",
  nombre: ["Artificial", "Intelligence", "Society"], rol: ["Director de Relaciones", "Institucionales"],
  tiles: [["grafo", TEAL, AQUA], ["bits", MENTA, TEAL], ["escalera", MENTA, ESMERALDA], ["marcos", TEAL, MENTA]],
});
