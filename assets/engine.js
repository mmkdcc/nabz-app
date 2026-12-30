/* ============================================================
   موتور پیش‌بینی چندمدلی (Multi-model ensemble)
   ------------------------------------------------------------
   روش کار:
   ۱) داده از ۱۰ مدل جهانی Open-Meteo گرفته می‌شود و با میانگین
      ۵ آنسامبل (ECMWF IFS/AIFS، Google WeatherNext 3، GEFS، ICON EPS)
      و ۵۱ عضو آنسامبل ECMWF برای احتمال بارش ساعتی ترکیب می‌شود.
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
  /* میانگین آنسامبل‌ها: برای پیش‌بینی ساعتی، میانگین آنسامبل از مدل تکی
     مهارت بیشتری دارد و پراکندگی‌اش عدم‌قطعیت واقعی را نشان می‌دهد. */
  var ENS = [
    { id: 'ecmwf_ifs025_ensemble_mean', name: 'ECMWF ENS', w: 1.00, decay: 420 },
    { id: 'google_weathernext3_ensemble_mean', name: 'WeatherNext', w: 0.90, decay: 420 },
    { id: 'ecmwf_aifs025_ensemble_mean', name: 'ECMWF AI ENS', w: 0.85, decay: 420 },
    { id: 'dwd_icon_eps_ensemble_mean_seamless', name: 'ICON EPS', w: 0.70, decay: 230 },
    { id: 'ncep_gefs025_ensemble_mean', name: 'GEFS', w: 0.55, decay: 270 },
    { id: 'google_weathernext2_ensemble_mean', name: 'WeatherNext 2', w: 0.80, decay: 420 },
    { id: 'ncep_aigefs025_ensemble_mean', name: 'AIGEFS', w: 0.60, decay: 300 },
    { id: 'ncep_hgefs025_ensemble_mean', name: 'HGEFS', w: 0.60, decay: 300 },
    { id: 'bom_access_global_ensemble_mean', name: 'ACCESS ENS', w: 0.45, decay: 220 }
  ];
  /* سیستم‌های آنسامبل با اعضای واقعی؛ زنده تست شده‌اند (جمعاً ~۲۵۴ عضو) */
  var MEMBER_SYSTEMS = [
    { id: 'ecmwf_ifs025_ensemble', name: 'ECMWF ENS', w: 1.00 },
    { id: 'ecmwf_aifs025_ensemble', name: 'ECMWF AI ENS', w: 0.85 },
    { id: 'google_weathernext2_ensemble', name: 'WeatherNext 2', w: 0.85 },
    { id: 'ncep_gefs025', name: 'GEFS', w: 0.55 },
    { id: 'ukmo_global_ensemble_20km', name: 'UKMO ENS', w: 0.70 },
    { id: 'gem_global_ensemble', name: 'GEM ENS', w: 0.50 },
    { id: 'bom_access_global_ensemble', name: 'ACCESS ENS', w: 0.45 }
  ];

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

  var weightMul = {};
  function effW(model, leadH) {
    return model.w * (weightMul[model.id] || 1) * Math.exp(-Math.max(0, leadH) / model.decay);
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

  function quantile(sorted, q) {
    if (!sorted.length) return null;
    var pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }
  /* آمار ساعتی تجمیعی از اعضای چند سیستم آنسامبل با وزن مهارتی هر سیستم */
  function pooledMemberStats(systems) {
    var list = (systems || []).filter(function (x) { return x && x.hourly && Array.isArray(x.hourly.time); });
    if (!list.length) return null;
    var times = list[0].hourly.time;
    var out = { time: times, pop: [], tP10: [], tP50: [], tP90: [], precP50: [], precP90: [],
      windMean: [], cloudMean: [], humMean: [], n: 0 };
    var parsed = list.map(function (x) {
      var h = x.hourly, idx = {};
      h.time.forEach(function (t, i) { idx[t] = i; });
      function keys(v) { return Object.keys(h).filter(function (k) {
        return new RegExp('^' + v + '(_member\\d+)?$').test(k); }); }
      var tk = keys('temperature_2m');
      out.n += tk.length;
      return { h: h, idx: idx, w: x.w || 1, t: tk, p: keys('precipitation'),
        wind: keys('wind_speed_10m'), cloud: keys('cloud_cover'), hum: keys('relative_humidity_2m') };
    });
    if (out.n < 20) return null;
    function collect(varKeys, time, weighted) {
      var vals = [];
      parsed.forEach(function (x) {
        var i = x.idx[time]; if (i == null) return;
        var ks = x[varKeys]; if (!ks.length) return;
        var per = x.w / ks.length;
        ks.forEach(function (k) { var v = x.h[k][i];
          if (v != null && isFinite(v)) vals.push(weighted ? { v: v, w: per } : v); });
      });
      return vals;
    }
    function wMean(vals) {
      if (!vals.length) return null;
      var sw = 0, sv = 0;
      vals.forEach(function (e) { sw += e.w; sv += e.w * e.v; });
      return sv / sw;
    }
    times.forEach(function (time) {
      var ts = collect('t', time).sort(function (a, b) { return a - b; });
      var ps = collect('p', time);
      var pw = collect('p', time, true);
      var psSorted = ps.slice().sort(function (a, b) { return a - b; });
      out.tP10.push(quantile(ts, 0.1)); out.tP50.push(quantile(ts, 0.5)); out.tP90.push(quantile(ts, 0.9));
      out.precP50.push(quantile(psSorted, 0.5)); out.precP90.push(quantile(psSorted, 0.9));
      var sw = 0, rain = 0;
      pw.forEach(function (e) { sw += e.w; if (e.v >= 0.2) rain += e.w; });
      out.pop.push(sw ? 100 * rain / sw : null);
      out.windMean.push(wMean(collect('wind', time, true)));
      out.cloudMean.push(wMean(collect('cloud', time, true)));
      out.humMean.push(wMean(collect('hum', time, true)));
    });
    return out;
  }
  /* آمار ساعتی از اعضای آنسامبل ECMWF: احتمال واقعی بارش و چندک دما */
  function memberStats(hourly) {
    if (!hourly || !Array.isArray(hourly.time)) return null;
    var tKeys = Object.keys(hourly).filter(function (k) { return /^temperature_2m(_member\d+)?$/.test(k); });
    var pKeys = Object.keys(hourly).filter(function (k) { return /^precipitation(_member\d+)?$/.test(k); });
    if (tKeys.length < 10 && pKeys.length < 10) return null;
    var out = { time: hourly.time, pop: [], tP10: [], tP50: [], tP90: [], precP50: [], precP90: [], n: Math.max(tKeys.length, pKeys.length) };
    for (var i = 0; i < hourly.time.length; i++) {
      var ts = tKeys.map(function (k) { return hourly[k][i]; }).filter(function (v) { return v != null && isFinite(v); }).sort(function (a, b) { return a - b; });
      var ps = pKeys.map(function (k) { return hourly[k][i]; }).filter(function (v) { return v != null && isFinite(v); }).sort(function (a, b) { return a - b; });
      out.tP10.push(quantile(ts, 0.1)); out.tP50.push(quantile(ts, 0.5)); out.tP90.push(quantile(ts, 0.9));
      out.precP50.push(quantile(ps, 0.5)); out.precP90.push(quantile(ps, 0.9));
      out.pop.push(ps.length ? 100 * ps.filter(function (v) { return v >= 0.2; }).length / ps.length : null);
    }
    return out;
  }
  /* ترکیب آنسامبل با خروجی مدل‌های تکی، ساعت‌به‌ساعت.
     وزن آنسامبل با افق بیشتر می‌شود؛ احتمال بارش از اعضای واقعی می‌آید. */
  function applyEnsemble(hourly, raw, leadOf) {
    if (!hourly) return hourly;
    var ens = raw._ens && raw._ens.hourly, mem = raw._members;
    if (!ens && !mem) return hourly;
    var idxByTime = {};
    if (ens && Array.isArray(ens.time)) ens.time.forEach(function (t, i) { idxByTime[t] = i; });
    var memIdx = {};
    if (mem && Array.isArray(mem.time)) mem.time.forEach(function (t, i) { memIdx[t] = i; });
    function ensMean(varName, ei, lead) {
      if (!ens || ei == null) return null;
      var entries = ENS.map(function (m) {
        var a = ens[varName + '_' + m.id];
        return { v: Array.isArray(a) ? a[ei] : null, w: effW(m, lead) };
      });
      var st = wStats(entries, varName);
      return st.n ? st : null;
    }
    for (var i = 0; i < hourly.time.length; i++) {
      var lead = leadOf(i), ei = idxByTime[hourly.time[i]], mi = memIdx[hourly.time[i]];
      var wEns = 0.35 + 0.25 * (1 - Math.exp(-lead / 72)); /* ۰٫۳۵ تا ۰٫۶۰ */
      var tEns = ensMean('temperature_2m', ei, lead);
      if (tEns && hourly.temperature_2m[i] != null)
        hourly.temperature_2m[i] = (1 - wEns) * hourly.temperature_2m[i] + wEns * tEns.mean;
      if (mem && mi != null && mem.tP50[mi] != null && hourly.temperature_2m[i] != null)
        hourly.temperature_2m[i] = 0.85 * hourly.temperature_2m[i] + 0.15 * mem.tP50[mi];
      var pEns = ensMean('precipitation', ei, lead);
      if (pEns && hourly.precipitation[i] != null)
        hourly.precipitation[i] = Math.max(0, 0.5 * hourly.precipitation[i] + 0.5 * pEns.mean);
      var wnd = ensMean('wind_speed_10m', ei, lead);
      if (wnd && hourly.wind_speed_10m[i] != null)
        hourly.wind_speed_10m[i] = 0.7 * hourly.wind_speed_10m[i] + 0.3 * wnd.mean;
      var cld = ensMean('cloud_cover', ei, lead);
      if (cld && hourly.cloud_cover[i] != null)
        hourly.cloud_cover[i] = Math.max(0, Math.min(100, 0.7 * hourly.cloud_cover[i] + 0.3 * cld.mean));
      /* بقیه متغیرها هم از آنسامبل سهم می‌گیرند، نه فقط دما و بارش */
      [['apparent_temperature',0.35,null],['dew_point_2m',0.3,null],
       ['relative_humidity_2m',0.3,[0,100]],['pressure_msl',0.3,null],
       ['wind_gusts_10m',0.3,[0,null]],['visibility',0.25,[0,null]],
       ['uv_index',0.25,[0,null]]].forEach(function (spec) {
        var v = spec[0], wgt = spec[1], range = spec[2];
        var em = ensMean(v, ei, lead);
        if (em && hourly[v] && hourly[v][i] != null) {
          var val = (1 - wgt) * hourly[v][i] + wgt * em.mean;
          if (range) {
            if (range[0] != null) val = Math.max(range[0], val);
            if (range[1] != null) val = Math.min(range[1], val);
          }
          hourly[v][i] = val;
        }
      });
      if (mem && mi != null) {
        if (mem.windMean && mem.windMean[mi] != null && hourly.wind_speed_10m[i] != null)
          hourly.wind_speed_10m[i] = 0.75 * hourly.wind_speed_10m[i] + 0.25 * mem.windMean[mi];
        if (mem.cloudMean && mem.cloudMean[mi] != null && hourly.cloud_cover[i] != null)
          hourly.cloud_cover[i] = Math.max(0, Math.min(100, 0.75 * hourly.cloud_cover[i] + 0.25 * mem.cloudMean[mi]));
        if (mem.humMean && mem.humMean[mi] != null && hourly.relative_humidity_2m[i] != null)
          hourly.relative_humidity_2m[i] = Math.max(0, Math.min(100, 0.8 * hourly.relative_humidity_2m[i] + 0.2 * mem.humMean[mi]));
      }
      /* احتمال بارش ساعتی: سهم اعضای بارشی، معتبرترین برآورد */
      if (mem && mi != null && mem.pop[mi] != null) {
        var cur = hourly.precipitation_probability[i];
        hourly.precipitation_probability[i] = cur == null ? mem.pop[mi]
          : Math.max(0, Math.min(100, 0.55 * mem.pop[mi] + 0.45 * cur));
      }
      /* عدم‌قطعیت کالیبره: پراکندگی مدل‌ها + پهنای آنسامبل */
      var spreads = [];
      if (hourly._tempSpread[i] != null) spreads.push(hourly._tempSpread[i]);
      if (tEns && tEns.std != null) spreads.push(tEns.std);
      if (ens && ei != null) {
        var sp = ENS.map(function (m) { var a = ens['temperature_2m_spread_' + m.id]; return Array.isArray(a) ? a[ei] : null; })
          .filter(function (v) { return v != null && isFinite(v); });
        if (sp.length) spreads.push(sp.reduce(function (a, b) { return a + b; }, 0) / sp.length);
      }
      if (mem && mi != null && mem.tP90[mi] != null && mem.tP10[mi] != null)
        spreads.push((mem.tP90[mi] - mem.tP10[mi]) / 2.5631);
      if (spreads.length) hourly._tempSpread[i] =
        Math.sqrt(spreads.reduce(function (a, b) { return a + b * b; }, 0) / spreads.length);
      /* سازگاری وضعیت هر ساعت با احتمال و مقدار بارش همان ساعت */
      var pop = hourly.precipitation_probability[i], prec = hourly.precipitation[i] || 0;
      var code = hourly.weather_code[i], temp = hourly.temperature_2m[i];
      if (pop != null && pop >= 60 && prec >= 0.2 && (code == null || SEVERITY[code] < 6))
        hourly.weather_code[i] = temp != null && temp <= 0.5 ? 71 : (prec >= 2.5 ? 65 : prec >= 0.8 ? 63 : 61);
      else if (pop != null && pop < 15 && prec < 0.1 && code != null && SEVERITY[code] >= 6 && SEVERITY[code] < 25)
        hourly.weather_code[i] = (hourly.cloud_cover[i] || 0) >= 70 ? 3 : (hourly.cloud_cover[i] || 0) >= 35 ? 2 : 1;
    }
    hourly._ensApplied = true;
    return hourly;
  }

  /* مدل مستقل MET Norway (yr.no): بدون کلید، CORS باز، زنده تست شده */
  var METNO_CODE = { clearsky:0, fair:1, partlycloudy:2, cloudy:3, fog:45,
    lightrainshowers:80, rainshowers:81, heavyrainshowers:82, lightrain:61, rain:63, heavyrain:65,
    lightsnowshowers:85, snowshowers:85, heavysnowshowers:86, lightsnow:71, snow:73, heavysnow:75,
    lightsleetshowers:66, sleetshowers:66, heavysleetshowers:67, lightsleet:66, sleet:66, heavysleet:67,
    rainshowersandthunder:95, heavyrainshowersandthunder:95, lightrainshowersandthunder:95,
    rainandthunder:95, heavyrainandthunder:95, lightrainandthunder:95,
    snowshowersandthunder:95, heavysnowshowersandthunder:95, lightsnowshowersandthunder:95,
    snowandthunder:95, heavysnowandthunder:95, lightsnowandthunder:95,
    sleetshowersandthunder:95, heavysleetshowersandthunder:95, lightsleetshowersandthunder:95,
    sleetandthunder:95, heavysleetandthunder:95, lightsleetandthunder:95 };
  function parseMetNo(json, utcOffsetSeconds) {
    var ts = json && json.properties && json.properties.timeseries;
    if (!Array.isArray(ts) || !ts.length) return null;
    var off = (utcOffsetSeconds || 0) * 1000, out = {};
    ts.forEach(function (e) {
      var ms = Date.parse(e.time); if (!isFinite(ms)) return;
      var local = new Date(ms + off).toISOString().slice(0, 13) + ':00';
      var d = e.data || {}, inst = (d.instant || {}).details || {};
      var n1 = d.next_1_hours || {}, n6 = d.next_6_hours || {};
      var sym = ((n1.summary || n6.summary || {}).symbol_code || '').replace(/_(day|night|polartwilight)$/, '');
      var det = n1.details || {};
      out[local] = {
        temperature_2m: inst.air_temperature,
        relative_humidity_2m: inst.relative_humidity,
        cloud_cover: inst.cloud_area_fraction,
        pressure_msl: inst.air_pressure_at_sea_level,
        wind_speed_10m: inst.wind_speed != null ? inst.wind_speed * 3.6 : null,
        wind_direction_10m: inst.wind_from_direction,
        precipitation: det.precipitation_amount,
        precipitation_probability: det.probability_of_precipitation,
        weather_code: METNO_CODE[sym] != null ? METNO_CODE[sym] : null
      };
    });
    return Object.keys(out).length ? out : null;
  }
  function applyMetNo(hourly, metno, leadOf) {
    if (!hourly || !metno) return hourly;
    var vars = ['temperature_2m','relative_humidity_2m','cloud_cover','pressure_msl','wind_speed_10m','precipitation'];
    for (var i = 0; i < hourly.time.length; i++) {
      var m = metno[hourly.time[i]]; if (!m) continue;
      var lead = leadOf(i);
      var w = 0.22 * Math.exp(-lead / 120); /* مدل مستقل، وزن بیشتر در ساعت‌های نزدیک */
      vars.forEach(function (v) {
        if (m[v] != null && hourly[v] && hourly[v][i] != null)
          hourly[v][i] = (1 - w) * hourly[v][i] + w * m[v];
      });
      if (m.precipitation_probability != null && hourly.precipitation_probability[i] != null)
        hourly.precipitation_probability[i] = Math.max(0, Math.min(100,
          0.8 * hourly.precipitation_probability[i] + 0.2 * m.precipitation_probability));
      if (m.weather_code != null && hourly.weather_code[i] != null &&
          SEVERITY[m.weather_code] >= 25 && SEVERITY[hourly.weather_code[i]] < 25)
        hourly.weather_code[i] = m.weather_code; /* هشدار رعدوبرق مدل مستقل گم نشود */
    }
    hourly._metnoApplied = true;
    return hourly;
  }

  /* کالیبراسیون با داده گذشته: خطای واقعی هر مدل در برابر ERA5
     وزن مدل‌ها و偏差 دما/رطوبت/باد را برای همان شهر اصلاح می‌کند */
  function calibration(prev, arch) {
    if (!prev || !arch || !prev.hourly || !arch.hourly) return null;
    var archIdx = {};
    (arch.hourly.time || []).forEach(function (t, i) { archIdx[t] = i; });
    var stats = {}, biasSum = { temperature_2m: [0, 0], relative_humidity_2m: [0, 0], wind_speed_10m: [0, 0] };
    var scales = { temperature_2m: 1, relative_humidity_2m: 12, wind_speed_10m: 8 };
    MODELS.forEach(function (m) {
      var err = 0, n = 0;
      Object.keys(scales).forEach(function (v) {
        var fc = prev.hourly[v + '_previous_day1_' + m.id];
        var obs = arch.hourly[v];
        if (!Array.isArray(fc) || !Array.isArray(obs)) return;
        (prev.hourly.time || []).forEach(function (t, i) {
          var oi = archIdx[t];
          if (oi == null || fc[i] == null || obs[oi] == null) return;
          err += Math.abs(fc[i] - obs[oi]) / scales[v]; n++;
          if (m.id === 'ecmwf_ifs025') { biasSum[v][0] += fc[i] - obs[oi]; biasSum[v][1]++; }
        });
      });
      if (n >= 48) stats[m.id] = err / n;
    });
    var ids = Object.keys(stats);
    if (ids.length < 4) return null;
    var med = median(ids.map(function (id) { return stats[id]; }));
    var mul = {};
    ids.forEach(function (id) {
      mul[id] = Math.max(0.6, Math.min(1.5, Math.pow(med / Math.max(stats[id], 0.05), 0.7)));
    });
    function bias(v, cap) {
      var b = biasSum[v];
      if (!b[1]) return 0;
      return Math.max(-cap, Math.min(cap, 0.5 * b[0] / b[1]));
    }
    return { weightMul: mul, models: ids.length,
      bias: { temperature_2m: bias('temperature_2m', 2),
              relative_humidity_2m: bias('relative_humidity_2m', 10),
              wind_speed_10m: bias('wind_speed_10m', 6) } };
  }
  function applyBias(hourly, calib, leadOf) {
    if (!hourly || !calib || !calib.bias) return hourly;
    for (var i = 0; i < hourly.time.length; i++) {
      var decay = Math.exp(-leadOf(i) / 72);
      if (hourly.temperature_2m[i] != null)
        hourly.temperature_2m[i] -= calib.bias.temperature_2m * decay;
      if (hourly.relative_humidity_2m[i] != null)
        hourly.relative_humidity_2m[i] = Math.max(0, Math.min(100,
          hourly.relative_humidity_2m[i] - calib.bias.relative_humidity_2m * decay));
      if (hourly.wind_speed_10m[i] != null)
        hourly.wind_speed_10m[i] = Math.max(0, hourly.wind_speed_10m[i] - calib.bias.wind_speed_10m * decay);
    }
    return hourly;
  }

  /* ---------- زمان شهر ----------
     Open-Meteo با timezone=auto زمان‌های محلیِ بدون آفست می‌دهد و
     utc_offset_seconds آفست همان شهر است. این زمان‌ها هرگز نباید با
     Date.parse به‌عنوان ساعت دستگاه خوانده شوند؛ «الآن» همیشه از
     لحظه واقعی + آفست شهر ساخته و current کهنه/اشتباه رد می‌شود. */
  function pad2(n) { return String(n).padStart(2, '0'); }
  function localIsoFromEpoch(epochMs, offsetSeconds) {
    var d = new Date(epochMs + (offsetSeconds || 0) * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) +
      'T' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  }
  function epochFromLocalIso(iso, offsetSeconds) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(iso || ''));
    if (!m) return NaN;
    return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - (offsetSeconds || 0) * 1000;
  }
  function offsetFromTimezone(timezone, epochMs) {
    if (!timezone || typeof Intl === 'undefined' || !Intl.DateTimeFormat) return 0;
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-US', { timeZone: timezone, hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(new Date(epochMs)).forEach(function (p) { parts[p.type] = p.value; });
      var asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day,
        +parts.hour % 24, +parts.minute, +parts.second);
      return Math.round((asUtc - epochMs) / 1000);
    } catch (e) { return 0; }
  }
  function resolveOffset(raw, epochMs) {
    return raw && isFinite(raw.utc_offset_seconds)
      ? raw.utc_offset_seconds
      : offsetFromTimezone(raw && raw.timezone, epochMs);
  }
  function isDayLocal(iso, daily) {
    var date = String(iso || '').slice(0, 10), hm = String(iso || '').slice(11, 16);
    if (daily && Array.isArray(daily.time)) {
      var di = daily.time.indexOf(date);
      if (di >= 0 && daily.sunrise && daily.sunset && daily.sunrise[di] && daily.sunset[di])
        return hm >= daily.sunrise[di].slice(11, 16) && hm < daily.sunset[di].slice(11, 16) ? 1 : 0;
    }
    var hr = +hm.slice(0, 2);
    return hr >= 6 && hr < 19 ? 1 : 0;
  }
  function hourlyAt(hourly, epochMs, offsetSeconds) {
    if (!hourly || !Array.isArray(hourly.time) || !hourly.time.length) return null;
    var idx = -1;
    for (var i = 0; i < hourly.time.length; i++) {
      if (epochFromLocalIso(hourly.time[i], offsetSeconds) <= epochMs) idx = i;
      else break;
    }
    if (idx < 0) idx = 0;
    var next = Math.min(idx + 1, hourly.time.length - 1);
    var t0 = epochFromLocalIso(hourly.time[idx], offsetSeconds);
    var t1 = epochFromLocalIso(hourly.time[next], offsetSeconds);
    var f = next > idx && t1 > t0 ? Math.max(0, Math.min(1, (epochMs - t0) / (t1 - t0))) : 0;
    function num(v) {
      var a = hourly[v] ? hourly[v][idx] : null, b = hourly[v] ? hourly[v][next] : null;
      if (a == null) return b;
      if (b == null) return a;
      return a + (b - a) * f;
    }
    return { index: idx, temperature_2m: num('temperature_2m'),
      apparent_temperature: num('apparent_temperature'),
      relative_humidity_2m: num('relative_humidity_2m'),
      precipitation: num('precipitation'),
      weather_code: hourly.weather_code ? hourly.weather_code[idx] : null,
      cloud_cover: num('cloud_cover'), pressure_msl: num('pressure_msl'),
      wind_speed_10m: num('wind_speed_10m'),
      wind_direction_10m: hourly.wind_direction_10m ? hourly.wind_direction_10m[idx] : null,
      wind_gusts_10m: num('wind_gusts_10m'),
      _tempSpread: hourly._tempSpread ? hourly._tempSpread[idx] : null,
      _nModels: hourly._nModels ? hourly._nModels[idx] : null };
  }
  function normalizeCurrent(current, hourly, daily, epochMs, offsetSeconds) {
    var cityNow = localIsoFromEpoch(epochMs, offsetSeconds);
    var reportedMs = epochFromLocalIso(current && current.time, offsetSeconds);
    var ageMin = isFinite(reportedMs) ? (epochMs - reportedMs) / 60000 : Infinity;
    var stale = !(ageMin >= -30 && ageMin <= 60);
    var out = current || {};
    if (stale) {
      var synth = hourlyAt(hourly, epochMs, offsetSeconds);
      if (synth) {
        var keepSpread = out._tempSpread, keepModels = out._nModels;
        out = synth;
        if (out._tempSpread == null) out._tempSpread = keepSpread;
        if (out._nModels == null) out._nModels = keepModels;
      }
      out._repaired = true;
      out._reportedTime = current && current.time;
    }
    out.time = cityNow;
    out.is_day = isDayLocal(cityNow, daily);
    if (out.precipitation != null && out.precipitation >= 0.2 &&
        (out.weather_code == null || SEVERITY[out.weather_code] < 6))
      out.weather_code = out.temperature_2m != null && out.temperature_2m <= 0.5 ? 71 :
        (out.precipitation >= 2.5 ? 65 : out.precipitation >= 0.8 ? 63 : 61);
    return { current: out, cityNow: cityNow, stale: stale, ageMin: ageMin };
  }
  function cacheFresh(raw, cachedAt, epochMs) {
    epochMs = isFinite(epochMs) ? epochMs : Date.now();
    if (!raw || !isFinite(cachedAt) || epochMs - cachedAt >= 15 * 60 * 1000) return false;
    var reported = epochFromLocalIso(raw.current && raw.current.time, resolveOffset(raw, epochMs));
    var age = epochMs - reported;
    return isFinite(age) && age >= -30 * 60 * 1000 && age <= 60 * 60 * 1000;
  }
  function sliceFromToday(hourly, daily, cityNow) {
    var today = cityNow.slice(0, 10), di = daily && daily.time ? daily.time.indexOf(today) : -1;
    if (di > 0) {
      Object.keys(daily).forEach(function (k) {
        if (Array.isArray(daily[k])) daily[k] = daily[k].slice(di);
      });
    }
    if (hourly && Array.isArray(hourly.time)) {
      var hi = hourly.time.findIndex(function (t) { return t.slice(0, 10) >= today; });
      if (hi > 0) Object.keys(hourly).forEach(function (k) {
        if (Array.isArray(hourly[k])) hourly[k] = hourly[k].slice(hi);
      });
    }
    return Math.max(0, di);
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
    if (out.precipitation != null && out.precipitation >= 0.2 &&
        (out.weather_code == null || SEVERITY[out.weather_code] < 6))
      out.weather_code = out.temperature_2m != null && out.temperature_2m <= 0.5 ? 71 :
        (out.precipitation >= 2.5 ? 65 : out.precipitation >= 0.8 ? 63 : 61);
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
          if (wet.length) {
            var wf = {};
            wet.forEach(function (c) { wf[c] = (wf[c] || 0) + 1; });
            daily.weather_code[di] = +Object.keys(wf).sort(function (a, b) {
              return wf[b] - wf[a] || SEVERITY[b] - SEVERITY[a];
            })[0];
          }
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
  function merge(raw, options) {
    var models = MODELS;
    var nowMs = options && isFinite(options.nowMs) ? options.nowMs : Date.now();
    var offsetSeconds = resolveOffset(raw, nowMs);
    function leadOfHourly(i) {
      var t = epochFromLocalIso(raw.hourly.time[i], offsetSeconds);
      return isFinite(t) ? Math.max(0, (t - nowMs) / 3600000) : i;
    }
    function leadOfDaily(i) { return i * 24 + 12; }
    weightMul = (raw._calib && raw._calib.weightMul) || {};
    var hourly = mergeSection(raw.hourly, HOURLY, models, leadOfHourly);
    if (hourly) {
      blendPrecipProb(raw, hourly, models, leadOfHourly);
      applyEnsemble(hourly, raw, leadOfHourly);
      applyMetNo(hourly, parseMetNo(raw._metno, offsetSeconds), leadOfHourly);
      applyBias(hourly, raw._calib, leadOfHourly);
    }
    var daily = reconcileDaily(hourly, mergeSection(raw.daily, DAILY, models, leadOfDaily));
    var normalized = normalizeCurrent(mergeCurrent(raw, models), hourly, daily, nowMs, offsetSeconds);
    sliceFromToday(hourly, daily, normalized.cityNow);
    var nowHourIndex = hourly && Array.isArray(hourly.time)
      ? hourly.time.findIndex(function (t) { return t.slice(0, 13) >= normalized.cityNow.slice(0, 13); })
      : -1;
    var result = {
      current: normalized.current,
      cityNow: normalized.cityNow,
      currentStale: normalized.stale,
      nowHourIndex: nowHourIndex < 0 && hourly ? Math.max(0, hourly.time.length - 1) : Math.max(0, nowHourIndex),
      hourly: hourly,
      daily: daily,
      utcOffsetSeconds: offsetSeconds,
      timezone: raw.timezone || '',
      nModels: countModels(raw) || 1,
      ensMembers: raw._members ? raw._members.n : 0,
      calibrated: !!(raw._calib && raw._calib.models),
      metno: !!(hourly && hourly._metnoApplied),
      modelNames: MODELS.filter(function (m) {
        return raw.hourly && Array.isArray(raw.hourly['temperature_2m_' + m.id]);
      }).map(function (m) { return m.name; })
    };
    weightMul = {};
    return result;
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

  /* آنسامبل‌ها موازی با پیش‌بینی اصلی؛ نبودشان خطا نیست */
  function fetchEnsemble(lat, lon) {
    var base = 'https://ensemble-api.open-meteo.com/v1/ensemble?latitude=' + lat + '&longitude=' + lon +
      '&timezone=auto&forecast_days=7';
    var means = fetchJson(base + '&hourly=temperature_2m,temperature_2m_spread,precipitation,wind_speed_10m,cloud_cover&models=' +
      ENS.map(function (m) { return m.id; }).join(','), 15000).catch(function () { return null; });
    /* متغیرهای تکمیلی جدا درخواست می‌شوند تا اگر مدلی یکی را نداشت،
       درخواست اصلی آنسامبل از دست نرود */
    var extra = fetchJson(base + '&hourly=apparent_temperature,dew_point_2m,relative_humidity_2m,pressure_msl,wind_gusts_10m,visibility,uv_index&models=' +
      ENS.map(function (m) { return m.id; }).join(','), 15000).catch(function () { return null; });
    var memberBase = 'https://ensemble-api.open-meteo.com/v1/ensemble?latitude=' + lat + '&longitude=' + lon +
      '&timezone=auto&forecast_days=4&hourly=temperature_2m,precipitation,wind_speed_10m,cloud_cover,relative_humidity_2m&models=';
    var members = Promise.all(MEMBER_SYSTEMS.map(function (sys) {
      return fetchJson(memberBase + sys.id, 20000)
        .then(function (d) { return d && d.hourly ? { hourly: d.hourly, w: sys.w } : null; })
        .catch(function () { return null; });
    })).then(function (systems) {
      return pooledMemberStats(systems) ||
        memberStats((systems.filter(Boolean)[0] || {}).hourly);
    }).catch(function () { return null; });
    return Promise.all([means, members, extra]).then(function (r) {
      if (r[0] && r[0].hourly && r[2] && r[2].hourly &&
          JSON.stringify(r[0].hourly.time) === JSON.stringify(r[2].hourly.time))
        Object.keys(r[2].hourly).forEach(function (k) {
          if (k !== 'time') r[0].hourly[k] = r[2].hourly[k];
        });
      return { ens: r[0], members: r[1] };
    });
  }

  function fetchMetNo(lat, lon) {
    return fetchJson('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' +
      lat + '&lon=' + lon, 12000).catch(function () { return null; });
  }
  /* کالیبراسیون گذشته؛ ۲۴ ساعت کش محلی تا هر بار دانلود نشود */
  function fetchCalibration(lat, lon) {
    var key = 'wx-calib-' + lat.toFixed(2) + '-' + lon.toFixed(2);
    try {
      var cached = JSON.parse(localStorage.getItem(key) || 'null');
      if (cached && Date.now() - cached.at < 86400000) return Promise.resolve(cached.data);
    } catch (e) { /* بدون کش ادامه بده */ }
    function dayStr(daysAgo) {
      return new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
    }
    var prev = fetchJson('https://previous-runs-api.open-meteo.com/v1/forecast?latitude=' + lat +
      '&longitude=' + lon + '&hourly=temperature_2m_previous_day1,relative_humidity_2m_previous_day1,' +
      'wind_speed_10m_previous_day1&models=' + MODELS.map(function (m) { return m.id; }).join(',') +
      '&past_days=14&forecast_days=1&timezone=auto', 20000).catch(function () { return null; });
    var arch = fetchJson('https://archive-api.open-meteo.com/v1/archive?latitude=' + lat +
      '&longitude=' + lon + '&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m' +
      '&start_date=' + dayStr(14) + '&end_date=' + dayStr(4) + '&timezone=auto', 20000)
      .catch(function () { return null; });
    return Promise.all([prev, arch]).then(function (r) {
      var data = calibration(r[0], r[1]);
      if (data) {
        try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), data: data })); } catch (e) {}
      }
      return data;
    }).catch(function () { return null; });
  }

  /* تلاش پلکانی: ۱۰ مدل → ۴ مدل اصلی → بهترین مدل تکی؛ آنسامبل موازی */
  function fetchForecast(lat, lon) {
    var ensP = fetchEnsemble(lat, lon);
    var metP = fetchMetNo(lat, lon);
    var calP = fetchCalibration(lat, lon);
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
    function deadline(p, ms) {
      return Promise.race([p, new Promise(function (res) {
        setTimeout(function () { res(null); }, ms);
      })]);
    }
    return attempt(0).then(function (main) {
      /* داده تکمیلی دقت را بالا می‌برد ولی نباید صفحه را معطل کند */
      return Promise.all([deadline(ensP, 9000), deadline(metP, 5000),
        deadline(calP, 5000)]).then(function (r) {
        if (r[0] && r[0].ens) main._ens = r[0].ens;
        if (r[0] && r[0].members) main._members = r[0].members;
        if (r[1]) main._metno = r[1];
        if (r[2]) main._calib = r[2];
        return main;
      });
    });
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
    MODELS: MODELS, CORE: CORE, ENS: ENS, HOURLY: HOURLY, CURRENT: CURRENT, DAILY: DAILY,
    effW: effW, wStats: wStats, circularMean: circularMean, voteCode: voteCode,
    confidence: confidence, merge: merge, reconcileDaily: reconcileDaily, forecastUrl: forecastUrl,
    fetchForecast: fetchForecast, fetchEnsemble: fetchEnsemble, memberStats: memberStats,
    applyEnsemble: applyEnsemble, fetchNowcast: fetchNowcast, fetchAqi: fetchAqi,
    MEMBER_SYSTEMS: MEMBER_SYSTEMS, pooledMemberStats: pooledMemberStats,
    parseMetNo: parseMetNo, applyMetNo: applyMetNo, calibration: calibration,
    applyBias: applyBias, fetchMetNo: fetchMetNo, fetchCalibration: fetchCalibration,
    localIsoFromEpoch: localIsoFromEpoch, epochFromLocalIso: epochFromLocalIso,
    resolveOffset: resolveOffset, isDayLocal: isDayLocal, normalizeCurrent: normalizeCurrent,
    cacheFresh: cacheFresh
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WX = api;
})(typeof window !== 'undefined' ? window : globalThis);
