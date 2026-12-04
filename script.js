"use strict";

const BASE = "assets/alpaca/";
const $ = (s) => document.querySelector(s);
const stage = $("#stage");
const alpaca = $("#alpaca");
const catsEl = $("#categories");
const stylesEl = $("#styles");
const styleTitle = $("#style-title");
const toastEl = $("#toast");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- data ----------
const CATEGORIES = [
  { id: "backgrounds", label: "Background", type: "bg", def: "blue50",
    options: ["blue50", "blue60", "blue70", "darkblue30", "darkblue50", "darkblue70", "green50", "green60", "green70", "grey40", "grey70", "grey80", "red50", "red60", "red70", "yellow50", "yellow60", "yellow70"] },
  { id: "accessories", label: "Accessories", type: "multi", def: [], options: ["earings", "flower", "glasses", "headphone"] },
  { id: "ears", label: "Ears", def: "default", options: ["default", "tilt-backward", "tilt-forward"] },
  { id: "eyes", label: "Eyes", def: "default", options: ["default", "angry", "naughty", "panda", "smart", "star"] },
  { id: "hair", label: "Hair", def: "default", options: ["default", "bang", "curls", "elegant", "fancy", "quiff", "short"] },
  { id: "leg", label: "Leg", def: "default", options: ["default", "bubble-tea", "cookie", "game-console", "tilt-backward", "tilt-forward"] },
  { id: "mouth", label: "Mouth", def: "default", options: ["default", "astonished", "eating", "laugh", "tongue"] },
  { id: "neck", label: "Neck", def: "default", options: ["default", "bend-backward", "bend-forward", "thick"] },
];
const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

// bottom -> top. (The old order put the neck on top, which hid the eyes, hair and mouth.)
const LAYERS = [
  { key: "neck", cat: "neck" },
  { key: "leg", cat: "leg" },
  { key: "ears", cat: "ears" },
  { key: "nose", fixed: "nose.png" },
  { key: "mouth", cat: "mouth" },
  { key: "eyes", cat: "eyes" },
  { key: "hair", cat: "hair" },
  { key: "earings", acc: "earings" },
  { key: "glasses", acc: "glasses" },
  { key: "flower", acc: "flower" },
  { key: "headphone", acc: "headphone" },
];

const pretty = (s) => (s === "earings" ? "Earrings" : s.replace(/(\D)(\d+)$/, "$1 $2").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()));
const defaults = () => Object.fromEntries(CATEGORIES.map((c) => [c.id, Array.isArray(c.def) ? [...c.def] : c.def]));

// ---------- state ----------
const STORE = "alpaca-state";
let state = load();
let current = "backgrounds";

function load() {
  const s = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    for (const c of CATEGORIES) {
      const v = saved?.[c.id];
      if (c.type === "multi" && Array.isArray(v)) s[c.id] = v.filter((x) => c.options.includes(x));
      else if (c.type !== "multi" && c.options.includes(v)) s[c.id] = v;
    }
  } catch { /* ignore broken storage */ }
  return s;
}
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* ignore */ } };

// ---------- picture ----------
const layerImgs = LAYERS.map((l) => {
  const img = document.createElement("img");
  img.alt = "";
  img.decoding = "async";
  img.draggable = false;
  img.dataset.key = l.key;
  img.addEventListener("animationend", () => img.classList.remove("pop"));
  alpaca.appendChild(img);
  return img;
});

function srcFor(l) {
  return l.fixed ? BASE + l.fixed : l.cat ? `${BASE}${l.cat}/${state[l.cat]}.png` : `${BASE}accessories/${l.acc}.png`;
}

