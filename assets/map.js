// The page opens as a list, ordered by the weights in data-w for whatever the visitor is hiring for.
// "See the map" turns every <article class="work"> into a cell sized by the same weights, and a cell opens its article full screen.
(() => {
const root = document.documentElement, main = document.getElementById("main"), bar = document.querySelector(".bar");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const params = new URLSearchParams(location.search);
const LENSES = [["Anything", ""], ["ML", "ml", "research"], ["AI agents", "agents", "agents"], ["Software", "software", "software"]];
// Addresses from the previous version of this site.
const OLD = { experience: "jonah", education: "jonah", resume: "jonah", "exp-ucb": "jonah", "exp-mercor": "jonah", "exp-ucsf": "brain", "exp-bair": "cybergym", pub: "cybergym",
  "exp-stoa": "stoahub", "exp-uplevel": "legal-agents", "proj-wm": "robot-repair", "proj-ar": "attention-retention", "proj-steer": "jonah", "proj-dl": "jonah", "proj-sk": "jonah" };

const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const works = [...document.querySelectorAll(".work")].map((el) => {
  const text = (sel) => el.querySelector(sel)?.textContent || "", demo = el.querySelector(".demo");
  return { el, id: el.id, me: el.dataset.kind === "me", weights: el.dataset.w.split(" ").map(Number), title: text("h2"), name: el.dataset.name || text("h2"),
    big: text(".big"), line: text(".line"), full: el.dataset.full, short: el.dataset.short, demo, demoHTML: demo?.innerHTML, power: 0, shape: [] };
});
let lens = Math.max(0, LENSES.findIndex((l) => l[1] && l[1] === params.get("for"))), current = null;

// ── Demos ────────────────────────────────────────────────────────────────
// Back to the plain HTML that visitors without JavaScript see.
function restDemo(w) {
  w.eyes?.forEach((eye) => eye.disconnect());
  w.eyes = [];
  if (w.demo) w.demo.innerHTML = w.demoHTML;
}
// Builds a demo at its full size, so nothing moves while someone reads. The demo gets `seen(then, early)`, which runs
// `then` when the reader gets there: at once on the map; in the list when it scrolls into view, or just before if early.
function startDemo(w) {
  const run = window.Demos?.[w.el.dataset.demo];
  restDemo(w);
  if (!run) return;
  try {
    run(w.demo, (then, early) => {
      if (isMap()) return then();
      const eye = new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) { eye.disconnect(); then(); } }, { rootMargin: early ? "800px 0px" : "0px 0px -35% 0px" });
      eye.observe(w.demo); w.eyes.push(eye);
    });
  } catch (e) { restDemo(w); console.error(e); }
}

// ── Geometry: a weighted Voronoi diagram inside the box ───────────────────
const cells = make("div", { id: "cells" }), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
svg.setAttribute("aria-hidden", "true");
cells.append(svg);
let W = 0, H = 0;
const area = (q) => { let a = 0; q.forEach((u, i) => { const v = q[(i + 1) % q.length]; a += u[0] * v[1] - v[0] * u[1]; }); return Math.abs(a / 2); };
const centre = (q) => {
  let a = 0, x = 0, y = 0;
  q.forEach((u, i) => { const v = q[(i + 1) % q.length], k = u[0] * v[1] - v[0] * u[1]; a += k; x += (u[0] + v[0]) * k; y += (u[1] + v[1]) * k; });
  return [x / (3 * a), y / (3 * a)];
};
// Each cell is the box, cut by one line per neighbour. A larger power pushes those lines outward.
function shapes() {
  for (const s of works) {
    let q = [[0, 0], [W, 0], [W, H], [0, H]];
    for (const o of works) {
      if (o === s || !q.length) continue;
      const a = 2 * (o.x - s.x), b = 2 * (o.y - s.y), c = o.x ** 2 + o.y ** 2 - s.x ** 2 - s.y ** 2 + s.power - o.power, side = (p) => a * p[0] + b * p[1] - c, cut = [];
      q.forEach((u, i) => {
        const v = q[(i + 1) % q.length], fu = side(u), fv = side(v);
        if (fu <= 0) cut.push(u);
        if (fu * fv < 0) { const t = fu / (fu - fv); cut.push([u[0] + t * (v[0] - u[0]), u[1] + t * (v[1] - u[1])]); }
      });
      q = cut;
    }
    s.shape = q;
  }
}
// On a phone, small cells get a head start so their names still fit.
const weight = (s) => s.weights[lens] + (W < 600 ? 5 : 0);
// One relaxation step: move each site to its cell's centre and adjust its power towards the area it should have.
function relax(rate) {
  shapes();
  const total = works.reduce((sum, s) => sum + weight(s), 0);
  let worst = 0;
  for (const s of works) {
    const want = weight(s) / total * W * H, has = s.shape.length > 2 ? area(s.shape) : 0;
    worst = Math.max(worst, Math.abs(has - want) / want);
    s.power += (want - has) * rate * .3;
    if (has > 1) { const [x, y] = centre(s.shape); s.x += (x - s.x) * rate; s.y += (y - s.y) * rate; }
  }
  return worst;
}

