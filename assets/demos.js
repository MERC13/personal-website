// The small interactive piece inside each project. Every function takes the project's .demo element,
// which holds a plain-HTML result for visitors without JavaScript, and replaces or extends it.
// It takes up its full height at once; anything that moves by itself waits for `seen` (see startDemo in map.js).
// Colours come from the CSS variables --ink, --field, --pop and --soft. Real results come from data.js.
(() => {
const D = window.SITE_DATA, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const num = (n) => n.toLocaleString("en-US");
const $ = (sel, el) => el.querySelector(sel), $$ = (sel, el) => [...el.querySelectorAll(sel)];
const press = (buttons, i) => buttons.forEach((b, j) => { b.classList.toggle("on", i === j); b.setAttribute("aria-pressed", i === j); });

// Conjecture Check: was this claim published, or was a detail changed?
function claim(el) {
  let i = 0;
  (function show(again) {
    const c = D.claims[i];
    el.innerHTML = `<p class="quote" tabindex="-1">“${c.text}”</p>
      <div class="row"><button class="btn" type="button">It was published</button><button class="btn" type="button">A detail was changed</button></div>
      <div class="out" role="status"></div>`;
    if (again) $(".quote", el).focus({ preventScroll: true });
    const answers = $$("button", el), out = $(".out", el), truth = c.altered ? 1 : 0;
    answers.forEach((b, k) => b.onclick = () => {
      answers.forEach((x, j) => { x.disabled = true; x.classList.toggle("on", j === truth); });
      out.innerHTML = `<p><b>${k === truth ? "You got it." : "Not this time."}</b> ${c.altered ? `The paper says “${c.change[0]}”. I changed it to “${c.change[1]}”.` : `It restates <a href="${c.paper}" target="_blank" rel="noopener">a paper in ${c.journal}, ${c.year}</a>.`} The agents ran ${c.searches} searches and ${c.agents_right ? "got it right" : "got it wrong"}.</p>
        <button class="btn" type="button">${i < D.claims.length - 1 ? "Try another claim" : "Start again"}</button>`;
      $("button", out).onclick = () => { i = (i + 1) % D.claims.length; show(true); };
      $("button", out).focus({ preventScroll: true });
    });
  })();
}

// Worlds: drag between the filmed frame and the restyled one
function wipe(el, seen) {
  el.innerHTML = `<div class="wipe"><img loading="lazy" src="assets/img/worlds-restyled.jpg" alt="The same street with the road and grass redrawn in chalk and paint; the people are unchanged"><img class="top" loading="lazy" src="assets/img/worlds-filmed.jpg" alt="A street scene as filmed"><i></i>
    <input type="range" min="0" max="100" value="100" aria-label="Drag to compare the filmed and restyled frames"></div>`;
  const box = $(".wipe", el), range = $("input", el);
  let touched = false;
  const set = (v) => box.style.setProperty("--x", v + "%");
  range.oninput = () => { touched = true; set(range.value); };
  if (calm) { range.value = 42; set(42); return; }
  seen(() => {
    const start = performance.now() + 350;
    (function frame(t) {
      if (touched || !box.isConnected) return;
      const p = Math.min(1, Math.max(0, (t - start) / 1300)), v = 100 - 58 * (1 - (1 - p) ** 3);
      range.value = v; set(v);
      if (p < 1) requestAnimationFrame(frame);
    })(start);
  });
}

// Muon vs AdamW: the measured error curves, raced to an error of 0.04
function race(el, seen) {
  el.innerHTML = `<div class="race"><svg role="img" aria-label="Error by training step. Muon reaches error 0.04 at step 610, AdamW at step 2,030."></svg>
    <div class="row"><button class="btn" type="button">Race again</button><span role="status"></span></div></div>`;
  const svg = $("svg", el), status = $("span", el), W = Math.max(300, el.clientWidth), H = Math.max(230, Math.min(W * .47, innerHeight * .42)), L = 42, R = 66, T = 14, B = 34, LAST = 2200;
  const x = (s) => L + s / LAST * (W - L - R), y = (e) => T + Math.log(e) / Math.log(.01) * (H - T - B);
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const at = (c, s) => {
    const k = c.findIndex((p) => p[0] >= s);
    if (k < 0) return c[c.length - 1];
    if (!k) return c[0];
    const [a, b] = [c[k - 1], c[k]], w = (s - a[0]) / (b[0] - a[0]);
    return [s, Math.exp(Math.log(a[1]) + w * (Math.log(b[1]) - Math.log(a[1])))];
  };
  const runners = [["AdamW", D.adamw, 2030, "a"], ["Muon", D.muon, 610, "m"]];
  const axes = [1, .1, .01].map((v) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("")
    + [0, 1000, 2000].map((v) => `<text x="${x(v)}" y="${H - 12}" text-anchor="middle">${v ? num(v) : "step 0"}</text>`).join("")
    + `<line class="goal" x1="${L}" x2="${W - R}" y1="${y(.04)}" y2="${y(.04)}"/><text x="${L + 4}" y="${y(.04) + 18}">finish: 0.04</text>`;
  function draw(step) {
    svg.innerHTML = axes + runners.map(([name, curve, finish, k]) => {
      const p = at(curve, Math.min(step, curve[curve.length - 1][0]));
      const line = [...curve.filter((q) => q[0] < p[0]), p].map((q) => x(q[0]).toFixed(1) + " " + y(Math.min(1, q[1])).toFixed(1)).join("L");
      return `<path class="${k}" d="M${line}"/>` + (step >= finish ? `<circle class="fin ${k}" cx="${x(finish)}" cy="${y(.04)}" r="6"/>` : "")
        + (step > 60 ? `<text class="name" x="${Math.min(x(p[0]) + 9, W - R + 8)}" y="${y(p[1]) + (k === "a" ? -9 : 1)}">${name}</text>` : "");
    }).join("");
    const now = num(Math.round(step / 10) * 10);
    status.textContent = step >= 2030 ? "Muon: 610 steps. AdamW: 2,030." : step >= 610 ? `Muon is done. AdamW is at step ${now}.` : `Step ${now}`;
  }
  let id = 0;
  function go() {
    const mine = ++id, start = performance.now();
    (function frame(t) {
      if (mine !== id || !svg.isConnected) return;
      const p = Math.min(1, Math.max(0, (t - start) / 4200));
      draw(Math.max(20, p * LAST));
      if (p < 1) requestAnimationFrame(frame);
    })(start);
  }
  $("button", el).onclick = go;
  if (calm) draw(LAST); else { draw(20); seen(go); }
}

// Robot repair: eight setups against a random edit, and what changes if the robot is told the answer
function repair(el) {
  const W = Math.max(300, el.clientWidth), PAD = 14, LO = -.28, HI = .46, x = (v) => PAD + (v - LO) / (HI - LO) * (W - 2 * PAD);
  const real = D.repair.filter((r) => r.deployable), told = D.repair.filter((r) => !r.deployable);
  const mark = (m, y, k) => `<line class="ci ${k}" x1="${x(m[1])}" x2="${x(m[2])}" y1="${y}" y2="${y}"/><circle class="pt ${k}" cx="${x(m[0])}" cy="${y}" r="4.5"/>`;
  const describe = (r) => `${r.window}; ${r.chooser.replace("CEM", "search")}. ${r.runs.length > 1 ? "These intervals include" : "The interval includes"} zero, so there’s no clear win over random.`;
  let y = 34;
  const rows = real.map((r, i) => {
    const h = r.runs.length * 11 + 8, g = `<g tabindex="0" role="img" aria-label="${describe(r)}" data-i="${i}"><rect x="0" y="${y}" width="${W}" height="${h}" rx="6" fill="transparent"/>${r.runs.map((m, k) => mark(m, y + 9 + k * 11, "dep")).join("")}</g>`;
    y += h + 1;
    return g;
  }).join("");
  const end = y, oy = y + 12, H = oy + 74;
  // the switch sits above the chart, so it stays put when the chart grows
  el.innerHTML = `<div class="repair"><label class="sw"><input type="checkbox"><span></span>Tell the robot where the mistake is</label>
    <svg><line class="zero" x1="${x(0)}" x2="${x(0)}" y1="26" y2="${end}"/><text x="${x(0) - 10}" y="16" text-anchor="end">random edit wins</text><text x="${x(0) + 10}" y="16">smart fix wins</text>${rows}
    <g class="told" visibility="hidden">${told[0].runs.map((m, k) => mark(m, oy + 6 + k * 13, "ora")).join("")}${told[1].runs.map((m, k) => mark(m, oy + 40 + k * 13, "ora")).join("")}<text class="name" x="${PAD}" y="${oy + 17}">critic</text><text class="name" x="${PAD}" y="${oy + 57}">goal</text></g></svg><p class="say" role="status"></p></div>`;
  const say = $(".say", el), box = $("input", el), gs = $$("g[data-i]", el);
  let picked = -1;
  function update() {
    const on = box.checked;
    gs.forEach((g, i) => { g.classList.toggle("dim", on); g.classList.toggle("sel", !on && i === picked); });
    $(".told", el).setAttribute("visibility", on ? "visible" : "hidden");
    $(".zero", el).setAttribute("y2", on ? H - 8 : end);
    $("svg", el).setAttribute("viewBox", `0 0 ${W} ${on ? H : end + 4}`);
    say.textContent = on ? "Told where to look, a learned critic picks fixes that beat random by 0.25 and 0.27. Picking by distance to the goal still shows no clear win. And a real robot is never told."
      : picked >= 0 ? describe(real[picked]) : "Eight ways to repair a failed run, each measured one or more times. None clearly beats a random edit. Pick a row to see which it is.";
  }
  gs.forEach((g, i) => { g.onpointerenter = g.onclick = g.onfocus = () => { if (!box.checked && picked !== i) { picked = i; update(); } }; });
  box.onchange = update;
  update();
}

// Proof map: the repository's top-level folders, sized by lines, and how much of each one a theorem draws on
function proof(el) {
  const P = D.proof, wide = el.clientWidth > 520, H = wide ? 56 : 105, px = el.clientWidth / 100, boxes = [];
  // cuts the folders into two groups of about the same size, across the longer side, until each has its own box
  (function cut(list, x, y, w, h) {
    if (list.length < 2) { boxes.push([list[0], x, y, w, h]); return; }
    const sum = (a) => a.reduce((s, i) => s + P.folders[i][1], 0), all = sum(list);
    let k = 1;
    while (k < list.length - 1 && sum(list.slice(0, k)) < all * .4) k++;
    const a = list.slice(0, k), b = list.slice(k), p = sum(a) / all;
    if (w > h) { cut(a, x, y, w * p, h); cut(b, x + w * p, y, w * (1 - p), h); } else { cut(a, x, y, w, h * p); cut(b, x, y + h * p, w, h * (1 - p)); }
  })(P.folders.map((_, i) => i), 0, 0, 100, H);
  // a name shows only where it fits, on one line or with a word on each
  const name = (i, w, h) => {
    const text = P.folders[i][0], words = text.split(" "), rows = text.length * 8.4 + 18 < w ? 1 : words.length;
    return Math.max(...words.map((s) => s.length)) * 8.4 + 18 < w && rows * 18 + 12 < h ? `<b>${rows > 1 ? words.join("<br>") : text}</b>` : "";
  };
  el.innerHTML = `<div class="row pick" role="group" aria-label="Theorem">${P.theorems.map((t) => `<button class="btn" type="button">${t.label}</button>`).join("")}</div>
    <div class="tiles" style="aspect-ratio:100/${H}" role="img" aria-label="The proof’s ${P.folders.length} folders, sized by their lines. The share the chosen theorem needs is blue.">${boxes.map(([i, x, y, w, h]) => {
      const b = name(i, w * px, h * px);
      return `<div data-i="${i}" title="${P.folders[i][0]}" style="left:${x}%;top:${y / H * 100}%;width:${w}%;height:${h / H * 100}%">${b}<i>${b}</i></div>`;
    }).join("")}</div>
    <p class="say" role="status"></p><p class="note">Each box is a folder, sized by its lines. Blue is an estimate, from the names each proof cites.</p>`;
  const buttons = $$("button", el), tiles = $$(".tiles div", el), say = $(".say", el);
  const percent = (n) => { const p = n / P.lines * 100; return (p < 1 ? p.toFixed(2) : Math.round(p)) + "%"; };
  function set(k) {
    const t = P.theorems[k];
    press(buttons, k);
    tiles.forEach((d) => d.style.setProperty("--s", t.share[d.dataset.i] * 100 + "%"));
    say.textContent = `${num(t.files)} of ${num(P.files)} files, or ${percent(t.lines)} of the lines. It can’t need more than ${percent(t.bound)}.`;
  }
  buttons.forEach((b, i) => b.onclick = () => set(i));
  set(0);
}

// Brain decoder: 897 images, and how many first guesses are right
function brain(el, seen) {
  el.innerHTML = `<div class="dots" aria-hidden="true">${"<i></i>".repeat(897)}</div><div class="row" role="group" aria-label="Who is guessing"><button class="btn" type="button">The decoder</button><button class="btn" type="button">Chance</button></div><p class="say" role="status"></p>`;
  const dots = $$("i", el), buttons = $$("button", el), say = $(".say", el);
  // which dots light up is only a picture: the result is how many
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, order = dots.map((_, i) => [random(), i]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const SAY = ["From the scan alone, the decoder’s first pick is right about 155 times in 897.", "Guess which of 897 images someone saw, 897 times, and you’d be right about once."];
  function set(k) {
    press(buttons, k);
    order.forEach((j, n) => { dots[j].className = n < (k ? 1 : 155) ? "hit" : ""; dots[j].style.transitionDelay = calm || k ? "0s" : n * 3 + "ms"; });
    say.textContent = SAY[k];
  }
  buttons.forEach((b, i) => b.onclick = () => set(i));
  press(buttons, 0); say.textContent = SAY[0];
  seen(() => requestAnimationFrame(() => set(0)));
}

// AttentionRetention: a scripted lecture that stops to ask a question
function lecture(el, seen) {
  const LINES = ["So the gradient points in the direction that increases the loss fastest.", "Gradient descent takes a step the other way, scaled by the learning rate.", "Make that rate too large and you overshoot the minimum, and the loss blows up.", "Okay. Let’s switch gears and talk about momentum…"];
  el.innerHTML = `<div class="script"></div><div class="quiz wait"><p><b>Topic finished. Quick check:</b> what happens if the learning rate is too large?</p><div class="row"><button class="btn" type="button">The loss can grow</button><button class="btn" type="button">Training crawls</button></div><p class="out" role="status"></p></div><p class="note">A sample lecture. The real one listens to live audio.</p>`;
  const script = $(".script", el), quiz = $(".quiz", el), out = $(".out", el), buttons = $$("button", el);
  buttons.forEach((b, i) => b.onclick = () => {
    buttons.forEach((x, j) => { x.disabled = true; x.classList.toggle("on", !j); });
    out.textContent = i ? "Not quite. Too small crawls; too large jumps past the minimum." : "Right. A big step jumps past the minimum.";
  });
  if (calm) { script.innerHTML = LINES.map((l) => `<p>${l}</p>`).join(""); quiz.classList.remove("wait"); return; }
  // every word is in place from the start, and turns visible as it is said
  script.innerHTML = LINES.map((l) => `<p>${l.split(" ").map((w) => `<span class="wait">${w}</span>`).join(" ")}</p>`).join("");
  const words = $$("span", script);
  let i = 0;
  seen(function speak() {
    if (!script.isConnected) return;
    if (i === words.length) { quiz.classList.remove("wait"); return; }
    const word = words[i++];
    word.classList.remove("wait");
    setTimeout(speak, word.nextSibling ? 70 : 260);
  });
}

// Computer vision: three glass plates from 1911. Drag them into place, or let the coarse-to-fine search do it.
// plates.jpg holds the red, green and blue plates in its three channels, still out of line.
function plates(el, seen) {
  const NAMES = ["red", "green"], img = new Image(), w = 494, h = 428; // the size of plates.jpg
  el.innerHTML = `<div class="plates"><canvas width="${w}" height="${h}" tabindex="0" role="img" aria-label="Portrait of the Emir of Bukhara, 1911. Drag, or use the arrow keys, to move the chosen plate."></canvas>
      <div class="row"><button class="btn" type="button">Red plate</button><button class="btn" type="button">Green plate</button><button class="btn" type="button">Line them up for me</button></div><p class="say" role="status">The camera took this portrait three times, through red, green and blue filters. Drag the picture to move the red plate, or let the code line it up.</p></div>`;
  img.onload = () => {
    const canvas = $("canvas", el), ctx = canvas.getContext("2d", { willReadFrequently: true }), say = $(".say", el), buttons = $$("button", el);
    ctx.drawImage(img, 0, 0);
    const shot = ctx.getImageData(0, 0, w, h), plate = [0, 1, 2].map((c) => Float32Array.from({ length: w * h }, (_, i) => shot.data[i * 4 + c]));
    const began = performance.now(), paths = [0, 1].map((c) => align(plate[c], plate[2], w, h)), took = Math.max(1, Math.round(performance.now() - began));
    const goal = paths.map((p) => p[p.length - 1]), at = [[0, 0], [0, 0]];
    let pick = 0, busy = 0;
    function draw() {
      const d = shot.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 2; c++) {
        const sx = Math.min(w - 1, Math.max(0, x - Math.round(at[c][0]))), sy = Math.min(h - 1, Math.max(0, y - Math.round(at[c][1])));
        d[(y * w + x) * 4 + c] = plate[c][sy * w + sx];
      }
      ctx.putImageData(shot, 0, 0);
    }
    const off = (c) => Math.round(Math.hypot(at[c][0] - goal[c][0], at[c][1] - goal[c][1]));
    function tell() {
      const other = 1 - pick, mine = off(pick);
      say.textContent = mine > 1 ? `The ${NAMES[pick]} plate is ${mine} pixels off.` : off(other) > 1 ? `The ${NAMES[pick]} plate is in place. Now move the ${NAMES[other]} one.` : `Lined up. The code does it in ${took} ms.`;
    }
    const move = (dx, dy) => { busy++; at[pick][0] += dx; at[pick][1] += dy; draw(); tell(); };
    const choose = (c) => { pick = c; press(buttons.slice(0, 2), c); };
    buttons[0].onclick = () => { choose(0); tell(); };
    buttons[1].onclick = () => { choose(1); tell(); };
    buttons[2].onclick = () => {
      const mine = ++busy, from = at.map((p) => [...p]), stops = paths[0].map((_, k) => paths.map((p) => p[k]));
      const done = () => { say.textContent = `Found in ${took} ms. Red moved ${goal[0][1]} pixels down and ${goal[0][0]} across, green ${goal[1][1]} and ${goal[1][0]}. The search starts on a tiny copy, then refines, and it matches edges because the plates disagree on brightness.`; };
      if (calm) { goal.forEach((g, c) => { at[c] = [...g]; }); draw(); done(); return; }
      const start = performance.now(), LEG = 420;
      (function frame(t) {
        if (mine !== busy || !canvas.isConnected) return;
        const p = Math.max(0, t - start) / LEG, k = Math.min(stops.length - 1, Math.floor(p)), a = k ? stops[k - 1] : from, e = 1 - (1 - Math.min(1, p - k)) ** 3;
        for (const c of [0, 1]) at[c] = [0, 1].map((j) => a[c][j] + (stops[k][c][j] - a[c][j]) * e);
        draw();
        if (p < stops.length) requestAnimationFrame(frame); else { goal.forEach((g, c) => { at[c] = [...g]; }); draw(); done(); }
      })(start);
    };
    let last = null;
    canvas.onpointerdown = (e) => { last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = (e) => { if (!last) return; const k = w / canvas.clientWidth; move((e.clientX - last[0]) * k, (e.clientY - last[1]) * k); last = [e.clientX, e.clientY]; };
    canvas.onpointerup = canvas.onpointercancel = () => { last = null; };
    canvas.onkeydown = (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); move(...d); } };
    choose(0); draw();
  };
  seen(() => { img.src = "assets/img/plates.jpg"; }, true);
}
// Finds the shift that best matches a plate's edges to the blue plate's: a wide search on a quarter-size copy,
// then a few pixels either way at half and full size. Returns the best shift after each size, in full-size pixels.
function align(plate, blue, w, h) {
  const shrink = (p, k) => {
    const W = Math.floor(w / k), H = Math.floor(h / k), o = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += p[(y * k + j) * w + x * k + i]; o[y * W + x] = s / (k * k); }
    return [o, W, H];
  };
  const edges = ([p, W, H]) => {
    const o = new Float32Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) o[y * W + x] = Math.hypot(p[y * W + x + 1] - p[y * W + x - 1], p[(y + 1) * W + x] - p[(y - 1) * W + x]);
    return [o, W, H];
  };
  const path = [];
  let bx = 0, by = 0;
  for (const [k, reach] of [[4, 9], [2, 2], [1, 2]]) {
    const [a, W, H] = edges(shrink(plate, k)), [b] = edges(shrink(blue, k)), mx = Math.round(W * .12), my = Math.round(H * .12), cx = bx / k, cy = by / k;
    let best = Infinity;
    for (let dy = cy - reach; dy <= cy + reach; dy++) for (let dx = cx - reach; dx <= cx + reach; dx++) {
      let s = 0;
      for (let y = my; y < H - my; y++) for (let x = mx; x < W - mx; x++) { const d = a[(y - dy) * W + x - dx] - b[y * W + x]; s += d * d; }
      if (s < best) { best = s; bx = dx * k; by = dy * k; }
    }
    path.push([bx, by]);
  }
  return path;
}

