/* YamTyping. Classic scripts so the page opens from a file, no server required. */
(function () {
  YAM_I18N.init();
  const LEVELS = YAM.levels;
  const WORLDS = YAM.worlds;
  const MOUSE = YAM.mouseLevels;
  const MOUSE_WORLD = YAM.mouseWorld;
  const STORAGE = "yamtyping-progress";
  const SOUND_KEY = "yamtyping-sound";
  const THEME_KEY = "yamtyping-theme";

  const FINGERS = {
    lp: "left pinky",
    lr: "left ring",
    lm: "left middle",
    li: "left index",
    ri: "right index",
    rm: "right middle",
    rr: "right ring",
    rp: "right pinky",
    th: "thumb",
  };

  const LEFT_CODES = new Set([
    "Backquote", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5",
    "KeyQ", "KeyW", "KeyE", "KeyR", "KeyT",
    "KeyA", "KeyS", "KeyD", "KeyF", "KeyG",
    "KeyZ", "KeyX", "KeyC", "KeyV", "KeyB",
  ]);

  const KEY_FINGER = {};

  const ui = {
    view: "map",
    track: "keys",
    levelId: 1,
    phase: "intro",
    resumePhase: "typing",
    index: 0,
    correct: 0,
    errors: 0,
    streak: 0,
    bestStreak: 0,
    misses: {},
    spotMisses: 0,
    elapsed: 0,
    runningSince: null,
    started: false,
    coachOverride: null,
    confirmReset: false,
    result: null,
  };

  let progress = loadProgress();
  let soundOn = localStorage.getItem(SOUND_KEY) !== "0";
  let themeChoice = readThemeChoice();
  let audioCtx = null;
  let moodTimer = 0;
  let capsOn = false;
  let drag = null;
  let dblTimer = 0;
  let lastClickAt = 0;

  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE) || "{}");
      const max = LEVELS.length;
      const mouseMax = MOUSE.length;
      let unlocked = Number(raw.unlocked) || 1;
      if (unlocked < 1) unlocked = 1;
      if (unlocked > max) unlocked = max;
      let mouseUnlocked = Number(raw.mouseUnlocked) || 1;
      if (mouseUnlocked < 1) mouseUnlocked = 1;
      if (mouseUnlocked > mouseMax) mouseUnlocked = mouseMax;
      return {
        unlocked: unlocked,
        mouseUnlocked: mouseUnlocked,
        stars: raw.stars && typeof raw.stars === "object" ? raw.stars : {},
        best: raw.best && typeof raw.best === "object" ? raw.best : {},
      };
    } catch (err) {
      return { unlocked: 1, mouseUnlocked: 1, stars: {}, best: {} };
    }
  }

  function saveProgress() {
    localStorage.setItem(STORAGE, JSON.stringify(progress));
  }

  function esc(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function t(key, vars) {
    return YAM_I18N.t(key, vars);
  }

  function Ltitle(level) {
    return t((level.track === "mouse" ? "mouse." : "level.") + level.id + ".title");
  }
  function Lintro(level) {
    return t((level.track === "mouse" ? "mouse." : "level.") + level.id + ".intro");
  }
  function Lcoach(level) {
    return t((level.track === "mouse" ? "mouse." : "level.") + level.id + ".coach");
  }
  function Wtitle(world) { return t("world." + world.id + ".title"); }
  function Wblurb(world) { return t("world." + world.id + ".blurb"); }
  function Wdiff(world) { return t("world." + world.id + ".difficulty"); }
  function fingerName(id) { return t("finger." + (id || "unknown")); }

  function localeSelect() {
    const options = YAM_I18N.list().map(function (pack) {
      return '<option value="' + esc(pack.id) + '"' +
        (pack.id === YAM_I18N.locale() ? " selected" : "") + ">" +
        esc(pack.native) + "</option>";
    }).join("");
    return '<label class="lang-switch"><span class="sr-only">' + esc(t("lang.label")) + "</span>" +
      '<select id="lang" aria-label="' + esc(t("lang.label")) + '">' + options + "</select></label>";
  }

  function cornerTools(before) {
    return '<div class="top-actions">' + (before || "") + soundButton() + themeSwitch() + localeSelect() + "</div>";
  }

  function applyLocaleChrome() {
    const pack = YAM_I18N.pack();
    document.documentElement.lang = (pack && pack.htmlLang) || "en";
    document.documentElement.dataset.locale = YAM_I18N.locale();
    const mark = String(t("key.spaceMark")).replaceAll('"', "");
    document.documentElement.style.setProperty("--space-label", '"' + mark + '"');
  }

  function levelById(id) {
    return LEVELS.find(function (level) { return level.id === id; });
  }

  function mouseById(id) {
    return MOUSE.find(function (level) { return level.id === id; });
  }

  function starId(level) {
    return level.track === "mouse" ? "m" + level.id : String(level.id);
  }

  function stepTotal(level) {
    if (!level) return 1;
    if (level.track === "mouse") return (level.asks || level.spots).length;
    return level.text.length;
  }

  function currentLevel() {
    if (ui.track === "mouse") return mouseById(ui.levelId);
    return levelById(ui.levelId);
  }

  function worldFor(level) {
    if (level && level.track === "mouse") return MOUSE_WORLD;
    return WORLDS.find(function (world) { return world.levels.indexOf(level.id) !== -1; });
  }

  function totalStars() {
    function sum(levels) {
      return levels.reduce(function (total, level) {
        return total + (Number(progress.stars[starId(level)]) || 0);
      }, 0);
    }
    return sum(LEVELS) + sum(MOUSE);
  }

  function everyStar(levels) {
    return levels.every(function (level) { return (progress.stars[starId(level)] || 0) >= 3; });
  }

  function continueId() {
    const playable = LEVELS.filter(function (level) { return level.id <= progress.unlocked; });
    const fresh = playable.find(function (level) { return !(progress.stars[level.id] > 0); });
    if (fresh) return fresh.id;
    const notPerfect = playable.find(function (level) { return (progress.stars[level.id] || 0) < 3; });
    if (notPerfect) return notPerfect.id;
    return playable[playable.length - 1].id;
  }

  function continueLabel() {
    if (!progress.stars[1] && progress.unlocked === 1) return t("map.start");
    if (LEVELS.every(function (level) { return (progress.stars[level.id] || 0) >= 3; })) {
      return t("map.practice");
    }
    if (LEVELS.every(function (level) { return (progress.stars[level.id] || 0) >= 1; })) {
      return t("map.polish");
    }
    return t("map.continue", { title: Ltitle(levelById(continueId())) });
  }

  function mouseContinueId() {
    const playable = MOUSE.filter(function (level) { return level.id <= progress.mouseUnlocked; });
    const fresh = playable.find(function (level) { return !(progress.stars[starId(level)] > 0); });
    if (fresh) return fresh.id;
    const notPerfect = playable.find(function (level) { return (progress.stars[starId(level)] || 0) < 3; });
    if (notPerfect) return notPerfect.id;
    return playable[playable.length - 1].id;
  }

  function mouseContinueLabel() {
    const level = mouseById(mouseContinueId());
    const stars = Number(progress.stars[starId(level)]) || 0;
    if (level.id === 1 && stars === 0 && progress.mouseUnlocked === 1) return t("map.mouse");
    return t("map.mouseContinue", { title: Ltitle(level) });
  }

  function reduceMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function announce(text) {
    const el = document.getElementById("live");
    if (!el) return;
    el.textContent = "";
    window.setTimeout(function () { el.textContent = text; }, 20);
  }

  function tone(freq, dur, type, gain) {
    if (!soundOn) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    amp.gain.value = gain;
    amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.connect(amp);
    amp.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  }

  function playCorrect() { tone(660, 0.05, "sine", 0.03); }
  function playError() { tone(196, 0.1, "triangle", 0.04); }
  function playStreak() { tone(880, 0.09, "sine", 0.045); }
  function playWin(stars) {
    const notes = stars >= 3 ? [523, 659, 784, 1046]
      : stars === 2 ? [523, 659, 784]
      : stars === 1 ? [523, 659]
      : [392, 494];
    notes.forEach(function (note, i) {
      window.setTimeout(function () { tone(note, 0.14, "sine", 0.05); }, i * 140);
    });
  }

  function yamSVG(className) {
    return (
      '<svg class="yam ' + className + '" viewBox="0 0 160 186" aria-hidden="true">' +
        '<ellipse cx="80" cy="172" rx="40" ry="7" fill="#efd7c3"/>' +
        '<g class="leaf">' +
          '<ellipse cx="98" cy="36" rx="18" ry="9" fill="#2f9d78" transform="rotate(-32 98 36)"/>' +
          '<path d="M86 44c1 8 1 14-2 22" stroke="#1d6e56" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        "</g>" +
        '<ellipse cx="80" cy="108" rx="54" ry="60" fill="#f08a3e"/>' +
        '<ellipse cx="68" cy="96" rx="22" ry="28" fill="#ffc27a" opacity="0.35"/>' +
        '<ellipse cx="56" cy="118" rx="10" ry="6" fill="#e36b4a" opacity="0.35"/>' +
        '<ellipse cx="106" cy="118" rx="10" ry="6" fill="#e36b4a" opacity="0.35"/>' +
        '<g class="eyes">' +
          '<ellipse cx="62" cy="100" rx="7" ry="8.5" fill="#2c2416"/>' +
          '<ellipse cx="100" cy="100" rx="7" ry="8.5" fill="#2c2416"/>' +
          '<circle cx="64.5" cy="97" r="2.4" fill="#fff"/>' +
          '<circle cx="102.5" cy="97" r="2.4" fill="#fff"/>' +
        "</g>" +
        '<path d="M64 124c8 12 26 12 34 0" stroke="#2c2416" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      "</svg>"
    );
  }

  function readThemeChoice() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") return saved;
    } catch (err) {}
    return "system";
  }

  function resolvedTheme() {
    if (themeChoice === "light" || themeChoice === "dark") return themeChoice;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme() {
    const resolved = resolvedTheme();
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themeChoice = themeChoice;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = themeChoice === "system" ? "light dark" : resolved;
  }

  function themeIcon(kind) {
    if (kind === "light") {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    }
    if (kind === "dark") {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3.2a8.2 8.2 0 1 0 5.2 13.2A7.2 7.2 0 0 1 16 3.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 20h8M12 16v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  }

  function themeSwitch() {
    const modes = ["light", "dark", "system"];
    const buttons = modes.map(function (mode) {
      const label = t("theme." + mode);
      const pressed = mode === themeChoice;
      return '<button type="button" data-action="theme" data-theme="' + mode + '" aria-pressed="' + pressed + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + themeIcon(mode) + "</button>";
    }).join("");
    return '<div class="theme-switch" role="group" aria-label="' + esc(t("theme.label")) + '">' + buttons + "</div>";
  }

  function setTheme(choice) {
    if (choice !== "light" && choice !== "dark" && choice !== "system") return;
    themeChoice = choice;
    try {
      localStorage.setItem(THEME_KEY, choice);
    } catch (err) {}
    applyTheme();
    document.querySelectorAll("[data-action='theme']").forEach(function (btn) {
      const on = btn.dataset.theme === themeChoice;
      btn.setAttribute("aria-pressed", String(on));
    });
  }

  function soundButton() {
    const label = soundOn ? t("sound.on") : t("sound.off");
    return '<button type="button" class="icon-btn" data-action="sound" aria-pressed="' + soundOn + '" aria-label="' + esc(label) + '">' + esc(label) + "</button>";
  }

  function starSpans(n) {
    let html = "";
    for (let i = 1; i <= 3; i++) {
      html += '<span class="' + (i <= n ? "on" : "") + '">★</span>';
    }
    return html;
  }

  function render() {
    applyLocaleChrome();
    const app = document.getElementById("app");
    if (ui.view === "map") {
      document.title = t("app.title");
      app.innerHTML = mapHTML();
    } else if (ui.view === "lesson") {
      const level = currentLevel();
      document.title = t("app.titleLesson", { title: Ltitle(level) });
      app.innerHTML = lessonHTML(level);
      if (level.track === "mouse") mountMouse(level);
      else mountLesson(level);
    } else {
      document.title = t("app.titleResults");
      app.innerHTML = resultsHTML();
      const primary = document.querySelector("[data-primary]");
      if (primary) primary.focus();
    }
  }

  function mapHTML() {
    const perfect = everyStar(LEVELS) && everyStar(MOUSE);
    const maxStars = (LEVELS.length + MOUSE.length) * 3;
    const worlds = worldSection(MOUSE_WORLD, mouseNodeHTML) + WORLDS.map(function (world) {
      return worldSection(world, nodeHTML);
    }).join("");

    let reset = '<button type="button" class="icon-btn" data-action="reset">' + esc(t("map.reset")) + "</button>";
    if (ui.confirmReset) {
      reset = "<span>" + esc(t("map.resetAsk")) + "</span>" +
        '<button type="button" class="btn" data-action="reset-yes">' + esc(t("map.resetYes")) + "</button>" +
        '<button type="button" class="btn btn-ghost" data-action="reset-no">' + esc(t("map.resetNo")) + "</button>";
    }

    return (
      '<div class="shell">' +
        "<header class=\"top\">" +
          '<div class="brand">' + yamSVG("") +
            "<div><p class=\"brand-name\">" + esc(t("app.name")) + "</p><p class=\"brand-tag\">" + esc(t("app.tagline")) + "</p></div>" +
          "</div>" +
          cornerTools('<span class="star-pill"><b>★</b> ' + totalStars() + " <span>" + esc(t("stars.of", { max: maxStars })) + "</span></span>") +
        "</header>" +
        '<section class="hero panel">' +
          "<div>" +
            (perfect ? '<p class="ribbon">' + esc(t("map.perfect")) + "</p>" : '<p class="eyebrow">' + esc(t("map.kicker")) + "</p>") +
            "<h1>" + esc(t("map.hello")) + "</h1>" +
            '<p class="lede">' + esc(t("map.lede")) + "</p>" +
            '<div class="hero-actions">' +
            '<button type="button" class="btn" data-action="continue">' + esc(continueLabel()) + "</button>" +
            '<button type="button" class="btn btn-leaf" data-action="mouse">' + esc(mouseContinueLabel()) + "</button>" +
            "</div>" +
            '<ol class="steps"><li><b>1</b> ' + esc(t("map.step1")) + "</li><li><b>2</b> " + esc(t("map.step2")) + "</li><li><b>3</b> " + esc(t("map.step3")) + "</li></ol>" +
          "</div>" +
          '<div class="hero-art">' + yamSVG("") + "</div>" +
        "</section>" +
        worlds +
        '<footer class="foot">' +
          "<p>" + esc(t("map.keyboardNote")) + "</p>" +
          "<p>" + esc(t("map.mouseNote")) + "</p>" +
          "<details><summary>" + esc(t("map.parents")) + "</summary>" +
            "<p>" + esc(t("map.parentsBody", { pass: YAM.pass, star2: YAM.star2, star3: YAM.star3 })) + "</p>" +
          "</details>" +
          '<div class="reset-row">' + reset + "</div>" +
        "</footer>" +
      "</div>"
    );
  }

  function worldSection(world, nodeFn) {
    const done = world.levels.filter(function (id) {
      const level = world.track === "mouse" ? mouseById(id) : levelById(id);
      return (Number(progress.stars[starId(level)]) || 0) > 0;
    }).length;
    const nodes = world.levels.map(nodeFn).join("");
    return (
      '<section class="world panel" data-world="' + world.id + '">' +
        '<div class="world-head">' +
          "<div><h2>" + esc(Wtitle(world)) + "</h2><p>" + esc(Wblurb(world)) + "</p></div>" +
          '<div class="badge">' + esc(t("world.progress", { difficulty: Wdiff(world), done: done, total: world.levels.length })) + "</div>" +
        "</div>" +
        '<ol class="path">' + nodes + "</ol>" +
      "</section>"
    );
  }

  function levelCard(level, locked, stars, showStart) {
    const cls = "node" + (locked ? " is-locked" : "") + (stars > 0 ? " is-done" : "") + (showStart ? " is-current" : "");
    const label = locked
      ? t("map.levelLocked", { title: Ltitle(level) })
      : t("map.levelStars", { title: Ltitle(level), stars: stars });
    const track = level.track === "mouse" ? "mouse" : "keys";
    return (
      "<li><button type=\"button\" class=\"" + cls + "\" " +
        (locked ? "disabled" : 'data-action="open-level" data-track="' + track + '" data-id="' + level.id + '"') +
        ' aria-label="' + esc(label) + '">' +
        '<span class="node-num">' + (locked ? "·" : level.id) + "</span>" +
        '<span class="node-title">' + esc(Ltitle(level)) + "</span>" +
        (stars > 0 ? '<span class="stars" aria-hidden="true">' + starSpans(stars) + "</span>" : "") +
        (locked ? '<span class="locked-label">' + esc(t("map.locked")) + "</span>" : "") +
        (showStart ? '<span class="here">' + esc(t("map.startHere")) + "</span>" : "") +
      "</button></li>"
    );
  }

  function nodeHTML(id) {
    const level = levelById(id);
    const stars = Number(progress.stars[starId(level)]) || 0;
    const showStart = id === continueId() && stars === 0 && id <= progress.unlocked;
    return levelCard(level, id > progress.unlocked, stars, showStart);
  }

  function mouseNodeHTML(id) {
    const level = mouseById(id);
    const stars = Number(progress.stars[starId(level)]) || 0;
    const showStart = id === mouseContinueId() && stars === 0 && id <= progress.mouseUnlocked;
    return levelCard(level, id > progress.mouseUnlocked, stars, showStart);
  }

  function mouseIntroChips(level) {
    if (level.choices) {
      return level.choices.map(function (id) {
        return '<span class="chip"><b>' + esc(t("btn." + id)) + "</b></span>";
      }).join("");
    }
    return '<span class="chip"><b>' + esc(t(cueKey(level.mode))) + "</b></span>";
  }

  function lessonHTML(level) {
    const world = worldFor(level);
    const mouse = level.track === "mouse";
    const total = stepTotal(level);
    const showChips = mouse || (level.keys || []).length <= 8;
    const chips = mouse ? mouseIntroChips(level) : introChips(level);
    const playfield = mouse
      ? '<div id="pad" class="pad" hidden></div>'
      : '<div id="passage-wrap" class="passage-wrap" hidden><div id="praise" class="praise" hidden></div><div id="passage" class="passage"></div></div>';
    const keyboard = mouse ? "" : (
      '<div id="caps" class="caps" hidden>' + esc(t("lesson.caps")) + "</div>" +
      '<div class="kb-scroll"><div id="keyboard" class="kb" aria-hidden="true"></div></div>' +
      '<div class="legend" id="legend">' + legendHTML() + "</div>" +
      '<p id="tip" class="tip" hidden></p>'
    );
    return (
      '<div class="shell lesson">' +
        '<header class="top">' +
          '<button type="button" class="btn btn-ghost" data-action="back">' + esc(t("lesson.map")) + "</button>" +
          '<div class="top-title"><p class="eyebrow">' + esc(t("lesson.levelLine", { world: Wtitle(world), difficulty: Wdiff(world), n: level.id })) + "</p><h1>" + esc(Ltitle(level)) + "</h1></div>" +
          cornerTools('<button type="button" class="icon-btn" data-action="pause">' + esc(t("lesson.pause")) + "</button>") +
        "</header>" +
        '<div class="coach panel">' +
          '<div id="coach-yam">' + yamSVG("") + "</div>" +
          "<div><p id=\"coach-msg\" class=\"coach-msg\"></p><div id=\"finger-chips\" class=\"finger-chips\"></div></div>" +
        "</div>" +
        '<div id="stage" class="stage panel' + (mouse ? " is-mouse" : "") + '" data-style="' + level.style + '">' +
          '<div id="intro" class="intro">' +
            "<p>" + esc(Lintro(level)) + "</p>" +
            (showChips ? '<div class="intro-chips">' + chips + "</div>" : "") +
            '<p class="fine">' + esc(t("lesson.passRule", { pass: YAM.pass, star3: YAM.star3 })) + "</p>" +
            '<button type="button" class="btn" id="ready" data-action="ready">' + esc(t("lesson.ready")) + "</button>" +
          "</div>" +
          playfield +
        "</div>" +
        '<div class="meters">' +
          '<span id="streak" class="streak" hidden></span>' +
          '<div class="bar" id="bar-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="0" aria-label="' + esc(t("lesson.progress")) + '"><span id="bar"></span></div>' +
          '<span id="count" class="count">0 / ' + total + '</span>' +
          '<span id="acc" class="meter-num">—</span>' +
        "</div>" +
        keyboard +
        '<div id="pause" class="overlay" hidden>' +
          '<div class="panel">' + yamSVG("") +
            "<h2>" + esc(t("pause.title")) + "</h2><p>" + esc(t("pause.body")) + "</p>" +
            '<button type="button" class="btn" data-action="resume">' + esc(t("pause.resume")) + "</button>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function displayKeyLabel(label) {
    if (label === "Shift") return t("key.shift");
    if (label === "Space") return t("key.space");
    return label;
  }

  function introChips(level) {
    return (level.keys || []).map(function (key) {
      return chipHTML(key.finger, displayKeyLabel(key.label));
    }).join("");
  }

  function chipHTML(finger, label) {
    return '<span class="chip" data-finger="' + finger + '"><i></i><b>' + esc(label) + "</b><span>" + esc(fingerName(finger)) + "</span></span>";
  }

  function legendHTML() {
    return Object.keys(FINGERS).map(function (id) {
      return '<span class="leg" data-finger="' + id + '"><i></i>' + esc(fingerName(id)) + "</span>";
    }).join("");
  }

  function mountLesson(level) {
    buildKeyboard();
    if (ui.phase === "typing" || (ui.phase === "paused" && ui.resumePhase !== "play")) {
      document.getElementById("intro").hidden = true;
      document.getElementById("passage-wrap").hidden = false;
      document.getElementById("stage").classList.add("is-typing");
      buildPassage();
      paintChars();
      highlightNext();
      if (ui.phase === "paused") document.getElementById("pause").hidden = false;
    } else {
      spotlightIntro(level);
      const ready = document.getElementById("ready");
      if (ready) ready.focus();
    }
    updateCoach();
    updateMeters();
  }

  function cueKey(mode) {
    if (mode === "right") return "mouse.cue.right";
    if (mode === "double") return "mouse.cue.double";
    if (mode === "drag") return "mouse.cue.drag";
    return "mouse.cue.left";
  }

  function mouseHint() {
    const level = currentLevel();
    if (!level || level.track !== "mouse") return "";
    if (level.mode === "precision") return t("mouse.pressSmall", { label: t("btn." + level.asks[ui.index]) });
    if (level.mode === "buttons") return t("mouse.press", { label: t("btn." + level.asks[ui.index]) });
    if (level.mode === "right") return t("mouse.right");
    if (level.mode === "double") return t("mouse.double");
    if (level.mode === "drag") return t("mouse.drag");
    return t("mouse.click");
  }

  function mouseCue() {
    const level = currentLevel();
    if (level.asks) return t("btn." + level.asks[ui.index]);
    return t(cueKey(level.mode));
  }

  function helpId() {
    const level = currentLevel();
    if (level.asks) return level.asks[ui.index];
    return "berry";
  }

  function markHelp() {
    document.querySelectorAll("#pad [data-hit]").forEach(function (el) {
      el.classList.toggle("is-help", ui.spotMisses >= 2 && el.dataset.hit === helpId());
    });
  }

  function makeTarget(className, hit, x, y, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.dataset.hit = hit;
    button.style.left = x + "%";
    button.style.top = y + "%";
    button.setAttribute("aria-label", label);
    if (className === "berry" || className === "token") {
      const leaf = document.createElement("i");
      leaf.className = "berry-leaf";
      leaf.setAttribute("aria-hidden", "true");
      button.appendChild(leaf);
    }
    return button;
  }

  function makeChoices(level) {
    const row = document.createElement("div");
    row.className = "choice-row" + (level.mode === "precision" ? " is-small" : "");
    level.choices.forEach(function (id) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      button.dataset.hit = id;
      button.dataset.kind = id;
      button.textContent = t("btn." + id);
      row.appendChild(button);
    });
    return row;
  }

  function renderMouseStep() {
    const pad = document.getElementById("pad");
    if (!pad) return;
    window.clearTimeout(dblTimer);
    drag = null;
    const level = currentLevel();
    const step = level.spots ? level.spots[ui.index] : null;
    pad.dataset.size = level.size || "";
    pad.dataset.mode = level.mode;
    pad.textContent = "";
    if (level.mode === "buttons" || level.mode === "precision") {
      pad.appendChild(makeChoices(level));
    } else if (level.mode === "drag") {
      const basket = document.createElement("div");
      basket.className = "basket";
      basket.style.left = step.bx + "%";
      basket.style.top = step.by + "%";
      basket.textContent = t("mouse.basket");
      pad.appendChild(basket);
      pad.appendChild(makeTarget("token", "berry", step.x, step.y, t("mouse.drag")));
    } else if (level.mode === "double") {
      pad.appendChild(makeTarget("chest", "berry", step.x, step.y, t("mouse.double")));
    } else {
      const label = level.mode === "right" ? t("mouse.right") : t("mouse.click");
      pad.appendChild(makeTarget("berry", "berry", step.x, step.y, label));
    }
    const praise = document.createElement("div");
    praise.id = "praise";
    praise.className = "praise";
    praise.hidden = true;
    pad.appendChild(praise);
    markHelp();
  }

  function mountMouse() {
    const playing = ui.phase === "play" || (ui.phase === "paused" && ui.resumePhase === "play");
    const pad = document.getElementById("pad");
    if (playing) {
      document.getElementById("intro").hidden = true;
      pad.hidden = false;
      renderMouseStep();
      if (ui.phase === "paused") document.getElementById("pause").hidden = false;
    } else {
      const ready = document.getElementById("ready");
      if (ready) ready.focus();
    }
    if (pad && pad.dataset.bound !== "1") {
      pad.dataset.bound = "1";
      pad.addEventListener("pointerdown", onPadDown);
      pad.addEventListener("pointermove", onPadMove);
      pad.addEventListener("pointerup", onPadUp);
      pad.addEventListener("pointercancel", onPadCancel);
      pad.addEventListener("contextmenu", onPadMenu);
    }
    updateCoach();
    updateMeters();
  }

  function centerInside(inner, outer) {
    const a = inner.getBoundingClientRect();
    const b = outer.getBoundingClientRect();
    const x = a.left + a.width / 2;
    const y = a.top + a.height / 2;
    return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
  }

  function onPadDown(event) {
    if (ui.phase !== "play" || currentLevel().mode !== "drag" || event.button !== 0) return;
    const token = event.target.closest(".token");
    if (!token) return;
    event.preventDefault();
    token.setPointerCapture(event.pointerId);
    token.classList.add("is-held");
    drag = { pointerId: event.pointerId };
  }

  function onPadMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const pad = document.getElementById("pad");
    const token = document.querySelector("#pad .token");
    if (!pad || !token) return;
    const rect = pad.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(14, Math.min(86, ((event.clientY - rect.top) / rect.height) * 100));
    token.style.left = x + "%";
    token.style.top = y + "%";
  }

  function onPadCancel() {
    drag = null;
    if (ui.phase === "play" && currentLevel().mode === "drag") renderMouseStep();
  }

  function onPadUp(event) {
    if (ui.phase !== "play") return;
    if (drag && event.pointerId === drag.pointerId) {
      const token = document.querySelector("#pad .token");
      const basket = document.querySelector("#pad .basket");
      drag = null;
      if (token) token.classList.remove("is-held");
      if (token && basket && centerInside(token, basket)) mouseSucceed();
      else mouseFail("drop");
      return;
    }
    if (currentLevel().mode === "drag") return;
    if (event.button !== 0 || event.ctrlKey) return;
    const level = currentLevel();
    const hit = event.target.closest("[data-hit]");
    if (level.mode === "right") {
      mouseFail("left", hit);
      return;
    }
    if (level.mode === "double") {
      if (!hit) {
        window.clearTimeout(dblTimer);
        lastClickAt = 0;
        mouseFail("empty");
        return;
      }
      const now = Date.now();
      if (now - lastClickAt < 500) {
        lastClickAt = 0;
        window.clearTimeout(dblTimer);
        mouseSucceed();
      } else {
        lastClickAt = now;
        window.clearTimeout(dblTimer);
        dblTimer = window.setTimeout(function () {
          lastClickAt = 0;
          mouseFail("single");
        }, 500);
      }
      return;
    }
    if (!hit) {
      mouseFail("empty");
      return;
    }
    if (level.mode === "click") {
      mouseSucceed();
      return;
    }
    if (hit.dataset.hit === level.asks[ui.index]) mouseSucceed();
    else mouseFail("wrong", hit);
  }

  function onPadMenu(event) {
    event.preventDefault();
    if (ui.phase !== "play") return;
    window.clearTimeout(dblTimer);
    lastClickAt = 0;
    const level = currentLevel();
    const hit = event.target.closest("[data-hit]");
    if (level.mode === "right") {
      if (hit) mouseSucceed();
      else mouseFail("empty");
      return;
    }
    mouseFail("right", hit);
  }

  function mouseFailMessage(reason) {
    const level = currentLevel();
    const ask = level.asks ? t("btn." + level.asks[ui.index]) : "";
    if (reason === "wrong" || reason === "empty" && ask) {
      if (reason === "wrong") return t("mouse.miss.button", { label: ask });
      return t("mouse.miss.aimButton", { label: ask });
    }
    if (reason === "left") return t("mouse.miss.left");
    if (reason === "right") return t("mouse.miss.rightHere");
    if (reason === "single") return t("mouse.miss.double");
    if (reason === "drop") return t("mouse.miss.drag");
    return t("mouse.miss.aim");
  }

  function mouseSucceed() {
    if (ui.phase !== "play") return;
    window.clearTimeout(dblTimer);
    lastClickAt = 0;
    succeed();
  }

  function mouseFail(reason, el) {
    if (ui.phase !== "play") return;
    window.clearTimeout(dblTimer);
    markStart();
    const level = currentLevel();
    const key = level.asks ? level.asks[ui.index] : level.mode;
    ui.errors += 1;
    ui.streak = 0;
    ui.spotMisses += 1;
    ui.misses[key] = (ui.misses[key] || 0) + 1;
    ui.coachOverride = mouseFailMessage(reason);
    setMood("oops");
    const stage = document.getElementById("stage");
    if (stage) {
      stage.classList.remove("is-shake");
      void stage.offsetWidth;
      stage.classList.add("is-shake");
    }
    if (el && el.classList) {
      el.classList.add("is-wrong");
      window.setTimeout(function () { el.classList.remove("is-wrong"); }, 240);
    }
    if (level.mode === "drag") renderMouseStep();
    else markHelp();
    playError();
    updateMeters();
    updateCoach();
    announce(ui.coachOverride);
  }

  const ROWS = [
    [
      ["Backquote", "`", "~", "lp"],
      ["Digit1", "1", "!", "lp"],
      ["Digit2", "2", "@", "lr"],
      ["Digit3", "3", "#", "lm"],
      ["Digit4", "4", "$", "li"],
      ["Digit5", "5", "%", "li"],
      ["Digit6", "6", "^", "ri"],
      ["Digit7", "7", "&", "ri"],
      ["Digit8", "8", "*", "rm"],
      ["Digit9", "9", "(", "rr"],
      ["Digit0", "0", ")", "rp"],
      ["Minus", "-", "_", "rp"],
      ["Equal", "=", "+", "rp"],
    ],
    [
      ["KeyQ", "Q", "", "lp"],
      ["KeyW", "W", "", "lr"],
      ["KeyE", "E", "", "lm"],
      ["KeyR", "R", "", "li"],
      ["KeyT", "T", "", "li"],
      ["KeyY", "Y", "", "ri"],
      ["KeyU", "U", "", "ri"],
      ["KeyI", "I", "", "rm"],
      ["KeyO", "O", "", "rr"],
      ["KeyP", "P", "", "rp"],
      ["BracketLeft", "[", "{", "rp"],
      ["BracketRight", "]", "}", "rp"],
      ["Backslash", "\\", "|", "rp"],
    ],
    [
      ["KeyA", "A", "", "lp"],
      ["KeyS", "S", "", "lr"],
      ["KeyD", "D", "", "lm"],
      ["KeyF", "F", "", "li"],
      ["KeyG", "G", "", "li"],
      ["KeyH", "H", "", "ri"],
      ["KeyJ", "J", "", "ri"],
      ["KeyK", "K", "", "rm"],
      ["KeyL", "L", "", "rr"],
      ["Semicolon", ";", ":", "rp"],
      ["Quote", "'", '"', "rp"],
    ],
  ];

  const BOTTOM = [
    ["KeyZ", "Z", "", "lp"],
    ["KeyX", "X", "", "lr"],
    ["KeyC", "C", "", "lm"],
    ["KeyV", "V", "", "li"],
    ["KeyB", "B", "", "li"],
    ["KeyN", "N", "", "ri"],
    ["KeyM", "M", "", "ri"],
    ["Comma", ",", "<", "rm"],
    ["Period", ".", ">", "rr"],
    ["Slash", "/", "?", "rp"],
  ];

  function makeKey(code, main, alt, finger, className) {
    KEY_FINGER[code] = finger;
    const el = document.createElement("div");
    el.className = "key" + (className ? " " + className : "");
    el.dataset.code = code;
    el.dataset.finger = finger;
    el.dataset.label = main;
    if (alt) {
      const altEl = document.createElement("span");
      altEl.className = "alt";
      altEl.textContent = alt;
      el.appendChild(altEl);
    }
    const mainEl = document.createElement("span");
    mainEl.className = "main";
    mainEl.textContent = main;
    el.appendChild(mainEl);
    if (code === "KeyF" || code === "KeyJ") {
      const bump = document.createElement("i");
      bump.className = "bump";
      el.appendChild(bump);
    }
    return el;
  }

  function addRow(parent, keys, extras) {
    const row = document.createElement("div");
    row.className = "kb-row";
    keys.forEach(function (spec) {
      row.appendChild(makeKey(spec[0], spec[1], spec[2], spec[3], spec[4] || ""));
    });
    if (extras === "bottom") {
      row.insertBefore(makeKey("ShiftLeft", t("key.shift"), "", "lp", "key-wide"), row.firstChild);
      row.appendChild(makeKey("ShiftRight", t("key.shift"), "", "rp", "key-wide"));
    }
    parent.appendChild(row);
  }

  function buildKeyboard() {
    const kb = document.getElementById("keyboard");
    kb.textContent = "";
    ROWS.forEach(function (row) { addRow(kb, row); });
    addRow(kb, BOTTOM, "bottom");
    const spaceRow = document.createElement("div");
    spaceRow.className = "kb-row";
    spaceRow.appendChild(makeKey("Space", t("key.space"), "", "th", "key-space"));
    kb.appendChild(spaceRow);
  }

  function charToCode(ch) {
    if (ch >= "a" && ch <= "z") return ["Key" + ch.toUpperCase(), false];
    if (ch >= "A" && ch <= "Z") return ["Key" + ch, true];
    const map = {
      "`": ["Backquote", false], "~": ["Backquote", true],
      "1": ["Digit1", false], "!": ["Digit1", true],
      "2": ["Digit2", false], "@": ["Digit2", true],
      "3": ["Digit3", false], "#": ["Digit3", true],
      "4": ["Digit4", false], "$": ["Digit4", true],
      "5": ["Digit5", false], "%": ["Digit5", true],
      "6": ["Digit6", false], "^": ["Digit6", true],
      "7": ["Digit7", false], "&": ["Digit7", true],
      "8": ["Digit8", false], "*": ["Digit8", true],
      "9": ["Digit9", false], "(": ["Digit9", true],
      "0": ["Digit0", false], ")": ["Digit0", true],
      "-": ["Minus", false], "_": ["Minus", true],
      "=": ["Equal", false], "+": ["Equal", true],
      "[": ["BracketLeft", false], "{": ["BracketLeft", true],
      "]": ["BracketRight", false], "}": ["BracketRight", true],
      "\\": ["Backslash", false], "|": ["Backslash", true],
      ";": ["Semicolon", false], ":": ["Semicolon", true],
      "'": ["Quote", false], '"': ["Quote", true],
      ",": ["Comma", false], "<": ["Comma", true],
      ".": ["Period", false], ">": ["Period", true],
      "/": ["Slash", false], "?": ["Slash", true],
      " ": ["Space", false],
    };
    return map[ch] || [null, false];
  }

  function shiftCodeFor(code) {
    return LEFT_CODES.has(code) ? "ShiftRight" : "ShiftLeft";
  }

  function clearKeyFlags() {
    document.querySelectorAll(".key").forEach(function (el) {
      el.classList.remove("is-next", "is-shift", "is-help");
    });
  }

  function markKey(code, className) {
    if (!code) return;
    const el = document.querySelector('.key[data-code="' + code + '"]');
    if (el) el.classList.add(className);
  }

  function paintLegend(fingerIds) {
    document.querySelectorAll(".leg").forEach(function (el) {
      el.classList.toggle("is-on", fingerIds.indexOf(el.dataset.finger) !== -1);
    });
  }

  function spotlightIntro(level) {
    clearKeyFlags();
    const fingers = [];
    (level.keys || []).forEach(function (key) {
      markKey(key.code, "is-next");
      if (key.code.indexOf("Shift") === 0 || key.shift) markKey(key.code, "is-shift");
      if (key.shift) {
        const shift = shiftCodeFor(key.code);
        markKey(shift, "is-next");
        markKey(shift, "is-shift");
        fingers.push(KEY_FINGER[shift]);
      }
      fingers.push(key.finger);
    });
    paintLegend(fingers);
  }

  function expectedChar() {
    const level = currentLevel();
    if (!level || !level.text || ui.index >= level.text.length) return "";
    return level.text.charAt(ui.index);
  }

  function highlightNext() {
    clearKeyFlags();
    const ch = expectedChar();
    if (!ch) return;
    const pair = charToCode(ch);
    const code = pair[0];
    const needsShift = pair[1];
    markKey(code, "is-next");
    const fingers = [];
    if (KEY_FINGER[code]) fingers.push(KEY_FINGER[code]);
    if (needsShift && code) {
      const shift = shiftCodeFor(code);
      markKey(shift, "is-next");
      markKey(shift, "is-shift");
      fingers.push(KEY_FINGER[shift]);
    }
    if (ui.spotMisses >= 2) markKey(code, "is-help");
    paintLegend(fingers);
  }

  function buildPassage() {
    const passage = document.getElementById("passage");
    const text = currentLevel().text;
    passage.textContent = "";
    for (let i = 0; i < text.length; i++) {
      const span = document.createElement("span");
      const ch = text.charAt(i);
      span.className = "ch" + (ch === " " ? " is-space" : "");
      span.textContent = ch;
      passage.appendChild(span);
    }
  }

  function paintChars() {
    const passage = document.getElementById("passage");
    if (!passage) return;
    const spans = passage.children;
    for (let i = 0; i < spans.length; i++) {
      spans[i].classList.toggle("is-done", i < ui.index);
      spans[i].classList.toggle("is-now", i === ui.index);
    }
    const cur = spans[ui.index];
    const stage = document.getElementById("stage");
    if (!cur || !stage) return;
    const top = cur.offsetTop;
    const bottom = top + cur.offsetHeight;
    if (top < stage.scrollTop) stage.scrollTop = Math.max(0, top - 8);
    else if (bottom > stage.scrollTop + stage.clientHeight) {
      stage.scrollTop = bottom - stage.clientHeight + 8;
    }
  }

  function accuracy() {
    const total = ui.correct + ui.errors;
    if (!ui.started || total === 0) return 100;
    return Math.round((ui.correct / total) * 100);
  }

  function updateMeters() {
    const level = currentLevel();
    if (!level) return;
    const acc = document.getElementById("acc");
    const count = document.getElementById("count");
    const bar = document.getElementById("bar");
    const wrap = document.getElementById("bar-wrap");
    const streak = document.getElementById("streak");
    if (!acc) return;
    acc.textContent = ui.started ? accuracy() + "%" : "—";
    const total = stepTotal(level);
    count.textContent = ui.index + " / " + total;
    bar.style.width = (ui.index / total) * 100 + "%";
    if (wrap) wrap.setAttribute("aria-valuenow", String(ui.index));
    if (ui.streak >= 5) {
      streak.hidden = false;
      streak.textContent = t("lesson.streak", { n: ui.streak });
    } else {
      streak.hidden = true;
    }
  }

  function spoken(ch) {
    if (ch === " ") return t("name.space");
    if (ch === ";") return t("name.semicolon");
    if (ch === ".") return t("name.period");
    if (ch === ",") return t("name.comma");
    if (ch === "'") return t("name.apostrophe");
    if (ch === "?") return t("name.question");
    if (ch === "!") return t("name.exclamation");
    return ch;
  }

  function steadyHint() {
    const ch = expectedChar();
    if (!ch) return "";
    if (ch === " ") return t("hint.space");
    if (ch === ".") return t("hint.period");
    if (ch === ",") return t("hint.comma");
    if (ch === ";") return t("hint.semi");
    if (ch === "'") return t("hint.apos");
    if (ch === "?") return t("hint.question");
    if (ch === "!") return t("hint.bang");
    if (ch >= "A" && ch <= "Z") return t("hint.capital", { letter: ch });
    if (ch >= "0" && ch <= "9") return t("hint.number", { n: ch });
    return Lcoach(currentLevel());
  }

  function fingerChipsHTML(ch) {
    if (!ch) return "";
    const pair = charToCode(ch);
    const code = pair[0];
    const needsShift = pair[1];
    let html = "";
    if (needsShift && code) {
      const shift = shiftCodeFor(code);
      html += chipHTML(KEY_FINGER[shift], t("key.shift"));
    }
    let label = ch;
    if (ch === " ") label = t("key.space");
    else if (ch >= "a" && ch <= "z") label = ch.toUpperCase();
    if (code && KEY_FINGER[code]) html += chipHTML(KEY_FINGER[code], label);
    return html;
  }

  function updateCoach() {
    const msg = document.getElementById("coach-msg");
    const chips = document.getElementById("finger-chips");
    if (!msg || !chips) return;
    if (ui.phase === "intro") {
      msg.textContent = t("lesson.readyHint");
      chips.innerHTML = "";
      return;
    }
    if (ui.track === "mouse") {
      msg.textContent = ui.coachOverride || mouseHint();
      chips.innerHTML = ui.phase === "intro" ? "" : '<span class="chip"><b>' + esc(mouseCue()) + "</b></span>";
      return;
    }
    msg.textContent = ui.coachOverride || steadyHint();
    chips.innerHTML = ui.phase === "typing" ? fingerChipsHTML(expectedChar()) : "";
  }

  function setMood(mood) {
    const yam = document.querySelector("#coach-yam .yam");
    if (!yam) return;
    yam.classList.remove("is-cheer", "is-oops");
    if (mood === "idle") return;
    void yam.offsetWidth;
    yam.classList.add(mood === "cheer" ? "is-cheer" : "is-oops");
    window.clearTimeout(moodTimer);
    moodTimer = window.setTimeout(function () {
      yam.classList.remove("is-cheer", "is-oops");
    }, 520);
  }

  function praise(text) {
    const el = document.getElementById("praise");
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
    el.classList.remove("go");
    void el.offsetWidth;
    el.classList.add("go");
  }

  function markStart() {
    if (!ui.started) {
      ui.started = true;
      ui.runningSince = Date.now();
    }
  }

  function elapsedMs() {
    return ui.elapsed + (ui.runningSince ? Date.now() - ui.runningSince : 0);
  }

  function actionsPerMinute() {
    const minutes = Math.max(elapsedMs(), 1) / 60000;
    const raw = Math.round(ui.correct / minutes);
    if (raw < 0) return 0;
    if (raw > 240) return 240;
    return raw;
  }

  function wordsPerMinute() {
    const minutes = Math.max(elapsedMs(), 1) / 60000;
    const raw = Math.round((ui.correct / 5) / minutes);
    if (raw < 0) return 0;
    if (raw > 180) return 180;
    return raw;
  }

  function starsFor(acc) {
    if (acc >= YAM.star3) return 3;
    if (acc >= YAM.star2) return 2;
    if (acc >= YAM.pass) return 1;
    return 0;
  }

  function resetLesson() {
    window.clearTimeout(dblTimer);
    drag = null;
    lastClickAt = 0;
    ui.index = 0;
    ui.correct = 0;
    ui.errors = 0;
    ui.streak = 0;
    ui.bestStreak = 0;
    ui.misses = {};
    ui.spotMisses = 0;
    ui.elapsed = 0;
    ui.runningSince = null;
    ui.started = false;
    ui.coachOverride = null;
  }

  function openLesson(id, skipIntro, track) {
    const which = track || "keys";
    const level = which === "mouse" ? mouseById(id) : levelById(id);
    const unlocked = which === "mouse" ? progress.mouseUnlocked : progress.unlocked;
    if (!level || id > unlocked) return;
    ui.view = "lesson";
    ui.track = which;
    ui.levelId = id;
    ui.resumePhase = which === "mouse" ? "play" : "typing";
    ui.phase = skipIntro ? ui.resumePhase : "intro";
    ui.result = null;
    resetLesson();
    render();
  }

  function startTyping() {
    if (ui.view !== "lesson" || ui.phase !== "intro") return;
    if (ui.track === "mouse") {
      ui.phase = "play";
      document.getElementById("intro").hidden = true;
      const pad = document.getElementById("pad");
      pad.hidden = false;
      renderMouseStep();
      updateCoach();
      updateMeters();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      return;
    }
    ui.phase = "typing";
    document.getElementById("intro").hidden = true;
    document.getElementById("passage-wrap").hidden = false;
    document.getElementById("stage").classList.add("is-typing");
    buildPassage();
    paintChars();
    highlightNext();
    updateCoach();
    updateMeters();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function succeed() {
    markStart();
    ui.correct += 1;
    ui.streak += 1;
    if (ui.streak > ui.bestStreak) ui.bestStreak = ui.streak;
    ui.spotMisses = 0;
    ui.coachOverride = null;
    ui.index += 1;
    const level = currentLevel();
    const done = ui.index >= stepTotal(level);
    if (!done && level.track === "mouse") renderMouseStep();
    if (level.track !== "mouse") paintChars();
    updateMeters();
    if (done) {
      finish();
      return;
    }
    if (level.track !== "mouse") highlightNext();
    updateCoach();
    const cheer = ui.streak === 10 || ui.streak === 20 || ui.streak === 40 || (level.track === "mouse" && ui.streak === 4);
    if (cheer) {
      setMood("cheer");
      praise(ui.streak >= 40 ? t("lesson.praiseBig") : t("lesson.praise"));
      playStreak();
    } else {
      setMood("idle");
      playCorrect();
    }
  }

  function fail(got, code) {
    markStart();
    const exp = expectedChar();
    ui.errors += 1;
    ui.streak = 0;
    ui.spotMisses += 1;
    ui.misses[exp] = (ui.misses[exp] || 0) + 1;
    ui.coachOverride = failMessage(got, exp);
    setMood("oops");
    const stage = document.getElementById("stage");
    if (stage) {
      stage.classList.remove("is-shake");
      void stage.offsetWidth;
      stage.classList.add("is-shake");
    }
    flashWrong(code);
    playError();
    updateMeters();
    highlightNext();
    updateCoach();
    announce(ui.coachOverride);
  }

  function failMessage(got, exp) {
    if (got && exp.toLowerCase() === got.toLowerCase() && got !== exp) {
      if (capsOn && exp >= "a" && exp <= "z") return t("fail.caps");
      if (exp >= "A" && exp <= "Z") return t("fail.shiftOn", { letter: exp });
      if (exp >= "a" && exp <= "z") return t("fail.shiftOff", { letter: exp });
    }
    if (exp === " ") return t("fail.space");
    if (ui.spotMisses >= 2) {
      const pair = charToCode(exp);
      const finger = fingerName(KEY_FINGER[pair[0]]);
      if (pair[1]) return t("fail.fingerShift", { name: spoken(exp), finger: finger });
      return t("fail.finger", { name: spoken(exp), finger: finger });
    }
    return t("fail.next", { name: spoken(exp) });
  }

  function flashWrong(code) {
    if (!code) return;
    const el = document.querySelector('.key[data-code="' + code + '"]');
    if (!el) return;
    el.classList.add("is-wrong");
    window.setTimeout(function () { el.classList.remove("is-wrong"); }, 240);
  }

  function topMisses(misses) {
    return Object.keys(misses).map(function (ch) {
      return { ch: ch, n: misses[ch] };
    }).sort(function (a, b) { return b.n - a.n; }).slice(0, 3);
  }

  function finish() {
    if (ui.phase === "done") return;
    ui.phase = "done";
    if (ui.runningSince) {
      ui.elapsed += Date.now() - ui.runningSince;
      ui.runningSince = null;
    }
    const level = currentLevel();
    const acc = accuracy();
    const earned = starsFor(acc);
    const passed = earned >= 1;
    const key = starId(level);
    const previousStars = Number(progress.stars[key]) || 0;
    const prevBest = Number(progress.best[key]) || 0;
    if (earned > 0) progress.stars[key] = Math.max(previousStars, earned);
    progress.best[key] = Math.max(prevBest, acc);
    if (passed) {
      if (level.track === "mouse") {
        if (level.id < MOUSE.length) {
          progress.mouseUnlocked = Math.max(progress.mouseUnlocked, level.id + 1);
        }
      } else if (level.id < LEVELS.length) {
        progress.unlocked = Math.max(progress.unlocked, level.id + 1);
      }
    }
    saveProgress();
    ui.result = {
      levelId: level.id,
      track: level.track || "keys",
      acc: acc,
      earned: earned,
      record: Number(progress.stars[key]) || 0,
      passed: passed,
      wpm: level.track === "mouse" ? actionsPerMinute() : wordsPerMinute(),
      paceKey: level.track === "mouse" ? "results.cpm" : "results.wpm",
      ms: ui.elapsed,
      bestStreak: ui.bestStreak,
      misses: topMisses(ui.misses),
      bestAcc: progress.best[key],
    };
    ui.view = "results";
    render();
    playWin(earned);
    if (earned >= 3 && !reduceMotion()) burst();
    announce(t("results.announce", { headline: resultHeadline(ui.result), acc: acc }));
  }

  function formatTime(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m === 0) return s + "s";
    return m + ":" + String(r).padStart(2, "0");
  }

  function missLabel(ch) {
    if (ch === " ") return t("name.space");
    const named = {
      click: "mouse.name.click",
      right: "mouse.name.right",
      double: "mouse.name.double",
      drag: "mouse.name.drag",
      yes: "btn.yes",
      no: "btn.no",
      next: "btn.next",
      stop: "btn.stop",
      ok: "btn.ok",
    };
    if (named[ch]) return t(named[ch]);
    return ch;
  }

  function resultHeadline(result) {
    const last = result.levelId === LEVELS.length && result.passed;
    if (last && result.earned === 3) return t("results.pathPerfect");
    if (last) return t("results.pathDone");
    if (result.earned === 3) return t("results.three");
    if (result.earned === 2) return t("results.two");
    if (result.earned === 1) return t("results.one");
    return t("results.retryTitle");
  }

  function resultSub(result) {
    if (!result.passed && result.record > 0) {
      return t("results.kept", { acc: result.acc });
    }
    if (result.earned === 3) return t("results.sub3", { acc: result.acc });
    if (result.earned === 2) return t("results.sub2", { acc: result.acc });
    if (result.earned === 1) return t("results.sub1", { acc: result.acc });
    return t("results.sub0", { acc: result.acc, pass: YAM.pass });
  }

  function resultsHTML() {
    const result = ui.result;
    const level = result.track === "mouse" ? mouseById(result.levelId) : levelById(result.levelId);
    const next = result.track === "mouse" ? mouseById(result.levelId + 1) : levelById(result.levelId + 1);
    const unlockedNow = result.track === "mouse" ? progress.mouseUnlocked : progress.unlocked;
    const canNext = !!(next && unlockedNow >= next.id);
    const mood = result.earned > 0 ? "is-cheer" : "";
    let stars = "";
    for (let i = 1; i <= 3; i++) {
      const on = i <= result.earned;
      stars += '<span class="' + (on ? "on pop" : "") + '">★</span>';
    }
    const misses = result.misses.length
      ? result.misses.map(function (miss) {
          return '<span class="miss"><b>' + esc(missLabel(miss.ch)) + "</b><small>" + miss.n + "</small></span>";
        }).join("")
      : "";
    const practice = result.misses.length
      ? '<div class="practice"><p>' + esc(t("results.practice")) + '</p><div class="misses">' + misses + "</div></div>"
      : '<p class="record-note">' + esc(t("results.clean")) + "</p>";
    const bestLine = result.bestAcc > result.acc
      ? '<p class="record-note">' + esc(t("results.bestAcc", { acc: result.bestAcc })) + "</p>"
      : "";
    let actions = "";
    if (canNext) {
      actions += '<button type="button" class="btn" data-primary data-action="next">' + esc(t("results.next")) + "</button>";
    }
    actions += '<button type="button" class="' + (canNext ? "btn btn-ghost" : "btn") + '" data-action="retry"' + (canNext ? "" : " data-primary") + ">" + esc(t("results.retry")) + "</button>";
    actions += '<button type="button" class="btn btn-ghost" data-action="back">' + esc(t("results.map")) + "</button>";

    return (
      '<div class="shell">' +
        '<header class="top"><div class="brand"><p class="brand-name">' + esc(t("app.name")) + "</p></div>" + cornerTools("") + "</header>" +
        '<article class="results panel">' +
        yamSVG(mood) +
        '<div class="big-stars" aria-label="' + esc(t("results.starsLabel", { earned: result.earned })) + '">' + stars + "</div>" +
        "<h1>" + esc(resultHeadline(result)) + "</h1>" +
        '<p class="sub">' + esc(resultSub(result)) + "</p>" +
        '<p class="acc-num">' + result.acc + '%</p><p class="acc-label">' + esc(t("results.accuracy", { title: Ltitle(level) })) + "</p>" +
        '<div class="stat-grid">' +
          '<div class="stat"><b>' + result.wpm + "</b><span>" + esc(t(result.paceKey || "results.wpm")) + "</span></div>" +
          '<div class="stat"><b>' + formatTime(result.ms) + "</b><span>" + esc(t("results.time")) + "</span></div>" +
          '<div class="stat"><b>' + result.bestStreak + "</b><span>" + esc(t("results.streak")) + "</span></div>" +
          '<div class="stat"><b>' + (result.record || 0) + "</b><span>" + esc(t("results.bestStars")) + "</span></div>" +
        "</div>" +
        practice + bestLine +
        '<div class="actions">' + actions + "</div>" +
      "</article></div>"
    );
  }

  function burst() {
    const colors = ["#e4572e", "#e6a817", "#1f8a78", "#f08a3e", "#7eb6d6", "#7c6bc4"];
    const layer = document.createElement("div");
    layer.className = "confetti";
    for (let i = 0; i < 28; i++) {
      const bit = document.createElement("i");
      bit.style.left = Math.random() * 100 + "%";
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = Math.random() * 0.2 + "s";
      bit.style.transform = "rotate(" + Math.random() * 80 + "deg)";
      layer.appendChild(bit);
    }
    document.body.appendChild(layer);
    window.setTimeout(function () { layer.remove(); }, 1700);
  }

  function showMap() {
    if (ui.runningSince) {
      ui.elapsed += Date.now() - ui.runningSince;
      ui.runningSince = null;
    }
    ui.view = "map";
    ui.phase = "intro";
    render();
  }

  function pause() {
    if (ui.phase !== "typing" && ui.phase !== "play") return;
    ui.resumePhase = ui.phase;
    if (ui.runningSince) {
      ui.elapsed += Date.now() - ui.runningSince;
      ui.runningSince = null;
    }
    ui.phase = "paused";
    const overlay = document.getElementById("pause");
    if (overlay) overlay.hidden = false;
  }

  function resume() {
    if (ui.phase !== "paused") return;
    ui.phase = ui.resumePhase === "play" ? "play" : "typing";
    if (ui.started) ui.runningSince = Date.now();
    const overlay = document.getElementById("pause");
    if (overlay) overlay.hidden = true;
  }

  function toggleSound() {
    soundOn = !soundOn;
    localStorage.setItem(SOUND_KEY, soundOn ? "1" : "0");
    if (soundOn) tone(660, 0.08, "sine", 0.04);
    const label = soundOn ? t("sound.on") : t("sound.off");
    document.querySelectorAll("[data-action='sound']").forEach(function (btn) {
      btn.textContent = label;
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-pressed", String(soundOn));
    });
  }

  function onClick(event) {
    const key = event.target.closest && event.target.closest(".key");
    if (key && ui.view === "lesson") {
      const tip = document.getElementById("tip");
      if (tip) {
        tip.hidden = false;
        tip.textContent = t("tip.uses", {
          key: key.dataset.label,
          finger: fingerName(key.dataset.finger),
        });
      }
    }
    const btn = event.target.closest && event.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === "sound") toggleSound();
    else if (action === "theme") setTheme(btn.dataset.theme);
    else if (action === "continue") openLesson(continueId(), false, "keys");
    else if (action === "mouse") openLesson(mouseContinueId(), false, "mouse");
    else if (action === "open-level") openLesson(Number(btn.dataset.id), false, btn.dataset.track || "keys");
    else if (action === "back") showMap();
    else if (action === "ready") startTyping();
    else if (action === "pause") pause();
    else if (action === "resume") resume();
    else if (action === "retry") {
      const track = ui.result && ui.result.track ? ui.result.track : ui.track;
      const id = ui.result ? ui.result.levelId : ui.levelId;
      openLesson(id, true, track || "keys");
    }
    else if (action === "next") openLesson(ui.result.levelId + 1, false, ui.result.track || "keys");
    else if (action === "reset") { ui.confirmReset = true; render(); }
    else if (action === "reset-no") { ui.confirmReset = false; render(); }
    else if (action === "reset-yes") {
      progress = { unlocked: 1, mouseUnlocked: 1, stars: {}, best: {} };
      saveProgress();
      ui.confirmReset = false;
      render();
    }
  }

  function paintDown(code, down) {
    if (!code || ui.view !== "lesson") return;
    const el = document.querySelector('.key[data-code="' + code + '"]');
    if (el) el.classList.toggle("is-down", down);
  }

  function paintCaps(event) {
    if (!event.getModifierState) return;
    capsOn = !!event.getModifierState("CapsLock");
    const el = document.getElementById("caps");
    if (!el) return;
    el.hidden = !capsOn;
  }

  function onKeyDown(event) {
    paintCaps(event);
    paintDown(event.code, true);
    if (event.repeat) return;

    if (event.key === "Escape" && ui.view === "lesson") {
      event.preventDefault();
      if (ui.phase === "typing" || ui.phase === "play") pause();
      else if (ui.phase === "paused") resume();
      else if (ui.phase === "intro") showMap();
      return;
    }

    if (ui.view === "lesson" && ui.phase === "intro" && event.key === "Enter") {
      event.preventDefault();
      startTyping();
      return;
    }

    if (ui.view === "lesson" && ui.phase === "paused" && event.key === "Enter") {
      event.preventDefault();
      resume();
      return;
    }

    if (ui.track === "mouse" && ui.phase === "play") {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === "SELECT") return;
      if (event.key.length === 1 || event.key === "Backspace") {
        event.preventDefault();
        ui.coachOverride = t("mouse.useMouse");
        updateCoach();
      }
      return;
    }

    if (ui.view !== "lesson" || ui.phase !== "typing") return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (event.key.length === 1 || event.key === "Backspace" || event.key === "Tab") {
      event.preventDefault();
    }
    if (document.activeElement && document.activeElement.tagName === "BUTTON" && document.activeElement.blur) {
      document.activeElement.blur();
    }
    if (event.key === "Tab") return;
    if (event.key === "Backspace") {
      ui.coachOverride = t("lesson.noDelete");
      updateCoach();
      return;
    }
    if (event.key.length !== 1) return;
    if (event.key === expectedChar()) succeed();
    else fail(event.key, event.code);
  }

  function onKeyUp(event) {
    paintDown(event.code, false);
    paintCaps(event);
  }

  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);
  document.addEventListener("click", onClick);
  applyTheme();
  const themeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  if (themeQuery.addEventListener) {
    themeQuery.addEventListener("change", function () {
      if (themeChoice === "system") applyTheme();
    });
  }
  document.addEventListener("change", function (event) {
    const select = event.target && event.target.id === "lang" ? event.target : null;
    if (!select) return;
    if (YAM_I18N.setLocale(select.value)) {
      ui.coachOverride = null;
      render();
    }
  });
  window.addEventListener("blur", function () {
    document.querySelectorAll(".key.is-down").forEach(function (el) {
      el.classList.remove("is-down");
    });
  });
  render();
})();