// ── Drawing ──────────────────────────────────────────────────────────────
for (const s of works) {
  s.poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  s.link = make("a", { className: "cell", href: "#" + s.id });
  for (const n of [s.poly, s.link]) {
    n.dataset.kind = s.el.dataset.kind; n.dataset.shade = s.el.dataset.shade;
    n.onpointerenter = () => s.poly.classList.add("hot");
    n.onpointerleave = () => s.poly.classList.remove("hot");
    n.onclick = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(s.id); };
  }
  svg.append(s.poly); cells.append(s.link);
}
// Where a horizontal line at height y enters and leaves a shape.
function chord(q, y) {
  const xs = [];
  q.forEach((u, i) => { const v = q[(i + 1) % q.length]; if ((u[1] <= y) !== (v[1] <= y)) xs.push(u[0] + (y - u[1]) / (v[1] - u[1]) * (v[0] - u[0])); });
  return xs.length > 1 ? [Math.min(...xs), Math.max(...xs)] : [0, 0];
}
function label(s, level) {
  if (s.level === level) return;
  s.level = level;
  const kids = [];
  if (s.me) {
    kids.push(make("img", { src: "assets/img/headshot-280.jpg", alt: "" }), make("b", { textContent: "Jonah Cha" }));
    if (level > 1) kids.push(make("span", { textContent: s.title }));
  } else {
    if (level > 2) kids.push(make("strong", { textContent: s.big }));
    kids.push(make("b", { textContent: s.name }));
    if (level === 1) kids.push(make("small", { textContent: s.short }));
    if (level > 1) kids.push(make("span", { textContent: level > 2 ? s.line : s.full || s.big + " " + s.line }));
  }
  s.link.replaceChildren(...kids);
}
function draw() {
  for (const s of works) {
    if (s.shape.length < 3) continue;
    s.poly.setAttribute("points", s.shape.map((p) => p.map((n) => n.toFixed(1)).join()).join(" "));
    const [cx, cy] = centre(s.shape), side = Math.sqrt(area(s.shape)), size = Math.max(side < 110 ? 13.5 : 15, Math.min(40, side / (s.me ? 8 : 9.5)));
    // the widest box that stays inside the shape around its centre
    let l = 0, r = W;
    for (const d of [-1, -.5, 0, .5, 1]) { const [a, b] = chord(s.shape, cy + d * side * (s.me ? .33 : .27)); if (b > a) { l = Math.max(l, a); r = Math.min(r, b); } }
    const room = r - l - 16;
    label(s, s.me ? (room > 132 && side > 205 ? 3 : 1) : side > 215 && room > 120 ? 3 : side > 150 && room > 96 ? 2 : side > 96 ? 1 : 0);
    const width = Math.max(64, Math.min(room, size * 11));
    s.link.style.setProperty("--p", Math.min(150, side * .36) + "px");
    s.link.style.fontSize = size * (s.level > 2 && !s.me ? .72 : .9) + "px";
    s.link.style.width = width + "px";
    s.link.style.transform = `translate(${Math.max(5, Math.min(W - width - 5, (l + r) / 2 - width / 2))}px,${cy}px) translateY(-50%)`;
  }
}
let run = 0;
function settle() {
  const mine = ++run;
  if (!W) return;
  if (calm) { for (let i = 0; i < 300; i++) relax(.5); shapes(); draw(); return; }
  let n = 0;
  (function frame() {
    if (mine !== run) return;
    let off; for (let i = 0; i < 3; i++) off = relax(.16);
    draw();
    if (n++ < 260 && off > .01) requestAnimationFrame(frame);
  })();
}
function layout() {
  W = cells.clientWidth; H = cells.clientHeight; run++;
  if (!W || !H) return;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  works.forEach((s, i) => { const a = i * 2.4, d = i ? .2 + .27 * Math.sqrt(i / works.length) : 0; s.x = W * (.5 + d * Math.cos(a) * 1.2); s.y = H * (.5 + d * Math.sin(a) * 1.2); s.power = 0; });
  for (let i = 0; i < 260; i++) relax(.4);
  shapes(); draw();
}