// LLM server: how long each of 16 agents waits for its first token, with the server's sharing switched off and on
function share(el) {
  const LAST = 18, last = D.share.map(([waits]) => waits[waits.length - 1].toFixed(1));
  const SAY = [`The same 1,000 tokens of instructions are read again for every agent. The last agent waits ${last[0]} seconds, and the 16 prompts take ${D.share[0][1]} MB.`,
    `The instructions are read once and the other 15 agents reuse them. The last agent waits ${last[1]} seconds, and the 16 prompts take ${D.share[1][1]} MB.`];
  el.innerHTML = `<label class="sw"><input type="checkbox"><span></span>Share the instructions they have in common</label>
    <div class="waits" role="img" aria-label="A bar for each agent’s wait, from 0 to ${LAST} seconds">${[0, 5, 10, 15].map((s) => `<b style="left:${s / LAST * 100}%">${s} s</b>`).join("")}${"<i></i>".repeat(16)}</div>
    <p class="say" role="status"></p><p class="note">Each bar is one agent’s wait for its first token. Real times from one run on a laptop with a 16‑core Ryzen 9.</p>`;
  const box = $("input", el), bars = $$(".waits i", el), say = $(".say", el);
  const update = () => { const k = +box.checked; bars.forEach((b, i) => { b.style.width = D.share[k][0][i] / LAST * 100 + "%"; }); say.textContent = SAY[k]; };
  box.onchange = update;
  update();
}

