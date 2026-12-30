/* === theme-canvas.js === */
/* OrderBlock · light theme. The terminal follows the app's sun / moon toggle: the parent page posts
   {t:'ob-theme'} on every change. Dark until the member picks a theme; "System" follows the device. The dark
   design draws on canvases with dark-theme colours; in light mode those colours are remapped as they
   are set (fill / stroke / shadow / gradient stops), and additive glow blending becomes multiply. */
(function () {
  'use strict';
  var root = document.documentElement, TH = { light: false };
  var C2D = window.CanvasRenderingContext2D, GRAD = window.CanvasGradient;
  var hooked = false, origDesc = {}, origMethods = {}, origAddStop = null;
  var mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var mqLight = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function systemTheme() {
    if (mqLight && mqLight.matches) return 'light';
    if (mqDark && mqDark.matches) return 'dark';
    return 'dark';
  }
  function explicitCookie() {
    var m = /(?:^|;\s*)ob_theme=(light|dark)(?:;|$)/.exec(document.cookie);
    return m ? m[1] : null;
  }
  function chosen() {
    try { if (window.parent !== window) { var p = window.parent.document.documentElement.getAttribute('data-theme'); return p === 'light' || p === 'dark' ? p : 'system'; } } catch (e) { }
    return explicitCookie() || 'dark';
  }
  function resolve() { var c = chosen(); return c !== 'system' ? c : systemTheme(); }
  function syncMetaAndBtns(theme) {
    var meta = document.querySelector && document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = explicitCookie() || 'light dark';
    if (document.querySelectorAll) {
      var btns = document.querySelectorAll('#obSideRail .rt-btn');
      for (var i = 0; i < btns.length; i++) {
        var isOn = btns[i].getAttribute('data-theme-set') === theme;
        btns[i].classList.toggle('on', isOn);
        btns[i].setAttribute('aria-pressed', isOn ? 'true' : 'false');
      }
    }
  }
  function set(t, redraw) {
    var light = t === 'light';
    var themeName = light ? 'light' : 'dark';
    root.setAttribute('data-theme', themeName);
    if (root.style) root.style.colorScheme = themeName;
    syncMetaAndBtns(themeName);
    syncCanvasHooks(light);
    if (light === TH.light) return;
    TH.light = light;
    // the terminal repaints on resize (its own debounced handler): the new colours apply on that pass
    if (redraw) window.dispatchEvent(new Event('resize'));
  }
  set(resolve(), false);
  window.addEventListener('message', function (e) {
    if (e.origin === location.origin && e.data && e.data.t === 'ob-theme' && (e.data.theme === 'light' || e.data.theme === 'dark')) set(e.data.theme, true);
  });
  var sys = function () { if (chosen() === 'system') set(resolve(), true); };
  [mqDark, mqLight].forEach(function (mq) {
    if (!mq) return;
    if (mq.addEventListener) mq.addEventListener('change', sys);
    else if (mq.addListener) mq.addListener(sys);
  });

  /* ---- dark design colour -> light colour. [r, g, b, alpha factor] ---- */
  var LT = {
    '0,0,0': [0, 0, 0],                                                   // alpha masks stay masks
    // light "ink" of the dark design -> navy ink
    '255,255,255': [15, 23, 42], '232,241,255': [28, 38, 64], '244,247,251': [15, 23, 42], '244,247,255': [15, 23, 42],
    '236,242,250': [15, 23, 42], '238,243,250': [11, 18, 32], '210,222,245': [15, 23, 42], '201,212,229': [11, 18, 32],
    '220,228,240': [40, 52, 78],
    // violet / blue glows -> brand indigo
    '169,184,255': [88, 86, 242], '91,108,255': [88, 86, 242], '120,150,255': [88, 86, 242],
    // greys
    '154,168,189': [70, 84, 106], '94,108,130': [95, 107, 128], '122,138,160': [95, 107, 128], '118,130,154': [150, 160, 176],
    '86,98,122': [163, 173, 189], '74,84,104': [163, 173, 189], '63,75,94': [154, 164, 180], '58,70,88': [195, 203, 215],
    '26,36,51': [220, 226, 235],
    // dark surfaces (label backs, order seams, the wedge) -> light surfaces
    '10,15,23': [255, 255, 255], '4,6,10': [255, 255, 255], '4,7,11': [255, 255, 255, 1.4], '5,7,11': [255, 255, 255],
    '2,3,5': [233, 237, 243],
    // bull
    '25,229,140': [14, 159, 99], '124,255,196': [8, 122, 74], '201,255,233': [5, 96, 58], '14,122,73': [143, 212, 179],
    '30,158,110': [61, 170, 124], '38,190,128': [20, 160, 100],
    // bear
    '255,59,92': [226, 61, 79], '255,154,168': [194, 29, 60], '255,211,220': [151, 17, 44], '163,23,46': [240, 160, 176],
    '194,58,82': [217, 84, 109], '214,64,92': [214, 58, 86],
    // amber / crash / structure blue
    '255,176,32': [194, 120, 0], '255,196,120': [214, 140, 40], '255,227,176': [160, 90, 0], '255,106,77': [210, 70, 31],
    '47,107,255': [43, 100, 240], '111,163,255': [37, 99, 235], '156,192,255': [37, 99, 235]
  };
  // the ladder's herd bars are the mute colours desaturated by 30% (computed exactly as the page does)
  function desatKey(h, f) { var c = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], g = (c[0] + c[1] + c[2]) / 3; return c.map(function (v) { return (v + (g - v) * f) | 0; }).join(','); }
  LT[desatKey('#1E9E6E', .3)] = [88, 168, 132]; LT[desatKey('#C23A52', .3)] = [214, 110, 128];
  // heat ramps (plume, tile book): an interpolated dark colour maps to the same point on the light ramp
  var RAMPS = [
    [[0, 5, 16, 12], [.30, 10, 43, 31], [.55, 15, 94, 64], [.80, 30, 158, 110], [1, 111, 224, 180]],
    [[0, 238, 246, 242], [.30, 200, 233, 216], [.55, 126, 205, 166], [.80, 61, 170, 124], [1, 10, 122, 75]],
    [[0, 18, 6, 10], [.30, 58, 13, 23], [.55, 126, 26, 44], [.80, 194, 58, 82], [1, 240, 138, 156]],
    [[0, 252, 240, 242], [.30, 245, 205, 213], [.55, 236, 140, 159], [.80, 217, 84, 109], [1, 179, 24, 58]],
    [[0, 11, 58, 45], [.5, 25, 229, 140], [1, 201, 255, 233]],
    [[0, 190, 230, 210], [.5, 14, 159, 99], [1, 5, 96, 58]],
    [[0, 62, 12, 23], [.5, 255, 59, 92], [1, 255, 211, 220]],
    [[0, 247, 205, 213], [.5, 226, 61, 79], [1, 151, 17, 44]]
  ];
  function onRamp(r, g, b, tol) {
    var best = null, bd = tol || 1.8;
    for (var q = 0; q < RAMPS.length; q += 2) {
      var D = RAMPS[q];
      for (var i = 0; i < D.length - 1; i++) {
        var a = D[i], z = D[i + 1], dx = z[1] - a[1], dy = z[2] - a[2], dz = z[3] - a[3], ll = dx * dx + dy * dy + dz * dz;
        var f = ll ? ((r - a[1]) * dx + (g - a[2]) * dy + (b - a[3]) * dz) / ll : 0; f = f < 0 ? 0 : f > 1 ? 1 : f;
        var ex = r - a[1] - f * dx, ey = g - a[2] - f * dy, ez = b - a[3] - f * dz, d = Math.sqrt(ex * ex + ey * ey + ez * ez);
        if (d < bd) { bd = d; best = [q + 1, a[0] + f * (z[0] - a[0])]; }
      }
    }
    if (!best) return null;
    var Lr = RAMPS[best[0]], t = best[1], k = 0;
    while (k < Lr.length - 2 && t > Lr[k + 1][0]) k++;
    var s = Lr[k], e = Lr[k + 1], u = (t - s[0]) / (e[0] - s[0] || 1);
    return [Math.round(s[1] + (e[1] - s[1]) * u), Math.round(s[2] + (e[2] - s[2]) * u), Math.round(s[3] + (e[3] - s[3]) * u)];
  }
  // ramp colours the page blends further: the plume's bull/bear split lanes (60% toward the neutral lane
  // #3A4658) and the event tile's book (75% toward its own grey). Undo the blend, map, blend again.
  function onBlend(r, g, b) {
    var s = onRamp((r - 34.8) / 0.4, (g - 42) / 0.4, (b - 52.8) / 0.4, 4.5);
    if (s) return [Math.round(0.4 * s[0] + 117), Math.round(0.4 * s[1] + 121.8), Math.round(0.4 * s[2] + 129)];
    var m = (r + g + b) / 3; s = onRamp((r - 0.75 * m) / 0.25, (g - 0.75 * m) / 0.25, (b - 0.75 * m) / 0.25, 7.5);
    if (s) { var n = (s[0] + s[1] + s[2]) / 3; return [Math.round(0.25 * s[0] + 0.75 * n), Math.round(0.25 * s[1] + 0.75 * n), Math.round(0.25 * s[2] + 0.75 * n)]; }
    return null;
  }
  // anything else (a few blended colours): hue-preserving lightness inversion in OKLab
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function gam(c) { c = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return Math.round(Math.max(0, Math.min(1, c)) * 255); }
  function toLab(r, g, b) {
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  function fromLab(L, a, b) {
    var l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function inGamut(x) { return x[0] > -1e-4 && x[0] < 1.0001 && x[1] > -1e-4 && x[1] < 1.0001 && x[2] > -1e-4 && x[2] < 1.0001; }
  function invert(r, g, b) {
    var o = toLab(lin(r), lin(g), lin(b)), L = o[0], C = Math.sqrt(o[1] * o[1] + o[2] * o[2]), h = Math.atan2(o[2], o[1]);
    var w = Math.max(0, Math.min(1, (C - 0.02) / 0.05)); w = w * w * (3 - 2 * w);
    var L2 = Math.max(0.2, Math.min(0.975, (0.985 - 0.86 * L) * (1 - w) + (1.04 - 0.56 * L) * w)), lo = 0, hi = C, x = fromLab(L2, C * Math.cos(h), C * Math.sin(h));
    if (!inGamut(x)) { for (var i = 0; i < 16; i++) { var mid = (lo + hi) / 2; if (inGamut(fromLab(L2, mid * Math.cos(h), mid * Math.sin(h)))) lo = mid; else hi = mid; } x = fromLab(L2, lo * Math.cos(h), lo * Math.sin(h)); }
    return [gam(x[0]), gam(x[1]), gam(x[2])];
  }
  var TRIP = new Map();
  function lightOf(r, g, b) {
    var k = r + ',' + g + ',' + b, v = TRIP.get(k);
    if (!v) { v = LT[k] || onRamp(r, g, b) || onBlend(r, g, b) || invert(r, g, b); if (TRIP.size > 8192) TRIP.clear(); TRIP.set(k, v); }
    return v;
  }
  var RX = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.eE+-]+)\s*)?\)$/;
  function parse(v) {
    if (v.charCodeAt(0) === 35) {
      var h = v.slice(1); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return h.length === 6 ? [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1] : null;
    }
    var m = RX.exec(v); return m ? [+m[1] | 0, +m[2] | 0, +m[3] | 0, m[4] === undefined ? 1 : +m[4]] : null;
  }
  function out(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.round(Math.max(0, Math.min(1, a)) * 1000) / 1000 + ')'; }
  /* light the dark design emits (white drawn with additive blending, radial glows) stays light here:
     it becomes the brand indigo, or the glow's own side colour, instead of navy ink */
  var GLOW = [88, 86, 242];
  function whiteish(p) { return p[0] >= 225 && p[1] >= 225 && p[2] >= 225; }
  var PAINT = new Map(), PAINT_ADD = new Map(), SHADE = new Map();
  function paint(v, add) {
    if (typeof v !== 'string') return v;
    var cache = add ? PAINT_ADD : PAINT, r = cache.get(v); if (r !== undefined) return r;
    var p = parse(v.trim()); r = v;
    if (p) { var c = add && whiteish(p) ? GLOW : lightOf(p[0], p[1], p[2]); r = out(c, p[3] * (c[3] || 1)); }
    if (cache.size > 8192) cache.clear(); cache.set(v, r); return r;
  }
  // gradient stops are mapped when the gradient is first used, once it is known whether it is a glow
  function settle(g, add) {
    var st = g.__stops, hue = null, i, p; g.__stops = null;
    if (g.__radial) for (i = 0; i < st.length && !hue; i++) { p = typeof st[i][1] === 'string' && parse(st[i][1].trim()); if (p && !whiteish(p)) hue = lightOf(p[0], p[1], p[2]); }
    for (i = 0; i < st.length; i++) {
      p = typeof st[i][1] === 'string' && parse(st[i][1].trim());
      origAddStop.call(g, st[i][0], p && whiteish(p) && (g.__radial || add) ? out(hue || GLOW, p[3]) : paint(st[i][1], false));
    }
  }
  // glows become soft coloured shadows; black drop shadows stay dark, only lighter
  function shade(v) {
    if (typeof v !== 'string') return v;
    var r = SHADE.get(v); if (r !== undefined) return r;
    var p = parse(v.trim()); r = v;
    if (p) r = out(p[0] + p[1] + p[2] === 0 ? [15, 23, 42] : lightOf(p[0], p[1], p[2]), p[3] * 0.4);
    if (SHADE.size > 2048) SHADE.clear(); SHADE.set(v, r); return r;
  }
  function syncCanvasHooks(light) {
    if (!C2D || !GRAD) return;
    var P = C2D.prototype;
    if (!origAddStop) {
      origAddStop = GRAD.prototype.addColorStop;
      ['fillStyle', 'strokeStyle', 'shadowColor', 'globalCompositeOperation'].forEach(function (name) {
        origDesc[name] = Object.getOwnPropertyDescriptor(P, name);
      });
      ['createLinearGradient', 'createRadialGradient'].forEach(function (name) {
        origMethods[name] = P[name];
      });
    }
    if (light && !hooked) {
      hooked = true;
      var GCO = origDesc.globalCompositeOperation, addStop = origAddStop;
      var additive = function (ctx) { return !!(GCO && GCO.get) && GCO.get.call(ctx) === 'multiply'; };
      var style = function (v, ctx) { if (typeof v === 'string') return paint(v, additive(ctx)); if (v && v.__stops) settle(v, additive(ctx)); return v; };
      var hook = function (name, fn) {
        var d = origDesc[name]; if (!d || !d.set) return;
        Object.defineProperty(P, name, { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, TH.light ? fn(v, this) : v); } });
      };
      hook('fillStyle', style); hook('strokeStyle', style); hook('shadowColor', shade);
      hook('globalCompositeOperation', function (v) { return v === 'lighter' ? 'multiply' : v; });
      ['createLinearGradient', 'createRadialGradient'].forEach(function (name) {
        var make = origMethods[name]; if (!make) return;
        P[name] = function () {
          var g = make.apply(this, arguments);
          if (TH.light) { g.__stops = []; g.__radial = name === 'createRadialGradient'; }
          return g;
        };
      });
      GRAD.prototype.addColorStop = function (o, c) {
        if (this.__stops) { this.__stops.push([o, c]); return; }
        return addStop.call(this, o, TH.light ? paint(c, false) : c);
      };
    } else if (!light && hooked) {
      hooked = false;
      Object.keys(origDesc).forEach(function (name) {
        if (origDesc[name]) Object.defineProperty(P, name, origDesc[name]);
      });
      Object.keys(origMethods).forEach(function (name) {
        if (origMethods[name]) P[name] = origMethods[name];
      });
      if (origAddStop) GRAD.prototype.addColorStop = origAddStop;
    }
  }
  syncCanvasHooks(TH.light);
})();

/* === live-feed-angel.js === */
/* Static AngelOne SmartAPI Live Feed Adapter for Exact tredye-noti 5-Stage Visual Funnel */
(function () {
  "use strict";
  var feed = window.OBF_FEED = {
    data: null,
    etag: "",
    onUpdate: null,
    onStatus: null,
    status: { state: "LIVE", mode: "rest", tokenExpired: false },
    dataAt: Date.now(),
    filter: { sector: "ALL", side: "ALL", sort: "MAX_GAINS" }
  };
  window.OBF_LOGOS = { v: "", m: {} };
  window.OB_PEEK = /[?&]peek=1(?:&|$)/.test(location.search);
  window.OB_LOCKED = 0;

  var ready;
  feed.ready = new Promise(function (r) { ready = r; });
  feed.chart = function () { return Promise.resolve(null); };

  var rawMP = null;
  var rawOB = null;
  var busy = false;

  function toNum(v) {
    if (v === null || v === undefined || v === "") return null;
    var n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function isMarketOpenIST() {
    var ist = new Date(Date.now() + 5.5 * 3600 * 1000);
    var day = ist.getUTCDay();
    var mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
    return day >= 1 && day <= 5 && mins >= 555 && mins <= 930;
  }

  function elapsedMinutesIST() {
    if (!isMarketOpenIST()) return 375;
    var ist = new Date(Date.now() + 5.5 * 3600 * 1000);
    var mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
    return Math.min(375, Math.max(5, Math.round(mins - 555)));
  }

  function hhmmToTsMs(hhmm, dayStr) {
    var parts = String(hhmm || "09:15").split(":");
    var h = Number(parts[0] || 9), m = Number(parts[1] || 15);
    var dParts = String(dayStr || "2026-12-30").split("-");
    var yr = Number(dParts[0] || 2026), mo = Number(dParts[1] || 12) - 1, dy = Number(dParts[2] || 30);
    return Date.UTC(yr, mo, dy, h, m, 0) - 5.5 * 3600 * 1000;
  }

  function buildRealX(obStock, isBull, prevClose, dayStr) {
    if (!obStock || !Array.isArray(obStock.candles) || obStock.candles.length < 2) return null;
    var rawC = obStock.candles;
    var o = [], h = [], l = [], c = [], v = [], w = [];
    var cumPV = 0, cumV = 0;
    var obIdx = -1;
    var ob = obStock.ob || null;
    var obTime = ob && ob.time ? String(ob.time) : "";
    for (var i = 0; i < rawC.length; i++) {
      var bar = rawC[i];
      var bo = Number(bar[1]), bh = Number(bar[2]), bl = Number(bar[3]), bc = Number(bar[4]), bv = Number(bar[5] || 0);
      o.push(bo); h.push(bh); l.push(bl); c.push(bc); v.push(bv);
      var tp = (bh + bl + bc) / 3;
      cumPV += tp * bv;
      cumV += bv;
      w.push(cumV > 0 ? Number((cumPV / cumV).toFixed(2)) : bc);
      if (obTime && String(bar[0]) === obTime) obIdx = i;
    }
    var loAll = Number(obStock.day_lo || Math.min.apply(null, l));
    var hiAll = Number(obStock.day_hi || Math.max.apply(null, h));
    var bot = ob ? Number(ob.bot) : Number(obStock.val || obStock.poc || prevClose);
    var top = ob ? Number(ob.top) : Number(obStock.vah || obStock.poc || obStock.ltp);
    var obLo = Math.min(bot, top);
    var obHi = Math.max(bot, top);
    var span = Math.max(0.5, obHi - obLo);
    var mid = Number(((obLo + obHi) / 2).toFixed(2));
    var eLo = obLo, eHi = obHi, E = mid;
    var sl = isBull
      ? Number((obLo - span * 0.35).toFixed(2))
      : Number((obHi + span * 0.35).toFixed(2));
    var risk = Math.max(0.5, Math.abs(E - sl));
    var t1 = isBull
      ? Number(Math.max(hiAll, E + risk * 1.5).toFixed(2))
      : Number(Math.min(loAll, E - risk * 1.5).toFixed(2));
    var t2 = isBull
      ? Number((t1 + risk * 1.0).toFixed(2))
      : Number((t1 - risk * 1.0).toFixed(2));
    var vwapEnd = toNum(obStock.vwap);
    if (vwapEnd === null) vwapEnd = w[w.length - 1];
    var bIdx = obIdx >= 0 ? obIdx : Math.max(0, c.length - 8);
    var uIdx = Math.min(c.length - 1, bIdx + 1);
    return {
      // Exact schema consumed by tredye-noti math-and-model.js (obLevels, obRealTape, obTape, obCandles)
      z: [Number(obLo.toFixed(2)), Number(obHi.toFixed(2))],
      e: [Number(eLo.toFixed(2)), Number(eHi.toFixed(2)), E],
      sl: sl,
      t: [t1, t2],
      op: [t2, t2],
      hl: [Number(hiAll.toFixed(2)), Number(loAll.toFixed(2))],
      vw: Number(vwapEnd.toFixed(2)),
      a: null,
      ob: ob ? [Math.round(obLo * 100), Math.round(obHi * 100)] : null,
      k: {
        o: o, h: h, l: l, c: c, v: v, w: w,
        b: bIdx, g: bIdx, u: uIdx,
        iv: 5,
        f: [0, 0, -1, -1],
        hist: []
      }
    };
  }

  function cmpCandidate(a, b, isBull, sort) {
    if (sort === "SETUP_SCORE") return (b.setupScore || 0) - (a.setupScore || 0);
    if (sort === "FLOW_SCORE") return (b.strengthScore || 0) - (a.strengthScore || 0);
    return isBull ? (b.pct - a.pct) : (a.pct - b.pct);
  }

  function buildSnapshot() {
    var obBySym = {};
    var obList = (rawOB && Array.isArray(rawOB.stocks)) ? rawOB.stocks : [];
    obList.forEach(function (x) { obBySym[x.sym] = x; });
    var dayStr = (rawOB && rawOB.session_date) || new Date().toISOString().slice(0, 10);

    // Combine full F&O universe from market_pulse_live.json + orderblock_live.json
    var mergedMap = {};
    if (rawMP && Array.isArray(rawMP.sector_scope)) {
      rawMP.sector_scope.forEach(function (secObj) {
        var secName = String(secObj.sector || "OTHER").toUpperCase();
        if (secName === "BANK") return; // avoid duplicating PVT/PSU BANK stocks
        (secObj.stocks || []).forEach(function (st) {
          if (!mergedMap[st.sym]) {
            mergedMap[st.sym] = {
              sym: st.sym,
              sector: secName,
              ltp: Number(st.ltp || 0),
              prev: Number(st.pre_c || 0),
              pct: Number(st.pct || 0),
              rfac: Number(st.rfac || 0.5),
              turnoverCr: 0
            };
          }
        });
      });
    }
    if (rawMP && Array.isArray(rawMP.intraday_boost)) {
      rawMP.intraday_boost.forEach(function (st) {
        if (!mergedMap[st.sym]) {
          var ltp = Number(st.ltp || 0), pct = Number(st.pct || 0);
          mergedMap[st.sym] = {
            sym: st.sym,
            sector: String(st.sector || "OTHER").toUpperCase(),
            ltp: ltp,
            prev: pct !== -100 ? ltp / (1 + pct / 100) : ltp,
            pct: pct,
            rfac: Number(st.rfac || 0.5),
            turnoverCr: 0
          };
        }
      });
    }
    obList.forEach(function (x) {
      var ltp = Number(x.ltp || 0), pct = Number(x.pct || 0);
      mergedMap[x.sym] = {
        sym: x.sym,
        sector: String(x.sector || (mergedMap[x.sym] && mergedMap[x.sym].sector) || "OTHER").toUpperCase(),
        ltp: ltp,
        prev: pct !== -100 ? ltp / (1 + pct / 100) : ltp,
        pct: pct,
        rfac: (mergedMap[x.sym] && mergedMap[x.sym].rfac) || 1.5,
        turnoverCr: Number(x.turnover_cr || 0),
        ob: x
      };
    });

    var all = Object.keys(mergedMap).map(function (k) {
      var r = mergedMap[k];
      var ob = r.ob || obBySym[k] || null;
      var flowScore = ob ? Number(ob.flow_score || 0) : Math.min(3, Math.round(Math.min(1, r.rfac / 2) * 3));
      var setupScore = ob ? Number(ob.setup_score || 50) : Math.round(Math.min(95, Math.abs(r.pct) * 10 + r.rfac * 12));
      var strengthScore = ob ? Math.round(flowScore * 16 + Math.min(20, Math.abs(r.pct) * 3)) : Math.round(Math.min(92, Math.abs(r.pct) * 12 + r.rfac * 10));
      return {
        symbol: r.sym,
        sector: r.sector,
        ltp: r.ltp,
        prev: r.prev,
        pct: r.pct,
        rfac: r.rfac,
        turnoverCr: r.turnoverCr,
        flowScore: flowScore,
        setupScore: setupScore,
        strengthScore: strengthScore,
        ob: ob
      };
    });

    // Sector aggregates
    var secStats = {};
    all.forEach(function (c) {
      var s = c.sector || "OTHER";
      if (!secStats[s]) secStats[s] = { sec: s, sum: 0, adv: 0, n: 0 };
      secStats[s].sum += c.pct;
      if (c.pct >= 0) secStats[s].adv += 1;
      secStats[s].n += 1;
    });
    var allSectors = Object.keys(secStats).map(function (k) {
      var x = secStats[k];
      return { sec: x.sec, chg: Number((x.sum / Math.max(1, x.n)).toFixed(2)), adv: x.adv, n: x.n };
    }).sort(function (a, b) { return b.chg - a.chg; });

    var normSec = String(feed.filter.sector || "ALL").toUpperCase();
    var filtered = normSec !== "ALL" ? all.filter(function (c) { return c.sector === normSec; }) : all;
    var bulls = filtered.filter(function (c) { return c.pct >= 0; });
    var bears = filtered.filter(function (c) { return c.pct < 0; });

    bulls.sort(function (a, b) { return cmpCandidate(a, b, true, feed.filter.sort); });
    bears.sort(function (a, b) { return cmpCandidate(a, b, false, feed.filter.sort); });

    var maxB = normSec !== "ALL" ? Math.min(20, Math.max(3, bulls.length)) : 20;
    var maxR = normSec !== "ALL" ? Math.min(20, Math.max(3, bears.length)) : 20;

    function fmt(c, idx, total, isBull) {
      var ltp = c.ltp > 0 ? c.ltp : 100;
      var chg = c.pct;
      if (isBull && chg <= 0) chg = 0.05;
      if (!isBull && chg >= 0) chg = -0.05;
      var prev = c.prev > 0 ? c.prev : ltp / (1 + chg / 100);
      var cp = Number((ltp - prev).toFixed(2));
      var frac = total > 1 ? idx / (total - 1) : 0;
      var p = isBull ? Number((0.999 - frac * 0.495).toFixed(4)) : Number((0.001 + frac * 0.495).toFixed(4));
      var ob = c.ob;
      var isTop = idx < (isBull ? maxB : maxR);
      var item = {
        s: c.symbol,
        n: c.symbol,
        sec: c.sector,
        g: isBull ? "bull" : "bear",
        c: Number(chg.toFixed(2)),
        cp: cp,
        p: p,
        o: Number(prev.toFixed(2)),
        l: Number(ltp.toFixed(2)),
        top: isTop,
        fo: true,
        w: Number(Math.max(0.6, Math.min(4.0, 0.8 + c.rfac * 0.5)).toFixed(3)),
        bu: isBull ? "LONG BUILD-UP" : "SHORT BUILD-UP",
        flowSide: isBull ? "BULL" : "BEAR",
        flowAgree: c.flowScore,
        flowTotal: 5,
        flowCr: Number((c.turnoverCr * (isBull ? 0.08 : -0.08)).toFixed(2)),
        strengthScore: c.strengthScore,
        setupScore: c.setupScore,
        obStr: ob && ob.ob ? Number(ob.ob.str || 1.5) : 1.5,
        f: {
          vw: ob ? toNum(ob.vwap) : null,
          poc: ob ? toNum(ob.poc) : null,
          bp: ob ? toNum(ob.buy_pct) : null,
          oi: null, oiN: null, oiP: null, oiK: null,
          imb: ob ? toNum(ob.book_imb) : null,
          cvd: ob ? toNum(ob.cvd) : null,
          la: null
        }
      };
      if (isTop && ob) {
        var rx = buildRealX(ob, isBull, prev, dayStr);
        if (rx) item.x = rx;
      }
      return item;
    }

    var bullItems = bulls.map(function (c, i) { return fmt(c, i, bulls.length, true); });
    var bearItems = bears.map(function (c, i) { return fmt(c, i, bears.length, false); });
    var stocksOut = bullItems.concat(bearItems);
    var activeSet = {};
    stocksOut.forEach(function (s) { activeSet[s.sec] = true; });
    var activeSectors = allSectors.filter(function (x) { return activeSet[x.sec]; });

    return {
      meta: {
        generated_at_ist: (rawOB && rawOB.updated_at) || (rawMP && rawMP.updated_at) || new Date().toISOString(),
        quietSec: 300,
        session_elapsed_min: elapsedMinutesIST(),
        session_open: isMarketOpenIST(),
        source: "AngelOne SmartAPI (static GitHub Pages feed)",
        filter: { sector: feed.filter.sector, side: feed.filter.side, sort: feed.filter.sort },
        counts: { all: filtered.length, bull: bullItems.length, bear: bearItems.length, universeTotal: all.length },
        universe: {
          total_stocks: stocksOut.length,
          priced: stocksOut.length,
          bullish: bullItems.length,
          bearish: bearItems.length,
          mosaic_cells: stocksOut.filter(function (s) { return s.top; }).length,
          real_charts: obList.length
        }
      },
      sectors: activeSectors,
      stocks: stocksOut
    };
  }

  function load(opts) {
    if (opts) {
      if (opts.sector !== undefined) feed.filter.sector = opts.sector;
      if (opts.side !== undefined) feed.filter.side = opts.side;
      if (opts.sort !== undefined) feed.filter.sort = opts.sort;
    }
    if (rawMP && rawOB && opts && !opts.force) {
      var snap = buildSnapshot();
      feed.data = snap;
      feed.at = Date.now();
      feed.dataAt = Date.now();
      if (typeof feed.onUpdate === "function") feed.onUpdate(snap);
      return Promise.resolve(snap);
    }
    if (busy) return Promise.resolve();
    busy = true;
    var ts = "?t=" + Date.now();
    return Promise.all([
      fetch("./market_pulse_live.json" + ts).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch("./orderblock_live.json" + ts).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (res) {
      if (res[0]) rawMP = res[0];
      if (res[1]) rawOB = res[1];
      feed.at = Date.now();
      feed.dataAt = Date.now();
      var snap = buildSnapshot();
      if (!snap.stocks.length) return;
      if (!feed.data) {
        feed.data = snap;
        ready();
      } else {
        feed.data = snap;
        if (typeof feed.onUpdate === "function") feed.onUpdate(snap);
      }
      feed.status = {
        state: isMarketOpenIST() ? "API LIVE" : "CLOSED",
        mode: "rest",
        tokenExpired: false
      };
      if (typeof feed.onStatus === "function") feed.onStatus(feed.status);
    }).catch(function (err) {
      console.warn("OBF_FEED AngelOne static adapter error:", err);
    }).then(function () { busy = false; });
  }

  feed.load = load;
  load({ force: true });

  if (!window.OB_PEEK) {
    setInterval(function () {
      if (document.hidden || !isMarketOpenIST()) return;
      load({ force: true });
    }, 60000);
  }
})();

/* === OrderBlock Stage Engine === */
(function(){
"use strict";
/* === math-and-model.js === */
/* ================= util ================= */
function fnv1a(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rng(sym, salt) { return mulberry32(fnv1a(sym + ':' + salt)); }
function gauss(r) { let u = 0; while (u === 0) u = r(); const v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
function smoothstep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
const tick = x => Math.round(x / 0.05) * 0.05;
const MINUS = '−';
function sgnStr(v) { return v > 0 ? '+' : v < 0 ? MINUS : ''; }
/* Indian digit grouping */
function inr(v, dp = 2) {
  const neg = v < 0; v = Math.abs(v);
  let [ip, fp] = v.toFixed(dp).split('.');
  let out = '';
  if (ip.length > 3) {
    const last3 = ip.slice(-3); let rest = ip.slice(0, -3);
    rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    out = rest + ',' + last3;
  } else out = ip;
  return (neg ? MINUS : '') + out + (fp ? '.' + fp : '');
}
function pctStr(v, dp = 2) { return sgnStr(v) + Math.abs(v).toFixed(dp) + '%'; }
function ptsStr(v, dp = 2) { return sgnStr(v) + inr(Math.abs(v), dp); }
function lakh(v) {
  const a = Math.abs(v), s = sgnStr(v);
  if (a >= 1e5) return s + (a / 1e5).toFixed(2) + 'L';
  if (a >= 1e3) return s + (a / 1e3).toFixed(1) + 'K';
  return s + a.toFixed(0);
}
function valueNoise1D(seed, n, octaves = 2) {
  const r = mulberry32(seed); const out = new Float32Array(n);
  let amp = 1, norm = 0;
  for (let o = 0; o < octaves; o++) {
    const k = 4 * Math.pow(2, o) + 1; const pts = []; for (let i = 0; i <= k; i++) pts.push(r() * 2 - 1);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * k; const i0 = Math.floor(x), f = x - i0; const a = pts[Math.min(i0, k)], b = pts[Math.min(i0 + 1, k)]; const s = f * f * (3 - 2 * f); out[i] += amp * (a + (b - a) * s); }
    norm += amp; amp *= 0.5;
  }
  for (let i = 0; i < n; i++) out[i] /= norm;
  return out;
}
/* Brownian bridge 0..n (0 at both ends); sigmaTotal=1 -> std .5 at the middle */
function bridge(r, n, sigmaTotal, smooth = 0) {
  const w = new Float64Array(n + 1); let s = 0; const st = sigmaTotal / Math.sqrt(n);
  for (let i = 1; i <= n; i++) { s += gauss(r) * st; w[i] = s; }
  for (let i = 0; i <= n; i++) w[i] -= w[n] * i / n;
  if (smooth > 0) {
    const o = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) { let a = 0, c = 0; for (let j = -smooth; j <= smooth; j++) { const k = i + j; if (k >= 0 && k <= n) { a += w[k]; c++; } } o[i] = a / c; }
    for (let i = 0; i <= n; i++) o[i] -= (o[0] * (1 - i / n) + o[n] * i / n);
    return o;
  }
  return w;
}
/* monotone cubic (Fritsch-Carlson) */
function monotoneCubic(xs, ys) {
  const n = xs.length, d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = (d[i - 1] * d[i] <= 0) ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return x => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
function hexRgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }
function ramp(stops) { // stops: [[t, '#hex'], ...]
  const S = stops.map(([t, h]) => [t, hexRgb(h)]);
  return t => {
    t = clamp(t, 0, 1); let i = 0; while (i < S.length - 2 && t > S[i + 1][0]) i++;
    const [t0, a] = S[i], [t1, b] = S[i + 1]; const f = (t - t0) / (t1 - t0 || 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
}
function mixRgb(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
function rgbStr(c, a = 1) { return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function monogram(st) {
  const h = ((window.OBF_LOGOS || {}).m || {})[st.s];
  return monoText(st) + (h && /^[0-9a-f]{16}$/.test(h) ? `<img class="lg" src="/media/logos/${h}.png" alt="" draggable="false">` : '');
}
function monoText(st) {
  const words = st.n.replace(/\(.*?\)/g, '').split(/[\s&-]+/).filter(w => /[A-Za-z]/.test(w));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return st.s.slice(0, 2).toUpperCase();
}
function fmtMin(m) { m = Math.round(m); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
function obMeta() { return (M && M.D && M.D.meta) || {}; }
/* Seconds since stock s last traded, now: the server's age at the snapshot plus the time since the
   page fetched it. Null while NSE is closed or when the feed has no last-trade time for it. */
function obMktOpen() { const H = window.NSEMarketHours; return !!(H && H.getMarketStatus && H.getMarketStatus(new Date()).open); }
function obTradeAge(s) {
  const f = s && s.f; if (!f || typeof f.la !== 'number' || !obMktOpen()) return null;
  const F = window.OBF_FEED, since = F && F.at ? Math.max(0, (Date.now() - F.at) / 1000) : 0;
  return f.la + since;
}
function obQuiet(s) { const a = obTradeAge(s); return a !== null && a >= (obMeta().quietSec || 120) ? a : null; }
function obGap(sec) { sec = Math.round(sec); return sec < 60 ? sec + 's' : sec < 3600 ? Math.floor(sec / 60) + 'm' : Math.floor(sec / 3600) + 'h ' + Math.floor(sec % 3600 / 60) + 'm'; }
function obOpenMin() { const o = obMeta().open || '09:15'; return +o.slice(0, 2) * 60 + +o.slice(3, 5); }
function obEl() { const e = obMeta().el; return e > 0 ? Math.min(e, NT) : NT; }
function obClock() { return obMeta().clock || '15:30:00'; }
function obState() { return obMeta().status === 'live' ? 'LIVE' : 'CLOSE'; }
function obEndLabel() { return fmtMin(obOpenMin() + obEl()); }
function obAxisLabels() {
  const o = obOpenMin(), e = obEl(), out = [[0, fmtMin(o)]];
  for (let h = Math.ceil((o + 1) / 60) * 60; h < o + e - 25; h += 60) { const t = (h - o) / e * NT; if (t > 20) out.push([t, fmtMin(h)]); }
  return out;
}
function hhmm(t) { return fmtMin(obOpenMin() + t * obEl() / NT); }
/* SEBI wording: levels are named as chart analysis (zone / support / resistance), never as a
   trade plan (entry / stop-loss / target). Keys stay E, SL, T1, T2; only the shown words change.
   Bullish card: support S1 below, resistances R1/R2 above. Bearish card: the mirror. */
function obLv(k, side, long) {
  const up = side > 0, W = {
    E: ['ZONE', 'Z'],
    SL: up ? ['SUPPORT 1', 'S1'] : ['RESISTANCE 1', 'R1'],
    T1: up ? ['RESISTANCE 1', 'R1'] : ['SUPPORT 1', 'S1'],
    T2: up ? ['RESISTANCE 2', 'R2'] : ['SUPPORT 2', 'S2'],
  };
  return W[k][long ? 0 : 1];
}
/* real order-block setups: detected on the server from the live 5-minute candles (x = levels for every
   contender, x.k = the candle tape for the six picks). Without x a stock keeps the page's own model. */
function obLevels(x) {
  const op = x.op || [x.t[1], x.t[1]];
  const L = { obLo: x.z[0], obHi: x.z[1], eLo: x.e[0], eHi: x.e[1], E: x.e[2], SL: x.sl, T1: x.t[0], T2: x.t[1], oppLo: op[0], oppHi: op[1] };
  L.R = Math.abs(L.E - L.SL); L.risk = L.R / L.E * 100; L.rr = Math.abs(L.T2 - L.E) / (L.R || 1);
  return L;
}
// the tape arrives packed in paise: open = previous close + q0, wicks q1 / q2, close = open + q3; VWAP = close + w.
// k.h is the level history, 10 values per change (each a delta from the previous change): the candle it applies
// from, the block's base candle (-1: before the tape), zone low / high, band low / high, zone mid, then the
// levels behind the S1 / R1 / R2 (or R1 / S1 / S2) chips
function obTape(k) {
  if (k.o) return k;
  const n = k.v.length, o = [], h = [], l = [], c = [], w = []; let prev = k.p;
  for (let i = 0; i < n; i++) {
    const q = 4 * i, O = prev + k.q[q], C = O + k.q[q + 3];
    o.push(O / 100); c.push(C / 100); h.push((Math.max(O, C) + k.q[q + 1]) / 100); l.push((Math.min(O, C) - k.q[q + 2]) / 100); w.push((C + k.w[i]) / 100); prev = C;
  }
  const hist = [], v = [0, 0].concat(new Array(8).fill(k.p)), H = k.h || [];
  for (let i = 0; i + 10 <= H.length; i += 10) {
    for (let j = 0; j < 10; j++) v[j] += H[i + j];
    hist.push({ s: v[0], b: v[1], zl: v[2] / 100, zh: v[3] / 100, el: v[4] / 100, eh: v[5] / 100, E: v[6] / 100, SL: v[7] / 100, T1: v[8] / 100, T2: v[9] / 100 });
  }
  return Object.assign({}, k, { o, h, l, c, w, hist });
}
// the real tape sits right-aligned in the chart's C5N slots: slot = candle + off
function obCandles(s) {
  const k = s.x.k, n = Math.min(k.c.length, C5N), off = C5N - n, pad = a => new Array(off).fill(NaN).concat(a.slice(-n));
  const at = i => i >= 0 ? i + off : -99, f = k.f && k.f.length === 4 ? k.f : null;
  const hist = k.hist && k.hist.length ? k.hist.map(e => Object.assign({}, e, { s: e.s + off, b: at(e.b) })) : null;
  return { o: pad(k.o), h: pad(k.h), l: pad(k.l), c: pad(k.c), vol: pad(k.v), real: true, n, off, iv: k.iv || 5, hist,
    kB: at(k.b), kO: at(k.g), kub: at(k.u), fvg: f ? [f[0], f[1]] : [0, 0], kF: f ? at(f[2]) : -99, kd: f && f[3] >= 0 ? at(f[3]) : C5N - 1 };
}
/* levels through the session (user request: never all marked, or crowded, at the end of the chart). Each setup the
   live market marked (a block becoming the active one) keeps its levels where it stood in the session: its block box,
   zone band and S / R lines from the moment it was marked until the next setup replaced it, at the values it was last
   updated to. Only the current setup is labelled (user request: text on the earlier setups read as noise, their
   lines stay); it runs on through NOW into the projection. Styles match the old chip column: R2/S2 solid, R1/S1
   dotted, the level behind the block amber dashed, the zone white. */
function obRuns(C) {
  const R = [];
  C.hist.forEach(e => { const r = R[R.length - 1]; if (r && r.b === e.b) r.v = e; else R.push({ b: e.b, s0: e.s, v: e }); });
  R.forEach((r, i) => { r.s1 = i < R.length - 1 ? R[i + 1].s0 : C5N; r.cur = i === R.length - 1; });
  return R;
}
// under the candles: each setup's block, zone and level lines over its own stretch of the session
function obHistory(ctx, s, g, K) {
  const R = g.runs || (g.runs = obRuns(g.C)), side = s.side, rgb = SC[side], y = g.y, sn = v => Math.round(v * K) / K, px = 1 / K;
  const X = k => clamp(g.xl(k), g.x0, g.nowX), cb = R[R.length - 1].b;
  ctx.save(); ctx.beginPath(); ctx.rect(g.x0, g.yT - 2, g.nowX - g.x0, g.yB - g.yT + 4); ctx.clip();
  R.forEach(r => {
    const xa = sn(X(r.s0)), xb = r.cur ? g.nowX : sn(X(r.s1)), v = r.v, a = r.cur ? 1 : .75;
    if (xb - xa < 1) return;
    // the block while it was the active one (the current block is the page's own OB box, the origin block its dashed box)
    if (!r.cur && r.b !== cb && r.b !== g.C.kO) {
      const bx = sn(r.b >= g.k0 ? Math.min(g.xl(r.b), xa) : xa), ya = sn(y(v.zh)), yb = Math.max(ya + 2 * px, sn(y(v.zl)));
      ctx.fillStyle = `rgba(${rgb},.13)`; ctx.fillRect(bx, ya, xb - bx, yb - ya);
      ctx.strokeStyle = `rgba(${rgb},.5)`; ctx.lineWidth = px; ctx.strokeRect(bx + px / 2, ya + px / 2, xb - bx - px, yb - ya - px);
      ctx.fillStyle = `rgba(${rgb},.85)`; ctx.fillRect(bx, ya, 2 * px, yb - ya);
    }
    { const ya = sn(y(v.eh)), yb = sn(y(v.el)); ctx.fillStyle = `rgba(255,255,255,${.09 * a})`; ctx.fillRect(xa, ya, xb - xa, Math.max(px, yb - ya)); }
    const line = (p, col, dash) => { const Y = sn(y(p)) + px / 2; ctx.strokeStyle = col; ctx.setLineDash(dash); ctx.lineWidth = px; ctx.beginPath(); ctx.moveTo(xa, Y); ctx.lineTo(xb, Y); ctx.stroke(); ctx.setLineDash([]); };
    line(v.T2, `rgba(${rgb},${.9 * a})`, []);
    line(v.T1, `rgba(${SCHI[side]},${.9 * a})`, [1, 2]);
    line(v.E, `rgba(255,255,255,${.65 * a})`, []);
    line(v.SL, `rgba(255,176,32,${.95 * a})`, [4, 3]);
  });
  // the levels in between: from where each formed through NOW, in the colour of the setup's own level on that side
  (g.mids || []).forEach(m => {
    const Y = sn(y(m.p)) + px / 2; ctx.strokeStyle = 'rgba(255,176,32,.62)'; ctx.setLineDash([2, 3]); ctx.lineWidth = px;
    ctx.beginPath(); ctx.moveTo(sn(X(m.k)), Y); ctx.lineTo(g.nowX, Y); ctx.stroke(); ctx.setLineDash([]);
  });
  ctx.restore();
}
function obMeasure(font, t) { const c = obMeasure.c || (obMeasure.c = document.createElement('canvas').getContext('2d')); c.font = font; return c.measureText(t).width; }
/* where the current setup's labels go: at the moment it was marked, on the free side of each line (above a resistance,
   below a support and the zone of a bullish setup, the mirror for a bearish one, so they sit off the candles), nudged
   apart where lines are close; when it was marked at the very end they sit just before NOW. A label that would cover
   the current block's OB tag or the last-price dot moves beside the tag (right, else left) or just before NOW. */
function obPlaceLabels(s, g, opt) {
  const R = g.runs || (g.runs = obRuns(g.C)), r = R[R.length - 1], side = s.side, T = opt.T || 1, inv = opt.stack ? 1 : 1 / (S.s || 1);
  const fs = (opt.stack || S.stacked) ? 10 : Math.max(8 * T, 9 * inv), kfs = (opt.stack || S.stacked) ? 10 : fs * .86, h = Math.ceil(fs * 1.25), SP = h;   // phone: 10 px floor
  const wOf = (k, p) => Math.ceil(obMeasure(`800 ${kfs}px ${FONT_UI}`, k) + 3 + obMeasure(`700 ${fs}px ${FONT_NUM}`, inr(p)) + 2);
  const ov = (a, b) => a.x < b.x + b.w + 2 && a.x + a.w + 2 > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  // the current block's OB tag (placed as buildChart places it) and the last-price dot at NOW
  const L0 = s.L, t7 = 7.5 * T, obT = g.y(L0.obHi), obH = Math.max(3, g.y(L0.obLo) - obT), tfs = Math.min(t7, obH - 2.5), tin = tfs >= Math.max(6.5, t7 * .9);
  const tag = { x: g.xl(g.C.kB + 2) + 1, y: tin ? obT : side > 0 ? obT + obH + 1 : obT - t7 - 3, w: obMeasure(`700 ${tin ? tfs : t7}px ${FONT_NUM}`, 'OB') + 4, h: tin ? obH : t7 + 2 };
  const dot = { x: g.nowX - 6, y: g.y(s.l) - 6, w: 12, h: 12 };
  const lx = Math.round(clamp(g.xl(r.s0), g.x0, g.nowX)), minC = 1 + h / 2, maxC = g.yB + 2 - h / 2;
  const it = [['T2', r.v.T2], ['T1', r.v.T1], ['E', r.v.E], ['SL', r.v.SL]]
    .map(([k, p]) => ({ k, p, key: obLv(k, side), ly: g.y(p), up: (k[0] === 'T') === (side > 0) }))
    .filter(o => o.ly > g.yT - 3 && o.ly < g.yB + 3);
  if (!it.length) return [];
  it.forEach(o => { o.d = o.up ? o.ly - 1 - h / 2 : o.ly + 1 + h / 2; o.cy = o.d; o.w = wOf(o.key, o.p); });
  it.sort((a, b) => a.d - b.d);
  for (let n = 0; n < 40; n++) for (let i = 1; i < it.length; i++) { const d = it[i].cy - it[i - 1].cy; if (d < SP) { const q = (SP - d) / 2; it[i - 1].cy -= q; it[i].cy += q; } }
  const L = it.length - 1;
  it[L].cy = Math.min(it[L].cy, maxC); for (let i = L - 1; i >= 0; i--) it[i].cy = Math.min(it[i].cy, it[i + 1].cy - SP);
  it[0].cy = Math.max(it[0].cy, minC); for (let i = 1; i <= L; i++) it[i].cy = Math.max(it[i].cy, it[i - 1].cy + SP);
  const mw = Math.max(...it.map(o => o.w)), x = lx + 2 + mw > g.cw - 2 ? Math.floor(g.nowX - 7 - mw) : lx + 2;
  return it.map(o => {
    const rc = { x, y: Math.round(o.cy - h / 2), w: o.w, h }, ok = () => rc.x >= g.x0 && rc.x + rc.w <= g.cw - 2 && !ov(rc, tag) && !ov(rc, dot);
    for (const cx of [x, Math.ceil(tag.x + tag.w + 3), Math.floor(tag.x - 3 - o.w), Math.floor(g.nowX - 7 - o.w)]) { rc.x = cx; if (ok()) break; }
    return Object.assign(rc, { k: o.k, key: o.key, p: o.p, ly: o.ly, d: o.d, lx, fs, kfs });
  });
}
// the labels: the level's key and value in its line's colour, haloed in the panel colour so they read over candles
function obLabels(box, g) {
  g.labs.forEach(o => {
    const c = el('div', `ov lvl mlab k-${o.k}`, box, `<b style="font-size:${o.kfs}px">${o.key}</b>${inr(o.p)}`);
    css(c, { left: o.x, top: o.y, right: 'auto', height: o.h, fontSize: o.fs + 'px', lineHeight: o.h + 'px' });   // .lvl: revealed with the levels
  });
}
// a leader from the line's start to a label that is not beside it: pulled in before the line (a setup marked at the
// very end) or nudged off its line by a close neighbour
function obLeaders(g, side) {
  const st = { SL: 'rgba(255,176,32,.8)', E: 'rgba(255,255,255,.7)' };
  return g.labs.map(o => {
    const cy = o.y + o.h / 2, ly = Math.round(o.ly) + .5, re = o.x + o.w;
    let d = '';
    if (re < o.lx - 1) d = `M${o.lx} ${ly}L${re + 1} ${cy}`;
    else if (Math.abs(cy - o.d) > 2) d = o.x >= o.lx - 1 ? `M${o.lx} ${ly}L${o.x} ${cy}` : `M${o.lx + .5} ${ly}V${cy < ly ? o.y + o.h : o.y}`;
    return d ? `<path d="${d}" stroke="${st[o.k] || `rgba(${SCHI[side]},.75)`}" stroke-width="1" fill="none"/>` : '';
  }).join('');
}
/* levels in between (user request: the popup chart's empty stretch between the current setup and the far end of the
   day's range gets levels too). On the side the price came from (above a bearish setup's R1, below a bullish setup's
   S1) the day left structure the price has not closed back through: swing highs (lows) it turned at, the day's open,
   and fair-value gaps its move left unfilled (from the edge of the part still open). The nearest three, at least a
   label and a half apart, are drawn from where they formed through NOW and named on from the setup's own level
   (R2, R3, R4 on a bearish chart; S2, S3, S4 on a bullish one). */
function obMids(s, g, h) {
  const C = g.C, L = s.L, d = -s.side, n0 = Math.max(C.off, g.k0), n1 = C5N;
  // side-normalised prices: u grows away from the market on the side it came from (up on a bearish chart)
  const hu = k => d > 0 ? C.h[k] : -C.l[k], lu = k => d > 0 ? C.l[k] : -C.h[k], cu = k => d * C.c[k];
  const sep = 1.6 * h * (g.pmax - g.pmin) / (g.yB - g.yT), base = Math.max(d * L.SL, d * L.obLo, d * L.obHi, d * s.l);
  let top = -Infinity; for (let k = n0; k < n1; k++) if (hu(k) === hu(k)) top = Math.max(top, hu(k));
  const cand = [], add = (u, k, sw) => { if (u - base >= sep && top - u >= sep) cand.push({ u, k, sw }); };
  for (let k = n0 + 2; k < n1 - 2; k++) {
    const p = hu(k);
    if (!(hu(k - 1) < p && hu(k - 2) < p && hu(k + 1) <= p && hu(k + 2) <= p)) continue;
    let ok = true; for (let t = k + 1; t < n1 && ok; t++) ok = cu(t) <= p;
    if (ok) add(p, k, 1);
  }
  if (C.off >= n0 && C.o[C.off] === C.o[C.off]) add(d * C.o[C.off], C.off, 1);
  for (let k = n0 + 1; k < n1 - 1; k++) {
    const far = lu(k - 1); let near = hu(k + 1);
    if (!(far > near)) continue;
    for (let t = k + 2; t < n1; t++) near = Math.max(near, hu(t));
    if (far - near >= .15 * (s.ATR || 0)) add(near, k, 0);
  }
  // one per cluster: a swing or the open before a gap, then the farther one
  cand.sort((a, b) => a.u - b.u);
  const cl = [];
  cand.forEach(c => { const q = cl[cl.length - 1]; if (q && c.u - q.u < sep) { if (c.sw > q.sw || (c.sw === q.sw && c.u > q.u)) cl[cl.length - 1] = c; } else cl.push(c); });
  const out = []; let last = base;
  for (const c of cl) { if (out.length === 3) break; if (c.u - last >= sep) { out.push(c); last = c.u; } }
  return out.map((c, i) => ({ p: d * c.u, k: c.k, key: (d > 0 ? 'R' : 'S') + (i + 2) }));
}
// their labels: on the line, on its free side (above a resistance, below a support), slid right from where the level
// formed until clear of the candles and the other labels; else just before NOW
function obPlaceMids(s, g, opt) {
  const T = opt.T || 1, inv = opt.stack ? 1 : 1 / (S.s || 1), fs = (opt.stack || S.stacked) ? 10 : Math.max(8 * T, 9 * inv), kfs = (opt.stack || S.stacked) ? 10 : fs * .86, h = Math.ceil(fs * 1.25);
  const M = g.mids = obMids(s, g, h), labs = g.labs || (g.labs = []), C = g.C, up = s.side < 0;
  if (!M.length) return;
  const ov = (a, b) => a.x < b.x + b.w + 2 && a.x + a.w + 2 > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const dot = { x: g.nowX - 6, y: g.y(s.l) - 6, w: 12, h: 12 };
  const onCandle = r => {
    for (let k = Math.max(g.k0, C.off); k < C5N; k++) {
      const xa = g.xl(k); if (xa > r.x + r.w) break;
      if (xa + g.pitch < r.x || !(C.h[k] === C.h[k])) continue;
      if (r.y < g.y(C.l[k]) + 1 && r.y + r.h > g.y(C.h[k]) - 1) return true;
    }
    return false;
  };
  M.forEach(m => {
    const w = Math.ceil(obMeasure(`800 ${kfs}px ${FONT_UI}`, m.key) + 3 + obMeasure(`700 ${fs}px ${FONT_NUM}`, inr(m.p)) + 2);
    const ly = g.y(m.p), x0 = Math.round(clamp(g.xl(m.k), g.x0, g.nowX)) + 2, xe = Math.floor(g.nowX - 7 - w), st = Math.max(2, g.pitch);
    const free = ok => labs.every(o => !ov(ok, o)) && !ov(ok, dot) && ok.x >= g.x0 && ok.x + ok.w <= g.cw - 2 && ok.y >= 0 && ok.y + ok.h <= g.ch;
    let rc = null;
    for (const top of [up, !up]) {
      for (let x = x0; x <= xe && !rc; x += st) { const r = { x: Math.round(x), y: Math.round(top ? ly - 1 - h : ly + 1), w, h }; if (free(r) && !onCandle(r)) rc = r; }
      if (rc) break;
    }
    rc = rc || { x: xe, y: Math.round(up ? ly - 1 - h : ly + 1), w, h };
    labs.push(Object.assign(rc, { k: 'M', key: m.key, p: m.p, ly, d: rc.y + h / 2, lx: rc.x, fs, kfs }));
  });
}
// real day range + VWAP; for a pick the VWAP (known at each candle close) is laid onto the chart's slot scale
function obRealTape(s) {
  const x = s.x; s.dayH = x.hl[0]; s.dayL = x.hl[1]; s.vwapEnd = x.vw;
  if (x.k) x.k = obTape(x.k);
  s.vp = x.k ? obVolProfile(x.k) : null;
  s.ag = obAggrProfile(x.a);
  if (!x.k || !x.k.w.length) return;
  const w = x.k.w, n = Math.min(w.length, C5N), off = C5N - n, v = new Float64Array(NT + 1);
  for (let t = 0; t <= NT; t++) { const p = t / 5 - off; if (p <= 1) v[t] = w[0]; else if (p >= n) v[t] = w[n - 1]; else { const i = Math.ceil(p) - 1; v[t] = w[i - 1] + (w[i] - w[i - 1]) * (p - i); } }
  v[NT] = x.vw; s.vwap = v;
}
/* ---- real volume-at-price from the pick's 5-minute candles ----
   Each candle's traded volume is spread evenly across its high–low range (the standard approximation when only
   OHLCV is known). Nothing here is seeded or random. POC = the busiest price; the value area is the 70 % of the
   day's volume grown outward from the POC (standard market-profile rule), on VP_BINS fixed bins over the day range. */
const VP_BINS = 24;
function obVolProfile(k) {
  const H = k.h || [], L = k.l || [], V = k.v || [], n = Math.min(H.length, L.length, V.length);
  const cs = []; let lo = Infinity, hi = -Infinity, tot = 0;
  for (let i = 0; i < n; i++) {
    const h = +H[i], l = +L[i], v = +V[i];
    if (!(h >= l) || !Number.isFinite(h) || !Number.isFinite(l) || !(v > 0)) continue;
    cs.push([l, h, v]); lo = Math.min(lo, l); hi = Math.max(hi, h); tot += v;
  }
  if (!cs.length || !(tot > 0) || !(hi > lo)) return null;
  const vp = { cs, lo, hi, tot, n: cs.length };
  const bw = (hi - lo) / VP_BINS, bins = new Float64Array(VP_BINS);
  for (let j = 0; j < VP_BINS; j++) bins[j] = obVolIn(vp, lo + j * bw, lo + (j + 1) * bw);
  let poc = 0; for (let j = 1; j < VP_BINS; j++) if (bins[j] > bins[poc]) poc = j;
  let a = poc, b = poc, acc = bins[poc];
  while (acc < 0.7 * tot && (a > 0 || b < VP_BINS - 1)) {
    const dn = a > 0 ? bins[a - 1] : -1, up = b < VP_BINS - 1 ? bins[b + 1] : -1;
    if (up >= dn) acc += bins[++b]; else acc += bins[--a];
  }
  vp.poc = lo + (poc + 0.5) * bw; vp.pocLo = lo + poc * bw; vp.pocHi = vp.pocLo + bw;
  vp.val = lo + a * bw; vp.vah = lo + (b + 1) * bw;
  return vp;
}
// volume traded inside the price band [a, b] (a < b)
function obVolIn(vp, a, b) {
  let v = 0;
  for (const [l, h, q] of vp.cs) {
    if (h <= a || l > b) continue;
    if (h === l) { v += q; continue; }                      // a flat candle: all of it at its one price
    const ov = Math.min(b, h) - Math.max(a, l); if (ov > 0) v += q * ov / (h - l);
  }
  return v;
}
/* ---- trade-side (aggressor) volume by price from the live feed (server: AggressorTracker.profile) ----
   b / s / u = buy / sell / unclassified volume in equal bins over [lo, hi]. Only covers the time since the feed
   started classifying (`since`), so it is drawn as a share of each row's candle volume, never on its own scale. */
function obAggrProfile(a) {
  if (!a || !Array.isArray(a.b) || !Array.isArray(a.s) || !a.b.length) return null;
  const n = a.b.length, lo = +a.lo, hi = +a.hi;
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo) return null;
  return { lo, hi, n, step: n > 1 || hi > lo ? (hi - lo) / n : 0, b: a.b.map(Number), s: a.s.map(Number),
    since: a.since || null, cov: +a.coveragePct || 0 };
}
// buy / sell volume the feed classified inside the price band [pa, pb)
function obAggrIn(ag, pa, pb) {
  let b = 0, s = 0;
  if (!ag.step) { if (ag.lo >= pa && ag.lo < pb) { b = ag.b[0]; s = ag.s[0]; } return { b, s }; }
  const i0 = Math.max(0, Math.floor((pa - ag.lo) / ag.step)), i1 = Math.min(ag.n - 1, Math.floor((pb - ag.lo) / ag.step));
  for (let i = i0; i <= i1; i++) {
    const a0 = ag.lo + i * ag.step, a1 = a0 + ag.step, ov = Math.min(pb, a1) - Math.max(pa, a0);
    if (ov <= 0) continue;
    const f = ov / ag.step; b += ag.b[i] * f; s += ag.s[i] * f;
  }
  return { b, s };
}
/* ---- real lane path (every stock): server `q` = { iv, t0, o, c[] } in basis points from the previous close ----
   The model's time axis runs t = 0..NT over the session so far (09:15 → now), so minute m = t · el / NT.
   Points: the first candle's open at its start, then each close at its candle's end; linear in between.
   The last point is pinned to the stock's current % so the lane ends exactly where the label says. */
function obRealPct(s) {
  const q = s.q;
  if (!q || !Array.isArray(q.c) || q.c.length < 2) return null;
  // a path must start at the open: one that starts mid-session (no backfill yet, ticks only) would
  // have to be drawn flat for the missing time, which is not the real path either
  if ((q.t0 || 555) > 555) return null;
  const iv = q.iv || 3, start = (q.t0 || 555) - 555;
  const tm = [start], v = [(q.o ?? q.c[0]) / 100];
  for (let i = 0; i < q.c.length; i++) { tm.push(start + iv * (i + 1)); v.push(q.c[i] / 100); }
  const el = obEl(), pct = new Float64Array(NT + 1);
  let j = 0;
  for (let t = 0; t <= NT; t++) {
    const m = t * el / NT;
    while (j < tm.length - 2 && tm[j + 1] < m) j++;
    if (m <= tm[0]) pct[t] = v[0];
    else if (m >= tm[tm.length - 1]) pct[t] = v[v.length - 1];
    else { const f = (m - tm[j]) / (tm[j + 1] - tm[j] || 1); pct[t] = v[j] + (v[j + 1] - v[j]) * clamp(f, 0, 1); }
  }
  // ease the last ~3 minutes onto the live %, so the lane's end matches the printed change
  const tail = Math.max(1, Math.round(3 * NT / Math.max(el, 1))), d = s.c - pct[NT];
  for (let k = 0; k <= tail; k++) { const t = NT - tail + k; if (t >= 0) pct[t] += d * (k / tail); }
  pct[NT] = s.c;
  return pct;
}
// a pick's sparkline from its real candles (open → each close, over the session so far)
function obRealPath(s) {
  const k = s.x.k, c = k.c, n = c.length, sc = obEl() / NT / (k.iv || 5), P = new Float64Array(NT + 1);
  for (let t = 0; t <= NT; t++) { const p = Math.min(t * sc, n), i = Math.min(Math.floor(p), n - 1), a = i ? c[i - 1] : k.o[0]; P[t] = a + (c[i] - a) * (p - i); }
  s.P = P;
}
// popup chart for a contender: the same ticket chart, drawn from the pick's tape or fetched on open.
// The box keeps its height while loading so the popup never jumps.
function obInspectorChart(parent, s, w, h, T, kk, stack) {
  if (!s.L || s.event) return;
  const side = s.side, box = el('div', 'ichart', parent);
  css(box, { width: w, height: h });
  box.style.setProperty('--sc', SC[side]); box.style.setProperty('--hi', SCHI[side]); box.style.setProperty('--hot', SCHOT[side]);
  const draw = () => {
    if (!box.isConnected || box.firstChild) return;
    const chip = chipSpec(s, T, true, h), inv = stack ? 1 : 1 / (S.s || 1);
    buildChart(box, s, w, h, { x: 0, y: 0, vp: false, gutW: chip.w + 2, projW: 20, chip, compact: true, k: kk, T,
      padT: 3, padB: 3 + (stack ? 11 : Math.max(9 * T, 9 * inv)), timeAxis: true, vwapTag: false, legend: '', stack, mids: true });
  };
  draw();
}
/* peek mode (user request: hovering a stock on the Home page opens this same popup). Home loads the page hidden with
   ?peek=1: the snapshot is modelled as usual, but there is no stage, no build show and no animation. The parent asks
   for a stock's popup ({t:'ob-peek', sym, face}: face = the side the popup's accent edge faces), it is drawn exactly
   as a tile's popup is, and its size goes back ({t:'ob-peek-size'}) so the parent sizes and places the frame. */
const OB_PEEK = !!window.OB_PEEK, PEEK_PAD = 24;   // room around the popup for its shadow
let PEEK = null;
function obPeekBoot() {
  const R = document.documentElement, st = $('#stage'), i = $('#inspector');
  R.classList.add('peek'); st.classList.remove('pre');
  try { M = buildModel(OBF_FEED.data); } catch (e) { console.warn('model failed', e); return; }
  S.s = 1; S.tx = 1; S.stacked = false; S.dpr = Math.min(2, window.devicePixelRatio || 1); S.k = S.dpr;
  R.style.setProperty('--tx', 1); st.style.setProperty('--tx', 1);
  css(i, { left: PEEK_PAD, top: PEEK_PAD });
  if (window.ResizeObserver) new ResizeObserver(obPeekSize).observe(i);   // late fonts can change its height
  window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.t === 'ob-peek') obPeek(e.data); });
  try { parent.postMessage({ t: 'ob-peek-ready' }, location.origin); } catch (e) { }
}
function obPeekSize() {
  const i = $('#inspector'), on = !!PEEK && i.classList.contains('on');
  try { parent.postMessage({ t: 'ob-peek-size', sym: PEEK && PEEK.sym, on, pad: PEEK_PAD, w: on ? i.offsetWidth + 2 * PEEK_PAD : 0, h: on ? i.offsetHeight + 2 * PEEK_PAD : 0 }, location.origin); } catch (e) { }
}
function obPeek(q) {
  const s = q && q.sym && M && M.bySym[q.sym];
  PEEK = s ? { t: 'ob-peek', sym: q.sym, face: q.face } : null;
  if (!s) { hideInspector(); obPeekSize(); return; }
  if (OBF_FEED.load && Date.now() - (OBF_FEED.at || 0) > 60000) OBF_FEED.load();   // stale: refetch, the popup redraws when it lands
  showInspector(s);
  $('#inspector').dataset.face = q.face === 'r' ? 'r' : 'l';
  obPeekSize();
}

/* ================= data model (deterministic synthetic) ================= */
const NT = 375; // 1-min steps 09:15 -> 15:30
function buildModel(D) {
  const M = { D };
  const sideMode = (D.meta && D.meta.filter && D.meta.filter.side) || (window.OBF_FEED && window.OBF_FEED.filter && window.OBF_FEED.filter.side) || "ALL";
  let rawList = D.stocks.map(s => Object.assign({}, s));
  if (sideMode === "BULL") {
    rawList = rawList.filter(s => s.g === "bull");
  } else if (sideMode === "BEAR") {
    rawList = rawList.filter(s => s.g === "bear");
  }
  const stocks = rawList;
  M.sideMode = sideMode;
  const bySym = {}; stocks.forEach(s => bySym[s.s] = s);
  const secMap = {}; D.sectors.forEach(x => secMap[x.sec] = x);
  M.bySym = bySym; M.secMap = secMap; M.stocks = stocks;

  /* ---- lanes / ranks ---- */
  const lanes = stocks.slice().sort((a, b) => b.p - a.p);
  lanes.forEach((s, k) => { s.lane = k; s.side = s.g === 'bull' ? 1 : -1; });
  M.lanes = lanes;
  const bulls = lanes.filter(s => s.side > 0);
  const bears = lanes.filter(s => s.side < 0).reverse(); // strongest (lowest p) first
  bulls.forEach((s, i) => s.rank = i + 1);
  // one threshold both ways: a move of 10% or more (−10.00% is an event, +10.00% a surge)
  let br = 0; bears.forEach(s => { s.event = Math.abs(s.c) >= 10; if (s.event) s.rank = 0; else s.rank = ++br; });
  // +10% up-moves are flagged "surge" (drawn in cyan) but stay ordinary bulls and picks;
  // −10% down-moves stay "event" names (amber, EVENT RISK · NO TRADE)
  bulls.forEach(s => { s.event = false; s.surge = s.c >= 10; });
  bears.forEach(s => { s.surge = false; });
  M.eventSym = (bears.find(s => s.event) || {}).s || '';
  M.eventSyms = bears.filter(s => s.event).map(s => s.s);
  M.nBull = bulls.length; M.nBear = bears.filter(s => !s.event).length; // 59 / 149 (+1 event)
  M.bulls = bulls; M.bears = bears;
  M.nBullAll = bulls.length; M.nBearAll = bears.length; // 59 / 150
  const sortMode = (D.meta && D.meta.filter && D.meta.filter.sort) || (window.OBF_FEED && window.OBF_FEED.filter && window.OBF_FEED.filter.sort) || "MAX_GAINS";
  stocks.forEach(s => {
    s.sel = !!s.top;
    const realScore = sortMode === "SETUP_SCORE"
      ? (typeof s.setupScore === "number" ? s.setupScore : s.strengthScore)
      : (typeof s.strengthScore === "number" ? s.strengthScore : s.setupScore);
    s.conv = typeof realScore === "number"
      ? Math.round(clamp(realScore, 0, 100))
      : (s.rank ? Math.round(97 - 1.4 * (s.rank - 1)) : 0);
  });

  /* ---- base price ---- */
  stocks.forEach(s => {
    // one reference price per stock, derived from the two mandated numbers (c, l): the previous close.
    // The feed's cp is measured from the 09:16 open while c is measured from the previous close, so
    // showing cp next to c would not reconcile (ICICIPRULI +11.80 on 452.70 is +2.61%, not +3.53%).
    // pts = l − base therefore always agrees with the printed %; the path, the first candle and the
    // plume all start from this same base, so every chart's net move equals the printed %.
    const ok = Math.sign(s.l - s.o) === Math.sign(s.c) && s.l !== s.o;
    s.derived = !ok; s.base = s.c ? s.l / (1 + s.c / 100) : s.l; s.pts = (ok && typeof s.cp === 'number') ? s.cp : s.l - s.base; // show the feed's real pts where it is consistent
  });

  /* ---- market factor: none (no index is tracked), so every stock path's shared leg is flat ---- */
  const m = new Float64Array(NT + 1);

  /* ---- sector factors ---- */
  const secF = {};
  D.sectors.forEach(x => { secF[x.sec] = bridge(rng(x.sec, 'sec'), NT, 0.25 * Math.abs(x.chg) + 0.1, 6); });

  /* ---- stock % paths ---- */
  const e = new Float64Array(NT + 1); for (let t = 0; t <= NT; t++) e[t] = 0.35 + 0.65 * smoothstep(0.15, 0.40, t / NT);
  const Mdev = new Float64Array(NT + 1); for (let t = 0; t <= NT; t++) Mdev[t] = m[t] - m[NT] * t / NT;
  // per-stock reaction lag to the market leg (−8…+22 min), bridge-corrected so it stays 0 at both ends:
  // the tape's 11:15 air-pocket reaches each name at its own moment instead of as one curtain
  const lagged = lag => {
    const o = new Float64Array(NT + 1), at = x => { x = clamp(x, 0, NT); const i = Math.floor(x), f = x - i; return i >= NT ? Mdev[NT] : Mdev[i] + (Mdev[i + 1] - Mdev[i]) * f; };
    for (let t = 0; t <= NT; t++) o[t] = at(t - lag);
    const a = o[0], b = o[NT]; for (let t = 0; t <= NT; t++) o[t] -= a * (1 - t / NT) + b * t / NT;
    return o;
  };
  stocks.forEach(s => {
    const r = rng(s.s, 'path');
    s.beta = 0.6 + 0.7 * r(); s.sig = 0.35 + 0.25 * Math.abs(s.c); s.rr = r();
    s.B = bridge(rng(s.s, 'bb'), NT, 1, 6);
    const rt = rng(s.s, 'stagger');
    s.Mlag = lagged(-8 + 30 * rt());
    if (s.sel && !s.event) {
      // breakout time: seeded, only mildly biased to strength (stronger a little earlier); spread ~10:30 → 13:00
      const frac = (s.rank - 1) / 19;
      s.ub = clamp(0.20 + 0.40 * (0.3 * frac + 0.7 * rng(s.s, 'ub')()), 0.2, 0.6);
    } else {
      // herd: each name drifts, then breaks down (or out) on its own clock, 10:15 → 13:30
      const tbLo = 0.16 + 0.11 * smoothstep(0.6, 1.5, Math.abs(s.c)); // big movers wait for the neck to close
      s.tb = tbLo + (0.68 - tbLo) * Math.pow(rt(), 0.9);
      s.tw = 0.07 + 0.09 * rt();           // 26–60 min wide — a slope, not a cliff
      s.tA = 0.30 + 0.25 * rt();           // share of the move that is steady drift
      s.rr2 = rt();
    }
  });
  const sig = x => 1 / (1 + Math.exp(-x));
  const F = (s, u) => {
    if (s.sel && !s.event) {
      const ub = s.ub, d = 0.05;
      if (u < ub) return 0.12 * smoothstep(0, ub, u);
      if (u < ub + d) { const x = (u - ub) / d; return 0.12 + 0.45 * x * x * x * (x * (6 * x - 15) + 10); } // softened impulse
      return 0.57 + 0.43 * smoothstep(ub + d, 1, u);
    }
    // drift (u^γ) + a staggered logistic leg normalised to 0 at the open and 1 at the close
    const a0 = sig(-s.tb / s.tw), a1 = sig((1 - s.tb) / s.tw);
    const leg = (sig((u - s.tb) / s.tw) - a0) / (a1 - a0);
    return s.tA * Math.pow(u, 0.7 + 0.6 * s.rr) + (1 - s.tA) * leg;
  };
  let damp = 1;
  const genPaths = () => {
    stocks.forEach(s => {
      const pct = new Float64Array(NT + 1);
      if (s.event) {
        const r = rng(s.s, 'crash'); const nz = bridge(r, NT, .6, 2);
        for (let t = 0; t <= NT; t++) {
          let v;
          if (t <= 123) v = -1.1 * smoothstep(0, 123, t) + 0.15 * Math.sin(t / 9) * (t / 123) * (1 - t / 123) * 4;
          else if (t <= 129) { const f = (t - 123) / 6; v = -1.1 + (-23 + 1.1) * (1 - Math.pow(1 - f, 2)); }
          else { const f = (t - 129) / (NT - 129); v = -23 + (s.c + 23) * Math.pow(f, 0.8) + nz[t] * (t < NT ? 1 : 0); }
          pct[t] = v;
        }
        pct[NT] = s.c; s.pct = pct; return;
      }
      const S = secF[s.sec];
      for (let t = 0; t <= NT; t++) {
        const u = t / NT;
        pct[t] = s.c * F(s, u) + (s.beta * damp * s.Mlag[t] + (S ? S[t] : 0) + 0.5 * s.sig * damp * s.B[t]) * e[t];
      }
      pct[0] = 0; pct[NT] = s.c; s.pct = pct;
    });
  };
  for (let pass = 0; pass < 4; pass++) {
    genPaths();
    const tMax = Math.floor(0.26 * NT); let ok = 0;
    stocks.forEach(s => { let mx = 0; for (let t = 0; t <= tMax; t++) mx = Math.max(mx, Math.abs(s.pct[t])); if (mx <= 0.6) ok++; });
    M.neckOk = ok / stocks.length;
    if (M.neckOk >= 0.95) break;
    damp *= 0.85;
  }
  // real paths replace the modelled ones wherever the feed has candles (prices, VWAP and the lanes follow)
  let nReal = 0;
  stocks.forEach(s => { const r = obRealPct(s); if (r) { s.pctReal = r; s.pct = Float64Array.from(r); nReal++; } });
  M.realLanes = nReal;

  /* ---- price paths ---- */
  stocks.forEach(s => {
    const P = new Float64Array(NT + 1);
    for (let t = 0; t <= NT; t++) P[t] = s.c ? s.base + (s.l - s.base) * s.pct[t] / s.c : s.l * (1 + s.pct[t] / 100);
    P[NT] = s.l; s.P = P;
  });

  /* ---- levels (selected) ---- */
  stocks.forEach(s => {
    if (s.event) return;
    if (s.x) { s.L = obLevels(s.x); s.ATR = s.x.a; return; }
    const l = s.l, ATR = l * (0.012 + 0.0015 * Math.min(Math.abs(s.c), 6)); s.ATR = ATR;
    const L = {};
    if (s.side > 0) {
      L.obLo = tick(l - 0.80 * ATR); L.obHi = tick(l - 0.35 * ATR);
      L.eLo = L.obHi; L.eHi = l; L.E = tick((L.eLo + L.eHi) / 2);
      L.SL = tick(L.obLo - 0.15 * ATR); L.R = L.E - L.SL; L.T1 = tick(L.E + 1.6 * L.R); L.T2 = tick(L.E + 2.8 * L.R);
      L.oppLo = L.T2 + 0.1 * ATR; L.oppHi = L.T2 + 0.45 * ATR;
    } else {
      L.obLo = tick(l + 0.35 * ATR); L.obHi = tick(l + 0.80 * ATR);
      L.eLo = l; L.eHi = L.obLo; L.E = tick((L.eLo + L.eHi) / 2);
      L.SL = tick(L.obHi + 0.15 * ATR); L.R = L.SL - L.E; L.T1 = tick(L.E - 1.6 * L.R); L.T2 = tick(L.E - 2.8 * L.R);
      L.oppHi = L.T2 - 0.1 * ATR; L.oppLo = L.T2 - 0.45 * ATR;
    }
    L.risk = L.R / L.E * 100; L.rr = Math.abs(L.T2 - L.E) / L.R;
    s.L = L;
  });

  /* ---- last-leg sculpt ---- */
  stocks.forEach(s => {
    if (s.event) return;
    if (!s.sel) { s.ub = s.tb || 0.35; s.kOB = 18; return; }
    const L = s.L, r = rng(s.s, 'sculpt');
    const ubT = (s.ub + 0.05) * NT;
    const kMin = Math.max(16, Math.ceil((ubT + 42) / 15));
    let kOB = kMin <= 20 ? kMin + Math.floor(r() * (21 - kMin)) : 20;
    kOB = clamp(kOB, 16, 20); s.kOB = kOB;
    const tK = 15 * kOB, tS = tK - 30;
    const zl = L.obLo, zh = L.obHi, zr = zh - zl;
    const openF = s.side > 0 ? 0.7 : 0.3, closeF = s.side > 0 ? 0.3 : 0.7;
    const P0 = s.P[tS];
    const ext = s.l + s.side * 0.2 * s.ATR;
    const nz = bridge(r, NT, s.ATR * 0.10, 1);
    const scr = new Float64Array(NT + 1);
    const dipF = s.side > 0 ? 0.12 : 0.88, peakF = s.side > 0 ? 0.88 : 0.12;
    for (let t = tS; t <= NT; t++) {
      let v;
      if (t < tK) { const f = smoothstep(tS, tK, t); v = lerp(P0, zl + openF * zr, f) + nz[t] * 0.6 * Math.sin(Math.PI * f); }
      else if (t <= tK + 15) {
        const f = (t - tK) / 15; let g;
        // open -> brief poke toward the far side -> dip -> close
        if (f < 0.25) g = lerp(openF, peakF * 0.5 + openF * 0.5, f / 0.25);
        else if (f < 0.7) g = lerp(peakF * 0.5 + openF * 0.5, dipF, (f - 0.25) / 0.45);
        else g = lerp(dipF, closeF, (f - 0.7) / 0.3);
        v = zl + clamp(g, 0.06, 0.94) * zr;
      }
      else if (t <= tK + 45) { const f = (t - tK - 15) / 30; const g = 1 - Math.pow(1 - f, 2.2); v = lerp(zl + closeF * zr, ext, g) + nz[t] * 0.5 * Math.sin(Math.PI * f); }
      else { const f = (t - tK - 45) / (NT - tK - 45); v = lerp(ext, s.l, smoothstep(0, 1, f)) + nz[t] * 0.8 * Math.sin(Math.PI * f); }
      scr[t] = v;
    }
    for (let t = tS; t <= NT; t++) { const w = smoothstep(tS, tS + 10, t); s.P[t] = (1 - w) * s.P[t] + w * scr[t]; }
    s.P[NT] = s.l;
    s.pctRaw = Float64Array.from(s.pct);
    for (let t = tS; t <= NT; t++) s.pct[t] = (s.P[t] - s.base) / (s.l - s.base) * s.c;
    s.pct[NT] = s.c;
    // plume path: keep only a hint of the late OB retest (the warped axis turns it into tall spikes), and
    // draw the breakout leg as a sculpted ~2-hour slope (the warped axis turns a 19-min impulse into a cliff).
    s.pctPlume = new Float64Array(NT + 1);
    const ub = s.ub, a = Math.min(0.1, ub - 0.06), b = 0.2;
    const Fs = u => {
      if (u < ub - a) return 0.12 * smoothstep(0, ub - a, u);
      if (u < ub + b) { const x = (u - ub + a) / (a + b); return 0.12 + 0.45 * x * x * (3 - 2 * x); }
      return 0.57 + 0.43 * smoothstep(ub + b, 1, u);
    };
    s.ubPlume = ub - a; s.ubPlumeEnd = ub + b;
    for (let t = 0; t <= NT; t++) { const u = t / NT; s.pctPlume[t] = s.pctRaw[t] + s.c * (Fs(u) - F(s, u)) + 0.3 * (s.pct[t] - s.pctRaw[t]); }
    s.pctPlume[0] = 0; s.pctPlume[NT] = s.c;
  });

  /* ---- OHLC / volume / VWAP / VAP ---- */
  stocks.forEach(s => computeStockOhlc(s, Boolean(s.sel || s.x)));
  // candles (15m) for selected
  stocks.forEach(s => {
    if (!s.sel) return;
    const cs = [];
    for (let k = 0; k < 25; k++) {
      let o = s.O[15 * k + 1], c = s.C[15 * k + 15], h = -1e18, l = 1e18, v = 0;
      for (let t = 15 * k + 1; t <= 15 * k + 15; t++) { h = Math.max(h, s.H[t]); l = Math.min(l, s.Lo[t]); v += s.V[t]; }
      cs.push({ o, h, l, c, v });
    }
    s.candles = cs;
    if (!s.event) {
      // origin OB = last opposite candle before the ub impulse
      const kub = Math.floor(s.ub * NT / 15);
      let ko = -1; for (let k = kub; k >= 0; k--) { const cd = cs[k]; if (s.side > 0 ? cd.c < cd.o : cd.c > cd.o) { ko = k; break; } }
      if (ko < 0) ko = Math.max(0, kub - 1);
      s.kOrigin = ko;
      // force OB candle direction/levels exactly (open 70% close 30% for BUY)
      const cd = cs[s.kOB], zr = s.L.obHi - s.L.obLo;
      cd.o = s.L.obLo + (s.side > 0 ? 0.7 : 0.3) * zr; cd.c = s.L.obLo + (s.side > 0 ? 0.3 : 0.7) * zr;
      cd.h = Math.min(cd.h, s.L.obHi); cd.l = Math.max(cd.l, s.L.obLo);
    }
  });
  // volume-at-price
  const vap = (s, nb) => {
    const bins = new Float64Array(nb); const lo = s.dayL, hi = s.dayH, rg = hi - lo || 1;
    for (let t = 1; t <= NT; t++) {
      const a = (s.Lo[t] - lo) / rg * nb, b = (s.H[t] - lo) / rg * nb; const span = Math.max(b - a, 1e-6);
      for (let k = Math.max(0, Math.floor(a)); k <= Math.min(nb - 1, Math.floor(b)); k++) {
        const ov = Math.min(b, k + 1) - Math.max(a, k); if (ov > 0) bins[k] += s.V[t] * ov / span;
      }
    }
    let mx = 0, poc = 0; for (let k = 0; k < nb; k++) if (bins[k] > mx) { mx = bins[k]; poc = k; }
    for (let k = 0; k < nb; k++) bins[k] /= mx || 1;
    return { bins, poc, lo, hi }; // bin 0 = low price
  };
  stocks.forEach(s => { if (s.sel) { s.vap18 = vap(s, 18); s.vap24 = vap(s, 24); } });

  /* ---- OI / delta / build-up / pips ---- */
  const vols = stocks.map(s => s.volTot).sort((a, b) => b - a); const q1 = vols[Math.floor(vols.length / 4)];
  stocks.forEach(s => {
    const r = rng(s.s, 'oi');
    const rb = r();
    if (s.bu) s.bu = String(s.bu).trim().toUpperCase().replace(/\bBUILDUP$/, 'BUILD-UP');
    if (!s.bu) { if (s.side > 0) s.bu = rb < .70 ? 'LONG BUILD-UP' : 'SHORT COVERING'; else s.bu = rb < .70 ? 'SHORT BUILD-UP' : 'LONG UNWINDING'; }
    const mag = 3 + 11 * Math.min(1, Math.abs(s.c) / 3.5) + 4 * (r() - .5);
    s._oiMag = mag;
    // Δ: the feed's real rupee order flow (crore) when present; the modelled value only as a fallback
    s.deltaReal = typeof s.flowCr === 'number';
    s.delta = s.deltaReal ? s.flowCr : Math.sign(s.c) * s.w * 12000 * (0.5 + Math.abs(s.c));
  });
  const setOI = s => {
    // real OI change when the feed has it; otherwise the modelled magnitude, flagged so the readout can say so
    if (s.f && typeof s.f.oi === 'number') { s.oi = s.f.oi; s.oiReal = true; return; }
    s.oiReal = false;
    s.oi = (s.bu === 'LONG BUILD-UP' || s.bu === 'SHORT BUILD-UP' || s.bu === 'LONG BUILDUP' || s.bu === 'SHORT BUILDUP') ? s._oiMag : -s._oiMag;
  };
  stocks.forEach(setOI);

  /* ---- picks (rule: top-3 by rank, no events, max 2 per sector) ---- */
  const pickSide = list => {
    const out = [], cnt = {};
    for (const s of list) { if (s.event) continue; if ((cnt[s.sec] || 0) >= 2) { s.secCap = true; continue; } out.push(s); cnt[s.sec] = (cnt[s.sec] || 0) + 1; if (out.length === 3) break; }
    return out;
  };
  M.buyPicks = pickSide(bulls); M.sellPicks = pickSide(bears);
  // non-pick setups: T2 anchors to structure (the next opposing pool), so R:R varies by name (2.1 – 3.4);
  // the six tickets keep the exact §3.6 levels (1 : 2.8)
  const pickSet = new Set([...M.buyPicks, ...M.sellPicks]);
  stocks.forEach(s => {
    if (!s.L || s.x || pickSet.has(s)) return;
    const L = s.L, m = 2.1 + 1.3 * rng(s.s, 'rr')(), sd = s.side;
    L.T2 = tick(L.E + sd * m * L.R); if (sd * (L.T2 - L.T1) <= 0) L.T2 = tick(L.T1 + sd * 0.4 * L.R);
    L.oppLo = sd > 0 ? L.T2 + 0.1 * s.ATR : L.T2 - 0.45 * s.ATR; L.oppHi = sd > 0 ? L.T2 + 0.45 * s.ATR : L.T2 - 0.1 * s.ATR;
    L.rr = Math.abs(L.T2 - L.E) / L.R;
  });
  M.buyPicks.forEach((s, i) => { s.pick = i + 1; if (!s.bu) s.bu = 'LONG BUILD-UP'; setOI(s); });
  M.sellPicks.forEach((s, i) => { s.pick = i + 1; if (!s.bu) s.bu = 'SHORT BUILD-UP'; setOI(s); });
  stocks.forEach(s => {
    const sec = secMap[s.sec]; const sc = sec ? sec.chg : 0;
    s.secChg = sc;
    s.pips = typeof s.flowAgree === 'number'
      ? Array.from({ length: Math.max(1, Math.min(5, s.flowTotal || 5)) }, (_, i) => i < s.flowAgree)
      : [
          Math.abs(2 * s.p - 1) >= 0.9,
          s.side > 0 ? (s.bu === 'LONG BUILD-UP' || s.bu === 'LONG BUILDUP') : (s.bu === 'SHORT BUILD-UP' || s.bu === 'SHORT BUILDUP'),
          s.vwapHold,
          Math.sign(sc) === s.side || Math.abs(s.c - sc) >= 1.5,
          s.w >= 0.9 || s.volTot >= q1,
        ];
  });

  /* ---- mosaic columns ---- */
  const colsFor = (list, picks, isBull) => {
    const sel = list.filter(s => s.sel && !s.event);
    const rest = sel.filter(s => !picks.includes(s));
    const c2 = rest.slice(0, 4), c3 = rest.slice(4, 9), c4 = rest.slice(9);
    const c1 = picks.slice();
    if (!isBull) { const ev = list.filter(s => s.sel && s.event).slice(0, 3); c1.push(...ev); }   // every event name gets a row (max 3)
    return { c1, c2, c3, c4 };
  };
  M.mos = { bull: colsFor(bulls, M.buyPicks, true), bear: colsFor(bears, M.sellPicks, false) };
  // the picks' paths were sculpted above for the funnel story; a real path always wins on the lane
  stocks.forEach(s => {
    if (s.pctReal) { s.pct = Float64Array.from(s.pctReal); s.pctPlume = Float64Array.from(s.pctReal); }
    else if (!s.pctPlume) s.pctPlume = s.pct;
  });
  // the funnel's order-block box and the thread's "breakout" brightening sit at the real block's
  // candle (server tape: k.b = the block candle's index in 5-minute bars from 09:15), not at the
  // model's breakout time
  stocks.forEach(s => {
    const k = s.pctReal && s.x && s.x.k; const b = k ? Number(k.b) : -1;
    if (!(b >= 0)) return;
    const u = clamp(((b + 1) * (k.iv || 5)) / Math.max(1, obEl()), 0.02, 1);
    s.ubPlume = u; s.ubPlumeEnd = Math.min(1, u + 0.08);
  });
  stocks.forEach(s => { if (s.x && s.x.k) obRealPath(s); });
  M.selected = stocks.filter(s => s.sel);
  return M;
}

/* ================= layout(Hd): every rect & y ================= */
const CREST2_DY = 46;
function layout(Hd, M) {
  const W = Math.max(1920, (S && S.W) || 1920);
  const G = { Hd, W };
  // text-lifted screens (S.crest2) give the index grid its own crest row, so the plume starts lower
  G.crest2 = !!S.crest2; G.T0 = 96; G.T1 = Hd - 12; G.P = (G.T1 - G.T0) / Math.max(1, M.lanes.length); G.yT = G.T0 + M.nBullAll * G.P;
  G.bandTop = 8; G.bandBot = Hd - 8;
  G.nEv = M.mos.bear.c1.filter(s => s.event).length; G.anomRow = G.nEv > 0;
  if (M.sideMode === "BULL") {
    G.bullH = G.bandBot - G.bandTop;
    G.yS = G.bandBot + 14;
    G.bearTop = G.bandBot + 28;
    G.bearH = 0;
  } else if (M.sideMode === "BEAR") {
    G.bullH = 0;
    G.yS = G.bandTop - 14;
    G.bearTop = G.bandTop;
    G.bearH = G.bandBot - G.bandTop;
  } else {
    G.bullH = Math.round((G.bandBot - G.bandTop - 28) * Math.max(0.42, 0.5 - 0.0239 * G.nEv));
    G.yS = G.bandTop + G.bullH + 14; G.bearTop = G.bandTop + G.bullH + 28; G.bearH = G.bandBot - G.bearTop;
  }
  G.A = { x0: 66, x1: 590 }; G.nowX = 590; G.gateX = 690; G.lensX1 = 810; G.C = { x0: 810, x1: 1340 }; G.D = { x0: 1368, x1: W - 16 };
  G.reactor = { x: 1354, y: G.yS };
  G.cols = { c4: { x: 810, w: 94 }, c3: { x: 910, w: 114 }, c2: { x: 1030, w: 132 }, c1: { x: 1168, w: 172 } };
  // text-lifted screens: #1 keeps ~1.4x the #2/#3 height (not ~1.6x) so the lifted #2/#3 text keeps a full chip column
  const k1 = G.crest2 ? 0.41 : 0.4435, k1b = G.crest2 ? 0.37 : 0.403;
  const h1 = G.bullH > 0 ? Math.max(200, Math.round(G.bullH * k1)) : 0; let rem = Math.max(0, G.bullH - h1 - 12); const h2 = Math.round(rem * 0.512), h3 = rem - h2;
  const hA = 44, region = Math.max(0, G.bearH - G.nEv * (hA + 6)); const h1b = G.bearH > 0 ? Math.max(200, Math.round(G.bearH * (G.anomRow ? k1b : k1))) : 0; rem = Math.max(0, region - h1b - 12); const h2b = Math.round(rem * 0.508), h3b = rem - h2b;
  G.tk = { h1, h2, h3, h1b, h2b, h3b, hA };
  G.laneY = k => G.T0 + (k + 0.5) * G.P;
  // tiles
  G.tiles = [];
  const fillCol = (list, key, y0, H, fromTop) => {
    const col = G.cols[key]; const n = list.length; if (!n) return;
    const mx = Math.max(...list.map(s => Math.abs(s.c)));
    const wts = list.map(s => 0.6 + 0.4 * Math.abs(s.c) / mx); const sum = wts.reduce((a, b) => a + b, 0);
    const avail = H - (n - 1) * 6; let hs = wts.map(w => Math.round(avail * w / sum)); hs[hs.length - 1] += avail - hs.reduce((a, b) => a + b, 0);
    // order: bull top=strongest (list is strongest first); bear: from spine down weakest first
    const ordered = fromTop ? list.map((s, i) => [s, hs[i]]) : list.map((s, i) => [s, hs[i]]).reverse();
    let y = y0; ordered.forEach(([s, h]) => { G.tiles.push({ s, key, x: col.x, y, w: col.w, h, side: s.side }); y += h + 6; });
  };
  const mb = M.mos.bull, me = M.mos.bear;
  ['c4', 'c3', 'c2'].forEach(k => { fillCol(mb[k], k, G.bandTop, G.bullH, true); fillCol(me[k], k, G.bearTop, G.bearH, true); });
  // c1 bull
  { let y = G.bandTop; const hs = [h1, h2, h3]; mb.c1.forEach((s, i) => { G.tiles.push({ s, key: 'c1', x: 1168, y, w: 172, h: hs[i], side: 1, pick: i + 1 }); y += hs[i] + 6; }); }
  // c1 bear: from spine down #3, #2, #1, anomaly
  { const picks = me.c1.filter(s => !s.event), ev = me.c1.filter(s => s.event); const order = [[picks[0], h1b, 1], [picks[1], h2b, 2], [picks[2], h3b, 3]];
    let y = G.bearTop; order.forEach(([s, h, n]) => { if (!s) return; G.tiles.push({ s, key: 'c1', x: 1168, y, w: 172, h, side: -1, pick: n }); y += h + 6; });
    ev.forEach(s => { G.tiles.push({ s, key: 'c1', x: 1168, y, w: 172, h: hA, side: -1, event: true }); y += hA + 6; }); }
  G.tileBy = {}; G.tiles.forEach(t => { G.tileBy[t.s.s] = t; t.cy = t.y + t.h / 2; });
  // tickets row-aligned with c1 tiles
  G.tickets = G.tiles.filter(t => t.key === 'c1').map(t => ({ s: t.s, x: G.D.x0, y: t.y, w: G.D.x1 - G.D.x0, h: t.h, side: t.side, pick: t.pick, event: t.event, cy: t.cy }));
  G.ticketBy = {}; G.tickets.forEach(t => G.ticketBy[t.s.s] = t);
  // warped axis Q
  const kn = [];
  { const cv = M.lanes.map(s => s.c), pos = cv.filter(v => v > 0).sort((a, b) => b - a), neg = cv.filter(v => v <= 0).sort((a, b) => b - a);
    pos.forEach((v, i) => kn.push([v, G.T0 + (i + 0.5) * (G.yT - G.T0) / pos.length]));
    neg.forEach((v, i) => { if (i === neg.length - 1) v = Math.max(v, -4.0); kn.push([v, G.yT + (i + 0.5) * (G.T1 - G.yT) / neg.length]); }); }
  kn.push([0, G.yT]);
  // average ties
  const byV = new Map(); kn.forEach(([v, y]) => { const key = v.toFixed(4); if (!byV.has(key)) byV.set(key, [v, 0, 0]); const e = byV.get(key); e[1] += y; e[2]++; });
  let K = [...byV.values()].map(([v, ys, n]) => [v, ys / n]).sort((a, b) => b[0] - a[0]);
  // ensure monotone y
  for (let i = 1; i < K.length; i++) if (K[i][1] < K[i - 1][1]) K[i][1] = K[i - 1][1];
  G.knots = K;
  const vMax = K[0][0], vMin = K[K.length - 1][0];
  G.Q = v => {
    if (v >= vMax) return Math.max(G.T0, K[0][1] - (v - vMax) * 2);
    if (v <= vMin) return G.T1;
    let lo = 0, hi = K.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (K[mid][0] >= v) lo = mid; else hi = mid; }
    const [v0, y0] = K[lo], [v1, y1] = K[hi]; return y0 + (y1 - y0) * (v - v0) / (v1 - v0);
  };
  return G;
}

/* === stage-funnel.js === */
/* ================= stage core ================= */
const COL = {
  bull: '#19E58C', bullHi: '#7CFFC4', bullHot: '#C9FFE9', bullDeep: '#0E7A49', bullMute: '#1E9E6E',
  bear: '#FF3B5C', bearHi: '#FF9AA8', bearHot: '#FFD3DC', bearDeep: '#A3172E', bearMute: '#C23A52',
  spine: '#E8F1FF', nifty: '#F4F7FB', wall: '#2F6BFF', vwap: '#6FA3FF', neutral: '#3A4658', amber: '#FFB020', crash: '#FF6A4D', slate: '#4A5468',
  surge: '#3FE6FF',   // +10% up-moves (bear-side −10% events stay amber)
  ink: '#EEF3FA', ink2: '#9AA8BD', ink3: '#5E6C82', ink4: '#3F4B5E', hair: '#1A2433'
};
const SC = { 1: '25,229,140', '-1': '255,59,92' };
const SURGE_RGB = '63,230,255', EVENT_RGB = '255,176,32';
const SCHI = { 1: '124,255,196', '-1': '255,154,168' };
const SCHOT = { 1: '201,255,233', '-1': '255,211,220' };
const sideCol = (side, k = '') => COL[(side > 0 ? 'bull' : 'bear') + k];
const RAMP_A = {
  1: ramp([[0, '#05100C'], [.30, '#0A2B1F'], [.55, '#0F5E40'], [.80, '#1E9E6E'], [1, '#6FE0B4']]),
  '-1': ramp([[0, '#12060A'], [.30, '#3A0D17'], [.55, '#7E1A2C'], [.80, '#C23A52'], [1, '#F08A9C']])
};
const RAMP_C = {
  1: ramp([[0, '#0B3A2D'], [.5, '#19E58C'], [1, '#C9FFE9']]),
  '-1': ramp([[0, '#3E0C17'], [.5, '#FF3B5C'], [1, '#FFD3DC']])
};
const FONT_UI = "'Inter Tight',-apple-system,'SF Pro Display','Segoe UI',Roboto,sans-serif";
const FONT_NUM = "'JetBrains Mono','SF Mono',Menlo,Consolas,monospace";
const FONT_TK = "'Barlow Condensed','Arial Narrow','Roboto Condensed',sans-serif";

const S = { s: 1, dpr: 1, k: 1, W: 1920, Hd: 1080, tx: 1, stacked: false, reduced: false, tier3: true };
const $ = (sel, root = document) => root.querySelector(sel);
function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
function css(e, o) { for (const k in o) e.style[k] = typeof o[k] === 'number' && !/opacity|zIndex/.test(k) ? o[k] + 'px' : o[k]; return e; }

/* canvas placed in stage coords; ctx draws in stage coords */
function stageCanvas(parent, x, y, w, h, cls) {
  const cv = el('canvas', 'cv' + (cls ? ' ' + cls : ''), parent);
  css(cv, { left: x, top: y, width: w, height: h });
  const k = S.k; cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  const ctx = cv.getContext('2d'); ctx.setTransform(k, 0, 0, k, -x * k, -y * k);
  cv._x = x; cv._y = y; cv._w = w; cv._h = h;
  return { cv, ctx };
}
/* local canvas (0,0 origin) sized in css px with a scale factor */
function localCanvas(parent, w, h, scale, cls) {
  const cv = el('canvas', cls || '', parent);
  css(cv, { width: w, height: h });
  cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
  const ctx = cv.getContext('2d'); ctx.setTransform(scale, 0, 0, scale, 0, 0);
  cv._w = w; cv._h = h; cv._k = scale;
  return { cv, ctx };
}
let FILTER_OK = null;
function filterOk() {
  if (FILTER_OK !== null) return FILTER_OK;
  try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'blur(2px)'; FILTER_OK = c.filter === 'blur(2px)'; } catch (e) { FILTER_OK = false; }
  return FILTER_OK;
}
/* returns a blurred copy (same pixel size) of a canvas */
function blurCopy(src, px) {
  const out = document.createElement('canvas'); out.width = src.width; out.height = src.height;
  const o = out.getContext('2d');
  if (filterOk()) { o.filter = `blur(${px}px)`; o.drawImage(src, 0, 0); o.filter = 'none'; return out; }
  const f = Math.max(1, px / 1.2); const sm = document.createElement('canvas');
  sm.width = Math.max(1, Math.round(src.width / f)); sm.height = Math.max(1, Math.round(src.height / f));
  const sc = sm.getContext('2d'); sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = 'high'; sc.drawImage(src, 0, 0, sm.width, sm.height);
  o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high'; o.drawImage(sm, 0, 0, out.width, out.height);
  return out;
}
function fitFont(ctx, text, weight, family, size, minSize, maxW) {
  let fs = size; ctx.font = `${weight} ${fs}px ${family}`;
  while (fs > minSize && ctx.measureText(text).width > maxW) { fs -= 0.5; ctx.font = `${weight} ${fs}px ${family}`; }
  if (ctx.measureText(text).width <= maxW) return { fs, text };
  let t = text; while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return { fs, text: t + '…' };
}
/* shrink DOM text until it fits its width */
function fitDom(e, maxW, minPx) {
  let fs = parseFloat(getComputedStyle(e).fontSize);
  let guard = 40;
  while (e.scrollWidth > maxW + 0.5 && fs > minPx && guard--) { fs -= 0.5; e.style.fontSize = fs + 'px'; }
}
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function glowSprite(rgb, r) {
  const c = document.createElement('canvas'); const d = Math.ceil(r * 2 * 2); c.width = c.height = d; const x = c.getContext('2d');
  const g = x.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2);
  g.addColorStop(0, `rgba(255,255,255,1)`); g.addColorStop(.18, `rgba(${rgb},.95)`); g.addColorStop(.45, `rgba(${rgb},.35)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, d, d); return c;
}

/* ================= funnel axis: % change, each side filling its own space =================
   The zero line sits at the bullish / bearish split by count (yT = T0 + nBull × P): 123 bulls and
   95 bears give the bulls 123/218 of the height above it. Above zero, 0% … the day's highest % maps
   onto zero line … top edge; below zero, 0% … the lowest % onto zero line … bottom edge. So the
   highest name touches the top, the lowest the bottom, and each side uses all of its own space.
   Within a side the scale is linear, so a lane keeps the shape of its price chart; the two sides
   have their own px-per-%, so compare % across sides by the axis labels, not by distance.
   The highest / lowest are over every lane's whole path (and every current %), so nothing clips.
   Idempotent: every zone-A entry point calls it, whoever builds G. G.Qrank keeps the rank map. */
function warpQ(G, model) {
  if (!G || G._pctScale) return G;
  const m = model || (typeof M !== 'undefined' ? M : null);
  const yT = G.yT, T0 = G.T0, T1 = G.T1;
  let hi = 0, lo = 0;
  ((m && m.lanes) || []).forEach(s => {
    const p = s.pctPlume || s.pct;
    if (p) for (let t = 0; t < p.length; t++) { const v = p[t]; if (v > hi) hi = v; else if (v < lo) lo = v; }
    if (typeof s.c === 'number') { hi = Math.max(hi, s.c); lo = Math.min(lo, s.c); }
  });
  hi = Math.max(hi, 0.05); lo = Math.min(lo, -0.05);
  const kUp = Math.max(1e-6, (yT - T0) / hi);    // px per 1% above zero
  const kDn = Math.max(1e-6, (T1 - yT) / -lo);   // px per 1% below zero
  G.Qrank = G.Q;
  G.kUp = kUp; G.kDn = kDn; G.pxPerPct = Math.min(kUp, kDn);
  G.pctRange = [lo, hi];                          // the % at the bottom and top edges
  G.hornR = 0.2 * Math.min(kUp, kDn);            // ±0.2% band around zero: "still with the crowd"
  G.Q = v => clamp(v >= 0 ? yT - v * kUp : yT - v * kDn, T0, T1);
  G._pctScale = true;
  return G;
}
/* An event stock (a 10%+ move) from its real lane: its points on the funnel, and the 3-minute step of its
   biggest move in the direction of the day (x, and the y span of that step). Replaces a scripted "crash
   streak" that was drawn at a fixed 11:21 from −1.1% to the bottom whatever the stock actually did. */
function obEventGeo(s, Q) {
  const p = s && s.pctPlume; if (!p || !Q) return null;
  const cw = 524 / 125, dir = s.c < 0 ? -1 : 1, pts = [[66, Q(p[0])]];
  let best = 0, bc = 0;
  for (let c = 0; c < 125; c++) {
    pts.push([66 + (c + 1) * cw, Q(p[3 * c + 3])]);
    const d = dir * (p[3 * c + 3] - p[3 * c]);
    if (d > best) { best = d; bc = c; }
  }
  const ya = Q(p[3 * bc]), yb = Q(p[3 * bc + 3]);
  return { pts, x: 66 + (bc + 1) * cw, y0: Math.min(ya, yb), y1: Math.max(ya, yb), endY: Q(s.c) };
}
/* tick values for the % axis: a round step giving about 4–7 ticks per side */
function obPctTicks(lo, hi) {
  // each side has its own scale, so each gets its own round step (about 3–6 labels a side)
  const stepFor = span => [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10].find(s => span / s <= 5) || 10;
  const up = stepFor(Math.abs(hi)), dn = stepFor(Math.abs(lo));
  const out = [0];
  for (let v = up; v <= hi + 1e-9; v += up) out.push(+v.toFixed(2));
  for (let v = -dn; v >= lo - 1e-9; v -= dn) out.push(+v.toFixed(2));
  return out.sort((a, b) => b - a);
}

/* ================= market pulse: the crest is one picture of the whole market =================
   In place of the brand, NIFTY, the index grid and the clock (user request: visual, logical, the whole strip).
   Every stock is a dot at its % move on one scale (0 at the glowing axis): bullish dots stack up from the
   line, bearish dots hang below it, and the line sits at the breadth split (more bullish names, more room above).
   Big movers streak away from zero; contenders glow; the six picks are ringed; event names are amber. The
   only words: the scale's ends, the labelled counts, and two market callouts (the leading and the lagging
   sector) whose leaders drop to that sector's average on the scale. Hover a dot to light that stock across the
   page, a callout to light its whole sector. */
let PULSE = null;
const OB_TREND = {
  dn: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 3.5l3.5 3.5 2.2-2.2L11 9"/><path d="M11 5.6V9H7.6"/></svg>',
  up: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 8.5l3.5-3.5 2.2 2.2L11 3"/><path d="M7.6 3H11v3.4"/></svg>'
};
const OB_TRI = {
  up: '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M4 1.2l3.2 5.4H.8z"/></svg>',
  dn: '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M4 6.8L.8 1.4h6.4z"/></svg>'
};
function obPulseModel(M, w, h, cw, top) {
  top = top || 0;                                            // phone: the caption band the dots keep clear of
  const PW = w - cw, pad = 22, nb = M.nBullAll, nr = M.nBearAll;
  const a = M.stocks.map(s => Math.abs(s.c)).sort((x, y) => x - y);
  const R = [2, 3, 4, 5, 6, 8].find(r => r >= (a[Math.floor(a.length * 0.97)] || 0)) || 8;   // 97% of names on the scale
  const ys = Math.round(top + 2 + (h - top - 4) * clamp(nb / Math.max(1, nb + nr), 0.3, 0.7));
  const x0 = pad, x1 = PW - pad, xOf = v => x0 + (clamp(v, -R, R) + R) / (2 * R) * (x1 - x0);
  // beeswarm: each dot sits as close to the line as it can on its own side; dots shrink until all of them fit
  const dots = M.stocks.map(s => ({ s, x: xOf(s.c) })).sort((p, q) => p.x - q.x);
  let rs = 1;
  const rad = s => (s.pick ? 3.3 : s.sel ? 2.9 : 1.7 + 0.75 * Math.sqrt(s.w || 1)) * rs;
  const swarm = () => {
    const L = { 1: [], '-1': [] };
    dots.forEach(d => {
      const s = d.s, r = rad(s), Ls = L[s.side]; let off = r + 1.4;
      for (let g = 0; g < 600; g++) {
        const y = ys - s.side * off; let hit = false;
        for (let i = Ls.length - 1; i >= 0; i--) { const o = Ls[i], dx = d.x - o.x; if (dx > 8) break; const dy = o.y - y, rr = o.r + r + 0.5 * rs; if (dx * dx + dy * dy < rr * rr) { hit = true; break; } }
        if (!hit) break; off += 0.4;
      }
      d.r = r; d.y = ys - s.side * off; Ls.push(d);
    });
  };
  swarm(); for (let i = 0; i < 16 && !dots.every(d => d.y - d.r >= top + 0.5 && d.y + d.r <= h - 0.5); i++) { rs *= 0.94; swarm(); }
  return { R, ys, x0, x1, xOf, dots, PW, nb, nr };
}
/* the picture at build progress f (0 → 1): dots burst out of the zero axis to their % move, counts count up */
function obPulsePaint(Z, f) {
  const { P, w, h, k } = Z, x = Z.sctx, xz = P.xOf(0), ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, Z.st.width, Z.st.height); x.setTransform(k, 0, 0, k, 0, 0);
  const mean = side => { const l = P.dots.filter(d => d.s.side === side); return l.length ? l.reduce((a, d) => a + d.x, 0) / l.length : xz; };
  const glow = (cx, cy, rx, ry, rgb) => { x.save(); x.translate(cx, cy); x.scale(rx / 40, ry / 40); const g = x.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, `rgba(${rgb},.10)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(-40, -40, 80, 80); x.restore(); };
  glow(mean(1), P.ys * 0.55, 190, P.ys * 0.9, SC[1]); glow(mean(-1), P.ys + (h - P.ys) * 0.45, 190, (h - P.ys) * 0.9, SC[-1]);
  // the line (breadth split) with a tick per step of the scale, and the zero axis
  x.fillStyle = 'rgba(232,241,255,.34)'; x.fillRect(P.x0, P.ys - 0.5, P.x1 - P.x0, 1);
  const stp = P.R > 4 ? 2 : 1;
  for (let v = -P.R; v <= P.R; v += stp) if (v) { x.fillStyle = 'rgba(154,168,189,.5)'; x.fillRect(Math.round(P.xOf(v)), P.ys - 2.5, 1, 5); }
  const zg = x.createLinearGradient(0, 0, 0, h); zg.addColorStop(0, 'rgba(232,241,255,0)'); zg.addColorStop(.5, 'rgba(232,241,255,.85)'); zg.addColorStop(1, 'rgba(232,241,255,0)');
  x.fillStyle = zg; x.fillRect(xz - 0.6, 0, 1.2, h);
  const la = clamp((f - 0.3) / 0.5, 0, 1);
  x.globalAlpha = la; x.font = `500 ${8.5 * Z.tx}px ${FONT_NUM}`; x.fillStyle = COL.ink3; x.textBaseline = 'middle';
  x.textAlign = 'right'; x.fillText(MINUS + P.R + '%', P.x0 - 3, P.ys); x.textAlign = 'left'; x.fillText('+' + P.R + '%', P.x1 + 3, P.ys);
  x.globalAlpha = 1;
  // callout leaders (behind the dots): from each callout's icon down to its sector's average on the scale
  if (la > 0) (Z.anchors || []).forEach(a => {
    x.save(); x.globalAlpha = la * 0.9; x.setLineDash([1.5, 2.5]); x.strokeStyle = `rgba(${SC[a.side]},.6)`; x.lineWidth = 1;
    const ix = Math.round(a.ix) + 0.5, ax = Math.round(a.ax) + 0.5, y0 = a.y0 != null ? a.y0 : 15, yj = a.yj != null ? a.yj : 18;
    x.beginPath(); x.moveTo(ix, y0); if (Math.abs(ix - ax) > 1) { x.lineTo(ix, yj); x.lineTo(ax, yj); } x.lineTo(ax, P.ys - 3); x.stroke(); x.restore();
  });
  // dots (and the big movers' streaks), herd first, contenders over them, picks on top
  const at = d => xz + (d.x - xz) * ease(f * 1.25 - 0.25 * Math.min(1, Math.abs(d.s.c) / P.R));
  P.dots.forEach(d => {
    const s = d.s; if (Math.abs(s.c) < 1 || s.event) return;
    const cx = at(d), L = Math.min(46, 0.4 * Math.abs(cx - xz)); if (L < 1) return;
    const dir = Math.sign(s.c), xa = cx - dir * L, rgb = s.sel ? SCHI[s.side] : SC[s.side], g = x.createLinearGradient(xa, 0, cx, 0);
    g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${s.sel ? .55 : .3})`); x.fillStyle = g; x.fillRect(Math.min(xa, cx), d.y - d.r * 0.55, L, d.r * 1.1);
  });
  const dot = d => {
    const s = d.s, sd = s.side, cx = at(d);
    if (s.event) { x.fillStyle = 'rgba(255,176,32,.95)'; x.beginPath(); x.arc(cx, d.y, d.r, 0, 7); x.fill(); return; }
    x.save();
    if (s.pick) { x.shadowColor = `rgba(${SC[sd]},1)`; x.shadowBlur = 8 * k; x.fillStyle = '#fff'; }
    else if (s.sel) { x.shadowColor = `rgba(${SC[sd]},.9)`; x.shadowBlur = 5 * k; x.fillStyle = `rgb(${SCHI[sd]})`; }
    else { x.shadowColor = `rgba(${SC[sd]},.5)`; x.shadowBlur = 3 * k; x.fillStyle = `rgba(${SC[sd]},${0.42 + 0.3 * Math.min(1, Math.abs(s.c) / P.R)})`; }
    x.beginPath(); x.arc(cx, d.y, d.r, 0, 7); x.fill(); x.restore();
    if (s.pick) { x.strokeStyle = `rgba(${SCHI[sd]},.9)`; x.lineWidth = 1; x.beginPath(); x.arc(cx, d.y, d.r + 2.2, 0, 7); x.stroke(); }
  };
  P.dots.forEach(d => { if (!d.s.sel) dot(d); }); P.dots.forEach(d => { if (d.s.sel && !d.s.pick) dot(d); }); P.dots.forEach(d => { if (d.s.pick) dot(d); });
  // each callout's sector average: a small diamond on the line
  if (la > 0) (Z.anchors || []).forEach(a => {
    x.save(); x.globalAlpha = la; x.fillStyle = `rgb(${SCHI[a.side]})`; x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(a.ax, P.ys - 3.4); x.lineTo(a.ax + 3.4, P.ys); x.lineTo(a.ax, P.ys + 3.4); x.lineTo(a.ax - 3.4, P.ys); x.closePath(); x.fill(); x.stroke(); x.restore();
  });
  (Z.tags || []).forEach(t => { t.style.opacity = clamp((f - 0.65) / 0.35, 0, 1).toFixed(3); });
  // the counts count up with the build
  const n = v => String(Math.round(v * clamp(f * 1.6, 0, 1)));
  if (Z.cb) { Z.cb.textContent = n(P.nb); Z.cr.textContent = n(P.nr); }
  Z.f = f;
}
function obPulse(box, M, w, h, k, stacked, tx) {
  box.innerHTML = '';
  if (stacked) return obPulseStack(box, M, w, h, k, tx);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // the counts, labelled and top-aligned with the callouts; their width sets where the plot ends
  const cnt = el('div', 'pcount', box, `<div class="pc b"><span class="k">${OB_TRI.up}BULLISH</span><b>${M.nBullAll}</b></div><div class="pc r"><span class="k">${OB_TRI.dn}BEARISH</span><b>${M.nBearAll}</b></div>`);
  const P = obPulseModel(M, w, h, Math.ceil(cnt.offsetWidth) + 12), { cv, ctx } = localCanvas(box, w, h, k, 'pcv');
  box.insertBefore(cv, box.firstChild);                                                // the picture under the words
  const st = document.createElement('canvas'); st.width = cv.width; st.height = cv.height;
  const Z = PULSE = { box, cv, ctx, st, sctx: st.getContext('2d'), P, w, h, k, stacked, tx: tx || 1, mark: null, t0: 0, cb: cnt.querySelector('.b b'), cr: cnt.querySelector('.r b') };
  css(el('i', 'pz', box), { left: P.xOf(0), top: P.ys });                              // zero: where every stock started the day
  // market callouts: the lagging sector over the falling side, the leading sector over the rising side; each icon
  // faces the zero axis and its leader drops to that sector's average on the scale
  const secs = (M.D.sectors || []).filter(x => x.n > 0).slice().sort((a, b) => b.chg - a.chg);
  const tag = (x, lead) => {
    const up = x.chg >= 0, ic = up ? OB_TREND.up : OB_TREND.dn, words = `<span class="k">${lead ? 'LEADING' : 'LAGGING'} SECTOR</span><b>${esc(x.sec)}</b><span class="v">${pctStr(x.chg)}</span>`;
    const t = el('div', 'ptag ' + (up ? 'up' : 'dn'), box, lead ? ic + words : words + ic); t.dataset.sec = x.sec;
    return { t, x, ax: P.xOf(x.chg), side: up ? 1 : -1 };
  };
  let H = secs.length ? tag(secs[0], true) : null, L = secs.length > 1 ? tag(secs[secs.length - 1], false) : null;
  const xz = P.xOf(0);
  const place = () => {
    let bad = false;
    if (L) { const wd = L.t.offsetWidth; let left = Math.min(L.ax + 6 - wd, xz - 10 - wd); if (left < 0) { left = 0; bad = true; } css(L.t, { left, top: 1 }); L.ix = left + wd - 6; }
    if (H) { const wd = H.t.offsetWidth; let left = Math.max(H.ax - 6, xz + 10); if (left + wd > P.PW) { left = Math.max(0, P.PW - wd); bad = true; } css(H.t, { left, top: 1 }); H.ix = left + 6; }
    return bad || !!(L && H && L.t.offsetLeft + L.t.offsetWidth + 8 > H.t.offsetLeft);
  };
  if (place()) { box.classList.add('tight'); if (place() && L) { L.t.remove(); L = null; place(); } }
  Z.tags = [H, L].filter(Boolean).map(o => o.t); Z.anchors = [H, L].filter(Boolean).map(o => ({ ix: o.ix, ax: o.ax, side: o.side }));
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `${M.stocks.length} stocks by % move: ${P.nb} bullish above the line, ${P.nr} bearish below` +
    (H ? `; leading sector ${H.x.sec} ${pctStr(H.x.chg)}` : '') + (L ? `; lagging sector ${L.x.sec} ${pctStr(L.x.chg)}` : ''));
  obPulsePaint(Z, 1);
  requestAnimationFrame(t => obPulseFrame(Z, t));
}
/* phone: the same picture in the stacked page. Both sector callouts always stay (user request: never dropped): on one
   caption row, pushed apart inside the plot when they meet; else each on its own row and the crest grows by a row.
   The dots keep below the caption band, so a callout never covers a stock. */
function obPulseStack(box, M, w, h, k, tx) {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const cnt = el('div', 'pcount', box, `<div class="pc b"><span class="k">${OB_TRI.up}BULLISH</span><b>${M.nBullAll}</b></div><div class="pc r"><span class="k">${OB_TRI.dn}BEARISH</span><b>${M.nBearAll}</b></div>`);
  const cw = Math.ceil(cnt.offsetWidth) + 12;
  let P = obPulseModel(M, w, h, cw);
  const secs = (M.D.sectors || []).filter(x => x.n > 0).slice().sort((a, b) => b.chg - a.chg);
  const tag = (x, lead) => {
    const up = x.chg >= 0, ic = up ? OB_TREND.up : OB_TREND.dn, words = `<span class="k">${lead ? 'LEADING' : 'LAGGING'} SECTOR</span><b>${esc(x.sec)}</b><span class="v">${pctStr(x.chg)}</span>`;
    const t = el('div', 'ptag ' + (up ? 'up' : 'dn'), box, lead ? ic + words : words + ic); t.dataset.sec = x.sec;
    return { t, x, ax: P.xOf(x.chg), side: up ? 1 : -1, lead };
  };
  const H = secs.length ? tag(secs[0], true) : null, L = secs.length > 1 ? tag(secs[secs.length - 1], false) : null;
  const tags = [H, L].filter(Boolean), xz = P.xOf(0), PW = P.PW, RH = 17;
  const put = (o, left, row) => { o.w = o.t.offsetWidth; o.left = clamp(left, 0, Math.max(0, PW - o.w)); o.row = row; css(o.t, { left: o.left, top: 1 + row * RH }); o.ix = o.lead ? o.left + 6 : o.left + o.w - 6; };
  const nat = o => o.lead ? Math.max(o.ax - 6, xz + 10) : Math.min(o.ax + 6 - o.t.offsetWidth, xz - 10 - o.t.offsetWidth);
  const oneRow = () => {
    tags.forEach(o => put(o, nat(o), 0));
    if (!(H && L) || L.left + L.w + 8 <= H.left) return true;
    if (L.w + 8 + H.w > PW) return false;
    const hl = Math.min(PW - H.w, Math.max(H.left, L.left + L.w + 8)); put(H, hl, 0); put(L, Math.min(L.left, H.left - 8 - L.w), 0);
    return L.left + L.w + 8 <= H.left + 0.5;
  };
  const twoRows = () => {
    // the upper callout's leader runs down through the lower row: keep it clear of the lower callout
    const clear = (up, dn) => !(up.ix > dn.left - 4 && up.ix < dn.left + dn.w + 4);
    for (const [up, dn] of [[H, L], [L, H]]) { put(up, nat(up), 0); put(dn, nat(dn), 1); if (clear(up, dn)) return; }
    put(H, nat(H), 0); put(L, nat(L), 1);
    const a = H.ix - 8 - L.w, b = H.ix + 8; put(L, a >= 0 ? a : b, 1);
  };
  // one caption row (full words, then the compact form the desktop uses), else two rows (full words, then compact)
  let rows = 1;
  if (!oneRow()) { box.classList.add('tight'); if (!oneRow()) { box.classList.remove('tight'); rows = 2; twoRows(); if (tags.some(o => o.w > PW)) { box.classList.add('tight'); twoRows(); } } }
  const capH = rows * RH + 2;
  if (rows === 2) h += RH;
  box.style.height = h + 'px';
  P = obPulseModel(M, w, h, cw, capH + 3);
  const { cv, ctx } = localCanvas(box, w, h, k, 'pcv');
  box.insertBefore(cv, box.firstChild);
  const st = document.createElement('canvas'); st.width = cv.width; st.height = cv.height;
  const Z = PULSE = { box, cv, ctx, st, sctx: st.getContext('2d'), P, w, h, k, stacked: true, tx: tx || 1, mark: null, t0: 0, rows, cb: cnt.querySelector('.b b'), cr: cnt.querySelector('.r b') };
  css(el('i', 'pz', box), { left: P.xOf(0), top: P.ys });
  Z.tags = tags.map(o => o.t); Z.anchors = tags.map(o => ({ ix: o.ix, ax: o.ax, side: o.side, y0: o.row * RH + 15, yj: capH }));
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `${M.stocks.length} stocks by % move: ${P.nb} bullish above the line, ${P.nr} bearish below` +
    (H ? `; leading sector ${H.x.sec} ${pctStr(H.x.chg)}` : '') + (L ? `; lagging sector ${L.x.sec} ${pctStr(L.x.chg)}` : ''));
  obPulsePaint(Z, 1);
  requestAnimationFrame(t => obPulseFrame(Z, t));
  return Z;
}
function ensurePulseSweepGrad(Z, ctx) {
  if (Z.sweepGrad) return Z.sweepGrad;
  const g = ctx.createLinearGradient(0, 0, 50, 0);
  g.addColorStop(0, 'rgba(232,241,255,0)');
  g.addColorStop(1, 'rgba(232,241,255,0.9)');
  Z.sweepGrad = g;
  return g;
}
/* the live layer: the picks' rings breathe, a light runs the line, the brushed stock is ringed */
function obPulseRenderFrame(Z, now) {
  const { ctx, P, k } = Z, T = now / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, Z.cv.width, Z.cv.height); ctx.drawImage(Z.st, 0, 0);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const animOn = !(FX && (FX.userPaused || FX.winBlurred || FX.idleSleeping || S.reduced));
  if (Z.f >= 1 && animOn) {
    P.dots.forEach((d, i) => {
      if (!d.s.pick) return; const q = (T / 2.6 + i * 0.37) % 1;
      ctx.strokeStyle = `rgba(${SCHI[d.s.side]},${(0.7 * (1 - q)).toFixed(3)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(d.x, d.y, d.r + 2 + 9 * q, 0, 7); ctx.stroke();
    });
    const q = (T / 6.5) % 1;
    if (q < 0.7) {
      const px = P.x0 + (P.x1 - P.x0) * q / 0.7;
      ctx.save(); ctx.translate(px - 50, 0); ctx.globalAlpha = Math.sin(Math.PI * q / 0.7);
      ctx.fillStyle = ensurePulseSweepGrad(Z, ctx); ctx.fillRect(0, P.ys - 1, 50, 2); ctx.restore();
    }
  }
  if (Z.mark) P.dots.forEach(d => {
    if (!Z.mark.has(d.s.s)) return;
    ctx.strokeStyle = `rgba(${SC[d.s.side]},.42)`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r + 2.4, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r + 2.4, 0, 7); ctx.stroke();
  });
  Z.dirty = false;
}
function obPulseFrame(Z, now) {
  if (PULSE !== Z || !Z.cv.isConnected) return;
  const paused = Z.off || document.hidden || (FX && (FX.userPaused || FX.winBlurred || FX.idleSleeping)) || S.reduced;
  if (paused) {
    if (Z.dirty) obPulseRenderFrame(Z, now);
    Z.halt = true;
    return;
  }
  if (!Z.stacked && typeof FX !== 'undefined' && FX.running && FX.ambient) {
    Z.halt = true;
    if (Z.dirty || !Z.last || now - Z.last >= 50) {
      Z.last = now;
      obPulseRenderFrame(Z, now);
    }
    return;
  }
  requestAnimationFrame(t => obPulseFrame(Z, t));
  if (Z.last && now - Z.last < 50 && !Z.dirty) return;
  Z.last = now;
  obPulseRenderFrame(Z, now);
}
function obPulseWake(Z) {
  if (!Z || Z.off || PULSE !== Z) return;
  const paused = document.hidden || (FX && (FX.userPaused || FX.winBlurred || FX.idleSleeping)) || S.reduced;
  if (!paused && !Z.stacked && typeof FX !== 'undefined' && FX.running && FX.ambient) {
    if (Z.dirty) obPulseRenderFrame(Z, performance.now());
    return;
  }
  if (Z.halt && !paused) {
    Z.halt = false; Z.last = 0;
    requestAnimationFrame(t => obPulseFrame(Z, t));
  } else if (Z.dirty) {
    obPulseRenderFrame(Z, performance.now());
  }
}
/* build show: f = 0 → 1 with the plume replay (the phone's section intro too) */
function obPulseDraw(f) {
  const Z = PULSE; if (!Z) return;
  obPulsePaint(Z, f);
}
/* hover: the dot nearest the pointer is the stock to brush */
function obPulseHit(box, e) {
  const Z = PULSE; if (!Z || Z.box !== box) return null;
  const tg = e.target && e.target.closest && e.target.closest('.ptag'); if (tg && tg.dataset.sec) return { kind: 'sector', sec: tg.dataset.sec };
  const r = box.getBoundingClientRect(), sc = r.width / Z.w, mx = (e.clientX - r.left) / sc, my = (e.clientY - r.top) / sc;
  let best = null, bd = Z.stacked ? 18 : 9;                                         // a finger needs a wider reach
  Z.P.dots.forEach(d => { const dd = Math.hypot(d.x - mx, d.y - my) - d.r; if (dd < bd) { bd = dd; best = d.s; } });
  return best ? { kind: 'stock', sym: best.s } : null;
}
/* whatever the page is brushing is ringed here: a stock's dot, or every dot of a sector */
function obPulseMark(h) {
  const Z = PULSE; if (!Z) return;
  Z.mark = !h ? null : h.kind === 'stock' ? new Set([h.sym]) : h.kind === 'sector' ? new Set(M.stocks.filter(s => s.sec === h.sec).map(s => s.s)) : null;
  Z.dirty = true;
  if (Z.halt && Z.cv && Z.cv.isConnected) obPulseRenderFrame(Z, performance.now());
}

/* ================= crest ================= */
function buildCrest(M, G, root) {
  warpQ(G);
  root.innerHTML = '';
  // the whole crest is one picture of the market: every stock at its % move (no brand, no clock)
  const pz = el('div', 'blk pulse fade0', root);
  css(pz, { left: 24, top: 12, width: 672, height: 82 });
  obPulse(pz, M, 672, 82, S.k, false, S.crest2 ? Math.min(S.tx, 1.3) : Math.min(S.tx, 1.08));
}
/* shrink the grid / clock (via --gs / --cs) until each sits inside its slot; robust to any --tx/--txc */
function fitCrest(g, c) {
  if (!g || !c) return;
  const GX0 = g.offsetLeft, CX = c.offsetLeft, CR = 630, GR = S.crest2 ? 570 : CX - 8;
  let gs = 1; g.style.setProperty('--gs', gs);
  for (let i = 0; i < 30 && GX0 + g.offsetWidth > GR && gs > 0.74; i++) { gs -= 0.02; g.style.setProperty('--gs', gs.toFixed(2)); }
  let cs = 1; c.style.setProperty('--cs', cs);
  for (let i = 0; i < 30 && CX + c.offsetWidth > CR && cs > 0.74; i++) { cs -= 0.02; c.style.setProperty('--cs', cs.toFixed(2)); }
}

/* ================= axis + thermometer ================= */
function drawAxis(M, G, wrap) {
  warpQ(G);
  const { cv, ctx } = stageCanvas(wrap, 0, G.T0 - 12, 66, G.T1 - G.T0 + 24, 'dimmable');
  cv.id = 'cvAxis';
  // thermometer
  const x = 24, w = 6;
  ctx.save(); roundRect(ctx, x, G.T0, w, G.T1 - G.T0, 3); ctx.clip();
  ctx.fillStyle = 'rgba(25,229,140,.55)'; ctx.fillRect(x, G.T0, w, G.yT - G.T0);
  ctx.fillStyle = 'rgba(255,59,92,.55)'; ctx.fillRect(x, G.yT, w, G.T1 - G.yT);
  ctx.fillStyle = 'rgba(124,255,196,.8)'; ctx.fillRect(x + w - 1, G.T0, 1, G.yT - G.T0);
  ctx.fillStyle = 'rgba(255,154,168,.8)'; ctx.fillRect(x + w - 1, G.yT, 1, G.T1 - G.yT);
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, G.yT - 1.5, w + 4, 3);
  if (S.noText) return cv;
  // labels — honest: each sits at Q(value) (the horn included), collision-dodged, leader back to its true y
  const vals = G.pctRange ? obPctTicks(G.pctRange[0], G.pctRange[1]) : [5, 3, 2, 1, 0.5, 0.2, 0, -0.2, -0.5, -0.75, -1, -1.25, -1.5, -2, -3];
  const items = vals.map(v => ({ v, y: G.Q(v), t: v === 0 ? '0' : (v > 0 ? '+' : MINUS) + String(Math.abs(v)) }));
  let fs = 9 * S.tx; ctx.font = `500 ${fs}px ${FONT_NUM}`;
  while (fs > 8 && ctx.measureText(MINUS + '1.25').width > 27) { fs -= 0.25; ctx.font = `500 ${fs}px ${FONT_NUM}`; }
  const gap = Math.max(11, fs + 1.5);
  for (let it = 0; it < 40; it++) { for (let i = 1; i < items.length; i++) { const d = items[i].y - items[i - 1].y; if (d < gap) { const p = (gap - d) / 2; items[i - 1].y -= p; items[i].y += p; } } }
  items.forEach(i => { i.y = clamp(i.y, G.T0 - 4, G.T1 + 4); });
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  items.forEach(i => {
    const minor = !Number.isInteger(i.v * 2) && i.v !== 0;   // fine steps (0.1, 0.2, 0.25…) drawn quieter
    ctx.fillStyle = i.v === 0 ? '#C9D4E5' : minor ? 'rgba(94,108,130,.8)' : COL.ink3; ctx.fillText(i.t, 58, i.y);
    ctx.strokeStyle = 'rgba(94,108,130,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(60, i.y); ctx.lineTo(62, i.y); ctx.lineTo(66, G.Q(i.v)); ctx.stroke();
  });
  return cv;
}

/* ================= plume ================= */
function drawPlume(M, G, wrap) {
  warpQ(G);
  const X0 = 60, Y0 = G.T0 - 10, W = 540, H = G.T1 - G.T0 + 40;
  const { cv, ctx } = stageCanvas(wrap, X0, Y0, W, H, 'dimmable clip');
  cv.id = 'cvPlume';
  const NC = 125, NR = M.lanes.length, cw = 524 / NC, P = G.P, T0 = G.T0, yT = G.yT;
  const xOfT = t => 66 + t / NT * 524;
  const xOfC = c => 66 + (c + 1) * cw;
  // accumulate
  const I = []; for (let c = 0; c < NC; c++) I.push(new Float32Array(NR));
  const crowd = new Float32Array(NC);               // how many names still sit inside the horn
  const hornR = G.hornR ?? G.hornK * Math.asinh(0.45 / 0.15);  // the "with the crowd" band around zero, in px
  const prevRow = new Float32Array(M.lanes.length).fill(-1);
  M.lanes.forEach((s, si) => {
    for (let c = 0; c < NC; c++) {
      const pct = s.pctPlume[3 * c + 3]; const yy = G.Q(pct); const r = (yy - T0) / P - 0.5;
      if (Math.abs(yy - yT) < hornR) crowd[c]++;
      const w = 0.3 + 0.7 * Math.min(1, Math.abs(pct) / 1.6);
      const r0 = Math.floor(r), f = r - r0;
      if (r0 >= 0 && r0 < NR) I[c][r0] += w * (1 - f);
      if (r0 + 1 >= 0 && r0 + 1 < NR) I[c][r0 + 1] += w * f;
      const pr = prevRow[si];
      if (pr >= 0) { const a = Math.min(pr, r), b = Math.max(pr, r); for (let k = Math.ceil(a) + 1; k < Math.floor(b); k++) if (k >= 0 && k < NR) I[c][k] += 0.12; }
      prevRow[si] = r;
    }
  });
  for (let c = 1; c < NC; c++) for (let k = 0; k < NR; k++) I[c][k] = Math.max(I[c][k], 0.88 * I[c - 1][k]);
  // heat to offscreen
  const heat = document.createElement('canvas'); heat.width = cv.width; heat.height = cv.height;
  const h = heat.getContext('2d'); h.setTransform(S.k, 0, 0, S.k, -X0 * S.k, -Y0 * S.k);
  // horn envelope (volumetric under-glow): per-column 6th/94th percentile of Q(pct), smoothed.
  {
    const up = [], dn = [];
    for (let c = 0; c < NC; c++) {
      const ys = M.lanes.map(s => G.Q(s.pctPlume[3 * c + 3])).sort((a, b) => a - b);
      up.push(Math.min(yT - 1, ys[Math.floor(ys.length * 0.08)])); dn.push(Math.max(yT + 1, ys[Math.floor(ys.length * 0.90)]));
    }
    const sm = a => a.map((v, i) => { let t = 0, n = 0; for (let j = -4; j <= 4; j++) { const k = i + j; if (k >= 0 && k < a.length) { t += a[k]; n++; } } return t / n; });
    const U = sm(up), Dn = sm(dn);
    // lobes fade out as the horn dissolves into the day's plume (~11:45)
    const lobe = (arr, side) => {
      const rgb = side > 0 ? '38,190,128' : '214,64,92';
      const g = h.createLinearGradient(66, 0, 66 + 524, 0);
      g.addColorStop(0, `rgba(${rgb},.30)`); g.addColorStop(0.14, `rgba(${rgb},.18)`); g.addColorStop(0.34, `rgba(${rgb},.06)`); g.addColorStop(0.55, `rgba(${rgb},0)`);
      h.fillStyle = g; h.beginPath(); h.moveTo(66, yT);
      for (let c = 0; c < NC; c++) h.lineTo(xOfC(c), arr[c]);
      h.lineTo(66 + 524, yT); h.closePath(); h.fill();
      // luminous rim: the horn's silhouette, brightest at the mouth
      const ge = h.createLinearGradient(66, 0, 66 + 524, 0);
      ge.addColorStop(0, `rgba(${rgb},.55)`); ge.addColorStop(0.18, `rgba(${rgb},.32)`); ge.addColorStop(0.4, `rgba(${rgb},0)`);
      h.strokeStyle = ge; h.lineWidth = 1; h.beginPath(); h.moveTo(66, yT);
      for (let c = 0; c < NC; c++) h.lineTo(xOfC(c), arr[c]);
      h.stroke();
    };
    h.save(); h.globalCompositeOperation = 'lighter'; lobe(U, 1); lobe(Dn, -1);
    // white-hot core that narrows from the beacon
    const gc = h.createLinearGradient(66, 0, 300, 0); gc.addColorStop(0, 'rgba(232,241,255,.30)'); gc.addColorStop(1, 'rgba(232,241,255,0)');
    h.fillStyle = gc; h.beginPath(); h.moveTo(66, yT - 2); h.quadraticCurveTo(160, yT - 1.2, 300, yT - .4); h.lineTo(300, yT + .4); h.quadraticCurveTo(160, yT + 1.2, 66, yT + 2); h.closePath(); h.fill();
    h.restore();
    M.hornEnv = { up: U, dn: Dn };
  }
  const neutral = hexRgb(COL.neutral);
  const cellH = Math.max(1.2, P - 1.4);
  for (let c = 0; c < NC; c++) {
    const u = c / (NC - 1);
    const ta = 0.30 + 0.70 * Math.pow(u, 1.3);
    // crowd-aware tone map: when most of the market is packed into the horn the cells stay faint heat, not a blob
    const tau = 0.9 * Math.max(1, Math.pow(crowd[c] / 26, 0.85));
    for (let k = 0; k < NR; k++) {
      const v = 1 - Math.exp(-I[c][k] / tau); if (v < 0.03) continue;
      const side = k < M.nBullAll ? 1 : -1; let col = RAMP_A[side](v);
      if (Math.abs(k + 0.5 - M.nBullAll) <= 1.5) col = mixRgb(col, neutral, 0.6);
      h.fillStyle = rgbStr(col, ta * (0.12 + 0.88 * v * v) * 0.84);
      h.fillRect(66 + c * cw, T0 + k * P + (P - cellH) / 2, cw - 1, cellH);
    }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(heat, 0, 0);
  const glow = blurCopy(heat, 6 * S.k);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.drawImage(glow, 0, 0);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // rack focus (blur left part)
  const rf = blurCopy(heat, 2 * S.k); const rc = rf.getContext('2d');
  rc.globalCompositeOperation = 'destination-in';
  const gx0 = (66 - X0) * S.k, gx1 = (260 - X0) * S.k; const gr = rc.createLinearGradient(gx0, 0, gx1, 0); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  rc.fillStyle = gr; rc.fillRect(0, 0, rf.width, rf.height);
  ctx.globalAlpha = 0.9; ctx.drawImage(rf, 0, 0); ctx.globalAlpha = 1;
  ctx.restore();

  // SMC origin boxes (+ extension bands to NOW)
  M.selected.forEach(s => {
    if (s.event) return; const side = s.side; const pk = !!s.pick;
    const cb = Math.floor((s.ubPlume || s.ub) * NC);
    let lo = 1e9, hi = -1e9; for (let t = 3 * (cb - 2); t <= 3 * cb; t++) { const y = G.Q(s.pctPlume[Math.max(0, t)]); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (hi - lo < 5) { const m = (hi + lo) / 2; lo = m - 2.5; hi = m + 2.5; }
    if (hi - lo > 12) { const m = side > 0 ? hi - 6 : lo + 6; lo = m - 6; hi = m + 6; } // a zone, never a pillar
    const x0 = 66 + (cb - 2) * cw, x1 = 66 + cb * cw; const rgb = SC[side];
    ctx.fillStyle = `rgba(${rgb},${pk ? .08 : .04})`; ctx.fillRect(x1, lo, 590 - x1, hi - lo);
    ctx.setLineDash([3, 3]); ctx.strokeStyle = `rgba(${rgb},${pk ? .45 : .25})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x1, Math.round(lo) + .5); ctx.lineTo(590, Math.round(lo) + .5); ctx.moveTo(x1, Math.round(hi) - .5); ctx.lineTo(590, Math.round(hi) - .5); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = `rgba(${rgb},.14)`; ctx.fillRect(x0, lo, x1 - x0, hi - lo);
    ctx.strokeStyle = `rgba(${rgb},.45)`; ctx.strokeRect(Math.round(x0) + .5, Math.round(lo) + .5, Math.round(x1 - x0) - 1, Math.max(1, Math.round(hi - lo) - 1));
  });
  // selected threads
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1; ctx.lineJoin = 'round';
  M.selected.forEach(s => {
    if (s.event) return; const rgb = SC[s.side]; const cb = Math.floor((s.ubPlume || s.ub) * NC);
    const raw = [G.yT]; for (let c = 0; c < NC; c++) raw.push(G.Q(s.pctPlume[3 * c + 3]));
    const pts = raw.map((y, i) => { if (i === 0 || i === raw.length - 1) return [i ? xOfC(i - 1) : 66, y]; const a = raw[Math.max(0, i - 1)], b = raw[Math.min(raw.length - 1, i + 1)]; return [xOfC(i - 1), (a + 2 * y + b) / 4]; });
    // alpha rises through the breakout leg (dim while it falls/rises through the crowd, bright once it has left it),
    // drawn as runs of quantised alpha so joints never double up under 'lighter'
    // the active sort's top 20 a side stay readable along their whole path (they were near-invisible
    // before their order-block time, so under Setup / Strongest Flow — whose leaders are often small
    // movers inside the crowd — the left side showed nothing of what the sort picked)
    const aPre = s.pick ? .34 : .2, aPost = s.pick ? .7 : .4, ce = Math.max(cb + 2, Math.floor((s.ubPlumeEnd || s.ub + .02) * NC));
    const aAt = i => i <= cb + 1 ? aPre : aPre + (aPost - aPre) * Math.pow(smoothstep(cb + 1, ce + 1, i), 1.6);
    let i0 = 0;
    while (i0 < pts.length - 1) {
      const q = Math.round(aAt(i0 + 1) / 0.02) * 0.02; let i1 = i0 + 1;
      while (i1 < pts.length - 1 && Math.round(aAt(i1 + 1) / 0.02) * 0.02 === q) i1++;
      ctx.strokeStyle = `rgba(${rgb},${q.toFixed(2)})`; ctx.beginPath(); ctx.moveTo(...pts[i0]); for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(...pts[i]); ctx.stroke();
      i0 = i1;
    }
  });
  ctx.restore();
  // 10%+ movers: their real lane highlighted and labelled with their % at NOW — amber for −10% event
  // names (EVENT RISK · NO TRADE), cyan for +10% surges (still ordinary picks)
  const evLabels = [];
  M.lanes.filter(s => s.event || s.surge).forEach(s => {
    const g = obEventGeo(s, G.Q); if (!g) return;
    const rgb = s.surge ? SURGE_RGB : EVENT_RGB;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = s.surge ? `rgba(${SURGE_RGB},.9)` : 'rgba(255,106,77,.9)'; ctx.shadowBlur = 8 * S.k; ctx.strokeStyle = `rgba(${rgb},.85)`; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
    ctx.beginPath(); g.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.restore();
    evLabels.push({ s, y: g.endY });
  });
  // the active sort's 3 picks a side are named at their lane's end too, so switching between Max Gains,
  // Setup Score and Strongest Flow visibly changes which lanes the left side calls out
  M.lanes.filter(s => s.pick && !s.event && !s.surge).forEach(s => evLabels.push({ s, y: G.Q(s.c), pick: true }));
  // market breadth: (advancers − decliners) ÷ stocks at every 3-minute step, from the real paths, drawn
  // as a white line around the zero line (above it when more names are up) and named at NOW
  const br = obBreadth(M);
  if (br) {
    const B = Math.min(70, 0.4 * Math.min(G.yT - G.T0, G.T1 - G.yT)), yOf = b => G.yT - b * B;
    const pts = [[66, yOf(br.series[0])]]; br.series.forEach((b, c) => pts.push([66 + (c + 1) * (524 / 125), yOf(b)]));
    ctx.save(); ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#E8F1FF'; ctx.beginPath(); ctx.moveTo(66, G.yT); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(590, G.yT); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(5,8,13,.85)'; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,241,255,.95)'; ctx.lineWidth = 1.2; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.restore();
    M.breadth = br;
    evLabels.push({ s: { c: br.now >= 0 ? 1 : -1 }, y: yOf(br.now), text: `breadth ${br.up}↑ ${br.down}↓`, rgb: '232,241,255' });
    // what is behind the move, from futures OI: new longs, shorts covering, new shorts, longs exiting
    const mix = obOiMix(M);
    if (mix) evLabels.push({ s: { c: br.now >= 0 ? 1 : -1 }, y: yOf(br.now) + 1, mix });
  }
  // labels sit just inside their lane's end; names ending at nearly the same % would print on top of
  // each other, so they stack one line apart, kept inside the funnel
  document.getElementById('oiMixHit')?.remove();
  if (evLabels.length && S.tier3 && !S.noText) {
    const fs = 8.5 * S.tx, gap = fs + 3;
    ctx.font = `700 ${fs}px ${FONT_NUM}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    evLabels.forEach(l => { l.y = clamp(l.y + (l.s.c < 0 ? -fs * 0.8 : fs * 0.8), G.T0 + gap / 2, G.T1 - gap / 2); });
    evLabels.sort((a, b) => a.y - b.y);
    for (let it = 0; it < 20; it++) for (let i = 1; i < evLabels.length; i++) {
      const d = evLabels[i].y - evLabels[i - 1].y; if (d >= gap) continue;
      const p = (gap - d) / 2; evLabels[i - 1].y -= p; evLabels[i].y += p;
    }
    // keep the stack inside the funnel (push the whole stack back if its edge overflowed)
    const over = evLabels[evLabels.length - 1].y - (G.T1 - gap / 2); if (over > 0) evLabels.forEach(l => { l.y -= over; });
    const under = (G.T0 + gap / 2) - evLabels[0].y; if (under > 0) evLabels.forEach(l => { l.y += under; });
    evLabels.forEach(l => {
      if (l.mix) { oiMixHit(wrap, drawOiMix(ctx, l.mix, 584, l.y, fs), l.mix); return; }
      const rgb = l.rgb || (l.pick ? SCHI[l.s.side] : l.s.surge ? SURGE_RGB : EVENT_RGB);
      const mark = l.pick ? `#${l.s.pick} ` : l.s.surge ? '▲ ' : '⊘ ';
      const txt = l.text || mark + l.s.s + ' ' + pctStr(l.s.c), tw = ctx.measureText(txt).width;
      // dark backing: picks often end inside the brightest part of the heat, next to the zero line
      ctx.fillStyle = 'rgba(5,8,13,.78)'; roundRect(ctx, 584 - tw - 4, l.y - fs / 2 - 1.5, tw + 7, fs + 3, 2); ctx.fill();
      ctx.fillStyle = `rgba(${rgb},.98)`; ctx.fillText(txt, 584, l.y);
    });
  }
  if (!S.noText) {
  // time axis
  ctx.font = `500 ${9 * S.tx}px ${FONT_NUM}`; ctx.textBaseline = 'alphabetic';
  const labs = obAxisLabels();
  labs.forEach(([t, s], i) => {
    if (!S.tier3 && i % 2 === 1) return;
    const x = xOfT(t); ctx.textAlign = i === 0 ? 'left' : 'center'; ctx.fillStyle = COL.ink3; ctx.fillText(s, x, G.T1 + 22);
    ctx.fillStyle = 'rgba(94,108,130,.5)'; ctx.fillRect(x, G.T1 + 10, 1, 3);
  });
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.fillText(obEndLabel(), 588, G.T1 + 22);
  }
  return cv;
}

/* ================= liquidity walls ================= */
function drawWalls(M, G, wrap) {
  warpQ(G);
  const X0 = 60, Y0 = G.T0 - 10, W = 540, H = G.T1 - G.T0 + 40;
  const { cv, ctx } = stageCanvas(wrap, X0, Y0, W, H, 'dimmable');
  cv.id = 'cvWalls';
  M.walls = [];
  const walls = obCrowdWalls(M);
  const cw = 524 / 125;
  walls.forEach(w => {
    const y = G.Q(w.v), th = 2 + 3 * w.f, al = 0.16 + 0.24 * w.f;
    const x0 = 66 + w.c0 * cw, x1 = w.left ? 66 + (w.c1 + 0.5) * cw : 590;
    ctx.save(); ctx.shadowColor = 'rgba(47,107,255,.7)'; ctx.shadowBlur = 8 * S.k;
    const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgba(47,107,255,0)`); g.addColorStop(.08, `rgba(47,107,255,${al})`); g.addColorStop(1, `rgba(47,107,255,${al})`);
    ctx.fillStyle = g; ctx.fillRect(x0, y - th / 2, x1 - x0, th); ctx.restore();
    // the crowd left this level before NOW: a white dot where it emptied
    if (w.left) { ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 8 * S.k; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x1, y, 1.5, 0, 7); ctx.fill(); ctx.restore(); }
    if (S.tier3 && !S.noText) {
      ctx.font = `600 ${7.5 * S.tx}px ${FONT_NUM}`; ctx.textAlign = 'left'; ctx.textBaseline = w.v > 0 ? 'bottom' : 'top';
      ctx.fillStyle = 'rgba(111,163,255,.85)'; ctx.fillText(pctStr(w.v), x0 + 10, y + (w.v > 0 ? -th / 2 - 1 : th / 2 + 1));
    }
    M.walls.push({ v: w.v, y, x0, x1, th, al, consumed: w.left });
  });
  return cv;
}

/* OI build-up mix across the stocks whose OI change is real (from their futures): counts of long
   build-up, short covering, short build-up and long unwinding. null when too few have real OI. */
const OI_MIX = [
  ['LONG BUILD-UP', 'long', '61,220,132'],
  ['SHORT COVERING', 'cover', '150,235,190'],
  ['SHORT BUILD-UP', 'short', '255,77,94'],
  ['LONG UNWINDING', 'unwind', '255,160,150'],
];
function obOiMix(M) {
  const use = (M.lanes || []).filter(s => s.oiReal && s.bu);
  if (use.length < 20) return null;
  const n = OI_MIX.map(([k]) => use.filter(s => s.bu === k).length);
  const tot = n.reduce((a, b) => a + b, 0);
  return tot ? { n, tot } : null;
}
/* a stacked bar (right edge at x, centred on y): one segment per build-up, its count inside when it fits */
function drawOiMix(ctx, mix, xr, y, fs) {
  const W = 168, h = fs + 3, lab = 'OI', lw = ctx.measureText(lab).width + 5;
  const x0 = xr - W;
  ctx.fillStyle = 'rgba(5,8,13,.78)'; roundRect(ctx, x0 - lw - 4, y - h / 2 - 1, W + lw + 7, h + 2, 2); ctx.fill();
  ctx.fillStyle = 'rgba(232,241,255,.9)'; ctx.textAlign = 'left'; ctx.fillText(lab, x0 - lw, y);
  let x = x0;
  mix.n.forEach((c, i) => {
    const w = (W * c) / mix.tot; if (w <= 0) return;
    ctx.fillStyle = `rgba(${OI_MIX[i][2]},.85)`; ctx.fillRect(x, y - h / 2, Math.max(1, w - 1), h);
    if (w > ctx.measureText(String(c)).width + 4) { ctx.fillStyle = 'rgba(5,8,13,.95)'; ctx.textAlign = 'center'; ctx.fillText(String(c), x + w / 2, y + 0.5); }
    x += w;
  });
  ctx.textAlign = 'right';
  return { x: x0 - lw - 4, y: y - h / 2 - 1, w: W + lw + 7, h: h + 2 };
}
/* the bar is canvas, so a transparent box over it carries the hover text */
function oiMixHit(wrap, r, mix) {
  const d = el('div', '', wrap); d.id = 'oiMixHit';
  css(d, { position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, zIndex: 6, cursor: 'help' });
  d.title = 'Futures OI build-up (near + next month vs previous close):\n' +
    OI_MIX.map(([k], i) => `${k.toLowerCase()}: ${mix.n[i]}`).join('\n') +
    `\n${mix.tot} stocks with futures`;
}
/* market breadth from the real lanes: at each of the 125 three-minute steps, (up − down) / n.
   `now` is the latest value, `up` / `down` the counts at NOW. null when no lane has a real path. */
function obBreadth(M) {
  const use = (M.lanes || []).filter(s => s.pctReal);
  if (use.length < 20) return null;
  const series = [];
  for (let c = 0; c < 125; c++) {
    let up = 0, dn = 0;
    use.forEach(s => { const v = s.pctPlume[3 * c + 3]; if (v > 0) up++; else if (v < 0) dn++; });
    series.push((up - dn) / use.length);
  }
  let up = 0, down = 0; use.forEach(s => { if (s.c > 0) up++; else if (s.c < 0) down++; });
  return { series, now: series[124], up, down, n: use.length };
}
/* ================= crowd walls: the day's busiest % levels =================
   Real "walls" in the market: across every stock with a real path, the % levels where the most
   stock-minutes were spent (outside the ±0.15% crowd at zero). Up to 2 peaks a side. Each wall starts
   at the first 3-minute step where that level held at least 40% of its own peak crowd, and stays open
   to NOW unless the crowd later fell below 25% of that peak for good — then it ends where it emptied
   (`left`). `f` (0–1) is the level's share of the busiest wall, for thickness and strength.
   (Replaces 9 fixed levels whose start time was random.) */
function obCrowdWalls(M) {
  const lanes = (M.lanes || []).filter(s => s.pctReal || s.pctPlume);
  const real = lanes.filter(s => s.pctReal);
  const use = real.length >= 20 ? real : lanes;
  if (!use.length) return [];
  let lo = 0, hi = 0;
  use.forEach(s => { const p = s.pctPlume; for (let c = 0; c < 125; c++) { const v = p[3 * c + 3]; if (v > hi) hi = v; if (v < lo) lo = v; } });
  const bw = Math.max(0.05, (hi - lo) / 120);                     // bin width in %
  const nb = Math.ceil((hi - lo) / bw) + 1, binOf = v => Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / bw)));
  const occ = new Float64Array(nb), perCol = [];                   // stock-steps per level, and per step
  for (let c = 0; c < 125; c++) {
    const row = new Uint16Array(nb);
    use.forEach(s => { const b = binOf(s.pctPlume[3 * c + 3]); row[b]++; occ[b]++; });
    perCol.push(row);
  }
  // smooth, then take local peaks away from zero
  const sm = Array.from(occ, (_, i) => (occ[i - 1] || 0) * 0.25 + occ[i] * 0.5 + (occ[i + 1] || 0) * 0.25);
  // a wall is a crowd: at least 5 different stocks (or 3% of them) must have passed through the level
  const minNames = Math.max(5, Math.ceil(use.length * 0.03));
  const names = i => use.filter(s => { const p = s.pctPlume; for (let c = 0; c < 125; c++) { const b = binOf(p[3 * c + 3]); if (b >= i - 1 && b <= i + 1) return true; } return false; }).length;
  const peaks = [];
  for (let i = 1; i < nb - 1; i++) {
    const v = lo + (i + 0.5) * bw;
    if (Math.abs(v) < 0.15) continue;
    if (sm[i] >= sm[i - 1] && sm[i] > sm[i + 1] && names(i) >= minNames) peaks.push({ i, v, n: sm[i] });
  }
  const pick = side => peaks.filter(p => Math.sign(p.v) === side).sort((a, b) => b.n - a.n).slice(0, 2);
  const chosen = [...pick(1), ...pick(-1)];
  if (!chosen.length) return [];
  const nMax = Math.max(...chosen.map(p => p.n));
  return chosen.map(p => {
    const counts = perCol.map(row => (row[p.i - 1] || 0) + row[p.i] + (row[p.i + 1] || 0));
    const peak = Math.max(...counts, 1);
    let c0 = counts.findIndex(n => n >= 0.4 * peak); if (c0 < 0) c0 = 0;
    let c1 = 124; while (c1 > c0 && counts[c1] < 0.25 * peak) c1--;
    return { v: Math.round(p.v * 100) / 100, c0, c1, left: c1 < 124 - 2, f: p.n / nMax };
  });
}

/* ================= sector chips ================= */
function buildChips(M, G, root) {
  warpQ(G);
  root.innerHTML = '';
  const secs = M.D.sectors.slice().sort((a, b) => b.chg - a.chg);
  const top = secs.filter(x => x.chg > 0), bot = secs.filter(x => x.chg <= 0);
  const chips = [];
  const mk = (x, y) => {
    const c = el('div', 'chip fade0', root); css(c, { left: 72, top: y }); c.dataset.sec = x.sec;
    c.classList.add(x.chg > 0 ? 'up' : 'dn');
    let strip = ''; for (let i = 0; i < x.n; i++) strip += `<i style="background:${i < x.adv ? 'rgba(30,158,110,.9)' : 'rgba(194,58,82,.75)'}"></i>`;
    c.innerHTML = `<div class="r1"><span class="cap">${x.sec}</span><span class="v">${pctStr(x.chg)}</span></div><div class="strip">${strip}</div>`;
    chips.push(c);
  };
  const ch = S.tier3 ? 24 : 18, pm = ch + 2, lo = G.T0 + 8, hi = G.T1 - 8, botEnd = hi - ch, nT = top.length, nB = bot.length;
  const splitMin = lo + ch + 8 + Math.max(0, nT - 1) * pm;
  const splitMax = botEnd - 10 - Math.max(0, nB - 1) * pm;
  const split = splitMin <= splitMax ? clamp(G.yT, splitMin, splitMax) : (lo + botEnd) / 2;
  const pT = nT > 1 ? Math.min(pm, Math.max(14, (split - 8 - ch - lo) / (nT - 1))) : pm;
  top.forEach((x, i) => mk(x, lo + i * pT));
  const botMinY = Math.max(G.yT + 68, split + 10);
  const y0 = nB > 0 ? Math.max(botMinY, botEnd - Math.max(0, nB - 1) * pm) : botEnd;
  const pB = nB > 1 ? Math.min(pm, Math.max(14, (botEnd - y0) / (nB - 1))) : pm;
  bot.forEach((x, i) => mk(x, y0 + i * pB));
  // fit, uniformly across the column (one type size for every chip): label tracking first, then label size;
  // the value never shrinks
  const fit = () => {
    const caps = chips.map(c => c.querySelector('.r1 .cap')).filter(Boolean);
    const ok = () => chips.every(c => { const r1 = c.querySelector('.r1'); return !r1 || r1.scrollWidth <= r1.clientWidth + 0.5; });
    caps.forEach(cp => { cp.style.letterSpacing = ''; cp.style.fontSize = ''; });
    if (ok()) return;
    caps.forEach(cp => cp.style.letterSpacing = '.05em'); if (ok()) return;
    let fs = parseFloat(getComputedStyle(caps[0]).fontSize), g = 16;
    while (!ok() && fs > 7 && g--) { fs -= 0.5; caps.forEach(cp => cp.style.fontSize = fs + 'px'); }
  };
  fit(); requestAnimationFrame(fit);
}

/* ================= ladder (B) + gate ================= */
/* how many contenders a side has: the gate window on that side holds exactly them (the server picks the top 20 a
   side; a short side has fewer, and the bearish window ends at the last lane whatever the universe size) */
function obWinN(side) { const L = M && M.selected; return L ? L.filter(s => s.side === side).length : 20; }
/* what the active sort ranks by, so a ladder bar's length shows the same thing as its row order:
   Max Gains → |%|; Setup Score → setupScore; Strongest Flow → agree count first, then strength
   (the server's order). It used to be |%| under every sort, so under Setup / Flow long bars sat at
   random rows. */
function obSortMetric(s) {
  const sort = (obMeta().filter || {}).sort || 'MAX_GAINS';
  if (sort === 'SETUP_SCORE') return Math.max(0, Number(s.setupScore) || 0);
  if (sort === 'FLOW_SCORE') return Math.max(0, (Number(s.flowAgree) || 0) * 100 + (Number(s.strengthScore) || 0));
  return Math.abs(Number(s.c) || 0);
}
function ladderLen(M, s) {
  if (s.sel) return 98;
  const L20 = s.side > 0 ? M.bulls : M.bears, m20 = obSortMetric(L20[Math.min(19, L20.length - 1)] || {}) || 1;
  return Math.min(97.3, 98 * Math.min(1, Math.pow(obSortMetric(s) / m20, 0.9)));
}
function drawLadder(M, G, wrap) {
  const X0 = 584, Y0 = G.T0 - 12, W = 118, H = G.T1 - G.T0 + 24;
  const { cv, ctx } = stageCanvas(wrap, X0, Y0, W, H, 'dimmable');
  cv.id = 'cvLadder';
  const P = G.P, bh = P >= 4.4 ? 3 : Math.max(1.2, P - 1.4);
  // the chosen 20: always a visible dark gap between bars (≥1.5px), crisp, no fill-bleeding glow
  const sbh = Math.max(1.4, Math.min(3, P - 1.6));
  const winB = [G.T0, G.T0 + obWinN(1) * P], winR = [G.T1 - obWinN(-1) * P, G.T1];
  // ghosts + impact strip
  M.lanes.forEach((s, k) => {
    if (s.sel) return; const len = ladderLen(M, s); const y = G.laneY(k);
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.setLineDash([1, 3]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(592 + len + 1, Math.round(y) + .5); ctx.lineTo(684, Math.round(y) + .5); ctx.stroke(); ctx.setLineDash([]);
    const b = 0.15 + 0.5 * Math.pow(len / 98, 2);
    ctx.fillStyle = s.side > 0 ? `rgba(30,158,110,${b})` : `rgba(194,58,82,${b})`;
    ctx.fillRect(684, G.T0 + k * P + (P - bh) / 2, 5, bh);
  });
  // window light wells: a faint side-coloured wash behind the chosen bars, brighter toward the gate
  [[winB, 1], [winR, -1]].filter(([w, side]) => obWinN(side) > 0).forEach(([w, side]) => {
    const rgb = SC[side]; const g = ctx.createLinearGradient(592, 0, 690, 0);
    g.addColorStop(0, `rgba(${rgb},.02)`); g.addColorStop(.6, `rgba(${rgb},.05)`); g.addColorStop(1, `rgba(${rgb},.13)`);
    ctx.fillStyle = g; ctx.fillRect(592, w[0], 98, w[1] - w[0]);
  });
  // bars
  const desat = (hex, f) => { const c = hexRgb(hex); const g = (c[0] + c[1] + c[2]) / 3; return c.map(v => v + (g - v) * f); };
  const herdB = desat(COL.bullMute, .3), herdR = desat(COL.bearMute, .3);
  M.lanes.forEach((s, k) => {
    const len = ladderLen(M, s);
    if (s.sel) {
      const y = G.T0 + k * P + (P - sbh) / 2;
      const g = ctx.createLinearGradient(592, 0, 690, 0);
      if (s.event) { g.addColorStop(0, 'rgba(163,23,46,.16)'); g.addColorStop(.6, 'rgba(255,106,77,.40)'); g.addColorStop(1, 'rgba(255,176,32,.55)'); }
      else { const d = hexRgb(sideCol(s.side, 'Deep')); g.addColorStop(0, rgbStr(d, .22)); g.addColorStop(.45, rgba(sideCol(s.side), .40)); g.addColorStop(1, rgba(sideCol(s.side, 'Hi'), .55)); }
      ctx.fillStyle = g; ctx.fillRect(592, y, len, sbh);
      // hairline top edge catches the light (reads as a machined bar, not a smear)
      ctx.fillStyle = s.event ? 'rgba(255,196,120,.3)' : `rgba(${SCHOT[s.side]},.30)`; ctx.fillRect(604, y, len - 12, Math.min(0.7, sbh / 3));
      // hot tip cap
      ctx.save(); ctx.shadowColor = s.event ? 'rgba(255,176,32,.9)' : rgba(sideCol(s.side), .9); ctx.shadowBlur = 5 * S.k;
      ctx.fillStyle = s.event ? '#FFE3B0' : sideCol(s.side, 'Hot'); ctx.fillRect(592 + len - 2, y, 2, sbh); ctx.restore();
    } else {
      const y = G.T0 + k * P + (P - bh) / 2;
      const a = 0.27 + 0.19 * len / 98; ctx.fillStyle = rgbStr(s.side > 0 ? herdB : herdR, a); ctx.fillRect(592, y, len, bh);
    }
  });
  // gate dashed line (outside windows)
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.setLineDash([2, 4]);
  ctx.beginPath(); ctx.moveTo(690.5, winB[1] + 2); ctx.lineTo(690.5, winR[0] - 2); ctx.stroke(); ctx.setLineDash([]);
  // windows: lit slit in the gate + hairline frame round the chosen block + 8px crop brackets
  [[winB, 1], [winR, -1]].filter(([w, side]) => obWinN(side) > 0).forEach(([w, side]) => {
    const rgb = SC[side], hot = SCHOT[side];
    const y0 = w[0] - 1.5, y1 = w[1] + 1.5;
    ctx.save(); ctx.shadowColor = `rgba(${rgb},.9)`; ctx.shadowBlur = 9 * S.k;
    ctx.fillStyle = `rgba(${rgb},.85)`; ctx.fillRect(689.5, y0, 2, y1 - y0); ctx.restore();
    ctx.fillStyle = `rgba(${hot},.9)`; ctx.fillRect(690, y0 + 2, 1, y1 - y0 - 4);
    ctx.strokeStyle = `rgba(${rgb},.34)`; ctx.lineWidth = 1; ctx.strokeRect(591.5, y0 - 1, 100, y1 - y0 + 2);
    const x0 = 588, x1 = 696, by0 = y0 - 4, by1 = y1 + 4, a = 8;
    ctx.save(); ctx.shadowColor = `rgba(${rgb},.8)`; ctx.shadowBlur = 6 * S.k;
    ctx.strokeStyle = `rgba(${hot},1)`; ctx.lineWidth = 2; ctx.lineCap = 'square'; ctx.beginPath();
    ctx.moveTo(x0, by0 + a); ctx.lineTo(x0, by0); ctx.lineTo(x0 + a, by0);
    ctx.moveTo(x1 - a, by0); ctx.lineTo(x1, by0); ctx.lineTo(x1, by0 + a);
    ctx.moveTo(x0, by1 - a); ctx.lineTo(x0, by1); ctx.lineTo(x0 + a, by1);
    ctx.moveTo(x1 - a, by1); ctx.lineTo(x1, by1); ctx.lineTo(x1, by1 - a); ctx.stroke(); ctx.restore();
  });
  G.gateWin = { bull: winB, bear: winR };
  return cv;
}

/* ================= lens: cones, wedge, fibres ================= */
function coneEdge(x0, y0, x1, y1) { return [[x0, y0], [x0 + 50, y0], [x1 - 50, y1], [x1, y1]]; }
function bez(p, t) { const u = 1 - t; return [u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0], u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]]; }
/* null when the stock has no tile: the layout has one event row, so a second ±10% "event" name (two
   stocks crashing on one day) is selected but not tiled — callers skip it instead of the whole render
   failing (that left the right half of the page empty) */
function fibrePath(G, s) {
  const t = G.tileBy[s.s]; if (!t) return null;
  const y0 = G.laneY(s.lane);
  return [[690, y0], [750, y0], [t.x - 60, t.cy], [t.x + 4, t.cy]];
}
function drawLens(M, G, wrap, hi) {
  const X0 = 686, Y0 = 0, W = 690, H = G.Hd;
  let o = wrap._lens; if (!o) { o = stageCanvas(wrap, X0, Y0, W, H, 'dimmable clip'); o.cv.id = 'cvLens'; wrap._lens = o; }
  const { ctx } = o; ctx.clearRect(X0, Y0, W, H);
  const P = G.P;
  const bullTop = coneEdge(690, G.T0, 810, G.bandTop), bullBot = coneEdge(690, G.T0 + obWinN(1) * P, 810, G.bandTop + G.bullH);
  const bearTop = coneEdge(690, G.T1 - obWinN(-1) * P, 810, G.bearTop), bearBot = coneEdge(690, G.T1, 810, G.bandBot);
  const conePath = (a, b) => { ctx.beginPath(); ctx.moveTo(...a[0]); ctx.bezierCurveTo(...a[1], ...a[2], ...a[3]); ctx.lineTo(...b[3]); ctx.bezierCurveTo(...b[2], ...b[1], ...b[0]); ctx.closePath(); };
  // wedge
  conePath(bullBot, bearTop); ctx.fillStyle = 'rgba(2,3,5,.85)'; ctx.fill();
  ctx.save(); conePath(bullBot, bearTop); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.035)'; ctx.lineWidth = 1;
  ctx.beginPath(); for (let x = 690 - 800; x < 820; x += 6) { ctx.moveTo(x, G.bandBot + 10); ctx.lineTo(x + G.bandBot + 10, 0); } ctx.stroke(); ctx.restore();
  // cones
  [[bullTop, bullBot, 1], [bearTop, bearBot, -1]].filter(([a, b, side]) => obWinN(side) > 0).forEach(([a, b, side]) => {
    const rgb = SC[side];
    ctx.save(); conePath(a, b); ctx.clip();
    const g = ctx.createLinearGradient(690, 0, 810, 0); g.addColorStop(0, `rgba(${rgb},.20)`); g.addColorStop(1, `rgba(${rgb},.07)`);
    ctx.fillStyle = g; const yA = Math.min(a[0][1], a[3][1]) - 2, yB = Math.max(b[0][1], b[3][1]) + 2;
    for (let y = Math.floor(yA); y < yB; y += 3) ctx.fillRect(690, y, 120, 1);
    const g2 = ctx.createLinearGradient(690, 0, 810, 0); g2.addColorStop(0, `rgba(${rgb},.06)`); g2.addColorStop(1, `rgba(${rgb},.0)`);
    ctx.fillStyle = g2; ctx.fillRect(690, yA, 120, yB - yA);
    ctx.restore();
    ctx.strokeStyle = `rgba(${rgb},.5)`; ctx.lineWidth = 1;
    [a, b].forEach(e => { ctx.beginPath(); ctx.moveTo(...e[0]); ctx.bezierCurveTo(...e[1], ...e[2], ...e[3]); ctx.stroke(); });
  });
  // fibres
  const cross = { 1: [], '-1': [] };
  M.selected.forEach(s => {
    const p = fibrePath(G, s); if (!p) return;
    const pk = !!s.pick; const isHi = hi && hi === s.s;
    const rgb = s.event ? '255,176,32' : SC[s.side];
    ctx.strokeStyle = isHi ? 'rgba(255,255,255,.95)' : `rgba(${rgb},${pk ? .7 : .35})`; ctx.lineWidth = isHi ? 2 : pk ? 1.2 : .75;
    ctx.beginPath(); ctx.moveTo(...p[0]); ctx.bezierCurveTo(...p[1], ...p[2], ...p[3]); ctx.stroke();
    // crossing at x=810
    let lo = 0, hiT = 1; for (let i = 0; i < 24; i++) { const m = (lo + hiT) / 2; if (bez(p, m)[0] < 810) lo = m; else hiT = m; }
    cross[s.side].push(bez(p, lo)[1]);
  });
  // rim landing glow
  [[G.bandTop, G.bandTop + G.bullH, 1], [G.bearTop, G.bandBot, -1]].filter(([y0, y1, side]) => y1 > y0 && obWinN(side) > 0).forEach(([y0, y1, side]) => {
    const rgb = SC[side];
    for (let y = y0; y < y1; y += 1) {
      let a = 0.08; cross[side].forEach(cy => { a += 0.8 * Math.exp(-((y - cy) ** 2) / (2 * 3.5 * 3.5)); });
      ctx.fillStyle = `rgba(${rgb},${Math.min(.9, a)})`; ctx.fillRect(806, y, 2, 1);
    }
  });
  // echo brackets (16px)
  [[G.bandTop, G.bandTop + G.bullH, 1], [G.bearTop, G.bandBot, -1]].filter(([y0, y1, side]) => y1 > y0 && obWinN(side) > 0).forEach(([y0, y1, side]) => {
    const rgb = SC[side]; const x0 = 810 - 4, x1 = 1340 + 4, a = 16; y0 -= 4; y1 += 4;
    ctx.strokeStyle = `rgba(${rgb},.8)`; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x0, y0 + a); ctx.lineTo(x0, y0); ctx.lineTo(x0 + a, y0);
    ctx.moveTo(x1 - a, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + a);
    ctx.moveTo(x0, y1 - a); ctx.lineTo(x0, y1); ctx.lineTo(x0 + a, y1);
    ctx.moveTo(x1 - a, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - a); ctx.stroke();
  });
  return o.cv;
}

/* ================= spine ================= */
function spinePts(G) {
  // polyline samples along the spine with thickness
  const pts = [];
  for (let x = 66; x <= 690; x += 4) pts.push([x, G.yT]);
  const b = [[690, G.yT], [750, G.yT], [750, G.yS], [810, G.yS]];
  for (let i = 1; i <= 40; i++) pts.push(bez(b, i / 40));
  for (let x = 814; x <= 1354; x += 4) pts.push([x, G.yS]);
  // cumulative length
  let L = 0; pts[0].push(0); for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); pts[i].push(L); }
  return { pts, L };
}
function drawSpine(M, G, wrap) {
  const sy0 = Math.min(G.yT, G.yS) - 40, sy1 = Math.max(G.yT, G.yS) + 40;
  const { cv, ctx } = stageCanvas(wrap, 40, sy0, (G.W || 1920) - 40, sy1 - sy0, 'clip');
  cv.id = 'cvSpine';
  const path = () => { ctx.beginPath(); ctx.moveTo(66, G.yT); ctx.lineTo(690, G.yT); ctx.bezierCurveTo(750, G.yT, 750, G.yS, 810, G.yS); ctx.lineTo(1354, G.yS); };
  ctx.lineCap = 'round';
  ctx.save(); ctx.shadowColor = 'rgba(91,108,255,1)'; ctx.shadowBlur = 18 * S.k; ctx.strokeStyle = 'rgba(91,108,255,.12)'; ctx.lineWidth = 6; path(); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.shadowColor = 'rgba(169,184,255,1)'; ctx.shadowBlur = 6 * S.k; ctx.strokeStyle = 'rgba(169,184,255,.35)'; ctx.lineWidth = 3; path(); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(66, G.yT); ctx.lineTo(590, G.yT); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(590, G.yT); ctx.lineTo(690, G.yT); ctx.bezierCurveTo(750, G.yT, 750, G.yS, 810, G.yS); ctx.stroke();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(810, G.yS); ctx.lineTo(1354, G.yS); ctx.stroke();
  // tail through D gutter
  const g = ctx.createLinearGradient(1354, 0, G.D.x1, 0); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,.25)');
  ctx.save(); ctx.shadowColor = 'rgba(169,184,255,.8)'; ctx.shadowBlur = 6 * S.k; ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1354, G.yS); ctx.lineTo(G.D.x1, G.yS); ctx.stroke(); ctx.restore();
  return cv;
}

/* ================= nodes, NOW, reactor, bridges ================= */
function buildNodes(M, G, root) {
  root.innerHTML = '';
  const glow = el('div', 'nowglow fade0', root); css(glow, { left: 590.5, top: G.T0 - 8, height: G.T1 - G.T0 + 8 });
  glow.id = 'nowGlow';
  const now = el('div', 'nowline fade0', root); css(now, { left: 590, top: G.T0 - 8, height: G.T1 - G.T0 + 8 }); now.id = 'nowLine';
  const mk = (x, y, d, cls, id) => { const n = el('div', 'node ' + cls, root); css(n, { left: x, top: y, width: d, height: d }); if (id) n.id = id; return n; };
  const bc = mk(66, G.yT, 6, 'beacon fade0', 'nBeacon'); el('div', 'ring', bc);
  mk(590, G.yT, 8 / Math.SQRT2 * 1.1, 'dia st fade0', 'nNow');
  mk(690, G.yT, 10, 'st fade0', 'nGate');
  mk(810, G.yS, 12, 'st fade0', 'nLens');
  const r = el('div', 'reactor fade0', root); css(r, { left: 1354, top: G.yS }); r.id = 'nReactor';
  r.innerHTML = `<div class="halo"></div><svg class="r1" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="11" fill="none" stroke="rgba(232,241,255,.75)" stroke-width="1.2" stroke-dasharray="3 3"/></svg><svg class="r2" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="rgba(169,184,255,.55)" stroke-width="1" stroke-dasharray="6 4"/></svg><div class="core"></div>`;
  buildStationCounts(M, G, root);
  buildGateMotes(M, G, root);
}
/* station counts: how many names are still in play at each node (209 → 40 → 6). Mono numerals + hairline
   leaders, no words. Class `cnt` (S4's choreography may pop them); they also pop with their node by CSS. */
function buildStationCounts(M, G, root) {
  const nAll = M.lanes.length, nSel = M.selected.length, nPick = (M.buyPicks || []).length + (M.sellPicks || []).length;
  const mk = (cls, n, ax, ay, nx, ny, anchor) => {
    const c = el('div', 'cnt ' + cls, root); css(c, { left: ax, top: ay });
    const dx = nx - ax, dy = ny - ay, L = Math.hypot(dx, dy), th = Math.atan2(dy, dx) * 180 / Math.PI;
    c.innerHTML = `<i class="ld" style="left:0;top:0;width:${L.toFixed(1)}px;transform:rotate(${th.toFixed(1)}deg)"></i><b class="${anchor}">${n}</b>`;
    c.dataset.n = n; return c;
  };
  // 209: up-left of the NOW diamond, in the dark river the horn leaves at the close
  mk('c209', nAll, 583, G.yT - 8, 587, G.yT - 3, 'bl-r');
  // 40: up-right of the gate node, over the hatched wedge
  mk('c40', nSel, 698, G.yT - 8, 694, G.yT - 3.5, 'bl');
  // 6: on the spine tail, just out of the reactor's rings
  mk('c6', nPick, 1374, G.yS, 1363, G.yS, 'ml');
}
/* slow floating motes inside the two gate windows (live; static in reduced motion) */
function buildGateMotes(M, G, root) {
  const P = G.P, wins = [[G.T0, G.T0 + obWinN(1) * P, 1], [G.T1 - obWinN(-1) * P, G.T1, -1]];
  wins.filter(([y0, y1, side]) => obWinN(side) > 0 && y1 > y0).forEach(([y0, y1, side]) => {
    const w = el('div', 'gwin', root); css(w, { left: 593, top: y0, width: 96, height: y1 - y0 });
    const r = rng('gate', String(side)); const n = 5;
    for (let i = 0; i < n; i++) {
      const m = el('i', 'gmote', w);
      const x = 6 + r() * 66, y = 3 + r() * (y1 - y0 - 6), d = 8 + r() * 7;
      css(m, { left: x, top: y });
      m.style.setProperty('--mc', SCHOT[side]);
      m.style.setProperty('--dx', (16 + r() * 22).toFixed(1) + 'px');
      m.style.setProperty('--dy', ((r() - .5) * 8).toFixed(1) + 'px');
      m.style.setProperty('--md', d.toFixed(1) + 's');
      m.style.setProperty('--mdl', (-r() * d).toFixed(2) + 's');
      m.style.setProperty('--mo', (0.45 + r() * 0.45).toFixed(2));
    }
  });
}
function buildBridges(M, G, root) {
  root.innerHTML = '';
  G.tickets.forEach(t => {
    if (t.event) return;
    const b = el('div', 'bridge', root); css(b, { left: 1340, top: t.cy - 10, width: 28 }); b.style.setProperty('--sc', SC[t.side]); b.dataset.k = t.s.s; t.bridge = b;
  });
}

/* === tiles-tickets.js === */
/* ================= C: order-block tiles ================= */
const COLDIM = { c4: .74, c3: .82, c2: .90, c1: 1 };
/* per-column look: out-of-OB bar alpha, depth-bed strength, extras */
const TILE_LOOK = {
  c4: { aOut: .60, bed: .050, t0: .15, notch: 1, vwap: 0 },
  c3: { aOut: .62, bed: .055, t0: .15, notch: 1, vwap: 0 },
  c2: { aOut: .66, bed: .060, t0: .17, notch: 1, vwap: 1 },
  c1: { aOut: .78, bed: .085, t0: .21, notch: 1, vwap: 1 }
};
let TILE_MCTX = null;
function tileMeasure(txt, font) { if (!TILE_MCTX) TILE_MCTX = document.createElement('canvas').getContext('2d'); TILE_MCTX.font = font; return TILE_MCTX.measureText(txt).width; }

/* price window: the OB band + LTP are pulled to the vertical middle of the free area (below the label plate);
   untraded levels above/below are filled by resting liquidity (pools + noise). Event tiles keep the day range. */
function tileWindow(s, rows, pitch, headPx) {
  const dayRg = (s.dayH - s.dayL) || s.l * 0.01;
  if (!s.L || s.event) return { hi: s.dayH, lo: s.dayL, ppr: dayRg / rows };
  const bLo = Math.min(s.L.obLo, s.l), bHi = Math.max(s.L.obHi, s.l), bRg = Math.max(bHi - bLo, s.l * 1e-4);
  const topR = clamp(headPx / pitch + 0.6, 0, rows * 0.6);
  const botR = rows - 0.8;
  const free = Math.max(3, botR - topR);
  const nat = bRg / (dayRg / rows);
  const nb = clamp(nat, Math.max(3, free * 0.36), Math.max(3.4, free * 0.52));
  const ppr = bRg / nb;
  const cRow = topR + free * 0.5;
  const hi = (bLo + bHi) / 2 + cRow * ppr;
  return { hi, lo: hi - rows * ppr, ppr };
}
/* Real volume-at-price ladder (every non-event tile). Bar length = volume density: the share of the day's volume
   traded in the row divided by the row's share of the day's range, so 1 = an average level and the scale is the
   same on every tile (a long bar on one stock means the same as on another). Rows outside the day's range traded
   nothing and stay empty. Without candles the tile says so instead of drawing anything. */
const VP_DMAX = 4;          // density drawn at full width (≈ p99 of live rows; bars past it are capped and marked)
function tileRowsReal(s, w, h, headPx, rows, pitch, bar, off) {
  const win = tileWindow(s, rows, pitch, headPx);
  const hi = win.hi, lo = win.lo, rg = (hi - lo) || 1;
  const rowOf = p => clamp(Math.floor((hi - p) / rg * rows), 0, rows - 1);
  const ltpRow = rowOf(s.l);
  let obR0 = -1, obR1 = -1;
  if (s.L) { obR0 = rowOf(s.L.obHi); obR1 = rowOf(s.L.obLo); }
  const vp = s.vp, R = [];
  const full = w - 2 - 4;
  for (let k = 0; k < rows; k++) {
    const pB = hi - k / rows * rg, pA = hi - (k + 1) / rows * rg, mid = (pA + pB) / 2;
    let dens = 0, vRow = 0;
    if (vp) { vRow = obVolIn(vp, pA, pB); dens = (vRow / vp.tot) / ((pB - pA) / (vp.hi - vp.lo)); }
    const len = full * clamp(dens / VP_DMAX, 0, 1);
    // buy / sell split: the share of this row's candle volume the live feed classified, split by side.
    // The rest of the bar (volume before the feed started, or unclassified) stays neutral.
    let gLen = 0, rLen = 0, agB = null, agS = null;
    if (s.ag && vRow > 0 && len > 0) {
      const a = obAggrIn(s.ag, pA, pB), known = a.b + a.s;
      agB = a.b; agS = a.s;
      if (known > 0) { const cov = Math.min(1, known / vRow); gLen = len * cov * a.b / known; rLen = len * cov * a.s / known; }
    }
    R.push({
      pA, pB, vol: vRow, agB, agS,   // the row's real numbers, for the hover readout
      dens, len, gLen, rLen, cap: dens > VP_DMAX,
      inVA: !!vp && mid >= vp.val && mid <= vp.vah,
      inOB: obR0 >= 0 && k >= obR0 && k <= obR1,
      y: off + k * pitch
    });
  }
  // POC: the row holding the day's POC price (if the window shows it)
  const pocRow = vp && vp.poc <= hi && vp.poc >= lo ? rowOf(vp.poc) : -1;
  if (pocRow >= 0) R[pocRow].poc = true;
  const vwRow = s.vwapEnd && s.vwapEnd <= hi && s.vwapEnd >= lo ? rowOf(s.vwapEnd) : -1;
  return { real: true, noData: !vp, rows, pitch, bar, ltpRow, R, obR0, obR1, rowOf, hi, lo, vwRow, pocRow };
}
function tileRows(s, w, h, headPx = 0, key = 'c3') {
  const pitch = h >= 30 ? 5 : 3, bar = h >= 30 ? 3 : 2; const rows = Math.max(3, Math.floor((h - 2) / pitch));
  const off = Math.floor((h - rows * pitch) / 2) + (pitch - bar) / 2;
  if (!s.event) return tileRowsReal(s, w, h, headPx, rows, pitch, bar, off);
  const win = tileWindow(s, rows, pitch, headPx);
  const hi = win.hi, lo = win.lo, rg = (hi - lo) || 1;
  const rowOf = p => clamp(Math.floor((hi - p) / rg * rows), 0, rows - 1);
  const ltpRow = rowOf(s.l);
  const nz = valueNoise1D(fnv1a(s.s + ':tile'), rows, 2);
  const nz2 = valueNoise1D(fnv1a(s.s + ':rest'), rows, 3);
  const jr = rng(s.s, 'tilejit');
  const vap = s.vap18 ? s.vap18.bins : null;
  const side = s.side;
  const bias = 0.5 + 0.45 * Math.tanh(s.c / 2);
  let obR0 = -1, obR1 = -1, poolC = -1;
  if (s.L && !s.event) { obR0 = rowOf(s.L.obHi); obR1 = rowOf(s.L.obLo); poolC = (obR0 + obR1) / 2; }
  const obSig = Math.max(1.2, (obR1 - obR0 + 1) / 2.4);
  const offerC = side > 0 ? ltpRow - 3 : ltpRow + 3;
  // seeded resting walls outside the OB band
  const walls = []; const wr = rng(s.s, 'walls'); const nW = rows >= 30 ? 3 : rows >= 16 ? 2 : 1;
  for (let i = 0; i < nW; i++) { let c = wr() * rows; if (obR0 >= 0 && c >= obR0 - 2 && c <= obR1 + 2) c = (c + rows * 0.5) % rows; walls.push([c, 0.22 + 0.26 * wr(), 0.7 + 0.8 * wr()]); }
  const dL = s.dayL, dH = s.dayH, dRg = (dH - dL) || 1;
  const L = [];
  for (let k = 0; k < rows; k++) {
    const p = hi - (k + 0.5) / rows * rg;
    let v = 0, inDay = p <= dH && p >= dL;
    if (vap && inDay) { const fb = clamp((p - dL) / dRg * 18 - 0.5, 0, 17); const b0 = Math.floor(fb), b1 = Math.min(17, b0 + 1); v = vap[b0] * (1 - (fb - b0)) + vap[b1] * (fb - b0); }
    // resting (untraded) levels still carry book depth
    const edge = inDay ? 0 : clamp(Math.min(Math.abs(p - dH), Math.abs(p - dL)) / (dRg * 0.25 + 1e-9), 0, 1);
    const rest = inDay ? 0.10 : 0.16 + 0.18 * (1 - edge * 0.5);
    let pools = 0;
    if (poolC >= 0) pools += 0.6 * Math.exp(-((k - poolC) ** 2) / (2 * obSig * obSig));
    pools += 0.3 * Math.exp(-((k - offerC) ** 2) / (2 * 1.5 * 1.5));
    walls.forEach(([c, a, sg]) => { pools += a * Math.exp(-((k - c) ** 2) / (2 * sg * sg)); });
    const n01 = (nz[k] + 1) / 2, n2 = (nz2[k] + 1) / 2;
    const jit = (jr() - 0.5) * 0.22; // row-to-row raggedness of a real book
    L.push(0.25 + 0.75 * clamp(0.50 * v + 0.26 * n01 + 0.12 * n2 + rest + pools + jit, 0, 1));
  }
  // per-tile normalisation: every row visible, the deepest row reaches the full length
  let Lmin = Infinity, Lmax = -Infinity; L.forEach(x => { Lmin = Math.min(Lmin, x); Lmax = Math.max(Lmax, x); });
  const Ln = L.map(x => 0.30 + 0.70 * (x - Lmin) / ((Lmax - Lmin) || 1));
  const sorted = Ln.slice().sort((a, b) => b - a); const nHot = rows >= 12 ? Math.max(1, Math.round(rows * 0.08)) : 0;
  const hotThr = nHot ? sorted[nHot - 1] : 9;
  const R = [];
  let mx = 0;
  for (let k = 0; k < rows; k++) {
    // resting book: bids below price, offers above; the minority side keeps a floor so both sides of the book read
    const bid = Ln[k] * (k > ltpRow ? Math.max(bias, .15) : bias * .55);
    const ask = Ln[k] * (k < ltpRow ? Math.max(1 - bias, .15) : (1 - bias) * .55);
    mx = Math.max(mx, bid + ask);
    R.push({ bid, ask, Ln: Ln[k] });
  }
  // rescale so the longest row reaches ~90% of the width (both sides together)
  const sc = 0.90 * (w - 2) / (mx || 1);
  const or = rng(s.s, 'orders');
  const Lsort = Ln.slice().sort((a, b) => a - b); const L92 = hotThr, Lmn = Lsort[0];
  R.forEach((r, k) => {
    r.bid *= sc; r.ask *= sc;
    if (r.bid + r.ask > w - 4) { const f = (w - 4) / (r.bid + r.ask); r.bid *= f; r.ask *= f; }
    r.hot = r.Ln >= hotThr;
    const t0 = (TILE_LOOK[key] || TILE_LOOK.c3).t0; r.t = r.hot ? 0.80 + 0.20 * (r.Ln - L92) / ((1 - L92) || 1) : t0 + 0.40 * (r.Ln - Lmn) / ((L92 - Lmn) || 1);
    r.inOB = obR0 >= 0 && k >= obR0 && k <= obR1;
    r.y = off + k * pitch;
    // resting orders queued at the level: 1px seams between orders (from the anchored edge)
    const nb = [], na = []; let x = 0; while (x < w) { x += 5 + Math.round(or() * or() * 22); nb.push(x); } x = 0; while (x < w) { x += 5 + Math.round(or() * or() * 22); na.push(x); }
    r.nb = nb; r.na = na;
  });
  const vwRow = s.vwapEnd && s.vwapEnd <= hi && s.vwapEnd >= lo ? rowOf(s.vwapEnd) : -1;
  return { rows, pitch, bar, ltpRow, R, obR0, obR1, bias, rowOf, hi, lo, vwRow };
}
/* real volume-at-price rows: the candle volume is drawn neutral (candles carry no side); where the live feed
   classified trades, that share of the bar is split green (aggressive buys) / red (aggressive sells).
   Value area brighter, POC brightest and labelled, capped rows get an end tick. */
const VOLC = '160,176,204', POCC = '236,242,250';
function drawVolRows(T, D, ms, grow, fast) {
  const { ctx } = T, w = T.w, h = T.h;
  if (D.noData) {
    if (ms > 120) {
      const fs = S.stacked ? 10 : Math.max(8.5 * (S.tx || 1), 8.5 / (S.s || 1));
      const y0 = T.plateBox ? T.plateBox.b : 0, cy = Math.round(y0 + (h - y0) / 2);
      ctx.font = `600 ${fs}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(160,176,204,.5)'; ctx.fillText('NO VOLUME DATA', w / 2, cy);
      ctx.textAlign = 'left';
    }
    return;
  }
  let va0 = -1, va1 = -1;
  for (let k = 0; k < D.rows; k++) {
    const r = D.R[k], f = grow(k); if (f <= 0) continue;
    ctx.fillStyle = 'rgba(255,255,255,.025)'; ctx.fillRect(1, r.y, w - 2, D.bar);      // empty track: zero volume
    if (r.inVA) { if (va0 < 0) va0 = k; va1 = k; }
    if (r.len <= 0) continue;
    const len = Math.max(1, r.len * f);
    ctx.fillStyle = r.poc ? `rgba(${POCC},.95)` : `rgba(${VOLC},${r.inVA ? .62 : .3})`;
    ctx.fillRect(1, r.y, len, D.bar);
    // aggressor split over the neutral bar: buys (green) from the left, then sells (red); the neutral rest is
    // volume whose side is unknown
    if (r.gLen + r.rLen > 0) {
      const a = r.poc || r.inVA ? .92 : .55, g = r.gLen * f, rd = r.rLen * f;
      if (g > 0) { ctx.fillStyle = `rgba(${SC[1]},${a})`; ctx.fillRect(1, r.y, g, D.bar); }
      if (rd > 0) { ctx.fillStyle = `rgba(${SC[-1]},${a})`; ctx.fillRect(1 + g, r.y, rd, D.bar); }
    }
    if (r.cap && f >= 1) { ctx.fillStyle = `rgba(${POCC},.9)`; ctx.fillRect(1 + len - 2, r.y - 1, 2, D.bar + 2); }
  }
  // value area: a bracket on the left edge
  if (va0 >= 0 && ms > 120) {
    ctx.fillStyle = `rgba(${VOLC},.7)`;
    ctx.fillRect(0, D.R[va0].y - 1, 1, D.R[va1].y + D.bar + 2 - D.R[va0].y);
  }
}
// POC label after its bar, when there is room. Drawn after the LTP chip so it can step around the chip's real box.
function drawPocLabel(T, D, ms) {
  const { ctx } = T, w = T.w, h = T.h;
  if (!D.real || D.noData || D.pocRow < 0 || ms <= 160 || h < 60 || D.bar < 3) return;
  const r = D.R[D.pocRow], fs = S.stacked ? 9 : Math.max(7.5 * (S.tx || 1), 8 / (S.s || 1));
  ctx.font = `700 ${fs}px ${FONT_UI}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const tw = ctx.measureText('POC').width, x = Math.min(r.len + 5, w - tw - 10);
  const y0 = r.y + D.bar / 2 - fs / 2, y1 = y0 + fs;
  const hit = b => b && x < b.x1 + 2 && x + tw > b.x0 - 2 && y0 < b.y1 + 1 && y1 > b.y0 - 1;
  const pb = T.plateBox;
  if (x <= r.len + 2 || (pb && r.y < pb.b + 2 && x < pb.r) || (w >= 130 && hit(T.ltpBox))) return;
  ctx.fillStyle = `rgba(${POCC},.85)`; ctx.fillText('POC', x, r.y + D.bar / 2 + .5);
}
function drawTileCanvas(T, ms, fast) {
  const { ctx } = T; const s = T.s, w = T.w, h = T.h, side = s.side; const D = T.rd;
  if (!ctx || !D) return;
  ctx.clearRect(0, 0, w, h);
  const ev = !!s.event, look = TILE_LOOK[T.key] || TILE_LOOK.c3, pick = !!T.pick;
  const rgb = SC[side], hot = side > 0 ? COL.bullHot : COL.bearHot;
  const grow = k => ms >= 1e8 ? 1 : 1 - Math.pow(1 - clamp((ms - 6 * k) / 220, 0, 1), 3);
  if (D.real) drawVolRows(T, D, ms, grow, fast);
  else {
  // depth bed: faint Bookmap heat behind every row, so no level reads as dead black
  if (!ev) {
    for (let k = 0; k < D.rows; k++) {
      const r = D.R[k]; const f = grow(k); if (f <= 0) continue;
      const a = (look.bed * (0.35 + 0.65 * r.Ln) + (r.inOB ? 0.035 : 0)) * f;
      ctx.fillStyle = `rgba(${rgb},${a.toFixed(3)})`; ctx.fillRect(1, r.y - 1, w - 2, D.bar + 2);
    }
  }
  // bars: bid anchored left (bull ramp), ask anchored right (bear ramp)
  for (let k = 0; k < D.rows; k++) {
    const r = D.R[k]; const f = grow(k);
    if (f <= 0) continue;
    const mul = T.mul ? T.mul[k] : 1;
    const a = ev ? .5 : r.inOB ? 1 : look.aOut;
    let cb = RAMP_C[1](r.t), ca = RAMP_C[-1](r.t);
    if (ev) { const g1 = (cb[0] + cb[1] + cb[2]) / 3, g2 = (ca[0] + ca[1] + ca[2]) / 3; cb = mixRgb(cb, [g1, g1, g1], .75); ca = mixRgb(ca, [g2, g2, g2], .75); }
    const bl = Math.max(0, r.bid * f * mul), al = Math.max(0, r.ask * f * mul);
    const glow = !fast && r.hot && !ev && (pick || T.key === 'c2');
    if (glow) { ctx.save(); ctx.shadowBlur = pick ? 7 : 4; ctx.shadowColor = `rgba(${rgb},.85)`; }
    // the minority side of the book is drawn a touch quieter so the dominant flow reads first
    ctx.fillStyle = rgbStr(cb, a * (side > 0 || ev ? 1 : .74)); ctx.fillRect(1, r.y, bl, D.bar);
    ctx.fillStyle = rgbStr(ca, a * (side < 0 || ev ? 1 : .74)); ctx.fillRect(w - 1 - al, r.y, al, D.bar);
    if (glow) ctx.restore();
    if (ev || D.bar < 3) continue;
    // order seams
    if (look.notch) {
      ctx.fillStyle = r.hot ? 'rgba(4,6,10,.38)' : 'rgba(4,6,10,.58)';
      for (let i = 0; i < r.nb.length; i++) { const x = r.nb[i]; if (x > bl - 4) break; ctx.fillRect(1 + x, r.y, 1, D.bar); }
      for (let i = 0; i < r.na.length; i++) { const x = r.na[i]; if (x > al - 4) break; ctx.fillRect(w - 2 - x, r.y, 1, D.bar); }
    }
    // hot tip on the dominant side's leading edge
    if (r.Ln > .5) {
      const dom = side > 0 ? bl : al; if (dom > 6) {
        const tc = side > 0 ? RAMP_C[1](Math.min(1, r.t + .35)) : RAMP_C[-1](Math.min(1, r.t + .35));
        ctx.fillStyle = rgbStr(tc, (r.inOB ? .95 : .7) * (a < 1 ? .9 : 1));
        if (side > 0) ctx.fillRect(1 + dom - 1.5, r.y, 1.5, D.bar); else ctx.fillRect(w - 1 - dom, r.y, 1.5, D.bar);
      }
    }
  }
  }
  if (ev) return;
  // OB zone (SMC box extends right)
  if (D.obR0 >= 0 && ms > 120) {
    const y0 = D.R[D.obR0].y - 1, y1 = D.R[D.obR1].y + D.bar + 1; const x0 = Math.round(0.16 * w);
    if (!T.pick) { ctx.fillStyle = `rgba(${rgb},.13)`; ctx.fillRect(x0, y0, w - x0, y1 - y0); }
    if (T.pick && !fast) { ctx.save(); ctx.shadowBlur = 6; ctx.shadowColor = `rgba(${rgb},.9)`; }
    ctx.fillStyle = `rgba(${rgb},.9)`; ctx.fillRect(x0, side > 0 ? y0 : y1 - 1, w - x0, 1);
    if (T.pick && !fast) ctx.restore();
    ctx.fillStyle = `rgba(${rgb},.35)`; ctx.fillRect(x0, side > 0 ? y1 - 1 : y0, w - x0, 1);
    ctx.fillStyle = rgba(hot, .85); ctx.fillRect(x0, y0, 3, y1 - y0);
    // FVG
    if (h >= 80 && S.tier3) {
      const fk = side > 0 ? D.obR0 - 2 : D.obR1 + 1;
      if (fk >= 0 && fk + 1 < D.rows && (side > 0 ? fk > D.ltpRow : fk + 1 < D.ltpRow)) {
        const fy0 = D.R[fk].y - 1, fy1 = D.R[fk + 1].y + D.bar + 1;
        ctx.save(); ctx.beginPath(); ctx.rect(x0 + 4, fy0, w - x0 - 6, fy1 - fy0); ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let x = x0 - 20; x < w + 20; x += 4) { ctx.moveTo(x, fy1); ctx.lineTo(x + (fy1 - fy0), fy0); } ctx.stroke(); ctx.restore();
      }
    }
  }
  // VWAP (structure = blue), wide tiles only
  if (look.vwap && D.vwRow >= 0 && Math.abs(D.vwRow - D.ltpRow) > 1 && ms > 140) {
    const vy = Math.round(D.R[D.vwRow].y + D.bar / 2) + .5;
    ctx.strokeStyle = 'rgba(111,163,255,.55)'; ctx.setLineDash([1, 2]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(0.16 * w), vy); ctx.lineTo(w - 8, vy); ctx.stroke(); ctx.setLineDash([]);
  }
  // LTP marker: dashed line, notch, boxed price chip
  if (ms > 160) {
    const ly = Math.round(D.R[D.ltpRow].y + D.bar / 2) + .5;
    ctx.strokeStyle = 'rgba(244,247,255,.75)'; ctx.setLineDash([3, 2]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(w - 5, ly); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#F4F7FF'; ctx.beginPath(); ctx.moveTo(w, ly - 3.5); ctx.lineTo(w - 5, ly); ctx.lineTo(w, ly + 3.5); ctx.closePath(); ctx.fill();
    if (w >= 130) {
      const txt = inr(s.l); const fs = S.stacked ? 10 : Math.max(9 * S.tx, 9 / (S.s || 1)); ctx.font = `600 ${fs}px ${FONT_NUM}`;
      const cw = T.ltpCw && T.ltpTxt === txt && T.ltpFs === fs ? T.ltpCw : (T.ltpTxt = txt, T.ltpFs = fs, T.ltpCw = Math.ceil(ctx.measureText(txt).width) + 8);
      const ch = Math.round(fs + 4);
      const bx = w - 7 - cw;
      let cy = ly;
      const pb = T.plateBox; // keep the chip clear of the label plate
      if (pb && bx < pb.r + 2 && cy - ch / 2 < pb.b + 2) cy = pb.b + 3 + ch / 2;
      const rb = T.rkBox; // and clear of the rank badge on the right edge
      if (rb && bx + cw > rb.l - 2 && cy - ch / 2 < rb.b + 2 && cy + ch / 2 > rb.t - 2) cy = rb.b + 3 + ch / 2;
      cy = clamp(cy, ch / 2 + 2, h - ch / 2 - 5);
      if (Math.abs(cy - ly) > 3) { ctx.fillStyle = 'rgba(244,247,255,.5)'; ctx.fillRect(w - 6, Math.min(ly, cy), 1, Math.abs(cy - ly)); }
      if (!fast) { ctx.save(); ctx.shadowBlur = 6; ctx.shadowColor = 'rgba(0,0,0,.6)'; }
      ctx.fillStyle = 'rgba(236,242,250,.94)'; roundRect(ctx, bx, Math.round(cy - ch / 2), cw, ch, 2); ctx.fill();
      if (!fast) ctx.restore();
      ctx.fillStyle = '#05070B'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(txt, bx + 4, Math.round(cy - ch / 2) + ch / 2 + .5);
      T.ltpBox = { x0: bx, x1: bx + cw, y0: cy - ch / 2, y1: cy + ch / 2 };  // lets the hover chain step around the chip
    }
  }
  drawPocLabel(T, D, ms);
  // delta meter (spine-facing edge)
  const dmax = T.dmax || Math.abs(s.delta); const len = (w / 2 - 6) * clamp(Math.abs(s.delta) / dmax, 0.12, 1);
  const dy = side > 0 ? h - 4 : 1; ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(4, dy, w - 8, 3);
  const g = ctx.createLinearGradient(w / 2, 0, w / 2 - side * len, 0); g.addColorStop(0, `rgba(${rgb},.5)`); g.addColorStop(1, `rgba(${rgb},1)`);
  ctx.fillStyle = g; if (side > 0) ctx.fillRect(w / 2 - len, dy, len, 3); else ctx.fillRect(w / 2, dy, len, 3);
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(w / 2 - .5, dy - 1, 1, 5);
}

/* ---- label plate ---- */
function tilePlateSpec(T) {
  const w = T.w, pick = !!T.pick, tx = S.tx || 1;
  const tk0 = (pick ? 20 : clamp(w / 7, 11, 18)) * tx;
  const inv = 1 / (S.s || 1);
  const pc0 = Math.max((pick ? 15 : clamp(w / 11, 10, 14)) * tx, 9.5 * inv);
  const micro = Math.max(7.5 * tx, 8.5 * inv);   // build-up / SEC CAP chips: never below ~8.5px real
  const small = T.key === 'c3' || T.key === 'c4';
  const rkFs = small ? Math.max(9 * tx, 8.5 * inv) : Math.max(9.5 * tx, 9 * inv);
  const floor = Math.max(10, 9 / (S.s || 1));
  const mgW = pick ? Math.round(26 * Math.min(tx, 1.2)) : 0;
  const tkAvail = w - 3 - 9 - 3 - (pick ? mgW + 6 : 0);
  return { tk0, pc0, floor, mgW, tkAvail, micro, rkFs };
}
function tickerFit(sym, fs0, avail, floor) {
  const n = sym.length; const w100 = tileMeasure(sym, `600 100px ${FONT_TK}`);
  const W = (fs, ls) => w100 * fs / 100 + ls * fs * n;
  let fs = fs0, ls = 0.01;
  if (W(fs, ls) > avail) ls = -0.01;
  if (W(fs, ls) > avail) fs = Math.max(floor, Math.floor(avail / (w100 / 100 + ls * n) * 4) / 4);
  const sx = W(fs, ls) > avail ? avail / W(fs, ls) : 1;
  return { fs, ls, sx, width: W(fs, ls) * sx };
}
function applyTicker(tk, f) {
  tk.style.fontSize = f.fs + 'px'; tk.style.letterSpacing = f.ls + 'em';
  if (f.sx < 1) { tk.style.transform = `scaleX(${f.sx.toFixed(3)})`; tk.style.transformOrigin = '0 50%'; tk.style.marginRight = (-(1 - f.sx) * f.width / f.sx).toFixed(1) + 'px'; }
  else { tk.style.transform = ''; tk.style.marginRight = ''; }
}
function tileSplitNote(s) {
  if (!s.ag) return 'No buy/sell split yet (needs the live Upstox feed)';
  let t = '';
  if (s.ag.since) { const d = new Date(s.ag.since + 5.5 * 3600e3); t = ` since ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} IST`; }
  return `Green / red = aggressive buy / sell volume (live feed${t}, ${s.ag.cov}% of the day's volume classified); grey = side unknown`;
}
function buildTile(M, T, parent, mode, defer) {
  const s = T.s, side = s.side; const pick = !!T.pick; const ev = !!s.event;
  const d = el('div', `tile ${T.key}${pick ? ' pk' : ''}${ev ? ' ev' : ''} ${side > 0 ? 'bu' : 'be'}`, parent);
  d.dataset.k = s.s; if (!s._anchor) d.title = ev ? `${s.s} · Click to copy code · ⌘+Click to open Upstox` : `${s.s} · Bars = volume traded at each price today (5-min candles); brighter = 70% value area, POC = busiest price · ${tileSplitNote(s)} · Click to copy code · ⌘+Click to open Upstox`;
  d.style.setProperty('--sc', ev ? '255,176,32' : SC[side]); d.style.setProperty('--hi', ev ? '255,176,32' : SCHI[side]);
  if (mode !== 'stack') css(d, { left: T.x, top: T.y, width: T.w, height: T.h });
  else css(d, { position: 'relative', width: '100%', height: T.h });
  const strength = Math.abs(2 * s.p - 1);
  d.style.setProperty('--ba', ev ? .5 : (0.25 + 0.35 * clamp((strength - .8) / .2, 0, 1)).toFixed(2));
  T.el = d; T.pick = pick; T.mode = mode;
  const w = T.w, h = T.h;
  const { cv, ctx } = localCanvas(d, w, h, (mode === 'stack' ? 1 : S.s) * S.dpr, '');
  T.cv = cv; T.ctx = ctx;
  if (!ev) cv.style.opacity = mode === 'stack' ? 1 : (COLDIM[T.key] || 1);
  T.dmax = Math.max(...M.selected.filter(x => !x.event).map(x => Math.abs(x.delta)));
  if (ev) {
    el('div', 'haz', d);
    const tx = el('div', 'evtxt', d); tx.innerHTML = `<b>${s.s}</b><span>${pctStr(s.c)}</span>`;
    el('div', 'rk', d, '⊘');
    el('div', 'bd', d);
    fitEventTile(T);
    T.rd = tileRows(s, w, h, 0, T.key); tileArrays(T);
    drawTileCanvas(T, 1e9);
    return d;
  }
  el('div', 'bd', d);
  // plate
  const pl = el('div', 'plate', d); T.plate = pl;
  const sp = tilePlateSpec(T); T.sp = sp;
  const tkr = `<div class="tkr">${s.s}</div>`;
  const pc = `<div class="pc" style="font-size:${sp.pc0.toFixed(2)}px">${pctStr(s.c)}</div>`;
  if (pick) pl.innerHTML = `<div class="row1"><div class="mg" style="width:${sp.mgW}px;height:${sp.mgW}px;font-size:${(sp.mgW / 2).toFixed(1)}px;background:linear-gradient(135deg,rgba(${SC[side]},.34),rgba(10,15,23,.92) 85%);border:1px solid rgba(${SC[side]},.5)">${monogram(s)}</div><div class="tw">${tkr}${pc}</div></div>`;
  else pl.innerHTML = tkr + pc;
  if (T.key === 'c1' || T.key === 'c2') {
    const sub = el('div', 'sub', pl);
    const bu = el('span', 'buc', sub, s.bu);
    // chip must sit inside the plate: condense, then shrink to ~8px real, else hide it (never the ticker)
    let ls = 0.08; const avail = T.w - 3 - 9 - 3, cw = fs => tileMeasure(s.bu, `700 ${fs}px ${FONT_UI}`) + ls * fs * s.bu.length + 8;
    let bfs = sp.micro; if (cw(bfs) > avail) ls = 0.03;
    if (cw(bfs) > avail) bfs = Math.max(8 / (S.s || 1), Math.floor((avail - 8) / (tileMeasure(s.bu, `700 100px ${FONT_UI}`) / 100 + ls * s.bu.length) * 4) / 4);
    bu.style.fontSize = bfs.toFixed(2) + 'px'; bu.style.letterSpacing = ls + 'em'; if (cw(bfs) > avail + .5) bu.style.display = 'none';
    if (pick) { const pp = el('span', 'pips', sub); pp.innerHTML = s.pips.map(x => `<i class="${x ? 'on' : ''}"></i>`).join(''); }
  }
  if (s.secCap) { const sub2 = pl.querySelector('.sub') || el('div', 'sub', pl); el('span', 'seccap', sub2, 'SEC CAP').style.fontSize = sp.micro.toFixed(2) + 'px'; }
  if (s.surge) d.classList.add('surge');   // +10% up-move: cyan outline (still an ordinary pick)
  T.tkEl = pl.querySelector('.tkr'); T.pcEl = pl.querySelector('.pc');
  T.tkFit = tickerFit(s.s, sp.tk0, sp.tkAvail, sp.floor); applyTicker(T.tkEl, T.tkFit);
  const rk = el('div', 'rk', d, String(s.rank).padStart(2, '0')); T.rkEl = rk;
  rk.style.fontSize = sp.rkFs.toFixed(2) + 'px';
  ['tl', 'tr', 'bl', 'brr'].forEach(c => el('div', 'br ' + c, d));
  if (pick) {
    el('div', 'latch', d);
    if (mode !== 'stack') { const ret = el('div', 'ret', parent, '<i></i><i></i><i></i><i></i>'); css(ret, { left: T.x - 5, top: T.y - 5, width: T.w + 10, height: T.h + 10 }); T.ret = ret; }
  }
  if (!defer) { readTilePlate(T); finishTile(T); }
  return d;
}
function tileArrays(T) {
  const n = T.rd.rows;
  T.mul = new Float32Array(n).fill(1); T.mulT = new Float32Array(n).fill(1); T.mul0 = new Float32Array(n).fill(1); T.tw = new Float32Array(n).fill(-1);
}
/* read the plate geometry (tile-local px). Batched by buildTiles so the stage lays out once. */
function tileOffset(e, root) { let x = 0, y = 0; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y }; }
function readTilePlate(T) {
  const pl = T.plate; if (!pl) return;
  // hide the sub-line (build-up / pips) before the plate may crowd the ladder
  const sub = pl.querySelector('.sub');
  if (sub) {
    const tall = () => pl.offsetTop + pl.offsetHeight > T.h * 0.62;
    const hide = sel => { const e = sub.querySelector(sel); if (e && e.style.display !== 'none' && tall()) e.style.display = 'none'; };
    hide('.pips'); hide('.buc');
    if (!sub.querySelector('.seccap') && tall()) sub.style.display = 'none';
  }
  let b = pl.offsetTop + pl.offsetHeight, r = pl.offsetLeft + pl.offsetWidth;
  if (!pl.offsetHeight) { b = 6 + (T.tkFit ? T.tkFit.fs : 14) + T.sp.pc0 * 1.1 + (T.key === 'c1' || T.key === 'c2' ? 16 : 0); r = T.w * .7; }
  T.plateBox = { b, r };
  const pc = T.pcEl;
  if (pc && pc.offsetHeight) { const o = tileOffset(pc, T.el); T.pcMid = o.y + pc.offsetHeight / 2; T.pcLeft = o.x; T.pcW = pc.offsetWidth; }
  else { T.pcMid = null; }
  T.tkOffset = T.tkFit && T.tkEl ? tileOffset(T.tkEl, T.el) : null;
  T.rkW = T.rkEl && T.rkEl.offsetWidth || 20; T.rkH = T.rkEl && T.rkEl.offsetHeight || 13;
}
function finishTile(T) {
  const s = T.s, w = T.w, h = T.h, d = T.el;
  // rank badge: right edge, vertically centred on the % line (keeps the ticker row full width)
  if (T.rkEl && T.pcMid != null) {
    const rt = Math.round(T.pcMid - T.rkH / 2); T.rkEl.style.top = rt + 'px';
    T.rkBox = { l: w - 4 - T.rkW, t: rt, b: rt + T.rkH };
    // % must never run under the badge
    const room = w - 4 - T.rkW - 6 - T.pcLeft;
    if (T.pcW > room && T.pcEl) {
      const fs0 = parseFloat(T.pcEl.style.fontSize), fl = T.mode === 'stack' ? 10 : 9.5 / (S.s || 1);
      const fs = Math.max(Math.min(fs0, fl), fs0 * room / T.pcW); T.pcEl.style.fontSize = fs.toFixed(2) + 'px';
      // still no room at the floor: lift the badge to the ticker row's right end
      const tko = T.tkOffset;
      if (fs0 * room / T.pcW < fl && tko && tko.x + T.tkFit.width < w - 4 - T.rkW - 4) { const tkTop = tko.y; T.rkEl.style.top = Math.round(tkTop + (T.tkFit.fs - T.rkH) / 2) + 'px'; T.rkBox = { l: w - 4 - T.rkW, t: parseFloat(T.rkEl.style.top), b: parseFloat(T.rkEl.style.top) + T.rkH }; }
    }
  }
  T.rd = tileRows(s, w, h, T.plateBox ? T.plateBox.b + 2 : 0, T.key); tileArrays(T);
  // OB pulse overlay for picks
  const old = d.querySelector('.obpulse'); if (old) old.remove();
  if (T.pick && T.rd.obR0 >= 0) {
    const y0 = T.rd.R[T.rd.obR0].y - 1, y1 = T.rd.R[T.rd.obR1].y + T.rd.bar + 1, x0 = Math.round(0.16 * w);
    const ob = el('div', 'obpulse'); d.insertBefore(ob, T.plate); css(ob, { left: x0, top: y0, height: y1 - y0 }); ob.style.right = '0';
  }
  drawTileCanvas(T, 1e9);
}
function fitEventTile(T) {
  const d = T.el; const b = d.querySelector('.evtxt b'), sp = d.querySelector('.evtxt span'); if (!b || !sp) return;
  const tx = S.tx || 1, floor = S.stacked ? 10 : Math.max(9.5, 9 / (S.s || 1));
  let f1 = 15 * tx, f2 = 12 * tx;
  const avail = T.w - 8 - 26 - 8 - 10 - 10; // left pad, ⊘ badge, gap, two chip paddings
  const w1 = tileMeasure(T.s.s, `700 100px ${FONT_TK}`) / 100 * 1.03, w2 = tileMeasure(pctStr(T.s.c), `700 100px ${FONT_NUM}`) / 100;
  const need = f1 * w1 + f2 * w2; if (need > avail) { const k = avail / need; f1 = Math.max(floor, f1 * k); f2 = Math.max(floor, f2 * k); }
  b.style.fontSize = f1.toFixed(2) + 'px'; sp.style.fontSize = f2.toFixed(2) + 'px';
}
function fitTilePlate(T) {
  const d = T.el; if (!d) return;
  if (T.s.event) { fitEventTile(T); return; }
  if (!T.tkEl) return;
  // re-fit (fonts may have arrived / container may have resized) and re-lay the ladder under the plate
  const sp = tilePlateSpec(T); T.sp = sp; T.tkFit = tickerFit(T.s.s, sp.tk0, sp.tkAvail, sp.floor); applyTicker(T.tkEl, T.tkFit);
  readTilePlate(T); finishTile(T);
}
function buildTiles(M, G, root) {
  root.innerHTML = '';
  G.tiles.forEach(T => buildTile(M, T, root, 'stage', true));
  // one ticker size per column (the longest symbol sets it) so every column reads as one typeset table
  const byCol = {}; G.tiles.forEach(T => { if (T.tkFit) (byCol[T.key] = byCol[T.key] || []).push(T); });
  Object.values(byCol).forEach(list => {
    const fs = Math.min(...list.map(T => T.tkFit.fs));
    list.forEach(T => { T.tkFit = tickerFit(T.s.s, fs, T.sp.tkAvail, T.sp.floor); applyTicker(T.tkEl, T.tkFit); });
  });
  G.tiles.forEach(T => { if (T.plate) readTilePlate(T); });
  G.tiles.forEach(T => { if (T.plate) finishTile(T); });
}

/* ================= D: trade tickets (the prize) =================
   Every level and price printed here is exact model output (§3.6). The 5-minute candles are derived in this module
   from the model's 1-minute path plus a deterministic, per-symbol micro-structure: consolidation, the order-block
   base candle (range == the OB zone exactly), a displacement that leaves a fair-value gap, and a pullback that wicks
   into the block and is rejected, closing exactly on the LTP. */
const C5N = 75;                               // 09:15 -> 15:30 in 5-minute candles
const TK_PITCH = 3.7;                         // design px per candle (3px body + gap)
const TKF = { val: 11, lab: 8, hard: 9.4 };   // real-px floors: decision values, labels, last resort

function computeStockOhlc(s, needArrays) {
  const P = s.P; if (!P) return;
  const r = rng(s.s, 'ohlc');
  let sd = 0; for (let t = 1; t <= NT; t++) sd += (P[t] - P[t - 1]) ** 2; sd = Math.sqrt(sd / NT) || s.l * 0.0005;
  let sp = 0; for (let t = 1; t <= NT; t++) sp += (s.pct[t] - s.pct[t - 1]) ** 2; sp = Math.sqrt(sp / NT) || 0.01;
  let dayH = -1e18, dayL = 1e18, pv = 0, vv = 0;
  const O = needArrays ? new Float64Array(NT + 1) : null;
  const H = needArrays ? new Float64Array(NT + 1) : null;
  const Lo = needArrays ? new Float64Array(NT + 1) : null;
  const C = needArrays ? new Float64Array(NT + 1) : null;
  const V = needArrays ? new Float64Array(NT + 1) : null;
  const vwap = needArrays ? new Float64Array(NT + 1) : null;
  const inOB = t => s.L && t > 15 * s.kOB && t <= 15 * s.kOB + 15;
  for (let t = 1; t <= NT; t++) {
    const o = P[t - 1], c = P[t];
    let h = Math.max(o, c) + Math.abs(gauss(r)) * 0.25 * sd, l = Math.min(o, c) - Math.abs(gauss(r)) * 0.25 * sd;
    if (inOB(t)) { h = Math.min(h, s.L.obHi); l = Math.max(l, s.L.obLo); }
    const u = t / NT; const U = 1.8 - 3.2 * u + 3.0 * u * u;
    const v = s.w * U * (1 + 3 * Math.abs(s.pct[t] - s.pct[t - 1]) / sp) * (0.8 + 0.4 * r());
    pv += (h + l + c) / 3 * v; vv += v;
    dayH = Math.max(dayH, h); dayL = Math.min(dayL, l);
    if (needArrays) { O[t] = o; H[t] = h; Lo[t] = l; C[t] = c; V[t] = v; vwap[t] = pv / vv; }
  }
  if (needArrays) {
    vwap[0] = P[0];
    s.O = O; s.H = H; s.Lo = Lo; s.C = C; s.V = V; s.vwap = vwap;
    s._hasOhlc = true;
  } else {
    s._hasOhlc = false;
  }
  s.dayH = dayH; s.dayL = dayL;
  s.vwapEnd = pv / (vv || 1); s.volTot = vv;
  if (s.f && s.f.vw > 0) s.vwapEnd = s.f.vw;   // the feed's real session VWAP beats one computed from a modelled path
  if (s.x && typeof obRealTape === 'function') obRealTape(s);
  s.vwapHold = s.side > 0 ? s.l > s.vwapEnd : s.l < s.vwapEnd;
}
function ensureStockOhlc(s) {
  if (!s || s._hasOhlc || s.x) return;
  computeStockOhlc(s, true);
}
function candles5(s) {
  if (s._c5) return s._c5;
  if (s.x && s.x.k) return (s._c5 = obCandles(s));
  ensureStockOhlc(s);
  const L = s.L, side = s.side, A = s.ATR, N = C5N, r = rng(s.s, 'c5');
  const zl = L.obLo, zh = L.obHi, zr = zh - zl;
  // side units: 0 = far edge of the block, 1 = near edge, larger = further in the trade direction
  const V = p => side > 0 ? (p - zl) / zr : (zh - p) / zr;
  const U = v => side > 0 ? zl + v * zr : zh - v * zr;
  const kB = 3 * s.kOB + 2;                                   // OB base: last opposite candle before the displacement
  const kub = clamp(Math.floor(s.ub * NT / 5), 4, kB - 14);   // morning breakout candle
  const vL = V(s.l);
  const c = new Float64Array(N), o = new Float64Array(N), hv = new Float64Array(N), lv = new Float64Array(N);
  for (let k = 0; k < N; k++) c[k] = V(s.C[5 * k + 5]);
  // micro-structure: a momentum random walk (swings, runs, pullbacks), bridged back onto the model path at the
  // segment ends so the day's structure and every anchor stay exact; plus a little candle-to-candle chop
  const sg = 0.078 * A / zr, e = new Float64Array(N); let m = 0;
  for (let k = 0; k < N; k++) { m = 0.28 * m + gauss(r) * sg; e[k] = m; }
  const bridgeSeg = (a, b, amp) => { if (b - a < 3) return; let w = 0; const W = []; for (let k = a; k <= b; k++) { w += e[k]; W.push(w); } for (let k = a; k <= b; k++) { const f = (k - a) / (b - a); c[k] += amp(k) * (W[k - a] - (f * W[b - a])); } };
  const soft = k => (k === kub || k === kub + 1) ? .45 : 1;
  bridgeSeg(0, kB - 3, soft); bridgeSeg(kB + 3, N - 1, k => k <= kB + 5 ? .5 : 1);
  for (let k = 1; k < N - 1; k++) if (k < kB - 3 || k > kB + 3) c[k] += gauss(r) * 0.03 * A / zr;
  // base: tight consolidation inside the zone, then the OB candle spanning it exactly
  c[kB - 3] = clamp(c[kB - 3], 0.62, 1.3);
  c[kB - 2] = 0.58 + 0.14 * r(); c[kB - 1] = 0.76 + 0.08 * r(); c[kB] = 0.22 + 0.08 * r();
  // displacement away from the block (leaves a fair-value gap above it)
  c[kB + 1] = 1.30 + 0.08 * r(); c[kB + 2] = 1.70 + 0.08 * r();
  c[kB + 3] = Math.max(c[kB + 3], 1.92 + 0.06 * r()); c[kB + 4] = Math.max(c[kB + 4], 2.02 + 0.08 * r());
  // retest: the pullback wicks into the top of the block and is rejected; close == LTP
  const kd = N - 1 - (2 + Math.floor(r() * 3));
  const ka = Math.max(kB + 5, kd - 4), vd = 1.38 + 0.1 * r();
  for (let k = kB + 3; k < ka; k++) c[k] = Math.max(c[k], 1.55 + 0.1 * r());
  for (let k = ka + 1; k <= kd; k++) c[k] = lerp(c[ka], vd, (k - ka) / (kd - ka)) + (k < kd ? (r() - .5) * .1 : 0);
  for (let k = kd + 1; k < N; k++) c[k] = Math.max(1.32, lerp(vd, vL, (k - kd) / (N - 1 - kd)) + (k < N - 1 ? (r() - .5) * .08 : 0));
  c[N - 1] = vL;
  o[0] = V(s.O[1]); for (let k = 1; k < N; k++) o[k] = c[k - 1];
  const sw = 0.06 * A / zr;
  for (let k = 0; k < N; k++) {
    const b = Math.abs(c[k] - o[k]);
    let up = Math.abs(gauss(r)) * sw * (0.45 + r()) + b * 0.18 * r(), dn = Math.abs(gauss(r)) * sw * (0.45 + r()) + b * 0.18 * r();
    if (r() < .08) up *= 2.4; if (r() < .08) dn *= 2.4;
    hv[k] = Math.max(o[k], c[k]) + up; lv[k] = Math.min(o[k], c[k]) - dn;
  }
  for (let k = Math.max(0, kB - 6); k < kB; k++) lv[k] = Math.max(lv[k], 0.05 + 0.05 * r());   // the block low is the sweep
  hv[kB - 2] = Math.min(hv[kB - 2], 0.96); hv[kB - 1] = Math.min(hv[kB - 1], 0.99);
  hv[kB] = 1; lv[kB] = 0;
  lv[kB + 1] = clamp(lv[kB + 1], 0.08, o[kB + 1]);
  lv[kB + 2] = clamp(lv[kB + 2], 1.13 + 0.05 * r(), Math.min(o[kB + 2], c[kB + 2]));      // fair-value gap = [1, lv(kB+2)]
  for (let k = kB + 3; k < N; k++) if (k !== kd) lv[k] = Math.max(lv[k], k < kd ? 1.24 : 1.2);
  lv[kd] = 0.9 + 0.07 * r();                                                                // tags the block
  const out = { o: [], h: [], l: [], c: [], vol: [], kB, kub, kd, kO: -1 };
  for (let k = 0; k < N; k++) {
    out.o.push(U(o[k])); out.c.push(U(c[k]));
    if (side > 0) { out.h.push(U(hv[k])); out.l.push(U(lv[k])); } else { out.h.push(U(lv[k])); out.l.push(U(hv[k])); }
    let v = 0; for (let t = 5 * k + 1; t <= 5 * k + 5; t++) v += s.V[t];
    out.vol.push(v * (1 + 2.2 * Math.abs(c[k] - o[k]) * zr / A));
  }
  out.c[N - 1] = s.l; out.h[kB] = zh; out.l[kB] = zl;
  out.fvg = [U(1), U(lv[kB + 2])].sort((a, b) => a - b);
  for (let k = kub; k >= Math.max(0, kub - 8); k--) if (c[k] < o[k]) { out.kO = k; break; }
  s._c5 = out;
  return out;
}
/* chip column spec: all four chips share one width so the column reads as a price axis.
   Decision values: >= 12px design and >= 11.2px real; keys >= 9px design and >= 9px real, full opacity.
   The four chips (plus 1px gaps) must always fit inside the chart: if the chart is short, the chips shrink
   to fit rather than spill below it. */
function chipSpec(s, T, compact, chartH) {
  const L = s.L, inv = 1 / (S.s || 1);
  let fs = Math.max(compact ? 11.5 : 12, 11.2 * inv), pfs = Math.max(9, 9 * inv);
  let h = Math.ceil(fs + 4);
  const hMax = chartH ? Math.floor((chartH - 5) / 4) : h;
  if (h > hMax) { h = hMax; fs = Math.min(fs, h - 3); }
  pfs = Math.min(pfs, fs * 0.8);
  const mx = Math.max(...[L.T2, L.T1, L.E, L.SL].map(p => inr(p).length));
  const pw = Math.ceil(pfs * 1.5);
  return { fs, pfs, pw, w: Math.ceil(10 + pw + 3 + mx * 0.6 * fs * 0.98), h };
}
function chartGeom(s, cw, ch, opt) {
  const L = s.L, C = candles5(s);
  const vpW = opt.vp ? (opt.vpW || 20) : 0, x0 = vpW ? vpW + 4 : 3;
  const gutX = cw - opt.gutW, nowX = Math.round(gutX - opt.projW), area = nowX - 3 - x0;
  const nFit = clamp(Math.floor(area / TK_PITCH), 36, C5N);
  let k0 = C5N - nFit;
  // never open the chart on the breakout candle: show a proper consolidation first, or start after it
  if (C.kub + 2 >= k0 && C.kub - k0 < 6) { const alt = Math.max(0, C.kub - 6); k0 = area / (C5N - alt) >= 3.4 ? alt : Math.min(C.kub + 3, C5N - 36); }
  if (C.real) k0 = C.off;
  const n = C5N - k0, pitch = area / (C.real ? Math.max(n, 24) : n), xs = C.real ? x0 + area - n * pitch : x0;
  let lo = Math.min(L.SL, L.T2), hi = Math.max(L.SL, L.T2);
  for (let k = k0; k < C5N; k++) { lo = Math.min(lo, C.l[k]); hi = Math.max(hi, C.h[k]); }
  const rg = hi - lo, pmin = lo - rg * 0.02, pmax = hi + rg * 0.02;
  const cp = opt.chip ? opt.chip.h / 2 + 1 : 3;
  const yT = Math.max(opt.padT || 3, cp), yB = ch - Math.max(opt.padB || 3, cp);
  const y = p => yT + (pmax - p) / (pmax - pmin) * (yB - yT);
  const xl = k => xs + (k - k0) * pitch;
  return { cw, ch, vpW, x0, gutX, nowX, projW: opt.projW, k0, n, pitch, pmin, pmax, yT, yB, y, xl, xc: k => xl(k) + pitch / 2, xt: t => xs + (t / 5 - k0) * pitch, C };
}
function drawChartCanvas(ctx, s, g, opt) {
  const L = s.L, side = s.side, rgb = SC[side], hot = SCHOT[side], C = g.C, K = opt.k || 1, T = opt.T || 1;
  const { cw, ch, y, x0, nowX, gutX, k0, pitch } = g;
  const sn = v => Math.round(v * K) / K, px = 1 / K, hair = Math.max(1, Math.round(K)) / K;
  ctx.clearRect(0, 0, cw, ch);
  // grid
  ctx.fillStyle = 'rgba(255,255,255,.035)';
  for (let i = 1; i < 5; i++) ctx.fillRect(x0, sn(g.yT + (g.yB - g.yT) * i / 5), gutX - x0, hair);
  for (let m = 45; m < 375; m += 60) {
    const k = C.real ? C.off + m / C.iv : m / 5; if (k <= k0) continue; const X = sn(g.xl(k)); if (X > nowX - 6) continue;
    ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(X, 0, hair, ch);
    if (opt.timeAxis && X - x0 > 14 && nowX - X > 16 && (!C.real || ((m - 45) / 60) % Math.max(1, Math.ceil((opt.stack ? 38 : 28) / (60 / C.iv * pitch))) === 0)) { ctx.font = `500 ${opt.stack ? 10 : 7.5 * T}px ${FONT_NUM}`; ctx.fillStyle = 'rgba(122,138,160,.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(C.real ? fmtMin(obOpenMin() + m) : hhmm(m), X, ch - 1); }
  }
  // projection tint
  const pg = ctx.createLinearGradient(nowX, 0, gutX, 0); pg.addColorStop(0, `rgba(${rgb},.07)`); pg.addColorStop(1, `rgba(${rgb},.015)`);
  ctx.fillStyle = pg; ctx.fillRect(nowX, 0, cw - nowX, ch);
  // visible-range volume profile (hero)
  if (g.vpW) {
    const nb = clamp(Math.round((g.yB - g.yT) / 5.4), 16, 32), bins = new Float64Array(nb);
    const bi = p => (g.pmax - p) / (g.pmax - g.pmin) * nb;
    for (let k = k0; k < C5N; k++) {
      const a = bi(C.h[k]), b = bi(C.l[k]), span = Math.max(b - a, 1e-6);
      for (let j = Math.max(0, Math.floor(a)); j <= Math.min(nb - 1, Math.floor(b)); j++) { const ov = Math.min(b, j + 1) - Math.max(a, j); if (ov > 0) bins[j] += C.vol[k] * ov / span; }
    }
    let mx = 0, poc = 0, tot = 0; for (let j = 0; j < nb; j++) { tot += bins[j]; if (bins[j] > mx) { mx = bins[j]; poc = j; } }
    const va = new Set([poc]); let acc = bins[poc], lo = poc, hi = poc;
    while (acc < 0.7 * tot && (lo > 0 || hi < nb - 1)) { const a = lo > 0 ? bins[lo - 1] : -1, b = hi < nb - 1 ? bins[hi + 1] : -1; if (a >= b) { lo--; va.add(lo); acc += a; } else { hi++; va.add(hi); acc += b; } }
    const bh = (g.yB - g.yT) / nb;
    for (let j = 0; j < nb; j++) {
      if (!bins[j]) continue; const yy = sn(g.yT + j * bh + .5), hh = Math.max(px, sn(bh - 1.2)), len = Math.max(1, bins[j] / mx * (g.vpW - 1));
      if (j === poc) {
        ctx.save(); ctx.shadowColor = `rgba(${rgb},.9)`; ctx.shadowBlur = 5 * K; ctx.fillStyle = `rgba(${hot},.92)`; ctx.fillRect(0, yy, len, hh); ctx.restore();
        ctx.fillStyle = `rgba(${hot},.16)`; ctx.fillRect(x0, sn(yy + hh / 2), nowX - x0, hair);          // naked POC line
      }
      else { ctx.fillStyle = `rgba(${rgb},${va.has(j) ? .5 : .2})`; ctx.fillRect(0, yy, len, hh); }
    }
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(sn(g.vpW + 1.5), g.yT, hair, g.yB - g.yT);
  }
  // origin OB (older, dim): the base of the morning breakout
  if (C.kO >= k0) {
    const xa = sn(g.xl(C.kO)), ya = sn(y(C.h[C.kO])), yb = sn(y(C.l[C.kO]));
    ctx.fillStyle = `rgba(${rgb},.06)`; ctx.fillRect(xa, ya, nowX - xa, Math.max(2, yb - ya));
    ctx.setLineDash([3, 3]); ctx.strokeStyle = `rgba(${rgb},.32)`; ctx.lineWidth = px; ctx.strokeRect(xa + px / 2, ya + px / 2, nowX - xa - px, Math.max(2, yb - ya) - px); ctx.setLineDash([]);
  }
  // opposing zone (explains T2), faint, in the projection
  { const ya = y(Math.max(L.oppLo, L.oppHi)), yb = y(Math.min(L.oppLo, L.oppHi)); ctx.fillStyle = `rgba(${SC[-side]},.06)`; ctx.fillRect(nowX, ya, gutX - nowX, yb - ya); }
  // fair-value gap left by the displacement, open until the retest fills it
  { const xa = sn(g.xl(C.kF >= 0 ? C.kF : C.kB + 1)), xb = sn(g.xl(C.kd) + pitch / 2), ya = sn(y(C.fvg[1])), yb = sn(y(C.fvg[0]));
    if (yb - ya >= 1) { ctx.fillStyle = 'rgba(111,163,255,.11)'; ctx.fillRect(xa, ya, xb - xa, yb - ya); ctx.setLineDash([1, 2]); ctx.strokeStyle = 'rgba(111,163,255,.6)'; ctx.lineWidth = px; ctx.strokeRect(xa + px / 2, ya + px / 2, xb - xa - px, yb - ya - px); ctx.setLineDash([]); } }
  // faint level guides across the candle area
  const guide = (p, col, dash) => { const Y = sn(y(p)) + px / 2; ctx.strokeStyle = col; ctx.setLineDash(dash); ctx.lineWidth = px; ctx.beginPath(); ctx.moveTo(x0, Y); ctx.lineTo(nowX, Y); ctx.stroke(); ctx.setLineDash([]); };
  if (C.hist) obHistory(ctx, s, g, K);
  else { guide(L.T2, `rgba(${rgb},.16)`, [2, 4]); guide(L.T1, `rgba(${rgb},.11)`, [1, 4]); guide(L.SL, 'rgba(255,176,32,.16)', [4, 3]); }
  // VWAP (clipped to the price area so it never runs through the time axis)
  ctx.save(); ctx.beginPath(); ctx.rect(x0, g.yT, nowX - x0, g.yB - g.yT); ctx.clip();
  ctx.strokeStyle = 'rgba(111,163,255,.72)'; ctx.setLineDash([3, 2]); ctx.lineWidth = Math.max(px, 1); ctx.beginPath();
  let first = true; for (let t = 5 * k0 + 1; t <= NT; t += 2) { const X = g.xt(t), Y = y(s.vwap[t]); first ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); first = false; }
  ctx.lineTo(nowX - 2, y(s.vwap[NT])); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  if (opt.vwapTag) {
    // label the VWAP line where it is clear of candles, the block, the legend and the time axis
    const vfs = opt.stack ? 10 : 7.5 * T; ctx.font = `600 ${vfs}px ${FONT_NUM}`; const txt = 'VWAP ' + inr(s.vwap[NT]), tw = ctx.measureText(txt).width, th = vfs;
    const obA = y(L.obHi), obB = y(L.obLo), xOB = g.xl(C.kB), lgW = opt.legendW || 0, lgH = 27 * T;
    const hit = (xa, xb, ya, yb) => {
      if (ya < 1 || yb > g.yB - 1) return true;
      if (xb > xOB - 2 && ya < obB + 2 && yb > obA - 2) return true;
      if (lgW && xa < x0 + 3 + lgW + 4 && (side > 0 ? ya < 3 + lgH + 3 : yb > g.yB - lgH - 3)) return true;
      if (g.labs && g.labs.some(r => xa < r.x + r.w + 2 && xb > r.x - 2 && ya < r.y + r.h + 1 && yb > r.y - 1)) return true;
      for (let k = Math.max(k0, Math.floor(k0 + (xa - g.xl(k0)) / pitch) - 1); k < C5N && g.xl(k) < xb + 1; k++) if (y(C.h[k]) < yb + 2 && y(C.l[k]) > ya - 2) return true;
      return false;
    };
    let spot = null;
    for (let xr = nowX - 4; xr > x0 + tw + 6 && !spot; xr -= 5) {
      const t = clamp(Math.round((xr - tw / 2 - g.xl(k0)) / pitch * 5 + 5 * k0), 1, NT), Y = y(s.vwap[t]);
      for (const up of side > 0 ? [false, true] : [true, false]) { const ya = up ? Y - 3 - th : Y + 3; if (!hit(xr - tw, xr, ya, ya + th)) { spot = [xr, ya]; break; } }
    }
    if (spot) { ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillStyle = 'rgba(4,7,11,.55)'; ctx.fillRect(spot[0] - tw - 2, spot[1] - 1, tw + 4, th + 2); ctx.fillStyle = 'rgba(111,163,255,.95)'; ctx.fillText(txt, spot[0], spot[1]); }
  }
  // depth under the tape: soft side-tinted area below (BUY) / above (SELL) the closes
  { ctx.save(); ctx.beginPath(); const base = side > 0 ? g.yB : g.yT;
    for (let k = k0; k < C5N; k++) { const X = g.xc(k), Y = y(C.c[k]); k === k0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); }
    ctx.lineTo(nowX, y(s.l)); ctx.lineTo(nowX, base); ctx.lineTo(g.xc(k0), base); ctx.closePath();
    const ga = ctx.createLinearGradient(0, side > 0 ? g.yT : g.yB, 0, base); ga.addColorStop(0, `rgba(${rgb},.20)`); ga.addColorStop(1, `rgba(${rgb},.02)`);
    ctx.fillStyle = ga; ctx.fill(); ctx.restore(); }
  // candles: monochrome (trend = side colour, counter-trend = slate)
  const bw = Math.min(pitch - 0.5, Math.max(3, pitch * 0.78));
  for (let k = k0; k < C5N; k++) {
    const o = C.o[k], c = C.c[k], up = c >= o, trend = side > 0 ? up : !up;
    const xL = g.xl(k) + (pitch - bw) / 2;
    const bx0 = sn(xL), bx1 = Math.max(bx0 + px, sn(xL + bw)), wx = sn(xL + bw / 2 - hair / 2);
    ctx.fillStyle = trend ? `rgba(${rgb},.8)` : 'rgba(118,130,154,.85)';
    const yh = y(C.h[k]), yl = y(C.l[k]); ctx.fillRect(wx, yh, hair, Math.max(px, yl - yh));
    const yt = sn(y(Math.max(o, c))), yb = Math.max(yt + px, sn(y(Math.min(o, c))));
    ctx.fillStyle = trend ? `rgb(${rgb})` : '#56627A'; ctx.fillRect(bx0, yt, bx1 - bx0, yb - yt);
    if (k === C.kB) { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = px; ctx.strokeRect(bx0 - 1.5 + px / 2, sn(yh) - 1.5 + px / 2, bx1 - bx0 + 3 - px, sn(yl) - sn(yh) + 3 - px); }
  }
  // price-axis hairline at the chip column
  ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(sn(gutX - 1), 2, hair, ch - 4);
  // NOW
  ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = px; ctx.setLineDash([1, 2]); ctx.beginPath(); ctx.moveTo(nowX + px / 2, 0); ctx.lineTo(nowX + px / 2, ch); ctx.stroke(); ctx.setLineDash([]);
}
function buildChart(parent, s, cw, ch, opt) {
  const L = s.L, side = s.side, rgb = SC[side], T = opt.T || 1, cs = opt.chip;
  const box = el('div', 'chart', parent); css(box, { left: opt.x, top: opt.y, width: cw, height: ch });
  if (candles5(s).hist) opt = Object.assign({}, opt, { gutW: 2 });   // levels are labelled where they were marked, not stacked at the end
  const g = chartGeom(s, cw, ch, opt), C = g.C, y = g.y;
  opt.legendW = Math.min(g.nowX - 8 - g.x0, (8 + `OI +00.0% · Δ ${lakh(s.delta)}`.length * 0.6 * 9.5 * T));
  if (C.hist) { g.labs = obPlaceLabels(s, g, opt); if (opt.mids) obPlaceMids(s, g, opt); }   // popups: the levels in between too
  const { cv, ctx } = localCanvas(box, cw, ch, opt.k, ''); drawChartCanvas(ctx, s, g, opt);
  cv.className = 'cc';
  // active OB: sits on the base candle, extends right through NOW to the chart edge
  const xa = Math.round(g.xl(C.kB) + (g.pitch - Math.min(g.pitch - 0.5, Math.max(3, g.pitch * 0.78))) / 2) - 2;
  const obT = y(L.obHi), obH = Math.max(3, y(L.obLo) - obT);
  const ob = el('div', 'ov ob', box); css(ob, { left: xa, top: obT, width: cw - xa, height: obH });
  const tg = el('div', 't', ob, 'OB'); const tgX = Math.round(g.xl(C.kB + 2) - xa + 2), tfs = Math.min((opt.stack || S.stacked) ? 10 : 7.5 * T, obH - 2.5);
  if (tfs >= ((opt.stack || S.stacked) ? 10 : Math.max(6.5, 7.5 * T * 0.9))) css(tg, { left: tgX, top: Math.max(0.5, (obH - tfs) / 2 - 0.5), fontSize: tfs + 'px' });
  else css(tg, side > 0 ? { left: tgX, top: obH + 2 } : { left: tgX, top: -7.5 * T - 2 });
  // resting liquidity (Bookmap) inside the block, anchored at the chip column
  // resting liquidity still sitting in the block (Bookmap lines), ending at NOW
  const rr = rng(s.s, 'rest'), nRest = clamp(Math.floor(obH / 3.4), 2, 5), span = g.nowX - g.xl(C.kB + 2);
  for (let i = 0; i < nRest; i++) {
    const b = el('div', 'ov rl', box); const yy = obT + obH * (i + 0.5) / nRest;
    css(b, { top: Math.round(yy - 1), right: cw - g.nowX + 1, width: Math.round((0.3 + 0.6 * rr()) * span) });
    b.style.animationDuration = (700 + rr() * 700) + 'ms'; b.style.setProperty('--hot', SCHOT[side]);
  }
  // position tool (hero): reward box E -> T2, risk box E -> SL (amber)
  const pX = g.nowX + 3, pW = g.gutX - 3 - pX;
  if (opt.pos && pW >= 12) {
    const rw = el('div', 'ov pos', box); const ya = y(Math.max(L.E, L.T2)), yb = y(Math.min(L.E, L.T2));
    css(rw, { left: pX, top: ya, width: pW, height: yb - ya, background: `rgba(${rgb},.15)`, borderColor: `rgba(${rgb},.6)` });
    const lfs = (opt.stack || S.stacked) ? 10 : Math.max(9, 9 / S.s), rtxt = L.rr.toFixed(1) + 'R';
    if (rtxt.length * 0.6 * lfs <= pW - 2 && yb - ya >= lfs + 6) { const lab = el('div', 'rtag', rw, rtxt); css(lab, { fontSize: lfs + 'px', top: side > 0 ? 3 : 'auto', bottom: side > 0 ? 'auto' : 3 }); }
    const rk = el('div', 'ov pos', box); const ra = y(Math.max(L.E, L.SL)), rb = y(Math.min(L.E, L.SL));
    css(rk, { left: pX, top: ra, width: pW, height: rb - ra, background: 'rgba(255,176,32,.13)', borderColor: 'rgba(255,176,32,.55)' });
  }
  // chips: dodged >= 14px apart in a fixed right column; leaders where displaced
  const CH = cs.h, SP = CH + (4 * CH + 7 <= ch ? 2 : 1);
  const items = [['T2', L.T2], ['T1', L.T1], ['E', L.E], ['SL', L.SL]].map(([k, p]) => ({ k, p, ty: y(p), y: y(p) })).sort((a, b) => a.ty - b.ty);
  for (let it = 0; it < 60; it++) for (let i = 1; i < items.length; i++) { const d = items[i].y - items[i - 1].y; if (d < SP) { const p = (SP - d) / 2; items[i - 1].y -= p; items[i].y += p; } }
  const minY = CH / 2 + 1, maxY = ch - CH / 2 - 1;
  items.forEach(o => o.y = clamp(o.y, minY, maxY));
  for (let i = 1; i < items.length; i++) items[i].y = Math.max(items[i].y, items[i - 1].y + SP);
  items[3].y = Math.min(items[3].y, maxY); for (let i = 2; i >= 0; i--) items[i].y = Math.min(items[i].y, items[i + 1].y - SP);
  items[0].y = Math.max(items[0].y, minY); for (let i = 1; i < items.length; i++) items[i].y = Math.max(items[i].y, items[i - 1].y + SP);
  // never spill: if the stack still runs past the chart bottom, lift the whole stack
  const over = items[3].y - maxY; if (over > 0) items.forEach(o => o.y -= over);
  items.forEach(o => o.y = C.hist ? o.ty : Math.round(o.y));
  // level lines + entry band + leaders (one svg, revealed with the levels)
  const X0 = g.nowX, X1 = g.gutX - 2, cL = g.gutX + 1, st = { T2: `stroke="rgb(${rgb})"`, T1: `stroke="rgba(${SCHI[side]},.9)" stroke-dasharray="1 2"`, SL: 'stroke="rgba(255,176,32,.95)" stroke-dasharray="4 3"', E: 'stroke="rgba(255,255,255,.7)"' };
  const yA = Math.round(y(L.eHi)), yB = Math.round(y(L.eLo));
  let sv = `<svg width="${cw}" height="${ch}" viewBox="0 0 ${cw} ${ch}"><rect x="${X0}" y="${yA}" width="${X1 - X0}" height="${Math.max(1, yB - yA)}" fill="rgba(255,255,255,.10)"/>` +
    `<path d="M${X0} ${yA + .5}H${X1}M${X0} ${yB - .5}H${X1}" stroke="rgba(255,255,255,.55)" stroke-width="1" fill="none"/>`;
  items.forEach(o => {
    const Y = Math.round(o.ty) + .5, moved = Math.abs(o.y - o.ty) > 1.5, xe = moved ? X1 - 5 : cL;
    if (o.k !== 'E') sv += `<path d="M${X0} ${Y}H${xe}" ${st[o.k]} stroke-width="1" fill="none"/>`;
    if (moved) sv += `<path d="M${o.k === 'E' ? X1 - 9 : xe} ${Y}${o.k === 'E' ? 'H' + (X1 - 5) : ''}L${cL} ${o.y + .5}" stroke="${o.k === 'SL' ? 'rgba(255,176,32,.8)' : o.k === 'E' ? 'rgba(255,255,255,.7)' : `rgba(${SCHI[side]},.75)`}" stroke-width="1" fill="none"/>`;
  });
  if (g.labs) sv += obLeaders(g, side);
  const lv = el('div', 'ov lvl lvs', box, sv + '</svg>'); css(lv, { left: 0, top: 0, width: cw, height: ch });
  const chipEls = [];
  if (g.labs) obLabels(box, g);
  (C.hist ? [] : items).forEach(o => {
    const c = el('div', `chip2 ov k-${o.k}`, box, `<b style="font-size:${cs.pfs}px;width:${cs.pw}px">${obLv(o.k, side)}</b><span>${inr(o.p)}</span>`);
    css(c, { top: o.y - CH / 2, height: CH, width: cs.w, right: 1, fontSize: cs.fs + 'px', lineHeight: (CH - 2) + 'px' });
    chipEls.push(c);
  });
  // last price
  const lp = el('div', 'ov lp', box); css(lp, { left: g.nowX, top: y(s.l) }); lp.style.setProperty('--hot', SCHOT[side]);
  // legend: build-up chip over OI / delta, in the empty left corner (top for BUY, bottom for SELL)
  if (opt.legend) {
    const lg = el('div', 'ovl lg2', box, opt.legend); const lx = g.x0 + 3;
    css(lg, { left: lx, maxWidth: g.nowX - 5 - lx, top: side > 0 ? 3 : 'auto', bottom: side > 0 ? 'auto' : (opt.padB || 3) });
    const lOver = () => lg.scrollWidth > lg.clientWidth + 0.5; let gd = 30;
    while (lOver() && gd--) { let ch = false; lg.querySelectorAll('.buc,.oi').forEach(e => { const f = parseFloat(e.style.fontSize); const mn = 9 / (opt.stack ? 1 : S.s); if (f > mn) { e.style.fontSize = Math.max(mn, f - 0.25) + 'px'; ch = true; } }); if (!ch) break; }
    if (lOver()) { const dl = lg.querySelector('.dl'); if (dl) dl.style.display = 'none'; }   // never clip: drop the Δ part first
  }
  return { box, cv, ob, g, chipEls };
}
function ringSVG(size, stroke, val, rgb) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r;
  return `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="${stroke}"/><circle class="fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgb(${rgb})" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - val / 100)).toFixed(2)}" data-c="${C.toFixed(2)}" data-v="${val}"/></svg>`;
}
function drawRail(ctx, s, w, h, g, ch0, ch1) {
  const rgb = SC[s.side]; const r = rng(s.s, 'rail');
  const bias = 0.5 + 0.45 * Math.tanh(s.c / 2); const n = clamp(Math.round((h - 12) / 12), 8, 20); const pitch = (h - 12) / n;
  const pOf = yy => g.pmax - (yy - ch0 - g.yT) / (g.yB - g.yT) * (g.pmax - g.pmin);
  for (let k = 0; k < n; k++) {
    const yy = 6 + k * pitch + pitch / 2; const p = pOf(yy), pr = (g.pmax - g.pmin) / (g.yB - g.yT) * pitch * .5;
    const inOB = p >= s.L.obLo - pr && p <= s.L.obHi + pr;
    const a = inOB ? 1 : .38; const L = 0.35 + 0.65 * r();
    const bid = (w - 2) * L * bias, ask = (w - 2) * L * (1 - bias);
    ctx.fillStyle = `rgba(25,229,140,${a})`; ctx.fillRect(0, yy - 1.5, bid, 3);
    ctx.fillStyle = `rgba(255,59,92,${a})`; ctx.fillRect(w - ask, yy - 1.5, ask, 3);
    if (inOB) { ctx.fillStyle = `rgba(${rgb},.18)`; ctx.fillRect(0, yy - pitch / 2, w, pitch); }
  }
}
/* entry range: always both full prices (a price never loses its leading digits) */
function tkRange(a, b) { return inr(a) + '–' + inr(b); }
const tkNP = t => t.replace(/([,.])/g, '<i class="np">$1</i>');
function stripHTML(s, o) {
  const L = s.L, V = t => o.np ? tkNP(t) : t;
  const g = (cls, k, v) => `<span class="g ${cls}">${k ? `<span class="k">${k}</span>` : ''}<span class="v">${V(v)}</span></span>`;
  const parts = [g('en', o.ek || 'ZONE', tkRange(L.eLo, L.eHi)), g('sl', obLv('SL', s.side), inr(L.SL)), g('t1', obLv('T1', s.side), inr(L.T1)), g('t2', obLv('T2', s.side), inr(L.T2)), g('rr', 'R:R', '1:' + L.rr.toFixed(1))];
  if (o.two) return `<div class="lr">${parts[0]}${parts[1]}</div><div class="lr">${parts[2]}${parts[3]}${parts[4]}</div>`;
  return parts.join(o.sep ? '<span class="sp">·</span>' : '');
}
function planHTML(s, o) {
  const L = s.L, V = t => o.np ? tkNP(t) : t;
  const cell = (cls, k, v) => `<div class="pcell ${cls}"><div class="k">${k}</div><div class="v">${V(v)}</div></div>`;
  const K = [obLv('SL', s.side, !o.sk), 'ZONE', obLv('T1', s.side, !o.sk), obLv('T2', s.side, !o.sk)];
  return cell('sl', K[0], inr(L.SL)) + cell('en', K[1], tkRange(L.eLo, L.eHi)) + cell('t1', K[2], inr(L.T1)) + cell('t2', K[3], inr(L.T2)) +
    cell('rr' + (o.sk ? ' kabs' : ''), 'RISK ' + L.risk.toFixed(2) + '%', '1:' + L.rr.toFixed(1));
}
/* one-line level strip (#2/#3): values shrink to the real-px floor, then the ENTRY key shortens to E, the
   separators go, punctuation tightens; if it still does not fit it becomes two rows (ENTRY + SL / T1 + T2 + R:R).
   A price is never elided and the R:R key is never dropped. Returns the chosen mode. */
function fitStrip(TK, ls) {
  const s = TK.s, stack = !!TK.stack, sc = stack ? 1 : S.s;
  const over = e => e.scrollWidth > e.clientWidth + 0.5;
  const shrink = (e, prop, min) => { let v = parseFloat(e.style.getPropertyValue(prop)); let g = 80; while (over(e) && v > min + 1e-3 && g--) { v = Math.max(min, v - 0.25); e.style.setProperty(prop, v + 'px'); } };
  const v0 = +ls.dataset.vfs, l0 = +ls.dataset.lfs, fl = Math.min(v0, Math.max(TK.pick && ls.closest('.compact') ? 11.5 : 12, TKF.val / sc));
  const o = { sep: true, np: false, two: false, ek: 'ZONE' };
  ls.classList.remove('two', 'nosep'); ls.style.setProperty('--vfs', v0 + 'px'); ls.style.setProperty('--lfs', l0 + 'px');
  const render = () => { ls.innerHTML = stripHTML(s, o); ls.classList.toggle('nosep', !o.sep); ls.classList.toggle('two', o.two); };
  render(); shrink(ls, '--vfs', fl);
  for (const [k, v] of [['ek', 'Z'], ['sep', false], ['np', true]]) { if (!over(ls)) break; o[k] = v; render(); shrink(ls, '--vfs', fl); }
  if (over(ls)) {
    Object.assign(o, { two: true, sep: false, np: false, ek: 'ZONE' }); ls.style.setProperty('--vfs', v0 + 'px'); render(); shrink(ls, '--vfs', fl);
    if (over(ls)) { o.ek = 'E'; render(); shrink(ls, '--vfs', fl); }
    if (over(ls)) { o.np = true; render(); shrink(ls, '--vfs', fl); }
  }
  if (over(ls)) { shrink(ls, '--lfs', Math.min(l0, 9 / sc)); shrink(ls, '--vfs', Math.min(v0, TKF.hard / sc)); }
  ls.classList.toggle('tight', over(ls));
  ls.dataset.fit = o.two ? 'two' : 'one';
  return o;
}
function fitLevels(TK) {
  const d = TK.el, s = TK.s, stack = !!TK.stack, sc = stack ? 1 : S.s;
  const over = e => e.scrollWidth > e.clientWidth + 0.5;
  const shrink = (e, prop, min) => { let v = parseFloat(e.style.getPropertyValue(prop)); let g = 80; while (over(e) && v > min + 1e-3 && g--) { v = Math.max(min, v - 0.25); e.style.setProperty(prop, v + 'px'); } };
  const ls = d.querySelector('.lvlstrip');
  if (ls && !ls.dataset.fit) fitStrip(TK, ls);
  const pl = d.querySelector('.plan .cells');
  if (pl) {
    const o = { np: false };
    const v0 = +pl.parentNode.dataset.vfs, fl = Math.min(v0, Math.max(12, TKF.val / sc));
    pl.style.setProperty('--vfs', v0 + 'px');
    const render = () => { pl.innerHTML = planHTML(s, o); };
    render(); shrink(pl, '--vfs', fl);
    if (over(pl)) { o.sk = true; render(); shrink(pl, '--vfs', fl); }   // short keys (SL / ENTRY / T1 / T2) before any value shrinks
    if (over(pl)) { o.np = true; render(); shrink(pl, '--vfs', fl); }
    if (over(pl)) shrink(pl, '--vfs', Math.min(v0, TKF.hard / sc));
  }
}
function buildTicket(M, TK, parent, mode) {
  const s = TK.s, side = s.side, rgb = SC[side], L = s.L;
  const stack = mode === 'stack'; TK.stack = stack;
  // hero: laid out as #1 whatever the pick. slim (phone portrait, stack only): every setup the same TK.fitH tall, so a
  // side's three fit one screen: two info rows on top (name · %, verb · ring · price), the chart, the level strip
  const slim = stack && !!TK.slim;
  const big = !slim && (TK.pick === 1 || !!TK.hero); const w = TK.w; let h = TK.h;
  const compact = !stack && !big && h < 118;
  const T = stack ? 1 : S.tx;
  const kk = (stack ? 1 : S.s) * S.dpr;
  const d = el('div', `ticket ${side > 0 ? 'buy' : 'sell'} p${TK.pick}${big ? ' hero' : compact ? ' compact' : ' std'}${slim ? ' slim' : ''}`, parent);
  d.dataset.k = s.s; if (!s._anchor) d.title = `${s.s} · Click to copy code · ⌘+Click to open Upstox`;
  const demoPick = M.buyPicks[0] || M.sellPicks[0];
  if (!stack && demoPick && s.s === demoPick.s) d.setAttribute('data-hover-demo', '1');
  d.style.setProperty('--sc', rgb); d.style.setProperty('--hi', SCHI[side]); d.style.setProperty('--hot', SCHOT[side]);
  TK.el = d;
  el('div', 'gb', d);
  if (big) { el('div', 'sheen', d); el('div', 'spec', d); }
  const acc = el('div', 'acc', d); TK.acc = acc;
  const pad = big ? 12 : compact ? 8 : 10;
  const inv = stack ? 1 : 1 / (S.s || 1);
  const labFs = (stack || S.stacked) ? Math.max(10, (big ? 9.5 : 9) * T) : Math.max((big ? 9.5 : 9) * T, 9 * inv), valFs = Math.max((big ? 13.5 : compact ? 11.5 : 12) * T, (compact ? 10.8 : 11.2) * inv);
  const botIn = big ? 11 : compact ? 7 : 8;
  // #2/#3: the level strip is laid out (and fitted: one row or two) first; the chart takes what is left
  let ls = null, stripH;
  if (!big) {
    ls = el('div', 'lvlstrip', d); css(ls, { left: stack ? 30 : 32, width: stack ? w - 42 : w - 44 });
    ls.dataset.vfs = valFs; ls.dataset.lfs = labFs;
    fitStrip(TK, ls); stripH = Math.ceil(ls.offsetHeight) || Math.ceil(valFs * 1.3);
  } else stripH = Math.ceil(labFs + 5 + valFs + 8 + 6);
  let infoX, infoY, infoW, infoH, chartX, chartY, chartW, chartH, stripTop;
  if (!stack) {
    infoX = 32; infoW = big ? 164 : 166; chartX = big ? 202 : 206; chartW = w - 10 - chartX;
    stripTop = h - botIn - stripH;
    chartY = big ? pad : pad - 1; chartH = stripTop - (big ? 9 : 5) - chartY;
    infoY = pad - 1; infoH = chartH + 1;
    css(d, { left: TK.x, top: TK.y, width: w, height: h });
  } else {
    infoX = 30; infoW = w - 42; infoY = slim ? 8 : pad; infoH = big ? 140 : slim ? 62 : 90;
    chartX = 30; chartW = w - 42; chartY = infoY + infoH + (slim ? 4 : 8);
    chartH = big ? 156 : slim ? Math.max(48, TK.fitH - chartY - 8 - stripH - 8) : 100;   // slim: the chart takes what is left
    stripTop = chartY + chartH + (slim ? 8 : 10);
    css(d, { position: 'relative', width: '100%', height: stripTop + 40 });
  }
  if (ls) css(ls, { top: stripTop });
  const mgS = big ? 32 : compact ? 22 : 26;
  const info = el('div', 'ab info', d); css(info, { left: infoX, top: infoY, width: infoW, height: infoH });
  const mg = `<div class="mg" style="width:${mgS}px;height:${mgS}px;font-size:${big ? 14 : compact ? 11 : 12}px;background:linear-gradient(135deg,${sideCol(side, 'Deep')},#0A0F17)">${monogram(s)}</div>`;
  // the verb is the loudest control on the card: 14px (hero) / 13px, never under 12px real
  const pillFs = Math.max(big ? 14 : 13, 12 * inv), pillH = Math.round(Math.max(pillFs * 1.62, big ? 30 : 26));
  const pill = `<div class="pill" style="height:${pillH}px;font-size:${pillFs.toFixed(2)}px">${side > 0 ? 'BULLISH' : 'BEARISH'}</div>`;
  const ringS = big ? 36 : compact ? 24 : 28;
  // conviction ring + confluence pips are one group (pips stacked beside the ring), identical in every mode
  const ring = `<div class="cgrp"><div class="cring" style="width:${ringS}px;height:${ringS}px">${ringSVG(ringS, big ? 3 : 2.5, s.conv, rgb)}<div class="rv" style="font-size:${Math.min(ringS * 0.5, Math.max((big ? 12 : compact ? 9.5 : 10.5) * Math.min(T, 1.25), 9 * inv)).toFixed(2)}px">${s.conv}</div></div><div class="pips v">${s.pips.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div></div>`;
  const pips = '';
  const surgeTag = s.surge ? `<span class="surge" style="font-size:${Math.max(8.5 * T, 9 * inv).toFixed(2)}px">▲ +10% SURGE</span>` : '';
  const legend = surgeTag + `<span class="buc" style="font-size:${Math.max(8.5 * T, 9 * inv).toFixed(2)}px">${s.bu}</span><span class="oi" style="font-size:${Math.max(9.5 * T, 9.5 * inv).toFixed(2)}px">${s.oiReal ? `OI ${sgnStr(s.oi)}${Math.abs(s.oi).toFixed(1)}%<span class="dl"> · Δ ${lakh(s.delta)}</span>` : `OI N/A · EQ`}</span>`;
  let html = '';
  if (big) {
    html += `<div class="rowa">${mg}<div class="idc"><div class="tkr" style="font-size:26px">${s.s}</div><div class="nm" style="font-size:${Math.max(10 * T, 9.5 * inv).toFixed(2)}px"><span class="nmn">${s.n}</span><span class="nms"> · ${s.sec}</span></div></div></div>`;
    html += `<div class="rowb">${pill}${ring}${pips}</div>`;
    html += `<div class="rowc"><div class="pc hero-pc" data-v="${s.c}" style="font-size:${stack ? 44 : 48}px">${pctStr(s.c)}</div></div>`;
    html += `<div class="rowd"><span class="ltp" style="font-size:${13 * T}px">₹${inr(s.l)}</span><span class="pts" style="font-size:${12 * T}px">${ptsStr(s.pts)}</span><span class="pctl" style="font-size:${((stack || S.stacked) ? 10 : Math.max(8.5 * T, 9 * inv)).toFixed(2)}px">P${(s.p * 100).toFixed(1)}</span></div>`;
  } else if (slim) {
    html += `<div class="rowa">${mg}<div class="tkr" style="font-size:20px">${s.s}</div><div class="pc" data-v="${s.c}" style="font-size:24px">${pctStr(s.c)}</div></div>`;
    html += `<div class="rowb">${pill}${ring}<div class="lp2"><div class="ltp" style="font-size:12.5px">₹${inr(s.l)}</div><div class="pts" style="font-size:11px">${ptsStr(s.pts)}</div></div></div>`;
  } else if (!compact) {
    html += `<div class="rowa">${mg}<div class="tkr" style="font-size:22px">${s.s}</div></div>`;
    html += `<div class="rowb">${pill}${ring}${pips}</div>`;
    html += `<div class="rowc"><div class="pc" data-v="${s.c}" style="font-size:26px">${pctStr(s.c)}</div><div class="lp2"><div class="ltp" style="font-size:${12.5 * T}px">₹${inr(s.l)}</div><div class="pts" style="font-size:${11 * T}px">${ptsStr(s.pts)}</div></div></div>`;
  } else {
    html += `<div class="rowa">${mg}<div class="tkr" style="font-size:20px">${s.s}</div>${ring}</div>`;
    html += `<div class="rowb">${pill}<div class="pc" data-v="${s.c}" style="font-size:22px">${pctStr(s.c)}</div></div>`;
    html += `<div class="rowc"><span class="ltp" style="font-size:${11.5 * T}px">₹${inr(s.l)}</span><span class="pts" style="font-size:${11 * T}px">${ptsStr(s.pts)}</span></div>`;
  }
  info.innerHTML = html;
  // chart
  const chip = chipSpec(s, T, compact, chartH);
  const chart = buildChart(d, s, chartW, chartH, {
    x: chartX, y: chartY, vp: big, vpW: 20, pos: big, gutW: chip.w + 2, projW: big ? 30 : 24, chip, compact, k: kk, T,
    padT: 3, padB: big ? 3 + (stack ? 11 : Math.max(9 * T, 9 * inv)) : 3, timeAxis: big && (stack || S.s >= 0.8), vwapTag: big, legend, stack
  });
  TK.chart = chart;
  // level plan (hero) / level strip (#2, #3, already fitted)
  if (big) {
    const pl = el('div', 'plan' + (stack ? ' wrap' : ''), d); css(pl, { left: 32, top: stripTop, width: w - 44 });
    if (stack) css(pl, { left: 30, width: w - 42 });
    pl.dataset.vfs = valFs; pl.style.setProperty('--vfs', valFs + 'px'); pl.style.setProperty('--lfs', labFs + 'px');
    pl.innerHTML = `<div class="cells">${planHTML(s, {})}</div><div class="rrbar"></div>`;
    const bar = pl.querySelector('.rrbar');
    const a = L.SL, b = L.T2; const pos = p => (p - a) / (b - a) * 100;
    const seg = (p0, p1, bg, cls) => { const l = Math.min(pos(p0), pos(p1)), r = Math.max(pos(p0), pos(p1)); return `<i class="${cls || ''}" style="left:${l}%;width:${r - l}%;background:${bg}"></i>`; };
    const eNear = side > 0 ? L.eLo : L.eHi, eFar = side > 0 ? L.eHi : L.eLo;
    bar.innerHTML = seg(L.SL, eNear, 'linear-gradient(90deg,rgba(255,176,32,.85),rgba(255,176,32,.55))', 'r0') + seg(L.eLo, L.eHi, 'rgba(255,255,255,.55)') + seg(eFar, L.T2, `linear-gradient(90deg,rgba(${rgb},.35),rgb(${rgb}))`, 'r1') +
      `<i class="tk" style="left:calc(${pos(L.E)}% - 1px);width:2px;top:-3px;bottom:-3px;background:#fff;box-shadow:0 0 6px #fff"></i><i class="tk" style="left:${pos(L.T1)}%;width:1px;top:-2px;bottom:-2px;background:rgba(255,255,255,.85)"></i>`;
  }
  fitLevels(TK);
  if (stack) {
    const bl = d.querySelector('.plan, .lvlstrip');
    if (slim) { h = TK.fitH; css(bl, { top: Math.min(stripTop, h - 8 - bl.offsetHeight) }); }   // exactly fitH: a strip fitted to two rows sits up over the chart's foot
    else h = stripTop + bl.offsetHeight + 14;
    TK.h = h; d.style.height = h + 'px';
  }
  // depth rail
  const { cv: rc, ctx: rx } = localCanvas(d, 20, h, kk, 'rail'); css(rc, { position: 'absolute', left: 3, top: 0 });
  drawRail(rx, s, 20, h, chart.g, chartY, chartY + chartH);
  el('div', 'railsep', d);
  obQuietBadge(d, s);   // drawn with the tile, so a rebuild never drops it for a beat
  return d;
}
function fitTicket(TK) {
  const d = TK.el; if (!d) return;
  const info = d.querySelector('.info'); if (!info) return;
  const sc = TK.stack ? 1 : S.s;
  const over = row => row.scrollWidth > row.clientWidth + 0.5;
  const fs = e => parseFloat(getComputedStyle(e).fontSize);
  const shrink = (row, els, min) => { let g = 90; while (over(row) && g--) { let ch = false; els.forEach(e => { if (!e) return; const f = fs(e); if (f > min + 1e-3) { e.style.fontSize = Math.max(min, f - 0.5) + 'px'; ch = true; } }); if (!ch) break; } };
  const q = (row, sel) => [...row.querySelectorAll(sel)];
  const hide = (row, sel) => { if (over(row)) q(row, sel).forEach(e => e.style.display = 'none'); };
  info.querySelectorAll('.rowa,.rowb,.rowc,.rowd').forEach(row => {
    const nm0 = row.querySelector('.nm');
    if (!over(row) && !(nm0 && nm0.scrollWidth > nm0.clientWidth + 0.5)) return;
    if (d.classList.contains('slim')) {                              // name · %, then verb · ring · price
      if (row.classList.contains('rowa')) { shrink(row, q(row, '.pc'), 18); shrink(row, q(row, '.tkr'), 14); }
      else { shrink(row, q(row, '.ltp,.pts'), TKF.hard); hide(row, '.pts'); if (over(row)) { const p = row.querySelector('.pill'); if (p) p.textContent = p.textContent.startsWith('BULL') ? 'BULL' : 'BEAR'; } }
      return;
    }
    if (row.classList.contains('rowa')) {
      const nm = row.querySelector('.nm');
      if (nm) { const nOver = () => nm.scrollWidth > nm.clientWidth + 0.5; let g = 20; while (nOver() && fs(nm) > 9 / sc && g--) nm.style.fontSize = Math.max(9 / sc, fs(nm) - 0.5) + 'px'; if (nOver()) nm.querySelector('.nms').style.display = 'none'; }
      shrink(row, q(row, '.tkr'), 16);
    } else if (row.classList.contains('rowb')) {
      row.style.gap = '6px'; shrink(row, q(row, '.pc'), 16);   // the ring + pips group is never hidden
      if (over(row)) { const p = row.querySelector('.pill'); if (p) p.textContent = p.textContent.startsWith('BULL') ? 'BULL' : 'BEAR'; }
    } else if (row.classList.contains('rowc')) {
      if (d.classList.contains('hero')) shrink(row, q(row, '.pc'), 36);
      shrink(row, q(row, '.ltp,.pts'), TKF.val / sc); shrink(row, q(row, '.pc'), 20); shrink(row, q(row, '.ltp,.pts'), TKF.hard / sc); shrink(row, q(row, '.pc'), 16);
    } else {
      shrink(row, q(row, '.ltp,.pts'), TKF.val / sc); hide(row, '.pctl'); shrink(row, q(row, '.ltp,.pts'), TKF.hard / sc);
    }
  });
  fitLevels(TK);
}
function buildAnomaly(M, TK, parent, mode) {
  const s = TK.s; const stack = mode === 'stack'; const a = el('div', 'anom', parent); a.dataset.k = s.s;
  if (!s._anchor) a.title = `${s.s} · Click to copy code · ⌘+Click to open Upstox`;
  if (!stack) css(a, { left: TK.x, top: TK.y, width: TK.w, height: TK.h }); else css(a, { position: 'relative', width: '100%', height: 54 });
  a.innerHTML = `<div class="hz"><span>⊘</span></div><div class="anin"><div class="aid"><span class="tk">${s.s}</span><span class="sub">${s.n.toUpperCase()} · ${s.sec}</span></div>` +
    `<div class="apx"><span class="pc">${pctStr(s.c)}</span><span class="lt">₹${inr(s.l)}</span></div><span class="spk"></span>` +
    `<span class="tags"><span class="ch er">EVENT RISK</span><span class="ch nt">⊘ NO TRADE</span></span></div>`;
  const sp = a.querySelector('.spk'); const sw = stack ? 64 : 112, sh = 26;
  const { cv, ctx } = localCanvas(sp, sw, sh, (stack ? 1 : S.s) * S.dpr, '');
  cv.style.display = 'block';
  let mn = 1e9, mx = -1e9; for (let t = 0; t <= NT; t++) { mn = Math.min(mn, s.pct[t]); mx = Math.max(mx, s.pct[t]); }
  const X = t => t / NT * (sw - 4) + 1, Y = v => 2 + (mx - v) / (mx - mn) * (sh - 4);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, Math.round(Y(0)), sw, 1);
  const xc = X(126); ctx.fillStyle = 'rgba(255,176,32,.22)'; ctx.fillRect(xc - 1.5, 0, 3, sh);
  const gr = ctx.createLinearGradient(0, 0, sw, 0); gr.addColorStop(0, COL.amber); gr.addColorStop(.33, COL.amber); gr.addColorStop(.37, COL.crash); gr.addColorStop(1, COL.crash);
  ctx.strokeStyle = gr; ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let t = 0; t <= NT; t += 2) { t ? ctx.lineTo(X(t), Y(s.pct[t])) : ctx.moveTo(X(t), Y(s.pct[t])); } ctx.lineTo(X(NT), Y(s.pct[NT])); ctx.stroke();
  ctx.fillStyle = COL.crash; ctx.beginPath(); ctx.arc(X(NT), Y(s.pct[NT]), 2, 0, Math.PI * 2); ctx.fill();
  TK.el = a;
  if (stack) fitAnom(a);
  return a;
}
function fitAnom(a) {
  const an = a.querySelector('.anin'); if (!an) return;
  const over = () => an.scrollWidth > an.clientWidth + .5;
  for (const h of ['.spk', '.sub']) { if (!over()) break; const e = an.querySelector(h); if (e) e.style.display = 'none'; }
  if (over()) { const e = an.querySelector('.lt'); if (e) e.style.display = 'none'; }
}
function buildTickets(M, G, root) {
  root.innerHTML = '';
  G.tickets.forEach(TK => { if (TK.event) buildAnomaly(M, TK, root, 'stage'); else buildTicket(M, TK, root, 'stage'); });
  G.tickets.forEach(TK => TK.event ? fitAnom(TK.el) : fitTicket(TK));
}

/* === fx-inspector.js === */
/* ================= FX: particles, comet, sweep, shimmer, brushing ================= */
let OB_FX_PAUSED = false;
try { OB_FX_PAUSED = localStorage.getItem('ob_fx_paused') === '1'; } catch (e) {}
const FX_IDLE_MS = 45000;
const FX = {
  cv: null, ctx: null, paths: [], parts: [], flashes: [], sprites: {}, flashSprites: {}, sweepStrip: null, weightedTiles: [],
  running: false, last: 0, lastDraw: 0, workAvg: 0, ambient: false, userPaused: OB_FX_PAUSED,
  winBlurred: false, idleSleeping: false, lastInputAt: 0, fxScale: 1,
  dirty: false, hover: null, pinned: null, showT0: 0, show: false,
  moveRaf: 0, pendingMove: null, lastMoveTarget: null, lastMoveMs: 0,
};
if (OB_FX_PAUSED && document.body && document.body.classList) document.body.classList.add('fx-paused');
function syncFxIdleClass() {
  const isIdle = Boolean(document.hidden || FX.winBlurred || FX.idleSleeping);
  if (document.body && document.body.classList) document.body.classList.toggle('fx-idle', isIdle);
}
function noteFxActivity() {
  FX.lastInputAt = performance.now();
  if (FX.idleSleeping) {
    FX.idleSleeping = false;
    syncFxIdleClass();
    if (!S.stacked) wakeFx(true);
    if (typeof PULSE !== 'undefined' && PULSE) obPulseWake(PULSE);
  }
}
function wakeFx(dirty) {
  if (dirty) FX.dirty = true;
  if (!FX.running && !document.hidden && (!FX.winBlurred || dirty || FX.show)) {
    FX.running = true; FX.last = 0; FX.lastDraw = 0;
    requestAnimationFrame(fxLoop);
  }
}
function polyPath(pts) { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, cum, L: cum[cum.length - 1] }; }
function pathAt(p, d) {
  if (d <= 0) return p.pts[0]; if (d >= p.L) return p.pts[p.pts.length - 1];
  let lo = 0, hi = p.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p.cum[m] < d) lo = m; else hi = m; }
  const f = (d - p.cum[lo]) / (p.cum[hi] - p.cum[lo] || 1); const a = p.pts[lo], b = p.pts[hi]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
function bezPts(b, n) { const o = []; for (let i = 0; i <= n; i++) o.push(bez(b, i / n)); return o; }
function threadPts(s, fromC) {
  const cw = 524 / 125; const pts = []; if (fromC <= 0) pts.push([66, G.yT]);
  const raw = []; for (let c = 0; c < 125; c++) raw.push(G.Q(s.pctPlume[3 * c + 3]));
  // the lane is drawn exactly as it traded up to NOW (x = 590); only after NOW does the lit chain step
  // across to the stock's rank row in the ladder. (It used to bend the last ~11% of the path toward
  // that row, which on the % scale turned real data into a fake plunge.)
  const yL = G.laneY(s.lane);
  for (let c = Math.max(0, fromC); c < 125; c++) {
    const a = raw[Math.max(0, c - 1)], b = raw[Math.min(124, c + 1)];
    const y = c === 124 ? G.Q(s.c) : (a + 2 * raw[c] + b) / 4;
    pts.push([66 + (c + 1) * cw, y]);
  }
  // hand-off after NOW: a smooth S over 40 px into the rank row, so it reads as a connector and
  // never as a price move at NOW
  const yE = G.Q(s.c);
  for (let i = 1; i <= 12; i++) { const u = i / 12; pts.push([590 + 40 * u, yE + (yL - yE) * u * u * (3 - 2 * u)]); }
  return pts;
}
function chainFor(s) {
  // full lineage chain for a stock in stage coords (thread -> bar -> fibre -> tile -> bridge -> ticket)
  const segs = [];
  segs.push(threadPts(s, 0));
  const y = G.laneY(s.lane);
  // a stock with no tile (not selected, or a second event name the layout has no row for) ends at its ladder row
  const t = s.sel ? G.tileBy[s.s] : null;
  if (!t) { segs.push([[590, y], [592 + ladderLen(M, s), y]]); return { segs, herd: true, y }; }
  segs.push([[590, y], [690, y]]);
  segs.push(bezPts(fibrePath(G, s), 30));
  const lb = t.ltpBox;  // the lineage crosses the tile at its centre: break around the boxed LTP chip so it stays legible
  if (lb && t.cy - t.y > lb.y0 - 4 && t.cy - t.y < lb.y1 + 4) { segs.push([[t.x + 4, t.cy], [t.x + lb.x0 - 4, t.cy]]); segs.push([[t.x + lb.x1 + 4, t.cy], [t.x + t.w, t.cy]]); }
  else segs.push([[t.x + 4, t.cy], [t.x + t.w, t.cy]]);
  const tk = G.ticketBy[s.s]; if (tk && !tk.event) segs.push([[1340, tk.cy], [1368, tk.cy], [1388, tk.cy]]);
  return { segs, herd: false, y, tile: t, ticket: tk };
}
function buildSweepStrip() {
  const cv = document.createElement('canvas'); cv.width = 120; cv.height = 1;
  const cx = cv.getContext('2d');
  if (cx) {
    const g = cx.createLinearGradient(0, 0, 120, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(.5, 'rgba(255,255,255,.06)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, 120, 1);
  }
  return cv;
}
function buildFx() {
  const wrap = $('#fxWrap'); wrap.innerHTML = '';
  const w = (G && G.W) || 1920, h = G.Hd;
  const cv = el('canvas', 'cv', wrap);
  css(cv, { left: 0, top: 0, width: w, height: h });
  const k = Math.min(1.25, S.k || 1);
  cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
  const ctx = cv.getContext('2d'); ctx.setTransform(k, 0, 0, k, 0, 0);
  cv._x = 0; cv._y = 0; cv._w = w; cv._h = h; cv.id = 'cvFx';
  FX.cv = cv; FX.ctx = ctx; FX.fxScale = k;
  FX.sprites = { 1: glowSprite(SC[1], 5), '-1': glowSprite(SC[-1], 5), w: glowSprite('232,241,255', 6), a: glowSprite('255,176,32', 5) };
  FX.flashSprites = {
    [SC[1]]: glowSprite(SC[1], 10),
    [SC[-1]]: glowSprite(SC[-1], 10),
    '232,241,255': glowSprite('232,241,255', 12),
    '255,176,32': glowSprite('255,176,32', 10),
  };
  FX.sweepStrip = FX.sweepStrip || buildSweepStrip();
  // particle paths
  FX.paths = []; const cw = 524 / 125;
  M.selected.forEach(s => {
    if (s.event || !G.tileBy[s.s]) return; const side = s.side;
    const cb = Math.floor((s.ubPlume || s.ub) * 125) + 1; FX.paths.push({ kind: 'thread', side, s, p: polyPath(threadPts(s, cb)), v: 40, n: 1 });
    const y = G.laneY(s.lane); FX.paths.push({ kind: 'bar', side, s, p: polyPath([[592, y], [690, y]]), v: 80, n: 1 });
    FX.paths.push({ kind: 'fibre', side, s, p: polyPath(bezPts(fibrePath(G, s), 40)), v: 120, n: 1 });
  });
  G.tickets.forEach(tk => { if (tk.event) return; FX.paths.push({ kind: 'bridge', side: tk.side, s: tk.s, p: polyPath([[1340, tk.cy], [1368, tk.cy]]), v: 170, n: 2, tk }); });
  FX.spine = polyPath(spinePts(G).pts.map(p => [p[0], p[1]]));
  const cap = S.stacked ? 40 : 96;
  FX.parts = []; const r = mulberry32(7);
  // Alternate bullish and bearish particles. M.selected lists every bull before any bear, so
  // cutting a bulls-first list to the cap (or halving it on a slow device) left the bearish side
  // with no moving dots; cut from an alternating list, both sides keep the same share.
  const bySide = { 1: [], '-1': [] };
  FX.paths.forEach((pa, i) => {
    const list = bySide[pa.side > 0 ? 1 : -1];
    for (let k = 0; k < pa.n; k++) list.push({ pi: i, d: r() * pa.p.L, a: 0.5 + 0.5 * r() });
  });
  for (let i = 0; i < Math.max(bySide[1].length, bySide[-1].length); i++) {
    if (i < bySide[1].length) FX.parts.push(bySide[1][i]);
    if (i < bySide[-1].length) FX.parts.push(bySide[-1][i]);
  }
  if (FX.parts.length > cap) FX.parts.length = cap;
  FX.nodeD = { nNow: 524, nGate: 624, nLens: FX.spine.cum[FX.spine.pts.findIndex(p => p[0] >= 810 && Math.abs(p[1] - G.yS) < .5)] || 760, nReactor: FX.spine.L };
  FX.weightedTiles = [];
  if (G && Array.isArray(G.tiles)) {
    G.tiles.forEach(t => {
      if (t.s && !t.s.event && t.rd) {
        FX.weightedTiles.push(t);
        if (t.pick) { FX.weightedTiles.push(t); FX.weightedTiles.push(t); }
      }
    });
  }
  FX.lastInputAt = performance.now();
  FX.idleSleeping = false;
  syncFxIdleClass();
  FX.dirty = true;
}
function flash(x, y, r, rgb, dur, a = 1, wake = true) { FX.flashes.push({ x, y, r, rgb, t0: performance.now(), dur, a }); if (wake) wakeFx(false); }
function nodeFlare(id) {
  const n = document.getElementById(id);
  if (!n || n.classList.contains('flare')) return;
  n.classList.add('flare');
  setTimeout(() => n.classList.remove('flare'), 240);
}

/* ---- tile shimmer ---- */
function shimmerStep(now) {
  const weighted = FX.weightedTiles;
  if (!weighted || !weighted.length) return;
  for (let i = 0; i < 2; i++) {
    const t = weighted[Math.floor(Math.random() * weighted.length)];
    if (!t.rd || t.rd.real) continue;            // real volume rows never shimmer: the bar length is data
    const k = Math.floor(Math.random() * t.rd.rows);
    t.mul0[k] = t.mul[k]; t.mulT[k] = 0.9 + Math.random() * 0.2; t.tw[k] = now;
  }
}
function shimmerUpdate(now) {
  let shimCount = 0;
  for (let i = 0; i < G.tiles.length; i++) {
    const t = G.tiles[i];
    if (!t.tw || t.s.event || !t.built) continue;
    let dirty = false;
    for (let k = 0; k < t.tw.length; k++) {
      if (t.tw[k] < 0) continue;
      const f = clamp((now - t.tw[k]) / 500, 0, 1);
      const e = f * f * (3 - 2 * f);
      t.mul[k] = t.mul0[k] + (t.mulT[k] - t.mul0[k]) * e;
      if (f >= 1) t.tw[k] = -1;
      dirty = true;
    }
    if (dirty && (!t.lastDraw || now - t.lastDraw > 400)) {
      t.lastDraw = now;
      drawTileCanvas(t, 1e9, true);
      shimCount++;
      if (shimCount >= 1) break;
    }
  }
}

/* ---- main loop ---- */
let SHIM_LAST = 0, COMET_T0 = 0, SWEEP_T0 = 0;
function fxLoop(now) {
  if (!FX.running) return;
  if (document.hidden) { FX.running = false; syncFxIdleClass(); return; }
  if (!FX.show && !FX.dirty && FX.lastInputAt > 0 && now - FX.lastInputAt > FX_IDLE_MS && !FX.pinned && !FX.hover) {
    FX.idleSleeping = true;
    FX.running = false;
    syncFxIdleClass();
    return;
  }
  const h = FX.pinned || FX.hover;
  const ambientOn = FX.ambient && !S.reduced && !FX.userPaused && !FX.winBlurred && !FX.idleSleeping;
  const revActive = Boolean(h && h.rev && now - h.rev < 500);
  const fastBusy = FX.show || revActive;
  const ambientBusy = !FX.userPaused && !FX.winBlurred && !FX.idleSleeping && (FX.flashes.length > 0 || FX.packets.length > 0);
  const hoverAnimating = Boolean(h && ambientOn);
  const keepLoop = fastBusy || ambientBusy || hoverAnimating || ambientOn;
  if (!keepLoop) {
    if (!FX.dirty) { FX.running = false; return; }
  } else {
    requestAnimationFrame(fxLoop);
  }
  const minInterval = (fastBusy || FX.dirty) ? 16 : h ? 33 : 50;
  if (!fastBusy && !FX.dirty && FX.lastDraw && now - FX.lastDraw < minInterval) return;
  const dt = Math.min(64, now - (FX.last || now)); FX.last = now; FX.lastDraw = now;
  if (FX.show) showUpdate(now);
  const ctx = FX.ctx; if (!ctx) { FX.running = keepLoop; return; }
  ctx.clearRect(0, 0, (G && G.W) || 1920, G.Hd);
  if (ambientOn) {
    const workT0 = performance.now();
    if (obState() === 'LIVE') { if (now - SHIM_LAST > 1800) { SHIM_LAST = now; shimmerStep(now); } shimmerUpdate(now); }
    drawParticles(ctx, dt, now);
    drawComet(ctx, now);
    drawSweep(ctx, now);
    if (typeof PULSE !== 'undefined' && PULSE && !PULSE.stacked && !PULSE.off) {
      if (PULSE.dirty || !PULSE.last || now - PULSE.last >= 50) {
        PULSE.last = now;
        obPulseRenderFrame(PULSE, now);
      }
    }
    // A slow device is one where drawing the ambient layer itself is costly. The gap between
    // frames (dt) can't tell: the ambient loop draws only every 50 ms on purpose, which made
    // every machine look slow and halved the particles down to 36 or fewer.
    FX.workAvg = FX.workAvg * 0.95 + (performance.now() - workT0) * 0.05;
  }
  drawFlashes(ctx, now);
  drawBrush(ctx, now);
  FX.dirty = false;
  if (!keepLoop) FX.running = false;
}
function drawParticles(ctx, dt, now) {
  // a slow device: half the particles (the list alternates sides, so both keep their share)
  if (FX.workAvg > 8 && FX.parts.length > 36) FX.parts.length = Math.floor(FX.parts.length / 2);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  FX.parts.forEach(pt => {
    const pa = FX.paths[pt.pi]; pt.d += pa.v * dt / 1000;
    if (pt.d >= pa.p.L) {
      pt.d -= pa.p.L;
      if (pa.kind === 'bridge') {
        const e = pa.p.pts[pa.p.pts.length - 1];
        flash(e[0], e[1], 8, SC[pa.side], 220, .45, false);
      }
    }
    const [x, y] = pathAt(pa.p, pt.d); const sp = FX.sprites[pa.side];
    const sz = pa.kind === 'bridge' ? 12 : pa.kind === 'fibre' ? 9 : 8;
    const fade = Math.min(1, pt.d / 12, (pa.p.L - pt.d) / 12);
    ctx.globalAlpha = pt.a * fade * (pa.kind === 'thread' ? .55 : .85);
    ctx.drawImage(sp, x - sz / 2, y - sz / 2, sz, sz);
  });
  ctx.restore();
}
function drawComet(ctx, now) {
  const per = 7000, dur = 5000; const t = (now - COMET_T0) % per; if (t > dur) { FX.cometHit = {}; return; }
  const f = t / dur; const e = f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; const head = e * FX.spine.L;
  FX.cometHit = FX.cometHit || {};
  Object.entries(FX.nodeD).forEach(([id, d]) => { if (head >= d && !FX.cometHit[id]) { FX.cometHit[id] = 1; nodeFlare(id); if (id === 'nReactor') G.tickets.forEach(tk => { if (!tk.event) FX.packets.push({ tk, t0: now }); }); } });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 24; i++) {
    const d = head - i * 2.5; if (d < 0) break; const [x, y] = pathAt(FX.spine, d);
    ctx.globalAlpha = (1 - i / 24) * .9; const sz = 14 - i * .35; ctx.drawImage(FX.sprites.w, x - sz / 2, y - sz / 2, sz, sz);
  }
  ctx.restore();
}
FX.packets = [];
function drawPackets(ctx, now) {
  if (!FX.packets.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  FX.packets = FX.packets.filter(pk => {
    const f = (now - pk.t0) / 200;
    if (f > 1) {
      const a = pk.tk.accEl || (pk.tk.el && (pk.tk.accEl = pk.tk.el.querySelector('.acc')));
      if (a && !a.classList.contains('pulse')) {
        a.classList.add('pulse');
        setTimeout(() => a.classList.remove('pulse'), 920);
      }
      if (pk.onLand) pk.onLand();
      return false;
    }
    const x = 1340 + 28 * f, y = pk.tk.cy; ctx.globalAlpha = 1; ctx.drawImage(FX.sprites.w, x - 8, y - 8, 16, 16); ctx.drawImage(FX.sprites[pk.tk.side], x - 10, y - 10, 20, 20); return true;
  });
  ctx.restore();
}
function drawSweep(ctx, now) {
  const per = 12000, dur = 2400; const t = (now - SWEEP_T0) % per;
  if (t > dur) { FX.sweepHit = {}; return; }
  const xEnd = (G && G.D && G.D.x1) || 1896;
  const f = t / dur; const e = -(Math.cos(Math.PI * f) - 1) / 2; const x = 24 + e * (xEnd - 24);
  if (FX.sweepStrip) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(FX.sweepStrip, x - 60, 0, 120, G.Hd); ctx.restore();
  }
  FX.sweepHit = FX.sweepHit || {};
  G.tiles.forEach(T => {
    if (!T.pick || FX.sweepHit[T.s.s] || x < T.x + T.w / 2) return; FX.sweepHit[T.s.s] = 1;
    if (T.ret) { T.ret.style.transform = 'scale(.88)'; setTimeout(() => { T.ret.style.transform = ''; }, 220); }
    const tk = G.ticketBy[T.s.s]; if (tk) FX.packets.push({ tk, t0: now });
  });
}
function drawFlashes(ctx, now) {
  drawPackets(ctx, now);
  if (!FX.flashes.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  FX.flashes = FX.flashes.filter(f => {
    const k = (now - f.t0) / f.dur; if (k > 1) return false; if (k < 0) return true;
    if (f.rect) { ctx.globalAlpha = f.a * (1 - k); ctx.fillStyle = `rgba(${f.rgb},1)`; ctx.fillRect(f.rect[0], f.rect[1], f.rect[2], f.rect[3]); return true; }
    const r = f.r * (0.6 + 0.8 * k);
    const sp = FX.flashSprites && FX.flashSprites[f.rgb];
    if (sp) {
      ctx.globalAlpha = f.a * (1 - k);
      ctx.drawImage(sp, f.x - r, f.y - r, 2 * r, 2 * r);
      return true;
    }
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
    g.addColorStop(0, `rgba(255,255,255,${f.a * (1 - k)})`); g.addColorStop(.3, `rgba(${f.rgb},${f.a * (1 - k) * .8})`); g.addColorStop(1, `rgba(${f.rgb},0)`);
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(f.x - r, f.y - r, 2 * r, 2 * r); return true;
  });
  ctx.restore();
}

/* ---- brushing ---- */
function strokePts(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
function drawBrush(ctx, now) {
  const h = FX.pinned || FX.hover; if (!h) return;
  if (h.kind === 'stock') {
    const s = M.bySym[h.sym]; if (!s) return; const ch = h.chain || (h.chain = chainFor(s));
    const rgb = s.event ? '255,176,32' : SC[s.side];
    const y = ch.y;
    // crosshair A+B
    ctx.save(); ctx.strokeStyle = 'rgba(232,241,255,.28)'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(66, Math.round(y) + .5); ctx.lineTo(690, Math.round(y) + .5); ctx.stroke(); ctx.setLineDash([]);
    // dual-pass glow + white core (avoids per-frame Gaussian shadowBlur)
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ch.segs.forEach(sg => {
      ctx.strokeStyle = `rgba(${rgb},.18)`; ctx.lineWidth = 10; strokePts(ctx, sg);
      ctx.strokeStyle = `rgba(${rgb},.55)`; ctx.lineWidth = 4.6; strokePts(ctx, sg);
    });
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ch.segs.forEach(sg => strokePts(ctx, sg));
    // marching dashes
    ctx.setLineDash([6, 8]); ctx.lineDashOffset = -(now / 1000 * 40) % 14; ctx.strokeStyle = `rgba(${SCHOT[s.side > 0 ? 1 : -1]},.95)`; ctx.lineWidth = 1.5;
    ctx.translate(0, -3.5); ch.segs.forEach(sg => strokePts(ctx, sg)); ctx.translate(0, 3.5); ctx.setLineDash([]);
    // bar highlight
    ctx.fillStyle = 'rgba(255,255,255,.9)'; const len = ladderLen(M, s); ctx.fillRect(592, y - 1.5, len, 3);
    if (ch.herd) {
      const k = (now % 900) / 900; ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(690, y, 4 + 12 * k, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(690, y, 2.5, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([1, 3]); ctx.beginPath(); ctx.moveTo(592 + len, y); ctx.lineTo(690, y); ctx.stroke(); ctx.setLineDash([]);
    }
    // reverse pulse
    if (h.rev && now - h.rev < 500) {
      const all = []; ch.segs.forEach(sg => sg.forEach(p => all.push(p))); all.push([66, G.yT]);
      const pp = polyPath(all.slice().reverse()); const [x2, y2] = pathAt(pp, pp.L * (now - h.rev) / 500);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(FX.sprites.w, x2 - 12, y2 - 12, 24, 24); ctx.drawImage(FX.sprites[s.side > 0 ? 1 : -1], x2 - 14, y2 - 14, 28, 28);
    }
    ctx.restore();
  } else if (h.kind === 'sector') {
    const items = h.sectorData || (h.sectorData = M.stocks.filter(s => s.sec === h.sec).map(s => ({
      side: s.side,
      pts: threadPts(s, 0),
      y: G.laneY(s.lane),
      len: ladderLen(M, s),
      fibre: s.sel && fibrePath(G, s) ? bezPts(fibrePath(G, s), 30) : null,
    })));
    ctx.save(); ctx.lineJoin = 'round';
    items.forEach(it => {
      ctx.strokeStyle = `rgba(${SC[it.side]},.24)`; ctx.lineWidth = 5; strokePts(ctx, it.pts);
      ctx.strokeStyle = `rgba(${SC[it.side]},.9)`; ctx.lineWidth = 1.6; strokePts(ctx, it.pts);
      ctx.fillStyle = '#fff'; ctx.fillRect(592, it.y - 1.5, it.len, 3);
      if (it.fibre) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; strokePts(ctx, it.fibre); }
    });
    ctx.restore();
  } else if (h.kind === 'anomaly') {
    // the event stock's real lane pulses (it used to be a scripted bar at a fixed 11:21)
    const k = ((now - h.t0) % 700) / 700;
    const g = obEventGeo(M.bySym[h.sym || M.eventSym], G.Q);
    if (g) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255,176,32,${(.25 - .12 * k).toFixed(3)})`; ctx.lineWidth = 6; strokePts(ctx, g.pts);
      ctx.strokeStyle = `rgba(255,176,32,${(.9 - .6 * k).toFixed(3)})`; ctx.lineWidth = 1.8; strokePts(ctx, g.pts);
      ctx.restore();
    }
  }
}

/* ================= load choreography ================= */
/* Reading order taught in ~4.4s: plume (replay head sweeps 09:15 -> NOW) -> NOW flash + ladder -> gate + cones
   -> fibres sweep over the mosaic and each column builds as the fibre front reaches it -> lock-on reticles
   -> bridges fire -> tickets lift. Station count badges (.cnt, if present) pop as the build reaches their node. */
const SHOW = { events: [], t0: 0, fired: 0, tweens: [] };
function easeOutExpo(x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }
function easeInOutCubic(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
function setClip(cv, x1) { if (!cv) return; const w = cv._w, x0 = cv._x; const r = clamp(w - (x1 - x0), 0, w); cv.style.clipPath = `inset(0 ${r}px 0 0)`; }
/* inverse of an ease (monotone on 0..1), by bisection */
function easeInv(ease, y) { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (ease(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; }
/* plume-side canvases revealed by the replay clip (everything in #plumeWrap except the axis/thermometer) */
function plumeCanvases() { return [...document.querySelectorAll('#plumeWrap canvas.cv')].filter(c => c.id !== 'cvAxis'); }
/* stage-x of a DOM element's centre */
function stageX(e) { const st = $('#stage'); const r = e.getBoundingClientRect(), q = st.getBoundingClientRect(); return (r.left + r.width / 2 - q.left) / (S.s || 1); }
/* which spine station a count badge belongs to: explicit data-node, else nearest station by x */
const CNT_T = { now: 1960, gate: 2580, lens: 2940, reactor: 3540 };
function cntStation(e) {
  const d = (e.dataset && (e.dataset.node || e.dataset.station) || '').toLowerCase();
  if (CNT_T[d]) return d;
  const x = stageX(e); const st = [['now', 590], ['gate', 690], ['lens', 810], ['reactor', 1354]];
  let best = 'now', bd = 1e9; st.forEach(([k, sx]) => { const dd = Math.abs(sx - x); if (dd < bd) { bd = dd; best = k; } }); return best;
}
function popCnt(station) {
  document.querySelectorAll('#stage .cnt').forEach(e => { if (e._stn !== station) return; e.classList.remove('cntpop'); void e.offsetWidth; e.classList.add('in', 'cntpop'); });
}
function scanHead() {
  let h = $('#scanHead');
  if (!h) { h = el('div', '', $('#stage')); h.id = 'scanHead'; const nx = $('#chips') || $('#fxWrap'); if (nx) $('#stage').insertBefore(h, nx); }  // under the chip scrims, over the plume
  css(h, { left: 66, top: G.T0 - 8, height: G.T1 - G.T0 + 16 });
  return h;
}
function afterRender() {
  buildFx(); bindInteractions();
  // the canonical linked-brushing demo is the #1 BUY ticket
  const hero = G.tickets.find(t => !t.event && t.side > 0 && t.pick === 1); if (hero && hero.el) hero.el.setAttribute('data-hover-demo', '');
  G.tiles.forEach(t => t.built = true);
  wakeFx(true);
}
function finalState() {
  (SHOW.tweens || []).forEach(w => { if (!w.done) { try { w.fn(w.ease(1)); } catch (e) { } w.done = true; } });
  const st = $('#stage'); st.classList.add('noanim');
  st.querySelectorAll('.in').forEach(e => e.classList.remove('in'));
  st.classList.remove('pre');
  st.querySelectorAll('canvas.cv').forEach(c => { c.style.clipPath = ''; c.style.opacity = ''; });
  const sh = $('#scanHead'); if (sh) sh.style.opacity = 0;
  G.tiles.forEach(t => { t.built = true; if (t.ctx) drawTileCanvas(t, 1e9); });
  G.tickets.forEach(tk => { if (!tk.el) return; tk.el.querySelectorAll('circle.fg').forEach(c => { const C = +c.dataset.c, v = +c.dataset.v; c.style.strokeDashoffset = (C * (1 - v / 100)).toFixed(2); }); tk.el.querySelectorAll('.pc[data-v]').forEach(p => p.textContent = pctStr(+p.dataset.v)); });
  obPulseDraw(1);
  const b1 = $('#brB'), b2 = $('#brS'); if (b1) { b1.textContent = M.nBullAll; b2.textContent = M.nBearAll; }
  const ck = $('#clockT'); if (ck) ck.textContent = obClock();
  void st.offsetWidth; st.classList.remove('noanim');
  FX.show = false; FX.ambient = true; st.classList.add('amb');
  wakeFx(true);
}
/* the build show plays untouched (user request): while it runs the hover is held, because brush mode outranks the
   build's hidden states (every tile and card the build has not reached showed through, and the stock's chain and popup
   drew ahead of the replay). When the show ends, the stock under the resting pointer lights up. */
function obStageTargetAt(st, p) {
  if (!st || !p || typeof document.elementFromPoint !== 'function') return null;
  let t = document.elementFromPoint(p[0], p[1]);
  const toast = t && t.closest ? t.closest('.ob-toast') : null;
  if (toast) {
    const prevPe = toast.style.pointerEvents;
    toast.style.pointerEvents = 'none';
    t = document.elementFromPoint(p[0], p[1]);
    toast.style.pointerEvents = prevPe;
  }
  return t && st.contains(t) ? t : null;
}
function obHoverAfterShow() {
  const p = FX.ptr; if (!p || S.stacked) return;
  const t = obStageTargetAt($('#stage'), p); if (!t) return;
  t.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: p[0], clientY: p[1] }));
}
function settleShow() { if (FX.show) { FX.show = false; } finalState(); }
function startShow() {
  if (S.stacked) return;
  if (S.reduced) { finalState(); return; }
  const st = $('#stage');
  FX.pinned = null; FX.hover = null; applyBrush(null);
  st.classList.add('noanim'); st.classList.add('pre');
  st.querySelectorAll('.in').forEach(e => e.classList.remove('in'));
  st.querySelectorAll('.cntpop').forEach(e => e.classList.remove('cntpop'));
  FX.ambient = false; FX.flashes = []; FX.packets = []; st.classList.remove('amb');
  G.tiles.forEach(t => { t.built = false; if (t.ctx) t.ctx.clearRect(0, 0, t.w, t.h); t.startAt = null; });
  const lens = $('#cvLens'), spine = $('#cvSpine'), ladder = $('#cvLadder'), axis = $('#cvAxis'), walls = $('#cvWalls');
  const pcs = plumeCanvases();
  pcs.forEach(c => setClip(c, 66));
  setClip(spine, 60); setClip(lens, 686); setClip(ladder, 584);
  if (axis) axis.style.clipPath = `inset(${G.yT - (G.T0 - 12)}px 0 ${(G.T1 + 12) - G.yT}px 0)`;
  if (walls) walls.style.opacity = 0;
  const head = scanHead(); head.style.opacity = 0; head.style.transform = 'translateX(0)';
  G.tickets.forEach(tk => { if (!tk.el) return; tk.el.querySelectorAll('circle.fg').forEach(c => { c.style.strokeDashoffset = c.dataset.c; }); tk.el.querySelectorAll('.pc[data-v]').forEach(p => p.textContent = pctStr(0)); });
  obPulseDraw(0);
  const b1 = $('#brB'), b2 = $('#brS'); if (b1) { b1.textContent = '0'; b2.textContent = '0'; }
  const ck = $('#clockT'); if (ck) ck.textContent = '';
  void st.offsetWidth; st.classList.remove('noanim');
  SHOW.events = []; SHOW.tweens = [];
  const at = (t, fn) => SHOW.events.push({ t, fn });
  const tw = (t0, dur, fn, ease = x => x) => SHOW.tweens.push({ t0, dur, fn, ease });
  const addIn = sel => st.querySelectorAll(sel).forEach(e => e.classList.add('in'));
  // 0-300 background + brand
  at(0, () => { addIn('#brand'); addIn('#topRail'); });
  at(150, () => addIn('.pulse'));
  // beacon
  at(200, () => { addIn('#nBeacon'); const b = $('#nBeacon'); if (b) { b.style.transition = 'transform .5s cubic-bezier(.2,1.5,.35,1)'; b.style.transform = 'translate(-50%,-50%) scale(1.6)'; setTimeout(() => { b.style.transform = ''; }, 260); } flash(66, G.yT, 40, '232,241,255', 600, 1); });
  // plume replay: clip reveal + a travelling replay head (09:15 -> 15:30) that hands over to the NOW flash
  tw(400, 1600, f => { const x = 66 + 524 * f; pcs.forEach(c => setClip(c, x)); setClip(spine, x); head.style.transform = `translateX(${(524 * f).toFixed(1)}px)`; }, easeInOutCubic);
  tw(400, 160, f => { head.style.opacity = f; });
  tw(1880, 260, f => { head.style.opacity = 1 - f; });
  tw(400, 1600, f => { if (axis) { const top = (G.yT - (G.T0 - 12)) * (1 - f), bot = ((G.T1 + 12) - G.yT) * (1 - f); axis.style.clipPath = `inset(${top}px 0 ${bot}px 0)`; } }, easeOutExpo);
  tw(400, 700, f => { if (walls) walls.style.opacity = f; });
  tw(400, 1600, f => obPulseDraw(f), easeInOutCubic);
  tw(400, 1600, f => { if (b1) { b1.textContent = Math.round(M.nBullAll * f); b2.textContent = Math.round(M.nBearAll * f); } }, easeOutExpo);
  // sector chips light up as the thermometer fill (from the spine outward) passes them
  {
    const upS = G.yT - (G.T0 - 12), dnS = (G.T1 + 12) - G.yT;
    st.querySelectorAll('#chips .chip').forEach(c => {
      const cy = (parseFloat(c.style.top) || G.yT) + 12; const d = clamp(cy < G.yT ? (G.yT - cy) / upS : (cy - G.yT) / dnS, 0, .999);
      at(400 + 1600 * easeInv(easeOutExpo, d) + 60, () => c.classList.add('in'));
    });
  }
  // event stocks: an amber double flash where the replay head reaches each one's biggest real 3-minute move
  M.lanes.filter(s => s.event).forEach(s => {
    const g = obEventGeo(s, G.Q); if (!g) return;
    const rc = [g.x - 2, g.y0 - 2, 4, Math.max(6, g.y1 - g.y0 + 4)];
    const tStreak = 400 + 1600 * easeInv(easeInOutCubic, clamp((g.x - 66) / 524, 0, 0.999));
    at(tStreak, () => { FX.flashes.push({ rect: rc, rgb: '255,176,32', t0: performance.now(), dur: 180, a: .9 }); });
    at(tStreak + 260, () => { FX.flashes.push({ rect: rc, rgb: '255,176,32', t0: performance.now(), dur: 180, a: .9 }); });
  });
  // NOW flash + clock
  at(1900, () => { addIn('#nowLine, #nowGlow, #nNow, .clock + .fade0'); nodeFlare('nNow'); FX.flashes.push({ rect: [586, G.T0 - 8, 9, G.T1 - G.T0 + 8], rgb: '232,241,255', t0: performance.now(), dur: 420, a: .5 }); });
  tw(1900, 300, f => { if (ck) ck.textContent = obClock().slice(0, Math.round(8 * f)); });
  // ladder
  tw(2000, 600, f => { setClip(ladder, 584 + 118 * f); setClip(spine, 590 + 100 * f); }, x => 1 - Math.pow(1 - x, 3));
  // herd ghost impacts settle into the gate strip
  // herd impacts: every mover outside the top 20 (±1% or more) lands on its ladder row, bigger moves first
  // (this used to flash a random third of the herd)
  at(2320, () => { const mv = M.lanes.map((s, k) => ({ s, k })).filter(o => !o.s.sel && Math.abs(o.s.c) >= 1); const mx = Math.max(1, ...mv.map(o => Math.abs(o.s.c))); mv.forEach(({ s, k }) => { FX.flashes.push({ x: 686, y: G.laneY(k), r: 5, rgb: s.side > 0 ? '30,158,110' : '194,58,82', t0: performance.now() + 260 * (1 - Math.abs(s.c) / mx), dur: 220, a: .55 }); }); });
  at(2550, () => { M.selected.forEach((s, i) => { const y = G.laneY(s.lane); FX.flashes.push({ x: 690, y, r: 7, rgb: s.event ? '255,176,32' : SC[s.side], t0: performance.now() + i * 4, dur: 160, a: 1 }); }); addIn('#nGate'); nodeFlare('nGate'); });
  // cones unroll from the gate, then the fibre front sweeps across the mosaic
  tw(2500, 420, f => { setClip(lens, 690 + 120 * f); setClip(spine, 690 + 120 * f); }, x => 1 - Math.pow(1 - x, 3));
  at(2920, () => { addIn('#nLens'); nodeFlare('nLens'); });
  const FIB0 = 2920, FIBD = 520, FIBX0 = 810, FIBW = 566;
  tw(FIB0, FIBD, f => { setClip(lens, FIBX0 + FIBW * f); setClip(spine, FIBX0 + (1354 - FIBX0) * f); });
  // tiles: each column builds as the fibre front reaches it; within a column, outer edge -> spine, both halves together
  ['c4', 'c3', 'c2', 'c1'].forEach(k => {
    const col = G.cols[k]; const t0 = FIB0 + (col.x - FIBX0) / FIBW * FIBD + 10;
    [1, -1].forEach(side => {
      const list = G.tiles.filter(t => t.key === k && t.side === side).sort((a, b) => Math.abs(b.cy - G.yS) - Math.abs(a.cy - G.yS));
      list.forEach((t, i) => at(t0 + i * 25, () => { if (t.el) t.el.classList.add('in'); t.startAt = performance.now(); }));
    });
  });
  SHOW.tileAnim = true;
  // lock-on, once the pick column has landed
  at(3380, () => { G.tiles.forEach(t => { if (t.ret) { t.ret.classList.add('in'); FX.flashes.push({ rect: [t.x, t.y, t.w, t.h], rgb: '255,255,255', t0: performance.now() + 120, dur: 260, a: .12 }); } }); });
  // bridges + tickets
  const TB = 3520;
  at(TB, () => { addIn('#nReactor'); nodeFlare('nReactor'); addIn('.bridge'); });
  tw(TB, 650, f => setClip(spine, 1354 + (((G && G.W) || 1920) - 1354) * f));
  const order = [[1, 1], [-1, 1], [1, 2], [-1, 2], [1, 3], [-1, 3]];
  order.forEach(([side, n], i) => {
    const tk = G.tickets.find(x => !x.event && x.side === side && x.pick === n); if (!tk || !tk.el) return;
    const t = TB + 20 + i * 80;
    at(t, () => {
      tk.el.classList.add('in');
      tk.el.querySelectorAll('circle.fg').forEach(c => { const C = +c.dataset.c, v = +c.dataset.v; c.style.strokeDashoffset = (C * (1 - v / 100)).toFixed(2); });
      FX.packets.push({ tk, t0: performance.now() + 60, onLand: () => { const p = tk.el.querySelector('.pill'); if (p) { p.classList.remove('punch'); void p.offsetWidth; p.classList.add('punch'); } } });
    });
    tw(t + 100, 500, f => { tk.el.querySelectorAll('.pc[data-v]').forEach(p => p.textContent = pctStr(+p.dataset.v * f)); }, x => 1 - Math.pow(1 - x, 3));
  });
  at(TB + 520, () => { st.querySelectorAll('.anom').forEach((a, i) => { setTimeout(() => { a.classList.add('in'); setTimeout(() => a.classList.add('flick'), 200); }, i * 90); }); });
  // station count badges (optional, owned by the terrain module): hidden now, popped as the build reaches each node
  st.querySelectorAll('.cnt').forEach(e => { e._stn = cntStation(e); });
  Object.keys(CNT_T).forEach(k => at(CNT_T[k], () => popCnt(k)));
  at(4600, () => { finalState(); COMET_T0 = performance.now() - 0; SWEEP_T0 = performance.now() + 1500; obHoverAfterShow(); });
  SHOW.events.sort((a, b) => a.t - b.t); SHOW.fired = 0; SHOW.t0 = performance.now(); FX.show = true;
  if (!FX.running) { FX.running = true; requestAnimationFrame(fxLoop); }
}
function showUpdate(now) {
  const t = now - SHOW.t0;
  while (SHOW.fired < SHOW.events.length && SHOW.events[SHOW.fired].t <= t) { const ev = SHOW.events[SHOW.fired++]; try { ev.fn(); } catch (e) { console.warn(e); } }
  SHOW.tweens.forEach(w => { if (t < w.t0 || w.done) return; const f = clamp((t - w.t0) / w.dur, 0, 1); try { w.fn(w.ease(f)); } catch (e) { } if (f >= 1) w.done = true; });
  if (SHOW.tileAnim) G.tiles.forEach(T => { if (T.startAt && !T.built) { const ms = now - T.startAt; drawTileCanvas(T, ms); if (ms > 6 * (T.rd ? T.rd.rows : 20) + 400) { T.built = true; drawTileCanvas(T, 1e9); } } });
}

/* ================= interaction: linked brushing, inspector, keys ================= */
function toStage(e) { const st = $('#stage'); const r = st.getBoundingClientRect(); return [(e.clientX - r.left) / S.s, (e.clientY - r.top) / S.s]; }
function clearLit(opts) {
  const st = $('#stage');
  if (!(opts && opts.keepBrushClass)) st.classList.remove('brush');
  st.querySelectorAll('.lit,.hot').forEach(e => e.classList.remove('lit', 'hot'));
}
function setBrush(h, e) {
  const same = FX.hover && h && FX.hover.kind === h.kind && FX.hover.sym === h.sym && FX.hover.sec === h.sec && FX.hover.idx === h.idx;
  if (same) {
    if (e) placeInspector(e);
    return;
  }
  FX.hover = h;
  if (FX.pinned) return;
  applyBrush(h, e);
}
function applyBrush(h, e, opts) {
  const st = $('#stage'), i = $('#inspector');
  const nextSym = h && h.kind === 'stock' && M && M.bySym && M.bySym[h.sym] ? h.sym : null;
  const keepIns = !!(opts && opts.preserveInspector && nextSym && e && i && i.classList.contains('on') && i._sym === nextSym && i._at);
  const savedAt = keepIns ? i._at : null;
  clearLit(opts);
  if (!keepIns) hideInspector();
  obPulseMark(h);
  if (!h) {
    clearLit(); hideInspector(); drawLens(M, G, $('#ladderWrap'), null);
    wakeFx(true);
    return;
  }
  if (h.kind === 'stock') {
    const s = M && M.bySym ? M.bySym[h.sym] : null;
    if (!s) {
      clearLit(); hideInspector(); obPulseMark(null); drawLens(M, G, $('#ladderWrap'), null);
      wakeFx(true);
      return;
    }
    st.classList.add('brush');
    st.querySelectorAll(`[data-k="${CSS.escape(h.sym)}"]`).forEach(x => x.classList.add('lit'));
    const sec = st.querySelector(`#chips .chip[data-sec="${CSS.escape(s.sec)}"]`); if (sec) sec.classList.add('hot');
    drawLens(M, G, $('#ladderWrap'), h.sym);
    if (e) { if (savedAt && i) i._at = savedAt; showInspector(s, e); }
    else if (keepIns) hideInspector();
  } else if (h.kind === 'sector') {
    st.classList.add('brush');
    if (keepIns) hideInspector();
    M.stocks.filter(s => s.sec === h.sec).forEach(s => st.querySelectorAll(`[data-k="${CSS.escape(s.s)}"]`).forEach(x => x.classList.add('lit')));
    const c = st.querySelector(`#chips .chip[data-sec="${CSS.escape(h.sec)}"]`); if (c) c.classList.add('hot');
  } else if (h.kind === 'anomaly') {
    st.classList.add('brush');
    if (keepIns) hideInspector();
    st.querySelectorAll('[data-k="' + (h.sym || M.eventSym || '~') + '"]').forEach(x => x.classList.add('lit'));
  }
  wakeFx(true);
}
function hideInspector() {
  const i = $('#inspector');
  if (!i) return;
  i.classList.remove('on');
  i._at = null;
  if (window.gsap && typeof gsap.killTweensOf === 'function') gsap.killTweensOf(i);
  if (i.style) i.style.opacity = '';
}
// the Tredye order-flow feed's date ("10 Nov") when it is not today, else null
function obFlowStaleDay() {
  const a = obMeta().flowAsof;
  if (!a) return null;
  const day = ms => new Date(ms + 5.5 * 3600e3).toISOString().slice(0, 10);
  if (day(a) === day(Date.now())) return null;
  const d = new Date(a + 5.5 * 3600e3);
  return `${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]}`;
}
function inspectorHTML(s) {
  const L = s.L; const rank = s.event ? '⊘ event' : `#${s.rank}/${s.side > 0 ? M.nBull : M.nBear}${s.side < 0 ? ' ex-⊘' : ''}`;
  const hi = s.event ? '255,106,77' : SCHI[s.side];
  const two = !!(L && !s.event && s.x);   // the wide chart popup (real candles only): VWAP price and the ratio get cells of their own so every cell fits its half
  const vwRel = (s.l >= s.vwapEnd ? '▲ above' : '▼ below') + ' VWAP' + (two ? '' : ' ' + inr(s.vwapEnd));
  let rows = `<div class="row px"><span class="lp">₹${inr(s.l)}</span><span style="color:rgb(${hi})">${pctStr(s.c)} · ${ptsStr(s.pts)}</span></div>`;
  const quiet = obQuiet(s);
  if (quiet !== null) rows += `<div class="row"><span class="k">feed</span><span style="color:var(--amber)">no trade for ${obGap(quiet)} · price is the last trade</span></div>`;
  if (s.surge) rows += `<div class="row"><span class="k">move</span><span style="color:rgb(${SURGE_RGB})">▲ +10% SURGE · still a pick</span></div>`;
  else if (s.event) rows += `<div class="row"><span class="k">move</span><span style="color:var(--amber)">⊘ −10% EVENT</span></div>`;
  rows += `<div class="g2"><div class="row"><span class="k">rank</span><span>p${(s.p * 100).toFixed(1)} · ${rank}</span></div>`;
  if (L) rows += `<div class="row"><span class="k">conv</span><span>${s.conv} <span class="pp">${s.pips.map(x => x ? '●' : '○').join('')}</span></span></div>`;
  // rupee flow and the flow signals come from the Tredye feed: when that feed is not from today they
  // are shown greyed with its date, never as if live. A modelled value is never a number.
  const stale = obFlowStaleDay();
  // when the server rebuilt POC / CVD / buy % from today's tape, the flow and the signals are live
  const flowLive = obMeta().flowSource === 'UPSTOX_TAPE' || obMeta().flowSource === 'ZERODHA_MCP_TAPE';
  // OI change and build-up from the stock's own futures (near + next month), live from Upstox
  const oiLive = !!(s.f && typeof s.f.oiN === 'number');
  const st = v => (stale && !oiLive ? `<span class="stale">${v}</span>` : v);
  const stF = v => (stale && !flowLive ? `<span class="stale">${v}</span>` : v);
  const oiQty = n => (n >= 1e7 ? `${(n / 1e7).toFixed(2)} Cr` : `${(n / 1e5).toFixed(1)} L`);
  rows += `<div class="row"><span class="k">OI</span><span>${s.oiReal ? st(`${sgnStr(s.oi)}${Math.abs(s.oi).toFixed(1)}%`) : '—'} · ${s.oiReal ? s.bu : `<span style="color:var(--ink-3)">${s.bu} (price + CVD)</span>`}</span></div>`;
  if (oiLive) rows += `<div class="row src"><span>Futures OI ${oiQty(s.f.oiN)}${typeof s.f.oiP === 'number' ? ` · prev ${oiQty(s.f.oiP)}` : ''} · near + next month · ${s.f.oiK === 'CLOSE' ? 'NSE close' : 'live'}</span></div>`;
  rows += `<div class="row"><span class="k">flow</span><span>${s.deltaReal ? stF(`${sgnStr(s.delta)}₹${Math.abs(s.delta).toFixed(1)} Cr`) : '—'} · ${vwRel}</span></div>`;
  if (typeof s.flowAgree === 'number') rows += `<div class="row"><span class="k">signals</span><span>${stF(`${s.flowAgree}/${s.flowTotal || 5} ${s.flowSide || ''}${typeof s.strengthScore === 'number' ? ` · str ${Math.round(s.strengthScore)}` : ''}`)}</span></div>`;
  if (stale && !flowLive) rows += `<div class="row src"><span>Order-flow feed last updated ${stale} · grey values are from then</span></div>`;
  if (s.f && (typeof s.f.bp === 'number' || typeof s.f.imb === 'number')) rows += `<div class="row"><span class="k">buy</span><span>${typeof s.f.bp === 'number' ? s.f.bp.toFixed(0) + '%' : '—'}${typeof s.f.imb === 'number' ? ` · book ${sgnStr(s.f.imb)}${Math.abs(s.f.imb).toFixed(0)}` : ''}</span></div>`;
  if (two) rows += `<div class="row"><span class="k">VWAP</span><span>${inr(s.vwapEnd)}</span></div>`;
  // order-block levels are real only for stocks with real candles from the server (the top 20 a
  // side); for the rest the page would have to invent them, so it says so instead
  if (L && !s.event && !s.x) {
    rows += `<div class="row note full"><span class="k">levels</span><span style="color:var(--ink-3)">order-block levels only for the top 20 per side</span></div>`;
  } else if (L) {
    rows += `<div class="row"><span class="k">OB</span><span>${inr(L.obLo)}–${inr(L.obHi)}</span></div>`;
    rows += `<div class="row"><span class="k">Z/${obLv('SL', s.side)}</span><span>${inr(L.E)} · <span style="color:var(--amber)">${inr(L.SL)}</span></span></div>`;
    rows += `<div class="row"><span class="k">${obLv('T1', s.side)}/${obLv('T2', s.side)}</span><span><span style="color:rgb(${SCHI[s.side]})">${inr(L.T1)} · ${inr(L.T2)}</span>${two ? '' : ' · 1:' + L.rr.toFixed(1)}</span></div>`;
    if (two) rows += `<div class="row"><span class="k">R:R</span><span>1:${L.rr.toFixed(1)}</span></div>`;
    // the pick rule, spelled out: top 3 per side, no event names, at most 2 per sector
    const picks = s.side > 0 ? M.buyPicks : M.sellPicks;
    let st;
    if (s.pick) st = `<span style="color:rgb(${SCHI[s.side]});font-weight:700">PICK · ${s.side > 0 ? 'BULLISH' : 'BEARISH'} #${s.pick}</span>`;
    else if (s.secCap) { const mates = picks.filter(x => x.sec === s.sec).map(x => x.s); st = `NOT PICKED · sector cap: ${s.sec} ×${mates.length} (${mates.join(', ')})`; }
    else st = `NOT PICKED · outside top 3 ${s.side > 0 ? 'bulls' : 'bears'}`;
    rows += `<div class="row note${!s.pick && s.secCap ? ' full' : ''}"><span class="k">rule</span><span>${st}</span></div>`;
  } else if (!s.event) {
    rows += `<div class="row"><span class="k">gate</span><span style="color:var(--ink-3)">below cut · no signal</span></div>`;
  } else rows += `<div class="row"><span class="k">status</span><span style="color:var(--amber)">EVENT RISK · NO TRADE</span></div>`;
  rows += '</div>';
  rows += `<div class="row src"><span>${s.pctReal ? 'Path: real 3-min candles' : 'Path: modelled (no candles yet)'}</span></div>`;
  return `<div class="h"><div class="mg" style="background:linear-gradient(135deg,${s.event ? '#6b4a10' : sideCol(s.side, 'Deep')},#0A0F17)">${monogram(s)}</div><div><div class="t">${s.s}</div><div class="n">${s.n} · ${s.sec}</div></div></div>${rows}`;
}
function inspectorSpark(parent, s, w, scale, h = 24, cls = '') {
  const rgb = s.event ? '255,176,32' : SC[s.side];
  const { ctx } = localCanvas(parent, w, h, scale, cls);
  let mn = 1e9, mx = -1e9; for (let t = 0; t <= NT; t += 3) { mn = Math.min(mn, s.P[t]); mx = Math.max(mx, s.P[t]); }
  const yOf = v => 2 + (mx - v) / (mx - mn || 1) * (h - 4);
  ctx.strokeStyle = `rgba(${rgb},.95)`; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.beginPath(); for (let t = 0; t <= NT; t += 3) { const x = t / NT * (w - 4) + 1, y = yOf(s.P[t]); t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  ctx.fillStyle = `rgba(${rgb},.12)`; ctx.lineTo(w - 3, h); ctx.lineTo(1, h); ctx.closePath(); ctx.fill();
  const ly = yOf(s.P[NT - (NT % 3)]); ctx.fillStyle = `rgb(${SCHOT[s.side > 0 ? 1 : -1]})`; ctx.beginPath(); ctx.arc(w - 3, ly, 1.8, 0, 7); ctx.fill();
}
function showInspector(s, e) {
  const i = $('#inspector'); if (!i) return;
  i.style.setProperty('--sc', s.event ? '255,176,32' : SC[s.side]);
  if (i.dataset) i.dataset.side = s.event ? 'event' : (s.side > 0 ? 'bull' : 'bear');
  i.innerHTML = inspectorHTML(s);
  inspectorSpark(i, s, Math.round(92 * S.tx), S.s * S.dpr, Math.round(18 * S.tx), 'spk');
  // the full-day chart only where the candles and levels are real (the server's top 20 a side)
  const realChart = !!(s.L && !s.event && s.x && s.x.k);
  i.classList.toggle('wide', realChart);   // a popup with a full-day chart gets the room for it
  if (realChart) obInspectorChart(i, s, Math.round(376 * S.tx), Math.round(238 * S.tx), S.tx, S.s * S.dpr, false);   // 238: 150 + the room the two-to-a-line stats freed, then +30% (user request)
  obLockNote(i);   // a locked preview: Access Locked on the chart, the Unlock line under it (terminal_locked.js)
  i._sym = s.s; i._cand = null; i._fixed = null;
  i._boxW = i.offsetWidth || (i.classList.contains('wide') ? 420 : 330);
  i._boxH = i.offsetHeight || 280;
  i.classList.add('on'); placeInspector(e);
}
/* ---- inspector placement: never on another ticket, never over the lit chain, always fully on-stage ----
   Candidates are scored against sampled points of the hovered stock's lineage (thread, crosshair, bar, fibre,
   tile, bridge) plus the ticket column; the cheapest wins, with a little hysteresis so it does not flip-flop. */
function rectHits(r, pts, pad) { let n = 0; for (const p of pts) if (p[0] > r.x - pad && p[0] < r.x + r.w + pad && p[1] > r.y - pad && p[1] < r.y + r.h + pad) n++; return n; }
function rectOverlap(a, b) { const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return w > 0 && h > 0 ? w * h : 0; }
const CHAIN_PTS = { sym: null, G: null, pts: [] };
function chainSamples(sym, withCross, cy) {
  const s = M.bySym[sym]; if (!s) return [];
  if (CHAIN_PTS.sym !== sym || CHAIN_PTS.G !== G) {
    const ch = chainFor(s); const pts = [];
    ch.segs.forEach(sg => { for (let i = 1; i < sg.length; i++) { const [x0, y0] = sg[i - 1], [x1, y1] = sg[i]; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6)); for (let k = 0; k <= n; k++) pts.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]); } });
    CHAIN_PTS.sym = sym; CHAIN_PTS.G = G; CHAIN_PTS.pts = pts;
  }
  if (!withCross) return CHAIN_PTS.pts;
  const pts = CHAIN_PTS.pts.slice(); for (let x = 66; x <= 690; x += 8) pts.push([x, cy]);
  return pts;
}
const SPINE_PTS = { G: null, pts: [] };
function spineSamples() {
  if (SPINE_PTS.G === G) return SPINE_PTS.pts;
  const pts = []; let src = [];
  try { src = (FX.spine && FX.spine.pts) || spinePts(G).pts; } catch (e) { src = [[66, G.yT], [690, G.yT], [810, G.yS], [1354, G.yS]]; }
  for (let i = 1; i < src.length; i++) { const [x0, y0] = src[i - 1], [x1, y1] = src[i]; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8)); for (let k = 0; k < n; k++) pts.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]); }
  SPINE_PTS.G = G; SPINE_PTS.pts = pts; return pts;
}
/* ---- tile row readout: the exact numbers behind the ladder row under the pointer ---- */
function obQty(v) {
  const a = Math.abs(v);
  if (a >= 1e7) return (a / 1e7).toFixed(2) + ' Cr';
  if (a >= 1e5) return (a / 1e5).toFixed(2) + ' L';
  if (a >= 1e3) return (a / 1e3).toFixed(1) + ' K';
  return a.toFixed(0);
}
function obTileRowInfo(e) {
  const i = $('#inspector'); if (!i || !i.classList.contains('on')) return;
  let box = i.querySelector('.rowinfo');
  const tileEl = e && e.target && e.target.closest ? e.target.closest('#stage .tile') : null;
  const T = tileEl && G && G.tiles ? G.tiles.find(t => t.el === tileEl) : null;
  const D = T && T.rd;
  const drop = () => { if (box) { box.remove(); i._boxH = i.offsetHeight || i._boxH; } };
  if (!D || !D.real || D.noData) return drop();
  const r = tileEl.getBoundingClientRect(); if (!r.height) return drop();
  const y = (e.clientY - r.top) * (T.h / r.height);
  const k = Math.floor((y - D.R[0].y + (D.pitch - D.bar) / 2) / D.pitch);
  if (k < 0 || k >= D.rows) return drop();
  const row = D.R[k];
  const tags = [row.poc ? 'POC' : '', row.inVA ? 'value area' : '', row.inOB ? 'OB zone' : ''].filter(Boolean).join(' · ');
  let html = `<div class="row"><span class="k">row</span><span>₹${inr(row.pA)}–${inr(row.pB)}${tags ? ' · ' + tags : ''}</span></div>`;
  html += `<div class="row"><span class="k">volume</span><span>${row.vol > 0 ? `${obQty(row.vol)} · ${row.dens.toFixed(1)}× avg` : 'none traded'}</span></div>`;
  const known = (row.agB || 0) + (row.agS || 0);
  if (known > 0) {
    const bpc = 100 * row.agB / known;
    html += `<div class="row"><span class="k">buy/sell</span><span><span style="color:rgb(${SC[1]})">${obQty(row.agB)}</span> / <span style="color:rgb(${SC[-1]})">${obQty(row.agS)}</span> · ${bpc.toFixed(0)}% buy · Δ ${row.agB >= row.agS ? '+' : '−'}${obQty(row.agB - row.agS)}</span></div>`;
    html += `<div class="row"><span class="k">covered</span><span>${Math.min(100, 100 * known / (row.vol || known)).toFixed(0)}% of this row's volume has a side</span></div>`;
  } else html += `<div class="row"><span class="k">buy/sell</span><span style="color:var(--ink-3)">no live split for this row</span></div>`;
  if (!box) { box = document.createElement('div'); box.className = 'rowinfo'; i.appendChild(box); }
  if (box._k !== `${T.s.s}:${k}`) { box.innerHTML = html; box._k = `${T.s.s}:${k}`; i._boxH = i.offsetHeight || i._boxH; }
}
function placeInspector(e) {
  const i = $('#inspector');
  if (!i || !e || !i.classList.contains('on')) return;
  obTileRowInfo(e);
  const [x, y] = toStage(e);
  const W = i._boxW || i.offsetWidth || (i.classList.contains('wide') ? 420 : 330);
  const H = i._boxH || i.offsetHeight || 280;
  const M8 = 16;
  const GW = (G && G.W) || 1920;
  const Hd = (G && G.Hd) || 1080;

  // Smooth floating tooltip: directly follows cursor with compositor translate3d
  let px = x + 24;
  let py = y + 16;

  // Flip to the left if near the right edge
  if (px + W > GW - M8) {
    px = x - W - 24;
  }
  px = clamp(px, M8, GW - W - M8);

  // Flip above if near bottom
  if (py + H > Hd - M8) {
    py = y - H - 16;
  }
  py = clamp(py, M8, Hd - H - M8);

  const rx = Math.round(px);
  const ry = Math.round(py);
  const firstShow = !i._at;
  i._fixed = null;
  i._at = [x, y];
  i._atG = G;
  if (window.gsap) {
    if (firstShow) {
      gsap.set(i, { left: 0, top: 0, x: rx, y: ry, opacity: 0, scale: 0.97 });
      gsap.to(i, {
        opacity: 1,
        scale: 1,
        duration: 0.16,
        ease: 'power3.out',
        overwrite: 'auto',
        onComplete: () => { if (i.style) i.style.opacity = ''; },
      });
    } else {
      gsap.to(i, { x: rx, y: ry, scale: 1, duration: 0.12, ease: 'power3.out', overwrite: 'auto' });
    }
  } else {
    css(i, { left: 0, top: 0 });
    i.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(1)`;
    if (i.style) i.style.opacity = '';
  }
}
const _cardFlashTimers = new WeakMap();
let _toastTimer = null;
let _toastRemainingMs = 2800;
let _toastStartedAt = 0;
let _toastBound = false;
let _lastAnnouncedMsg = '';

function buildUpstoxTradeUrl(s) {
  if (s && s.et) {
    return `https://pro.upstox.com/chart?chartSegment=NSE_EQ&chartToken=${encodeURIComponent(String(s.et))}`;
  }
  if (s && s.isin) {
    return `https://upstox.com/stocks/stock/${encodeURIComponent(String(s.isin))}/`;
  }
  return 'https://pro.upstox.com/';
}

function flashCardAttr(cardEl, attr, durationMs = 1300) {
  if (!cardEl || !cardEl.setAttribute) return;
  const prev = _cardFlashTimers.get(cardEl);
  if (prev) clearTimeout(prev.t);
  cardEl.removeAttribute('data-copied');
  cardEl.removeAttribute('data-opened');
  cardEl.removeAttribute('data-copy-err');
  cardEl.setAttribute(attr, '1');
  const t = setTimeout(() => {
    cardEl.removeAttribute(attr);
    _cardFlashTimers.delete(cardEl);
  }, durationMs);
  _cardFlashTimers.set(cardEl, { t });
}

function announceAction(msg) {
  if (!msg) return;
  if ('ariaNotify' in document && typeof document.ariaNotify === 'function') {
    try { document.ariaNotify(msg); return; } catch {}
  }
  const live = document.getElementById('obActionAnnounce');
  if (!live) return;
  const text = msg === _lastAnnouncedMsg ? `${msg}\u00A0` : msg;
  _lastAnnouncedMsg = text;
  live.textContent = '';
  requestAnimationFrame(() => { live.textContent = text; });
}

function pauseToastTimer() {
  if (!_toastTimer) return;
  clearTimeout(_toastTimer);
  _toastTimer = null;
  _toastRemainingMs = Math.max(400, _toastRemainingMs - (Date.now() - _toastStartedAt));
}

function startToastTimer(ms) {
  clearTimeout(_toastTimer);
  _toastRemainingMs = ms;
  _toastStartedAt = Date.now();
  _toastTimer = setTimeout(hideActionToast, ms);
}

function hideActionToast() {
  clearTimeout(_toastTimer);
  _toastTimer = null;
  const toast = document.getElementById('obActionToast');
  if (!toast) return;
  if (typeof toast.hidePopover === 'function') {
    try {
      if (toast.matches(':popover-open')) toast.hidePopover();
    } catch {}
  }
  toast.classList.remove(':popover-open');
}

function ensureToastBound() {
  if (_toastBound) return null;
  const toast = document.getElementById('obActionToast');
  if (!toast) return null;
  _toastBound = true;
  if (toast.getAttribute('popover') !== 'manual') {
    toast.setAttribute('popover', 'manual');
  }
  toast.addEventListener('pointerenter', pauseToastTimer);
  toast.addEventListener('focusin', pauseToastTimer);
  const maybeResume = () => {
    if (!toast.matches(':hover') && !toast.contains(document.activeElement)) {
      startToastTimer(_toastRemainingMs || 1800);
    }
  };
  toast.addEventListener('pointerleave', maybeResume);
  toast.addEventListener('focusout', () => setTimeout(maybeResume, 0));
  const btn = toast.querySelector('.ob-toast-close');
  if (btn) btn.addEventListener('click', hideActionToast);
  return toast;
}

function showActionToast({ kind = 'copy', ico = '✓', msg = '', sub = '', durationMs = 2800 } = {}) {
  const toast = document.getElementById('obActionToast');
  if (!toast) return;
  ensureToastBound();
  toast.dataset.kind = kind;
  const icoEl = toast.querySelector('.ob-toast-ico');
  const msgEl = toast.querySelector('.ob-toast-msg');
  const subEl = toast.querySelector('.ob-toast-sub');
  if (icoEl) icoEl.textContent = ico;
  if (msgEl) msgEl.textContent = msg;
  if (subEl) subEl.textContent = sub;
  if (typeof toast.showPopover === 'function') {
    try {
      if (!toast.matches(':popover-open')) toast.showPopover();
    } catch {
      toast.classList.add(':popover-open');
    }
  } else {
    toast.classList.add(':popover-open');
  }
  if (!toast.matches(':hover') && !toast.contains(document.activeElement)) {
    startToastTimer(durationMs);
  } else {
    _toastRemainingMs = durationMs;
  }
  announceAction(sub ? `${msg}. ${sub}` : msg);
}

function legacyCopyText(text) {
  const active = document.activeElement;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  if (active && typeof active.focus === 'function' && document.contains(active)) {
    try { active.focus({ preventScroll: true }); } catch {}
  }
  return ok;
}

function handleCopyResult(ok, sym, cardEl) {
  if (ok) {
    flashCardAttr(cardEl, 'data-copied', 1300);
    showActionToast({
      kind: 'copy',
      ico: '✓',
      msg: `Copied ${sym}`,
      sub: 'Paste in broker · ⌘+Click opens Upstox',
    });
  } else {
    flashCardAttr(cardEl, 'data-copy-err', 1300);
    showActionToast({
      kind: 'error',
      ico: '!',
      msg: `Could not copy ${sym}`,
      sub: 'Clipboard permission denied',
      durationMs: 3600,
    });
  }
}

async function copyStockCode(sym, cardEl) {
  const code = String(sym || '').trim();
  if (!code) return;
  let ok = false;
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      ok = legacyCopyText(code);
    }
  } else {
    ok = legacyCopyText(code);
  }
  handleCopyResult(ok, code, cardEl);
}

function openUpstoxStockTab(s, cardEl) {
  if (!s || !s.s || s._anchor) return;
  const url = buildUpstoxTradeUrl(s);
  window.open(url, '_blank', 'noopener,noreferrer');
  flashCardAttr(cardEl, 'data-opened', 1400);
  showActionToast({
    kind: 'open',
    ico: '↗',
    msg: `Opening ${s.s} in Upstox`,
    sub: s.et ? 'Upstox Pro chart & order pad' : (s.isin ? 'Upstox stock page' : 'Upstox Pro'),
    durationMs: 2800,
  });
}

function obBrushHit(e, refHover) {
  const ref = FX.hover || refHover;
  const tEl = e.target && e.target.closest ? e.target.closest('[data-k]') : null;
  if (tEl && (tEl.classList.contains('tile') || tEl.classList.contains('ticket') || tEl.classList.contains('bridge'))) {
    const sym = tEl.dataset.k;
    return { kind: 'stock', sym, rev: ref && ref.sym === sym && ref.rev ? ref.rev : performance.now() };
  }
  if (tEl && tEl.classList.contains('anom')) { const sym = tEl.dataset.k || M.eventSym; return { kind: 'anomaly', sym, t0: (ref && ref.kind === 'anomaly' && ref.sym === sym && ref.t0) || performance.now() }; }
  const pz = e.target && e.target.closest ? e.target.closest('#crest .pulse') : null;
  if (pz) return obPulseHit(pz, e);
  const chip = e.target && e.target.closest ? e.target.closest('#chips .chip') : null;
  if (chip) return { kind: 'sector', sec: chip.dataset.sec };
  const [x, y] = toStage(e);
  // over the plume (09:15 → now) the lanes sit at their % on the price-like scale, not in rank rows:
  // pick the lane drawn nearest the pointer at this time, within a few px
  if (x >= 66 && x <= 590 && y >= G.T0 - 4 && y <= G.T1 + 4 && M.lanes && M.lanes.length && G._pctScale) {
    const c = clamp(Math.floor((x - 66) / (524 / 125)), 0, 124);
    let best = null, bd = 7;
    for (const s of M.lanes) {
      const p = s.pctPlume; if (!p) continue;
      const d = Math.abs(G.Q(p[3 * c + 3]) - y);
      if (d < bd) { bd = d; best = s; }
    }
    return best ? { kind: 'stock', sym: best.s } : null;
  }
  // the comb to the right of NOW is still one row per stock in rank order
  if (x >= 66 && x <= 696 && y >= G.T0 && y < G.T1 && M.lanes && M.lanes.length) {
    const lane = clamp(Math.floor((y - G.T0) / G.P), 0, M.lanes.length - 1);
    const s = M.lanes[lane];
    if (s) return { kind: 'stock', sym: s.s };
  }
  return null;
}

function obRestoreHoverAfterRender(prevHover) {
  const st = $('#stage');
  if (FX.pinned) return;
  if (FX.show || S.stacked || !FX.ptr) {
    FX.hover = null;
    applyBrush(null);
    return;
  }
  const p = FX.ptr;
  const t = obStageTargetAt(st, p);
  if (!t) {
    if (typeof document.elementFromPoint !== 'function' && prevHover) {
      const valid = prevHover.kind === 'stock' ? !!(M && M.bySym && M.bySym[prevHover.sym])
        : prevHover.kind === 'sector' ? !!(M && M.stocks && M.stocks.some(x => x.sec === prevHover.sec))
        : prevHover.kind === 'anomaly' ? !!(M && M.eventSym) : false;
      if (valid) {
        FX.hover = prevHover;
        applyBrush(prevHover, { clientX: p[0], clientY: p[1], target: st }, { preserveInspector: true, keepBrushClass: true });
        return;
      }
    }
    FX.hover = null;
    applyBrush(null);
    return;
  }
  const ev = { clientX: p[0], clientY: p[1], target: t };
  const h = obBrushHit(ev, prevHover);
  FX.hover = h;
  applyBrush(h, ev, { preserveInspector: true, keepBrushClass: !!h });
}

function bindInteractions() {
  const st = $('#stage'); if (st._bound) return; st._bound = true;
  const handleMove = e => {
    noteFxActivity();
    FX.lastMoveMs = performance.now();
    FX.lastMoveTarget = e.target;
    FX.ptr = [e.clientX, e.clientY]; if (FX.show) return;   // the build show plays untouched: the hover waits for its end
    setBrush(obBrushHit(e), e);
  };
  st.addEventListener('mousemove', e => {
    if (S.stacked) return;
    noteFxActivity();
    const now = performance.now();
    if (FX.lastMoveTarget === e.target && FX.lastMoveMs && now - FX.lastMoveMs < 16) {
      FX.pendingMove = { clientX: e.clientX, clientY: e.clientY, target: e.target };
      if (!FX.moveRaf) {
        FX.moveRaf = requestAnimationFrame(() => {
          FX.moveRaf = 0;
          const ev = FX.pendingMove; FX.pendingMove = null;
          if (ev) handleMove(ev);
        });
      }
      return;
    }
    FX.pendingMove = null;
    handleMove(e);
  });
  st.addEventListener('mouseleave', () => { FX.ptr = null; FX.pendingMove = null; FX.lastMoveTarget = null; setBrush(null); });
  st.addEventListener('click', e => {
    noteFxActivity();
    const card = e.target && e.target.closest ? e.target.closest('.ticket, .tile, .anom') : null;
    if (card) {
      const sym = card.dataset && card.dataset.k;
      const s = sym && M && M.bySym ? M.bySym[sym] : null;
      if (s && !s._anchor) {
        if (e.metaKey) {
          e.preventDefault();
          openUpstoxStockTab(s, card);
          return;
        }
        copyStockCode(s.s, card);
        if (FX.pinned) { FX.pinned = null; applyBrush(FX.hover, e); }
        return;
      }
    }
    if (FX.pinned) { FX.pinned = null; applyBrush(FX.hover, e); return; }
    if (FX.hover) FX.pinned = Object.assign({}, FX.hover);
  });
  window.addEventListener('keydown', e => {
    noteFxActivity();
    if (e.key === 'Escape') { FX.pinned = null; FX.hover = null; applyBrush(null); }
    if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !S.stacked) startShow();
  });
  window.addEventListener('blur', () => {
    FX.winBlurred = true;
    FX.running = false;
    syncFxIdleClass();
  });
  window.addEventListener('focus', () => {
    FX.winBlurred = false;
    noteFxActivity();
    syncFxIdleClass();
    if (!S.stacked) wakeFx(true);
    if (typeof PULSE !== 'undefined' && PULSE) obPulseWake(PULSE);
  });
  const br = $('#brand'); st.addEventListener('dblclick', e => { if (e.target.closest('#brand, #crest .pulse')) startShow(); });
  document.addEventListener('visibilitychange', () => {
    syncFxIdleClass();
    if (document.hidden) {
      FX.running = false;
    } else {
      noteFxActivity();
      if (!S.stacked) wakeFx(true);
      if (typeof PULSE !== 'undefined' && PULSE) obPulseWake(PULSE);
    }
  });
}

/* === mobile-stack.js === */
/* ================= stacked (phone / portrait) layout: the vertical pipeline =================
   The desktop's left → right funnel (market → flow → gate → contenders in tiers → six setups) read top → bottom
   (user request: the phone must carry everything the desktop has, as premium). Injected by tools/patch_terminal.py
   inside the page's main script, in place of the old stacked region; renderStack() stays the entry point that
   boot / go / rerender / onUpdate / lateFonts call.

   Page: #stack = #phNav (sticky station nav) + .phpage > #phBody (swapped whole on every rebuild) + #sheet + #phScrim
   + #phLoupe. A rebuild (new minute, width or theme change, late fonts) is built section by section into a hidden
   holder of the same width, then swapped in one task with the reader's place restored (role-keyed [data-anchor]).
   A height-only resize (URL bar, keyboard, status strip) never rebuilds (phKeep).

   HOOKS FOR THE MOTION LAYER (tools/terminal_phone_fx.js; everything below is static and complete without it):
   - PH.secs: the section registry, in page order. Each entry {key, station, el, kind, side, pick, vis, risen}:
     keys 'market', 'flow', 'branch:bull', 'bay:bull:1..3', 'branch:bear', 'bay:bear:1..3', 'event'.
     PH.intro[kind](sec) runs the first time a section comes into view (never again: S.risen keeps the key through
     rebuilds); the motion layer owns the trigger (its own observer, set up on every swap) and the intros.
     sec.vis is kept current (IntersectionObserver) for "animate only what is on screen".
   - PH.overUnder(ctx, now, F): drawn on the flow overlay after it is cleared, under the brush chain (particles,
     flashes); PH.hurry(): a tap during an intro asks it to finish quickly and sets PH.holdUntil (the tap waits).
   - PH.flow: the flow composite {el, fx, AX, padT, yO, Gp, cv:{walls, axis, plume, ladder, spine, over}, octx,
     X(x), Y(y) design → css px, lane(k) → css y, node:{beacon, now, gate}, cnt:{all, gate}, motes, nowline, nowglow}.
     PH.drawOverlay(now) redraws the brush chain on cv.over (the static chain; call it per frame for marching dashes).
   - PH.lens[1|-1]: the lens bands {el, cv, ctx, w, h, slitY, rimY, notch:{sym→x}, land:{sym→x}, draw(hiSet)}, all in
     lens space (x across the slit, y slit → rim); rot: lens space is turned a quarter (slit on the left, rim on the
     right: L.tf(ctx, k) sets it, bw × bh is the box).
   - PH.tiers: [{side, key, el, rows:[{el, h}], tiles:[T]}]; PH.tiles: every phone tile T (tile objects of buildTile,
     with T.el / T.cv / T.rd), PH.tileBy[sym].
   - PH.bays: [{side, pick, s, el, tile:T, bridge, ret, TK}] (TK.el = the card); PH.eventBay the same for the event.
   - PH.spine: {el, top, bottom, nodes:[{key, el, y, cnt}]} (y in #phBody px); nodes flare with class 'flare'.
   - PH.rail: {el, chips:[el]}; PH.crest: the PULSE object of the crest; PH.nav: the nav element.
   - PH.onSwap / PH.onSelect: arrays of callbacks; PH.holdUntil (performance.now ms): taps wait for an intro;
     PH.introBusy(): return true while an intro plays (a pending minute swap waits for it).
   - phFrame(fn) adds a per-frame callback to the one phone rAF loop (fn(now) → false to remove it).
   - Diagnostics: PH.buildMs (ms per build task, in order), PH.swapMs, PH.lastAnchor (the place kept by the last swap). */
const PH = {
  inited: false, gen: 0, cw: 0, theme: '', wide: false, side: false, navH: 44,
  root: null, page: null, nav: null, body: null, sheet: null, scrim: null, loupe: null,
  secs: [], flow: null, lens: {}, tiers: [], tiles: [], tileBy: {}, bays: [], eventBay: null, spine: null, rail: null, crest: null,
  sel: null, sh: { open: false, kind: '', sym: '', sec: '', detent: 'half', list: null, i: -1, filter: 'all', fside: 0, q: '' },
  obs: [], finger: false, lastScroll: 0, holdUntil: 0, frames: new Set(), looping: false,
  intro: { market() { }, flow() { }, branch() { }, bay() { }, event() { } },
  introBusy: () => false, hurry: null, overUnder: null, onSwap: [], onSelect: []
};
const PH_TRI = { 1: '<svg class="tri" viewBox="0 0 8 8" aria-hidden="true"><path d="M4 1.2l3.2 5.4H.8z"/></svg>', '-1': '<svg class="tri" viewBox="0 0 8 8" aria-hidden="true"><path d="M4 6.8L.8 1.4h6.4z"/></svg>' };
const PH_REACTOR = `<div class="halo"></div><svg width="40" height="40" viewBox="0 0 40 40"><g class="r1"><circle cx="20" cy="20" r="11" fill="none" stroke="rgba(232,241,255,.75)" stroke-width="1.2" stroke-dasharray="3 3"/></g><g class="r2"><circle cx="20" cy="20" r="17" fill="none" stroke="rgba(169,184,255,.55)" stroke-width="1" stroke-dasharray="6 4"/></g></svg><div class="core"></div>`;
const phEsc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const phSd = side => side > 0 ? 'bull' : 'bear';
const phYield = () => new Promise(r => setTimeout(r, 0));
function phStatus(s) {
  if (s.event) return { t: 'EVENT RISK', c: 'ev' };
  if (s.pick) return { t: (s.side > 0 ? 'BULLISH' : 'BEARISH') + ' #' + s.pick, c: s.side > 0 ? 'up' : 'dn', pk: 1 };
  if (s.sel) return { t: 'CONTENDER #' + s.rank, c: s.side > 0 ? 'up' : 'dn' };
  return { t: 'HERD', c: 'hd' };
}
function phSideVars(e, side, ev) {
  e.style.setProperty('--sc', ev ? '255,176,32' : SC[side]); e.style.setProperty('--hi', ev ? '255,176,32' : SCHI[side]); e.style.setProperty('--hot', ev ? '255,176,32' : SCHOT[side]);
  return e;
}

/* ---------------- geometry for a content width W ---------------- */
// a short frame (landscape phone): the row variant from 600 wide and a plume capped so the flow and its header fit one
// screen under the nav. Under the nav: a 6 px gap, the strip's tabs 40, the header 34, then the composite,
// H = 20 + (T1 - T0 + 12) * fx + 30 (+ 14 when the bearish caption takes its own row); HdP = plume / fx + 152 and
// layout puts T1 - T0 at HdP - 108, so H = 50 + plume + 56 * fx (+ 14) and the plume gets
// innerHeight - navH - 144 - 56 * fx.
function phShort(W) { return window.innerHeight <= 500 && W >= 600; }
function phGeo(W) {
  const short = phShort(W), wide = W >= 700 || short, AX = 48, fx = (W - AX) / 636;   // design x 66..702 → css AX..W (the axis column is AX wide)
  const plumeH = short ? Math.max(150, Math.min(0.6 * W, window.innerHeight - (PH.navH || 40) - 144 - 56 * fx)) : wide ? 0.6 * W : 1.05 * W;   // the plume area, css px
  return {
    W, wide, short, AX, fx, HdP: Math.round(plumeH / fx) + 152, crestH: wide ? 120 : 100, secCols: wide ? 5 : W < 360 ? 2 : 3,
    tier: { c4: { n: wide ? 8 : 4, base: 64 }, c3: { n: wide ? 5 : 3, base: 84 }, c2: { n: wide ? 4 : 2, base: 100 } },
    gap: 6, lensH: wide ? 84 : 72, stripH: 72
  };
}
function phContentW() { return Math.max(240, (PH.page ? PH.page.clientWidth : window.innerWidth) - 38); }

/* ---------------- persistent shell: nav, page, sheet, scrim, loupe; one set of listeners ---------------- */
function phInit() {
  if (PH.inited) return;
  PH.inited = true;
  const root = PH.root = $('#stack'); root.innerHTML = '';
  root.setAttribute('aria-label', 'Order Block terminal');
  const nav = PH.nav = el('nav', 'phnav', root); nav.id = 'phNav'; nav.setAttribute('aria-label', 'Stations');
  nav.innerHTML = `<div class="phnavin">
    <button class="phn" data-act="nav" data-to="market" aria-label="Market"><span class="c">MARKET</span><span class="bd"><i class="b"></i><i class="r"></i></span></button>
    <button class="phn" data-act="nav" data-to="flow" aria-label="Flow"><span class="c">FLOW</span><b class="n" data-n="all">·</b></button>
    <button class="phn up" data-act="nav" data-to="bull" aria-label="Bullish contenders"><span class="c">${PH_TRI[1]}TOP</span><b class="n" data-n="bull">·</b></button>
    <button class="phn dn" data-act="nav" data-to="bear" aria-label="Bearish contenders"><span class="c">${PH_TRI[-1]}TOP</span><b class="n" data-n="bear">·</b></button>
    <button class="phn find" data-act="find" aria-label="Find a stock"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.6" cy="8.6" r="5.6"/><path d="M12.8 12.8L17 17"/></svg></button>
  </div><div class="phprog"><i></i></div>`;
  PH.page = el('div', 'phpage', root);
  const sheet = PH.sheet = el('div', 'sheet phsheet', root); sheet.id = 'sheet';
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-hidden', 'true'); sheet.setAttribute('aria-label', 'Details');
  PH.scrim = el('div', 'phscrim', root); PH.scrim.id = 'phScrim';
  PH.loupe = el('div', 'phloupe', root); PH.loupe.id = 'phLoupe';
  phRouterBind(root);
  phSheetBind(sheet);
  window.addEventListener('scroll', phOnScrollEv, { passive: true });
  window.addEventListener('resize', phOnResize);
  window.addEventListener('keydown', phOnKey);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) phLoopKick(); });
}

/* ---------------- entry point: build (hidden, chunked, generation-guarded) then swap ---------------- */
function renderStack() {
  phInit();
  // a desktop build show cut short by a stage → phone switch is settled, or FX.show would hold every minute update
  if (FX.show) { try { if (typeof settleShow === 'function') settleShow(); } catch (e) { } FX.show = false; }
  FX.ptr = null;
  FX.running = false;                                   // the desktop FX loop never runs under the phone
  S.s = 1; S.dpr = Math.min(2, window.devicePixelRatio || 1); S.k = S.dpr; S.tx = 1; S.tier3 = true;
  document.documentElement.style.setProperty('--tx', 1);
  PH.risen = S.risen || (S.risen = new Set());
  phSideMode();
  const gen = ++PH.gen;
  phBuild(gen).catch(e => console.warn('phone build failed', e));
}
async function phBuild(gen) {
  const W = phContentW(), geo = phGeo(W), m = M;
  const B = { gen, M: m, W, geo, wide: geo.wide, secs: [], tiers: [], tiles: [], tileBy: {}, bays: [], lens: {}, eventBay: null };
  const holder = el('div', 'phnext'); PH.page.appendChild(holder);
  const body = B.body = el('div', 'phbody' + (geo.wide ? ' wide' : '') + (geo.wide && W < 700 ? ' r3' : ''), holder);   // each body carries its own variant
  const steps = [phBuildMarket, b => phBuildFlow(b, 0), b => phBuildFlow(b, 1), b => phBuildFlow(b, 2), b => phBuildBranch(b, 1), b => phBuildBays(b, 1), b => phBuildBranch(b, -1), b => { phBuildBays(b, -1); phBuildEvent(b); }, phBuildStrip, phBuildFoot];
  B.ms = [];
  for (const step of steps) {
    if (gen !== PH.gen || m !== M || !S.stacked) { phZero(holder); holder.remove(); return; }   // !S.stacked: the frame went to the desktop stage
    const t0 = performance.now(); step(B); B.ms.push(Math.round(performance.now() - t0));   // PH.buildMs: one task per section
    await phYield();
  }
  if (gen !== PH.gen || m !== M || !S.stacked) { phZero(holder); holder.remove(); return; }
  B.cw = W; B.theme = document.documentElement.getAttribute('data-theme') || 'dark';
  phSwap(B, holder);
}
/* the swap waits while a finger is down, while the page scrolls (idle ≥150 ms) and while an intro plays */
function phSwap(B, holder) {
  if (B.gen !== PH.gen || !S.stacked) { phZero(holder); holder.remove(); return; }   // never takes G / PULSE from the desktop stage
  if (PH.body) {
    const busy = PH.introBusy && PH.introBusy();
    if (PH.finger || performance.now() - PH.lastScroll < 150 || busy) { setTimeout(() => phSwap(B, holder), busy ? 300 : 160); return; }
  }
  const first = !PH.body, tSwap = performance.now();
  const a = first ? phAnchorStored() : B.cw !== PH.cw && PH.idleA && PH.idleA.cw === PH.cw ? PH.idleA.a : phAnchorCapture();
  const shTop = PH.sh.open ? phSheetScrollTop() : 0;
  const old = PH.body;
  if (old) { old.replaceWith(B.body); phZero(old); } else PH.page.insertBefore(B.body, holder);
  holder.remove();
  PH.obs.forEach(o => o.disconnect()); PH.obs = [];
  PH.body = B.body; PH.cw = B.cw; PH.theme = B.theme; PH.wide = B.wide; PH.short = B.geo.short;
  PH.secs = B.secs; PH.flow = B.flow; PH.lens = B.lens; PH.tiers = B.tiers; PH.tiles = B.tiles; PH.tileBy = B.tileBy;
  PH.bays = B.bays; PH.eventBay = B.eventBay; PH.rail = B.rail; PH.buildMs = B.ms;
  G = PH.flow ? PH.flow.Gp : G;                          // threadPts / shimmer helpers read G: the phone's own layout
  PH.spine = null;                                       // the old body's nodes: phSpineLayout places the new ones
  phStripInit(B);                                        // the page the reader was on, at once
  phCrest(B);                                            // PULSE is one global: the crest is built in its visible box, last
  phSpineLayout();
  phAnchorRestore(a); PH.lastAnchor = a;
  phObserve();
  phNavCounts();
  if (PH.sel && !phSelValid(PH.sel)) PH.sel = null;
  phApplySel();
  if (PH.sh.open) phSheetRender(true, shTop);
  phOnScroll();
  PH.onSwap.forEach(f => { try { f(B); } catch (e) { console.warn(e); } });
  PH.swapMs = Math.round(performance.now() - tSwap);
}
function phZero(root) { root.querySelectorAll('canvas').forEach(c => { c.width = 0; c.height = 0; }); }
/* resize filter: a height-only resize (URL bar, keyboard, status strip) or the same theme again keeps the page */
function phKeep() {
  if (!PH.body || !PH.page) return false;
  const th = document.documentElement.getAttribute('data-theme') || 'dark';
  const W = phContentW();
  return W === PH.cw && th === PH.theme && phShort(W) === !!PH.short;   // a rotation into / out of a short frame rebuilds
}
function phOnResize() {
  if (!S.stacked || !PH.body) return;
  phSideMode();
  if (PH.sh.open) phDetent(PH.sh.detent, false);
  phObserveNav();
  phOnScroll();
}
function phSideMode() {
  const side = !!(window.matchMedia && window.matchMedia('(max-height: 500px)').matches) || phContentW() >= 700;
  PH.side = side; if (PH.root) PH.root.classList.toggle('phside', side);
  PH.navH = PH.nav ? PH.nav.offsetHeight || 44 : 44;
}

/* ---------------- anchors: role keys, never symbols ---------------- */
function phNavBottom() { return PH.nav ? PH.nav.getBoundingClientRect().bottom : 0; }
function phAnchorCapture() {
  if (!PH.body) return null;
  if (window.scrollY < 2) return { top: true };
  const nb = phNavBottom(), list = [...PH.body.querySelectorAll('[data-anchor]')].filter(e => !phOffPage(e));   // not in a strip page off screen
  const rec = (e, r) => { const st = e.closest('[data-station]'); return { key: e.dataset.anchor, off: r.top - nb, frac: r.top < nb ? (nb - r.top) / Math.max(1, r.height) : 0, st: st && st.dataset.station }; };
  for (let i = 0; i < list.length; i++) {
    const r = list[i].getBoundingClientRect(); if (r.bottom <= nb + 1) continue;
    // only a sliver of this one is left under the nav: the reader is on the next one (when it starts in the upper half)
    if (r.top < nb && r.bottom - nb < Math.min(90, r.height * 0.25) && list[i + 1]) {
      const r2 = list[i + 1].getBoundingClientRect(); if (r2.top - nb < window.innerHeight * 0.5) return rec(list[i + 1], r2);
    }
    return rec(list[i], r);
  }
  return null;
}
function phAnchorRestore(a) {
  if (!a) return;
  if (a.top) { if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' }); return; }
  const e = PH.body.querySelector(`[data-anchor="${a.key}"]`) || (a.st && PH.body.querySelector(`[data-station="${a.st}"]`));
  if (!e) return;
  phStripShow(e);
  // the same element at the same place: by the fraction scrolled past when it started above the nav (its height may
  // differ in the new layout, e.g. after a rotation), else by its offset under the nav
  const r = e.getBoundingClientRect(), same = e.dataset.anchor === a.key;
  const want = !same ? 0 : a.frac > 0 ? -a.frac * r.height : a.off;
  const dy = r.top - phNavBottom() - want;
  if (Math.abs(dy) > 0.5) window.scrollTo({ top: Math.max(0, window.scrollY + dy), behavior: 'instant' });
}
const PH_AKEY = 'ob.ph.anchor';
function phDay() { return (obMeta().generated_at_ist || '').slice(0, 10); }
/* the idle anchor: the place captured when scrolling settles under the current layout. A width / orientation rebuild
   restores it (the old body at the new width, and the browser's scroll clamp, would place the reader wrong) */
function phAnchorSave() {
  if (!PH.body || phContentW() !== PH.cw) return;       // the layout on screen is stale (mid rotation): keep the last good place
  const a = phAnchorCapture(); if (!a) return;
  PH.idleA = { a, cw: PH.cw };
  try { sessionStorage.setItem(PH_AKEY, JSON.stringify(Object.assign({ day: phDay() }, a))); } catch (e) { }
}
function phAnchorStored() {
  try { const a = JSON.parse(sessionStorage.getItem(PH_AKEY) || 'null'); if (a && a.day === phDay()) return a; } catch (e) { }
  return null;
}

/* ---------------- section scaffolding ---------------- */
function phSection(B, station, kind, key, extra) {
  const sec = el('section', 'phsec', B.body); sec.dataset.station = station;
  const rec = Object.assign({ key, station, el: sec, kind, vis: false, risen: false }, extra || {});
  B.secs.push(rec);
  return rec;
}
function phHead(parent, anchor, html, cls) {
  const h = el('header', 'phhd' + (cls ? ' ' + cls : ''), parent, html); h.dataset.anchor = anchor; return h;
}
function phCntBtn(parent, n, act, extra, cls) {
  const b = el('button', 'cnt phcnt' + (cls ? ' ' + cls : ''), parent, `<b>${n}</b>`);
  b.dataset.act = act; b.type = 'button'; if (extra) Object.assign(b.dataset, extra);
  return b;
}

/* ---------------- MARKET: crest (built after the swap), the six setups at a glance, sectors ---------------- */
function phBuildMarket(B) {
  const m = B.M, rec = phSection(B, 'market', 'market', 'market');
  phHead(rec.el, 'hd:market', `<b>MARKET</b><span>${m.lanes.length} STOCKS · AS OF ${obEndLabel()}</span>`);
  const crest = el('div', 'phcrest pulse', rec.el); crest.dataset.anchor = 'market';
  css(crest, { height: B.geo.crestH }); B.crestBox = crest;
  // the six setups at a glance (the desktop shows the six tickets on its first screen)
  const picks = [[1, m.buyPicks || []], [-1, m.sellPicks || []]], nPick = picks[0][1].length + picks[1][1].length;
  const rail = el('div', 'phrail', rec.el); rail.dataset.anchor = 'rail';
  const hd = el('div', 'phrailhd', rail);
  el('div', 'reactor phreact', hd, PH_REACTOR);
  phCntBtn(hd, nPick, 'list', { filter: 'setups' }, 'c6');
  el('span', 'k', hd, 'SETUPS');
  if (B.W >= 340) el('span', 'sub', hd, 'TAP TO JUMP · HOLD FOR DETAILS');
  const grid = el('div', 'phrailg', rail), chips = [];
  picks.forEach(([side, list]) => list.forEach(s => {
    const c = phSideVars(el('button', 'phpick ' + (side > 0 ? 'up' : 'dn'), grid), side);
    c.type = 'button'; c.dataset.k = s.s; c.dataset.act = 'pick'; c.dataset.bay = `bay:${phSd(side)}:${s.pick}`;
    c.setAttribute('aria-label', `${side > 0 ? 'Bullish' : 'Bearish'} setup ${s.pick}: ${s.s} ${pctStr(s.c)}`);
    c.innerHTML = `<span class="mg">${monogram(s)}</span><span class="tw"><b class="tk">${s.s}</b><span class="ln"><span class="pc">${pctStr(s.c)}</span><span class="rk">#${s.pick}</span></span></span>`;
    chips.push(c);
  }));
  B.rail = { el: rail, chips };
  // sectors, sorted by change
  const secs = (m.D.sectors || []).filter(x => x.n > 0).slice().sort((a, b) => b.chg - a.chg);
  const sw = el('div', 'phsecs', rec.el); sw.dataset.anchor = 'sectors';
  el('div', 'phsub', sw, `<b>SECTORS</b><span>${secs.length}</span>`);
  const g = el('div', 'schips', sw); g.style.gridTemplateColumns = `repeat(${B.geo.secCols},minmax(0,1fr))`;
  secs.forEach(x => {
    let strip = ''; for (let i = 0; i < x.n; i++) strip += `<i style="background:${i < x.adv ? 'rgba(30,158,110,.9)' : 'rgba(194,58,82,.75)'}"></i>`;
    const c = el('button', 'chip ' + (x.chg > 0 ? 'up' : 'dn'), g, `<div class="r1"><span class="cap">${phEsc(x.sec)}</span><span class="v" style="color:${x.chg > 0 ? 'rgba(124,255,196,.8)' : 'rgba(255,154,168,.8)'}">${pctStr(x.chg)}</span></div><div class="strip">${strip}</div>`);
    c.type = 'button'; c.dataset.sec = x.sec; c.setAttribute('aria-label', `${x.sec} ${pctStr(x.chg)}, ${x.adv} of ${x.n} up`);
  });
  B.secChips = g;
}
/* one type size for every chip label (buildChips' rule): tracking first, then size; the value never shrinks */
function phFitChips(g) {
  const chips = [...g.querySelectorAll('.chip')], caps = chips.map(c => c.querySelector('.cap'));
  const ok = () => chips.every(c => { const r = c.querySelector('.r1'); return r.scrollWidth <= r.clientWidth + 0.5; });
  if (ok()) return;
  caps.forEach(c => c.style.letterSpacing = '.03em'); if (ok()) return;
  let fs = parseFloat(getComputedStyle(caps[0]).fontSize), n = 12;
  while (!ok() && fs > 9 && n--) { fs -= 0.5; caps.forEach(c => c.style.fontSize = fs + 'px'); }
}
function phCrest(B) {
  const box = B.crestBox; if (!box) return;
  // the crest's scale-end labels are drawn at 8.5·tx: tx lifts them to 10 px on the phone
  PH.crest = obPulse(box, B.M, B.W, B.geo.crestH, S.dpr, true, 10 / 8.5);
  phFitChips(B.secChips);
  phFitRail(B.rail);
}
/* the six setup chips: one ticker size for all six (the longest sets it), never under 11 px */
function phFitRail(R) {
  if (!R || !R.chips.length) return;
  const tks = R.chips.map(c => c.querySelector('.tk')), over = () => tks.some(t => t.scrollWidth > t.clientWidth + 0.5);
  let fs = 15, n = 12; tks.forEach(t => { t.style.fontSize = ''; t.style.letterSpacing = ''; });
  while (over() && fs > 10 && n--) { fs -= 0.5; tks.forEach(t => t.style.fontSize = fs + 'px'); }
  if (over()) tks.forEach(t => t.style.letterSpacing = '-.02em');
}

/* ---------------- FLOW: the desktop's left third, drawn by the desktop functions at a phone layout ----------------
   Three tasks (the plume is the heaviest draw on the page): 0 = section, walls and thermometer, 1 = plume, 2 = ladder,
   the zero split, NOW, nodes, labels, gate windows and the overlay */
function phBuildFlow(B, phase) {
  const m = B.M, geo = B.geo, fx = geo.fx, AX = geo.AX, W = B.W;
  const draw = f => { const kSave = S.k; S.k = fx * S.dpr; S.noText = true; try { return f(); } finally { S.k = kSave; S.noText = false; } };
  if (phase === 0) {
    const rec = phSection(B, 'flow', 'flow', 'flow');
    const hd = phHead(rec.el, 'hd:flow', `<b>FLOW</b><span>${fmtMin(obOpenMin())} → ${obEndLabel()}</span><em class="phhint">HOLD TO SCRUB</em>`);
    // replay the build show (the desktop's R / double-click): every section plays its intro again
    const rp = el('button', 'phreplay', hd, '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 8.4a5.2 5.2 0 1 1-1.6-4.1"/><path d="M11.9 1.6v3h-3"/></svg>');
    rp.type = 'button'; rp.dataset.act = 'replay'; rp.setAttribute('aria-label', 'Replay the build'); rp.title = 'Replay';
    const Gp = warpQ(layout(geo.HdP, m), m), padT = 20, yO = Gp.T0 - 12;
    const box = el('div', 'phflow', rec.el); box.dataset.anchor = 'flow';
    const wrap = el('div', 'phfw', box);
    B.fl = { rec, hd, Gp, padT, yO, box, wrap };
    B.fl.cvW = draw(() => drawWalls(m, Gp, wrap));     // the walls breathe on their own canvas, under the plume
    B.fl.cvA = draw(() => drawAxis(m, Gp, wrap));
    return;
  }
  if (phase === 1) { const f = B.fl; f.cvP = draw(() => drawPlume(m, f.Gp, f.wrap)); return; }
  const { rec, hd, Gp, padT, yO, box, wrap } = B.fl;
  const X = x => AX + (x - 66) * fx, Y = y => padT + (y - yO) * fx;
  // the bearish window's caption shares the hour row unless it would touch the bold end label
  const nR0 = obWinN(-1), capRow2 = X(696) - (obMeasure(`700 10px ${FONT_UI}`, 'TOP ' + nR0) + 14) < X(588) + 6;
  const H = Math.ceil(Y(Gp.T1) + 30 + (capRow2 ? 14 : 0));
  css(box, { height: H });
  const cvW = B.fl.cvW, cvA = B.fl.cvA, cvP = B.fl.cvP, cvL = draw(() => drawLadder(m, Gp, wrap));
  [cvW, cvA, cvP, cvL].forEach(cv => { cv.removeAttribute('id'); css(cv, { left: X(cv._x), top: Y(cv._y), width: cv._w * fx, height: cv._h * fx }); });
  cvW.classList.add('phwalls'); cvP.classList.add('phplume'); cvL.classList.add('phladder'); cvA.classList.add('phthermo');
  css(cvA, { left: 10 - 32 * fx });          // the thermometer hugs the left edge; the labels get the column
  // the desktop spine's own stretch: along the zero split from the origin beacon through NOW to the gate
  const yT = Y(Gp.yT), sp = localCanvas(box, W, 24, S.dpr, 'phzs dimmable'); css(sp.cv, { position: 'absolute', left: 0, top: yT - 12 });
  { const x = sp.ctx, a = X(66), b = X(590), c = X(690), y = 12;
    x.lineCap = 'round';
    x.save(); x.shadowColor = 'rgba(169,184,255,1)'; x.shadowBlur = 5 * S.dpr; x.strokeStyle = 'rgba(169,184,255,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, y); x.lineTo(c, y); x.stroke(); x.restore();
    x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.moveTo(a, y); x.lineTo(b, y); x.stroke();
    x.lineWidth = 1.5; x.beginPath(); x.moveTo(b, y); x.lineTo(c, y); x.stroke(); }
  const ov = localCanvas(box, W + 10, H, S.dpr, 'phov'); css(ov.cv, { position: 'absolute', left: 0, top: 0 });   // +10: the gate ring and glows near the right edge are never cut
  // NOW line + glow at the plume's right edge; origin beacon; NOW and gate nodes on the zero split
  const nowX = X(590);
  const glow = el('div', 'nowglow phnowglow', box); css(glow, { left: nowX + 0.5, top: Y(Gp.T0 - 8), height: (Gp.T1 - Gp.T0 + 8) * fx });
  const now = el('div', 'nowline phnow', box); css(now, { left: nowX, top: Y(Gp.T0 - 8), height: (Gp.T1 - Gp.T0 + 8) * fx });
  const node = (x, d, cls) => { const n = el('div', 'node ' + cls, box); css(n, { left: x, top: yT, width: d, height: d }); return n; };
  const beacon = node(X(66), 6, 'beacon'); el('div', 'ring', beacon);
  const nNow = node(nowX, 8 / Math.SQRT2 * 1.1, 'dia st'), nGate = node(X(690), 8, 'st');
  // the station counts as the desktop prints them: all stocks at NOW, the contenders at the gate (captions: their
  // buttons are the spine's own badges, so a finger on the lanes around them always opens the lane)
  const nAll = m.lanes.length, nSel = m.selected.length;
  const cAll = el('div', 'cnt phcap c209', box, `<b>${nAll}</b>`); css(cAll, { right: W - (nowX - 3), bottom: H - (yT - 3) });
  const cGate = el('div', 'cnt phcap c40', box, `<b>${nSel}</b>`); css(cGate, { right: W - (X(690) - 5), bottom: H - (yT - 3) });
  // % axis: the desktop's values at their true (warped) y, collision-dodged, leaders back to the true y
  const K = Gp.knots, vMax = K[0][0], vMin = K[K.length - 1][0];
  const items = [5, 3, 2, 1, 0.5, 0.2, 0, -0.2, -0.5, -0.75, -1, -1.25, -1.5, -2, -3]
    .filter(v => v === 0 || (v <= vMax + 1e-9 && v >= vMin - 1e-9))
    .map(v => ({ v, ty: Y(Gp.Q(v)), y: Y(Gp.Q(v)), t: v === 0 ? '0' : (v > 0 ? '+' : MINUS) + String(Math.abs(v)) }));
  const gap = 12.5;
  for (let it = 0; it < 60; it++) for (let i = 1; i < items.length; i++) { const d = items[i].y - items[i - 1].y; if (d < gap) { const p = (gap - d) / 2; items[i - 1].y -= p; items[i].y += p; } }
  items.forEach(o => o.y = clamp(o.y, Y(Gp.T0) - 2, Y(Gp.T1) + 2));
  const ax = el('div', 'phaxis', box); css(ax, { width: AX, height: H });
  let lp = '';
  items.forEach(o => {
    const l = el('span', 'lb' + (o.v === 0 ? ' z' : Math.abs(o.v) === 0.2 ? ' mi' : ''), ax, o.t); css(l, { top: o.y - 6, right: 6 });
    lp += `M${AX - 5} ${o.y.toFixed(1)}H${AX - 3.5}L${AX} ${o.ty.toFixed(1)}`;
  });
  ax.insertAdjacentHTML('beforeend', `<svg width="${AX}" height="${H}" aria-hidden="true"><path d="${lp}"/></svg>`);
  // hour axis under the plume: every hour that fits, the first label and the bold end label always
  const labs = obAxisLabels().map(([t, s], i) => ({ x: X(66 + t / NT * 524), s, al: i ? 'c' : 'l', pr: i ? 2 : 1 }));
  labs.push({ x: X(588), s: obEndLabel(), al: 'r', pr: 0, now: true });
  const cwid = 6.05, placed = [], ha = el('div', 'phhours', box); css(ha, { top: Y(Gp.T1) + 9 });
  labs.slice().sort((a, b) => a.pr - b.pr).forEach(o => {
    const w = o.s.length * cwid, x0 = o.al === 'l' ? o.x : o.al === 'r' ? o.x - w : o.x - w / 2;
    if (placed.some(p => x0 < p[1] + 6 && x0 + w > p[0] - 6)) return;
    placed.push([x0, x0 + w]);
    const l = el('span', o.now ? 'now' : '', ha, o.s); css(l, { left: x0, width: w });
    const tk = el('i', '', ha); css(tk, { left: Math.round(o.al === 'r' ? o.x - 1 : o.x) });
  });
  // the event stock is labelled at the end of its real lane (it used to sit under a scripted 11:21 streak)
  const pb = m.bySym && m.bySym[m.eventSym];
  const pg = pb && pb.event ? obEventGeo(pb, Gp.Q) : null;
  if (pg) { const c = el('span', 'phcrash', box, '⊘ ' + MINUS + Math.abs(pb.c).toFixed(2)); css(c, { right: W - X(586), bottom: H - Y(pg.endY - 2) }); }
  // the two gate windows: captions and floating motes
  const nB = obWinN(1), nR = obWinN(-1);
  const capU = el('span', 'phwin up', box, `${PH_TRI[1]}TOP ${nB}`); css(capU, { right: W - X(696), bottom: H - (Y(Gp.T0) - 9) });
  const capD = el('span', 'phwin dn', box, `${PH_TRI[-1]}TOP ${nR}`); css(capD, { right: W - X(696), top: Y(Gp.T1) + 9 });
  if (capRow2) css(capD, { top: Y(Gp.T1) + 25 });          // narrow: its own row under the hours
  const motes = [[Gp.T0, Gp.T0 + nB * Gp.P, 1], [Gp.T1 - nR * Gp.P, Gp.T1, -1]].map(([y0, y1, side]) => {
    const w = el('div', 'gwin', box), hh = (y1 - y0) * fx, ww = 96 * fx; css(w, { left: X(593), top: Y(y0), width: ww, height: hh });
    const r = rng('gate', String(side));
    for (let i = 0; i < 9; i++) {
      const mo = el('i', 'gmote', w), x = (6 + r() * 66) * fx, y = 3 + r() * Math.max(0, hh - 6), d = 8 + r() * 7;
      css(mo, { left: x, top: y });
      mo.style.setProperty('--mc', SCHOT[side]); mo.style.setProperty('--dx', ((16 + r() * 22) * fx).toFixed(1) + 'px');
      mo.style.setProperty('--dy', ((r() - .5) * 8 * fx).toFixed(1) + 'px'); mo.style.setProperty('--md', d.toFixed(1) + 's');
      mo.style.setProperty('--mdl', (-r() * d).toFixed(2) + 's'); mo.style.setProperty('--mo', (0.45 + r() * 0.45).toFixed(2));
    }
    return w;
  });
  B.flow = {
    el: box, head: hd, fx, AX, padT, yO, Gp, W, H, X, Y, lane: k => Y(Gp.laneY(k)),
    cv: { walls: cvW, axis: cvA, plume: cvP, ladder: cvL, spine: sp.cv, over: ov.cv }, octx: ov.ctx,
    node: { beacon, now: nNow, gate: nGate }, cnt: { all: cAll, gate: cGate }, motes, nowline: now, nowglow: glow
  };
  rec.flow = B.flow;
}

/* ---------------- a branch: lens band + tiers c4 → c3 → c2 inside echo brackets ---------------- */
function phBuildBranch(B, side) {
  const m = B.M, geo = B.geo, W = B.W, sd = phSd(side), mos = m.mos[sd];
  const rec = phSection(B, sd, 'branch', 'branch:' + sd, { side });
  phSideVars(rec.el, side);
  const nCont = m.selected.filter(s => s.side === side).length;
  phHead(rec.el, 'hd:' + sd, `<b>${PH_TRI[side]}${side > 0 ? 'BULLISH' : 'BEARISH'}</b><span>${nCont} CONTENDERS</span>`, side > 0 ? 'up' : 'dn');
  // the band turned a quarter, like the strip it sits in: the gate's slit upright on the left, fanning right to the
  // rim that faces the ranks page; tall enough for one notch per contender
  const nAll = m.selected.filter(s => s.side === side).length, lensBH = geo.short ? 176 : clamp(nAll * 13 + 40, 200, 300);
  const lensBox = el('div', 'phlens rot', rec.el); lensBox.dataset.anchor = 'lens:' + sd; css(lensBox, { height: lensBH });
  const tiersEl = el('div', 'phtiers', rec.el);
  const land = {};
  const all = m.selected.filter(s => s.side === side && !s.event);
  const cMax = Math.max(0.01, ...all.map(s => Math.abs(s.c)));
  ['c4', 'c3', 'c2'].forEach(key => {
    const list = mos[key]; if (!list.length) return;
    const t = geo.tier[key], n = t.n, gap = geo.gap, Wc = Math.floor((W - (n - 1) * gap) / n);
    const ranks = list.map(s => s.rank);
    const tier = el('div', 'phtier', tiersEl); tier.dataset.anchor = `tier:${sd}:${key}`;
    el('div', 'phthd', tier, `<span class="k">RANK ${String(Math.min(...ranks)).padStart(2, '0')}–${String(Math.max(...ranks)).padStart(2, '0')}</span><span class="n">${list.length}</span>`);
    const tb = el('div', 'phtb', tier);
    ['tl', 'tr', 'bl', 'br'].forEach(c => el('i', 'phecho ' + c, tb));
    const Ts = [], rows = [];
    for (let i = 0; i < list.length; i += n) {
      const row = list.slice(i, i + n), mean = row.reduce((a, s) => a + Math.abs(s.c), 0) / row.length;
      const h = Math.round(t.base * (0.8 + 0.4 * mean / cMax));
      const rw = el('div', 'phrow', tb); rw.style.gridTemplateColumns = `repeat(${row.length},${Wc}px)`;
      const off = (W - (row.length * Wc + (row.length - 1) * gap)) / 2;
      row.forEach((s, j) => {
        const cell = el('div', 'phcell', rw);
        const T = { s, key, w: Wc, h, side, pick: 0, row: rows.length, col: j, cx: off + j * (Wc + gap) + Wc / 2 };
        buildTile(m, T, cell, 'stack', true);
        Ts.push(T); land[s.s] = T.cx;
      });
      rows.push({ el: rw, h });
    }
    // one ticker size per tier (the longest symbol sets it), then one layout read and one paint per tile
    const fs = Math.min(...Ts.filter(T => T.tkFit).map(T => T.tkFit.fs));
    if (isFinite(fs)) Ts.forEach(T => { if (!T.tkFit) return; T.tkFit = tickerFit(T.s.s, fs, T.sp.tkAvail, T.sp.floor); applyTicker(T.tkEl, T.tkFit); });
    Ts.forEach(T => { if (T.plate) readTilePlate(T); });
    Ts.forEach(T => { if (T.plate) finishTile(T); if (T.cv) T.cv.style.opacity = COLDIM[key]; T.built = true; B.tiles.push(T); B.tileBy[T.s.s] = T; });
    B.tiers.push({ side, key, el: tier, rows, tiles: Ts });
  });
  // the rim (lens x = the box's height) in rank order top → bottom, a gap between the groups the pages show: the
  // setups (#1–#3), then the tiers 04–07, 08–12, 13–20; the event last
  {
    const grp = s => s.event ? 4 : s.pick ? 0 : ({ c2: 1, c3: 2, c4: 3 })[['c2', 'c3', 'c4'].find(k => mos[k].includes(s))] || 3;
    const order = m.selected.filter(s => s.side === side).sort((a, b) => (grp(a) - grp(b)) || (a.rank - b.rank));
    const gaps = new Set(order.map(grp)).size - 1, pad = 12, gapW = 10;
    const step = Math.max(1, (lensBH - 2 * pad - gaps * gapW) / Math.max(1, order.length - 1));
    let x = pad, g0 = order.length ? grp(order[0]) : 0;
    Object.keys(land).forEach(k => delete land[k]);
    order.forEach(s => { const g = grp(s); if (g !== g0) { x += gapW; g0 = g; } land[s.s] = x; x += step; });
  }
  B.lens[side] = phLens(lensBox, side, W, lensBH, land, m, true);
  rec.lens = B.lens[side];
}
/* the lens band: a slit fed by the gate window (one notch per contender, rank order), a cone widening to the tiers,
   one fibre per contender to its own tile's x on the rim, the rim's landing glow */
function phLens(box, side, BW, BH, land, m, rot) {
  const { cv, ctx } = localCanvas(box, BW, BH, S.dpr, 'phlenscv');
  const W = rot ? BH : BW, H = rot ? BW : BH;                       // lens space
  const list = m.selected.filter(s => s.side === side).sort((a, b) => (a.event - b.event) || (a.rank - b.rank));
  const n = Math.max(1, list.length), slitW = Math.min(W * 0.62, n * 12), sx0 = (W - slitW) / 2;
  const slitY = 9, rimY = H - 2, notch = {};
  list.forEach((s, i) => { notch[s.s] = sx0 + (i + 0.5) * slitW / n; });
  const L = { el: box, cv, ctx, w: W, h: H, bw: BW, bh: BH, rot: !!rot, side, slitY, rimY, sx0, sx1: sx0 + slitW, notch, land, list };
  L.tf = (c, k) => rot ? c.setTransform(0, k, k, 0, 0, 0) : c.setTransform(k, 0, 0, k, 0, 0);   // lens space → device px
  L.clip = px => rot ? `inset(0 ${px} 0 0)` : `inset(0 0 ${px} 0)`;                              // hide the rim side
  L.nodeY = rot ? sx0 + slitW / 2 : slitY;                                                       // the slit's middle, box y
  L.draw = hi => phLensDraw(L, hi);
  L.draw(null);
  return L;
}
function phLensDraw(L, hi) {
  const { ctx, w, h, side, slitY, rimY, sx0, sx1 } = L, rgb = SC[side], hot = SCHOT[side], k = S.dpr;
  const dim = hi && hi.size ? 0.35 : 1;                  // a selection: everything but its own fibre steps back
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, L.cv.width, L.cv.height); L.tf(ctx, k);
  ctx.globalAlpha = dim;
  const edge = (a, b) => [[a, slitY], [a, slitY + (rimY - slitY) * .55], [b, rimY - (rimY - slitY) * .5], [b, rimY]];
  const le = edge(sx0, 0), re = edge(sx1, w);
  const cone = () => { ctx.beginPath(); ctx.moveTo(...le[0]); ctx.bezierCurveTo(...le[1], ...le[2], ...le[3]); ctx.lineTo(...re[3]); ctx.bezierCurveTo(...re[2], ...re[1], ...re[0]); ctx.closePath(); };
  // cone: scanline fill brightest at the slit
  ctx.save(); cone(); ctx.clip();
  const g = ctx.createLinearGradient(0, slitY, 0, rimY); g.addColorStop(0, `rgba(${rgb},.20)`); g.addColorStop(1, `rgba(${rgb},.07)`);
  ctx.fillStyle = g; for (let y = slitY; y < rimY; y += 3) ctx.fillRect(0, y, w, 1);
  const g2 = ctx.createLinearGradient(0, slitY, 0, rimY); g2.addColorStop(0, `rgba(${rgb},.06)`); g2.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g2; ctx.fillRect(0, slitY, w, rimY - slitY); ctx.restore();
  ctx.strokeStyle = `rgba(${rgb},.5)`; ctx.lineWidth = 1;
  [le, re].forEach(e => { ctx.beginPath(); ctx.moveTo(...e[0]); ctx.bezierCurveTo(...e[1], ...e[2], ...e[3]); ctx.stroke(); });
  // fibres, from each notch to its own tile's x on the rim (picks thicker, the brushed ones white)
  const lit = [];
  L.list.forEach(s => {
    const x0 = L.notch[s.s], x1 = L.land[s.s]; if (x0 == null || x1 == null) return;
    const on = hi && hi.has(s.s); if (on) { lit.push(s); return; }
    const c = s.event ? '255,176,32' : rgb, pk = !!s.pick;
    ctx.strokeStyle = `rgba(${c},${pk ? .7 : .35})`; ctx.lineWidth = pk ? 1.2 : .75;
    ctx.beginPath(); ctx.moveTo(x0, slitY + 2); ctx.bezierCurveTo(x0, slitY + (rimY - slitY) * .5, x1, rimY - (rimY - slitY) * .45, x1, rimY); ctx.stroke();
  });
  lit.forEach(s => {
    const x0 = L.notch[s.s], x1 = L.land[s.s];
    ctx.save(); ctx.globalAlpha = 1; ctx.shadowColor = `rgba(${s.event ? '255,176,32' : rgb},1)`; ctx.shadowBlur = 6 * k; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, slitY + 2); ctx.bezierCurveTo(x0, slitY + (rimY - slitY) * .5, x1, rimY - (rimY - slitY) * .45, x1, rimY); ctx.stroke(); ctx.restore();
  });
  // the slit: lit, with one notch per contender
  ctx.save(); ctx.shadowColor = `rgba(${rgb},.9)`; ctx.shadowBlur = 8 * k; ctx.fillStyle = `rgba(${rgb},.85)`; ctx.fillRect(sx0 - 3, slitY - 1, sx1 - sx0 + 6, 2); ctx.restore();
  ctx.fillStyle = `rgba(${hot},.9)`; ctx.fillRect(sx0 - 1, slitY - .5, sx1 - sx0 + 2, 1);
  L.list.forEach(s => {
    const x = L.notch[s.s], on = hi && hi.has(s.s);
    ctx.fillStyle = on ? '#fff' : s.event ? 'rgba(255,176,32,.95)' : s.pick ? `rgba(${hot},1)` : `rgba(${rgb},.8)`;
    ctx.fillRect(Math.round(x * k) / k - .5, slitY - 4, 1, 8);
  });
  // the slit's crop brackets (the gate window's)
  ctx.strokeStyle = `rgba(${hot},1)`; ctx.lineWidth = 1.5; ctx.beginPath();
  [[sx0 - 7, 1], [sx1 + 7, -1]].forEach(([x, d]) => { ctx.moveTo(x + d * 5, slitY - 6); ctx.lineTo(x, slitY - 6); ctx.lineTo(x, slitY + 6); ctx.lineTo(x + d * 5, slitY + 6); });
  ctx.stroke();
  // rim landing glow
  const xs = L.list.map(s => L.land[s.s]).filter(x => x != null);
  for (let x = 0; x < w; x += 1) {
    let a = 0.08; xs.forEach(c => { a += 0.8 * Math.exp(-((x - c) ** 2) / (2 * 3.5 * 3.5)); });
    ctx.fillStyle = `rgba(${rgb},${Math.min(.9, a).toFixed(3)})`; ctx.fillRect(x, rimY, 1, 2);
  }
  ctx.globalAlpha = 1;
}

/* ---------------- setup bays: the pick's tile + bridge + reticle + its card ---------------- */
function phBuildBays(B, side) {
  const m = B.M, W = B.W, sd = phSd(side), picks = side > 0 ? m.buyPicks : m.sellPicks;
  const rec = B.secs.find(r => r.key === 'branch:' + sd), parent = rec ? rec.el : B.body;
  const hd = phHead(parent, `hd:${sd}:setups`, `<b>${PH_TRI[side]}${side > 0 ? 'BULLISH' : 'BEARISH'} SETUPS</b><span>${picks.length}</span>`, 'set ' + (side > 0 ? 'up' : 'dn'));
  if (rec) rec.setHead = hd;
  const tk = B.wide ? layout(1080, m).tk : null;
  picks.forEach(s => {
    const bay = phBay(B, parent, s, side, s.pick, tk);
    B.secs.push({ key: `bay:${sd}:${s.pick}`, station: sd, el: bay.el, kind: 'bay', side, pick: s.pick, bay, vis: false, risen: false });
  });
}
function phBay(B, parent, s, side, pick, tk) {
  const m = B.M, W = B.W, sd = phSd(side);
  const bay = el('div', 'phbay' + (B.wide ? ' row' : ''), parent); bay.dataset.k = s.s; bay.dataset.anchor = `bay:${sd}:${pick}`;
  phSideVars(bay, side);
  let T, TK, ret, br;
  if (!B.wide) {
    const dock = el('div', 'phdock', bay);
    T = { s, key: 'c1', w: W, h: B.geo.stripH, side, pick };
    buildTile(m, T, dock, 'stack');
    ret = el('div', 'ret', dock, '<i></i><i></i><i></i><i></i>'); css(ret, { left: -5, top: -5, width: W + 10, height: T.h + 10 });
    br = phSideVars(el('div', 'bridge phbridge', bay), side); br.dataset.k = s.s;
    // every setup card the same: slim, sized so a side's three (with the tabs and its head) fit one screen
    const fitH = clamp(Math.floor((window.innerHeight - (PH.navH || 46) - 40 - 34 - 2 * 12 - 6) / 3), 160, 250);   // nav, tabs, head, two gaps, 6 spare
    TK = { s, w: W, h: 0, side, pick, slim: true, fitH };
    buildTicket(m, TK, bay, 'stack'); fitTicket(TK);
  } else {
    // the literal desktop row: tile 166 | bridge 28 | the card in stage mode, desktop heights
    const h = side > 0 ? tk.h1 : tk.h1b;                             // every setup card the same: the #1 height
    const dock = el('div', 'phdock', bay); css(dock, { width: 166, height: h });
    T = { s, key: 'c1', w: 166, h, side, pick };
    buildTile(m, T, dock, 'stack');
    ret = el('div', 'ret', dock, '<i></i><i></i><i></i><i></i>'); css(ret, { left: -5, top: -5, width: 176, height: h + 10 });
    const bc = el('div', 'phbrc', bay); br = phSideVars(el('div', 'bridge phbridge h', bc), side); br.dataset.k = s.s;
    const cc = el('div', 'phcard', bay);
    TK = { s, x: 0, y: 0, w: W, h, side, pick, hero: true };                     // the whole row: the setups page shows the card alone
    buildTicket(m, TK, cc, 'stage'); fitTicket(TK);
  }
  T.built = true; T.ret = ret;
  B.tiles.push(T); B.tileBy[s.s] = T;
  const o = { side, pick, s, el: bay, tile: T, bridge: br, ret, TK };
  B.bays.push(o);
  return o;
}
function phBuildEvent(B) {
  const m = B.M, W = B.W, s = m.mos.bear.c1.find(x => x.event);
  if (!s) return;
  const rec = phSection(B, 'bear', 'event', 'event', { side: -1 });
  phHead(rec.el, 'hd:event', '<b class="ev">⊘ EVENT</b><span>EVENT RISK · NO TRADE</span>', 'ev');
  const bay = el('div', 'phbay ev' + (B.wide ? ' row' : ''), rec.el); bay.dataset.k = s.s; bay.dataset.anchor = 'event';
  phSideVars(bay, -1, true);
  const dock = el('div', 'phdock', bay);
  const T = { s, key: 'c1', w: B.wide ? 166 : W, h: 44, side: -1, pick: 0, event: true };
  if (B.wide) css(dock, { width: 166, height: 44 });
  buildTile(m, T, dock, 'stack');
  const bc = B.wide ? el('div', 'phbrc', bay) : bay;
  const br = phSideVars(el('div', 'bridge phbridge' + (B.wide ? ' h' : ''), bc), -1, true); br.dataset.k = s.s;
  const cc = B.wide ? el('div', 'phcard', bay) : bay;
  const TK = { s, w: W, h: 54 };
  buildAnomaly(m, TK, cc, 'stack');
  T.built = true; B.tiles.push(T); B.tileBy[s.s] = T;
  B.eventBay = { side: -1, s, el: bay, tile: T, bridge: br, TK };
  rec.bay = B.eventBay;
  // further event names the same day (two crashes) get their own bay in the same section, shown as
  // they are (the section's intro plays on the first bay)
  m.mos.bear.c1.filter(x => x.event && x !== s).forEach(s2 => {
    const bay2 = el('div', 'phbay ev' + (B.wide ? ' row' : ''), rec.el); bay2.dataset.k = s2.s;
    phSideVars(bay2, -1, true);
    const dock2 = el('div', 'phdock', bay2);
    const T2 = { s: s2, key: 'c1', w: B.wide ? 166 : W, h: 44, side: -1, pick: 0, event: true };
    if (B.wide) css(dock2, { width: 166, height: 44 });
    buildTile(m, T2, dock2, 'stack');
    const bc2 = B.wide ? el('div', 'phbrc', bay2) : bay2;
    const br2 = phSideVars(el('div', 'bridge phbridge' + (B.wide ? ' h' : ''), bc2), -1, true); br2.dataset.k = s2.s;
    const cc2 = B.wide ? el('div', 'phcard', bay2) : bay2;
    buildAnomaly(m, { s: s2, w: W, h: 54 }, cc2, 'stack');
    T2.built = true; B.tiles.push(T2); B.tileBy[s2.s] = T2;
  });
}
function phBuildFoot(B) {
  const f = el('div', 'sfoot phfoot', B.body); f.dataset.anchor = 'end'; f.textContent = FOOT_TXT;
  B.spine = el('div', 'sspine phspine', B.body);
}

/* ---------------- the strip: Flow → Contenders → Ranks → Setups side by side (the desktop's left → right pipeline) ----
   Built from the finished sections: the flow section, each branch's head + lens band, each branch's tiers, each
   branch's setups head + bays (and the event section last) move into four pages of a horizontal scroll-snap strip,
   bullish above bearish on each; the branch sections are left empty (kept: their records drive the lens intro). Intros
   watch their own elements (the lens, each tier), so they play when their page comes into view. The strip's height
   follows the page on screen (interpolated while swiping) and the spine's nodes follow it (phSpineReflow). */
const PH_PAGES = [['flow', 'FLOW'], ['cont', 'CONTENDERS'], ['ranks', 'RANKS'], ['setups', 'SETUPS']];
function phBuildStrip(B) {
  const flowRec = B.secs.find(r => r.key === 'flow'); if (!flowRec) return;
  const wrap = el('div', 'phstripw'); flowRec.el.before(wrap);
  const tabs = el('div', 'phtabs', wrap); tabs.setAttribute('role', 'tablist');
  PH_PAGES.forEach(([k, t], i) => { const b = el('button', 'phtab', tabs, t); b.type = 'button'; b.dataset.act = 'page'; b.dataset.i = String(i); b.setAttribute('role', 'tab'); });
  const strip = el('div', 'phstrip', wrap);
  const pages = PH_PAGES.map(([k]) => { const pg = el('div', 'phpg', strip); pg.dataset.pg = k; return pg; });
  pages[0].appendChild(flowRec.el);
  [1, -1].forEach(side => {
    const sd = phSd(side), rec = B.secs.find(r => r.key === 'branch:' + sd); if (!rec) return;
    const hd = rec.el.querySelector(`[data-anchor="hd:${sd}"]`), lens = rec.lens && rec.lens.el, tiers = rec.el.querySelector('.phtiers');
    const c = phSideVars(el('div', 'phpgside', pages[1]), side); c.dataset.station = sd;
    if (hd) c.appendChild(hd); if (lens) c.appendChild(lens);
    const r = phSideVars(el('div', 'phpgside', pages[2]), side); r.dataset.station = sd;
    phHead(r, `hd:${sd}:ranks`, `<b>${PH_TRI[side]}${side > 0 ? 'BULLISH' : 'BEARISH'}</b><span>RANKS ${phRankSpan(B.M, side)}</span>`, side > 0 ? 'up' : 'dn');
    if (tiers) r.appendChild(tiers);
    const st = phSideVars(el('div', 'phpgside', pages[3]), side); st.dataset.station = sd;
    if (rec.setHead) st.appendChild(rec.setHead);
    B.bays.filter(b => b.side === side).forEach(b => st.appendChild(b.el));
    rec.el.classList.add('phhollow');                                // nothing left in it
  });
  const ev = B.secs.find(r => r.key === 'event'); if (ev) { const e = el('div', 'phpgside', pages[3]); e.dataset.station = 'bear'; e.appendChild(ev.el); }
  B.strip = { wrap, tabs, strip, pages };
}
function phRankSpan(m, side) {
  const r = m.selected.filter(s => s.side === side && !s.event && !s.pick).map(s => s.rank);
  return r.length ? `${String(Math.min(...r)).padStart(2, '0')}–${String(Math.max(...r)).padStart(2, '0')}` : '';
}
function phPageOf(e) { const S0 = PH.strip; if (!S0 || !e) return -1; return S0.pages.findIndex(pg => pg.contains(e)); }
function phOffPage(e) { const k = phPageOf(e); return k >= 0 && k !== Math.round(phPageF()); }
function phPageF() { const S0 = PH.strip; if (!S0) return 0; const w = S0.strip.clientWidth || 1; return clamp(S0.strip.scrollLeft / w, 0, S0.pages.length - 1); }
/* the strip's height for a scroll position: the pages' heights blended between the two in view */
function phStripFit() {
  const S0 = PH.strip; if (!S0) return;
  const f = phPageF(), i = Math.floor(f), j = Math.min(S0.pages.length - 1, i + 1), q = f - i;
  const h = S0.pages[i].offsetHeight * (1 - q) + S0.pages[j].offsetHeight * q;
  if (Math.abs((S0.h || 0) - h) > 0.5) { S0.h = h; S0.strip.style.height = h.toFixed(1) + 'px'; phSpineReflow(); }
  const on = Math.round(f);
  if (on !== S0.on) {
    S0.on = on;
    S0.tabs.querySelectorAll('.phtab').forEach((b, k) => { b.classList.toggle('on', k === on); b.setAttribute('aria-selected', String(k === on)); });
    S0.pages.forEach((pg, k) => { pg.classList.toggle('phoff', k !== on); pg.setAttribute('aria-hidden', String(k !== on)); });
    phSpineReflow();
  }
}
/* page k: smooth (a tab, a nav chip) or at once (a jump that measures right after, a rebuild) */
function phStripGo(k, smooth) {
  const S0 = PH.strip; if (!S0) return;
  k = clamp(k | 0, 0, S0.pages.length - 1); PH.stripPage = k;
  const left = k * S0.strip.clientWidth;
  if (smooth === false) { S0.strip.style.scrollSnapType = 'none'; S0.strip.scrollLeft = left; S0.strip.style.scrollSnapType = ''; phStripFit(); }
  else S0.strip.scrollTo({ left, behavior: 'smooth' });
}
/* an element in a page off screen: its page first (at once), so it can be measured and scrolled to */
function phStripShow(e) { const k = phPageOf(e); if (k >= 0 && k !== Math.round(phPageF())) phStripGo(k, false); }
function phStripInit(B) {
  const S0 = PH.strip = B.strip || null; if (!S0) return;
  S0.on = -1; S0.h = 0;
  let raf = 0, t = 0;
  S0.strip.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; phStripFit(); });
    clearTimeout(t); t = setTimeout(() => {                         // settled on a page
      const k = Math.round(phPageF()); if (k === PH.stripPage) return;
      PH.stripPage = k; phAnchorSave();
      // a page switched while reading far down the last one: bring the strip's top back under the nav
      const top = S0.wrap.getBoundingClientRect().top - phNavBottom();
      if (top < -40) window.scrollTo({ top: Math.max(0, window.scrollY + top - 6), behavior: 'smooth' });
      phNavActive();
    }, 140);
  }, { passive: true });
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { S0.h = -1; phStripFit(); }); S0.pages.forEach(pg => ro.observe(pg)); PH.obs.push(ro); }
  phStripGo(PH.stripPage || 0, false);
}

/* ---------------- spine, station nodes, count badges (placed once the page is laid out) ---------------- */
function phSpineLayout() {
  const body = PH.body; if (!body) return;
  body.querySelectorAll('.phnode,.phncnt').forEach(e => e.remove());
  const sp = body.querySelector('.phspine'); if (!sp) return;
  const yOf = e => { let y = 0; while (e && e !== body) { y += e.offsetTop; e = e.offsetParent; } return y; };
  const mid = e => yOf(e) + e.offsetHeight / 2;
  const nodes = [];
  // pos(): the node's y now (the strip's height moves what is below it); pg: the strip page it stands for (hidden on
  // the others)
  const add = (key, pos, cls, cnt, extra, pg) => {
    const n = el('div', 'node phnode ' + cls, body); n.dataset.node = key;
    if (cls.includes('beacon')) el('div', 'ring', n);
    let c = null;
    if (cnt != null) { c = phCntBtn(body, cnt, 'list', extra, 'phncnt' + (key.endsWith('setups') ? ' c6' : '')); c.setAttribute('aria-label', `${cnt}: open the list`); }
    nodes.push({ key, el: n, y: 0, cnt: c, pos, pg: pg == null ? -1 : pg });
  };
  const hdM = body.querySelector('[data-anchor="hd:market"]'), F = PH.flow;
  if (hdM) add('market', () => mid(hdM), 'beacon');
  // flow: every stock leaves the origin on the zero split; the gate (its contenders) closes the flow station
  if (F) { add('flow', () => yOf(F.el) + F.Y(F.Gp.yT), 'dia st', M.lanes.length, { filter: 'all' }, phPageOf(F.el)); add('gate', () => yOf(F.el) + F.H - 6, 'st gate', M.selected.length, { filter: 'contenders' }, phPageOf(F.el)); }
  [1, -1].forEach(side => {
    const sd = phSd(side), L = PH.lens[side], hs = body.querySelector(`[data-anchor="hd:${sd}:setups"]`);
    const nC = M.selected.filter(s => s.side === side).length, nP = (side > 0 ? M.buyPicks : M.sellPicks).length;
    if (L) add('lens:' + sd, () => yOf(L.el) + L.nodeY, 'st lens ' + (side > 0 ? 'up' : 'dn'), nC, { filter: 'contenders', side: String(side) }, phPageOf(L.el));
    if (hs) add(sd + ':setups', () => mid(hs), 'st set ' + (side > 0 ? 'up' : 'dn'), nP, { filter: 'setups', side: String(side) }, phPageOf(hs));
  });
  const ev = body.querySelector('[data-anchor="hd:event"]'); if (ev) add('event', () => mid(ev), 'st ev', null, null, phPageOf(ev));
  const last = PH.bays.length ? PH.bays[PH.bays.length - 1].el : null, endEl = PH.eventBay ? PH.eventBay.el : last;
  const end = () => { const e = endEl && !phOffPage(endEl) ? endEl : PH.strip ? PH.strip.wrap : endEl; return e ? yOf(e) + e.offsetHeight : body.offsetHeight; };
  PH.spine = { el: sp, top: 0, bottom: 0, nodes, end };
  phSpineReflow();
}
/* the nodes and the spine's run, placed for the layout now: on build, and whenever the strip's height or page changes */
function phSpineReflow() {
  const P = PH.spine; if (!P) return;
  const on = PH.strip ? Math.round(phPageF()) : -1;
  P.nodes.forEach(n => {
    n.y = n.pos(); css(n.el, { top: n.y }); if (n.cnt) css(n.cnt, { top: n.y + 9 });
    const hide = n.pg >= 0 && n.pg !== on;
    if (n.hide !== hide) { n.hide = hide; n.el.classList.toggle('phpghide', hide); if (n.cnt) n.cnt.classList.toggle('phpghide', hide); }
  });
  const shown = P.nodes.filter(n => !n.hide);
  const top = shown.length ? shown[0].y : 0, bottom = P.end(), H = Math.max(1, bottom - top);
  P.top = top; P.bottom = bottom;
  css(P.el, { top, height: H });
  // brighter at the setups: gradient stops at the two setup runs
  const at = key => { const n = shown.find(o => o.key === key); return n ? clamp((n.y - top) / H * 100, 0, 100) : 50; };
  P.el.style.setProperty('--s1', at('bull:setups').toFixed(1) + '%'); P.el.style.setProperty('--s2', at('bear:setups') > 0 ? ((at('bull:setups') + at('bear:setups')) / 2).toFixed(1) + '%' : '50%');
  P.el.style.setProperty('--s3', at('bear:setups').toFixed(1) + '%');
}

/* ---------------- station nav ---------------- */
function phNavCounts() {
  const n = PH.nav; if (!n || !M) return;
  const set = (k, v) => { const e = n.querySelector(`[data-n="${k}"]`); if (e) e.textContent = v; };
  set('all', M.lanes.length);
  const nb = M.selected.filter(s => s.side > 0).length, nr = M.selected.filter(s => s.side < 0).length;
  set('bull', nb); set('bear', nr);
  const lb = (to, t) => { const e = n.querySelector(`.phn[data-to="${to}"]`); if (e) e.setAttribute('aria-label', t); };
  lb('bull', `Bullish: top ${nb} contenders`); lb('bear', `Bearish: top ${nr} contenders`);
  const b = n.querySelector('.bd .b'), r = n.querySelector('.bd .r');
  if (b) { const f = M.nBullAll / Math.max(1, M.nBullAll + M.nBearAll); b.style.flex = String(f); r.style.flex = String(1 - f); }
}
function phStationEl(k) { return PH.body && PH.body.querySelector(`[data-station="${k}"]`); }
function phScrollToEl(e, off, smooth) {
  if (!e) return;
  const k = phPageOf(e); if (k >= 0) phStripGo(k, smooth !== false && Math.abs(k - phPageF()) <= 1.01 ? undefined : false);
  const y = window.scrollY + e.getBoundingClientRect().top - phNavBottom() - (off == null ? 6 : off);
  window.scrollTo({ top: Math.max(0, y), behavior: smooth === false ? 'instant' : 'smooth' });
}
/* the lit station: the last one whose top has passed a line ~35% down the view (right after a jump and while
   scrolling); a tapped chip lights at once and holds until the jump's scroll settles */
function phNavLight(to) { if (PH.nav) PH.nav.querySelectorAll('.phn[data-to]').forEach(b => b.classList.toggle('on', b.dataset.to === to)); }
function phNavActive() {
  if (!PH.body || !PH.nav) return;
  if (PH.navHold) { if (performance.now() - PH.lastScroll < 160 && performance.now() - PH.navHold.t < 2500) { phNavLight(PH.navHold.to); return; } PH.navHold = null; }
  const line = phNavBottom() + window.innerHeight * 0.35;
  let act = 'market';
  if (window.scrollY >= 4) PH.body.querySelectorAll('[data-station]').forEach(e => { if (e.offsetHeight && !phOffPage(e) && e.getBoundingClientRect().top <= line) act = e.dataset.station; });   // (an emptied section has no box)
  phNavLight(act);
}
function phObserveNav() { phNavActive(); }
let PH_SCROLL_RAF = 0, PH_SAVE_T = 0;
function phOnScrollEv() { PH.lastScroll = performance.now(); phOnScroll(); }   // real scrolls only (a tap right after one is a stop)
function phOnScroll() {
  if (PH_SCROLL_RAF) return;
  PH_SCROLL_RAF = requestAnimationFrame(() => {
    PH_SCROLL_RAF = 0;
    if (!PH.nav || !S.stacked) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight), f = clamp(window.scrollY / max, 0, 1);
    const i = PH.nav.querySelector('.phprog i'); if (i) i.style.transform = `translateX(${(f * (PH.nav.clientWidth - 8)).toFixed(1)}px)`;
    phNavActive();
  });
  clearTimeout(PH_SAVE_T); PH_SAVE_T = setTimeout(() => { phAnchorSave(); phNavActive(); }, 400);
}

/* ---------------- section visibility: on-screen flags (the intros' own trigger is the motion layer's) ---------------- */
function phObserve() {
  phObserveNav();
  if (!window.IntersectionObserver) { PH.secs.forEach(r => { r.vis = true; if (PH.crest) PH.crest.off = false; }); return; }
  const io = new IntersectionObserver(ents => ents.forEach(en => {
    const r = en.target._ph; if (!r) return;
    r.vis = en.isIntersecting;
    if (r.key === 'market' && PH.crest) { PH.crest.off = !r.vis; if (r.vis && typeof obPulseWake === 'function') obPulseWake(PH.crest); }
    if (r.vis) phLoopKick();
  }), { threshold: [0, 0.15] });
  PH.secs.forEach(r => { r.el._ph = r; io.observe(r.el); });
  PH.obs.push(io);
}

/* ---------------- one phone rAF loop (the motion layer adds frames with phFrame) ---------------- */
function phFrame(fn) { PH.frames.add(fn); phLoopKick(); return fn; }
function phLoopKick() {
  if (PH.looping || !PH.frames.size || document.hidden || (typeof FX !== 'undefined' && (FX.winBlurred || FX.idleSleeping || FX.userPaused))) return;
  PH.looping = true; requestAnimationFrame(phLoop);
}
function phLoop(now) {
  if (!S.stacked || document.hidden || !PH.frames.size || (typeof FX !== 'undefined' && (FX.winBlurred || FX.idleSleeping || FX.userPaused))) { PH.looping = false; return; }
  PH.frames.forEach(fn => { let keep = true; try { keep = fn(now) !== false; } catch (e) { console.warn(e); keep = false; } if (!keep) PH.frames.delete(fn); });
  requestAnimationFrame(phLoop);
}

/* ---------------- selection = the desktop brush, touch version ---------------- */
function phSelValid(h) { return h.kind === 'stock' || h.kind === 'anomaly' ? !!M.bySym[h.sym] : h.kind === 'sector' ? M.stocks.some(s => s.sec === h.sec) : false; }
function phSelect(h) { PH.sel = h; phApplySel(); PH.onSelect.forEach(f => { try { f(h); } catch (e) { } }); }
function phApplySel() {
  const root = PH.root, h = PH.sel; if (!root) return;
  root.querySelectorAll('.lit,.hot').forEach(e => e.classList.remove('lit', 'hot'));
  root.classList.toggle('brush', !!h);
  obPulseMark(h ? (h.kind === 'anomaly' ? { kind: 'stock', sym: h.sym } : h) : null);
  let syms = null;
  if (h) {
    syms = h.kind === 'sector' ? new Set(M.stocks.filter(s => s.sec === h.sec).map(s => s.s)) : new Set([h.sym]);
    syms.forEach(sym => root.querySelectorAll(`[data-k="${CSS.escape(sym)}"]`).forEach(e => e.classList.add('lit')));
    const sec = h.kind === 'sector' ? h.sec : (M.bySym[h.sym] || {}).sec;
    if (sec) root.querySelectorAll(`.schips .chip[data-sec="${CSS.escape(sec)}"]`).forEach(e => e.classList.add('hot'));
  }
  [1, -1].forEach(side => { const L = PH.lens[side]; if (L) L.draw(syms); });
  PH.drawOverlay(performance.now());
}
/* the flow overlay: the brushed stock's chain (thread → NOW → its ladder bar → the gate), a sector's threads, or the
   event's crash streak. Drawn in design coords of the phone layout; line widths in css px */
PH.drawOverlay = function (now) {
  const F = PH.flow; if (!F) return;
  const ctx = F.octx, k = S.dpr, fx = F.fx, Gp = F.Gp, u = 1 / fx;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, F.cv.over.width, F.cv.over.height);
  if (PH.overUnder) { ctx.save(); try { PH.overUnder(ctx, now || performance.now(), F); } finally { ctx.restore(); } }   // particles, flashes (motion layer)
  const fs = PH.fscrub;
  if (fs) {                                                          // the flow scrub's time cursor
    ctx.save(); ctx.setTransform(k * fx, 0, 0, k * fx, k * (F.AX - 66 * fx), k * (F.padT - F.yO * fx));
    ctx.strokeStyle = 'rgba(232,241,255,.55)'; ctx.lineWidth = u; ctx.setLineDash([3 * u, 3 * u]);
    ctx.beginPath(); ctx.moveTo(fs.x, Gp.T0 - 6); ctx.lineTo(fs.x, Gp.T1 + 6); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  }
  const h = PH.sel;
  if (!h) return;
  const g0 = G; G = Gp;
  try {
    ctx.setTransform(k * fx, 0, 0, k * fx, k * (F.AX - 66 * fx), k * (F.padT - F.yO * fx));
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (h.kind === 'stock') {
      const s = M.bySym[h.sym]; if (!s) return;
      const rgb = s.event ? '255,176,32' : SC[s.side], y = Gp.laneY(s.lane), len = ladderLen(M, s);
      const segs = [threadPts(s, 0), s.sel ? [[590, y], [690, y]] : [[590, y], [592 + len, y]]];
      ctx.save(); ctx.strokeStyle = 'rgba(232,241,255,.28)'; ctx.lineWidth = u; ctx.setLineDash([2 * u, 3 * u]);
      ctx.beginPath(); ctx.moveTo(66, y); ctx.lineTo(690, y); ctx.stroke(); ctx.restore();
      ctx.save();
      segs.forEach(sg => { ctx.strokeStyle = `rgba(${rgb},.55)`; ctx.lineWidth = 4 * u; ctx.shadowColor = `rgba(${rgb},1)`; ctx.shadowBlur = 8 * k; strokePts(ctx, sg); });
      ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4 * u; segs.forEach(sg => strokePts(ctx, sg));
      ctx.setLineDash([5 * u, 7 * u]); ctx.lineDashOffset = -((now || 0) / 1000 * 30 * u) % (12 * u); ctx.strokeStyle = `rgba(${SCHOT[s.side > 0 ? 1 : -1]},.95)`; ctx.lineWidth = 1.2 * u;
      segs.forEach(sg => strokePts(ctx, sg.map(p => [p[0], p[1] - 2.6 * u]))); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(592, y - 1.3 * u, len, 2.6 * u);
      if (!s.sel) {
        // a herd stock stops short of the gate: the desktop's expanding ring at the gate (900 ms)
        const q = ((now || 0) % 900) / 900;
        ctx.strokeStyle = `rgba(255,255,255,${(0.95 * (1 - q)).toFixed(3)})`; ctx.lineWidth = 1.3 * u; ctx.beginPath(); ctx.arc(690, y, (3 + 11 * q) * u, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(690, y, 2.2 * u, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([u, 3 * u]); ctx.beginPath(); ctx.moveTo(592 + len, y); ctx.lineTo(690, y); ctx.stroke(); ctx.setLineDash([]);
      }
      if (fs) {                                                      // the scrubbed minute on its line
        ctx.shadowColor = `rgba(${rgb},1)`; ctx.shadowBlur = 10 * k; ctx.fillStyle = `rgba(${SCHOT[s.side > 0 ? 1 : -1]},1)`;
        ctx.beginPath(); ctx.arc(fs.x, fs.y, 4.5 * u, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(fs.x, fs.y, 2 * u, 0, 7); ctx.fill();
      }
      ctx.restore();
    } else if (h.kind === 'sector') {
      ctx.save();
      M.stocks.filter(s => s.sec === h.sec).forEach(s => {
        ctx.strokeStyle = `rgba(${SC[s.side]},.9)`; ctx.lineWidth = 1.3 * u; ctx.shadowColor = `rgba(${SC[s.side]},1)`; ctx.shadowBlur = 5 * k; strokePts(ctx, threadPts(s, 0));
        ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.fillRect(592, Gp.laneY(s.lane) - 1.2 * u, ladderLen(M, s), 2.4 * u);
      });
      ctx.restore();
    } else if (h.kind === 'anomaly') {
      // the event stock's real lane pulses like the desktop's (700 ms)
      const g = obEventGeo(M.bySym[M.eventSym], Gp.Q), q = ((now || 0) % 700) / 700;
      if (g) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = 'rgba(255,176,32,1)'; ctx.shadowBlur = 12 * k; ctx.lineJoin = 'round';
        ctx.strokeStyle = `rgba(255,176,32,${(0.9 - 0.6 * q).toFixed(3)})`; ctx.lineWidth = 1.8 * u; strokePts(ctx, g.pts); ctx.restore();
      }
    }
  } finally { G = g0; }
};

/* ---------------- the pointer router: every surface opens the right thing ---------------- */
function phRouterBind(root) {
  let st = null;
  const clearHold = () => { if (st && st.hold) { clearTimeout(st.hold); st.hold = 0; } if (st && st.fh) { clearTimeout(st.fh); st.fh = 0; } };
  // a scrub owns the finger: the page and the strip must not scroll under it (only a non-passive touchmove can stop that)
  root.addEventListener('touchmove', e => { if (PH.scrubbing && e.cancelable) e.preventDefault(); }, { passive: false });
  root.addEventListener('contextmenu', e => { if (PH.scrubbing || (PH.flow && PH.flow.el.contains(e.target))) e.preventDefault(); });
  root.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    PH.finger = true;
    // a touch that stops a momentum scroll is not a tap (nor a hold)
    st = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, target: e.target, lock: null, moved: 0, wasScrolling: performance.now() - PH.lastScroll < 120 };
    if (!e.target.closest('.phnav')) PH.navHold = null;
    const crest = e.target.closest('.phcrest');
    if (crest && !e.target.closest('.ptag')) st.crest = crest;
    const F = PH.flow;
    // the flow: press and hold (still) to scrub the day; a plain sideways swipe pages the strip instead
    if (F && F.el.contains(e.target) && !st.wasScrolling) {
      const { xd, yd } = phFlowXY(F, e.clientX, e.clientY);
      if (xd >= 56 && xd <= 600 && yd >= F.Gp.T0 - 8 && yd <= F.Gp.T1 + 8) {
        st.lx = e.clientX; st.ly = e.clientY;
        st.fh = setTimeout(() => {
          if (!st || st.moved > 8) return;
          st.fh = 0; st.fhold = true; PH.scrubbing = true;
          if (PH.hurry && PH.introBusy()) PH.hurry();
          try { if (navigator.vibrate) navigator.vibrate(8); } catch (x) { }
          phFlowScrub(st, { clientX: st.lx, clientY: st.ly });
        }, 300);
      }
    }
    const pick = e.target.closest('.phpick');
    if (pick && !st.wasScrolling) st.hold = setTimeout(() => { if (!st || st.moved > 10) return; st.held = true; phOpenStock(pick.dataset.k, phCtxSetups(), { from: 'rail' }); }, 480);
  }, { passive: true });
  root.addEventListener('pointermove', e => {
    if (!st || e.pointerId !== st.id) return;
    st.lx = e.clientX; st.ly = e.clientY;
    if (st.fhold) { phFlowScrub(st, e); return; }                  // a scrub: the finger moves the cursor, any way
    const dx = e.clientX - st.x, dy = e.clientY - st.y; st.moved = Math.max(st.moved, Math.hypot(dx, dy));
    if (st.moved > 8 && st.fh) { clearTimeout(st.fh); st.fh = 0; }
    if (st.moved > 10) clearHold();
    if (!st.lock && st.moved >= 8) st.lock = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
    if (st.lock === 'h' && st.crest) { if (!st.scrub && PH.hurry && PH.introBusy()) PH.hurry(); phScrub(st, e); }
  }, { passive: true });
  const end = e => {
    if (!st || e.pointerId !== st.id) return;
    const s0 = st; st = null; PH.finger = false; clearHold();
    if (s0.fhold) { PH.scrubbing = false; phFlowScrubEnd(s0, e.type !== 'pointercancel'); return; }
    if (e.type === 'pointercancel') { if (s0.scrub) phScrubEnd(s0, false); return; }
    if (s0.scrub) { phScrubEnd(s0, true); return; }
    if (s0.held) return;
    if (s0.wasScrolling) { PH.lastTap = performance.now(); return; }   // (lastTap: the click it synthesises is not a keyboard click)
    if (s0.moved < 10 && performance.now() - s0.t < 350) { PH.lastTap = performance.now(); phTap(e, s0.target); }
  };
  root.addEventListener('pointerup', end, { passive: true });
  root.addEventListener('pointercancel', end, { passive: true });
  // keyboard (Enter / Space on a focused control): clicks that no pointer tap produced
  root.addEventListener('click', e => { if (e.detail === 0 && performance.now() - (PH.lastTap || 0) > 400) phTap(e, e.target); });
}
function phTap(e, target) {
  const act = target.closest('[data-act]');
  if (act && PH.root.contains(act)) { phAct(act, e); return; }   // controls (nav, counts, sheet buttons) never wait
  if (target.closest('#sheet')) return;                 // inside the sheet: never closes it
  // a tap that opens something on the page while a section's intro plays waits for it (the build is never disturbed);
  // the intro is asked to finish quickly, so the wait stays short (≤ ~0.8 s)
  if (PH.hurry && PH.introBusy()) PH.hurry();
  const card = target && target.closest ? target.closest('.ticket, .tile, .anom') : null;
  const cardSym = card && card.dataset && card.dataset.k;
  const cardStock = cardSym && PH.body && PH.body.contains(card) && M && M.bySym ? M.bySym[cardSym] : null;
  if (cardStock && !cardStock._anchor) {
    if (e.metaKey) {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      openUpstoxStockTab(cardStock, card);
      return;
    }
    if (!e._retried) copyStockCode(cardStock.s, card);
    if (e.pointerType && e.pointerType !== 'touch') return;
  }
  if (performance.now() < PH.holdUntil) { const t = target, cx = e.clientX, cy = e.clientY, mk = !!e.metaKey, pt = e.pointerType || ''; setTimeout(() => phTap({ clientX: cx, clientY: cy, target: t, metaKey: mk, pointerType: pt, _retried: true }, t), PH.holdUntil - performance.now() + 10); return; }
  const k = target.closest('[data-k]');
  if (k && PH.body && PH.body.contains(k) && M.bySym[k.dataset.k]) {
    const s = M.bySym[k.dataset.k];
    if (s._anchor) return;
    if (s.event && (k.classList.contains('anom') || k.closest('.phbay.ev'))) { phOpenStock(s.s, [s.s], { kind: 'anomaly', el: k }); return; }
    const inBay = k.closest('.phbay');
    phOpenStock(s.s, inBay ? phCtxSetups() : phCtxBranch(s.side), { el: k });
    return;
  }
  const sec = target.closest('[data-sec]');
  if (sec) { phOpenSector(sec.dataset.sec); return; }
  const crest = target.closest('.phcrest');
  if (crest) { const h = obPulseHit(crest, e); if (h) { if (h.kind === 'sector') phOpenSector(h.sec); else phOpenLane(M.bySym[h.sym], crest); return; } }
  const F = PH.flow;
  if (F && F.el.contains(target)) {
    const r = F.el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const xd = 66 + (x - F.AX) / F.fx, yd = F.yO + (y - F.padT) / F.fx, Gp = F.Gp;
    // over the plume: the line drawn nearest the finger at that minute (within ~22 css px); right of NOW the comb is
    // still one row per stock in rank order
    if (xd >= 56 && xd <= 592 && yd >= Gp.T0 - 8 && yd <= Gp.T1 + 8) {
      const hit = phFlowPick(F, xd, yd, 22 / F.fx);
      if (hit) { phOpenLane(hit.s, target); return; }
    } else if (xd > 592 && xd <= 704 && yd >= Gp.T0 - 2 && yd < Gp.T1 + 2) {
      const lane = clamp(Math.floor((yd - Gp.T0) / Gp.P), 0, M.lanes.length - 1);
      phOpenLane(M.lanes[lane], target); return;
    }
  }
  // empty space: clears the selection and closes the sheet
  if (PH.sel || PH.sh.open) { phSheetClose(); }
}
function phAct(b, e) {
  const a = b.dataset.act;
  if (a === 'nav') { const to = b.dataset.to, t = to === 'market' ? PH.body && PH.body.firstElementChild : phStationEl(to); PH.navHold = { to, t: performance.now() }; PH.lastScroll = performance.now(); phNavLight(to); if (to === 'market') window.scrollTo({ top: 0, behavior: 'smooth' }); else phScrollToEl(t); return; }
  if (a === 'page') { phStripGo(+b.dataset.i); return; }
  if (a === 'find') { phOpenList('all', 0); return; }
  if (a === 'list') { phOpenList(b.dataset.filter || 'all', +(b.dataset.side || 0)); return; }
  if (a === 'pick') { const bay = PH.body && PH.body.querySelector(`[data-anchor="${b.dataset.bay}"]`); if (bay) { phScrollToEl(bay, 10); phPulseBay(bay); } return; }
  if (a === 'close') { phSheetClose(); return; }
  if (a === 'step') { phStep(+b.dataset.d); return; }
  if (a === 'jump') { phJump(b.dataset.to); return; }
  if (a === 'sector') { phOpenSector(b.dataset.sec); return; }
  if (a === 'open') { const L = PH.sh.list || [b.dataset.k]; phOpenStock(b.dataset.k, L, { from: 'list' }); return; }
  if (a === 'filter') { PH.sh.filter = b.dataset.f; if (b.dataset.f === 'all' || b.dataset.f === 'event') PH.sh.fside = 0; phSheetRender(false); return; }
  if (a === 'unside') { PH.sh.fside = 0; phSheetRender(false); return; }
  if (a === 'replay') { if (typeof phReplay === 'function') phReplay(b); return; }
}
function phPulseBay(bay) {
  const acc = bay.querySelector('.ticket .acc'); if (acc) { acc.classList.remove('pulse'); void acc.offsetWidth; acc.classList.add('pulse'); }
  bay.classList.remove('phping'); void bay.offsetWidth; bay.classList.add('phping');
}
/* context lists behind ‹ ›: page order for the branch, the six setups, the sector members, lanes for coordinate taps */
function phCtxBranch(side) {
  const mos = M.mos[phSd(side)], out = [];
  ['c4', 'c3', 'c2'].forEach(k => mos[k].forEach(s => out.push(s.s)));
  (side > 0 ? M.buyPicks : M.sellPicks).forEach(s => out.push(s.s));
  return out;
}
function phCtxSetups() { const o = []; M.buyPicks.forEach(s => o.push(s.s)); M.sellPicks.forEach(s => o.push(s.s)); M.mos.bear.c1.filter(s => s.event).forEach(s => o.push(s.s)); return o; }
/* a lane (flow) or a dot (crest): a small rect at its own y, brought above the sheet like any tapped element */
function phLaneRect(s, from) {
  const crest = from && from.closest && from.closest('.phcrest');
  return () => {
    let y = null, r;
    if (crest) {
      r = crest.getBoundingClientRect(); const Z = PH.crest, d = Z && Z.P && Z.P.dots.find(o => o.s === s || (o.s && o.s.s === s.s));
      y = d ? r.top + d.y * r.height / (Z.h || r.height) : r.top + r.height / 2;
    } else if (PH.flow) { r = PH.flow.el.getBoundingClientRect(); y = r.top + PH.flow.lane(s.lane); return { top: y - 10, bottom: y + 10, height: 20, left: r.left + PH.flow.X(560), right: r.right }; }   // NOW, ladder, gate
    else return { top: 0, bottom: 0, height: 0 };
    return { top: y - 10, bottom: y + 10, height: 20 };
  };
}
function phOpenLane(s, from) { if (!s) return; phOpenStock(s.s, M.lanes.map(x => x.s), { el: null, lane: true, rect: phLaneRect(s, from) }); }

/* crest scrub: a horizontal drag moves a loupe over the dots; release opens the stock */
function phScrub(st, e) {
  const Z = PH.crest; if (!Z || !Z.P) return;
  const r = st.crest.getBoundingClientRect(), mx = (e.clientX - r.left) * Z.w / r.width, my = (e.clientY - r.top) * Z.h / r.height;
  let best = null, bd = 1e9;
  Z.P.dots.forEach(d => { const dd = Math.abs(d.x - mx) * 3 + Math.abs(d.y - my) * 0.35; if (dd < bd) { bd = dd; best = d.s; } });
  if (!best) return;
  st.scrub = best.s;
  obPulseMark({ kind: 'stock', sym: best.s });
  const lp = PH.loupe, stt = phStatus(best);
  lp.innerHTML = `<b>${best.s}</b><span class="pc ${best.side > 0 ? 'up' : 'dn'}">${pctStr(best.c)}</span><span class="st ${stt.c}">${stt.t}</span>`;
  lp.classList.add('on');
  const w = lp.offsetWidth, x = clamp(e.clientX - w / 2, 6, window.innerWidth - w - 6);
  css(lp, { left: x, top: Math.max(phNavBottom() + 4, r.top - 40) });
}
function phScrubEnd(st, open) {
  PH.loupe.classList.remove('on');
  if (open && st.scrub) phOpenStock(st.scrub, M.lanes.map(x => x.s), { lane: true, rect: M.bySym[st.scrub] ? phLaneRect(M.bySym[st.scrub], st.crest) : null });
  else phApplySel();
}

/* flow: a touch point in the flow's design coords, and the lane drawn nearest it at that minute. Over the plume the
   lanes sit at their % on the price-like scale (the desktop's obBrushHit), so the nearest line at the finger's time
   is the one under it; maxD (design units) bounds the search, Infinity takes the nearest whatever the distance. */
function phFlowXY(F, cx, cy) {
  const r = F.el.getBoundingClientRect();
  return { xd: 66 + (cx - r.left - F.AX) / F.fx, yd: F.yO + (cy - r.top - F.padT) / F.fx };
}
function phFlowPick(F, xd, yd, maxD) {
  const Gp = F.Gp; if (!M || !M.lanes || !M.lanes.length || !Gp._pctScale) return null;
  const t = clamp(Math.round((clamp(xd, 66, 590) - 66) / 524 * NT), 0, NT);
  let best = null, bd = maxD;
  for (const s of M.lanes) { const p = s.pctPlume; if (!p) continue; const d = Math.abs(Gp.Q(p[t]) - yd); if (d < bd) { bd = d; best = s; } }
  return best ? { s: best, t, x: 66 + t / NT * 524, y: Gp.Q(best.pctPlume[t]), pct: best.pctPlume[t] } : null;
}
/* flow scrub: press and hold on the plume (a plain swipe pages the strip), then the finger moves a time cursor; the
   lane nearest the finger at that minute lights its whole chain and the loupe shows it, its % then and the time.
   Release keeps it selected (a tap on it opens the sheet), so the day can be read back and forth without a sheet
   popping up after every drag. */
function phFlowScrub(st, e) {
  const F = PH.flow; if (!F) return;
  const { xd, yd } = phFlowXY(F, e.clientX, e.clientY);
  const hit = phFlowPick(F, xd, yd, Infinity); if (!hit) return;
  st.fscrub = hit.s.s;
  PH.fscrub = { x: hit.x, y: hit.y, side: hit.s.side > 0 ? 1 : -1 };
  if (!PH.sel || PH.sel.kind !== 'stock' || PH.sel.sym !== hit.s.s) { PH.sel = { kind: 'stock', sym: hit.s.s }; phApplySel(); }
  else PH.drawOverlay(performance.now());
  const lp = PH.loupe;
  lp.innerHTML = `<b>${phEsc(hit.s.s)}</b><span class="pc ${hit.pct >= 0 ? 'up' : 'dn'}">${pctStr(hit.pct)}</span><span class="st">${hhmm(hit.t)}</span>`;
  lp.classList.add('on');
  const w = lp.offsetWidth;
  css(lp, { left: clamp(e.clientX - w / 2, 6, window.innerWidth - w - 6), top: Math.max(phNavBottom() + 4, e.clientY - 72) });   // above the finger
  if (typeof phFxWake === 'function') phFxWake();
}
function phFlowScrubEnd(st, keep) {
  PH.loupe.classList.remove('on'); PH.fscrub = null;
  if (keep && st.fscrub && M.bySym[st.fscrub]) phSelect({ kind: 'stock', sym: st.fscrub });   // onSelect: the reverse pulse
  else { PH.sel = null; phApplySel(); }
}

/* ---------------- the sheet (the phone's popup = the desktop inspector) ---------------- */
function phSheetBind(sheet) {
  let d = null;
  sheet.addEventListener('pointerdown', e => {
    if (PH.side || !e.target.closest('.shd') || e.target.closest('button,input,a')) return;
    d = { y: e.clientY, t: performance.now(), base: PH.shOff || 0, id: e.pointerId, pts: [[e.clientY, performance.now()]] };
    sheet.classList.add('drag'); try { sheet.setPointerCapture(e.pointerId); } catch (x) { }
  });
  sheet.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    const off = Math.max(0, d.base + e.clientY - d.y); PH.shOff = off;
    sheet.style.transform = `translateY(${off}px)`;
    d.pts.push([e.clientY, performance.now()]); if (d.pts.length > 6) d.pts.shift();
  });
  const up = e => {
    if (!d || e.pointerId !== d.id) return;
    const p = d.pts, a = p[0], b = p[p.length - 1], v = (b[0] - a[0]) / Math.max(1, b[1] - a[1]);   // px/ms, + = down
    const moved = Math.abs(e.clientY - d.y); d = null; sheet.classList.remove('drag');
    if (moved < 6) { if (PH.sh.detent === 'peek') phDetent('half'); else phDetent(PH.sh.detent); return; }
    const order = ['peek', 'half', 'full'], H = PH.shH, off = PH.shOff, vis = H - off;
    const vs = order.map(o => phDetentVis(o)), cur = order.indexOf(PH.sh.detent);
    let i = vs.reduce((bi, x, j) => Math.abs(x - vis) < Math.abs(vs[bi] - vis) ? j : bi, 0);   // nearest by position
    if (v > 0.5) i = Math.min(cur - 1, i); else if (v < -0.5) i = Math.max(cur + 1, i);        // a fling: at least one detent
    if (vis < vs[0] - 40) i = -1;
    if (i < 0) { phSheetClose(); return; }
    phDetent(order[Math.min(2, i)]);
  };
  sheet.addEventListener('pointerup', up); sheet.addEventListener('pointercancel', up);
  // (a scrim tap is "empty space" for the router; no click listener here: the click a tap synthesises would land on
  //  the scrim the same tap just raised and close the sheet again)
}
function phDetentVis(d) {
  const vh = window.innerHeight, H = PH.shH || vh;
  if (d === 'peek') { const hd = PH.sheet.querySelector('.shd'); return Math.min(H, (hd ? hd.offsetHeight : 120) + 8); }
  if (d === 'half') {
    const hd = PH.sheet.querySelector('.shd'), bd = PH.sheet.querySelector('.sbody'), last = bd && bd.lastElementChild;
    const need = hd && last ? hd.offsetHeight + last.offsetTop + last.offsetHeight + 22 : H;
    return Math.min(H, Math.round(vh * 0.62), Math.max(need, phDetentVis('peek') + 60));
  }
  return H;
}
function phDetent(d, anim) {
  const sh = PH.sheet; PH.sh.detent = d;
  const vh = window.innerHeight; PH.navH = PH.nav.offsetHeight || 44;
  if (PH.side) {
    sh.style.transform = ''; sh.style.height = ''; PH.shH = vh; PH.shOff = 0;
    PH.scrim.className = 'phscrim';
  } else {
    const H = PH.shH = vh - PH.navH; sh.style.height = H + 'px';
    const vis = phDetentVis(d), off = PH.shOff = Math.max(0, H - vis);
    if (anim === false) sh.classList.add('noanim');
    sh.style.transform = `translateY(${off}px)`;
    if (anim === false) { void sh.offsetWidth; sh.classList.remove('noanim'); }
    const b = sh.querySelector('.sbody'); if (b) b.style.paddingBottom = (off + 18) + 'px';   // the hidden part never hides the end of the list
    PH.scrim.className = 'phscrim on ' + d;
  }
  // the page gets room under its end for the sheet, so the last bays and the event can scroll up above it
  if (PH.page) PH.page.style.paddingBottom = PH.side || !PH.sh.open ? '' : Math.round(PH.shH - PH.shOff) + 'px';
  sh.setAttribute('aria-modal', d === 'full' && !PH.side ? 'true' : 'false');
}
function phSheetShow(detent) {
  const sh = PH.sheet;
  sh.removeAttribute('aria-hidden');
  if (!PH.sh.open) {
    // start from closed (below the frame, or off the right edge as a side panel) so the opening animates
    PH.navH = PH.nav.offsetHeight || 44; PH.shH = PH.side ? window.innerHeight : window.innerHeight - PH.navH;
    sh.classList.add('noanim');
    if (!PH.side) { sh.style.height = PH.shH + 'px'; sh.style.transform = `translateY(${PH.shH + 30}px)`; } else sh.style.transform = '';
    void sh.offsetWidth; sh.classList.remove('noanim');
  }
  PH.sh.open = true; sh.classList.add('on');
  phDetent(detent || 'half');
}
function phSheetClose() {
  const sh = PH.sheet; if (!sh) return;
  const was = PH.sh.open;
  PH.sh.open = false; PH.sh.kind = ''; sh.classList.remove('on'); sh.setAttribute('aria-hidden', 'true');
  if (!PH.side) sh.style.transform = `translateY(${(PH.shH || window.innerHeight) + 30}px)`;
  PH.scrim.className = 'phscrim';
  if (PH.page) PH.page.style.paddingBottom = '';
  PH.loupe.classList.remove('on');
  if (PH.sel) phSelect(null);
  if (was && document.activeElement && sh.contains(document.activeElement)) document.activeElement.blur();
}
function phSheetScrollTop() { const b = PH.sheet && PH.sheet.querySelector('.sbody'); return b ? b.scrollTop : 0; }
function phSheetW() { return Math.max(160, Math.min(728, (PH.sheet.clientWidth || window.innerWidth) - 32)); }

/* the side panel docks on the side away from its target (the desktop inspector's rule): the side it covers less of,
   else the half the target's centre is not in; an open panel that changes side slides in from the new edge */
function phDockFor(r) {
  if (!PH.side || !r || !PH.sheet || !(r.right > r.left)) return;   // no horizontal extent (a crest dot): the panel stays put
  const sh = PH.sheet, iw = window.innerWidth, pw = Math.min(400, iw);
  const oR = Math.max(0, Math.min(r.right, iw) - Math.max(r.left, iw - pw)), oL = Math.max(0, Math.min(r.right, pw) - Math.max(r.left, 0));
  const left = Math.abs(oR - oL) > 1 ? oR > oL : (r.left + r.right) / 2 > iw / 2;
  if (sh.classList.contains('dockl') === left) return;
  if (!PH.sh.open) { sh.classList.toggle('dockl', left); return; }
  sh.classList.add('noanim'); sh.style.transform = `translateX(${left ? -105 : 105}%)`; sh.classList.toggle('dockl', left);
  void sh.offsetWidth; sh.classList.remove('noanim'); sh.style.transform = '';
}
/* open a stock: brush it, fill the sheet, bring the tapped element above the sheet */
function phOpenStock(sym, list, o) {
  const s = M.bySym[sym]; if (!s) return;
  o = o || {};
  PH.sh.kind = 'stock'; PH.sh.sym = sym; PH.sh.list = list && list.length ? list : [sym]; PH.sh.i = PH.sh.list.indexOf(sym);
  const first = !PH.sh.open;
  phSelect({ kind: o.kind === 'anomaly' ? 'anomaly' : 'stock', sym });
  phSheetRender(false);
  if (PH.side && (o.el || o.rect)) phDockFor(o.el ? o.el.getBoundingClientRect() : o.rect());
  phSheetShow(first || PH.sh.detent === 'peek' ? 'half' : PH.sh.detent);
  if ((o.el || o.rect) && !PH.side) {
    const r = o.el ? o.el.getBoundingClientRect() : o.rect(), vis = phDetentVis(PH.sh.detent), bottom = window.innerHeight - vis - 8;
    if (r.top < phNavBottom() || r.bottom > bottom) {
      const tgt = r.height < bottom - phNavBottom() ? r.bottom - bottom : r.top - phNavBottom() - 8;
      window.scrollTo({ top: Math.max(0, window.scrollY + tgt), behavior: 'smooth' });
    }
  }
}
function phOpenSector(sec) {
  if (!M.stocks.some(s => s.sec === sec)) return;
  PH.sh.kind = 'sector'; PH.sh.sec = sec; PH.sh.list = null;
  phSelect({ kind: 'sector', sec });
  phSheetRender(false); phSheetShow('half');
}
function phOpenList(filter, side) {
  PH.sh.kind = 'list'; PH.sh.filter = filter || 'all'; PH.sh.fside = side || 0; PH.sh.q = '';
  if (PH.sel) phSelect(null);
  phSheetRender(false); phSheetShow('full');
}
function phStep(d) {
  const L = PH.sh.list; if (PH.sh.kind !== 'stock' || !L || L.length < 2) return;
  const i = PH.sh.i + d; if (i < 0 || i >= L.length) return;
  const sym = L[i]; PH.sh.i = i; PH.sh.sym = sym;
  const s = M.bySym[sym]; phSelect({ kind: s && s.event ? 'anomaly' : 'stock', sym }); phSheetRender(false);
}
function phJump(to) {
  const s = M.bySym[PH.sh.sym]; if (!s) return;
  let e = null, y = null;
  if (to === 'flow' && PH.flow) { e = PH.flow.el; y = PH.flow.lane(s.lane); }
  else if (to === 'tile') { const T = PH.tileBy[s.s]; e = T && T.el && T.el.offsetParent ? T.el : null; if (!e) to = 'setup'; }
  if (!e && to === 'setup') { const b = PH.bays.find(o => o.s.s === s.s) || (PH.eventBay && PH.eventBay.s.s === s.s ? PH.eventBay : null); e = b && (b.TK && b.TK.el || b.el); }
  if (!e) return;
  phStripShow(e);
  phDetent('peek');
  const top = phNavBottom(), bottom = window.innerHeight - (PH.side ? 0 : phDetentVis('peek')) - 8, mid = (top + bottom) / 2;
  const r = e.getBoundingClientRect();
  // the flow's stock sits on NOW, its ladder bar and the gate (the right end): the panel docks away from that
  if (PH.side) phDockFor(to === 'flow' ? { left: r.left + PH.flow.X(560), right: r.right } : r);
  const cy = y != null ? r.top + y : r.top + Math.min(r.height, bottom - top) / 2;
  window.scrollTo({ top: Math.max(0, window.scrollY + cy - mid), behavior: 'smooth' });
}

/* sheet contents; refresh = the same selection again after a minute update (detent and scroll kept, the old chart
   stays until the new one has drawn) */
function phSheetRender(refresh, keepTop) {
  const sh = PH.sheet, k = PH.sh.kind; if (!sh || !k) return;
  if (k === 'stock' && !M.bySym[PH.sh.sym]) { phSheetClose(); return; }
  if (k === 'sector' && !M.stocks.some(s => s.sec === PH.sh.sec)) { phSheetClose(); return; }
  // the body on show (a refresh still drawing sits hidden beside it); a newer render retires any older one in flight
  const shown = () => [...sh.querySelectorAll('.sbody')].find(x => x.style.visibility !== 'hidden');
  const tok = PH.sh.tok = (PH.sh.tok || 0) + 1;
  // the stock list keeps its search field (and the keyboard) through a minute update: only the rows redraw
  if (refresh && k === 'list' && PH.sh.redraw && sh.querySelector('.phsearch input')) { const ob = shown(), top = ob ? ob.scrollTop : 0; PH.sh.redraw(); if (ob) ob.scrollTop = top; return; }
  const hd = document.createElement('div'); hd.className = 'shd';
  const bd = document.createElement('div'); bd.className = 'sbody';
  if (k === 'stock') phSheetStock(hd, bd); else if (k === 'sector') phSheetSector(hd, bd); else phSheetList(hd, bd);
  const done = () => {
    if (tok !== PH.sh.tok) { if (bd.parentNode) { phZero(bd); bd.remove(); } return; }   // a newer render owns the sheet
    const ob = shown(), oh = sh.querySelector('.shd');
    const top = refresh ? (ob && ob !== bd ? ob.scrollTop : keepTop || 0) : 0;   // read now: the reader may have scrolled while the chart drew
    if (oh) oh.replaceWith(hd); else sh.insertBefore(hd, sh.firstChild);
    sh.querySelectorAll('.sbody').forEach(x => { if (x !== bd && x !== ob) { phZero(x); x.remove(); } });
    if (ob && ob !== bd) { phZero(ob); ob.replaceWith(bd); } else if (bd.parentNode !== sh) sh.appendChild(bd);
    bd.style.visibility = ''; bd.style.position = '';
    phFitQuote(hd); phFitStats(bd);
    if (PH.sh.open) phDetent(PH.sh.detent, false);
    bd.scrollTop = top;
    const nm = hd.querySelector('.l2 .nm'); if (nm && nm.scrollWidth > nm.clientWidth + 0.5) nm.remove();   // the sector stays whole
    const inp = hd.querySelector('input'); if (inp && !refresh && !('ontouchstart' in window)) inp.focus({ preventScroll: true });
  };
  if (k !== 'stock') { done(); return; }
  // stock: the body is laid out hidden inside the sheet so its chart can draw, then swapped in
  bd.style.visibility = 'hidden'; bd.style.position = 'absolute';
  sh.appendChild(bd);
  const s = M.bySym[PH.sh.sym], w = phSheetW();
  inspectorSpark(bd, s, w, S.dpr, 26, 'phspark');
  obInspectorChart(bd, s, w, 222, 1, S.dpr, true);   // 222: the phone sheet chart (185, the room the two-to-a-line stats freed, then +20%: owner request)
  obLockNote(bd);   // a locked preview: Access Locked on the chart, the Unlock line under it (terminal_locked.js)
  const g2 = bd.querySelector('.g2'); if (g2) bd.appendChild(g2);   // the chart right under the price, the stats below it (owner request)
  const box = bd.querySelector('.ichart');
  if (!refresh || !box || box.firstChild) { done(); return; }
  const t0 = performance.now(), wait = () => { if (tok !== PH.sh.tok || box.firstChild || performance.now() - t0 > 4000 || PH.sh.kind !== 'stock') done(); else setTimeout(wait, 60); };
  wait();
}
function phSheetCtl(hd, steps) {
  const L = PH.sh.list, i = PH.sh.i, n = L ? L.length : 0;
  const c = el('div', 'phctl', hd);
  if (steps && n > 1) {
    c.innerHTML = `<button class="phib" data-act="step" data-d="-1" aria-label="Previous"${i <= 0 ? ' disabled' : ''}><svg viewBox="0 0 20 20"><path d="M12.5 4.5L7 10l5.5 5.5"/></svg></button>` +
      `<button class="phib" data-act="step" data-d="1" aria-label="Next"${i >= n - 1 ? ' disabled' : ''}><svg viewBox="0 0 20 20"><path d="M7.5 4.5L13 10l-5.5 5.5"/></svg></button>`;
  }
  c.insertAdjacentHTML('beforeend', '<button class="phib x" data-act="close" aria-label="Close"><svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg></button>');
}
function phSheetStock(hd, bd) {
  const s = M.bySym[PH.sh.sym], sh = PH.sheet, stt = phStatus(s);
  phSideVars(sh, s.side, s.event);
  const tmp = document.createElement('div'); tmp.innerHTML = inspectorHTML(s);
  const px = tmp.querySelector('.row.px'), g2 = tmp.querySelector('.g2'), mgEl = tmp.querySelector('.h .mg');
  el('div', 'grab', hd);
  const h = el('div', 'h phh', hd);
  h.innerHTML = `${mgEl ? mgEl.outerHTML : ''}<div class="tt"><div class="l1"><span class="t">${s.s}</span></div>` +
    `<div class="l2"><span class="phst ${stt.c}">${stt.pk ? PH_TRI[s.side] : ''}${stt.t}</span><button class="n phsecb" data-act="sector" data-sec="${phEsc(s.sec)}" aria-label="Sector ${phEsc(s.sec)}">${phNameOnly(s) ? `<span class="nm">${phEsc(s.n)} ·</span>` : ''}<u>${phEsc(s.sec)}</u></button></div></div>`;
  phSheetCtl(hd, true);
  // one line under the name (owner request): the price and its move, the jump chips, the ‹ › position (phFitQuote)
  const q = el('div', 'phq', hd);
  if (px) { px.className = 'qv'; q.appendChild(px); }
  // jump chips: walk the stock's chain on the page (only the stations it has)
  const T = PH.tileBy[s.s], bay = PH.bays.find(o => o.s.s === s.s) || (PH.eventBay && PH.eventBay.s.s === s.s);
  const j = el('div', 'phjump', q);
  j.innerHTML = `<button data-act="jump" data-to="flow">Flow</button>` + (T && !bay ? `<button data-act="jump" data-to="tile">Tile</button>` : '') +
    (bay ? `<button data-act="jump" data-to="tile">Tile</button><button data-act="jump" data-to="setup">${s.event ? 'Event' : 'Setup'}</button>` : '');
  if (PH.sh.list && PH.sh.list.length > 1) el('span', 'pos', q, `${PH.sh.i + 1}<i>/</i>${PH.sh.list.length}`);
  if (g2) { if ((sh.clientWidth || window.innerWidth) < 430) g2.classList.add('ph2'); bd.appendChild(g2); }
}
/* the quote line fits one row: a line wider than the sheet stacks the move under the price (the row keeps a chip's
   height), then tightens the chips, and only on the narrowest sheets lets the chips take a second line */
function phFitQuote(hd) {
  const q = hd.querySelector('.phq'); if (!q) return;
  // the parts' own boxes, not scrollWidth: the chips' wider tap areas hang past the edge
  const over = () => { const R = q.getBoundingClientRect().right + 0.5; return [...q.children].some(e => e.getBoundingClientRect().right > R); };
  q.classList.remove('stk', 'tight', 'wrap');
  for (const c of ['stk', 'tight', 'wrap']) { if (!over()) break; q.classList.add(c); }
}
/* narrow sheet stats: one value per half, 11px down to 10px when a value is wider than its half; still too wide
   (a stock without a chart keeps the VWAP price beside its Δ): the cell takes the whole line */
function phFitStats(bd) {
  const g = bd.querySelector('.g2.ph2'); if (!g) return;
  g.querySelectorAll('.row:not(.note)>span:last-child').forEach(v => {
    v.style.fontSize = ''; let fs = 11, n = 8;
    while (v.scrollWidth > v.clientWidth + 0.5 && fs > 10 && n--) { fs -= 0.5; v.style.fontSize = fs + 'px'; }
    if (v.scrollWidth > v.clientWidth + 0.5) { v.style.fontSize = ''; v.parentElement.classList.add('full'); }
  });
}
function phSheetSector(hd, bd) {
  const sec = PH.sh.sec, x = (M.D.sectors || []).find(o => o.sec === sec) || { sec, chg: 0 }, mem = M.stocks.filter(s => s.sec === sec).sort((a, b) => b.c - a.c);
  const up = mem.filter(s => s.c > 0).length, dn = mem.length - up;
  phSideVars(PH.sheet, x.chg >= 0 ? 1 : -1);
  el('div', 'grab', hd);
  el('div', 'h phh sec', hd, `<div class="tt"><div class="l1"><span class="t">${phEsc(sec)}</span><span class="phpc ${x.chg >= 0 ? 'up' : 'dn'}">${pctStr(x.chg)}</span></div><div class="n"><span>${mem.length} STOCKS</span><span class="u">${PH_TRI[1]}${up}</span><span class="d">${PH_TRI[-1]}${dn}</span></div></div>`);
  phSheetCtl(hd, false);
  let strip = ''; mem.forEach(s => { strip += `<i class="${s.c > 0 ? 'u' : 'd'}"></i>`; });
  el('div', 'phad', hd, strip);
  PH.sh.list = mem.map(s => s.s);
  phRows(el('div', 'phlist', bd), mem);
}
const phNameOnly = s => s.n.replace(/[^a-z0-9]/gi, '').toUpperCase() === s.s.replace(/[^A-Z0-9]/g, '') ? '' : s.n;   // a name that only repeats the ticker is left out
function phRows(box, list) {
  let html = '';
  list.forEach(s => {
    const stt = phStatus(s), cls = s.c > 0 ? 'up' : s.c < 0 ? 'dn' : '';
    html += `<button class="phli" data-act="open" data-k="${phEsc(s.s)}"><span class="tk">${s.s}</span><span class="nm">${phEsc(phNameOnly(s))}</span><span class="pc ${s.event ? 'ev' : cls}">${pctStr(s.c)}</span><span class="st ${stt.c}">${stt.pk ? PH_TRI[s.side] : ''}${stt.t}</span></button>`;
  });
  box.innerHTML = html || '<div class="phnone">No stocks match</div>';
}
function phListItems() {
  const f = PH.sh.filter, sd = PH.sh.fside, q = PH.sh.q.trim().toUpperCase();
  let list;
  if (f === 'contenders') list = M.bulls.filter(s => s.sel).sort((a, b) => a.rank - b.rank).concat(M.bears.filter(s => s.sel).sort((a, b) => (a.event - b.event) || (a.rank - b.rank)));
  else if (f === 'setups') list = M.buyPicks.concat(M.sellPicks);
  else if (f === 'event') list = M.stocks.filter(s => s.event);
  else list = M.lanes.slice();
  if (sd) list = list.filter(s => s.side === sd);
  if (q) list = list.filter(s => s.s.includes(q) || s.n.toUpperCase().includes(q) || s.sec.toUpperCase().includes(q));
  return list;
}
function phSheetList(hd, bd) {
  ['--sc', '--hi', '--hot'].forEach(p => PH.sheet.style.removeProperty(p));
  el('div', 'grab', hd);
  const sr = el('div', 'phsearch', hd);
  sr.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.6" cy="8.6" r="5.6"/><path d="M12.8 12.8L17 17"/></svg><input type="search" inputmode="search" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Search ${OB_LOCK ? '' : M.lanes.length + ' '}stocks" aria-label="Search stocks">`;
  phSheetCtl(hd, false);
  const nEv = M.stocks.filter(s => s.event).length, nC = M.selected.length, nP = M.buyPicks.length + M.sellPicks.length;
  const f = el('div', 'phfilt', hd), cur = PH.sh.filter;
  if (PH.sh.fside) { const b = el('button', 'phf side ' + (PH.sh.fside > 0 ? 'up' : 'dn'), f, `${PH_TRI[PH.sh.fside]}${PH.sh.fside > 0 ? 'BULLISH' : 'BEARISH'} ONLY <i>×</i>`); b.dataset.act = 'unside'; b.setAttribute('aria-label', 'Show both sides'); }
  [['all', 'ALL', M.lanes.length], ['contenders', 'CONTENDERS', nC], ['setups', 'SETUPS', nP], ['event', 'EVENT', nEv]].forEach(([k, t, n]) => {
    const b = el('button', 'phf' + (cur === k ? ' on' : ''), f, `${t} <b>${n}</b>`); b.dataset.act = 'filter'; b.dataset.f = k; if (!n) b.disabled = true;
  });
  const lb = el('div', 'phlist', bd);
  const draw = PH.sh.redraw = () => { const L = phListItems(); PH.sh.list = L.map(s => s.s); phRows(lb, L); };
  draw();
  const inp = sr.querySelector('input'); inp.value = PH.sh.q;
  let t = 0; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { PH.sh.q = inp.value; draw(); bd.scrollTop = 0; }, 80); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const L = PH.sh.list; if (L && L.length) phOpenStock(L[0], L, { from: 'list' }); } });
}
function phOnKey(e) {
  if (!S.stacked || !PH.sh.open) return;
  if (e.key === 'Escape') { phSheetClose(); return; }
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowLeft') phStep(-1); else if (e.key === 'ArrowRight') phStep(1);
}

/* ================= phone motion: the build show and the ambient flow (SPEC §7) =================
   Injected by tools/patch_terminal.py right after tools/terminal_phone.js, in the same scope (the page's main script),
   so it shares PH, M, G, S and the desktop's FX helpers (glowSprite, polyPath, pathAt, threadPts, drawTileCanvas,
   shimmerStep / shimmerUpdate, obPulseDraw, easeInOutCubic / easeOutExpo / easeInv).
   Owner rules kept here: motion is always on (Reduce motion is never consulted); the tile order-book shimmer runs only
   while obState() === 'LIVE' (after the close the real order blocks hold still, decorative flow keeps running); the
   build is never disturbed by the pointer (a tap during an intro waits for it to end on its own, a crest scrub starts
   once the market has played; nothing ever speeds an intro up); a jump (rail chip, sheet Setup / Tile) to a section
   that has not played settles what is above it on that side and plays its own intro at once; nothing competes with
   reading: faint, under the nav and the sheet.

   - Build show: every section plays its intro the first time it comes into view (S.risen keeps the key, so a minute
     update, a resize or a theme change never replays it); ↻ in the FLOW header (or the R key) replays every intro.
     A section that has not played sits in its pre state (class phpre on the intro's element, set on every swap).
     Beats mirror the desktop show: crest burst + counts, rail chips pop, sectors light in order; beacon pop, plume
     clip reveal with the scan head, thermometer opens, walls fade in, the crash column's double flash, NOW flash,
     ladder grows, herd impacts and contender flashes at the gate, 210 / 40 pop; slit lights and the fibre front sweeps
     to the rim; tiers build c4 → c3 → c2 tile by tile (book rows growing); each setup bay: reticle locks on, bridge,
     card entrance, ring fills, % counts up, a packet punches the pill.
   - Ambient, in the phone's one rAF loop (phFrame): DOM motion is transform / opacity only (spine comet, node flares,
     packets, sweep band, reticle bounce); canvas FX (flow particles and flashes, lens fibre particles, tile growth,
     crest burst, shimmer) are drawn at ≤30 fps and only for what is on screen; drawing them taking > 8 ms on average
     halves the particles (the time spent, not the frame gap: Low Power Mode runs rAF at 30 fps on any phone); the loop stops while the tab is hidden and sleeps while nothing on screen moves (woken by scroll,
     visibility, selection and intro events, and by a timer for the next comet / sweep); CSS loops pause in
     off-screen sections and spine nodes (class phoff). */
const PX = {
  on: false, runs: new Set(), sprites: null, theme: '', io: null,
  paths: [], parts: [], flowOn: true, lens: {}, lensOn: { 1: true, '-1': true }, flashes: [], zc: null, rev: null,
  last: 0, lastCv: 0, wa: 0, cut: 0, visAt: 0, shimAt: 0, selKey: null, selSet: null,
  comet: { el: null, run: null, next: 0 }, sweep: { el: null, run: null, next: 0 },
  tq: [], tnext: { 1: 0, '-1': 0 }, bq: [], bnext: { 1: 0, '-1': 0 }, tapGo: 0, qw: 0, scrubPend: null,
  awake: false, wakeAt: 0, wt: 0
};
/* the loop sleeps (phFxFrame returns false) while nothing moves; anything that may need frames wakes it */
function phFxWake() {
  if (!PX.on) return;
  PX.wakeAt = performance.now();
  if (PX.awake) { phLoopKick(); return; }
  PX.awake = true; PX.last = 0; phFrame(phFxFrame);
}
const PX_O3 = x => 1 - Math.pow(1 - x, 3);
const phTierKey = t => `tier:${phSd(t.side)}:${t.key}`;

/* ---------------- every swap: sprites, particle paths, layers, pre states, intro triggers ---------------- */
function phFxSwap() {
  const now = performance.now();
  if (!PX.on) {
    PX.on = true; PX.comet.next = now + 2600; PX.sweep.next = now + 6500;
    phFxWake();
    window.addEventListener('keydown', e => {       // R replays the build (the desktop's key)
      if (!S.stacked || e.metaKey || e.ctrlKey || e.altKey || (e.key !== 'r' && e.key !== 'R')) return;
      const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      phReplay();
    });
    window.addEventListener('scroll', phFxWake, { passive: true });
    window.addEventListener('resize', phFxWake, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) phFxWake(); });
    const up = () => { PX.scrubPend = null; };                      // a finger lifted before the market played: no scrub
    document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
    phFxHooks();
  }
  phFxSplitReactor();
  if (!PX.sprites || PX.theme !== PH.theme) {         // glow sprites carry the theme's colours (the light layer remaps them as drawn)
    PX.sprites = { 1: glowSprite(SC[1], 5), '-1': glowSprite(SC[-1], 5), w: glowSprite('232,241,255', 6), a: glowSprite('255,176,32', 5) };
    PX.theme = PH.theme;
  }
  PX.flashes = []; PX.zc = null; PX.rev = null; PX.tq = []; PX.tnext = { 1: 0, '-1': 0 }; PX.bq = []; PX.bnext = { 1: 0, '-1': 0 }; PX.selKey = null;
  PX.comet.run = null; PX.sweep.run = null; PX.visAt = now + 300;
  phFxPaths(); phFxLayers(); phFxPrepAll(); phFxObserve();
  if (PH.flow) PH.drawOverlay(now);
  phFxWake();
}
PH.onSwap.push(phFxSwap);
/* the reactor's two dashed rings turn on the compositor: each ring gets its own <svg> (a CSS box), which rotates */
function phFxSplitReactor() {
  if (!PH.body) return;
  PH.body.querySelectorAll('.reactor svg:not(.phr1):not(.phr2)').forEach(s => {
    const g1 = s.querySelector('g.r1'), g2 = s.querySelector('g.r2'); if (!g1 || !g2) return;
    const s2 = s.cloneNode(false); s2.appendChild(g2); s.after(s2);
    s.classList.add('phr1'); s2.classList.add('phr2');
  });
}
/* hooks into the page layer's pointer paths (same script scope): the crest scrub waits for the market's intro, and a
   jump to a section that has not played plays it at once */
function phFxHooks() {
  if (typeof phScrub === 'function') {
    const scrub0 = phScrub;
    phScrub = function (st, e) {
      if (phMarketBusy()) { PX.scrubPend = { st, x: e.clientX, y: e.clientY, go: scrub0 }; return; }   // the finger is kept
      PX.scrubPend = null; return scrub0(st, e);
    };
  }
  const pulse0 = typeof phPulseBay === 'function' ? phPulseBay : null;
  if (pulse0) {                                         // rail chip: the bay plays now; its accent pulses once it has
    phPulseBay = function (bay) { const run = phFxJumpTo(bay); if (run) phRunAfter(run, () => pulse0(bay)); else pulse0(bay); };
  }
  if (typeof phJump === 'function') {                   // sheet Setup / Tile
    const jump0 = phJump;
    phJump = function (to) {
      try {
        const s = M.bySym[PH.sh.sym];
        if (s && (to === 'tile' || to === 'setup')) {
          let e = null;
          if (to === 'tile') { const T = PH.tileBy[s.s]; e = T && T.el; }
          else { const b = PH.bays.find(o => o.s.s === s.s) || (PH.eventBay && PH.eventBay.s.s === s.s ? PH.eventBay : null); e = b && b.el; }
          const run = phFxJumpTo(e);
          if (run && to === 'setup' && pulse0) phRunAfter(run, () => pulse0(e));
        }
      } catch (x) { console.warn(x); }
      return jump0(to);
    };
  }
}
function phMarketBusy() { return [...PX.runs].some(r => r.key === 'market') || (PH.secs.some(s => s.key === 'market') && !PH.risen.has('market')); }
function phRunAfter(run, fn) { const f0 = run.fin; run.fin = () => { if (f0) f0(); try { fn(); } catch (x) { console.warn(x); } }; }

/* particle paths: the contenders' threads (breakout → NOW) and bars in the flow (≤40 particles), one per fibre in
   each lens band (≤20) */
function phFxPaths() {
  PX.paths = []; PX.parts = []; PX.lens = {};
  const F = PH.flow, r = mulberry32(7);
  if (F) {
    const g0 = G; G = F.Gp;
    try {
      const add = (s, kind, n) => {
        let p;
        if (kind === 'thread') p = polyPath(threadPts(s, Math.min(100, Math.floor((s.ubPlume || s.ub || 0) * 125) + 1)));
        else { const y = G.laneY(s.lane); p = polyPath([[592, y], [690, y]]); }
        if (p.L > 8) PX.paths.push({ kind, s, side: s.side > 0 ? 1 : -1, p, v: kind === 'thread' ? 44 : 80, n });
      };
      const picks = M.selected.filter(s => s.pick && !s.event), rest = M.selected.filter(s => !s.pick && !s.event).sort((a, b) => a.rank - b.rank);
      picks.forEach(s => { add(s, 'thread', 2); add(s, 'bar', 1); });
      let room = 40 - PX.paths.reduce((a, p) => a + p.n, 0);
      rest.forEach(s => { if (room-- > 0) add(s, 'thread', 1); });
    } finally { G = g0; }
    // alternate bullish and bearish (M.selected lists every bull first), so the cap and phGuard's halving, which cut
    // from the end, keep both sides
    const bySide = { 1: [], '-1': [] };
    PX.paths.forEach((pa, i) => { for (let k = 0; k < pa.n; k++) bySide[pa.side].push({ pi: i, d: r() * pa.p.L, a: 0.55 + 0.45 * r() }); });
    for (let k = 0; k < Math.max(bySide[1].length, bySide[-1].length); k++) {
      if (k < bySide[1].length) PX.parts.push(bySide[1][k]);
      if (k < bySide[-1].length) PX.parts.push(bySide[-1][k]);
    }
    if (PX.parts.length > 40) PX.parts.length = 40;
  }
  [1, -1].forEach(side => {
    const L = PH.lens[side]; if (!L) return;
    const paths = [], h = L.rimY - L.slitY;
    L.list.forEach(s => {
      const x0 = L.notch[s.s], x1 = L.land[s.s]; if (x0 == null || x1 == null) return;
      paths.push({ s, p: polyPath(bezPts([[x0, L.slitY + 2], [x0, L.slitY + h * 0.5], [x1, L.rimY - h * 0.45], [x1, L.rimY]], 20)) });
    });
    PX.lens[side] = { L, paths, parts: paths.slice(0, 20).map((pa, i) => ({ pi: i, d: r() * pa.p.L, a: 0.55 + 0.45 * r() })), fl: [] };
  });
}
/* the motion layer's own elements: the spine comet, the sweep band (persistent, fixed), lens overlays, the scan head */
function phFxLayers() {
  PX.comet.el = el('div', 'phcomet', PH.body, '<i></i><b></b>');
  if (!PX.sweep.el || !PX.sweep.el.isConnected) PX.sweep.el = el('div', 'phsweep', PH.root);
  PX.sweep.el.style.opacity = '0';
  [1, -1].forEach(side => { const L = PH.lens[side]; if (L) L.fx = localCanvas(L.el, L.bw, L.bh, S.dpr, 'phlensfx'); });
  const F = PH.flow;
  if (F) { F.scan = el('div', 'phscan', F.el); css(F.scan, { left: F.X(66), top: F.Y(F.Gp.T0 - 8), height: (F.Gp.T1 - F.Gp.T0 + 16) * F.fx }); }
}

/* ---------------- pre states (sections that have not played yet) ---------------- */
function phSpNode(key) { return PH.spine ? PH.spine.nodes.find(n => n.key === key) : null; }
function phWait(key) { const n = phSpNode(key); if (!n) return; n.el.classList.add('phwait'); if (n.cnt) { n.cnt.classList.remove('cntpop'); n.cnt.classList.add('phwait'); } }
function phPopNode(key) { const n = phSpNode(key); if (!n) return; phPop(n.el); if (n.cnt) { n.cnt.classList.remove('phwait'); n.cnt.classList.add('cntpop'); } }
function phPop(n) {
  if (!n) return; n.classList.remove('phwait'); n.classList.add('in');
  const d = n.classList.contains('dia') ? ' rotate(45deg)' : '', b = `translate(-50%,-50%)${d}`;
  if (n.animate) n.animate([{ opacity: 0, transform: b + ' scale(.2)' }, { opacity: 1, transform: b + ' scale(1.7)', offset: 0.5 }, { opacity: 1, transform: b + ' scale(1)' }], { duration: 480, easing: 'ease-out' });
}
function phFlare(n) {
  if (!n || !n.animate) return;
  const d = n.classList.contains('dia') ? ' rotate(45deg)' : '', b = `translate(-50%,-50%)${d}`;
  n.animate([{ transform: b + ' scale(1)' }, { transform: b + ' scale(1.7)', offset: 0.45 }, { transform: b + ' scale(1)' }], { duration: 300, easing: 'ease-out' });
}
function phClipX(F, c, x) { if (c) c.style.clipPath = `inset(0 ${(clamp(c._w - (x - c._x), 0, c._w) * F.fx).toFixed(1)}px 0 0)`; }
function phClipZ(F, x) { const c = F.cv.spine; if (c) c.style.clipPath = `inset(0 ${Math.max(0, F.W - F.X(x)).toFixed(1)}px 0 0)`; }
function phClipAxis(F, f) {
  const a = F.cv.axis; if (!a) return;
  const up = (F.Gp.yT - a._y) * F.fx, dn = (a._y + a._h - F.Gp.yT) * F.fx;
  a.style.clipPath = `inset(${(up * (1 - f)).toFixed(1)}px 0 ${(dn * (1 - f)).toFixed(1)}px 0)`;
}
function phPrepBay(b) {
  if (!b) return;
  b.el.classList.add('phpre');
  const T = b.tile; if (T) { T.built = false; T._st = null; if (T.ctx) T.ctx.clearRect(0, 0, T.w, T.h); }
  const d = b.TK && b.TK.el; if (!d) return;
  d.querySelectorAll('circle.fg').forEach(c => { c.style.strokeDashoffset = c.dataset.c; });
  d.querySelectorAll('.pc[data-v]').forEach(p => { p.textContent = pctStr(0); });
}
function phPrepTier(t) {
  t.el.classList.add('phpre');
  t.tiles.forEach(T => { T.built = false; T._st = null; if (T.ctx) T.ctx.clearRect(0, 0, T.w, T.h); });
}
const PX_PREP = {
  market(sec) {
    sec.el.classList.add('phpre');
    if (PH.crest && PULSE === PH.crest) obPulseDraw(0);           // every dot back at zero, the counts at 0
    phWait('market');
  },
  flow() {
    const F = PH.flow; if (!F) return;
    F.el.classList.add('phpre'); PX.flowOn = false;
    phClipX(F, F.cv.plume, 66); phClipX(F, F.cv.walls, 66); F.cv.walls.style.opacity = '0';
    phClipZ(F, 66); phClipX(F, F.cv.ladder, 584); phClipAxis(F, 0);
    if (F.scan) { F.scan.style.opacity = '0'; F.scan.style.transform = ''; }
    phWait('flow'); phWait('gate');
  },
  branch(sec) {
    const L = sec.lens; if (!L) return;
    L.el.classList.add('phpre'); L.cv.style.clipPath = L.clip('100%'); PX.lensOn[sec.side] = false;
    phWait('lens:' + phSd(sec.side));
  },
  bay(sec) { phPrepBay(sec.bay); if (sec.pick === 1) phWait(phSd(sec.side) + ':setups'); },
  event(sec) { phPrepBay(sec.bay); phWait('event'); }
};
function phFxPrepAll() {
  const body = PH.body; if (!body) return;
  PX.flowOn = true; PX.lensOn = { 1: true, '-1': true };
  if (!window.IntersectionObserver) { PH.secs.forEach(s => PH.risen.add(s.key)); PH.tiers.forEach(t => PH.risen.add(phTierKey(t))); return; }
  body.classList.add('phnoanim');                                   // the pre states land at once (no transition)
  PH.secs.forEach(sec => { if (PH.risen.has(sec.key)) return; try { const f = PX_PREP[sec.kind]; if (f) f(sec); } catch (e) { console.warn(e); } });
  PH.tiers.forEach(t => { if (!PH.risen.has(phTierKey(t))) phPrepTier(t); });
  void body.offsetWidth; body.classList.remove('phnoanim');
}
/* a finished intro: its element back to the page's own styles (no pre state, no entrance classes) */
function phSettle(root) {
  if (!root) return;
  root.classList.remove('phpre', 'go');
  root.querySelectorAll('.in').forEach(e => e.classList.remove('in'));
  root.querySelectorAll('.cntpop').forEach(e => e.classList.remove('cntpop'));
}

/* ---------------- triggers: the first time an intro's element is well in view ---------------- */
function phIntroTarget(sec) {
  if (sec.kind === 'flow') return PH.flow && PH.flow.el;
  if (sec.kind === 'branch') return sec.lens && sec.lens.el;
  if (sec.kind === 'event') return sec.bay && sec.bay.el;
  return sec.el;
}
function phFxObserve() {
  if (!window.IntersectionObserver || !PH.body) return;
  // on-screen flags for what animates on canvas (flow overlay, lens bands, tiles for the shimmer)
  const vo = new IntersectionObserver(ents => ents.forEach(en => { en.target._fxv = en.isIntersecting; phFxWake(); }), { rootMargin: '40px 0px' });
  if (PH.flow) vo.observe(PH.flow.el);
  [1, -1].forEach(s => { if (PH.lens[s]) vo.observe(PH.lens[s].el); });
  PH.tiles.forEach(T => { if (T.el) vo.observe(T.el); });
  PH.obs.push(vo);
  phIntroWatch();
}
function phIntroWatch() {
  if (PX.io) { PX.io.disconnect(); PX.io = null; }
  if (!window.IntersectionObserver || !PH.body) return;
  const tgs = [];
  PH.secs.forEach(sec => { if (PH.risen.has(sec.key)) return; const tg = phIntroTarget(sec); if (tg) { tg._ix = { sec, key: sec.key }; tgs.push(tg); } });
  PH.tiers.forEach(t => { const key = phTierKey(t); if (!PH.risen.has(key)) { t.el._ix = { tier: t, key }; tgs.push(t.el); } });
  if (!tgs.length) return;
  const th = []; for (let i = 0; i <= 20; i++) th.push(i / 20);
  const io = PX.io = new IntersectionObserver(ents => ents.forEach(en => {
    const tg = en.target, rb = en.rootBounds, rh = rb ? rb.height : window.innerHeight, rt = rb ? rb.top : 0;
    // due: most of a short element, or a fifth of the screen of a tall one, is in view; or the reader is already past
    // its start (a restored place, scrolling back up)
    tg._due = en.isIntersecting && (en.intersectionRect.height >= Math.min(en.boundingClientRect.height * 0.85, rh * 0.2) || en.boundingClientRect.top < rt + PH.navH + 8);
    if (tg._due && !tg._dt) tg._dt = setTimeout(() => { tg._dt = 0; if (tg._due) phIntroGo(tg); }, 90);   // not for a fly-past
  }), { threshold: th });
  tgs.forEach(t => io.observe(t));
  PH.obs.push(io);
}
function phIntroGo(tg) {
  const ix = tg._ix; if (!ix || !PH.body || !PH.body.contains(tg) || PH.risen.has(ix.key)) return;
  tg._ix = null; if (PX.io) PX.io.unobserve(tg);
  PH.risen.add(ix.key);
  if (ix.tier) { PX.tq.push(ix.tier); phFxWake(); return; }
  const sec = ix.sec; sec.risen = true;
  if (sec.kind === 'bay' || sec.kind === 'event') { PX.bq.push(sec); phFxWake(); return; }   // after the tiers above them
  const f = PH.intro[sec.kind];
  try { if (f) f(sec); } catch (e) { console.warn(e); phUnPre(sec); }
}
/* an intro that could not run: the section is shown final */
function phUnPre(sec) {
  if (sec.kind === 'flow') { phSettleFlow(); return; }
  if (sec.kind === 'branch' && sec.lens) { sec.lens.cv.style.clipPath = ''; phSettle(sec.lens.el); PX.lensOn[sec.side] = true; return; }
  if (sec.bay) { if (sec.bay.tile) phGrowDone([sec.bay.tile]); phSettle(sec.bay.el); return; }
  phSettle(sec.el);
}
/* a jump to a tier or a setup bay that has not played: everything above it on that side settles at once (final state,
   off the queue) and its own intro starts now, so the jump never lands on a section still waiting its turn. Returns
   the target's run (null when it has already played) */
function phFxJumpTo(elm) {
  if (!elm || !PH.body || !PH.body.contains(elm)) return null;
  let tg = null;
  const t0 = PH.tiers.find(t => t.el.contains(elm));
  if (t0) tg = { key: phTierKey(t0), side: t0.side > 0 ? 1 : -1, el: t0.el, tier: t0 };
  else {
    const sec = PH.secs.find(s => (s.kind === 'bay' || s.kind === 'event') && s.bay && s.bay.el.contains(elm));
    if (sec) tg = { key: sec.key, side: (sec.side || -1) > 0 ? 1 : -1, el: sec.bay.el, sec };
  }
  if (!tg) return null;
  const runOf = key => [...PX.runs].find(r => r.key === key);
  const queued = tg.tier ? PX.tq.includes(tg.tier) : PX.bq.includes(tg.sec);
  const own = runOf(tg.key); if (own) return own;
  if (PH.risen.has(tg.key) && !queued) return null;
  const above = n => !!(n.compareDocumentPosition(tg.el) & Node.DOCUMENT_POSITION_FOLLOWING);
  const drop = n => { n._ix = null; clearTimeout(n._dt); n._dt = 0; if (PX.io) PX.io.unobserve(n); };
  const unwait = key => { const n = phSpNode(key); if (!n) return; n.el.classList.remove('phwait'); if (n.cnt) n.cnt.classList.remove('phwait'); };
  const settle = (key, n, fin) => {
    const r = runOf(key); if (r) { phRunEnd(r); return; }
    PH.risen.add(key); drop(n); fin();
  };
  PH.secs.forEach(sec => {
    const side = (sec.side || -1) > 0 ? 1 : -1;
    if (side !== tg.side || !(sec.kind === 'branch' || sec.kind === 'bay' || sec.kind === 'event') || sec.key === tg.key) return;
    const n = phIntroTarget(sec); if (!n || !above(n)) return;
    const q = PX.bq.indexOf(sec); if (q >= 0) PX.bq.splice(q, 1);
    if (PH.risen.has(sec.key) && q < 0 && !runOf(sec.key)) return;
    sec.risen = true;
    settle(sec.key, n, () => {
      phUnPre(sec);
      unwait(sec.kind === 'branch' ? 'lens:' + phSd(side) : sec.kind === 'event' ? 'event' : sec.pick === 1 ? phSd(side) + ':setups' : '');
    });
  });
  PH.tiers.forEach(t => {
    if ((t.side > 0 ? 1 : -1) !== tg.side || t === tg.tier || !above(t.el)) return;
    const key = phTierKey(t), q = PX.tq.indexOf(t); if (q >= 0) PX.tq.splice(q, 1);
    if (PH.risen.has(key) && q < 0 && !runOf(key)) return;
    settle(key, t.el, () => { phGrowDone(t.tiles); phSettle(t.el); });
  });
  // the target itself: off the queue, its intro now
  const now = performance.now();
  PH.risen.add(tg.key);
  if (tg.tier) { const q = PX.tq.indexOf(tg.tier); if (q >= 0) PX.tq.splice(q, 1); drop(tg.el); phTierIntro(tg.tier, now); }
  else {
    const sec = tg.sec, q = PX.bq.indexOf(sec); if (q >= 0) PX.bq.splice(q, 1);
    drop(phIntroTarget(sec)); sec.risen = true; PX.bnext[tg.side] = now + 90;
    try { PH.intro[sec.kind](sec); } catch (e) { console.warn(e); phUnPre(sec); }
  }
  phFxWake();
  return runOf(tg.key) || null;
}

/* ---------------- the intro runner: timed beats + tweens (always at their own pace) ---------------- */
function phRun(key, dur, build, fin) {
  const run = { key, dur, t0: performance.now(), base: 0, rate: 1, t: 0, ev: [], tw: [], fired: 0, frame: null, fin };
  build((t, fn) => run.ev.push({ t, fn }), (t0, d, fn, ease, cv) => run.tw.push({ t0, d, fn, ease: ease || (x => x), cv: !!cv, done: false }), run);
  run.ev.sort((a, b) => a.t - b.t);
  PX.runs.add(run); phFxWake();
  phRunStep(run, run.t0, true);                                    // the first beat lands at once
  return run;
}
function phRunStep(run, now, cv) {
  const t = run.t = run.base + (now - run.t0) * run.rate;
  while (run.fired < run.ev.length && run.ev[run.fired].t <= t) { const e = run.ev[run.fired++]; try { e.fn(e.t); } catch (x) { console.warn(x); } }
  run.tw.forEach(w => {
    if (w.done || t < w.t0) return;
    const f = clamp((t - w.t0) / w.d, 0, 1); if (f < 1 && w.cv && !cv) return;   // canvas tweens: ≤30 fps
    try { w.fn(w.ease(f)); } catch (x) { console.warn(x); } if (f >= 1) w.done = true;
  });
  if (run.frame) { try { run.frame(t, cv); } catch (x) { console.warn(x); } }
  if (t >= run.dur) phRunEnd(run);
}
function phRunEnd(run) {
  if (!PX.runs.has(run)) return;
  PX.runs.delete(run);
  while (run.fired < run.ev.length) { const e = run.ev[run.fired++]; try { e.fn(e.t); } catch (x) { console.warn(x); } }
  run.tw.forEach(w => { if (!w.done) { try { w.fn(w.ease(1)); } catch (x) { } w.done = true; } });
  if (run.fin) { try { run.fin(); } catch (x) { console.warn(x); } }
}
PH.introBusy = () => { const b = PX.runs.size > 0 || PX.tq.length > 0 || PX.bq.length > 0; if (b) phFxWake(); return b; };
/* a tap during an intro waits (PH.holdUntil) for the intros playing now to end on their own: nothing is sped up. It
   waits once: when it comes back it goes, even if the cascade has started the next intro. Only queued intros (about
   to start): it looks again shortly, for ≤ ~0.9 s */
PH.hurry = () => {
  const now = performance.now();
  if (now < PX.tapGo) return;                                        // this tap has had its wait
  let end = 0;
  PX.runs.forEach(run => { end = Math.max(end, run.t0 + (run.dur - run.base) / run.rate); });
  if (end > now) { PX.qw = 0; PH.holdUntil = Math.max(PH.holdUntil, end + 40); PX.tapGo = PH.holdUntil + 300; return; }
  if (!PX.tq.length && !PX.bq.length) return;
  if (!PX.qw || now - PX.qw > 2500) PX.qw = now;
  if (now - PX.qw < 900) PH.holdUntil = Math.max(PH.holdUntil, now + 120); else { PX.qw = 0; PX.tapGo = now + 300; }
};

/* tile book rows grow like the desktop column build (6 ms a row + a 220 ms ease), drawn at ≤30 fps */
function phGrow(Ts, t) {
  Ts.forEach(T => {
    if (T.built || T._st == null || !T.ctx) return;
    const ms = t - T._st;
    if (ms > 6 * (T.rd ? T.rd.rows : 20) + 400) { T.built = true; drawTileCanvas(T, 1e9); } else drawTileCanvas(T, Math.max(0, ms));
  });
}
function phGrowDone(Ts) { Ts.forEach(T => { if (T.built) return; T.built = true; T._st = null; if (T.ctx) drawTileCanvas(T, 1e9); }); }

/* ---------------- the intros ---------------- */
PH.intro.market = sec => {
  const root = sec.el, Z = PH.crest, chips = [...root.querySelectorAll('.phpick')], sch = [...root.querySelectorAll('.schips .chip')];
  const react = root.querySelector('.phreact'), badge = root.querySelector('.phrailhd .phcnt');
  phRun('market', Math.max(1500, 560 + sch.length * 28 + 380), (at, tw) => {
    at(0, () => phPopNode('market'));
    if (Z) tw(0, 1250, f => { if (PULSE === Z) obPulseDraw(f); }, easeInOutCubic, true);   // dots burst out of zero, counts count up, callouts fade in
    at(180, () => { if (react) react.classList.add('in'); if (badge) badge.classList.add('cntpop'); });
    chips.forEach((c, i) => at(280 + i * 55, () => c.classList.add('in')));
    sch.forEach((c, i) => at(560 + i * 28, () => c.classList.add('in')));
  }, () => {
    if (Z && PULSE === Z) obPulseDraw(1); phSettle(root);
    const p = PX.scrubPend; PX.scrubPend = null;                    // a finger that came during the show scrubs now
    if (p && PH.finger && p.st.crest && p.st.crest.isConnected) { try { p.go(p.st, { clientX: p.x, clientY: p.y }); } catch (e) { console.warn(e); } }
  });
};
PH.intro.flow = sec => {
  const F = PH.flow; if (!F) return;
  const Gp = F.Gp, cv = F.cv, box = F.el, X = F.X, Y = F.Y, T0 = 150, TD = 1600, xOf = f => 66 + 524 * f;
  const fl = (x, y, r, rgb, dur, a, dl) => PX.flashes.push({ x, y, r, rgb, t0: performance.now() + (dl || 0), dur, a });
  const rect = (rc, rgb, dur, a) => PX.flashes.push({ rect: rc, rgb, t0: performance.now(), dur, a });
  const ax = cv.axis, yz = Y(Gp.yT), up = (Gp.yT - ax._y) * F.fx, dn = (ax._y + ax._h - Gp.yT) * F.fx;
  const pb = M.bySym[M.eventSym], pg = pb && pb.event ? obEventGeo(pb, Gp.Q) : null;
  phRun('flow', 2950, (at, tw) => {
    at(0, () => { phPop(F.node.beacon); fl(66, Gp.yT, 40, '232,241,255', 600, 1); });
    // the replay: plume, walls and the zero split open left → right behind the scan head (09:15 → NOW)
    tw(T0, TD, f => { const x = xOf(f); phClipX(F, cv.plume, x); phClipX(F, cv.walls, x); phClipZ(F, x); if (F.scan) F.scan.style.transform = `translate3d(${(X(x) - X(66)).toFixed(1)}px,0,0)`; }, easeInOutCubic);
    tw(T0, 160, f => { if (F.scan) F.scan.style.opacity = f.toFixed(3); });
    tw(T0 + TD - 120, 260, f => { if (F.scan) F.scan.style.opacity = (1 - f).toFixed(3); });
    tw(T0, TD, f => phClipAxis(F, f), easeOutExpo);                  // the thermometer opens outward from zero
    tw(T0, 700, f => { cv.walls.style.opacity = f.toFixed(3); });
    box.querySelectorAll('.phaxis .lb').forEach(l => {
      const ly = parseFloat(l.style.top) + 6, d = clamp(ly < yz ? (yz - ly) / Math.max(1, up) : (ly - yz) / Math.max(1, dn), 0, 0.999);
      at(T0 + TD * easeInv(easeOutExpo, d), () => l.classList.add('in'));
    });
    at(T0 + 700, () => { const s = box.querySelector('.phaxis svg'); if (s) s.classList.add('in'); });
    // hour labels appear as the scan head passes them
    const x0 = X(66), x1 = X(590);
    box.querySelectorAll('.phhours i').forEach(tk => {
      const x = parseFloat(tk.style.left), lb = tk.previousElementSibling;
      at(T0 + TD * easeInv(easeInOutCubic, clamp((x - x0) / (x1 - x0), 0, 0.999)), () => { tk.classList.add('in'); if (lb) lb.classList.add('in'); });
    });
    if (pg) {                                                       // the event's biggest real 3-minute move: amber double flash
      const t = T0 + TD * easeInv(easeInOutCubic, clamp((pg.x - 66) / 524, 0, 0.999)), rc = [pg.x - 2, pg.y0 - 2, 4, Math.max(6, pg.y1 - pg.y0 + 4)];
      at(t, () => rect(rc, '255,176,32', 180, 0.9)); at(t + 260, () => rect(rc, '255,176,32', 180, 0.9));
      at(t + 300, () => { const c = box.querySelector('.phcrash'); if (c) c.classList.add('in'); });
    }
    at(1650, () => {                                                // NOW
      F.nowline.classList.add('in'); F.nowglow.classList.add('in'); phPop(F.node.now);
      rect([586, Gp.T0 - 8, 9, Gp.T1 - Gp.T0 + 8], '232,241,255', 420, PH.theme === 'light' ? 0.26 : 0.5);   // light: the additive white lands as indigo, so softer
      F.cnt.all.classList.add('cntpop'); phPopNode('flow');
    });
    tw(1750, 600, f => { phClipX(F, cv.ladder, 584 + 118 * f); phClipZ(F, 590 + 100 * f); }, PX_O3);   // the ladder grows
    at(2070, () => {                                                // herd impacts: every mover outside the top 20 (±1%+), bigger first
      const mv = M.lanes.map((s, k) => ({ s, k })).filter(o => !o.s.sel && Math.abs(o.s.c) >= 1), mx = Math.max(1, ...mv.map(o => Math.abs(o.s.c)));
      mv.forEach(({ s, k }) => fl(686, Gp.laneY(k), 6, s.side > 0 ? '30,158,110' : '194,58,82', 220, 0.55, 260 * (1 - Math.abs(s.c) / mx)));
    });
    at(2300, () => {                                                // the contenders flash at their windows: the gate
      M.selected.forEach((s, i) => fl(690, Gp.laneY(s.lane), 8, s.event ? '255,176,32' : SC[s.side], 160, 1, i * 4));
      phPop(F.node.gate); F.cnt.gate.classList.add('cntpop'); phPopNode('gate');
      box.querySelectorAll('.gwin, .phwin').forEach(w => w.classList.add('in'));
    });
  }, phSettleFlow);
};
function phSettleFlow() {
  const F = PH.flow; if (!F) return;
  [F.cv.plume, F.cv.walls, F.cv.ladder, F.cv.axis, F.cv.spine].forEach(c => { if (c) { c.style.clipPath = ''; c.style.opacity = ''; } });
  if (F.scan) F.scan.style.opacity = '0';
  phSettle(F.el); PX.flowOn = true;
}
PH.intro.branch = sec => {
  const L = sec.lens, side = sec.side; if (!L) return;
  const P = PX.lens[side], slitB = L.h - (L.slitY + 7);
  phRun(sec.key, 820, (at, tw) => {
    at(0, () => {                                                   // the slit lights
      L.cv.style.clipPath = L.clip(slitB.toFixed(1) + 'px'); phPopNode('lens:' + phSd(side));
      if (P) P.fl.push({ slit: true, t0: performance.now(), dur: 460, a: 1 });
    });
    tw(90, 520, f => { L.cv.style.clipPath = L.clip((slitB * (1 - f)).toFixed(1) + 'px'); }, PX_O3);   // the fibre front sweeps to the rim
    at(560, () => {                                                 // and lands
      if (P) P.paths.forEach((pa, i) => { const e = pa.p.pts[pa.p.pts.length - 1]; P.fl.push({ x: e[0], y: e[1], r: pa.s.pick ? 9 : 6, rgb: pa.s.event ? '255,176,32' : SC[side], t0: performance.now() + i * 8, dur: 280, a: 0.8 }); });
    });
  }, () => { L.cv.style.clipPath = ''; phSettle(L.el); PX.lensOn[side] = true; });
};
/* each branch builds in funnel order, like the desktop show: the fibre front reaches the rim, then the tiers
   c4 → c3 → c2, then the setup bays (#1 → #3, 90 ms apart) and the event; whatever is on screen together cascades */
function phLensBusy(side) {
  const L = PH.lens[side], lk = 'branch:' + phSd(side);
  return [...PX.runs].some(r => r.key === lk) || !!(L && L.el._due && !PH.risen.has(lk));
}
function phPump(now) {
  for (let i = 0; i < PX.tq.length; i++) {
    const t = PX.tq[i];
    if (phLensBusy(t.side) || now < PX.tnext[t.side]) continue;      // the fibres still sweep / the tier above still builds
    PX.tq.splice(i--, 1);
    phTierIntro(t, now);
  }
  const held = new Set();                                            // one side's bays start in page order
  for (let i = 0; i < PX.bq.length; i++) {
    const sec = PX.bq[i], side = sec.side || -1;
    if (held.has(side)) continue;
    const tiersDue = PX.tq.some(t => t.side === side) || PH.tiers.some(t => t.side === side && t.el._due && !PH.risen.has(phTierKey(t)));
    if (phLensBusy(side) || tiersDue || now < PX.tnext[side] || now < PX.bnext[side]) { held.add(side); continue; }
    PX.bq.splice(i--, 1); held.add(side);
    PX.bnext[side] = now + 90;
    try { PH.intro[sec.kind](sec); } catch (e) { console.warn(e); phUnPre(sec); }
  }
}
function phTierIntro(t, now) {
  const Ts = t.tiles, n = Ts.length, rows = Math.max(20, ...Ts.map(T => T.rd ? T.rd.rows : 20));
  PX.tnext[t.side] = now + 60 + (n - 1) * 25 + 170;
  phRun(phTierKey(t), 60 + (n - 1) * 25 + 6 * rows + 520, (at, tw, run) => {
    at(0, () => t.el.classList.add('go'));                           // the tier's header and echo brackets
    Ts.forEach((T, i) => at(60 + i * 25, ts => { T.el.classList.add('in'); T._st = ts; }));   // rank order, 25 ms apart
    run.frame = (tt, cv) => { if (cv) phGrow(Ts, tt); };
  }, () => { phGrowDone(Ts); phSettle(t.el); });
}
PH.intro.bay = sec => {
  const b = sec.bay; if (!b) return;
  const T = b.tile, card = b.TK && b.TK.el, pcs = card ? [...card.querySelectorAll('.pc[data-v]')] : [];
  phRun(sec.key, 1560, (at, tw, run) => {
    if (b.pick === 1) at(0, () => phPopNode(phSd(b.side) + ':setups'));
    at(0, ts => { if (T) { T.el.classList.add('in'); T._st = ts; } });
    run.frame = (t, cv) => { if (cv && T) phGrow([T], t); };
    at(260, () => { if (b.ret) b.ret.classList.add('in'); phLock(T); });          // the reticle locks on
    at(380, () => { if (b.bridge) b.bridge.classList.add('in'); });                // the bridge
    at(470, () => {                                                                // the card, its ring, a packet punches the pill
      if (!card) return;
      card.classList.add('in');
      card.querySelectorAll('circle.fg').forEach(c => { const C = +c.dataset.c, v = +c.dataset.v; c.style.strokeDashoffset = (C * (1 - v / 100)).toFixed(2); });
      phPacket(b, 60, () => { const p = card.querySelector('.pill'); if (p && p.animate) p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' }); });
    });
    tw(570, 500, f => pcs.forEach(p => { p.textContent = pctStr(+p.dataset.v * f); }), PX_O3);   // % counts up
  }, () => { if (T) phGrowDone([T]); phSettle(b.el); });
};
PH.intro.event = sec => {
  const b = sec.bay; if (!b) return;
  const T = b.tile, an = b.el.querySelector('.anom');
  phRun('event', 1250, (at, tw, run) => {
    at(0, ts => { phPopNode('event'); if (T) { T.el.classList.add('in'); T._st = ts; } });
    run.frame = (t, cv) => { if (cv && T) phGrow([T], t); };
    at(220, () => { if (b.bridge) b.bridge.classList.add('in'); });
    at(320, () => { if (an) an.classList.add('in'); });
    at(560, () => { if (an) { an.classList.remove('flick'); void an.offsetWidth; an.classList.add('flick'); } });   // blinks twice
  }, () => { if (T) phGrowDone([T]); phSettle(b.el); });
};
function phLock(T) {
  if (!T || !T.el) return;
  const f = el('i', 'phlock', T.el);
  if (!f.animate) { f.remove(); return; }
  f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out' }).onfinish = () => f.remove();
}
/* a packet runs down a bay's bridge into its card; the card's accent pulses when it lands */
function phPacket(b, delay, onLand) {
  const br = b.bridge, card = b.TK && b.TK.el; if (!br || !br.isConnected || !br.animate) return;
  const r = br.getBoundingClientRect(); if (r.bottom < -40 || r.top > window.innerHeight + 40) return;
  const hz = br.classList.contains('h'), len = hz ? r.width : r.height, pk = el('i', 'phpk', br);
  const a = pk.animate([{ transform: 'translate3d(0,0,0)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: hz ? `translate3d(${len}px,0,0)` : `translate3d(0,${len}px,0)`, opacity: 1 }],
    { duration: 220, delay: delay || 0, easing: 'ease-in', fill: 'backwards' });
  a.onfinish = () => {
    pk.remove();
    const acc = card && card.querySelector('.acc'); if (acc && acc.animate) acc.animate([{ opacity: 0.5 }, { opacity: 1, offset: 0.5 }, { opacity: 0.75 }], { duration: 900, easing: 'ease-in-out' });
    if (onLand) onLand();
  };
}

/* ---------------- replay: every section plays its intro again (those in view now, the rest on the way down) ---------------- */
function phReplay(btn) {
  if (!PH.body || !S.stacked) return;
  if (btn && btn.animate) { const s = btn.querySelector('svg'); if (s) s.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-360deg)' }], { duration: 700, easing: 'cubic-bezier(.3,.7,.2,1)' }); }
  [...PX.runs].forEach(phRunEnd);
  if (PH.sh.open) phSheetClose(); else if (PH.sel) phSelect(null);
  PH.risen.clear(); PH.secs.forEach(s => { s.risen = false; });
  PX.tq = []; PX.tnext = { 1: 0, '-1': 0 }; PX.bq = []; PX.bnext = { 1: 0, '-1': 0 }; PX.flashes = []; PX.zc = null; PX.comet.run = null;
  if (PX.comet.el) PX.comet.el.style.opacity = '0';
  phFxPrepAll(); phIntroWatch();
  if (PH.flow) PH.drawOverlay(performance.now());
}

/* ---------------- the frame: intros, then the ambient flow of what is on screen ---------------- */
function phFxFrame(now) {
  let need = true;
  try {
    if (!PH.body || !S.stacked) { PX.awake = false; return false; }
    const dt = Math.min(64, now - (PX.last || now)); PX.last = now;
    const cv = now - PX.lastCv >= 30, cdt = cv ? Math.min(100, now - (PX.lastCv || now)) : 0;
    if (cv) PX.lastCv = now;
    PX.runs.forEach(run => phRunStep(run, now, cv));
    if (PX.tq.length || PX.bq.length) phPump(now);
    if (now > PX.visAt) { PX.visAt = now + 250; phFxVisSync(); }
    phComet(now); phSweep(now);
    // what still moves: intros (running or queued), the comet / sweep, a scroll's tail (visibility settles), the flow
    // and lens layers in view with particles, flashes, a brush or a reverse pulse, the LIVE shimmer on tiles in view
    const F = PH.flow, fv = !!(F && F.el._fxv);
    const flowNeed = fv && ((PX.flowOn && PX.parts.length > 0) || PX.flashes.length > 0 || !!PX.zc || !!PX.rev || !!PH.sel);
    const lensNeed = {};
    [1, -1].forEach(side => { const P = PX.lens[side]; lensNeed[side] = !!(P && P.L.el._fxv && ((PX.lensOn[side] && P.parts.length > 0) || P.fl.length > 0 || (PX.rev && PX.rev.side === side))); });
    const live = obState() === 'LIVE';
    need = PX.runs.size > 0 || PX.tq.length > 0 || PX.bq.length > 0 || !!PX.comet.run || !!PX.sweep.run || now - PX.wakeAt < 400 ||
      flowNeed || lensNeed[1] || lensNeed[-1] || (live && PX.shimOn);
    if (cv) {
      phGuard(now);
      const w0 = performance.now();
      if (fv && (flowNeed || PX.flowDirty)) {                          // one more draw after the last moving frame clears it
        if (PX.flowOn) PX.parts.forEach(pt => { const pa = PX.paths[pt.pi]; if (!pa) return; pt.d += pa.v * cdt / 1000; if (pt.d >= pa.p.L) pt.d -= pa.p.L; });
        PH.drawOverlay(now); PX.flowDirty = flowNeed;
      }
      [1, -1].forEach(side => { const P = PX.lens[side]; if (P && P.L.el._fxv && (lensNeed[side] || P.dirty)) { phLensStep(P, side, cdt, now); P.dirty = lensNeed[side]; } });
      PX.shimOn = live && phShimmer(now);                                // the real order blocks hold still after the close
      if (PX.shimOn) need = true;
      PX.wa = PX.wa * 0.9 + (performance.now() - w0) * 0.1;            // the canvas work of this draw, for phGuard
    }
  } catch (e) { console.warn(e); }
  const F = PH.flow;
  if (need || (F && F.el._fxv && PX.flowDirty) || [1, -1].some(side => { const P = PX.lens[side]; return P && P.dirty && P.L.el._fxv; })) return true;
  // asleep until something moves again: scroll, visibility, selection, an intro, or the next comet / sweep
  PX.awake = false; PX.last = 0;
  clearTimeout(PX.wt);
  PX.wt = setTimeout(phFxWake, Math.max(50, Math.min(PX.comet.next, PX.sweep.next) - now + 5));
  return false;
}
/* CSS loops (NOW glow, motes, reactor, sheen, chart ripples, the market beacon's ring) pause in sections and spine
   nodes that are off screen */
function phFxVisSync() {
  PH.secs.forEach(sec => { const off = !sec.vis; if (sec._off !== off) { sec._off = off; sec.el.classList.toggle('phoff', off); } });
  const sp = PH.spine; if (!sp || !PH.body) return;
  const top = PH.body.getBoundingClientRect().top, vh = window.innerHeight;
  sp.nodes.forEach(n => { const y = top + n.y, off = y < -60 || y > vh + 60; if (n._off !== off) { n._off = off; n.el.classList.toggle('phoff', off); } });
}
function phGuard(now) {
  if (PX.wa <= 8 || now - PX.cut < 2500) return;                    // a slow phone: half the particles (alternating sides)
  PX.cut = now;
  if (PX.parts.length > 8) PX.parts.length = Math.ceil(PX.parts.length / 2);
  [1, -1].forEach(s => { const P = PX.lens[s]; if (P && P.parts.length > 5) P.parts.length = Math.ceil(P.parts.length / 2); });
}
function phHot() {
  const h = PH.sel; if (!h) return null;
  if (PX.selKey !== h) { PX.selKey = h; PX.selSet = h.kind === 'sector' ? new Set(M.stocks.filter(s => s.sec === h.sec).map(s => s.s)) : new Set([h.sym]); }
  return PX.selSet;
}
/* the flow overlay, under the brush chain: particles along the contenders' threads and bars, the comet's run along
   the zero split, flashes, the reverse pulse of a newly selected stock (design coords of the phone layout) */
PH.overUnder = (ctx, now, F) => {
  const sp = PX.sprites; if (!sp) return;
  const k = S.dpr, fx = F.fx;
  ctx.setTransform(k * fx, 0, 0, k * fx, k * (F.AX - 66 * fx), k * (F.padT - F.yO * fx));
  ctx.globalCompositeOperation = 'lighter';                          // set before any style: the light layer maps additive light
  const hot = phHot();
  if (PX.flowOn) PX.parts.forEach(pt => {
    const pa = PX.paths[pt.pi]; if (!pa) return;
    const q = pathAt(pa.p, pt.d), sz = pa.kind === 'bar' ? 11 : 13, fade = Math.min(1, pt.d / 14, (pa.p.L - pt.d) / 14);
    ctx.globalAlpha = Math.max(0, pt.a * fade * (pa.kind === 'thread' ? 0.62 : 0.85) * (hot && !hot.has(pa.s.s) ? 0.28 : 1));
    ctx.drawImage(sp[pa.side], q[0] - sz / 2, q[1] - sz / 2, sz, sz);
  });
  if (PX.zc) {
    const q = (now - PX.zc.t0) / 1100;
    if (q > 1) PX.zc = null;
    else {
      const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2, hx = 66 + 624 * e, y = F.Gp.yT;
      if (!PX.zc.n && hx >= 590) { PX.zc.n = 1; phFlare(F.node.now); }
      if (!PX.zc.g && hx >= 688) { PX.zc.g = 1; phFlare(F.node.gate); }
      for (let i = 0; i < 18; i++) { const x = hx - i * 5; if (x < 66) break; ctx.globalAlpha = (1 - i / 18) * 0.9 * (hot ? 0.45 : 1); const s = 17 - i * 0.55; ctx.drawImage(sp.w, x - s / 2, y - s / 2, s, s); }
    }
  }
  PX.flashes = PX.flashes.filter(f => {
    const q = (now - f.t0) / f.dur; if (q > 1) return false; if (q < 0) return true;
    ctx.globalAlpha = f.a * (1 - q);
    if (f.rect) { ctx.fillStyle = `rgba(${f.rgb},1)`; ctx.fillRect(f.rect[0], f.rect[1], f.rect[2], f.rect[3]); return true; }
    const r = f.r * (0.6 + 0.8 * q), g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, `rgba(${f.rgb},.8)`); g.addColorStop(1, `rgba(${f.rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(f.x - r, f.y - r, 2 * r, 2 * r); return true;
  });
  const rv = PX.rev;
  if (rv) {
    const q = (now - rv.t0) / 500;
    if (q > 1) { if (q > 2) PX.rev = null; }
    else { const p = pathAt(rv.p, rv.p.L * q); ctx.globalAlpha = 1; ctx.drawImage(sp.w, p[0] - 12, p[1] - 12, 24, 24); ctx.drawImage(sp[rv.side], p[0] - 14, p[1] - 14, 28, 28); }
  }
  ctx.globalAlpha = 1;
};
/* a newly selected stock: a bright pulse runs its chain backwards (the desktop's reverse pulse): NOW → 09:15 in the
   flow, and its fibre from the rim back up to the slit */
PH.onSelect.push(h => {
  PX.rev = null; const F = PH.flow; phFxWake();
  if (!h || h.kind !== 'stock' || !F) return;
  const s = M.bySym[h.sym]; if (!s) return;
  const g0 = G; G = F.Gp;
  try {
    const y = G.laneY(s.lane), pts = threadPts(s, 0).concat([[590, y], [s.sel ? 690 : 592 + ladderLen(M, s), y]]);
    PX.rev = { sym: s.s, side: s.side > 0 ? 1 : -1, t0: performance.now(), p: polyPath(pts.slice().reverse()) };
  } finally { G = g0; }
  phFxWake();
});
/* a lens band's own layer: one particle per fibre (slit → rim, a small landing flash), the slit's flashes */
function phLensStep(P, side, dt, now) {
  const L = P.L, o = L.fx, sp = PX.sprites; if (!o || !sp || !o.cv.isConnected) return;
  const ctx = o.ctx, k = S.dpr, hot = phHot(), rgb = SC[side];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, o.cv.width, o.cv.height); L.tf(ctx, k);
  ctx.globalCompositeOperation = 'lighter';
  if (PX.lensOn[side]) P.parts.forEach(pt => {
    const pa = P.paths[pt.pi]; if (!pa) return;
    pt.d += 44 * dt / 1000;
    if (pt.d >= pa.p.L) {
      pt.d -= pa.p.L;
      if (!hot || hot.has(pa.s.s)) { const e = pa.p.pts[pa.p.pts.length - 1]; P.fl.push({ x: e[0], y: e[1], r: 5, rgb: pa.s.event ? '255,176,32' : rgb, t0: now, dur: 240, a: 0.45 }); }
    }
    const q = pathAt(pa.p, pt.d), fade = Math.min(1, pt.d / 8, (pa.p.L - pt.d) / 8), sz = pa.s.pick ? 8.5 : 7;
    ctx.globalAlpha = Math.max(0, pt.a * fade * 0.85 * (hot && !hot.has(pa.s.s) ? 0.25 : 1));
    ctx.drawImage(pa.s.event ? sp.a : sp[side], q[0] - sz / 2, q[1] - sz / 2, sz, sz);
  });
  P.fl = P.fl.filter(f => {
    const q = (now - f.t0) / f.dur; if (q > 1) return false; if (q < 0) return true;
    ctx.globalAlpha = f.a * (1 - q);
    if (f.slit) {
      const g = ctx.createLinearGradient(L.sx0 - 8, 0, L.sx1 + 8, 0);
      g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.5, 'rgba(255,255,255,.9)'); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(L.sx0 - 8, L.slitY - 3, L.sx1 - L.sx0 + 16, 6); return true;
    }
    const r = f.r * (0.6 + 0.8 * q), g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, `rgba(${f.rgb},.8)`); g.addColorStop(1, `rgba(${f.rgb},0)`);
    ctx.fillStyle = g; ctx.fillRect(f.x - r, f.y - r, 2 * r, 2 * r); return true;
  });
  const rv = PX.rev;
  if (rv && rv.side === side) {
    const q = (now - rv.t0) / 420, pa = q <= 1 && P.paths.find(x => x.s.s === rv.sym);
    if (pa) { const p = pathAt(pa.p, pa.p.L * (1 - q)); ctx.globalAlpha = 1; ctx.drawImage(sp.w, p[0] - 7, p[1] - 7, 14, 14); ctx.drawImage(sp[side], p[0] - 9, p[1] - 9, 18, 18); }
  }
  ctx.globalAlpha = 1;
}
/* the order-book shimmer (the desktop's, on the phone's own tiles): only while LIVE, only the tiles in view */
function phShimmer(now) {
  if (!G) return false;
  const list = PH.tiles.filter(T => T.built && T.rd && T.mul && !T.s.event && T.el && T.el._fxv);
  if (!list.length) return false;
  const g0 = G.tiles; G.tiles = list;
  try { if (now - PX.shimAt > 100) { PX.shimAt = now; shimmerStep(now); } shimmerUpdate(now); } finally { G.tiles = g0; }
  return true;
}
/* a comet runs down the visible stretch of the spine every ~7 s; each node flares as it passes (the flow node sends a
   light along the zero split to the gate, a lens node lights its slit, a setups node sends packets into its cards) */
function phComet(now) {
  const C = PX.comet, sp = PH.spine; if (!C.el || !sp) return;
  if (!C.run) {
    if (now < C.next) return;
    C.next = now + 7000;
    if (PX.runs.size) { C.next = now + 1500; return; }              // never during an intro
    const br = PH.body.getBoundingClientRect(), top = phNavBottom() - br.top, bot = window.innerHeight - br.top;
    const y0 = Math.max(sp.top, top + 10), y1 = Math.min(sp.bottom, bot - 16);
    if (y1 - y0 < 140) return;
    C.run = { t0: now, y0, y1, dur: clamp((y1 - y0) * 2.4, 1300, 2600), hit: new Set() };
  }
  const R = C.run, f = clamp((now - R.t0) / R.dur, 0, 1), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2, y = R.y0 + (R.y1 - R.y0) * e;
  C.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
  C.el.style.opacity = Math.min(1, f * 10, (1 - f) * 10).toFixed(3);
  sp.nodes.forEach(n => {
    if (n.hide || R.hit.has(n.key) || n.y < R.y0 - 2 || y < n.y) return;
    R.hit.add(n.key); phFlare(n.el); phCometAt(n.key, now);
  });
  if (f >= 1) { C.run = null; C.el.style.opacity = '0'; }
}
function phCometAt(key, now) {
  const F = PH.flow;
  if (key === 'flow' && F && PX.flowOn && F.el._fxv) PX.zc = { t0: now };
  if (key.startsWith('lens:')) { const side = key.endsWith('bull') ? 1 : -1, P = PX.lens[side]; if (P && PX.lensOn[side]) P.fl.push({ slit: true, t0: now, dur: 420, a: 0.8 }); }
  if (key.endsWith(':setups')) { const side = key.startsWith('bull') ? 1 : -1; PH.bays.filter(b => b.side === side && !b.el.classList.contains('phpre')).forEach((b, i) => phPacket(b, i * 90)); }
}
/* a faint band sweeps down the screen every ~12 s; each setup's reticle bounces as it passes and a packet goes into
   its card (never while the sheet is open, never during an intro) */
function phSweep(now) {
  const W = PX.sweep; if (!W.el) return;
  if (!W.run) {
    if (now < W.next) return;
    W.next = now + 12000;
    if (PX.runs.size || PH.sh.open) { W.next = now + 3000; return; }
    W.run = { t0: now, top: phNavBottom(), bot: window.innerHeight, dur: 2400, hit: new Set() };
  }
  const R = W.run, f = clamp((now - R.t0) / R.dur, 0, 1), e = -(Math.cos(Math.PI * f) - 1) / 2, y = R.top + (R.bot - R.top) * e;
  W.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
  W.el.style.opacity = (PH.sh.open ? 0 : Math.min(1, f * 6, (1 - f) * 6)).toFixed(3);
  PH.bays.forEach(b => {
    if (!b.ret || R.hit.has(b.s.s) || b.el.classList.contains('phpre') || phOffPage(b.el)) return;
    const r = b.ret.getBoundingClientRect(); if (r.bottom < R.top || r.top > R.bot) return;
    if (y < r.top + r.height / 2) return;
    R.hit.add(b.s.s);
    if (b.ret.animate) b.ret.animate([{ transform: 'scale(1)' }, { transform: 'scale(.88)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
    phPacket(b, 0);
  });
  if (f >= 1) { W.run = null; W.el.style.opacity = '0'; }
}

/* === controls-boot.js === */
/* ================= locked preview removed (unlocked, crystal clear) ================= */
const OB_LOCK = false;
function oblPerDay() { return ''; }
function obLockNote() {}
const OB_FIND_BAND = 38;                   // the row above the stage that holds the field (computeScale keeps it clear)
const FIND = { root: null, inp: null, box: null, open: false, q: '', items: [], at: -1, pv: null, prev: null, wait: 0, pt: 0 };
const OB_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');

function obFindMount() {
  if (FIND.root || OB_PEEK) return;
  const host = document.getElementById("obFindHost") || document.body;
  const r = FIND.root = el('div', '', host); r.id = 'obFind';
  r.innerHTML = '<div class="obf-f"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.6" cy="8.6" r="5.6"/><path d="M12.8 12.8L17 17"/></svg>' +
    '<input type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="obFindList" aria-label="Search stocks" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
    `<kbd aria-hidden="true">${OB_MAC ? '⌘K' : 'Ctrl K'}</kbd></div><div class="obf-l" id="obFindList" role="listbox" aria-label="Stocks" hidden></div>`;
  const inp = FIND.inp = r.querySelector('input'), box = FIND.box = r.querySelector('.obf-l');
  // a click into the field selects its text, so typing replaces the last search (the click's own mouseup would undo it)
  let fresh = false;
  inp.addEventListener('pointerdown', () => { fresh = document.activeElement !== inp; });
  inp.addEventListener('mouseup', e => { if (fresh) { fresh = false; e.preventDefault(); } });
  inp.addEventListener('focus', () => { obFindShow(); inp.select(); });
  inp.addEventListener('input', () => { FIND.q = inp.value; obFindRender(); box.scrollTop = 0; });
  inp.addEventListener('keydown', e => {
    e.stopPropagation();                   // the page's own keys stay out of the field (R replays the build, Esc unpins)
    const k = e.key, n = FIND.items.length;
    if ((e.metaKey || e.ctrlKey) && /^[kf]$/i.test(k)) { e.preventDefault(); inp.select(); return; }
    if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'PageDown' || k === 'PageUp') {
      e.preventDefault(); if (!FIND.open) obFindShow(); if (!n) return;
      const d = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : k === 'PageDown' ? 8 : -8;
      obFindMove(FIND.at < 0 ? (d > 0 ? 0 : n - 1) : clamp(FIND.at + d, 0, n - 1), true);
    } else if (k === 'Enter') { e.preventDefault(); if (FIND.at >= 0) obFindPick(FIND.at); }
    else if (k === 'Escape') { e.preventDefault(); obFindClose(); inp.blur(); }
    else if (k === 'Tab') obFindClose();
  });
  // the list: the mouse chooses (and lights) a row, a click or tap opens it; pressing a row keeps the keyboard in the field
  box.addEventListener('pointerdown', e => { if (e.target.closest('.obf-r')) e.preventDefault(); });
  box.addEventListener('pointermove', e => { const row = e.pointerType === 'mouse' && e.target.closest('.obf-r'); if (row && +row.dataset.i !== FIND.at) obFindMove(+row.dataset.i, false); });
  box.addEventListener('click', e => { const row = e.target.closest('.obf-r'); if (row) obFindPick(+row.dataset.i); });
  // it closes like every floating layer: a press outside it, a resize, the frame losing focus. A tablet's on-screen
  // keyboard only changes the height: the list stays open (the re-render keeps it)
  let lw = window.innerWidth;
  document.addEventListener('pointerdown', e => { if (FIND.open && !r.contains(e.target)) obFindClose(); }, true);
  window.addEventListener('resize', () => { if (window.innerWidth !== lw) { lw = window.innerWidth; obFindClose(); } });
  window.addEventListener('blur', () => { if (FIND.open) { obFindClose(); inp.blur(); } });
}
// where it sits: above the stage's top-left corner, its left edge on the market picture's
function obFindPlace() {
  const r = FIND.root; if (!r) return;
  if (S.stacked) { obFindClose(); return; }
  const host = document.getElementById("obFindHost");
  if (!host) {
    const top = Math.round(S.top - OB_FIND_BAND + 4);
    css(r, { left: Math.round(S.left + 24 * S.s), top });
  }
  FIND.box.style.maxHeight = Math.max(160, Math.min(388, window.innerHeight - 52)) + 'px';
  FIND.inp.placeholder = OB_LOCK ? 'Search stocks' : `Search ${M.lanes.length} stocks`;   // the locked preview shows no figures
  if (!r.classList.contains('in')) { void r.offsetWidth; r.classList.add('in'); }
}
/* the matches, best first: the ticker itself, a ticker starting with it, a word of the company name starting with
   it, a ticker containing it, the sector, then a name containing it; each group strongest first (the page's lane
   order, as the phone's list). Matches inside a word need 3 letters ("SB" is SBIN, not AXISBANK), a sector 2 ("IT") */
function obFindItems(q) {
  q = q.trim().toUpperCase().replace(/\s+/g, ' ');
  if (!q) return M.lanes.slice();
  const key = q.replace(/[^A-Z0-9]/g, ''), mid = key.length >= 3, out = [];
  M.lanes.forEach((s, i) => {
    const tk = s.s.toUpperCase().replace(/[^A-Z0-9]/g, ''), nm = ' ' + s.n.toUpperCase(), sec = ' ' + (s.sec || '').toUpperCase();
    const r = key && tk === key ? 0 : key && tk.startsWith(key) ? 1 : nm.includes(' ' + q) ? 2 : mid && tk.includes(key) ? 3
      : q.length >= 2 && sec.includes(' ' + q) ? 4 : mid && nm.includes(q) ? 5 : -1;
    if (r >= 0) out.push([r, i, s]);
  });
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return out.map(o => o[2]);
}
function obFindRows() {
  if (!FIND.items.length) return '<div class="obf-none">No stocks match</div>';
  let h = '';
  FIND.items.forEach((s, i) => {
    const st = phStatus(s), nm = phNameOnly(s), on = i === FIND.at;
    h += `<div class="obf-r ${s.event ? 'ev' : s.side > 0 ? 'up' : 'dn'}${on ? ' on' : ''}" id="obf${i}" role="option" aria-selected="${on}" data-i="${i}">` +
      `<span class="tk">${phEsc(s.s)}</span><span class="nm">${nm ? phEsc(nm) + ' · ' : ''}<em>${phEsc(s.sec || '')}</em></span>` +
      `<span class="pc ${s.event ? 'ev' : s.c > 0 ? 'up' : s.c < 0 ? 'dn' : ''}">${pctStr(s.c)}</span>` +
      `<span class="st ${st.c}">${st.pk ? PH_TRI[s.side] : ''}${st.t}</span></div>`;
  });
  return h;
}
// the rows for the field's text: typing marks the best match (Enter opens it) and lights it once typing pauses; an
// empty field marks nothing and puts back what was lit before
function obFindRender() {
  FIND.items = obFindItems(FIND.q);
  FIND.at = FIND.q.trim() && FIND.items.length ? 0 : -1;
  FIND.box.innerHTML = obFindRows();
  obFindAria();
  clearTimeout(FIND.pt);
  if (FIND.at < 0) obFindUnpreview(); else FIND.pt = setTimeout(() => obFindPreview(FIND.at), 260);
}
function obFindAria() { const r = FIND.at >= 0 && FIND.box.children[FIND.at]; if (r) FIND.inp.setAttribute('aria-activedescendant', r.id); else FIND.inp.removeAttribute('aria-activedescendant'); }
function obFindMove(i, scroll) {
  const rows = FIND.box.children, was = FIND.at >= 0 && rows[FIND.at];
  if (was) { was.classList.remove('on'); was.setAttribute('aria-selected', 'false'); }
  FIND.at = i;
  const r = rows[i]; if (!r || !r.classList.contains('obf-r')) return;
  r.classList.add('on'); r.setAttribute('aria-selected', 'true'); obFindAria();
  if (scroll) r.scrollIntoView({ block: 'nearest' });
  obFindPreview(i);
}
function obFindShow() {
  if (FIND.open || S.stacked || !M) return;
  FIND.open = true; FIND.root.classList.add('open'); FIND.inp.setAttribute('aria-expanded', 'true');
  FIND.q = FIND.inp.value; obFindRender(); FIND.box.hidden = false; FIND.box.scrollTop = 0;
}
function obFindClose() {
  if (!FIND.open) return;
  FIND.open = false; FIND.root.classList.remove('open'); FIND.box.hidden = true;
  FIND.inp.setAttribute('aria-expanded', 'false'); FIND.inp.removeAttribute('aria-activedescendant');
  obFindUnpreview();
}
// opened by a key or by the page around the frame; the phone layout opens its own stock list with the field ready
function obFindOpen() {
  if (OB_PEEK || !M) return;
  if (S.stacked) {
    if (typeof phOpenList !== 'function' || !PH.root) return;
    phOpenList('all', 0);
    const i = document.querySelector('#sheet .phsearch input'); if (i) i.focus({ preventScroll: true });
    return;
  }
  if (FIND.inp) FIND.inp.focus();
}
/* the lit stock while choosing: lit as a hover lights it (no popup), held as a pin so the page's own hover can't
   take it; what was pinned before comes back when the list closes without a pick, its popup where it stood */
function obFindPreview(i) {
  clearTimeout(FIND.pt);
  const s = FIND.open && i >= 0 ? FIND.items[i] : null;
  if (!s || FX.show || !G) { obFindUnpreview(); return; }   // the build show plays untouched
  if (FIND.pv && FIND.pv.sym === s.s) return;
  if (!FIND.pv) FIND.prev = obFindCopy(FX.pinned);
  const h = FIND.pv = { kind: 'stock', sym: s.s, find: 2 };
  FX.pinned = h; applyBrush(h);
}
function obFindUnpreview() {
  clearTimeout(FIND.pt);
  if (!FIND.pv) return;
  const p = FIND.prev; FIND.pv = null; FIND.prev = null;
  if (FX.show) return;                     // a replay of the build cleared the page itself
  obFindApply(p);
}
// a pin put (back) on the page: a stock gets its popup where it stood, else where a click on it would open it. A
// stock or sector the new minute no longer has is let go
function obFindApply(h, opts) {
  const s = h && h.kind === 'stock' ? M.bySym[h.sym] : null;
  if (h && (h.kind === 'stock' ? !s : h.kind === 'sector' && !M.stocks.some(x => x.sec === h.sec))) h = null;
  FX.pinned = h || null; applyBrush(h || null, s ? obFindAt(s, h.at) : undefined, opts);
}
/* the point a click on the stock would come from: where its popup stood (beside its setup card, or the same point of
   the flow, now on the stock's lane, or of the market picture), else its tile's centre, else its lane at NOW */
function obFindAt(s, at) {
  const st = $('#stage'), r = st.getBoundingClientRect(), k = r.width / 1920, T = G.tileBy[s.s], K = G.ticketBy[s.s];
  const pt = (x, y, target) => ({ clientX: r.left + x * k, clientY: r.top + y * k, target });
  if (at && at.how === 'k' && K && K.el && !K.event) return pt(K.x + K.w / 2, K.cy, K.el);
  if (at && at.how === 'p') return pt(at.x, at.dy != null ? G.laneY(s.lane) + at.dy : at.y, st);
  if (T && T.el) return pt(T.x + T.w / 2, T.cy, T.el);
  return pt(G.nowX, G.laneY(s.lane), st);
}
function obFindPick(i) {
  const s = FIND.items[i]; if (!s) return;
  FIND.pv = null; FIND.prev = null;        // the pick replaces whatever was lit
  obFindClose(); FIND.inp.blur();
  obFindPin(s.s, true);
}
function obFindPin(sym, pulse, opts) {
  clearTimeout(FIND.wait);
  if (FX.show) { FIND.wait = setTimeout(() => obFindPin(sym, pulse, opts), 150); return; }   // the build show plays untouched: the pick waits for its end
  if (!M || !G || !M.bySym[sym]) return;
  const h = { kind: 'stock', sym, find: 1 };
  if (pulse) h.rev = performance.now();    // a light runs the stock's path back to the market picture
  FX.hover = null; obFindApply(h, opts);
}
/* a re-render (the minute update, a resize) rebuilds the page and drops what was lit. The pins come back: the
   search's own, and a stock or sector pinned with a click on the page, its popup where it stood. An open list keeps
   its text, its place and its lit stock with the new minute's figures. */
/* a pin in a fresh object (a lit path caches the layout it was drawn on). A stock whose popup is open notes where it
   stands, as placeInspector placed it: beside its setup card ('k'), around its tile ('t') or at a point of the stage
   ('p'; on a lane of the flow, its offset in the lane, so it rides along when the stock changes lanes). The lane is
   read on the layout the popup was placed on (the page may since have been the phone's, which has its own G) */
function obFindCopy(p) {
  if (!p) return null;
  const i = $('#inspector'), c = { kind: p.kind, sym: p.sym, sec: p.sec, find: p.find, t0: p.t0, at: p.at };
  if (p.kind === 'stock' && i && i.classList.contains('on') && i._sym === p.sym && i._at && i._atG) {
    const [x, y] = i._at, g = i._atG, lane = !i._fixed && x >= 66 && x <= 696 && y >= g.T0 && y < g.T1;
    c.at = { how: i._fixed ? i._fixed[0] : 'p', x, y, dy: lane ? y - g.T0 - (Math.floor((y - g.T0) / g.P) + 0.5) * g.P : null };
  }
  return c;
}
function obFindKeep() {
  const p = FX.pinned;
  return {
    pin: p && p.find === 1 ? p.sym : '', pv: FIND.pv ? FIND.pv.sym : '', prev: obFindCopy(FIND.prev),
    held: p && !p.find && (p.kind === 'stock' || p.kind === 'sector') ? obFindCopy(p) : null,   // pinned with a click
  };
}
function obFindRestore(k) {
  if (OB_PEEK) return;
  obFindMount(); obFindPlace();
  if (!k || S.stacked) return;
  FIND.pv = null; FIND.prev = null;
  if (FIND.open) {
    const sym = FIND.items[FIND.at] ? FIND.items[FIND.at].s : '', top = FIND.box.scrollTop;
    FIND.items = obFindItems(FIND.q); FIND.at = sym ? FIND.items.findIndex(s => s.s === sym) : -1;
    FIND.box.innerHTML = obFindRows(); FIND.box.scrollTop = top; obFindAria();
  }
  const keepOpts = { preserveInspector: true, keepBrushClass: true };
  if (k.pv && FIND.open && FIND.at >= 0) { FX.pinned = k.prev; obFindPreview(FIND.at); }
  else if (k.pv && k.prev) obFindApply(k.prev, keepOpts);
  else if (k.pin) obFindPin(k.pin, false, keepOpts);
  else if (k.held && !FX.show) obFindApply(k.held, keepOpts);   // the build show plays untouched
}
if (!OB_PEEK) {
  window.addEventListener('keydown', e => {
    if (!M || e.defaultPrevented || e.isComposing) return;
    if (FIND.open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); obFindClose(); FIND.inp.blur(); return; }
    const t = e.target; if (t && t.closest && t.closest('input,textarea,select,[contenteditable],dialog')) return;
    const k = (e.key || '').toLowerCase(), mod = (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey;
    if ((mod && (k === 'k' || k === 'f')) || (k === '/' && !e.metaKey && !e.ctrlKey && !e.altKey)) { e.preventDefault(); e.stopPropagation(); obFindOpen(); }
  }, true);
  window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.t === 'ob-find') obFindOpen(); });
}


function obControlsMount() {

  // Bind Left Sidebar Rail expand/collapse & theme toggle
  const rail = document.getElementById("obSideRail");
  if (rail && !rail._mounted) {
    rail._mounted = true;
    const syncRailW = () => {
      const targetW = document.body.classList.contains("rail-expanded") ? 190 : 54;
      document.documentElement.style.setProperty("--rail-w", targetW + "px");
    };
    syncRailW();
    const toggleBtn = document.getElementById("obRailToggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const exp = document.body.classList.toggle("rail-expanded");
        toggleBtn.textContent = exp ? "«" : "»";
        syncRailW();
        requestAnimationFrame(() => {
          if (typeof rerender === "function") rerender(true);
        });
      });
    }
    const themeBtns = [...rail.querySelectorAll(".rt-btn")];
    const syncThemeBtns = (theme) => {
      themeBtns.forEach(b => {
        const active = b.dataset.themeSet === theme;
        b.classList.toggle("on", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
    };
    const browserDefaultTheme = () => {
      if (!window.matchMedia) return "dark";
      if (window.matchMedia("(prefers-color-scheme: light)").matches) return "light";
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
      return "dark";
    };
    const curTheme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    syncThemeBtns(curTheme);
    themeBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const nextTheme = btn.dataset.themeSet === "light" ? "light" : "dark";
        const rendered = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
        if (nextTheme === rendered) return;
        const sys = browserDefaultTheme();
        if (nextTheme !== sys) {
          document.cookie = "ob_theme=" + nextTheme + "; path=/; max-age=31536000; SameSite=Lax";
        } else {
          document.cookie = "ob_theme=; path=/; max-age=0; SameSite=Lax";
        }
        syncThemeBtns(nextTheme);
        window.postMessage({ t: "ob-theme", theme: nextTheme }, location.origin);
      });
    });
  }

  const bar = document.getElementById("obTopBar");
  if (!bar || bar._mounted || OB_PEEK) return;
  bar._mounted = true;

  const secSel = bar.querySelector("#obSecSel");
  const sortSel = bar.querySelector("#obSortSel");
  const pills = [...bar.querySelectorAll(".obc-pill")];
  const syncBtn = bar.querySelector("#obSyncBtn");

  if (secSel) {
    secSel.addEventListener("change", () => {
      OBF_FEED.load({ sector: secSel.value });
    });
  }
  if (sortSel) {
    sortSel.addEventListener("change", () => {
      OBF_FEED.load({ sort: sortSel.value });
    });
  }
  /* one highlight slides between the pills; the stage fades out, swaps once the new snapshot has
     rendered, then fades back in — so All / Bullish / Bearish never snaps */
  const pillBox = pills.length ? pills[0].parentElement : null;
  let ind = null;
  const placeInd = (animate) => {
    const on = pills.find(p => p.classList.contains("on")) || pills[0];
    if (!ind || !on) return;
    ind.classList.toggle("no-anim", !animate);
    ind.dataset.side = on.dataset.side;
    ind.style.width = on.offsetWidth + "px";
    ind.style.height = on.offsetHeight + "px";
    ind.style.top = on.offsetTop + "px";
    ind.style.transform = `translateX(${on.offsetLeft}px)`;
    if (!animate) { void ind.offsetWidth; ind.classList.remove("no-anim"); }
  };
  if (pillBox) {
    ind = document.createElement("span");
    ind.className = "obc-ind";
    ind.setAttribute("aria-hidden", "true");
    pillBox.prepend(ind);
    pillBox.classList.add("has-ind");
    placeInd(false);
    if (window.ResizeObserver) new ResizeObserver(() => placeInd(false)).observe(pillBox);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeInd(false));
  }
  let swapTok = 0;
  const OUT_MS = 260, RUN_MS = 760;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  pills.forEach(btn => {
    btn.addEventListener("click", () => {
      const nextSide = btn.dataset.side;
      const prevSide = (OBF_FEED.filter && OBF_FEED.filter.side) || "ALL";
      if (nextSide === prevSide) return;
      pills.forEach(p => { p.classList.toggle("on", p === btn); p.setAttribute("aria-pressed", String(p === btn)); });
      placeInd(true);
      const tok = ++swapTok;
      const B = document.body;
      const order = ["ALL", "BULL", "BEAR"];
      const dir = order.indexOf(nextSide) >= order.indexOf(prevSide) ? 1 : -1;
      B.style.setProperty("--swap-dir", dir);
      B.style.setProperty("--swap-from", dir > 0 ? "0%" : "100%");  // leaving: trailing edge holds, the rest stretches ahead
      B.style.setProperty("--swap-to", dir > 0 ? "100%" : "0%");    // entering: leading edge lands, the tail catches up
      B.classList.remove("ob-swap-in", "ob-swap-run");
      B.classList.add("ob-swap-out");
      if (OBF_FEED.filter) OBF_FEED.filter.side = nextSide;
      // fetch while the old view leaves, but hold the rerender until it is gone, so there is no empty pause
      const hold = OB_SWAP_HOLD = { d: null };
      Promise.all([OBF_FEED.load({ side: nextSide }), wait(OUT_MS)])
        .then(() => wait(FX.show ? 320 : 0))            // onUpdate defers ~300ms while an FX show plays
        .then(() => {
          if (tok !== swapTok) return;                  // a newer click owns the slide
          OB_SWAP_HOLD = null;
          if (hold.d) OBF_FEED.onUpdate(hold.d);
          const tks = [...document.querySelectorAll("#tickets > .ticket")];
          const H = (document.getElementById("stage") || {}).offsetHeight || 1080;
          tks.forEach(t => {                            // top-down cascade (bottom-up when going back)
            const f = Math.min(1, Math.max(0, t.offsetTop / H));
            t.style.setProperty("--sd", Math.round((dir > 0 ? f : 1 - f) * 90));
          });
          B.classList.add("ob-swap-in");                // park the new view on the entering side, stretched
          B.classList.remove("ob-swap-out");
          void B.offsetWidth;                           // commit the parked pose before releasing it
          setTimeout(() => {                            // not rAF: it never fires in a background tab
            if (tok !== swapTok) return;
            B.classList.add("ob-swap-run");
            B.classList.remove("ob-swap-in");
            wait(RUN_MS).then(() => {
              if (tok !== swapTok) return;
              B.classList.remove("ob-swap-run");
              tks.forEach(t => t.style.removeProperty("--sd"));
            });
          }, 16);
        });
    });
  });
  if (syncBtn) {
    syncBtn.addEventListener("click", () => {
      syncBtn.style.transform = "rotate(360deg)";
      OBF_FEED.load();
      setTimeout(() => { syncBtn.style.transform = "none"; }, 400);
    });
  }

  const applyFxPaused = (paused, persist = false) => {
    FX.userPaused = Boolean(paused);
    if (persist) {
      try { localStorage.setItem("ob_fx_paused", FX.userPaused ? "1" : "0"); } catch (e) {}
    }
    if (document.body && document.body.classList) document.body.classList.toggle("fx-paused", FX.userPaused);
    if (typeof PULSE !== "undefined" && PULSE) {
      PULSE.dirty = true;
      if (FX.userPaused) obPulseRenderFrame(PULSE, performance.now());
      else obPulseWake(PULSE);
    }
    wakeFx(true);
  };
  let initPaused = FX && FX.userPaused;
  try { initPaused = localStorage.getItem("ob_fx_paused") === "1"; } catch (e) {}
  applyFxPaused(initPaused, false);
  window.addEventListener("storage", (e) => {
    if (e && e.key === "ob_fx_paused") {
      applyFxPaused(e.newValue === "1", false);
    }
  });

  // Live clock ticker + real Upstox connection state + NSE market open/close countdown
  const clockEl = document.getElementById("obLiveClock");
  const mktWrap = document.getElementById("obMarketStatus");
  const mktStateEl = document.getElementById("obMarketState");
  const mktCountEl = document.getElementById("obMarketCount");
  if (clockEl || mktWrap) {
    let lastMktShort = "";
    const updateStatusAndClk = () => {
      if (document.hidden) return;
      const now = new Date();
      if (clockEl) {
        const hrs = String(now.getHours()).padStart(2, '0');
        const min = String(now.getMinutes()).padStart(2, '0');
        const sec = String(now.getSeconds()).padStart(2, '0');
        const F = window.OBF_FEED || {}, st = F.status || {};
        // a feed that dies sends nothing: while NSE is open, no new data for 30 s on the live
        // socket (150 s when polling) turns the clock into a stall warning
        const gapS = (Date.now() - (F.dataAt || Date.now())) / 1000;
        const stalled = !st.tokenExpired && obMktOpen() && gapS > (st.mode === "ws" ? 30 : 150);
        // the built-in sample stands in when no live stock list is available: never shown as LIVE
        const uni = obMeta().universe || {};
        const sample = uni.source === "SAMPLE";
        const prefix = st.tokenExpired ? "TOKEN EXPIRED" : stalled ? `STALLED ${obGap(gapS)}` : sample ? "SAMPLE" : (st.state || "LIVE");
        const nextClk = `${prefix} ${hrs}:${min}:${sec}`;
        if (clockEl.textContent !== nextClk) clockEl.textContent = nextClk;
        const box = clockEl.parentElement;
        if (box) {
          const warn = stalled || sample;
          const tip = stalled ? `No market data for ${obGap(gapS)} while NSE is open: prices on the page are not updating` : uni.note || "";
          if (box.classList.contains("is-stalled") !== warn) box.classList.toggle("is-stalled", warn);
          if (box.title !== tip) box.title = tip;
        }
      }
      if (mktWrap && window.NSEMarketHours && typeof window.NSEMarketHours.getMarketStatus === "function") {
        const ms = window.NSEMarketHours.getMarketStatus(now);
        if (ms.shortText !== lastMktShort) {
          lastMktShort = ms.shortText;
          mktWrap.classList.toggle("is-open", Boolean(ms.open));
          mktWrap.classList.toggle("is-closed", !ms.open);
          if (mktStateEl) mktStateEl.textContent = ms.statusLabel;
          if (mktCountEl) mktCountEl.textContent = `${ms.countdownAction} ${ms.countdownText}`;
          mktWrap.setAttribute("title", ms.detailText);
          mktWrap.setAttribute("aria-label", ms.detailText);
        }
      }
    };
    if (window.OBF_FEED) {
      window.OBF_FEED.onStatus = () => updateStatusAndClk();
    }
    updateStatusAndClk();
    setInterval(updateStatusAndClk, 1000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) updateStatusAndClk();
    });
  }
}

/* "no trade" badge on each tile whose stock has not traded for quietSec (2 min) while NSE is open */
function obQuietBadge(d, s) {
  const q = obQuiet(s);
  let b = d.querySelector(":scope > .qb");
  if (q === null) { if (b) b.remove(); return; }
  if (!b) {
    b = el("div", "qb", d);
    // the desktop stage is drawn scaled: keep the label at least 9.5 px on screen
    const k = d.offsetWidth ? d.getBoundingClientRect().width / d.offsetWidth : 1;
    if (k > 0 && k < 1) b.style.fontSize = (9.5 / k).toFixed(2) + "px";
  }
  const txt = `NO TRADE ${obGap(q)}`;
  if (b.textContent !== txt) { b.textContent = txt; b.title = `${s.s} has not traded for ${obGap(q)}: the price shown is its last trade`; }
}
function obQuietSweep() {
  if (!M || !M.bySym) return;
  document.querySelectorAll(".ticket[data-k]").forEach(d => obQuietBadge(d, M.bySym[d.dataset.k]));
}
// one timer for the page (desktop and phone; obControlsMount runs on every render)
setInterval(() => { if (!document.hidden) obQuietSweep(); }, 1000);

function obControlsPlace() {
  obControlsMount();
  const meta = (M && M.D && M.D.meta) || {};
  const counts = meta.counts || { all: M ? M.lanes.length : 218, bull: M ? M.nBullAll : 0, bear: M ? M.nBearAll : 0 };
  const cAll = document.getElementById("obCntAll"), cBull = document.getElementById("obCntBull"), cBear = document.getElementById("obCntBear");
  if (cAll) cAll.textContent = counts.all;
  if (cBull) cBull.textContent = counts.bull;
  if (cBear) cBear.textContent = counts.bear;

  const secSel = document.getElementById("obSecSel");
  if (secSel && Array.isArray(meta.allSectors)) {
    const cur = (OBF_FEED.filter && OBF_FEED.filter.sector) || "ALL";
    let htmlOpts = `<option value="ALL">All Sectors (${counts.universeTotal || counts.all})</option>`;
    meta.allSectors.forEach(s => {
      const sign = s.chg >= 0 ? "+" : "−";
      htmlOpts += `<option value="${s.sec}">${s.sec} (${s.n} · ${sign}${Math.abs(s.chg).toFixed(2)}%)</option>`;
    });
    if (secSel._lastHtml !== htmlOpts) {
      secSel.innerHTML = htmlOpts;
      secSel._lastHtml = htmlOpts;
    }
    secSel.value = cur;
  }
  const sortSel = document.getElementById("obSortSel");
  if (sortSel) {
    sortSel.value = (OBF_FEED.filter && OBF_FEED.filter.sort) || "MAX_GAINS";
  }
}

/* ================= main ================= */
let M = null, G = null;
const TX_REAL = 11.6, TX_MAX = 1.39;
const FOOT_TXT = '';
function computeScale() {
  const W = window.innerWidth, H = window.innerHeight;
  // a phone held sideways (844–932 × 375–430) is wide enough for the stage but too short for it (availH floors at 400
  // under the top bar): it takes the phone layout's short-frame variant (phShort, the same 500 px line)
  S.stacked = W < 800 || W / H < 1.05 || H <= 500;
  S.crest2 = false;
  S.dpr = Math.min(2, window.devicePixelRatio || 1);
  S.reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!S.stacked) {
    const railEl = document.getElementById('obSideRail');
    const LEFT_RAIL_W = railEl ? (document.body.classList.contains('rail-expanded') ? 190 : 54) : 0;
    const TOP_BAR_H = 36;
    const availH = Math.max(400, H - TOP_BAR_H);
    const availW = Math.max(600, W - LEFT_RAIL_W);
    if (availW / 1920 <= availH / 1080) {
      S.s = availW / 1920;
      S.W = 1920;
      S.Hd = Math.max(920, Math.round(availH / S.s));
    } else {
      S.s = availH / 1080;
      S.Hd = 1080;
      S.W = Math.max(1920, Math.round(availW / S.s));
    }
    S.tx = S.s >= 0.95 ? 1 : Math.min(1.18, 1 / Math.sqrt(S.s));
    S.k = S.s * S.dpr;
    S.tier3 = S.s >= 0.8;
    S.crest2 = S.tx >= 1.15;
    S.left = LEFT_RAIL_W;
    S.top = TOP_BAR_H;
  }
}
function renderStage() {
  const st = $('#stage'), obKeep = obFindKeep();
  const prevHover = typeof FX !== 'undefined' && !FX.pinned && FX.hover ? obFindCopy(FX.hover) : null;
  if (prevHover && typeof FX !== 'undefined' && FX.hover && FX.hover.rev) prevHover.rev = FX.hover.rev;
  if (typeof FX !== 'undefined') { FX.hover = null; FX.pinned = null; }
  if (typeof PH !== 'undefined') PH.gen++;
  if (typeof FX !== 'undefined' && FX.show) {
    st.classList.remove('brush'); const ins = $('#inspector'); if (ins) { ins.classList.remove('on'); ins._at = null; }
  }
  G = layout(S.Hd, M);
  css(st, { width: G.W, height: S.Hd, left: S.left, top: S.top }); st.style.transform = `scale(${S.s})`;
  st.classList.toggle('t3off', !S.tier3); st.style.setProperty('--tx', S.tx); st.style.setProperty('--txc', S.crest2 ? Math.min(S.tx, 1.3) : Math.min(S.tx, 1.08)); st.classList.toggle('crest2', !!S.crest2);
  document.documentElement.style.setProperty('--tx', S.tx);
  buildCrest(M, G, $('#crest'));
  const pw = $('#plumeWrap'); pw.innerHTML = ''; pw._lens = null;
  drawAxis(M, G, pw); drawPlume(M, G, pw); drawWalls(M, G, pw);
  buildChips(M, G, $('#chips'));
  const lw = $('#ladderWrap'); lw.innerHTML = ''; lw._lens = null;
  drawLadder(M, G, lw); drawLens(M, G, lw, null); drawSpine(M, G, lw);
  buildNodes(M, G, $('#nodes'));
  buildTiles(M, G, $('#tiles'));
  buildBridges(M, G, $('#bridges'));
  buildTickets(M, G, $('#tickets'));
  const f = $('#footer'); if (f) { css(f, { top: S.Hd - 21 }); f.textContent = FOOT_TXT; }
  if (typeof afterRender === 'function') afterRender();
  obFindRestore(obKeep); obControlsPlace();   // the field placed over the new stage, the pin and the list back (terminal_find.js)
  obRestoreHoverAfterRender(prevHover);
}
function obSnapDigest(d) {
  if (!d || !Array.isArray(d.stocks)) return '';
  const m = d.meta || {}, f = m.filter || {}, ct = m.counts || {};
  const parts = [
    m.status || '', f.sector || 'ALL', f.side || 'ALL', f.sort || 'MAX_GAINS',
    ct.all || 0, ct.bull || 0, ct.bear || 0,
    (d.sectors || []).map(x => `${x.sec}:${x.chg}:${x.n}`).join(','),
  ];
  for (let i = 0; i < d.stocks.length; i++) {
    const s = d.stocks[i], x = s.x;
    parts.push(
      `${s.s}:${s.l}:${s.c}:${s.top ? 1 : 0}:${s.g}:${s.bu || ''}:${s.setupScore || 0}:${s.strengthScore || 0}:${x && x.ob ? x.ob.join(',') : ''}:${x && x.k && x.k.c ? x.k.c.length : 0}:${obAggrSig(x && x.a)}`
    );
  }
  return parts.join('|');
}
// the buy/sell split changes on every live tick without the price or candles changing: fold its totals in
function obAggrSig(a) {
  if (!a || !Array.isArray(a.b)) return '';
  let b = 0, s = 0; for (let i = 0; i < a.b.length; i++) { b += +a.b[i] || 0; s += +(a.s && a.s[i]) || 0; }
  return `${a.lo},${a.hi},${b},${s}`;
}
function boot() {
  if (OB_PEEK) { obPeekBoot(); return; }
  try {
    M = buildModel(OBF_FEED.data);
    if (M) M._sig = obSnapDigest(OBF_FEED.data);
  } catch (e) { console.warn('model failed', e); return; }
  computeScale();
  document.body.classList.toggle('stacked', S.stacked); document.documentElement.classList.toggle('stacked', S.stacked);
  let started = false;
  const go = () => {
    if (started) return;
    if (!window.innerWidth || !window.innerHeight) return;   // no size yet: the resize handler starts it
    started = true; computeScale(); document.body.classList.toggle('stacked', S.stacked); document.documentElement.classList.toggle('stacked', S.stacked);
    try {
      if (S.stacked) { if (typeof renderStack === 'function') renderStack(); }
      else renderStage();
    } catch (e) { console.warn('render failed', e); }
    if (!S.stacked) {
      try {
        finalState();
      } catch (e) {
        console.warn('show failed', e);
        $('#stage').classList.remove('pre');
      }
    }
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!started) go(); else lateFonts(); });
  setTimeout(go, 20);
  let to = null; window.addEventListener('resize', () => { clearTimeout(to); to = setTimeout(() => { if (started) rerender(true); else go(); }, 75); });
}
let LATE_FONTS = false;
function lateFonts() {
  if (LATE_FONTS) return; LATE_FONTS = true;
  const doIt = () => { if (FX.show) { setTimeout(doIt, 300); return; } rerender(); };
  doIt();
}
function rerender(resize) {
  if (!window.innerWidth || !window.innerHeight) return;   // hidden / unsized frame: the next resize renders
  const was = S.stacked; computeScale();
  if (resize && was && S.stacked && typeof phKeep === 'function' && phKeep()) return;   // phone: same width and theme, nothing to rebuild
  document.body.classList.toggle('stacked', S.stacked); document.documentElement.classList.toggle('stacked', S.stacked);
  try {
    if (S.stacked) { if (typeof renderStack === 'function') renderStack(); }
    else {
      const wasShowing = typeof FX !== 'undefined' && FX.show;
      renderStage();
      if (typeof settleShow === 'function') settleShow();
      if (wasShowing && typeof obHoverAfterShow === 'function') obHoverAfterShow();
    }
  } catch (e) { console.warn('rerender failed', e); }
}
var OB_SWAP_HOLD = null;   // set by the side pills while the old view slides out
OBF_FEED.onUpdate = function (d) { if (OB_SWAP_HOLD) { OB_SWAP_HOLD.d = d; return; }
  if (FX.show) { setTimeout(() => { if (OBF_FEED.data === d) OBF_FEED.onUpdate(d); }, 300); return; }
  const sig = obSnapDigest(d);
  if (M && !OB_PEEK && sig && M._sig === sig) {
    M.D = d;
    const ck = $('#clockT'); if (ck) ck.textContent = obClock();
    return;
  }
  let m2; try { m2 = buildModel(d); } catch (e) { console.warn('model failed', e); return; }
  m2._sig = sig;
  M = m2;
  if (OB_PEEK) { if (PEEK) obPeek(PEEK); } else rerender();
};
OBF_FEED.ready.then(function () { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot(); });


})();