// ── Opening and closing ──────────────────────────────────────────────────
// The cell's outline, and the same outline pushed past the edges of the window.
function outline(s) {
  const box = cells.getBoundingClientRect(), [cx, cy] = centre(s.shape), far = Math.hypot(innerWidth, innerHeight) * 1.1, near = [], out = [];
  for (let i = 0; i < 48; i++) {
    const t = i / 24 * Math.PI, dx = Math.cos(t), dy = Math.sin(t);
    let reach = Infinity;
    s.shape.forEach((u, j) => {
      const v = s.shape[(j + 1) % s.shape.length], ex = v[0] - u[0], ey = v[1] - u[1], d = dx * ey - dy * ex;
      if (Math.abs(d) < 1e-9) return;
      const k = ((u[0] - cx) * ey - (u[1] - cy) * ex) / d, along = ((u[0] - cx) * dy - (u[1] - cy) * dx) / d;
      if (k > 0 && along >= 0 && along <= 1) reach = Math.min(reach, k);
    });
    if (reach === Infinity) reach = 0;
    near.push(`${box.left + cx + dx * reach}px ${box.top + cy + dy * reach}px`);
    out.push(`${box.left + cx + dx * far}px ${box.top + cy + dy * far}px`);
  }
  return [`polygon(${near})`, `polygon(${out})`];
}
const back = make("button", { className: "btn", type: "button", textContent: "Back to the map" }), next = make("button", { className: "btn", type: "button" });
const nav = make("div", { className: "nav" }, back, next);
const home = () => location.pathname + location.search, isMap = () => root.classList.contains("map");
const ranked = () => [works[0], ...works.slice(1).sort((a, b) => b.weights[lens] - a.weights[lens])];
const wanted = () => { const h = decodeURIComponent(location.hash.slice(1)); return works.find((w) => w.id === (OLD[h] || h)); };
function go(id, swap) {
  history[swap ? "replaceState" : "pushState"]({ opened: swap ? !!history.state?.opened : true }, "", "#" + id);
  sync();
}
function close() {
  if (history.state?.opened) history.back();
  else { history.replaceState(null, "", home()); sync(); }
}
// Runs `then` when the clip-path animation is over, or at once without one.
function animate(el, from, to, then) {
  clearTimeout(el.timer);
  el.classList.remove("moving");
  if (calm) return then();
  el.style.clipPath = from; el.offsetWidth;
  el.classList.add("moving"); el.style.clipPath = to;
  el.timer = setTimeout(() => { el.classList.remove("moving"); then(); }, 570);
}
function hide(w) { w.el.classList.remove("on", "moving"); w.el.style.cssText = ""; w.el.removeAttribute("role"); w.el.removeAttribute("aria-modal"); }
// Makes the screen match the address: a cell's name after # opens it, nothing closes it.
function sync() {
  const w = isMap() ? wanted() || null : null, old = current;
  if (w === old) return;
  current = w;
  bar.inert = cells.inert = !!w;
  document.title = w && !w.me ? `${w.title}, Jonah Cha` : title;
  if (w) {
    const after = ranked(), n = after[(after.indexOf(w) + 1) % after.length];
    next.textContent = "Next"; next.append(make("span", { className: "to", textContent: ": " + (n.me ? "Jonah Cha" : n.title) })); next.setAttribute("aria-label", "Next: " + (n.me ? "Jonah Cha" : n.title));
    next.onclick = () => go(n.id, true);
    w.el.prepend(nav);
    w.el.setAttribute("role", "dialog"); w.el.setAttribute("aria-modal", "true");
    w.el.style.zIndex = 6; w.el.classList.add("on"); w.el.scrollTop = 0;
    const [a, b] = outline(w);
    animate(w.el, a, b, () => { w.el.style.clipPath = ""; w.el.style.zIndex = ""; if (old && old !== current) hide(old); });
    setTimeout(() => current === w && startDemo(w), calm ? 0 : 380);
    back.focus({ preventScroll: true });
  } else if (old) {
    const [a, b] = outline(old);
    if (isMap()) { animate(old.el, b, a, () => { if (current !== old) hide(old); }); old.link.focus({ preventScroll: true }); } else hide(old);
  }
}
const title = document.title;
back.onclick = close;
addEventListener("keydown", (e) => { if (e.key === "Escape" && current) close(); });
addEventListener("popstate", sync);
addEventListener("hashchange", sync);