// job-ledger: two searches, and what their overlap says about the jobs neither one found.
// The arithmetic is the agent's own (Chapman's estimator, and no estimate below 7 in common).
// Counts from job-ledger's receipt for its run of December 26, 2026, and its own sum (src/job_ledger/public_list/estimate.py).
function missed(el) {
  const A = 1147, B = 654, BOTH = 228, num = (n) => n.toLocaleString("en-US"), W = Math.max(300, Math.min(620, el.clientWidth)), r1 = Math.min(112, W / 3.75), H = 2 * r1 + 56, r2 = r1 * Math.sqrt(B / A);
  el.innerHTML = `<div class="missed"><svg viewBox="0 0 ${W} ${H}" style="max-width:${W}px" role="img" aria-label="Two circles, the jobs each search found, overlapping by the jobs both found"></svg>
    <label>Jobs both searches found<br><input type="range" min="0" max="${B}" value="${BOTH}"></label><p class="say" role="status"></p><p class="note">Real counts from December 26, 2026, on the job-board systems it can read. Drag to change the overlap.</p></div>`;
  const svg = $("svg", el), range = $("input", el), say = $(".say", el);
  const lens = (d) => {
    if (d >= r1 + r2) return 0;
    if (d <= r1 - r2) return Math.PI * r2 * r2;
    const a = Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1)), b = Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
    return r1 * r1 * (a - Math.sin(2 * a) / 2) + r2 * r2 * (b - Math.sin(2 * b) / 2);
  };
  function draw() {
    const both = +range.value, target = both / A * Math.PI * r1 * r1;
    let lo = r1 - r2, hi = r1 + r2;
    for (let i = 0; i < 40; i++) { const d = (lo + hi) / 2; lens(d) > target ? lo = d : hi = d; }
    const d = (lo + hi) / 2, x1 = r1 + 3, x2 = x1 + d, cy = r1 + 50, right = Math.max(x1 + r1, x2 + r2), room = Math.min(x1 + r1, right) - x2 + r2;
    svg.innerHTML = `<circle class="c f1" cx="${x1}" cy="${cy}" r="${r1}"/><circle class="c f2" cx="${x2}" cy="${cy}" r="${r2}"/>
      <text class="name" x="3" y="14">A public list</text><text x="3" y="34">found ${num(A)}</text>
      <text class="name" x="${2 * (r1 + r2) + 3}" y="14" text-anchor="end">Boards it knew</text><text x="${2 * (r1 + r2) + 3}" y="34" text-anchor="end">found ${num(B)}</text>
      ${room > 34 ? `<text class="name" x="${(x2 - r2 + Math.min(x1 + r1, right)) / 2}" y="${cy + 5}" text-anchor="middle">${room > 92 ? both + " in both" : both}</text>` : ""}`;
    const found = A + B - both, total = (A + 1) * (B + 1) / (both + 1) - 1, gap = Math.round(total - found);
    say.textContent = both < 7 ? "Too few in common to say anything. The agent shows both counts and makes no estimate."
      : gap < 1 ? `The list had every job the boards did, so ${num(found)} is probably all of them.`
      : `Together they found ${num(found)} jobs. With this much overlap, about ${num(+gap.toPrecision(3))} more ${gap > 1 ? "are" : "is"} probably out there that neither one saw.`;
  }
  range.oninput = draw;
  draw();
}

// A short process, one step at a time. The steps are already in the page.
function steps(el) {
  const list = $(".steps", el), items = $$("li", list), row = document.createElement("p"), b = document.createElement("button");
  row.className = "row"; b.className = "btn on"; b.type = "button"; b.textContent = list.dataset.run;
  row.append(b); list.after(row);
  b.onclick = () => {
    list.classList.add("live");
    items.forEach((li) => li.classList.toggle("done", calm));
    if (calm) return;
    b.disabled = true;
    let i = 0;
    (function tick() {
      if (!list.isConnected) return;
      if (i === items.length) { b.disabled = false; return; }
      items[i++].classList.add("done");
      setTimeout(tick, 620);
    })();
  };
}

window.Demos = { claim, wipe, race, repair, proof, share, brain, lecture, plates, missed, steps };
})();
