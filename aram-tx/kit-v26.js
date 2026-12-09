// ARAM TX generic champion kit v26.
// v26: face movement direction (yaw from st.facing), no camera billboard.
// The original bundle only ships 3D kits for Yasuo/Yone/Zed. The other 169
// champions use: real Data Dragon stats/spells/icons/art, factual spell
// parameters precomputed in spell-data.json (CommunityDragon bin data +
// Data Dragon; no Riot model/animation/texture files), a procedural low-poly
// body + weapon rig (art backdrop removed in v9; v10 hair/staff/beam fixes), procedural
// idle/run/attack/cast/ult/death animation, and shape-true ability execution
// (line skillshot / ground AoE / cone / self / buff / dash / targeted /
// global) for both player and bots.
import * as THREE from "https://esm.sh/three@0.160.0";

// Every Data Dragon 15.24.1 champion except Yasuo/Yone/Zed (original 3D kits).
export const TX_CHAMPIONS = [
  "Aatrox", "Ahri", "Akali", "Akshan", "Alistar", "Ambessa", "Amumu", "Anivia", "Annie", "Aphelios", "Ashe",
  "AurelionSol", "Aurora", "Azir", "Bard", "Belveth", "Blitzcrank", "Brand", "Braum", "Briar", "Caitlyn",
  "Camille", "Cassiopeia", "Chogath", "Corki", "Darius", "Diana", "DrMundo", "Draven", "Ekko", "Elise",
  "Evelynn", "Ezreal", "Fiddlesticks", "Fiora", "Fizz", "Galio", "Gangplank", "Garen", "Gnar", "Gragas",
  "Graves", "Gwen", "Hecarim", "Heimerdinger", "Hwei", "Illaoi", "Irelia", "Ivern", "Janna", "JarvanIV",
  "Jax", "Jayce", "Jhin", "Jinx", "Kaisa", "Kalista", "Karma", "Karthus", "Kassadin", "Katarina", "Kayle",
  "Kayn", "Kennen", "Khazix", "Kindred", "Kled", "KogMaw", "KSante", "Leblanc", "LeeSin", "Leona", "Lillia",
  "Lissandra", "Locke", "Lucian", "Lulu", "Lux", "Malphite", "Malzahar", "Maokai", "MasterYi", "Mel", "Milio",
  "MissFortune", "MonkeyKing", "Mordekaiser", "Morgana", "Naafiri", "Nami", "Nasus", "Nautilus", "Neeko",
  "Nidalee", "Nilah", "Nocturne", "Nunu", "Olaf", "Orianna", "Ornn", "Pantheon", "Poppy", "Pyke", "Qiyana",
  "Quinn", "Rakan", "Rammus", "RekSai", "Rell", "Renata", "Renekton", "Rengar", "Riven", "Rumble", "Ryze",
  "Samira", "Sejuani", "Senna", "Seraphine", "Sett", "Shaco", "Shen", "Shyvana", "Singed", "Sion", "Sivir",
  "Skarner", "Smolder", "Sona", "Soraka", "Swain", "Sylas", "Syndra", "TahmKench", "Taliyah", "Talon",
  "Taric", "Teemo", "Thresh", "Tristana", "Trundle", "Tryndamere", "TwistedFate", "Twitch", "Udyr", "Urgot",
  "Varus", "Vayne", "Veigar", "Velkoz", "Vex", "Vi", "Viego", "Viktor", "Vladimir", "Volibear", "Warwick",
  "Xayah", "Xerath", "XinZhao", "Yorick", "Yunara", "Yuumi", "Zaahen", "Zac", "Zeri", "Ziggs", "Zilean",
  "Zoe", "Zyra"
];

export const botItems = ["3006", "6673", "3031", "3046", "3072", "3026"];


const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---- Spell parameter layer (v4) -------------------------------------------
// spell-data.json is precomputed offline from factual spell parameters:
// CommunityDragon bin data (cast range/radius/line width/missile speed/cast
// time/targeting type/spell tags) + Riot Data Dragon 15.24.1 (range fallback).
// No Riot model/animation/texture files are used. Until it loads (or if it
// fails), slot-based generic defaults below keep casts working.
let SPELL_DATA = null;
try {
  fetch(new URL("./spell-data.json?v=25", import.meta.url))
    .then(r => (r.ok ? r.json() : null))
    .then(j => { if (j && j.champs) SPELL_DATA = j.champs; })
    .catch(() => {});
} catch (e) { /* fallback defaults */ }

// [shape, range, radius, width, speed, delay, flags, coneDeg]
const SLOT_DEFAULTS = [
  ["L", 950, 0, 130, 1400, 0.25, 8, 0],
  ["S", 0, 320, 0, 0, 0.25, 8, 0],
  ["D", 425, 260, 0, 0, 0.1, 8, 0],
  ["A", 900, 420, 0, 1200, 0.45, 8, 0]
];
export function spellParams(champId, idx) {
  const row = SPELL_DATA?.[champId]?.[idx];
  const a = Array.isArray(row) && row.length >= 7 ? row : SLOT_DEFAULTS[idx];
  return {
    shape: a[0], range: a[1], radius: a[2], width: a[3], speed: a[4],
    delay: a[5], flags: a[6], cone: a[7] || 75,
    piercing: !!(a[6] & 1), firstHit: !!(a[6] & 2),
    benefit: !!(a[6] & 4), damage: !!(a[6] & 8), hardCC: !!(a[6] & 16), slow: !!(a[6] & 32)
  };
}

// Colour by champion role/damage type (real stats/spells/icons from Data Dragon).
// Hair: curated colours/long-hair presentation for champions known for it;
// everyone else gets a deterministic hair colour from the id hash so rigs
// do not all share one lavender cap (the v7 Lux back-view problem).
const LONG_HAIR = new Set(("Lux Ahri Ashe Caitlyn Diana Evelynn Fiora Irelia Janna Jinx Kaisa Karma Katarina Kayle Leblanc Leona Lulu MissFortune Morgana Neeko Nidalee Nilah Orianna Qiyana Quinn Rell Samira Senna Seraphine Sivir Sona Soraka Syndra Taliyah Vayne Vex Xayah Zoe Zyra Akali Ambessa Aurora Briar Camille Cassiopeia Gwen Hwei Mel Renata Sejuani Shyvana Viego Lillia Nami Poppy").split(" "));
const HAIR_COLORS = {
  Lux: "#f0a500", Ahri: "#2b2118", Ashe: "#eef2f8", Jinx: "#3a7bd5", Katarina: "#c62f3b",
  Morgana: "#6a4a9e", Soraka: "#bfe8dd", Syndra: "#e8e4f2", Diana: "#d8dce8", Leona: "#b87333",
  MissFortune: "#c94a2e", Caitlyn: "#3a2a4a", Fiora: "#2e2438", Irelia: "#24304a", Karma: "#20242e",
  Senna: "#1e2a3a", Seraphine: "#f2a7c8", Sona: "#7ab8d8", Zyra: "#a8324a", Zoe: "#e88ab0",
  Gwen: "#7a5aa8", Aurora: "#e8b4d8", Mel: "#2a1e18", Viego: "#d8f2e4", Hwei: "#3a4a6a",
  Ezreal: "#f2d06a", Taric: "#5a3a2a", Kayn: "#2a2a3a", Sett: "#c65a3a", Aphelios: "#4a5a7a"
};
const HAIR_POOL = ["#2b2118", "#4a3220", "#6a4a2a", "#8a6a3a", "#c8a86a", "#3a3a44", "#7a3a2e", "#5a6a8a"];
function champPalette(st) {
  const tags = st?.champ?.tags || [];
  const id = st?.champ?.id || "";
  const magic = (st?.champ?.info?.magic || 0) > (st?.champ?.info?.attack || 0);
  let hash = 0; for (const c of id) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  const hair = HAIR_COLORS[id] || HAIR_POOL[hash % HAIR_POOL.length];
  const longHair = LONG_HAIR.has(id) || (!tags.includes("Tank") && (tags.includes("Mage") || tags.includes("Support")) && hash % 3 !== 0);
  const base = magic ? { main: "#7ab8ff", alt: "#d8b4ff" }
    : tags.includes("Support") ? { main: "#5fd68a", alt: "#ffd98a" }
    : tags.includes("Tank") ? { main: "#f0c64a", alt: "#ff9a3c" }
    : { main: "#ff5a3c", alt: "#ffd36a" };
  return { ...base, magic, hair, longHair };
}

// Procedural weapon by champion class/tags with curated overrides.
// This is an original low-poly prop, not a ripped Riot model.
const WEAPON_OVERRIDES = {
  Ashe: "bow", Varus: "bow", Vayne: "bow", Kalista: "spear", Kindred: "bow", Quinn: "bow",
  Caitlyn: "gun", Jinx: "gun", MissFortune: "gun", Lucian: "gun", Graves: "gun", Jhin: "gun",
  Samira: "gun", Senna: "gun", Aphelios: "gun", Zeri: "gun", Corki: "gun", Tristana: "gun",
  Akali: "dagger", Katarina: "dagger", Talon: "dagger", Shaco: "dagger", Pyke: "dagger",
  Khazix: "dagger", Rengar: "dagger", Evelynn: "dagger", Naafiri: "dagger",
  Braum: "shield", Leona: "shield", Pantheon: "spear", XinZhao: "spear", JarvanIV: "spear",
  Nidalee: "spear", Azir: "spear", Kalista2: "spear",
  Lux: "staff", Veigar: "staff", Syndra: "orb", Orianna: "orb", Ahri: "orb", Viktor: "staff",
  Ryze: "orb", AurelionSol: "orb", Zoe: "orb", Lulu: "staff", Soraka: "staff", Karma: "orb",
  Brand: "orb", Annie: "orb", Malzahar: "orb", Xerath: "orb", Velkoz: "orb", Hwei: "staff",
  Mel: "orb", Aurora: "staff", Seraphine: "orb", Sona: "orb", Milio: "orb", Nami: "staff",
  Janna: "staff", Morgana: "orb", Zyra: "orb", Heimerdinger: "gun", Teemo: "gun", Twitch: "gun",
  Garen: "sword", Darius: "axe", Olaf: "axe", Tryndamere: "sword", Riven: "sword", Fiora: "sword",
  Camille: "dagger", Irelia: "sword", Kayle: "sword", Aatrox: "sword", Viego: "sword",
  Gwen: "sword", Ambessa: "dagger", Nilah: "sword", Kled: "axe", Sion: "axe", Mordekaiser: "axe",
  Yorick: "shovel", Nautilus: "anchor", Thresh: "chain", Blitzcrank: "fist", Vi: "fist",
  Sett: "fist", LeeSin: "fist", Udyr: "fist", Volibear: "claw", Warwick: "claw", Briar: "claw"
};
export function weaponFor(st) {
  const id = st?.champ?.id;
  if (WEAPON_OVERRIDES[id]) return WEAPON_OVERRIDES[id];
  const tags = st?.champ?.tags || [];
  if (tags.includes("Marksman")) return "gun";
  if (tags.includes("Mage")) return "staff";
  if (tags.includes("Assassin")) return "dagger";
  if (tags.includes("Tank")) return "shield";
  if (tags.includes("Support")) return "orb";
  return "sword";
}

