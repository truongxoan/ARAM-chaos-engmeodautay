/* ARAM TX overlay: rename helpers, Insert menu, keybinds, Ctrl+W mitigation,
   auto-dodge/combo/attack (inside this web game only), harder bots,
   extra playable champions, all-champion gallery, broken-image/effect guards.
   Loaded before the game loader; UI is attached to <html> so the loader's
   body replacement does not wipe it. */
(function () {
  "use strict";
  // v25 cache-break: drop stale service workers / ARAM caches once per
  // session (old kit.js was being served). No forced reload.
  try {
    if (!sessionStorage.getItem("aram-tx-sw-cleared-v25")) {
      sessionStorage.setItem("aram-tx-sw-cleared-v25", "1");
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistrations().then(function (rs) {
          rs.forEach(function (r) { r.unregister(); });
        }).catch(function () {});
      }
      if (window.caches && caches.keys) {
        caches.keys().then(function (ks) {
          ks.forEach(function (k) { if (/aram/i.test(k)) caches.delete(k); });
        }).catch(function () {});
      }
    }
  } catch (e) {}
  // All Data Dragon 15.24.1 champions except Yasuo/Yone/Zed (original 3D kits).
  var TX_CHAMPS = [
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
  // v2: fresh defaults — every function OFF until the user ticks it;
  // ticks are saved and reused next matches.
  var LS = "aram-tx-settings-v2";
  var defaults = {
    spaceCombo: false, mouseFollow: false, mapTheme: "default", autoDodge: false, autoCombo: false, autoAttack: false, farmLastHit: false, harderBots: false,
    binds: { Q: "KeyQ", W: "KeyW", E: "KeyE", R: "KeyR", D: "KeyD", F: "KeyF", attack: "KeyA", stop: "KeyS", shop: "KeyP" }
  };
  var cfg = JSON.parse(JSON.stringify(defaults));
  try {
    var saved = JSON.parse(localStorage.getItem(LS) || "null");
    if (saved) { Object.assign(cfg, saved); cfg.binds = Object.assign({}, defaults.binds, saved.binds || {}); }
  } catch (e) {}
  function save() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} }
  window.__ARAM_TX__ = { cfg: cfg, champions: TX_CHAMPS };

  function G(name) { try { return eval("typeof " + name + " !== 'undefined' ? " + name + " : undefined"); } catch (e) { return undefined; } }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  /* ---------- champion modules + broken mod-skin images + difficulty ---------- */
  var patchedData = false;
  function injectChampions() {
    var APP = window.APP;
    if (APP && APP.championModules && typeof APP.championModules === "object") {
      TX_CHAMPS.forEach(function (id) {
        if (!APP.championModules[id]) APP.championModules[id] = "aram-tx/kit-v25.js?v=25";
      });
    }
    var Data = G("Data");
    if (Data && Data.img && !patchedData) {
      patchedData = true;
      // Fix broken effects/images: modSkins for Soraka/Leblanc/LeeSin/Ashe/
      // MasterYi point at assets that are not in this build (404). Fall back
      // to real Data Dragon art for every champion without shipped assets.
      var shipped = { Yasuo: 1, Yone: 1, Zed: 1 };
      var dd = function () { return "https://ddragon.leagueoflegends.com/cdn/" + (Data.version || "15.24.1"); };
      Data.img.champ = function (id) {
        return shipped[id] && Data.modSkins[id] ? Data.modSkins[id].square : dd() + "/img/champion/" + id + ".png";
      };
      Data.img.portrait = function (id) {
        return shipped[id] && Data.modSkins[id] ? Data.modSkins[id].portrait : Data.img.champ(id);
      };
      Data.img.loading = function (id, n) {
        n = n || 0;
        return n === 0 && shipped[id] && Data.modSkins[id] ? Data.modSkins[id].loading
          : "https://ddragon.leagueoflegends.com/cdn/img/champion/loading/" + id + "_" + n + ".jpg";
      };
    }
    var GP = G("GamePolicy");
    if (GP && GP.settings && cfg.harderBots) GP.settings.defaultBotDifficulty = "insane";
    if (cfg.harderBots && window.Bots && Array.isArray(window.Bots.list)) {
      window.Bots.list.forEach(function (b) {
        if (b && !b._txDiff) {
          b._txDiff = true;
          b.D = { name: "ARAM TX", react: 0.07, aggr: 0.95, acc: 1, lead: 1, lh: 1, retreat: 0.14, useW: 1, useR: 1, useE: 1, eq: 1, stackQ: 1, dive: 0.8 };
        }
      });
    }
    // Guard broken effects: drop non-finite projectiles/fx instead of NaN meshes.
    var W = window.World;
    if (W && !W._txGuard) {
      W._txGuard = true;
      if (typeof W.spawnProjectile === "function") {
        var sp = W.spawnProjectile.bind(W);
        W.spawnProjectile = function (p) {
          if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return p;
          if (!p.target && (!Number.isFinite(p.vx) || !Number.isFinite(p.vy))) return p;
          return sp(p);
        };
      }
      if (typeof W.fx === "function") {
        var fx = W.fx.bind(W);
        W.fx = function (o) {
          if (o && (("x" in o && !Number.isFinite(o.x)) || ("y" in o && !Number.isFinite(o.y)))) return;
          return fx(o);
        };
      }
    }
  }
  setInterval(injectChampions, 50);
  injectChampions();


  /* ---------- map themes (original procedural, Runeforge-category inspired) ----------
     No Runeforge mod files/assets are downloaded or redistributed. Themes are
     original tint/lighting/weather layers over the game's own 3 map skins:
     base (Howling Abyss), bilgewater, bloom. Selecting a theme sets Mode.skin
     to its base map (applies next match / lobby) and applies the tint layer
     live in the current match. */
  var MAP_THEMES = {
    default:  { label: "Mặc định · Howling Abyss", map: "base", swatch: "linear-gradient(135deg,#7fd4ff,#16324a)" },
    rift:     { label: "Summoner's Rift xanh", map: "base", sky: 0x87c7e8, fog: 0x9fd3b8, fogD: 0.000030,
                hemiSky: 0xe8ffd8, hemiGround: 0x2e5d33, dir: 0xfff2cc, rim: 0x7fe0a0, lightMul: 1.08,
                ground: 0xbfe8b0, particle: 0xbfffc8, pSize: 18, pOpacity: 0.5, exposure: 1.05,
                vignette: "radial-gradient(ellipse at center, transparent 55%, rgba(20,80,35,.38) 100%)",
                swatch: "linear-gradient(135deg,#8fe388,#1d5c2e)" },
    spirit:   { label: "Spirit Blossom hồng", map: "bloom", sky: 0xf6c8e0, fog: 0xf2b8d8, fogD: 0.000036,
                hemiSky: 0xffe4f2, hemiGround: 0x6b3a5e, dir: 0xffe8f4, rim: 0xff9fd0, lightMul: 1.05,
                ground: 0xffd4e8, particle: 0xffb7dd, pSize: 26, pOpacity: 0.75, exposure: 1.06,
                vignette: "radial-gradient(ellipse at center, transparent 55%, rgba(150,40,110,.36) 100%)",
                swatch: "linear-gradient(135deg,#ffb7dd,#8e2a6b)" },
    winter:   { label: "Winter tuyết", map: "base", sky: 0xcfe8ff, fog: 0xdcefff, fogD: 0.000052,
                hemiSky: 0xffffff, hemiGround: 0x5a7ea6, dir: 0xf4fbff, rim: 0xa8dcff, lightMul: 1.12,
                ground: 0xeaf6ff, particle: 0xffffff, pSize: 24, pOpacity: 0.9, exposure: 1.08,
                vignette: "radial-gradient(ellipse at center, transparent 58%, rgba(140,190,235,.34) 100%)",
                swatch: "linear-gradient(135deg,#ffffff,#7fb6e8)" },
    night:    { label: "Night đêm sao", map: "base", sky: 0x050914, fog: 0x0a1230, fogD: 0.000058,
                hemiSky: 0x8fb4ff, hemiGround: 0x10182e, dir: 0xbdd4ff, rim: 0x5a7fff, lightMul: 0.72,
                ground: 0x8fa8d8, particle: 0xdceaff, pSize: 13, pOpacity: 0.85, exposure: 0.9,
                vignette: "radial-gradient(ellipse at center, transparent 48%, rgba(2,4,18,.62) 100%)",
                swatch: "linear-gradient(135deg,#24356e,#050914)" },
    harrowing:{ label: "Harrowing ma quái", map: "bilgewater", sky: 0x0b2422, fog: 0x14403a, fogD: 0.000072,
                hemiSky: 0x9fe8d8, hemiGround: 0x0e2a24, dir: 0xc8ffe8, rim: 0x2ee6a8, lightMul: 0.8,
                ground: 0x9fd8c8, particle: 0x7dffd8, pSize: 17, pOpacity: 0.7, exposure: 0.94,
                vignette: "radial-gradient(ellipse at center, transparent 50%, rgba(0,30,24,.6) 100%)",
                swatch: "linear-gradient(135deg,#2ee6a8,#06231e)" },
    beach:    { label: "Beach biển cát", map: "bilgewater", sky: 0x8fe8ff, fog: 0xbdf0e8, fogD: 0.000028,
                hemiSky: 0xfff6d8, hemiGround: 0x8a7a4a, dir: 0xfff0c0, rim: 0x4ad8e8, lightMul: 1.14,
                ground: 0xffe8b0, particle: 0xfff2b8, pSize: 15, pOpacity: 0.55, exposure: 1.09,
                vignette: "radial-gradient(ellipse at center, transparent 58%, rgba(0,120,150,.32) 100%)",
                swatch: "linear-gradient(135deg,#ffe8a0,#18b8d8)" },
    noxus:    { label: "Noxus đỏ đen", map: "base", sky: 0x1a0508, fog: 0x38100f, fogD: 0.000062,
                hemiSky: 0xffb0a0, hemiGround: 0x2a0a0a, dir: 0xffd0b8, rim: 0xff3a2a, lightMul: 0.86,
                ground: 0xd89a88, particle: 0xff7a3a, pSize: 16, pOpacity: 0.8, exposure: 0.96,
                vignette: "radial-gradient(ellipse at center, transparent 50%, rgba(40,0,0,.62) 100%)",
                swatch: "linear-gradient(135deg,#ff5a3a,#1a0508)" },
    anima:    { label: "Anima Squad neon", map: "bloom", sky: 0x1a0b33, fog: 0x33145e, fogD: 0.000045,
                hemiSky: 0xffc8f2, hemiGround: 0x24104a, dir: 0xffe0fa, rim: 0x2ee6ff, lightMul: 1.02,
                ground: 0xd8b8ff, particle: 0xff7ae0, pSize: 19, pOpacity: 0.85, exposure: 1.04,
                vignette: "radial-gradient(ellipse at center, transparent 54%, rgba(80,0,140,.48) 100%)",
                swatch: "linear-gradient(135deg,#ff7ae0,#2ee6ff)" }
  };
  if (!MAP_THEMES[cfg.mapTheme]) cfg.mapTheme = "default";
  var themeTintEl = null, themeBase = null, themeEngine = null;
  var groundOrig = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  function themeDef() { return MAP_THEMES[cfg.mapTheme] || MAP_THEMES.default; }
  function captureThemeBase(engine) {
    var scene = engine.scene;
    var lights = [];
    (scene.children || []).forEach(function (o) {
      if (o && o.isLight) lights.push({ o: o, color: o.color && o.color.getHex(), ground: o.groundColor && o.groundColor.getHex(), intensity: o.intensity });
    });
    themeBase = {
      bg: scene.background && scene.background.getHex ? scene.background.getHex() : null,
      fog: scene.fog && scene.fog.color ? scene.fog.color.getHex() : null,
      fogD: scene.fog ? scene.fog.density : null,
      lights: lights,
      exposure: engine.renderer ? engine.renderer.toneMappingExposure : null,
      weatherVisible: engine.groups && engine.groups.weather ? engine.groups.weather.visible : null,
      pColor: engine.weatherSystem ? engine.weatherSystem.material.color.getHex() : null,
      pSize: engine.weatherSystem ? engine.weatherSystem.material.size : null,
      pOpacity: engine.weatherSystem ? engine.weatherSystem.material.opacity : null
    };
    themeEngine = engine;
  }
  function tintGround(engine, hex) {
    if (!engine.groups || !groundOrig) return;
    ["map", "lane"].forEach(function (gname) {
      var grp = engine.groups[gname];
      if (!grp || !grp.traverse) return;
      grp.traverse(function (o) {
        var mats = o && o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        mats.forEach(function (m) {
          if (!m || !m.color || typeof m.color.setHex !== "function") return;
          if (!groundOrig.has(m)) groundOrig.set(m, m.color.getHex());
          var orig = groundOrig.get(m);
          if (hex == null) { m.color.setHex(orig); return; }
          var r = ((orig >> 16) & 255) * ((hex >> 16) & 255) / 255;
          var g = ((orig >> 8) & 255) * ((hex >> 8) & 255) / 255;
          var b = (orig & 255) * (hex & 255) / 255;
          m.color.setRGB(r / 255, g / 255, b / 255);
        });
      });
    });
  }
  function applyMapTheme() {
    var t = themeDef();
    // CSS vignette layer (pointer-events none, edges only).
    try {
      if (!themeTintEl && document.documentElement) {
        themeTintEl = document.createElement("div");
        themeTintEl.id = "aram-tx-map-tint";
        themeTintEl.style.cssText = "position:fixed;inset:0;z-index:5;pointer-events:none";
        document.documentElement.appendChild(themeTintEl);
      }
      if (themeTintEl) themeTintEl.style.background = t.vignette || "transparent";
    } catch (e) {}
    var W = window.World, engine = W && W.engine;
    if (!engine || !engine.scene) return;
    try {
      if (themeEngine !== engine || !themeBase) captureThemeBase(engine);
      var scene = engine.scene;
      if (cfg.mapTheme === "default") {
        if (themeBase.bg != null && scene.background && scene.background.setHex) scene.background.setHex(themeBase.bg);
        if (scene.fog && scene.fog.color && themeBase.fog != null) { scene.fog.color.setHex(themeBase.fog); if (themeBase.fogD != null) scene.fog.density = themeBase.fogD; }
        themeBase.lights.forEach(function (L) {
          if (L.color != null && L.o.color) L.o.color.setHex(L.color);
          if (L.ground != null && L.o.groundColor) L.o.groundColor.setHex(L.ground);
          if (L.intensity != null) L.o.intensity = L.intensity;
        });
        if (engine.renderer && themeBase.exposure != null) engine.renderer.toneMappingExposure = themeBase.exposure;
        if (engine.groups && engine.groups.weather && themeBase.weatherVisible != null) engine.groups.weather.visible = themeBase.weatherVisible;
        if (engine.weatherSystem) {
          if (themeBase.pColor != null) engine.weatherSystem.material.color.setHex(themeBase.pColor);
          if (themeBase.pSize != null) engine.weatherSystem.material.size = themeBase.pSize;
          if (themeBase.pOpacity != null) engine.weatherSystem.material.opacity = themeBase.pOpacity;
        }
        tintGround(engine, null);
        return;
      }
      if (scene.background && scene.background.setHex) scene.background.setHex(t.sky);
      else if (scene.background !== undefined) scene.background = null;
      if (scene.fog && scene.fog.color) { scene.fog.color.setHex(t.fog); scene.fog.density = t.fogD; }
      var lights = (scene.children || []).filter(function (o) { return o && o.isLight; });
      lights.forEach(function (o, i) {
        var base = themeBase.lights[i];
        if (o.isHemisphereLight) {
          if (o.color) o.color.setHex(t.hemiSky);
          if (o.groundColor) o.groundColor.setHex(t.hemiGround);
        } else if (o.color) {
          o.color.setHex(i >= 2 ? t.rim : t.dir);
        }
        if (base && base.intensity != null) o.intensity = base.intensity * (t.lightMul || 1);
      });
      if (engine.renderer && themeBase.exposure != null) engine.renderer.toneMappingExposure = themeBase.exposure * (t.exposure || 1);
      if (engine.groups && engine.groups.weather) engine.groups.weather.visible = true;
      if (engine.weatherSystem && engine.weatherSystem.material) {
        engine.weatherSystem.material.color.setHex(t.particle);
        engine.weatherSystem.material.size = t.pSize;
        engine.weatherSystem.material.opacity = t.pOpacity;
      }
      tintGround(engine, t.ground);
    } catch (e) { /* theme must never break the game */ }
  }
  function setMapTheme(id) {
    if (!MAP_THEMES[id]) id = "default";
    cfg.mapTheme = id; save();
    var Mode = G("Mode");
    // Base map skin applies in lobby / next match; tint layer applies live.
    try { if (Mode && Mode.setSkin) Mode.setSkin(MAP_THEMES[id].map); } catch (e) {}
    applyMapTheme();
    if (root) {
      root.querySelectorAll("[data-tx-theme]").forEach(function (b) {
        b.style.outline = b.dataset.txTheme === id ? "2px solid #ffd98a" : "1px solid #ffffff33";
      });
    }
  }
  window.__ARAM_TX__.mapThemes = MAP_THEMES;
  window.__ARAM_TX__.setMapTheme = setMapTheme;
  window.__ARAM_TX__.applyMapTheme = applyMapTheme;
  // Re-assert periodically: loadMap() overwrites sky/fog/particle color and
  // terrain materials arrive after the theme is chosen.
  setInterval(applyMapTheme, 900);


  /* ---------- local .glb model import (user's own file, browser-only) ----------
     Stored in IndexedDB on this device only; never uploaded or committed.
     Optional/default off: no file -> procedural rig/art fallback in kit-v25.js. */
  function idbOpen() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error("IndexedDB unavailable")); return; }
      var req = indexedDB.open("aram-tx-assets", 1);
      req.onupgradeneeded = function () { req.result.createObjectStore("files"); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbOp(mode, fn) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction("files", mode);
        var req = fn(tx.objectStore("files"));
        tx.oncomplete = function () { db.close(); resolve(req && req.result); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }
  window.__ARAM_TX__.idbPut = function (key, val) { return idbOp("readwrite", function (st) { return st.put(val, key); }); };
  window.__ARAM_TX__.idbGet = function (key) { return idbOp("readonly", function (st) { return st.get(key); }); };
  window.__ARAM_TX__.idbDelete = function (key) { return idbOp("readwrite", function (st) { return st.delete(key); }); };
  function currentChampId() {
    try { var Game = G("Game"); return (Game && Game.st && Game.st.champ && Game.st.champ.id) || "generic"; }
    catch (e) { return "generic"; }
  }
  window.__ARAM_TX__.currentChampId = currentChampId;

  /* ---------- Ctrl+W mitigation ---------- */
  // Normal tab: Ctrl+W is browser-reserved and usually never reaches the page.
  // Fullscreen + Keyboard Lock is the only web way to capture it.
  function lockKeys() {
    try {
      if (document.fullscreenElement && navigator.keyboard && navigator.keyboard.lock) {
        navigator.keyboard.lock(["KeyW", "KeyQ", "KeyR", "KeyT", "KeyN", "Tab", "Escape"]).catch(function () {});
      }
    } catch (e) {}
  }
  document.addEventListener("fullscreenchange", lockKeys);
  window.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.code === "KeyW") {
      e.preventDefault(); e.stopPropagation();
      var Game = G("Game");
      if (Game && Game.rankUp) Game.rankUp("W"); // delivered only in fullscreen lock
    }
  }, true);
  window.addEventListener("beforeunload", function (e) {
    var Game = G("Game");
    if (Game && Game.st && !Game.result) { e.preventDefault(); e.returnValue = ""; }
  });


  /* ---------- hold Space = master mode (opt-in tick) ----------
     While held: follow mouse + auto-dodge + auto-combo (spell range)
     + auto basic attack (attack range). Release/blur stops all. */
  // Game itself uses Space to center the camera (s38 bindKeys: Space ->
  // World.centerCamera). We do not stopPropagation, so camera centering
  // still works while held; we only preventDefault page scroll.
  var spaceHeld = false;
  window.__ARAM_TX__.spaceHeld = function () { return spaceHeld; };
  window.addEventListener("keydown", function (e) {
    if (e.code !== "Space" || capturing) return;
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable)) return;
    if (cfg.spaceCombo) { spaceHeld = true; e.preventDefault(); }
  }, true);
  window.addEventListener("keyup", function (e) {
    if (e.code === "Space") spaceHeld = false;
  }, true);
  window.addEventListener("blur", function () { spaceHeld = false; });
  document.addEventListener("visibilitychange", function () { if (document.hidden) spaceHeld = false; });

  /* ---------- mouse-follow movement state ---------- */
  var lastMouseFollow = -1000, lastMouseTarget = null, rightOverrideUntil = 0, dodgeUntil = 0;
  window.__ARAM_TX__.mouseFollowState = function () {
    return { lastMouseTarget: lastMouseTarget, rightOverrideUntil: rightOverrideUntil, dodgeUntil: dodgeUntil };
  };
  // A manual right-click order temporarily overrides mouse-follow.
  window.addEventListener("mousedown", function (e) {
    if (e.button === 2 && !e.__txSynthetic) rightOverrideUntil = performance.now() + 600;
  }, true);

  /* ---------- right-mouse fix ---------- */
  // Root cause in game code: commandAt (move/attack order, button===2) is
  // bound with mousedown ONLY on the WebGL canvas, and contextmenu is only
  // suppressed on canvas/#game. HUD layers above the canvas (floatbars are
  // pointer-events:none, but ability bar / inventory / topbar / sidebar /
  // shop / this menu are not) swallow right-clicks: no order is issued and
  // outside #game the browser context menu can appear. Fix: suppress
  // contextmenu everywhere except text fields, and forward right-clicks
  // that land on non-interactive overlays to the canvas as mousedown
  // button 2 so the game's own commandAt handles the order.
  window.addEventListener("contextmenu", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) return;
    e.preventDefault();
  }, true);
  window.addEventListener("mousedown", function (e) {
    if (e.button !== 2 || e.__txSynthetic) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("button,input,select,textarea,a,label,dialog,#aram-tx-menu,#options,#shop,#chat,#augments,#aug-slot-pick,.abilitybar,.inventory,.topbar,.sidebar")) return;
    var W = window.World;
    var cv = (W && W.cv) || document.querySelector("#webgl-viewport canvas") || document.querySelector("#game canvas");
    if (!cv || t === cv) return; // canvas right-click: game handles it
    var Game = G("Game");
    if (!Game || !Game.st) return; // only forward during a match
    e.preventDefault(); e.stopPropagation();
    var ev = new MouseEvent("mousedown", {
      button: 2, buttons: 2, clientX: e.clientX, clientY: e.clientY,
      bubbles: true, cancelable: true, view: window
    });
    ev.__txSynthetic = true;
    cv.dispatchEvent(ev);
  }, true);

  /* ---------- keybind translation ---------- */
  // Game listens for physical codes (KeyQ...). Translate the user's bound
  // code into the game's default code by re-dispatching a synthetic event.
  var actionToGameCode = { Q: "KeyQ", W: "KeyW", E: "KeyE", R: "KeyR", D: "KeyD", F: "KeyF", attack: "KeyA", stop: "KeyS", shop: "KeyP" };
  var capturing = null;
  window.addEventListener("keydown", function (e) {
    if (e.__txSynthetic) return;
    if (capturing) return; // menu capture handler below
    if (e.code === "Insert") { e.preventDefault(); toggleMenu(); return; }
    var tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable)) return;
    for (var action in cfg.binds) {
      if (cfg.binds[action] === e.code && actionToGameCode[action] !== e.code) {
        e.preventDefault(); e.stopPropagation();
        var ev = new KeyboardEvent("keydown", {
          code: actionToGameCode[action], key: actionToGameCode[action].replace("Key", "").toLowerCase(),
          bubbles: true, cancelable: true, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey
        });
        ev.__txSynthetic = true;
        window.dispatchEvent(ev);
        return;
      }
    }
    // If a default game key was rebound away, swallow the original.
    for (var a2 in cfg.binds) {
      if (actionToGameCode[a2] === e.code && cfg.binds[a2] !== e.code && !e.ctrlKey && !e.metaKey) {
        e.preventDefault(); e.stopPropagation(); return;
      }
    }
  }, true);

  /* Spell ranges for combo gating (factual parameters, same file kit uses). */
  var SPELL_RANGES = null;
  try {
    fetch("aram-tx/spell-data.json?v=25").then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.champs) SPELL_RANGES = j.champs; }).catch(function () {});
  } catch (e) {}
  function spellRangeFor(champId, idx) {
    var row = SPELL_RANGES && SPELL_RANGES[champId] && SPELL_RANGES[champId][idx];
    if (Array.isArray(row)) return Math.max(row[1] || 0, row[2] || 0, (row[0] === "S" || row[0] === "B") ? 450 : 0);
    return [950, 700, 800, 1000][idx] || 800;
  }

  /* ---------- auto features (real game state) ---------- */
  function enemies() {
    var out = [];
    if (window.Bots && Array.isArray(window.Bots.list)) {
      window.Bots.list.forEach(function (b) { if (b && b.alive && b.team === "chaos") out.push(b); });
    }
    var Lane = window.Lane;
    if (Lane && Array.isArray(Lane.list)) {
      Lane.list.forEach(function (m) { if (m && m.alive && m.team === "chaos") out.push(m); });
    }
    return out;
  }
  function nearestEnemy(maxD, champsOnly) {
    var Game = G("Game"); if (!Game || !Game.st) return null;
    var best = null, bd = maxD;
    enemies().forEach(function (u) {
      if (champsOnly && !u.isChamp) return;
      var d = dist(u, Game.st.pos);
      if (d < bd) { bd = d; best = u; }
    });
    return best;
  }
  var lastCombo = 0, lastDodge = 0;
  var lastFarmAttackMs = 0;
  function basicDamageEstimate() {
    var Game = G("Game"), s = (Game && Game.s) || {};
    var ad = s.ad || ((s.baseAD || 0) + (s.bonusAD || 0)) || 60;
    var critChance = Math.max(0, Math.min(100, s.crit || s.critChance || 0)) / 100;
    var critMult = s.critDamage || 1.75;
    // Conservative crit-average, discounted for unknown minion armour.
    return ad * (1 + critChance * Math.max(0, critMult - 1) * 0.5) * 0.9;
  }
  function isLastHittableMinion(u, range) {
    var Game = G("Game"); if (!Game || !Game.st || !u || !u.alive || u.isChamp) return false;
    return dist(u, Game.st.pos) <= range + (u.r || 60) + 20 && (u.hp || 0) <= basicDamageEstimate();
  }
  function nearestLastHitMinion(range) {
    var best = null, bd = Infinity;
    enemies().forEach(function (u) {
      if (!isLastHittableMinion(u, range)) return;
      var d = dist(u, G("Game").st.pos);
      if (d < bd) { bd = d; best = u; }
    });
    return best;
  }
  if (window.__ARAM_TX__) {
    window.__ARAM_TX__.basicDamageEstimate = basicDamageEstimate;
    window.__ARAM_TX__.isLastHittableMinion = isLastHittableMinion;
  }
  function autoTick() {
    var Game = G("Game"), W = window.World;
    if (!Game || !Game.st || !W || Game.st.dead || Game.result) return;
    var st = Game.st;
    var nowMs = performance.now();
    var spaceActive = !!(cfg.spaceCombo && spaceHeld);
    try {
      if ((cfg.autoDodge || spaceActive) && Array.isArray(W.projectiles) && performance.now() - lastDodge > 350) {
        for (var i = 0; i < W.projectiles.length; i++) {
          var p = W.projectiles[i];
          if (!p || p.team !== "chaos" || p.target || !Number.isFinite(p.vx)) continue;
          var dx = st.pos.x - p.x, dy = st.pos.y - p.y;
          var along = dx * p.vx + dy * p.vy;
          var perp = Math.abs(dx * p.vy - dy * p.vx);
          if (along > 40 && along < 520 && perp < 95) {
            var side = (dx * p.vy - dy * p.vx) >= 0 ? 1 : -1;
            var tx = st.pos.x + (-p.vy) * side * 340, ty = st.pos.y + (p.vx) * side * 340;
            if (W.issueOrder) W.issueOrder({ x: tx, y: ty }, null, { feedback: false });
            lastDodge = performance.now();
            dodgeUntil = lastDodge + 450; // dodge order wins over mouse-follow
            break;
          }
        }
      }
      if ((cfg.autoCombo || spaceActive) && performance.now() - lastCombo > 220) {
        var t = nearestEnemy(1600, true);
        if (t) {
          var order = ["Q", "W", "E", "R"];
          var champId = (st.champ && st.champ.id) || "";
          for (var j = 0; j < order.length; j++) {
            var k = order[j];
            if (dist(t, st.pos) > spellRangeFor(champId, j) + (t.r || 60)) continue;
            if (st.ranks && st.ranks[k] > 0 && Game.cdLeft && Game.cdLeft(k) <= 0) {
              if (k === "R" && t.hp > (t.maxHp || 1) * 0.6) continue;
              W.cast(k, { x: t.x, y: t.y, unit: t });
              lastCombo = performance.now();
              break;
            }
          }
        }
      }
      if (cfg.autoAttack || spaceActive || cfg.farmLastHit) {
        var range = (Game.s && Game.s.range) || 125;
        var as = (Game.s && Game.s.as) || 1;
        var attackReady = Game.time >= (st.lastAttack || 0) + 1 / as && nowMs - lastFarmAttackMs >= 1000 / as;
        var champ = (cfg.autoAttack || spaceActive) ? nearestEnemy(range + 420, true) : null;
        if (champ && dist(champ, st.pos) <= range + (champ.r || 60) + 20) {
          // Enemy champion in attack range always wins over farming.
          if (attackReady && W.autoAttack) { W.autoAttack(champ); lastFarmAttackMs = nowMs; }
        } else if (cfg.farmLastHit) {
          // Hold healthy minions: only swing when one basic should kill.
          var minion = nearestLastHitMinion(range);
          if (minion && attackReady && W.autoAttack) { W.autoAttack(minion); lastFarmAttackMs = nowMs; }
        } else if (cfg.autoAttack || spaceActive) {
          var u = champ || nearestEnemy(range + 420, false);
          if (u && !spaceActive && !cfg.mouseFollow && W.issueOrder && st.target !== u) {
            W.issueOrder({ x: u.x, y: u.y }, u, { feedback: false });
          }
        }
      }
      /* Di chuyển theo chuột: player walks toward the cursor ground point.
         Mouse world coords come from the game itself: World.pointerGround
         (raycastGround in World.update) mirrored into World.mouse.x/y,
         with World.mouse.sx/sy the screen position. */
      if ((cfg.mouseFollow || spaceActive) && W.issueOrder && nowMs - lastMouseFollow >= 150 &&
          nowMs > rightOverrideUntil && nowMs > dodgeUntil &&
          W.pointerInWindow !== false &&
          !(root && root.style.display !== "none")) {
        var ae = document.activeElement;
        var aeTag = (ae && ae.tagName) || "";
        var typing = aeTag === "INPUT" || aeTag === "TEXTAREA" || aeTag === "SELECT" || (ae && ae.isContentEditable);
        var panelOpen = false;
        ["Shop", "Options", "Chat", "Augments"].forEach(function (name) {
          try { var o = G(name); if (o && o.isOpen && o.isOpen()) panelOpen = true; } catch (e2) {}
        });
        var mp = W.pointerGround || W.mouse;
        if (!typing && !panelOpen && mp && Number.isFinite(mp.x) && Number.isFinite(mp.y) &&
            W.mouse && (W.mouse.sx || W.mouse.sy)) {
          var mDist = dist(mp, st.pos);
          var changed = !lastMouseTarget || dist(mp, lastMouseTarget) > 45;
          if (mDist > 120 && changed) {
            if (W.issueOrder({ x: mp.x, y: mp.y }, null, { feedback: false })) {
              lastMouseFollow = nowMs;
              lastMouseTarget = { x: mp.x, y: mp.y };
            }
          }
        }
      }
    } catch (e) { /* never break the game loop */ }
  }
  setInterval(autoTick, 90);

  /* ---------- Insert menu UI ---------- */
  var root = null;
  function el(tag, css, html) {
    var n = document.createElement(tag);
    if (css) n.style.cssText = css;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function toggleRow(label, key) {
    var row = el("label", "display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid #ffffff22;cursor:pointer");
    row.appendChild(el("span", "", label));
    var cb = el("input"); cb.type = "checkbox"; cb.checked = !!cfg[key];
    cb.addEventListener("change", function () { cfg[key] = cb.checked; save(); injectChampions(); });
    row.appendChild(cb);
    return row;
  }
  function bindRow(action, label) {
    var row = el("div", "display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #ffffff18");
    row.appendChild(el("span", "", label));
    var btn = el("button", "background:#1d2b3a;color:#ffd98a;border:1px solid #c8a24a;border-radius:6px;padding:4px 10px;min-width:92px;cursor:pointer", cfg.binds[action]);
    btn.addEventListener("click", function () {
      btn.textContent = "Bấm phím…"; capturing = action;
      var handler = function (e) {
        e.preventDefault(); e.stopPropagation();
        if (e.code !== "Escape") { cfg.binds[action] = e.code; save(); }
        btn.textContent = cfg.binds[action];
        capturing = null;
        window.removeEventListener("keydown", handler, true);
      };
      window.addEventListener("keydown", handler, true);
    });
    row.appendChild(btn);
    return row;
  }
  function buildMenu() {
    root = el("div",
      "position:fixed;top:14px;right:14px;z-index:2147483000;width:330px;max-height:92vh;overflow:auto;" +
      "background:rgba(8,17,27,.96);color:#f1dfc8;border:1px solid #c8a24a;border-radius:12px;padding:14px;" +
      "font:14px system-ui,sans-serif;box-shadow:0 10px 40px #000c;display:none");
    root.id = "aram-tx-menu";
    root.appendChild(el("div", "display:flex;gap:10px;align-items:center;margin-bottom:6px",
      '<img src="aram-tx/icon-120.png" width="44" height="44" style="border-radius:9px"><div><b style="font-size:19px;color:#ffd98a">ARAM TX</b><div style="opacity:.75;font-size:12px">Menu ẩn/hiện: Insert</div></div>'));
    root.appendChild(toggleRow("Giữ Space (Master): theo chuột + né + combo + đánh", "spaceCombo"));
    root.appendChild(toggleRow("Di chuyển theo chuột", "mouseFollow"));
    root.appendChild(el("div", "font-size:12px;opacity:.8;line-height:1.45;padding:2px 0 6px",
      "Tích: nhân vật tự đi theo con trỏ chuột. Chuột phải ra lệnh tay sẽ tạm ghi đè, né chiêu tự động được ưu tiên. Tích được lưu cho trận sau."));
    root.appendChild(toggleRow("Tự né chiêu (đạn địch)", "autoDodge"));
    root.appendChild(toggleRow("Tự combo Q/W/E/R", "autoCombo"));
    root.appendChild(toggleRow("Tự động đánh", "autoAttack"));
    root.appendChild(toggleRow("Farm last-hit lính", "farmLastHit"));
    root.appendChild(toggleRow("Bot khó hơn (Địa ngục+)", "harderBots"));
    root.appendChild(el("h4", "margin:14px 0 4px;color:#ffd98a", "Theme bản đồ"));
    var themeGrid = el("div", "display:grid;grid-template-columns:1fr 1fr;gap:6px");
    Object.keys(MAP_THEMES).forEach(function (id) {
      var t = MAP_THEMES[id];
      var b = el("button",
        "display:flex;align-items:center;gap:7px;background:#1d2b3a;color:#f1dfc8;border:0;border-radius:8px;" +
        "padding:7px 8px;cursor:pointer;text-align:left;font-size:12.5px;line-height:1.25",
        '<span style="flex:0 0 22px;width:22px;height:22px;border-radius:6px;background:' + t.swatch + '"></span><span>' + t.label + "</span>");
      b.dataset.txTheme = id;
      b.style.outline = cfg.mapTheme === id ? "2px solid #ffd98a" : "1px solid #ffffff33";
      b.addEventListener("click", function () { setMapTheme(id); });
      themeGrid.appendChild(b);
    });
    root.appendChild(themeGrid);
    root.appendChild(el("div", "font-size:12px;opacity:.8;line-height:1.45;padding:5px 0 2px",
      "Theme màu/ánh sáng/hạt áp dụng ngay trong trận; map gốc (Howling Abyss/Bilgewater/Bloom) áp dụng từ trận sau. Lựa chọn được lưu lại."));
    var fsBtn = el("button", "width:100%;margin:10px 0;background:#7a2d12;color:#fff;border:1px solid #ffb37a;border-radius:8px;padding:9px;cursor:pointer",
      "Toàn màn hình + khóa Ctrl+W");
    fsBtn.addEventListener("click", function () {
      var p = document.documentElement.requestFullscreen
        ? document.documentElement.requestFullscreen({ navigationUI: "hide", keyboardLock: "browser" }).catch(function () {
            return document.documentElement.requestFullscreen();
          })
        : Promise.resolve();
      Promise.resolve(p).then(lockKeys);
    });
    root.appendChild(fsBtn);
    root.appendChild(el("div", "font-size:12px;opacity:.8;line-height:1.45",
      "Ctrl+W: tab thường trình duyệt giữ phím này, web không chặn được. Bấm nút trên để vào toàn màn hình + Keyboard Lock thì Ctrl+W sẽ nâng chiêu W thay vì đóng tab."));
    root.appendChild(el("h4", "margin:14px 0 4px;color:#ffd98a", "Model local (.glb)"));
    root.appendChild(el("div", "font-size:12px;opacity:.8;line-height:1.45",
      "Chọn file .glb từ máy của anh cho tướng hiện tại (chưa vào trận thì áp cho tướng generic). File chỉ lưu trong trình duyệt này (IndexedDB), không tải lên đâu cả. Không có file hoặc file lỗi thì game dùng rig/ảnh thủ tục như cũ."));
    var glbStatus = el("div", "font-size:12px;color:#ffd98a;padding:5px 0 2px", "");
    var glbInput = el("input", "width:100%;margin:6px 0;color:#f1dfc8");
    glbInput.type = "file"; glbInput.accept = ".glb,model/gltf-binary";
    glbInput.addEventListener("change", function () {
      var f = glbInput.files && glbInput.files[0];
      if (!f) return;
      var champId = currentChampId();
      glbStatus.textContent = "Đang lưu " + f.name + " cho " + champId + "…";
      f.arrayBuffer().then(function (buf) {
        return window.__ARAM_TX__.idbPut("glb:" + champId, { name: f.name, buf: buf, at: Date.now() });
      }).then(function () {
        glbStatus.textContent = "Đã lưu model local cho " + champId + ". Đang áp dụng (cần mạng lần đầu để tải GLTFLoader; offline thì áp ở lần mở sau khi có loader).";
        window.dispatchEvent(new CustomEvent("aram-tx-glb", { detail: { champId: champId } }));
      }).catch(function (e) {
        glbStatus.textContent = "Không lưu được file: " + (e && e.message || e);
      });
    });
    root.appendChild(glbInput);
    var glbRemove = el("button", "width:100%;background:#1d2b3a;color:#ffd98a;border:1px solid #c8a24a;border-radius:8px;padding:7px;cursor:pointer",
      "Xóa model local (về rig thủ tục)");
    glbRemove.addEventListener("click", function () {
      var champId = currentChampId();
      Promise.all([window.__ARAM_TX__.idbDelete("glb:" + champId), window.__ARAM_TX__.idbDelete("glb:generic")])
        .then(function () {
          glbStatus.textContent = "Đã xóa model local.";
          window.dispatchEvent(new CustomEvent("aram-tx-glb-remove", { detail: { champId: champId } }));
        }).catch(function () {});
    });
    root.appendChild(glbRemove);
    root.appendChild(glbStatus);
    root.appendChild(el("h4", "margin:14px 0 4px;color:#ffd98a", "Cài đặt phím"));
    [["Q", "Chiêu Q"], ["W", "Chiêu W"], ["E", "Chiêu E"], ["R", "Chiêu R"],
     ["D", "Phép bổ trợ D"], ["F", "Phép bổ trợ F"], ["attack", "Đánh thường (A)"],
     ["stop", "Đứng yên (S)"], ["shop", "Cửa hàng (P)"]
    ].forEach(function (pair) { root.appendChild(bindRow(pair[0], pair[1])); });
    root.appendChild(el("h4", "margin:14px 0 4px;color:#ffd98a", "Tất cả tướng chơi được (" + (TX_CHAMPS.length + 3) + ")"));
    root.appendChild(el("div", "font-size:12.5px;line-height:1.5;opacity:.92",
      "Toàn bộ " + (TX_CHAMPS.length + 3) + " tướng Liên Minh chọn được ở màn hình chọn tướng. Yasuo/Yone/Zed có model 3D gốc của game; các tướng còn lại dùng ảnh thật Liên Minh, chỉ số và dữ liệu chiêu thật, hiệu ứng chiêu generic (không phải model/animation gốc 1-1)."));
    var galBtn = el("button", "width:100%;margin-top:10px;background:#1d2b3a;color:#ffd98a;border:1px solid #c8a24a;border-radius:8px;padding:9px;cursor:pointer",
      "Xem tất cả tướng Liên Minh");
    var gal = el("div", "display:none;margin-top:10px");
    galBtn.addEventListener("click", function () {
      if (gal.style.display !== "none") { gal.style.display = "none"; return; }
      gal.style.display = "block";
      if (gal.dataset.loaded) return;
      gal.textContent = "Đang tải danh sách tướng…";
      fetch("https://ddragon.leagueoflegends.com/api/versions.json")
        .then(function (r) { return r.json(); })
        .then(function (v) {
          var ver = v[0];
          return fetch("https://ddragon.leagueoflegends.com/cdn/" + ver + "/data/vi_VN/champion.json")
            .then(function (r) { return r.json(); })
            .then(function (j) { return { ver: ver, data: j.data }; });
        })
        .then(function (res) {
          var ids = Object.keys(res.data).sort();
          gal.dataset.loaded = "1";
          gal.innerHTML = "<div style='font-size:12px;opacity:.8;margin-bottom:6px'>" + ids.length + " tướng (Data Dragon " + res.ver + "). Tướng có dấu ★ chơi được trong ARAM TX.</div>";
          var grid = el("div", "display:grid;grid-template-columns:repeat(5,1fr);gap:6px");
          ids.forEach(function (id) {
            var playable = TX_CHAMPS.indexOf(id) >= 0 || ["Yasuo", "Yone", "Zed"].indexOf(id) >= 0;
            var cell = el("div", "text-align:center;font-size:10px;line-height:1.2",
              '<img loading="lazy" width="48" height="48" style="border-radius:7px;border:1px solid ' + (playable ? "#ffd98a" : "#ffffff33") + '" src="https://ddragon.leagueoflegends.com/cdn/' + res.ver + '/img/champion/' + id + '.png"><div>' + (playable ? "★ " : "") + res.data[id].name + "</div>");
            grid.appendChild(cell);
          });
          gal.appendChild(grid);
        })
        .catch(function () { gal.textContent = "Không tải được danh sách tướng (mạng)."; });
    });
    root.appendChild(galBtn);
    root.appendChild(gal);
    document.documentElement.appendChild(root);
  }
  function toggleMenu() {
    if (!root) buildMenu();
    root.style.display = root.style.display === "none" ? "block" : "none";
  }
  window.__ARAM_TX__.toggleMenu = toggleMenu;

  /* ---------- rebrand in-game menu (bundle HTML still says TENKA) ---------- */
  function rebrand(rootNode) {
    document.title = "ARAM TX";
    var walker = document.createTreeWalker(rootNode || document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (root && root.contains(node)) continue;
      var t = node.nodeValue;
      if (!t) continue;
      // Lobby pill hard-coded "3 tướng" in bundle HTML; select has 173.
      if (/\b(3|172)\s*tướng\b/.test(t) || /\b172\/172\b/.test(t)) {
        node.nodeValue = t.replace(/\b172\/172\b/g, "173/173").replace(/\b(3|172)(\s*tướng)\b/g, "173$2");
        continue;
      }
      if (!/tenka|aram solo/i.test(t)) continue;
      node.nodeValue = t
        .replace(/TENKA\s*\/\s*ARAM SOLO/gi, "ARAM TX")
        .replace(/Tenka Aram solo/gi, "ARAM TX")
        .replace(/TENKA/g, "ARAM")
        .replace(/ARAM SOLO/g, "TX")
        .replace(/Tenka/g, "ARAM TX");
    }
  }
  var rebrandTimer = setInterval(function () { if (document.body) rebrand(); }, 800);
  setTimeout(function () { clearInterval(rebrandTimer); }, 120000);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", buildMenu);
  else buildMenu();
})();
