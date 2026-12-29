/* ============================================================
   موتور پیش‌بینی چندمدلی (Multi-model ensemble)
   ------------------------------------------------------------
   روش کار:
   ۱) داده از ۱۰ مدل جهانی Open-Meteo گرفته می‌شود.
   ۲) هر مدل وزن مهارتی دارد (ECMWF بالاترین) و وزنش با
      افزایش افق پیش‌بینی (lead time) به‌صورت نمایی کم می‌شود؛
      مدل‌های ضعیف‌تر سریع‌تر افت می‌کنند.
   ۳) داده‌های پرت (outlier) با روش MAD حذف می‌شوند تا یک مدل
      خطادار میانگین را خراب نکند.
   ۴) خروجی هر متغیر میانگین وزن‌دار است؛ جهت باد میانگین
      دایره‌ای، کد وضعیت هوا رأی وزن‌دار مدل‌ها.
   ۵) احتمال بارش ترکیبی است از احتمال گزارش‌شده مدل‌ها و
      سهم وزن‌دار مدل‌هایی که بارش پیش‌بینی می‌کنند.
   ۶) پراکندگی مدل‌ها (انحراف معیار وزن‌دار دما) به‌صورت
      بازه عدم‌قطعیت و «میزان اطمینان» نمایش داده می‌شود.
   ۷) اگر درخواست چندمدلی خطا بدهد، به‌ترتیب به ۴ مدل اصلی
      و بعد بهترین مدل تکی (best_match) برمی‌گردد؛ اگر شبکه
      قطع باشد آخرین داده ذخیره‌شده نمایش داده می‌شود.
   ============================================================ */