function makeWeapon(kind, pal) {
  const g = new THREE.Group();
  const steel = new THREE.MeshBasicMaterial({ color: 0xd8dee8 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x2a2f3a });
  const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.main), transparent: true, opacity: 0.9 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = "weapon-" + kind;
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  g.userData.kind = kind;
  if (kind === "sword" || kind === "dagger" || kind === "spear" || kind === "axe" || kind === "shovel") {
    const len = kind === "dagger" ? 86 : kind === "spear" ? 240 : 178;
    add(new THREE.CylinderGeometry(5, 5, kind === "spear" ? len : 42, 6), dark, 0, 0, 0);
    if (kind === "axe" || kind === "shovel") {
      add(new THREE.BoxGeometry(16, 74, 54), steel, 0, len / 2, 22);
      add(new THREE.CylinderGeometry(5, 5, len, 6), dark, 0, len / 2 - 20, 0);
    } else {
      add(new THREE.ConeGeometry(kind === "dagger" ? 14 : 20, len, 4), steel, 0, 21 + len / 2, 0);
      add(new THREE.BoxGeometry(12, 12, 68), glowM, 0, 24, 0);
      add(new THREE.SphereGeometry(11, 8, 6), glowM, 0, 6, 0);
    }
  } else if (kind === "bow") {
    add(new THREE.TorusGeometry(96, 8, 6, 20, Math.PI * 1.15), dark, 0, 66, 0, 0, 0, Math.PI * 0.92);
    add(new THREE.CylinderGeometry(2, 2, 184, 4), steel, -42, 66, 0);
    add(new THREE.CylinderGeometry(4, 4, 150, 4), glowM, 8, 66, 0, 0, 0, Math.PI / 2);
    add(new THREE.ConeGeometry(10, 34, 6), glowM, 8, 66, 84, Math.PI / 2);
    add(new THREE.SphereGeometry(13, 8, 6), glowM, 34, 66, 0);
  } else if (kind === "gun") {
    add(new THREE.BoxGeometry(24, 30, 96), dark, 0, 26, 30);
    add(new THREE.CylinderGeometry(8, 8, 74, 8), steel, 0, 38, 78, Math.PI / 2);
    add(new THREE.BoxGeometry(18, 44, 22), dark, 0, -4, 2, 0.35);
    add(new THREE.SphereGeometry(10, 8, 6), glowM, 0, 38, 118);
  } else if (kind === "staff" || kind === "orb") {
    if (kind === "staff") {
      // v9: thick dark-gold shaft (r16, was r6-7 and invisible live),
      // spanning local y -105..245 so, held beside the body, it runs from
      // the ground to well above the head with the orb seated on its top.
      const gold = new THREE.MeshBasicMaterial({ color: 0x7a4d08 });
      const shaft = add(new THREE.CylinderGeometry(16, 18, 350, 10), gold, 0, 70, 0);
      shaft.name = "staff-shaft";
      add(new THREE.TorusGeometry(24, 7, 8, 16), steel, 0, 218, 0, Math.PI / 2);
      add(new THREE.TorusGeometry(24, 7, 8, 16), steel, 0, 20, 0, Math.PI / 2);
      add(new THREE.TorusGeometry(24, 7, 8, 16), steel, 0, -78, 0, Math.PI / 2);
    }
    const tipY = kind === "orb" ? 54 : 262;
    add(new THREE.SphereGeometry(kind === "orb" ? 36 : 31, 16, 12), glowM, 0, tipY, 0);
    add(new THREE.SphereGeometry(kind === "orb" ? 20 : 17, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }), 0, tipY, 6);
    add(new THREE.TorusGeometry(kind === "orb" ? 50 : 43, 5, 6, 22), steel, 0, tipY, 0, Math.PI / 2.4);
    add(new THREE.ConeGeometry(13, 42, 6), glowM, 0, tipY + 44, 0);
  } else if (kind === "shield") {
    add(new THREE.CylinderGeometry(80, 58, 16, 6), steel, 0, 50, 12, Math.PI / 2, 0, 0.5);
    add(new THREE.BoxGeometry(18, 118, 10), glowM, 0, 50, 24);
    add(new THREE.BoxGeometry(86, 18, 10), glowM, 0, 66, 24);
    add(new THREE.SphereGeometry(22, 10, 8), glowM, 0, 50, 30);
    add(new THREE.ConeGeometry(16, 148, 4), steel, 0, 150, -18);
  } else if (kind === "anchor" || kind === "chain") {
    add(new THREE.CylinderGeometry(6, 6, 130, 6), steel, 0, 60, 0);
    add(new THREE.TorusGeometry(42, 9, 6, 14, Math.PI), steel, 0, 4, 0, 0, 0, Math.PI);
    add(new THREE.SphereGeometry(13, 8, 6), glowM, 0, 132, 0);
  } else { // fist / claw
    add(new THREE.SphereGeometry(30, 10, 8), dark, 0, 18, 0);
    for (let i = -1; i <= 1; i++)
      add(new THREE.ConeGeometry(7, 52, 5), steel, i * 18, 58, 6, 0.25, 0, i * 0.22);
    add(new THREE.SphereGeometry(11, 8, 6), glowM, 0, 18, 26);
  }
  g.traverse(o => { o.renderOrder = 6; });
  return g;
}