// ── The question at the top, and the list view ────────────────────────────
const box = document.querySelector(".lens"), view = document.querySelector(".view");
function address() {
  const q = new URLSearchParams();
  if (lens) q.set("for", LENSES[lens][1]);
  if (isMap()) q.set("view", "map");
  history.replaceState(history.state, "", location.pathname + (q.size ? "?" + q : "") + (current ? location.hash : ""));
}
// In the list, brings an article to the top of the window.
const show = (w, behavior = "auto") => w?.el.scrollIntoView({ behavior });
const sort = () => ranked().forEach((w) => main.append(w.el));
box.append(make("b", { textContent: "I’m hiring for" }), ...LENSES.map(([text, , kind], i) => {
  const b = make("button", { type: "button" }, text);
  if (kind) { const dot = make("i"); dot.dataset.kind = kind; b.prepend(dot); }
  b.setAttribute("aria-pressed", i === lens);
  b.onclick = () => { lens = i; [...box.querySelectorAll("button")].forEach((x, j) => x.setAttribute("aria-pressed", j === i)); sort(); address(); isMap() ? settle() : show(ranked()[1], calm ? "auto" : "smooth"); };
  return b;
}));
function setView(map) {
  root.classList.toggle("map", map);
  view.textContent = map ? "Read as a list" : "See the map";
  works.forEach(map ? restDemo : startDemo);
  if (map) { scrollTo(0, 0); layout(); }
}
view.onclick = () => { setView(!isMap()); address(); };
addEventListener("beforeprint", () => works.forEach(restDemo));
addEventListener("afterprint", () => isMap() ? current && startDemo(current) : works.forEach(startDemo));

main.prepend(cells);
box.hidden = view.hidden = false;
sort();
setView(params.get("view") === "map");
let wait, size = W + "x" + H;
new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { const now = cells.clientWidth + "x" + cells.clientHeight; if (isMap() && now !== size) { size = now; layout(); } }, 120); }).observe(cells);
document.fonts?.ready.then(() => isMap() && draw());
isMap() ? sync() : show(wanted());
})();