function sync(changedKey = null) {
  LAYERS.forEach((l, i) => {
    const img = layerImgs[i];
    const visible = l.acc ? state.accessories.includes(l.acc) : true;
    const src = srcFor(l);
    const changed = img.dataset.src !== src || img.hidden === visible;
    if (visible && img.dataset.src !== src) { img.dataset.src = src; img.src = src; }
    img.hidden = !visible;
    if (changed && visible && changedKey === l.key && !reduceMotion) {
      img.classList.remove("pop");
      void img.offsetWidth;
      img.classList.add("pop");
    }
  });
  stage.style.backgroundImage = `url(${BASE}backgrounds/${state.backgrounds}.png)`;
  alpaca.setAttribute(
    "aria-label",
    `Alpaca with ${pretty(state.eyes)} eyes, ${pretty(state.hair)} hair and ${pretty(state.mouth)} mouth` +
      (state.accessories.length ? `, wearing ${state.accessories.map(pretty).join(", ")}` : "")
  );
}

// ---------- controls ----------
function renderCategories() {
  catsEl.replaceChildren(
    ...CATEGORIES.map((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.dataset.cat = c.id;
      b.textContent = c.label;
      b.setAttribute("aria-pressed", c.id === current);
      return b;
    })
  );
}

function renderStyles() {
  const c = CAT[current];
  styleTitle.textContent = c.type === "multi" ? "Style (pick any)" : "Style";
  stylesEl.replaceChildren(
    ...c.options.map((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.opt = opt;
      const on = c.type === "multi" ? state[c.id].includes(opt) : state[c.id] === opt;
      b.className = "chip" + (c.type === "bg" ? " swatch" : "");
      b.setAttribute("aria-pressed", on);
      if (c.type === "bg") {
        b.style.backgroundImage = `url(${BASE}backgrounds/${opt}.png)`;
        b.setAttribute("aria-label", pretty(opt));
        b.title = pretty(opt);
      } else b.textContent = pretty(opt);
      return b;
    })
  );
}

catsEl.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  current = b.dataset.cat;
  renderCategories();
  renderStyles();
});

stylesEl.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const c = CAT[current];
  const opt = b.dataset.opt;
  if (c.type === "multi") {
    state[c.id] = state[c.id].includes(opt) ? state[c.id].filter((x) => x !== opt) : [...state[c.id], opt];
    sync(opt);
  } else {
    state[c.id] = opt;
    sync(c.id);
  }
  save();
  renderStyles();
});

// ---------- actions ----------
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

$("#random").addEventListener("click", () => {
  for (const c of CATEGORIES) {
    state[c.id] = c.type === "multi" ? c.options.filter(() => Math.random() < 0.35) : pick(c.options);
  }
  sync();
  save();
  renderStyles();
  if (!reduceMotion) {
    alpaca.classList.remove("shuffle");
    void alpaca.offsetWidth;
    alpaca.classList.add("shuffle");
  }
});

$("#reset").addEventListener("click", () => {
  state = defaults();
  sync();
  save();
  renderStyles();
  toast("Back to the default alpaca");
});

$("#download").addEventListener("click", async () => {
  const SIZE = 720; // native size of the artwork
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  try {
    ctx.drawImage(await loadImg(`${BASE}backgrounds/${state.backgrounds}.png`), 0, 0, SIZE, SIZE);
    for (const img of layerImgs) if (!img.hidden) ctx.drawImage(img, 0, 0, SIZE, SIZE);
    const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    if (!blob) throw new Error("no blob");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "my-alpaca.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Saved! ✨");
  } catch {
    toast("Download only works when the page is served (GitHub Pages / Live Server), not from file://");
  }
});

let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), 2800);
}

// ---------- start ----------
renderCategories();
renderStyles();
sync();

// warm the cache so switching styles feels instant (all files are tiny)
addEventListener("load", () => {
  const warm = () => CATEGORIES.forEach((c) => c.options.forEach((o) => (new Image().src = c.type === "bg" ? `${BASE}backgrounds/${o}.png` : c.type === "multi" ? `${BASE}accessories/${o}.png` : `${BASE}${c.id}/${o}.png`)));
  "requestIdleCallback" in window ? requestIdleCallback(warm) : setTimeout(warm, 500);
});