// ---- Champion / local user-supplied .glb models (v21) ----
// Generic champions first honour a browser-local IndexedDB override, then
// try the user-uploaded champions/<slug>/export.glb in this repo. Any load
// failure keeps the procedural rig/art fallback. No GLB is fetched by the
// build/push tooling; this runs only in the player's browser.
const TX_KITS = new Set();
const MODEL_TARGET_HEIGHT = 320; // v23: was 215, user still found character too small live
let gltfLoaderPromise = null;
const GLTF_LOADER_CDNS = [
  "https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js",
  "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm",
  "https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js?module",
];
let glbStatusText = "GLB kit v26 ready";
function ensureGlbStatus() {
  try {
    if (typeof document === "undefined") return null;
    let el = document.getElementById("tx-glb-status");
    if (!el) {
      el = document.createElement("div");
      el.id = "tx-glb-status";
      (document.body || document.documentElement).appendChild(el);
    } else if (!el.isConnected) {
      (document.body || document.documentElement).appendChild(el);
    }
    el.style.cssText = "position:fixed;left:8px;top:64px;z-index:2147483647;max-width:80vw;padding:4px 8px;background:rgba(0,0,0,.65);color:#ffe9a8;font:11px/1.4 monospace;border-radius:4px;pointer-events:none;white-space:pre-wrap;word-break:break-all";
    el.textContent = glbStatusText;
    return el;
  } catch (_) { return null; }
}
function glbStatus(text) {
  glbStatusText = text;
  ensureGlbStatus();
  try { console.log("ARAMTX", text); } catch (_) {}
}
// Create immediately at kit module load; game DOM replacement may remove
// it, so re-append once a second if missing.
ensureGlbStatus();
try { setInterval(ensureGlbStatus, 1000); } catch (_) {}
function shortErr(e) {
  return String(e?.message || e || "unknown").replace(/\s+/g, " ").slice(0, 120);
}
function loadGLTFLoader() {
  if (!gltfLoaderPromise) {
    gltfLoaderPromise = (async () => {
      let lastErr = null;
      for (const url of GLTF_LOADER_CDNS) {
        try {
          glbStatus("GLB loader import " + url);
          const m = await import(url);
          const Ctor = m.GLTFLoader || m.default?.GLTFLoader || m.default;
          if (typeof Ctor !== "function") throw new Error("GLTFLoader export missing");
          glbStatus("GLB loader ready");
          return new Ctor();
        } catch (e) {
          lastErr = e;
          try { console.warn("ARAMTX GLTFLoader CDN failed", url, shortErr(e)); } catch (_) {}
        }
      }
      throw lastErr || new Error("GLTFLoader CDN unavailable");
    })().catch(e => { gltfLoaderPromise = null; throw e; });
  }
  return gltfLoaderPromise;
}
async function fetchArrayBufferTimeout(url, ms = 45000) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
  try {
    glbStatus("GLB fetch " + url);
    const r = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    glbStatus("GLB fetch HTTP " + r.status + " " + url);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const buf = await r.arrayBuffer();
    glbStatus("GLB fetched " + buf.byteLength + " bytes " + url);
    if (!buf || buf.byteLength < 12) throw new Error("empty GLB");
    const magic = new TextDecoder().decode(new Uint8Array(buf, 0, 4));
    if (magic !== "glTF") throw new Error("not GLB (" + magic + ")");
    return buf;
  } catch (e) {
    if (e?.name === "AbortError") throw new Error("timeout " + Math.round(ms / 1000) + "s");
    throw e;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
export const CHAMPION_SLUG_ALIASES = {
  Wukong: "monkeyking", MonkeyKing: "monkeyking",
  RenataGlasc: "renata", Renata: "renata",
  NunuWillump: "nunu", Nunu: "nunu",
  JarvanIV: "jarvaniv", DrMundo: "drmundo",
  AurelionSol: "aurelionsol", Belveth: "belveth", Chogath: "chogath",
  Kaisa: "kaisa", Khazix: "khazix", KogMaw: "kogmaw", Leblanc: "leblanc",
  LeeSin: "leesin", MasterYi: "masteryi", MissFortune: "missfortune",
  RekSai: "reksai", TahmKench: "tahmkench", TwistedFate: "twistedfate",
  Velkoz: "velkoz", XinZhao: "xinzhao", KSante: "ksante",
};
export function championSlugVariants(id) {
  const raw = String(id || "");
  const stripped = raw.replace(/[\s'’&\.]+/g, "");
  const alias = CHAMPION_SLUG_ALIASES[raw] || CHAMPION_SLUG_ALIASES[stripped];
  return [...new Set([alias, stripped.toLowerCase(), raw, stripped].filter(Boolean))];
}
export function championModelUrls(id) {
  // Resolve from the PAGE directory, not import.meta.url: the bundle may
  // load kit.js via a blob/VFS URL, and ../ from the Pages root would
  // escape the repo. Page /<repo>/ or /<repo>/index.html -> /<repo>/champions/...
  const pageDir = (typeof location !== "undefined" && location.pathname)
    ? location.pathname.replace(/[^/]*$/, "") : "/";
  const base = (typeof location !== "undefined" && location.origin)
    ? location.origin + pageDir : pageDir;
  return championSlugVariants(id).map(slug =>
    new URL(`champions/${encodeURIComponent(slug)}/export.glb`, base).href);
}
// Hide flat portrait/disc/base geometry before measuring the character.
// Some exports put a huge portrait disc (flat in Y, or a vertical portrait
// plane flat in Z/X) around a comparatively tiny detailed character. If
// that disc is included in the bounding box, normalizing to a fixed height
// leaves the character only a few pixels tall. THREE.Box3.setFromObject()
// also includes invisible children, so the box below is built only from
// visible meshes / visible material groups.
// v22 ROOT CAUSE: old regex included /base/, which matches the Lux GLB
// material name "lux_base_MD_v10_MAT_Lux1" -> hideGroundDisc hid the MAIN
// skinned mesh (prim0, 3742 tris), leaving only prim1 fragments = tiny
// head above the disc. The GLB has NO disc mesh at all (1 mesh, 2 prims,
// Y-up, raw height 134.7, node scale 0.0085). Only explicit disc names now.
const DISC_NAME_RE = /(portrait[_-]?disc|disc|disk)/i;
function boxSize(box) {
  const size = new THREE.Vector3();
  if (box && !box.isEmpty()) box.getSize(size);
  return size;
}
function isDiscSize(size, wholeMax) {
  const dims = [size.x, size.y, size.z].sort((a, b) => a - b);
  const [minDim, midDim, maxDim] = dims;
  if (!(maxDim > 0) || !(wholeMax > 0)) return false;
  // v21 aggressive: flat in any axis (min <= 8% of max) and wide
  // (max >= 30% of whole model), at any height. Requiring the middle
  // dimension to be wide too keeps rods/staves (one long, two tiny
  // dimensions) visible. Live v20 hid only 1 disc yet a ~80px portrait
  // disc remained, so thresholds were loosened from 3%/45%.
  return minDim <= maxDim * 0.08 && maxDim >= wholeMax * 0.30 && midDim >= wholeMax * 0.30;
}
function geometryGroupWorldBox(mesh, group) {
  const geo = mesh.geometry;
  const pos = geo?.attributes?.position;
  if (!pos) return null;
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  const index = geo.index;
  const start = group ? group.start : 0;
  const count = group ? group.count : (index ? index.count : pos.count);
  for (let i = start; i < start + count; i++) {
    const vi = index ? index.getX(i) : i;
    v.fromBufferAttribute(pos, vi).applyMatrix4(mesh.matrixWorld);
    box.expandByPoint(v);
  }
  return box.isEmpty() ? null : box;
}
function meshWorldBox(mesh) {
  try {
    // If some material groups were hidden, measure only visible groups;
    // a whole-geometry box would re-include the hidden disc.
    const geo = mesh.geometry;
    if (Array.isArray(mesh.material) && geo?.groups?.length > 1 &&
        mesh.material.some(m => m && m.visible === false)) {
      const box = new THREE.Box3();
      for (const group of geo.groups) {
        const mat = mesh.material[group.materialIndex];
        if (mat && mat.visible === false) continue;
        const gb = geometryGroupWorldBox(mesh, group);
        if (gb) box.union(gb);
      }
      return box.isEmpty() ? null : box;
    }
    if (mesh.isSkinnedMesh && typeof mesh.computeBoundingBox === "function") {
      mesh.computeBoundingBox();
      if (mesh.boundingBox && !mesh.boundingBox.isEmpty())
        return mesh.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    }
    if (geo) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      if (geo.boundingBox && !geo.boundingBox.isEmpty())
        return geo.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    }
  } catch (_) {}
  return null;
}
function visibleModelBox(model) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3();
  model.traverse(o => {
    if (!o.isMesh) return;
    // Skip meshes hidden directly or via a hidden ancestor.
    for (let p = o; p && p !== model.parent; p = p.parent) {
      if (p.visible === false) return;
      if (p === model) break;
    }
    const mb = meshWorldBox(o);
    if (mb) box.union(mb);
  });
  return box;
}
function hideDiscGroups(mesh, wholeMax) {
  // Disc merged into the character mesh as a material group: hide that
  // group's material (cloned first so shared materials are untouched).
  let hidden = 0;
  try {
    const geo = mesh.geometry;
    if (!Array.isArray(mesh.material) || !(geo?.groups?.length > 1)) return 0;
    const visibleGroups = geo.groups.filter(g => {
      const m = mesh.material[g.materialIndex];
      return !m || m.visible !== false;
    });
    for (const group of geo.groups) {
      if (visibleGroups.length - hidden <= 1) break;
      const mat = mesh.material[group.materialIndex];
      if (mat && mat.visible === false) continue;
      const gb = geometryGroupWorldBox(mesh, group);
      if (!gb) continue;
      const nameHit = !mesh.isSkinnedMesh && DISC_NAME_RE.test(mat?.name || "");
      if (nameHit || isDiscSize(boxSize(gb), wholeMax)) {
        mesh.material = mesh.material.map(m => (m && m.clone ? m.clone() : m));
        if (mesh.material[group.materialIndex]) mesh.material[group.materialIndex].visible = false;
        hidden++;
      }
    }
  } catch (_) {}
  return hidden;
}
function hideGroundDiscPass(model) {
  const result = { hidden: 0, hiddenGroups: 0 };
  try {
    model.updateMatrixWorld(true);
    const whole = visibleModelBox(model);
    if (whole.isEmpty()) return result;
    const wholeSize = boxSize(whole);
    const wholeMax = Math.max(wholeSize.x, wholeSize.y, wholeSize.z);
    if (!(wholeMax > 0)) return result;
    const meshes = [];
    model.traverse(o => { if (o.isMesh && o.visible !== false) meshes.push(o); });
    for (const mesh of meshes) {
      if (meshes.length - result.hidden <= 1) {
        // Never hide the last mesh whole, but a disc merged into it as a
        // material group can still be hidden group-by-group.
        result.hiddenGroups += hideDiscGroups(mesh, wholeMax);
        continue;
      }
      const box = meshWorldBox(mesh);
      if (!box) continue;
      // A disc-named material in a multi-material mesh is handled per
      // group below, not by hiding the whole character mesh.
      const nameHit = !mesh.isSkinnedMesh && (DISC_NAME_RE.test(mesh.name || "") ||
        (!Array.isArray(mesh.material) && DISC_NAME_RE.test(mesh.material?.name || "")));
      if (nameHit || isDiscSize(boxSize(box), wholeMax)) {
        mesh.visible = false;
        result.hidden++;
        continue;
      }
      result.hiddenGroups += hideDiscGroups(mesh, wholeMax);
    }
  } catch (_) {}
  return result;
}

// Repeat disc hiding: after the biggest disc is hidden the whole-model
// box shrinks, so a second smaller disc that was <30% of the original
// whole can become detectable on the next pass.
function hideGroundDisc(model) {
  const total = { hidden: 0, hiddenGroups: 0 };
  for (let pass = 0; pass < 3; pass++) {
    const r = hideGroundDiscPass(model);
    total.hidden += r.hidden; total.hiddenGroups += r.hiddenGroups;
    if (!r.hidden && !r.hiddenGroups) break;
  }
  return total;
}
function normalizeModel(model) {
  const disc = hideGroundDisc(model);
  // Recompute from visible geometry only, after hiding the disc.
  let box = visibleModelBox(model);
  let size = boxSize(box);
  // v21: some exports lie flat (Z-up / height along Z or X): live v20
  // showed only a small head above the disc with no standing body.
  // If horizontal extent >> height, rotate so the longest horizontal
  // axis becomes vertical (height largest), then re-measure.
  let rotated = 0;
  const horiz = Math.max(size.x, size.z);
  if (size.y > 0 && horiz > size.y * 1.8) {
    if (size.z >= size.x) model.rotateX(-Math.PI / 2); // Z-up -> Y-up
    else model.rotateZ(Math.PI / 2); // X-long -> Y-up
    rotated = 1;
    model.updateMatrixWorld(true);
    box = visibleModelBox(model);
    size = boxSize(box);
  }
  const center = new THREE.Vector3();
  if (!box.isEmpty()) box.getCenter(center);
  const scale = size.y > 0 ? MODEL_TARGET_HEIGHT / size.y : 1;
  model.scale.setScalar(scale);
  // Center XZ on the actor origin and put feet exactly at y=0.
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  return { scale, height: size.y * scale, hidden: disc.hidden, hiddenGroups: disc.hiddenGroups, rotated };
}

// v24: normalizeModel measures the model BEFORE it is parented. Live v23
// (target 320) still rendered ~same px as v22 (215): parent/engine scale
// and/or the first animation frame (root-node scale tracks) shrink it
// after attach, and update() never re-checked. Measure the WORLD box
// after parenting and rescale the holder so world height is truly
// MODEL_TARGET_HEIGHT, re-ground feet on the rig origin, re-center XZ.
// Re-run on early update() frames to counter animation root scale.
function enforceModelWorldHeight(kit) {
  try {
    const holder = kit.localModel;
    if (!holder || !kit.rig) return 0;
    kit.rig.updateMatrixWorld(true);
    let box = visibleModelBox(holder);
    let size = boxSize(box);
    if (!(size.y > 0)) return 0;
    const ratio = MODEL_TARGET_HEIGHT / size.y;
    if (Math.abs(ratio - 1) > 0.02) holder.scale.multiplyScalar(ratio);
    kit.rig.updateMatrixWorld(true);
    box = visibleModelBox(holder);
    size = boxSize(box);
    const center = new THREE.Vector3(); box.getCenter(center);
    const rigPos = new THREE.Vector3(); kit.rig.getWorldPosition(rigPos);
    const rigScale = new THREE.Vector3(); kit.rig.getWorldScale(rigScale);
    const sx = rigScale.x || 1, sy = rigScale.y || 1, sz = rigScale.z || 1;
    holder.position.x += (rigPos.x - center.x) / sx;
    holder.position.y += (rigPos.y - box.min.y) / sy;
    holder.position.z += (rigPos.z - center.z) / sz;
    kit.rig.updateMatrixWorld(true);
    const finalBox = visibleModelBox(holder);
    kit.glbFinalHeight = Math.round(boxSize(finalBox).y);
    return kit.glbFinalHeight;
  } catch (_) { return 0; }
}
function attachModel(kit, gltf, source) {
  if (kit.localModel) {
    kit.rig.remove(kit.localModel);
    kit.localModel.traverse(o => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } });
    kit.localModel = null; kit.mixer = null; kit.clips = null; kit.curClip = null;
  }
  const model = gltf.scene;
  const norm = normalizeModel(model);
  kit.glbHidden = norm.hidden;
  kit.glbHiddenGroups = norm.hiddenGroups;
  kit.glbRotated = norm.rotated || 0;
  glbStatus("GLB disc hidden " + kit.id + " meshes=" + norm.hidden + " groups=" + norm.hiddenGroups + " rotated=" + kit.glbRotated);
  const holder = new THREE.Group();
  holder.name = "tx-model-" + source;
  holder.add(model);
  kit.rig.add(holder);
  kit.localModel = holder;
  kit.modelFrames = 0;
  enforceModelWorldHeight(kit);
  kit.modelSource = source;
  // Hide procedural rig body/weapon (weapon is under body/arm) and art.
  // v21: also scale art/back/glow/shadow/ring to 0 unconditionally so a
  // procedural portrait/art plane can never read as the big disc even if
  // something flips visible back on. removeLocalModel restores shadow/ring.
  kit.body.visible = false;
  for (const o of [kit.mesh, kit.back, kit.glow, kit.shadow, kit.ring]) {
    if (o) { o.visible = false; o.scale.set(0, 0, 0); }
  }
  if (gltf.animations?.length) {
    kit.mixer = new THREE.AnimationMixer(model);
    kit.clips = {};
    for (const clip of gltf.animations) {
      const n = clip.name.toLowerCase();
      if (!kit.clips.idle && /idle|stand|breath/.test(n)) kit.clips.idle = clip;
      else if (!kit.clips.run && /run|walk|move/.test(n)) kit.clips.run = clip;
      else if (!kit.clips.attack && /attack|cast|spell/.test(n)) kit.clips.attack = clip;
    }
    const first = kit.clips.idle || kit.clips.run || gltf.animations[0];
    kit.mixer.clipAction(first).play();
    kit.curClip = first;
  }
  return true;
}
async function applyLocalModel(kit) {
  try {
    const tx = typeof window !== "undefined" ? window.__ARAM_TX__ : null;
    if (!tx?.idbGet) return false;
    const rec = (await tx.idbGet("glb:" + kit.id)) || (await tx.idbGet("glb:generic"));
    if (!rec?.buf) return false;
    glbStatus("GLB before loader import " + kit.id + " (local)");
    const loader = await loadGLTFLoader();
    glbStatus("GLB parse start " + kit.id + " (local)");
    const gltf = await loader.parseAsync(rec.buf, "");
    glbStatus("GLB parse done " + kit.id + " (local)");
    return attachModel(kit, gltf, "local");
  } catch (e) {
    try { console.warn("ARAM TX local GLB fallback:", e?.message || e); } catch (_) {}
    return false;
  }
}
async function applyChampionModel(kit) {
  const gen = (kit.modelGen = (kit.modelGen || 0) + 1);
  glbStatus("GLB loading " + kit.id + " slugs=" + championSlugVariants(kit.id).join(","));
  let lastErr = null;
  try {
    if (await applyLocalModel(kit)) { glbStatus("GLB loaded " + kit.id + " (local) discHidden=" + (kit.glbHidden || 0) + "+" + (kit.glbHiddenGroups || 0) + "g rotated=" + (kit.glbRotated || 0) + " finalHeight=" + (kit.glbFinalHeight || 0)); return true; }
    glbStatus("GLB before loader import " + kit.id);
    const loader = await loadGLTFLoader();
    glbStatus("GLB after loader import " + kit.id);
    for (const url of championModelUrls(kit.id)) {
      if (kit.modelGen !== gen) return false;
      try {
        const buf = await fetchArrayBufferTimeout(url, 45000);
        if (kit.modelGen !== gen) return false;
        const baseUrl = url.slice(0, url.lastIndexOf("/") + 1);
        glbStatus("GLB parse start " + kit.id + " " + buf.byteLength + " bytes");
        const gltf = await loader.parseAsync(buf, baseUrl);
        glbStatus("GLB parse done " + kit.id);
        if (kit.modelGen !== gen) return false;
        const ok = attachModel(kit, gltf, "champions");
        try { console.log("ARAMTX GLB loaded", kit.id, url); } catch (_) {}
        glbStatus("GLB loaded " + kit.id + " discHidden=" + (kit.glbHidden || 0) + "+" + (kit.glbHiddenGroups || 0) + "g rotated=" + (kit.glbRotated || 0) + " finalHeight=" + (kit.glbFinalHeight || 0));
        return ok;
      } catch (e) {
        lastErr = e;
        try { console.warn("ARAMTX GLB failed", kit.id, url, shortErr(e)); } catch (_) {}
        /* try next slug variant, then procedural fallback */
      }
    }
  } catch (e) {
    lastErr = e;
    try { console.warn("ARAM TX champion GLB fallback:", shortErr(e)); } catch (_) {}
  }
  glbStatus("GLB failed " + kit.id + " " + shortErr(lastErr));
  return false;
}
function removeLocalModel(kit) {
  kit.modelGen = (kit.modelGen || 0) + 1;
  if (kit.localModel) {
    kit.rig.remove(kit.localModel);
    kit.localModel.traverse(o => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } });
    kit.localModel = null; kit.mixer = null; kit.clips = null; kit.curClip = null; kit.modelSource = null;
  }
  kit.body.visible = true; kit.mesh.visible = false;
  if (kit.back) kit.back.visible = false;
  if (kit.glow) kit.glow.visible = false;
  if (kit.shadow) { kit.shadow.visible = true; kit.shadow.scale.set(1, 1, 1); }
  if (kit.ring) { kit.ring.visible = true; kit.ring.scale.set(1, 1, 1); }
}
try {
  window.addEventListener("aram-tx-glb", (e) => {
    for (const kit of TX_KITS) if (kit.id === e.detail?.champId || e.detail?.champId === "generic") applyChampionModel(kit);
  });
  window.addEventListener("aram-tx-glb-remove", () => {
    for (const kit of TX_KITS) { removeLocalModel(kit); applyChampionModel(kit); }
  });
} catch (e) {}


