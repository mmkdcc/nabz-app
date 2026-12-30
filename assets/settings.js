/* تنظیمات، تم، واحدها و اعلان‌های آب‌وهوا — ذخیره محلی روی دستگاه */
(function (global) {
  'use strict';
  var KEY = 'wx-settings-v1';
  var DEFAULTS = {
    theme: 'auto',            // auto | light | dark
    tempUnit: 'c',            // c | f
    windUnit: 'kmh',          // kmh | ms | mph
    defaultCity: null,        // {n,lat,lon} — شهر اصلی (اولین پین)
    pinnedCities: [],         // [{n,lat,lon}] حداکثر ۶ شهر پین‌شده
    notify: {
      enabled: false,
      rain: true, snow: true, storm: true, wind: true,
      heat: true, cold: true, tempSwing: true, aqi: true, frost: true,
      rainProb: 60,           // ٪ احتمال بارش در ۱۲ ساعت آینده
      windKmh: 50,            // تندباد کیلومتر بر ساعت
      heatC: 35, coldC: 0,    // آستانه گرما/سرما
      swingC: 10,             // تغییر دما در ۲۴ ساعت
      aqiMax: 150,
      quietFrom: '23:00', quietTo: '07:00',
      checkMinutes: 30
    }
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(base, over) {
    var out = clone(base);
    if (!over || typeof over !== 'object') return out;
    Object.keys(over).forEach(function (k) {
      if (over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) &&
          out[k] && typeof out[k] === 'object') out[k] = merge(out[k], over[k]);
      else if (over[k] !== undefined) out[k] = over[k];
    });
    return out;
  }
  var store = {
    get: function () {
      try { return merge(DEFAULTS, JSON.parse(localStorage.getItem(KEY) || 'null')); }
      catch (e) { return clone(DEFAULTS); }
    },
    set: function (s) {
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
      return s;
    },
    update: function (patch) { return store.set(merge(store.get(), patch)); }
  };

  /* ---------- تم ---------- */
  function resolvedTheme(s) {
    s = s || store.get();
    if (s.theme === 'light' || s.theme === 'dark') return s.theme;
    /* خودکار یعنی دقیقاً تم سیستم؛ ساعت نباید انتخاب سیستم را خنثی کند */
    var prefersDark = global.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }
  function applyTheme(s) {
    if (typeof document === 'undefined') return;
    var t = resolvedTheme(s);
    document.documentElement.dataset.theme = t;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#141a24' : '#eef3f8');
  }

  /* ---------- واحدها ---------- */
  function temp(c, s) { if (c == null) return null; return (s || store.get()).tempUnit === 'f' ? c * 9 / 5 + 32 : c; }
  function tempUnit(s) { return (s || store.get()).tempUnit === 'f' ? '°F' : '°'; }
  function wind(kmh, s) {
    if (kmh == null) return null;
    var u = (s || store.get()).windUnit;
    return u === 'ms' ? kmh / 3.6 : u === 'mph' ? kmh * 0.621371 : kmh;
  }
  function windUnit(s) {
    var u = (s || store.get()).windUnit;
    return u === 'ms' ? 'm/s' : u === 'mph' ? 'mph' : 'km/h';
  }

  /* ---------- منطق اعلان (خالص و قابل تست) ---------- */
  function inQuietHours(now, from, to) {
    function mins(t) { var p = String(t || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
    var cur = now.getHours() * 60 + now.getMinutes(), a = mins(from), b = mins(to);
    if (a === b) return false;
    return a < b ? (cur >= a && cur < b) : (cur >= a || cur < b);
  }
  /* data: خروجی WX.merge + aqi اختیاری؛ خروجی: [{id,title,body}] */
  function evaluateAlerts(data, settings, now, aqi) {
    var s = settings || store.get(), n = s.notify, out = [];
    if (!n.enabled || !data || !data.hourly) return out;
    now = now || new Date();
    if (inQuietHours(now, n.quietFrom, n.quietTo)) return out;
    var h = data.hourly, cur = data.current || {};
    var start = Math.max(0, h.time.findIndex(function (t) { return t.slice(0, 13) >= (cur.time || '').slice(0, 13); }));
    var next = function (count) {
      var idx = [];
      for (var k = 0; k < count && start + k < h.time.length; k++) idx.push(start + k);
      return idx;
    };
    var pn = function (x) { return String(x).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); };
    var hourLabel = function (i) { return pn(h.time[i].slice(11, 16)); };
    var isRain = function (c) { return (c >= 51 && c <= 67) || (c >= 80 && c <= 82); };
    var isSnow = function (c) { return (c >= 71 && c <= 77) || c === 85 || c === 86; };
    var isStorm = function (c) { return c >= 95; };

    if (n.rain) {
      var ri = next(12).find(function (i) {
        return (h.precipitation_probability[i] || 0) >= n.rainProb ||
          (isRain(h.weather_code[i]) && (h.precipitation[i] || 0) >= 0.5);
      });
      if (ri != null) out.push({ id: 'rain', title: '🌧️ بارش در راه است',
        body: 'از حدود ساعت ' + hourLabel(ri) + ' احتمال بارش ' +
          pn(Math.round(h.precipitation_probability[ri] || 0)) + '٪ است.' });
    }
    if (n.snow) {
      var si = next(24).find(function (i) {
        return isSnow(h.weather_code[i]) && (h.precipitation_probability[i] || 0) >= 30;
      });
      if (si != null) out.push({ id: 'snow', title: '❄️ برف در پیش است',
        body: 'از حدود ساعت ' + hourLabel(si) + ' بارش برف پیش‌بینی می‌شود.' });
    }
    if (n.storm) {
      var ti = next(24).find(function (i) { return isStorm(h.weather_code[i]); });
      if (ti != null) out.push({ id: 'storm', title: '⛈️ هشدار رعدوبرق',
        body: 'حدود ساعت ' + hourLabel(ti) + ' رعدوبرق پیش‌بینی می‌شود؛ در فضای باز احتیاط کن.' });
    }
    if (n.wind) {
      var wi = next(24).find(function (i) { return (h.wind_gusts_10m[i] || 0) >= n.windKmh; });
      if (wi != null) out.push({ id: 'wind', title: '💨 باد شدید',
        body: 'تندباد تا ' + pn(Math.round(h.wind_gusts_10m[wi])) + ' کیلومتر بر ساعت، حدود ساعت ' + hourLabel(wi) + '.' });
    }
    var temps24 = next(24).map(function (i) { return h.temperature_2m[i]; }).filter(function (v) { return v != null; });
    if (temps24.length) {
      var hi = Math.max.apply(null, temps24), lo = Math.min.apply(null, temps24);
      if (n.heat && hi >= n.heatC) out.push({ id: 'heat', title: '🥵 گرمای شدید',
        body: 'دما در ۲۴ ساعت آینده تا ' + pn(Math.round(hi)) + ' درجه می‌رسد؛ آب کافی بنوش.' });
      if (n.cold && lo <= n.coldC) out.push({ id: 'cold', title: '🥶 سرمای شدید',
        body: 'دما در ۲۴ ساعت آینده تا ' + pn(Math.round(lo)) + ' درجه پایین می‌آید.' });
      if (n.frost && lo <= 2 && !(n.cold && lo <= n.coldC)) out.push({ id: 'frost', title: '🧊 هشدار یخبندان',
        body: 'کمینه دما ' + pn(Math.round(lo)) + ' درجه است؛ احتمال یخ‌زدگی سطح‌ها و گیاهان.' });
      if (n.tempSwing && hi - lo >= n.swingC) out.push({ id: 'swing', title: '🌡️ تغییر ناگهانی دما',
        body: 'دامنه دمای ۲۴ ساعت آینده ' + pn(Math.round(hi - lo)) + ' درجه است (' +
          pn(Math.round(lo)) + ' تا ' + pn(Math.round(hi)) + ' درجه).' });
    }
    if (n.aqi && aqi && aqi.us_aqi != null && aqi.us_aqi >= n.aqiMax)
      out.push({ id: 'aqi', title: '😷 کیفیت هوای بد',
        body: 'شاخص کیفیت هوا ' + pn(Math.round(aqi.us_aqi)) + ' است؛ فعالیت سنگین در فضای باز را کم کن.' });
    return out;
  }

  /* ---------- ارسال اعلان ---------- */
  var SENT_KEY = 'wx-alerts-sent-v1';
  function alreadySent(id) {
    try {
      var sent = JSON.parse(localStorage.getItem(SENT_KEY) || '{}');
      var today = new Date().toDateString();
      return sent[id] === today;
    } catch (e) { return false; }
  }
  function markSent(id) {
    try {
      var sent = JSON.parse(localStorage.getItem(SENT_KEY) || '{}');
      sent[id] = new Date().toDateString();
      localStorage.setItem(SENT_KEY, JSON.stringify(sent));
    } catch (e) {}
  }
  function notify(title, body) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted')
      return Promise.resolve(false);
    var opts = { body: body, icon: 'icon-192.png', badge: 'icon-192.png',
      dir: 'rtl', lang: 'fa', tag: 'wx-' + title };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      return navigator.serviceWorker.ready.then(function (reg) {
        return reg.showNotification(title, opts).then(function () { return true; });
      }).catch(function () { try { new Notification(title, opts); return true; } catch (e) { return false; } });
    }
    try { new Notification(title, opts); return Promise.resolve(true); }
    catch (e) { return Promise.resolve(false); }
  }
  /* بررسی و ارسال اعلان‌های فعال؛ هر نوع روزی یک بار */
  function checkAlerts(data, aqi) {
    var alerts = evaluateAlerts(data, store.get(), new Date(), aqi)
      .filter(function (a) { return !alreadySent(a.id); });
    return Promise.all(alerts.map(function (a) {
      return notify(a.title, a.body).then(function (ok) { if (ok) markSent(a.id); return ok; });
    })).then(function () { return alerts; });
  }

  var api = { DEFAULTS: DEFAULTS, store: store, merge: merge, resolvedTheme: resolvedTheme,
    applyTheme: applyTheme, temp: temp, tempUnit: tempUnit, wind: wind, windUnit: windUnit,
    inQuietHours: inQuietHours, evaluateAlerts: evaluateAlerts, notify: notify, checkAlerts: checkAlerts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WXS = api;
  if (typeof document !== 'undefined') {
    applyTheme();
    if (global.matchMedia) {
      var mq = matchMedia('(prefers-color-scheme: dark)');
      var onSys = function () { if (store.get().theme === 'auto') applyTheme(); };
      if (mq.addEventListener) mq.addEventListener('change', onSys);
      else if (mq.addListener) mq.addListener(onSys);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