(function (global) {
  'use strict';

  var MODELS = [
    { id: 'ecmwf_ifs025',        name: 'ECMWF',        w: 1.00, decay: 420 },
    { id: 'ecmwf_aifs025_single',name: 'ECMWF AI',     w: 0.85, decay: 420 },
    { id: 'ukmo_seamless',       name: 'UKMO',         w: 0.80, decay: 210 },
    { id: 'icon_seamless',       name: 'ICON',         w: 0.75, decay: 230 },
    { id: 'gfs_seamless',        name: 'GFS',          w: 0.70, decay: 270 },
    { id: 'meteofrance_seamless',name: 'Météo-France', w: 0.65, decay: 150 },
    { id: 'gem_seamless',        name: 'GEM',          w: 0.55, decay: 230 },
    { id: 'jma_seamless',        name: 'JMA',          w: 0.50, decay: 210 },
    { id: 'bom_access_global',   name: 'ACCESS',       w: 0.45, decay: 190 },
    { id: 'cma_grapes_global',   name: 'GRAPES',       w: 0.40, decay: 190 }
  ];
  var CORE = ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless', 'meteofrance_seamless'];

  var HOURLY = ['temperature_2m','apparent_temperature','relative_humidity_2m','dew_point_2m',
    'precipitation','precipitation_probability','weather_code','cloud_cover','visibility',
    'wind_speed_10m','wind_direction_10m','wind_gusts_10m','pressure_msl','uv_index'];
  var CURRENT = ['temperature_2m','apparent_temperature','relative_humidity_2m','is_day',
    'precipitation','weather_code','cloud_cover','pressure_msl','wind_speed_10m',
    'wind_direction_10m','wind_gusts_10m'];
  var DAILY = ['weather_code','temperature_2m_max','temperature_2m_min','sunrise','sunset',
    'uv_index_max','precipitation_sum','precipitation_probability_max',
    'wind_speed_10m_max','wind_gusts_10m_max'];

  /* آستانه حذف داده پرت برای هر متغیر (حداقل انحراف از میانه) */
  var TRIM = { temperature_2m:3, apparent_temperature:3.5, dew_point_2m:3.5,
    relative_humidity_2m:28, pressure_msl:8, wind_speed_10m:28, wind_gusts_10m:35,
    cloud_cover:65, uv_index:4, precipitation_probability:65, visibility:25000,
    temperature_2m_max:3.5, temperature_2m_min:3.5, uv_index_max:4,
    wind_speed_10m_max:28, wind_gusts_10m_max:35, precipitation_probability_max:65 };

  function effW(model, leadH) {
    return model.w * Math.exp(-Math.max(0, leadH) / model.decay);
  }
  function median(a) {
    var s = a.slice().sort(function (x, y) { return x - y; });
    var m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  /* entries: [{v, w}] → {mean, std, n} با حذف پرت */
  function wStats(entries, varName) {
    var e = entries.filter(function (x) { return x.v != null && isFinite(x.v) && x.w > 0; });
    if (!e.length) return { mean: null, std: null, n: 0 };
    if (e.length >= 5 && TRIM[varName] != null) {
      var vals = e.map(function (x) { return x.v; });
      var med = median(vals);
      var mad = median(vals.map(function (v) { return Math.abs(v - med); }));
      var lim = Math.max(3 * 1.4826 * mad, TRIM[varName]);
      var kept = e.filter(function (x) { return Math.abs(x.v - med) <= lim; });
      if (kept.length >= 3) e = kept;
    }
    var sw = 0, sv = 0;
    e.forEach(function (x) { sw += x.w; sv += x.w * x.v; });
    var mean = sv / sw, varr = 0;
    e.forEach(function (x) { varr += x.w * (x.v - mean) * (x.v - mean); });
    return { mean: mean, std: Math.sqrt(varr / sw), n: e.length };
  }

  function circularMean(entries) {
    var x = 0, y = 0, n = 0;
    entries.forEach(function (e) {
      if (e.v == null || !isFinite(e.v)) return;
      var r = e.v * Math.PI / 180;
      x += e.w * Math.cos(r); y += e.w * Math.sin(r); n++;
    });
    if (!n) return null;
    var deg = Math.atan2(y, x) * 180 / Math.PI;
    return (deg + 360) % 360;
  }

  /* رأی وزن‌دار کد وضعیت هوا؛ در تساوی، وضعیت شدیدتر برنده است */
  var SEVERITY = {0:0,1:1,2:2,3:3,45:4,48:5,51:6,53:7,55:8,56:9,57:10,61:11,63:12,65:13,
    66:14,67:15,71:16,73:17,75:18,77:19,80:20,81:21,82:22,85:23,86:24,95:25,96:26,99:27};
  function voteCode(entries) {
    var score = {}, best = null, bestScore = -1;
    entries.forEach(function (e) {
      if (e.v == null || SEVERITY[e.v] == null) return;
      score[e.v] = (score[e.v] || 0) + e.w;
    });
    Object.keys(score).forEach(function (k) {
      var code = +k;
      if (score[k] > bestScore + 1e-9 ||
          (Math.abs(score[k] - bestScore) <= 1e-9 && best != null && SEVERITY[code] > SEVERITY[best])) {
        best = code; bestScore = score[k];
      }
    });
    return best;
  }

  /* میزان اطمینان ۰..۹۶: برآورد هم‌نظری مدل‌ها، نه احتمال قطعی.
     با پراکندگی دما و افق پیش‌بینی به‌صورت نرم کم می‌شود تا عدد نمایشی نباشد. */
  function confidence(std, nModels, leadH) {
    if (std == null || !isFinite(std)) return null;
    var lead = Math.max(0, leadH || 0);
    var c = 96 - 14 * Math.log1p(Math.max(0, std) * 1.5)
      - 18 * (1 - Math.exp(-lead / 168))
      - Math.max(0, 6 - (nModels || 0)) * 3;
    return Math.max(5, Math.min(96, Math.round(c)));
  }

  function modelArrays(section, varName, models) {
    /* [{model, arr}] برای متغیر؛ اگر پسوند مدل نبود، آرایه ساده */
    var out = [];
    models.forEach(function (m) {
      var a = section[varName + '_' + m.id];
      if (Array.isArray(a)) out.push({ model: m, arr: a });
    });
    if (!out.length && Array.isArray(section[varName])) {
      out.push({ model: { id: 'best_match', name: 'Best Match', w: 1, decay: 300 }, arr: section[varName] });
    }
    return out;
  }

  /* ادغام بخش ساعتی/روزانه. leadOf(i) افق پیش‌بینی ساعت i را می‌دهد. */
  function mergeSection(section, vars, models, leadOf) {
    if (!section || !Array.isArray(section.time)) return null;
    var len = section.time.length;
    var out = { time: section.time };
    var spread = new Array(len).fill(null);
    var nModels = new Array(len).fill(0);
    vars.forEach(function (v) {
      var srcs = modelArrays(section, v, models);
      if (!srcs.length) { out[v] = new Array(len).fill(null); return; }
      var arr = new Array(len);
      for (var i = 0; i < len; i++) {
        var lead = leadOf(i);
        var entries = srcs.map(function (s) {
          return { v: s.arr[i], w: effW(s.model, lead) };
        });
        if (v === 'weather_code') arr[i] = voteCode(entries);
        else if (v === 'wind_direction_10m') arr[i] = circularMean(entries);
        else if (v === 'sunrise' || v === 'sunset') {
          var first = srcs.map(function (s) { return s.arr[i]; }).filter(Boolean)[0];
          arr[i] = first || null;
        } else {
          var st = wStats(entries, v);
          arr[i] = st.mean;
          if (v === 'temperature_2m' || v === 'temperature_2m_max') {
            spread[i] = st.std; nModels[i] = st.n;
          }
        }
      }
      out[v] = arr;
    });
    out._tempSpread = spread;
    out._nModels = nModels;
    return out;
  }

  /* احتمال بارش ترکیبی: گزارش مدل‌ها + سهم مدل‌های بارشی */
  function blendPrecipProb(raw, merged, models, leadOf) {
    var probSrc = modelArrays(raw.hourly || {}, 'precipitation_probability', models);
    var precSrc = modelArrays(raw.hourly || {}, 'precipitation', models);
    if (!merged.precipitation_probability) return;
    for (var i = 0; i < merged.time.length; i++) {
      var lead = leadOf(i), wSum = 0, wRain = 0;
      precSrc.forEach(function (s) {
        var v = s.arr[i];
        if (v == null) return;
        var w = effW(s.model, lead);
        wSum += w; if (v >= 0.2) wRain += w;
      });
      var frac = wSum ? (wRain / wSum) * 100 : null;
      var reported = merged.precipitation_probability[i];
      if (frac != null && reported != null) merged.precipitation_probability[i] = 0.5 * reported + 0.5 * frac;
      else if (frac != null) merged.precipitation_probability[i] = frac;
      if (merged.precipitation_probability[i] != null)
        merged.precipitation_probability[i] = Math.max(0, Math.min(100, merged.precipitation_probability[i]));
    }
  }

  function mergeCurrent(raw, models) {
    var cur = raw.current || {};
    var out = { time: cur.time };
    CURRENT.forEach(function (v) {
      var entries = [];
      models.forEach(function (m) {
        var val = cur[v + '_' + m.id];
        if (typeof val === 'number') entries.push({ v: val, w: effW(m, 0) });
      });
      if (!entries.length && typeof cur[v] === 'number')
        entries.push({ v: cur[v], w: 1 });
      if (v === 'weather_code' || v === 'is_day') out[v] = voteCode(entries);
      else if (v === 'wind_direction_10m') out[v] = circularMean(entries);
      else {
        var st = wStats(entries, v);
        out[v] = st.mean;
        if (v === 'temperature_2m') { out._tempSpread = st.std; out._nModels = st.n; }
      }
    });
    return out;
  }

  /* سازگاری روزانه با ساعتی: کارت روزانه و جواب دستیار از یک داده بیایند.
     اگر پوشش ساعتی یک روز کامل است، بیشینه/کمینه/بارش/احتمال/تندباد/UV و
     کد وضعیت از همان ساعتی ادغام‌شده استخراج می‌شود. */
  function reconcileDaily(hourly, daily) {
    if (!hourly || !daily || !Array.isArray(daily.time)) return daily;
    daily.time.forEach(function (date, di) {
      var idx = [];
      hourly.time.forEach(function (t, i) { if (t.slice(0, 10) === date) idx.push(i); });
      if (idx.length < 18) return;
      function vals(v) {
        return idx.map(function (i) { return hourly[v] ? hourly[v][i] : null; })
          .filter(function (x) { return x != null && isFinite(x); });
      }
      var temps = vals('temperature_2m'), pops = vals('precipitation_probability');
      var precs = vals('precipitation'), gusts = vals('wind_gusts_10m');
      var winds = vals('wind_speed_10m'), uvs = vals('uv_index');
      if (temps.length) {
        daily.temperature_2m_max[di] = Math.max.apply(null, temps);
        daily.temperature_2m_min[di] = Math.min.apply(null, temps);
      }
      if (pops.length) daily.precipitation_probability_max[di] = Math.max.apply(null, pops);
      if (precs.length) daily.precipitation_sum[di] =
        precs.reduce(function (a, b) { return a + b; }, 0);
      if (gusts.length) daily.wind_gusts_10m_max[di] = Math.max.apply(null, gusts);
      if (winds.length) daily.wind_speed_10m_max[di] = Math.max.apply(null, winds);
      if (uvs.length) daily.uv_index_max[di] = Math.max.apply(null, uvs);
      var codes = idx.map(function (i) { return hourly.weather_code[i]; })
        .filter(function (c) { return c != null; });
      if (codes.length) {
        var precipTotal = daily.precipitation_sum[di] || 0;
        if (precipTotal >= 0.5) {
          var wet = codes.filter(function (c) { return SEVERITY[c] >= 6; });
          if (wet.length) daily.weather_code[di] =
            wet.sort(function (a, b) { return SEVERITY[b] - SEVERITY[a]; })[0];
        } else {
          var freq = {};
          codes.forEach(function (c) { freq[c] = (freq[c] || 0) + 1; });
          daily.weather_code[di] = +Object.keys(freq)
            .sort(function (a, b) { return freq[b] - freq[a]; })[0];
        }
      }
    });
    return daily;
  }

  function countModels(raw) {
    var h = raw.hourly || {};
    return MODELS.filter(function (m) {
      return Array.isArray(h['temperature_2m_' + m.id]);
    }).length;
  }

  /* raw پاسخ Open-Meteo → داده ادغام‌شده آماده نمایش */
  function merge(raw) {
    var models = MODELS;
    var nowMs = raw.current && raw.current.time ? Date.parse(raw.current.time) : Date.now();
    function leadOfHourly(i) {
      var t = Date.parse(raw.hourly.time[i]);
      return isFinite(t) ? Math.max(0, (t - nowMs) / 3600000) : i;
    }
    function leadOfDaily(i) { return i * 24 + 12; }
    var hourly = mergeSection(raw.hourly, HOURLY, models, leadOfHourly);
    if (hourly) blendPrecipProb(raw, hourly, models, leadOfHourly);
    var daily = reconcileDaily(hourly, mergeSection(raw.daily, DAILY, models, leadOfDaily));
    return {
      current: mergeCurrent(raw, models),
      hourly: hourly,
      daily: daily,
      utcOffsetSeconds: raw.utc_offset_seconds || 0,
      timezone: raw.timezone || '',
      nModels: countModels(raw) || 1,
      modelNames: MODELS.filter(function (m) {
        return raw.hourly && Array.isArray(raw.hourly['temperature_2m_' + m.id]);
      }).map(function (m) { return m.name; })
    };
  }

  function forecastUrl(lat, lon, modelIds) {
    var u = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&current=' + CURRENT.join(',') +
      '&hourly=' + HOURLY.join(',') +
      '&daily=' + DAILY.join(',') +
      '&timezone=auto&forecast_days=7&wind_speed_unit=kmh';
    if (modelIds && modelIds.length) u += '&models=' + modelIds.join(',');
    return u;
  }

  function fetchJson(url, timeoutMs) {
    var opts = { cache: 'no-store' };
    if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout)
      opts.signal = AbortSignal.timeout(timeoutMs || 15000);
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (d) {
      if (d && d.error) throw new Error(d.reason || 'api error');
      return d;
    });
  }

  /* تلاش پلکانی: ۱۰ مدل → ۴ مدل اصلی → بهترین مدل تکی */
  function fetchForecast(lat, lon) {
    var tiers = [MODELS.map(function (m) { return m.id; }), CORE, null];
    var attempt = function (i) {
      return fetchJson(forecastUrl(lat, lon, tiers[i]), 18000).then(function (d) {
        if (!d.hourly || !d.current) throw new Error('bad data');
        return d;
      }).catch(function (e) {
        if (i + 1 < tiers.length) return attempt(i + 1);
        throw e;
      });
    };
    return attempt(0);
  }

  /* nowcast بارش ۱۵ دقیقه‌ای (بهترین تلاش؛ نبودش خطا نیست) */
  function fetchNowcast(lat, lon) {
    var u = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
      '&minutely_15=precipitation,weather_code,temperature_2m&timezone=auto&forecast_minutely_15=12';
    return fetchJson(u, 10000).then(function (d) {
      var m = d.minutely_15;
      if (!m || !Array.isArray(m.precipitation)) return null;
      if (m.precipitation.every(function (v) { return v == null; })) return null;
      return m;
    }).catch(function () { return null; });
  }

  function fetchAqi(lat, lon) {
    var u = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + lat +
      '&longitude=' + lon + '&current=us_aqi,european_aqi,pm2_5,pm10&timezone=auto';
    return fetchJson(u, 10000).then(function (d) {
      return d.current && d.current.us_aqi != null ? d.current : null;
    }).catch(function () { return null; });
  }

  var api = {
    MODELS: MODELS, CORE: CORE, HOURLY: HOURLY, CURRENT: CURRENT, DAILY: DAILY,
    effW: effW, wStats: wStats, circularMean: circularMean, voteCode: voteCode,
    confidence: confidence, merge: merge, reconcileDaily: reconcileDaily, forecastUrl: forecastUrl,
    fetchForecast: fetchForecast, fetchNowcast: fetchNowcast, fetchAqi: fetchAqi
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WX = api;
})(typeof window !== 'undefined' ? window : globalThis);