// v22 ROOT CAUSE 2: the huge portrait disc is NOT in the GLB. The engine
// (World.buildGameplayScene) builds world.playerGroup with a base cylinder
// (r72-80), CircleGeometry(70) portrait disc, gold ring (r78-92), shadow
// and arrow. Original Yasuo/Yone/Zed kits hide all playerGroup children
// except playerShadow/playerRangeRing for the player; the generic kit
// never did, so the disc (140 wide) dwarfed the 135-tall model.
function hideEnginePlayerToken(world) {
  try {
    if (!world?.playerGroup?.children) return 0;
    let n = 0;
    for (const o of world.playerGroup.children) {
      if (o !== world.playerShadow && o !== world.playerRangeRing && o.visible !== false) {
        o.visible = false; n++;
      }
    }
    return n;
  } catch (_) { return 0; }
}

function makeKit(id, world, actor) {
  const st = actor.st;
  const champId = st?.champ?.id || id;
  const pal = champPalette(st);
  const group = new THREE.Group();
  const rig = new THREE.Group(); // procedural body + art, animated as one character
  group.add(rig);

  // --- procedural low-poly body (original geometry, palette by role) ---
  // Small figure at the feet/base of the art (scaled 0.48, front offset):
  // full-size rig overlapped the splash billboard as a big placeholder block.
  const body = new THREE.Group();
  // v9: drastic shrink 0.95 -> 0.55 — live v8 Lux still read 110-130px,
  // 3-4x a minion. Art backdrop removed, so body sits centered on ring.
  body.scale.setScalar(0.72);
  body.position.set(0, 2, 0);
  rig.add(body);
  const bodyMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.main) });
  const limbMat = new THREE.MeshBasicMaterial({ color: 0x39415e });
  const skinMat = new THREE.MeshBasicMaterial({ color: 0xf2c49b });
  const trimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.alt) });
  const part = (parent, geo, mat, x, y, z, name) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    if (name) m.name = name;
    m.renderOrder = 6; parent.add(m); return m;
  };
  const torso = part(body, new THREE.CylinderGeometry(42, 58, 112, 12), bodyMat, 0, 162, -6);
  part(body, new THREE.ConeGeometry(62, 78, 12), limbMat, 0, 92, -10); // skirt/cape base
  part(body, new THREE.SphereGeometry(20, 10, 8), trimMat, 0, 178, 34); // chest emblem
  part(body, new THREE.SphereGeometry(27, 10, 8), trimMat, -56, 212, -4); // shoulder pads
  part(body, new THREE.SphereGeometry(27, 10, 8), trimMat, 56, 212, -4);
  part(body, new THREE.TorusGeometry(48, 8, 6, 18), trimMat, 0, 112, -6).rotation.x = Math.PI / 2;
  const head = part(body, new THREE.SphereGeometry(34, 16, 12), skinMat, 0, 252, -4, "head");
  // Face on the head front (+z faces the camera): eyes/brows/mouth so the
  // rig does not read as a blank back-of-head from the game camera.
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c2233 });
  for (const sx of [-1, 1]) {
    part(body, new THREE.SphereGeometry(5.5, 8, 6), eyeMat, sx * 13, 256, 28, "eye");
    const brow = part(body, new THREE.BoxGeometry(15, 4, 4), eyeMat, sx * 13, 267, 27, "brow");
    brow.rotation.z = -sx * 0.18;
  }
  part(body, new THREE.BoxGeometry(13, 4, 4), new THREE.MeshBasicMaterial({ color: 0xa85a5a }), 0, 238, 29, "mouth");
  // Hair cap in the champion's hair colour, pushed back/up so the face shows;
  // long hair adds a back fall + side strands (visible silhouette from behind).
  // v9 hair fix: live v8 head read smooth pink/lavender — cap r38 vs head
  // r34 left only a 4-unit rim and Lux blonde #f7d774 washed out. Cap is
  // now r48 (clearly outside the head sphere on top/back/sides), saturated
  // colour, renderOrder above body, depthWrite on; long fall is a wide
  // panel behind the torso so the back view is unmistakably hair.
  const hairMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.hair), side: THREE.DoubleSide });
  const hair = part(body, new THREE.SphereGeometry(48, 18, 12), hairMat, 0, 272, -22, "hair-cap");
  hair.scale.set(1.08, 0.95, 1.08); hair.renderOrder = 8;
  const fringe = part(body, new THREE.SphereGeometry(42, 16, 10), hairMat, 0, 292, -6, "hair-fringe");
  fringe.scale.set(1.05, 0.45, 0.95); fringe.renderOrder = 8;
  if (pal.longHair) {
    // v10: live v9 fall (108 wide at z-58) hid behind torso/shoulders
    // (extent +/-83) and read as a shoulder bob. Fall is now ~200 wide,
    // 272 long, pushed to z-72 behind the torso, so blonde silhouette
    // shows on BOTH sides of the torso from the back; side strands sit
    // outside the shoulders (x+/-76, extent to +/-100).
    const fall = part(body, new THREE.CylinderGeometry(62, 74, 272, 14), hairMat, 0, 154, -72, "hair-long");
    fall.scale.set(1.35, 1, 0.38); fall.renderOrder = 8;
    for (const sx of [-1, 1]) {
      const strand = part(body, new THREE.CylinderGeometry(18, 24, 220, 8), hairMat, sx * 76, 176, -34, "hair-strand");
      strand.rotation.z = sx * 0.06; strand.renderOrder = 8;
    }
  } else if ((st?.champ?.tags || []).includes("Tank")) {
    part(body, new THREE.ConeGeometry(12, 52, 6), trimMat, 0, 300, -12, "helm-crest");
  }
  const mkLimb = (x, y, len, r, mat) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, -4); body.add(pivot);
    part(pivot, new THREE.CylinderGeometry(r, r * 0.8, len, 7), mat, 0, -len / 2, 0);
    return pivot;
  };
  const armL = mkLimb(-58, 206, 92, 20, limbMat);
  const armR = mkLimb(58, 206, 92, 20, limbMat);
  part(armL, new THREE.SphereGeometry(21, 10, 8), skinMat, 0, -94, 0);
  part(armR, new THREE.SphereGeometry(21, 10, 8), skinMat, 0, -94, 0);
  const legL = mkLimb(-27, 112, 104, 22, limbMat);
  const legR = mkLimb(27, 112, 104, 22, limbMat);
  part(legL, new THREE.BoxGeometry(32, 16, 52), trimMat, 0, -106, 10);
  part(legR, new THREE.BoxGeometry(32, 16, 52), trimMat, 0, -106, 10);
  const weaponKind = weaponFor(st);
  const weapon = makeWeapon(weaponKind, pal);
  // Held out to the side (+x, front +z) so the silhouette is never hidden
  // behind the torso; slight outward tilt keeps staff/bow/shield readable.
  // v9: staff held vertical beside the body (+x, front) ground-to-orb;
  // other weapons keep the v8 side-held tilt.
  if (weaponKind === "staff") {
    // v10: staff parented to BODY, not the swinging arm. As an arm child
    // its position orbited the shoulder pivot and cast rotation (-2.6)
    // hid/tilted the shaft while moving/casting. Body coords below match
    // the v9 idle spot (arm pivot 58,206 + offset 52,-92); update() only
    // adds a slight cast tilt, so the shaft stays vertical/readable.
    weapon.position.set(110, 114, 30);
    weapon.scale.setScalar(1.15);
    weapon.rotation.set(-0.05, 0, -0.06);
    body.add(weapon);
  } else {
    weapon.position.set(38, -92, 26);
    weapon.scale.setScalar(weaponKind === "orb" ? 1.32
      : weaponKind === "bow" || weaponKind === "shield" ? 1.26 : 1.2);
    weapon.rotation.set(-0.32, 0, -0.16);
    armR.add(weapon);
  }

  // --- champion art planes: REMOVED in v9 (opacity 0, visible=false) ---
  // Live v8 art fragment peeked behind the head and read as a glitch.
  // Objects kept only so kit.mesh/back/glow references stay valid.
  const artMat = () => new THREE.MeshBasicMaterial({
    transparent: true, alphaTest: 0.03, depthWrite: false, side: THREE.DoubleSide
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(98, 175), artMat());
  mesh.material.opacity = 0; mesh.visible = false;
  mesh.position.set(0, 190, 6); mesh.renderOrder = 2;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(104, 186), artMat());
  back.material.opacity = 0; back.visible = false;
  back.position.set(0, 190, -14); back.renderOrder = 1;
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(108, 192),
    new THREE.MeshBasicMaterial({
      transparent: true, opacity: 0, alphaTest: 0.01, depthWrite: false,
      side: THREE.DoubleSide, color: actor.team === "chaos" ? 0xff5a4a : 0x4ab8ff
    })
  );
  glow.position.set(0, 190, -22); glow.renderOrder = 0; glow.visible = false;
  rig.add(glow); rig.add(back); rig.add(mesh);
  const setArt = (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    for (const m of [mesh, back, glow]) { m.material.map = tex; m.material.needsUpdate = true; }
  };
  const maskedTexture = (img) => {
    const W = 384, H = 640;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    const sw = img.naturalWidth * 0.86, sh = img.naturalHeight * 0.97;
    ctx.drawImage(img, (img.naturalWidth - sw) / 2, img.naturalHeight * 0.015, sw, sh, 0, 0, W, H);
    ctx.globalCompositeOperation = "destination-in";
    ctx.save(); ctx.translate(W / 2, H * 0.47); ctx.scale(1, H / W);
    const g = ctx.createRadialGradient(0, 0, W * 0.18, 0, 0, W * 0.52);
    g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.72, "rgba(0,0,0,1)");
    g.addColorStop(0.92, "rgba(0,0,0,0.55)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(-W / 2, -H / 2, W, H); ctx.restore();
    return new THREE.CanvasTexture(cv);
  };
  const loadArt = (url, fallbackUrl) => {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => {
      try { setArt(maskedTexture(img)); }
      catch (e) { const t = new THREE.Texture(img); t.needsUpdate = true; setArt(t); }
    };
    img.onerror = () => { if (fallbackUrl) loadArt(fallbackUrl, null); };
    img.src = url;
  };
  loadArt(
    `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${champId}_0.jpg`,
    `https://ddragon.leagueoflegends.com/cdn/15.24.1/img/champion/${champId}.png`);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(18, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
  );
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 4; group.add(shadow);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(16, 20, 32),
    new THREE.MeshBasicMaterial({ color: actor.team === "chaos" ? 0xff5a4a : 0x4ab8ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 6; group.add(ring);
  try { world.engine.groups.gameplay.add(group); } catch (e) { /* engine not ready */ }
  if (actor.isPlayer) hideEnginePlayerToken(world);

  const foesAlive = () => {
    try { return (actor.enemies ? actor.enemies() : []).filter(u => u && u.alive); }
    catch (e) { return []; }
  };


  // ---- Visible skillshot fx (v6) ----
  // Engine takeMissile mesh is a small pooled missile (tiny squares at game
  // camera). Keep engine projectile for hit logic, add own glowing orb +
  // trail ribbon driven by projectile onTravel/onEnd hooks.
  const fxProjectiles = new Set();
  const spawnFxProjectile = (opts) => {
    try {
      const grp = new THREE.Group();
      const core = new THREE.Mesh(new THREE.SphereGeometry(22, 18, 14),
        new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
      const halo = new THREE.Mesh(new THREE.SphereGeometry(36, 18, 14),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(opts.color || pal.alt), depthTest: true, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending }));
      const trail = new THREE.Mesh(new THREE.CylinderGeometry(5, 16, 180, 10),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(opts.color || pal.alt), depthTest: true, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending }));
      core.renderOrder = 20; halo.renderOrder = 19; trail.renderOrder = 18;
      grp.add(trail); grp.add(halo); grp.add(core);
      const place = (x, y, px, py) => {
        const pos = world.to3D(x, y, 145);
        grp.position.copy(pos);
        if (px !== undefined && (x !== px || y !== py)) {
          const prev3 = world.to3D(px, py, 145);
          const dir = pos.clone().sub(prev3);
          if (dir.lengthSq() > 0.01) {
            dir.normalize();
            trail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
            trail.position.copy(dir.clone().multiplyScalar(-90));
          }
        }
      };
      place(opts.x, opts.y, opts.x - (opts.vx || 0), opts.y - (opts.vy || 0));
      world.engine.groups.gameplay.add(grp);
      fxProjectiles.add(grp);
      let removed = false;
      const remove = () => {
        if (removed) return; removed = true;
        fxProjectiles.delete(grp);
        try { world.engine.groups.gameplay.remove(grp); } catch (e) {}
        grp.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
      };
      // Safety: engine cancelled-projectile path does not call onEnd.
      const life = opts.range && opts.speed ? opts.range / opts.speed : 2.5;
      setTimeout(remove, Math.min(6000, life * 1000 + 600));
      return world.spawnProjectile({
        ...opts, h: 145,
        onTravel: (proj, prev) => place(proj.x, proj.y, prev.x, prev.y),
        onEnd: remove
      });
    } catch (e) {
      return world.spawnProjectile(opts);
    }
  };
  // Lingering cast beam/trail (v7): independent of the engine projectile's
  // onTravel/onEnd hooks, so a fast (<1s) line skillshot still leaves a
  // bright fading ribbon that is clearly visible in screenshots/gameplay.
  const fxBeams = new Set();
  const spawnFxBeam = (ang, len, width, dur = 0.55, color) => {
    try {
      const beamLen = Math.min(Math.max(0, len || 0), 1200);
      const lifetime = 0.55; // v12: short thin beam, no giant grey/black band
      const from = world.to3D(st.pos.x, st.pos.y, 145);
      const to = world.to3D(st.pos.x + Math.cos(ang) * beamLen, st.pos.y + Math.sin(ang) * beamLen, 145);
      const dir = to.clone().sub(from); const L = dir.length(); dir.normalize();
      // v12: cap radii so wide spells do not cover the screen.
      const outerR = clamp((width || 120) / 6, 10, 20);
      const coreR = clamp(outerR * 0.4, 4, 8);
      const grp = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(outerR, outerR, L, 14),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color), depthTest: true, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending }));
      const core = new THREE.Mesh(new THREE.CylinderGeometry(coreR, coreR, L, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: true, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending }));
      outer.renderOrder = 19; core.renderOrder = 20;
      grp.add(outer); grp.add(core);
      grp.position.copy(from.clone().add(to).multiplyScalar(0.5));
      grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      grp.userData.txBeam = { lifetime, length: beamLen, outerR, coreR, createdAt: performance.now() };
      world.engine.groups.gameplay.add(grp);
      fxBeams.add(grp);
      const started = performance.now();
      let removed = false;
      const remove = () => {
        if (removed) return; removed = true;
        clearInterval(fadeTimer);
        fxBeams.delete(grp);
        try { world.engine.groups.gameplay.remove(grp); } catch (e) {}
        grp.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
      };
      const fadeTimer = setInterval(() => {
        const k = clamp((performance.now() - started) / (lifetime * 1000), 0, 1);
        const fade = 1 - k;
        outer.material.opacity = 0.38 * fade;
        core.material.opacity = 0.75 * fade;
        if (k >= 1) remove();
      }, 30);
      setTimeout(remove, lifetime * 1000 + 80);
      return grp;
    } catch (e) { return null; }
  };

  const kit = {
    id: champId, a: actor, group, mesh, rig, body, weapon, weaponKind, pal, back, glow, shadow, ring, fxBeams, localModel: null, mixer: null, clips: null, curName: "Idle",
    lastPos: { ...st.pos }, attackT: -9, castT: -9, ultT: -9, deathT: -9,
    walkPhase: 0, flip: 1, flipTarget: 1,
    busy: () => false,
    locked: () => false,
    destroy() {
      TX_KITS.delete(kit);
      for (const grp of [...fxProjectiles, ...fxBeams]) { try { world.engine.groups.gameplay.remove(grp); } catch (e) {} }
      fxBeams.clear();
      try { world.engine.groups.gameplay.remove(group); } catch (e) {}
      group.traverse(o => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } });
    },
    startDeath() { this.deathT = performance.now() / 1000; weapon.visible = false; },
    startRespawn() { this.deathT = -9; rig.rotation.set(0, 0, 0); group.visible = true; weapon.visible = true; },
    stopEmote() {}, emote() {}, onCommand() {},
    speedBonus: () => 0,
    cancelBasicAttack: () => false,
    syncPosition() {
      try {
        const p = world.actorPosition ? world.actorPosition(st.pos.x, st.pos.y) : world.to3D(st.pos.x, st.pos.y, 0);
        group.position.copy(p);
      } catch (e) {}
    },
    healthBarPosition() {
      try {
        return world.engine.projectToScreen(group.position.x, group.position.y + 360, group.position.z);
      } catch (e) { return undefined; }
    },
    update(dt) {
      if (actor.isPlayer) hideEnginePlayerToken(world);
      this.syncPosition();
      // v26 facing: engine sets st.facing = atan2(dy, dx) in game coords
      // while walking, and cast/autoAttack set it toward the target/aim.
      // World mapping is X=gx, Z=MAP_SIZE-gy, model front is +Z, so
      // yaw = PI/2 + facing (same convention as original Yasuo kit and
      // minions: atan2(dx, -dy)). Smooth shortest-arc turn, keep last
      // heading while idle. Previously the group billboarded to camera,
      // so the champion never turned toward the clicked destination.
      {
        const targetYaw = Math.PI / 2 + (typeof st.facing === "number" ? st.facing : 0);
        let dyaw = targetYaw - group.rotation.y;
        dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
        group.rotation.y += dyaw * (1 - Math.exp(-(dt || 0.016) * 18));
      }
      const now = performance.now() / 1000;
      // Death: fall back and fade, then hide (respawn resets).
      if (st.dead) {
        if (this.deathT < 0) this.deathT = now;
        const k = clamp((now - this.deathT) / 0.7, 0, 1);
        rig.rotation.x = -k * 1.35;
        rig.position.y = -k * 30;
        weapon.visible = false; // v10: no floating staff over the corpse
        group.visible = k < 1;
        return;
      }
      group.visible = true;
      weapon.visible = true;
      rig.rotation.x = 0; rig.position.y = 0;
      const dx = st.pos.x - this.lastPos.x, dy = st.pos.y - this.lastPos.y;
      const moved = Math.hypot(dx, dy);
      this.lastPos = { ...st.pos };
      const moving = moved > 0.5;
      if (moving) {
        this.walkPhase += moved * 0.045;
        if (Math.abs(dx) > 0.4) this.flipTarget = dx >= 0 ? 1 : -1;
        st.facing = Math.atan2(dy, dx);
      }
      this.flip += (this.flipTarget - this.flip) * Math.min(1, (dt || 0.016) * 10);
      const sw = moving ? Math.sin(this.walkPhase) : 0;
      const bob = moving ? Math.abs(Math.sin(this.walkPhase)) * 7 : Math.sin(now * 1.8) * 2;
      // Attack swing / cast raise / ult spin on the weapon arm + rig.
      const atkK = clamp(1 - (now - this.attackT) / 0.3, 0, 1);
      const castK = clamp(1 - (now - this.castT) / 0.45, 0, 1);
      const ultK = clamp(1 - (now - this.ultT) / 0.65, 0, 1);
      armR.rotation.x = -sw * 0.75 - atkK * 2.1 - castK * 2.6;
      armL.rotation.x = sw * 0.75 - castK * 1.4;
      legL.rotation.x = sw * 0.85;
      legR.rotation.x = -sw * 0.85;
      rig.position.y = bob + ultK * 26;
      rig.rotation.y = ultK > 0 ? (1 - ultK) * Math.PI * 2 : 0;
      body.rotation.y = 0; // v26: no flip skew, group yaw is the facing
      rig.rotation.z = (moving ? Math.sin(this.walkPhase) * 0.045 : Math.sin(now * 1.8) * 0.012) + atkK * 0.12 * this.flip;
      // Art layers: face move direction (flip), parallax back plane lags.
      if (!this.localModel) {
        mesh.scale.x = this.flip * (1 + castK * 0.06 + ultK * 0.1);
        mesh.scale.y = 1 + castK * 0.04;
        back.scale.x = this.flip * 1.04;
        back.position.x = -this.flip * (moving ? 9 : 4);
        glow.scale.setScalar(1 + castK * 0.18 + ultK * 0.35);
      }
      glow.material.opacity = 0;
      // Staff: body-parented, keep near-vertical (slight cast tilt only);
      // other weapons keep the arm-swing rotation.
      weapon.rotation.x = weaponKind === "staff"
        ? -0.05 - atkK * 0.12 - castK * 0.18
        : -0.32 - atkK * 0.9 - castK * 0.5;
      this.curName = st.dead ? "Death" : ultK > 0 ? "Ult" : castK > 0 ? "Cast"
        : atkK > 0 ? "Attack" : moving ? "Run" : "Idle";
      if (this.mixer) {
        const want = (atkK > 0 || castK > 0) && this.clips?.attack ? this.clips.attack
          : moving && this.clips?.run ? this.clips.run : this.clips?.idle;
        if (want && want !== this.curClip) {
          this.mixer.clipAction(this.curClip)?.fadeOut(0.15);
          this.mixer.clipAction(want).reset().fadeIn(0.15).play();
          this.curClip = want;
        }
        this.mixer.update(dt || 0.016);
      }
      // v24: animation root-scale can shrink the model after attach;
      // re-enforce world height on early frames, then leave it alone.
      if (this.localModel && (this.modelFrames = (this.modelFrames || 0) + 1) <= 90 &&
          [1, 5, 15, 30, 60, 90].includes(this.modelFrames)) {
        const h = enforceModelWorldHeight(this);
        if (h) glbStatus("GLB loaded " + this.id + " finalHeight=" + h + " frame=" + this.modelFrames);
      }
    },
    lateUpdate() {},
    autoAttack(target) {
      if (!target || st.dead) return;
      const s = actor.s || {};
      st.lastAttack = (typeof Game !== "undefined" ? Game.time : 0);
      st.facing = Math.atan2(target.y - st.pos.y, target.x - st.pos.x);
      this.flipTarget = target.x >= st.pos.x ? 1 : -1;
      this.attackT = performance.now() / 1000;
      const crit = Math.random() * 100 < (s.crit || 0);
      const raw = (s.ad || 60) * (crit ? (s.critDamage || 1.75) : 1);
      const onHit = () => actor.damage(target, raw, "phys", crit, false, { attack: "basic", onHit: true });
      if ((s.range || 125) >= 300 && world.spawnProjectile) {
        spawnFxProjectile({ x: st.pos.x, y: st.pos.y, target, speed: 1300 + (s.range || 550), color: crit ? "#ffffff" : pal.alt, size: crit ? 22 : 15, team: actor.team, onHit });
      } else {
        onHit();
        world.fx?.({ type: "slash", x: target.x, y: target.y, dur: 0.18, ang: st.facing, color: crit ? "#ffffff" : pal.main });
        world.fx?.({ type: "burst", x: target.x, y: target.y, r: crit ? 120 : 80, dur: 0.22, color: pal.alt });
      }
    },
    cast(key, aim) {
      const idx = ["Q", "W", "E", "R"].indexOf(key);
      if (idx < 0 || st.dead || !st.ranks?.[key]) return false;
      const rank = st.ranks[key];
      const spell = st.champ?.spells?.[idx];
      // Player: validate first; on any invalid cast return false so
      // World.cast generic path produces its normal feedback (rank/CD/cost/CC)
      // and nothing is consumed twice. On a valid cast we consume CD/cost/HUD
      // exactly like the generic path, then execute the real spell shape, so
      // there is no double damage from the generic slot shapes.
      let cost, cd;
      if (actor.isPlayer) {
        try {
          if (typeof Mayhem !== "undefined" && Mayhem.isHardCC?.(world.playerUnit)) return false;
          if (actor.cdLeft(key) > 0) return false;
          cost = typeof Game !== "undefined" && Game.spellCost ? Game.spellCost(key)
            : (spell?.cost?.[rank - 1] ?? 0);
          if (cost > (st.mp || 0) + 0.01) return false;
          cd = typeof Game !== "undefined" && Game.spellCd ? Game.spellCd(key)
            : (spell?.cooldown?.[rank - 1] ?? [6, 10, 12, 90][idx]);
        } catch (e) { return false; }
      } else {
        if (actor.cdLeft(key) > 0) return false;
        cd = spell?.cooldown?.[rank - 1] ?? [6, 10, 12, 90][idx];
        cost = spell?.cost?.[rank - 1] ?? 0;
        if (cost > (st.mp || 0) + 0.01) return false;
      }
      st.mp -= cost;
      actor.startCd(key, cd);
      if (actor.isPlayer) {
        try { actor.flash?.(key); actor.cancelRecall?.(); } catch (e) {}
        st.dest = null;
      }
      const s = actor.s || {};
      const now = performance.now() / 1000;
      this.castT = now;
      if (key === "R") this.ultT = now;
      const P = spellParams(champId, idx);
      // Damage mirrors the game's generic formula (Data Dragon effect values).
      let base = spell?.effect?.[1]?.[rank];
      const defaults = [[0, 60, 100, 140, 180, 220], [0, 50, 85, 120, 155, 190],
                        [0, 45, 75, 105, 135, 165], [0, 150, 275, 400]];
      if (!base || base < 10 || base > 1500) base = defaults[idx][rank] || 100;
      const dmg = pal.magic ? base + (s.ap || 0) * 0.65
        : base + (s.bonusAD || 0) * 0.9 + (s.baseAD || 0) * 0.3;
      const kind = pal.magic ? "magic" : "phys";
      const color = pal.main;
      let pt = aim && Number.isFinite(aim.x) ? { x: aim.x, y: aim.y } : null;
      if (!pt && actor.isPlayer) { try { pt = world.aimPoint(); } catch (e) {} }
      if (!pt) pt = st.aimPt || st.target || st.pos;
      const ang = Math.atan2(pt.y - st.pos.y, pt.x - st.pos.x);
      st.facing = ang;
      this.flipTarget = Math.cos(ang) >= 0 ? 1 : -1;
      const origin = { x: st.pos.x, y: st.pos.y };
      const hit = (d, mult = 1) => {
        if (!d?.alive) return;
        actor.damage(d, dmg * mult, kind, false, true, {});
        // v25 CC from spell tags: hard CC roots/silences, slow via slowUntil
        // (engine fields read for player + bots). Champions get full CC,
        // minions a shorter root so waves do not freeze forever.
        try {
          const tNow = typeof Game !== "undefined" ? Game.time : performance.now() / 1000;
          if (P.hardCC) {
            const dur = (key === "R" ? 1.6 : 1.1) * (d.isChamp ? 1 : 0.5);
            d.stunUntil = Math.max(d.stunUntil || 0, tNow + dur);
            d.rootedUntil = Math.max(d.rootedUntil || 0, tNow + dur);
            d.hardCcUntil = Math.max(d.hardCcUntil || 0, tNow + dur);
            d.silencedUntil = Math.max(d.silencedUntil || 0, tNow + dur);
            d.slowUntil = Math.max(d.slowUntil || 0, tNow + dur + 0.4);
            if (d.dest !== undefined) d.dest = null;
            world.fx?.({ type: "ring", x: d.x, y: d.y, r: 150, dur: 0.5, color: "#ffd36a" });
          } else if (P.slow) {
            d.slowUntil = Math.max(d.slowUntil || 0, tNow + (key === "R" ? 2.2 : 1.4));
          }
        } catch (e) {}
      };
      const later = (sec, fn) => setTimeout(() => { if (!st.dead) fn(); }, Math.max(0, sec * 1000));
      const benefit = (mult = 1, unit = null) => {
        const amount = (base * 0.8 + (s.ap || 0) * 0.4 + rank * 25) * mult;
        const tgt = unit && unit !== st ? unit : st;
        tgt.shield = (tgt.shield || 0) + amount;
        const maxHp = tgt.maxHp || tgt.s?.hp || s.hp || st.maxHp || tgt.hp;
        if (tgt.hp < maxHp) tgt.hp = Math.min(maxHp, tgt.hp + amount * 0.6);
        const bx = tgt.pos ? tgt.pos.x : (tgt.x ?? st.pos.x);
        const by = tgt.pos ? tgt.pos.y : (tgt.y ?? st.pos.y);
        world.fx?.({ type: "shield", x: bx, y: by, r: 175, dur: 0.7, color: pal.alt });
        world.fx?.({ type: "ring", x: bx, y: by, r: 230, dur: 0.55, color: "#5fd68a" });
      };
      const lineHit = (len, width, mult = 1) => {
        for (const d of foesAlive()) {
          const dx = d.x - origin.x, dy = d.y - origin.y;
          const along = dx * Math.cos(ang) + dy * Math.sin(ang);
          const perp = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
          if (along > 0 && along < len + (d.r || 60) && perp < width / 2 + (d.r || 60)) hit(d, mult);
        }
      };
      const circleHit = (c, r, mult = 1) => {
        for (const d of foesAlive()) if (dist(d, c) < r + (d.r || 60)) hit(d, mult);
      };
      const ultMult = key === "R" ? 1.35 : 1;

      switch (P.shape) {
        case "L": case "G": {
          const len = P.range, width = P.width;
          if (P.benefit && !P.damage) { // e.g. Lux W shield wave
            world.fx?.({ type: "line", x: origin.x, y: origin.y, ang, len, w: width, dur: 0.4, color: pal.alt });
            spawnFxBeam(ang, Math.min(len, 1200), width, 0.55, pal.alt);
            if (world.spawnProjectile) spawnFxProjectile({
              x: origin.x, y: origin.y, vx: Math.cos(ang), vy: Math.sin(ang),
              range: len, speed: P.speed, color: pal.alt, size: 30, h: 115, team: actor.team, cosmetic: true, onHit: () => {}
            });
            later(Math.min(0.5, len / P.speed / 2), () => benefit());
            break;
          }
          if (P.piercing || (P.damage && !P.firstHit && !P.hardCC)) { // v25: non-CC line spells pierce (Ahri Q); CC lines stop on first hit (Lux/Morgana Q)
            // Piercing / beam: telegraph during cast delay, then line hit.
            world.fx?.({ type: "line", x: origin.x, y: origin.y, ang, len, w: width, dur: P.delay + 0.3, color });
            spawnFxBeam(ang, Math.min(len, 1200), width, 0.55, pal.alt);
            later(P.delay, () => {
              world.fx?.({ type: "line", x: origin.x, y: origin.y, ang, len, w: width, dur: 0.35, color: pal.alt });
              world.fx?.({ type: "ult", x: origin.x + Math.cos(ang) * Math.min(len, 700), y: origin.y + Math.sin(ang) * Math.min(len, 700), r: width * 1.4, dur: 0.4, color });
              lineHit(len, width, ultMult);
            });
          } else if (world.spawnProjectile) {
            // Real skillshot projectile: true speed/range, first-hit or explode.
            world.fx?.({ type: "line", x: origin.x, y: origin.y, ang, len: Math.min(len, 900), w: Math.max(56, width * 0.55), dur: 0.45, color: pal.alt });
            spawnFxBeam(ang, Math.min(len, 1200), width, 0.55, pal.alt);
            spawnFxProjectile({
              x: origin.x, y: origin.y, vx: Math.cos(ang), vy: Math.sin(ang), h: 115,
              range: len, speed: P.speed, color: pal.magic ? pal.alt : color, size: clamp(width / 3, 28, 48),
              team: actor.team, firstCollision: true,
              onHit: (d) => {
                hit(d, ultMult);
                world.fx?.({ type: "burst", x: d.x, y: d.y, r: Math.max(130, width), dur: 0.35, color: pal.alt });
                if (P.shape === "G") circleHit(d, 320, ultMult * 0.7); // rocket splash
              }
            });
            world.fx?.({ type: "ring", x: origin.x, y: origin.y, r: 190, dur: 0.4, color: pal.alt });
          } else {
            spawnFxBeam(ang, Math.min(len, 1200), width, 0.55, pal.alt);
            later(P.delay, () => lineHit(len, width, ultMult));
          }
          break;
        }
        case "A": {
          const dd = Math.min(P.range, dist(origin, pt));
          const c = { x: origin.x + Math.cos(ang) * dd, y: origin.y + Math.sin(ang) * dd };
          const delay = Math.max(0.3, P.delay);
          world.fx?.({ type: "circle", x: c.x, y: c.y, r: P.radius, dur: delay + 0.25, color });
          if (world.spawnProjectile && P.speed) spawnFxProjectile({
            x: origin.x, y: origin.y, target: { x: c.x, y: c.y, alive: true },
            speed: P.speed, color: pal.alt, size: 28, h: 130, team: actor.team, cosmetic: true, onHit: () => {}
          });
          later(delay, () => {
            world.fx?.({ type: key === "R" ? "ult" : "burst", x: c.x, y: c.y, r: P.radius, dur: 0.55, color });
            if (P.damage || key === "R") circleHit(c, P.radius, ultMult);
            if (P.benefit) benefit();
          });
          break;
        }
        case "C": {
          const half = (P.cone * Math.PI / 180) / 2;
          world.fx?.({ type: "slash", x: origin.x, y: origin.y, dur: 0.3, ang, color });
          world.fx?.({ type: "line", x: origin.x, y: origin.y, ang, len: P.range, w: P.range * Math.tan(half) * 1.2, dur: 0.3, color });
          later(P.delay, () => {
            for (const d of foesAlive()) {
              const dd = dist(d, origin);
              if (dd > P.range + (d.r || 60)) continue;
              let da = Math.atan2(d.y - origin.y, d.x - origin.x) - ang;
              while (da > Math.PI) da -= Math.PI * 2;
              while (da < -Math.PI) da += Math.PI * 2;
              if (Math.abs(da) <= half + 0.15) hit(d, ultMult);
            }
          });
          break;
        }
        case "S": {
          world.fx?.({ type: key === "R" ? "ult" : "circle", x: origin.x, y: origin.y, r: P.radius, dur: 0.6, color });
          world.fx?.({ type: "ring", x: origin.x, y: origin.y, r: P.radius * 0.8, dur: 0.5, color: pal.alt });
          later(P.delay, () => {
            if (P.damage || key === "R") circleHit({ x: st.pos.x, y: st.pos.y }, P.radius, ultMult);
            if (P.benefit) benefit();
          });
          break;
        }
        case "B": {
          world.fx?.({ type: key === "R" ? "ult" : "ring", x: origin.x, y: origin.y, r: Math.max(240, P.radius), dur: 0.7, color: pal.alt });
          later(P.delay, () => benefit(key === "R" ? 1.6 : 1));
          break;
        }
        case "D": {
          const dd = Math.min(P.range, Math.max(220, dist(origin, pt)));
          const from = { ...origin };
          st.pos.x += Math.cos(ang) * dd;
          st.pos.y += Math.sin(ang) * dd;
          try { if (typeof Mode !== "undefined" && Mode.clampToLane) st.pos = Mode.clampToLane(st.pos); } catch (e) {}
          world.fx?.({ type: "dash", x: from.x, y: from.y, x2: st.pos.x, y2: st.pos.y, dur: 0.4, color });
          world.fx?.({ type: "burst", x: st.pos.x, y: st.pos.y, r: P.radius, dur: 0.4, color: pal.alt });
          if (P.damage || key === "R") circleHit({ x: st.pos.x, y: st.pos.y }, P.radius, ultMult);
          if (P.benefit) benefit(0.7);
          break;
        }
        default: { // "T" targeted
          if (P.benefit && !P.damage) {
            let ally = null;
            try {
              const allies = (actor.allies ? actor.allies() : []).filter(u => u && u.alive && u !== st);
              allies.sort((a, b) => (a.hp / (a.maxHp || a.hp || 1)) - (b.hp / (b.maxHp || b.hp || 1)));
              ally = allies.find(u => dist(u.pos || u, origin) <= P.range + 350) || null;
            } catch (e) {}
            benefit(1, ally); break;
          }
          const foes = foesAlive().filter(d => dist(d, origin) <= P.range + 350);
          foes.sort((a, b) => dist(a, pt) - dist(b, pt));
          const target = (aim?.unit?.alive ? aim.unit : null) || foes[0];
          if (target && world.spawnProjectile) {
            spawnFxProjectile({
              x: origin.x, y: origin.y, target, speed: P.speed, color: pal.magic ? pal.alt : color, h: 115,
              size: key === "R" ? 40 : 28, team: actor.team,
              onHit: (d) => {
                hit(d, ultMult);
                world.fx?.({ type: "burst", x: d.x, y: d.y, r: key === "R" ? 260 : 150, dur: 0.4, color: pal.alt });
              }
            });
          } else if (target) {
            later(P.delay + dist(origin, target) / P.speed, () => hit(target, ultMult));
          } else {
            world.fx?.({ type: "line", x: origin.x, y: origin.y, ang, len: Math.min(P.range, 700), w: 70, dur: 0.3, color });
          }
          break;
        }
      }
      return true;
    }
  };
  kit.syncPosition();
  TX_KITS.add(kit);
  applyChampionModel(kit);
  return kit;
}

