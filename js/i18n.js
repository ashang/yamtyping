/* Language packs for the YamTyping UI.
   Add a language by copying lang/en.js, translating the values,
   and loading the new file from index.html. Missing keys fall back to EN.
   Placeholders look like {name}. The letters a child types are not translated. */
(function (global) {
  const order = [];
  const byId = Object.create(null);
  let current = "EN";
  const STORAGE = "yamtyping-locale";

  function add(pack) {
    if (!pack || !pack.id || !pack.strings) {
      throw new Error("YAM_I18N.add needs an id and a strings object");
    }
    if (byId[pack.id]) {
      console.warn("YAM_I18N: locale already registered: " + pack.id);
      return;
    }
    byId[pack.id] = pack;
    order.push(pack);
  }

  function lookup(id, key) {
    const pack = byId[id];
    if (!pack || !pack.strings) return undefined;
    if (!Object.prototype.hasOwnProperty.call(pack.strings, key)) return undefined;
    return pack.strings[key];
  }

  function t(key, vars) {
    let str = lookup(current, key);
    if (str == null && current !== "EN") str = lookup("EN", key);
    if (str == null) return key;
    str = String(str);
    if (vars) {
      Object.keys(vars).forEach(function (name) {
        str = str.replaceAll("{" + name + "}", String(vars[name]));
      });
    }
    return str;
  }

  function apply() {
    const pack = byId[current];
    if (!global.document) return;
    document.documentElement.lang = (pack && pack.htmlLang) || "en";
    document.documentElement.dataset.locale = current;
  }

  function setLocale(id) {
    if (!byId[id]) return false;
    current = id;
    try {
      localStorage.setItem(STORAGE, id);
    } catch (err) {
      /* private mode or blocked storage */
    }
    apply();
    return true;
  }

  function init() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE);
    } catch (err) {
      saved = null;
    }
    if (saved && byId[saved]) current = saved;
    else if (!byId[current] && order[0]) current = order[0].id;
    apply();
  }

  global.YAM_I18N = {
    add: add,
    t: t,
    setLocale: setLocale,
    init: init,
    list: function () { return order.slice(); },
    locale: function () { return current; },
    pack: function () { return byId[current] || null; },
  };
})(window);