function creator(id) {
  return async (world, actor, progress) => {
    if (progress) progress(1);
    return makeKit(id, world, actor);
  };
}

// Bot brain supplement: cast abilities when a foe is in range, then let the
// game's thinkDefault handle movement / basic attacks (return false).
export function thinkBot(ai, bot) {
  try {
    if (!bot?.kit || bot.dead) return false;
    const foes = ai.enemiesOf ? ai.enemiesOf(bot).filter(u => u.alive && u.isChamp) : [];
    if (!foes.length) return false;
    foes.sort((a, b) => dist(a, bot.pos) - dist(b, bot.pos));
    const t = foes[0], d = dist(t, bot.pos);
    bot.aimPt = { x: t.x, y: t.y };
    const rng = i => { const P = spellParams(bot.kit.id, i); return P.range ? Math.min(P.range, 1600) : 550; };
    if (d < rng(3) && bot.ranks?.R && bot.kit.a.cdLeft("R") <= 0 && t.hp < (t.maxHp || 1) * 0.55) bot.kit.cast("R", t);
    else if (d < rng(0) && bot.ranks?.Q && bot.kit.a.cdLeft("Q") <= 0) bot.kit.cast("Q", t);
    else if (d < rng(2) && bot.ranks?.E && bot.kit.a.cdLeft("E") <= 0) bot.kit.cast("E", t);
    else if (bot.hp < (bot.s?.hp || 1) * 0.6 && bot.ranks?.W && bot.kit.a.cdLeft("W") <= 0) bot.kit.cast("W", t);
  } catch (e) { /* never break bot loop */ }
  return false;
}

export const __txTest = { spellParams, weaponFor, SLOT_DEFAULTS, championSlugVariants, championModelUrls, CHAMPION_SLUG_ALIASES, modelTargetHeight: MODEL_TARGET_HEIGHT, hideGroundDisc, normalizeModel, hideEnginePlayerToken, enforceModelWorldHeight, visibleModelBox, isDiscSize, rigSpec: { bodyScale: 0.72, bodyZ: 0, artOpacity: 0, artVisible: false, headRadius: 34, hairCapRadius: 48, hairRenderOrder: 8, luxHair: "#f0a500", staffShaftRadius: 16, staffShaftHeight: 350, staffScale: 1.15, weaponOffsetX: 52, weaponOffsetZ: 34, artRenderOrder: 2, bodyRenderOrder: 6, fxCoreRadius: 22, fxHaloRadius: 36, fxTrailLength: 180, hairFallWidth: 199.8, hairFallHeight: 272, hairFallOffsetZ: -72, hairStrandOffsetX: 76, hairStrandHeight: 220, staffParent: "body", staffVerticalDuringAnim: true, weaponHiddenOnDeath: true, fxBeamLifetime: 0.55, fxBeamMaxLength: 1200, fxBeamOuterMaxRadius: 20, fxBeamCoreMaxRadius: 8, fxBeamWidthDivisor: 6, fxBeamOuterOpacity: 0.38, fxBeamCoreOpacity: 0.75, fxBeamAdditive: true, fxBeamDepthTest: true }, get dataLoaded() { return !!SPELL_DATA; } };


// create<Id> for every generic champion (loadChampionKit requires it).
export const createAatrox = creator("Aatrox");
export const createAhri = creator("Ahri");
export const createAkali = creator("Akali");
export const createAkshan = creator("Akshan");
export const createAlistar = creator("Alistar");
export const createAmbessa = creator("Ambessa");
export const createAmumu = creator("Amumu");
export const createAnivia = creator("Anivia");
export const createAnnie = creator("Annie");
export const createAphelios = creator("Aphelios");
export const createAshe = creator("Ashe");
export const createAurelionSol = creator("AurelionSol");
export const createAurora = creator("Aurora");
export const createAzir = creator("Azir");
export const createBard = creator("Bard");
export const createBelveth = creator("Belveth");
export const createBlitzcrank = creator("Blitzcrank");
export const createBrand = creator("Brand");
export const createBraum = creator("Braum");
export const createBriar = creator("Briar");
export const createCaitlyn = creator("Caitlyn");
export const createCamille = creator("Camille");
export const createCassiopeia = creator("Cassiopeia");
export const createChogath = creator("Chogath");
export const createCorki = creator("Corki");
export const createDarius = creator("Darius");
export const createDiana = creator("Diana");
export const createDrMundo = creator("DrMundo");
export const createDraven = creator("Draven");
export const createEkko = creator("Ekko");
export const createElise = creator("Elise");
export const createEvelynn = creator("Evelynn");
export const createEzreal = creator("Ezreal");
export const createFiddlesticks = creator("Fiddlesticks");
export const createFiora = creator("Fiora");
export const createFizz = creator("Fizz");
export const createGalio = creator("Galio");
export const createGangplank = creator("Gangplank");
export const createGaren = creator("Garen");
export const createGnar = creator("Gnar");
export const createGragas = creator("Gragas");
export const createGraves = creator("Graves");
export const createGwen = creator("Gwen");
export const createHecarim = creator("Hecarim");
export const createHeimerdinger = creator("Heimerdinger");
export const createHwei = creator("Hwei");
export const createIllaoi = creator("Illaoi");
export const createIrelia = creator("Irelia");
export const createIvern = creator("Ivern");
export const createJanna = creator("Janna");
export const createJarvanIV = creator("JarvanIV");
export const createJax = creator("Jax");
export const createJayce = creator("Jayce");
export const createJhin = creator("Jhin");
export const createJinx = creator("Jinx");
export const createKaisa = creator("Kaisa");
export const createKalista = creator("Kalista");
export const createKarma = creator("Karma");
export const createKarthus = creator("Karthus");
export const createKassadin = creator("Kassadin");
export const createKatarina = creator("Katarina");
export const createKayle = creator("Kayle");
export const createKayn = creator("Kayn");
export const createKennen = creator("Kennen");
export const createKhazix = creator("Khazix");
export const createKindred = creator("Kindred");
export const createKled = creator("Kled");
export const createKogMaw = creator("KogMaw");
export const createKSante = creator("KSante");
export const createLeblanc = creator("Leblanc");
export const createLeeSin = creator("LeeSin");
export const createLeona = creator("Leona");
export const createLillia = creator("Lillia");
export const createLissandra = creator("Lissandra");
export const createLocke = creator("Locke");
export const createLucian = creator("Lucian");
export const createLulu = creator("Lulu");
export const createLux = creator("Lux");
export const createMalphite = creator("Malphite");
export const createMalzahar = creator("Malzahar");
export const createMaokai = creator("Maokai");
export const createMasterYi = creator("MasterYi");
export const createMel = creator("Mel");
export const createMilio = creator("Milio");
export const createMissFortune = creator("MissFortune");
export const createMonkeyKing = creator("MonkeyKing");
export const createMordekaiser = creator("Mordekaiser");
export const createMorgana = creator("Morgana");
export const createNaafiri = creator("Naafiri");
export const createNami = creator("Nami");
export const createNasus = creator("Nasus");
export const createNautilus = creator("Nautilus");
export const createNeeko = creator("Neeko");
export const createNidalee = creator("Nidalee");
export const createNilah = creator("Nilah");
export const createNocturne = creator("Nocturne");
export const createNunu = creator("Nunu");
export const createOlaf = creator("Olaf");
export const createOrianna = creator("Orianna");
export const createOrnn = creator("Ornn");
export const createPantheon = creator("Pantheon");
export const createPoppy = creator("Poppy");
export const createPyke = creator("Pyke");
export const createQiyana = creator("Qiyana");
export const createQuinn = creator("Quinn");
export const createRakan = creator("Rakan");
export const createRammus = creator("Rammus");
export const createRekSai = creator("RekSai");
export const createRell = creator("Rell");
export const createRenata = creator("Renata");
export const createRenekton = creator("Renekton");
export const createRengar = creator("Rengar");
export const createRiven = creator("Riven");
export const createRumble = creator("Rumble");
export const createRyze = creator("Ryze");
export const createSamira = creator("Samira");
export const createSejuani = creator("Sejuani");
export const createSenna = creator("Senna");
export const createSeraphine = creator("Seraphine");
export const createSett = creator("Sett");
export const createShaco = creator("Shaco");
export const createShen = creator("Shen");
export const createShyvana = creator("Shyvana");
export const createSinged = creator("Singed");
export const createSion = creator("Sion");
export const createSivir = creator("Sivir");
export const createSkarner = creator("Skarner");
export const createSmolder = creator("Smolder");
export const createSona = creator("Sona");
export const createSoraka = creator("Soraka");
export const createSwain = creator("Swain");
export const createSylas = creator("Sylas");
export const createSyndra = creator("Syndra");
export const createTahmKench = creator("TahmKench");
export const createTaliyah = creator("Taliyah");
export const createTalon = creator("Talon");
export const createTaric = creator("Taric");
export const createTeemo = creator("Teemo");
export const createThresh = creator("Thresh");
export const createTristana = creator("Tristana");
export const createTrundle = creator("Trundle");
export const createTryndamere = creator("Tryndamere");
export const createTwistedFate = creator("TwistedFate");
export const createTwitch = creator("Twitch");
export const createUdyr = creator("Udyr");
export const createUrgot = creator("Urgot");
export const createVarus = creator("Varus");
export const createVayne = creator("Vayne");
export const createVeigar = creator("Veigar");
export const createVelkoz = creator("Velkoz");
export const createVex = creator("Vex");
export const createVi = creator("Vi");
export const createViego = creator("Viego");
export const createViktor = creator("Viktor");
export const createVladimir = creator("Vladimir");
export const createVolibear = creator("Volibear");
export const createWarwick = creator("Warwick");
export const createXayah = creator("Xayah");
export const createXerath = creator("Xerath");
export const createXinZhao = creator("XinZhao");
export const createYorick = creator("Yorick");
export const createYunara = creator("Yunara");
export const createYuumi = creator("Yuumi");
export const createZaahen = creator("Zaahen");
export const createZac = creator("Zac");
export const createZeri = creator("Zeri");
export const createZiggs = creator("Ziggs");
export const createZilean = creator("Zilean");
export const createZoe = creator("Zoe");
export const createZyra = creator("Zyra");
