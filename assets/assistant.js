/* دستیار محلی آب‌وهوا — روی دستگاه، از داده واقعی ensemble جواب می‌دهد.
   مدل زبانی نیست؛ موتور پاسخ‌گویی داده‌محور است: سریع، دقیق و بدون اینترنت اضافه. */
(function (global) {
  'use strict';
  function pn(s) { return String(s).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function fmt(v, digits) {
    if (v == null || !isFinite(v)) return '—';
    var n = digits ? v.toFixed(digits) : String(Math.round(v));
    return pn(n.replace('-', '−').replace('.', '٫'));
  }
  function norm(q) {
    return String(q || '').toLowerCase()
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
      .replace(/[؟?!.،,]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var DAY_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
  function condName(code) {
    if (global.UI) return global.UI.condName(code);
    return 'نامشخص';
  }
  function isRain(c) { return (c >= 51 && c <= 67) || (c >= 80 && c <= 82); }
  function isSnow(c) { return (c >= 71 && c <= 77) || c === 85 || c === 86; }

  function clothing(feels, pop, windKmh, uv) {
    var parts = [];
    if (feels == null) return 'داده دما کامل نیست.';
    if (feels <= 0) parts.push('لباس خیلی گرم: کاپشن ضخیم، شال و دستکش');
    else if (feels <= 8) parts.push('کاپشن گرم و لباس لایه‌ای');
    else if (feels <= 14) parts.push('ژاکت یا کاپشن سبک');
    else if (feels <= 20) parts.push('لباس آستین‌بلند سبک کافی است');
    else if (feels <= 27) parts.push('تی‌شرت و لباس خنک');
    else parts.push('لباس خیلی خنک و روشن؛ آب همراه داشته باش');
    if (pop != null && pop >= 40) parts.push('چتر یا بارانی حتماً بردار');
    else if (pop != null && pop >= 20) parts.push('یک چتر کوچک بد نیست');
    if (windKmh != null && windKmh >= 35) parts.push('بادگیر هم لازم می‌شود');
    if (uv != null && uv >= 6) parts.push('ضدآفتاب و عینک آفتابی فراموش نشود');
    return parts.join('؛ ') + '.';
  }

  /* data: خروجی WX.merge؛ cityName: نام شهر؛ opts:{aqi, nowcast} */
  function answer(question, data, cityName, opts) {
    opts = opts || {};
    if (!data || !data.hourly || !data.current)
      return 'هنوز داده پیش‌بینی آماده نیست؛ چند لحظه دیگر دوباره بپرس.';
    var q = norm(question);
    var h = data.hourly, d = data.daily, cur = data.current;
    var start = Math.max(0, h.time.findIndex(function (t) {
      return t.slice(0, 13) >= (cur.time || '').slice(0, 13);
    }));
    function idxs(count, from) {
      var out = [], s = from == null ? start : from;
      for (var k = 0; k < count && s + k < h.time.length; k++) out.push(s + k);
      return out;
    }
    function dayIdx(offset) {
      if (!d || !d.time[offset]) return [];
      return h.time.map(function (t, i) { return t.slice(0, 10) === d.time[offset] ? i : -1; })
        .filter(function (i) { return i >= 0; });
    }
    function dayOffsetFromQ() {
      if (/پس فردا|پس‌فردا|day after tomorrow/.test(q)) return 2;
      if (/فردا|tomorrow/.test(q)) return 1;
      var m = q.match(/(\d+)\s*(روز|days?)/);
      if (m) return Math.min(6, Math.max(0, +m[1]));
      for (var i = 0; i < 7; i++) if (q.indexOf(DAY_FA[i]) >= 0) {
        if (!d) return 0;
        for (var j = 0; j < d.time.length; j++)
          if (DAY_FA[new Date(d.time[j] + 'T12:00:00Z').getUTCDay()] === DAY_FA[i]) return j;
      }
      return 0;
    }
    function dayName(off) {
      if (off === 0) return 'امروز';
      if (off === 1) return 'فردا';
      if (off === 2) return 'پس‌فردا';
      if (d && d.time[off]) return DAY_FA[new Date(d.time[off] + 'T12:00:00Z').getUTCDay()];
      return pn(off) + ' روز دیگر';
    }
    function hourRange(list) {
      if (!list.length) return '';
      return 'ساعت ' + pn(h.time[list[0]].slice(11, 16)) + ' تا ' + pn(h.time[list[list.length - 1]].slice(11, 16));
    }
    var off = dayOffsetFromQ();
    var en = /[a-z]/.test(q) && !/[؀-ۿ]/.test(q);

    /* --- بارش --- */
    if (/باران|بارش|برف|rain|snow|چتر|umbrella/.test(q)) {
      var snowQ = /برف|snow/.test(q);
      var win = /فردا|tomorrow|پس/.test(q) ? dayIdx(off) : idxs(24);
      var hits = win.filter(function (i) {
        return snowQ ? isSnow(h.weather_code[i])
          : (isRain(h.weather_code[i]) || (h.precipitation_probability[i] || 0) >= 40);
      });
      var maxPop = Math.max.apply(null, win.map(function (i) { return h.precipitation_probability[i] || 0; }).concat([0]));
      var total = win.reduce(function (s, i) { return s + (h.precipitation[i] || 0); }, 0);
      if (!hits.length)
        return (snowQ ? 'برفی' : 'بارش قابل توجهی') + ' در ' +
          (/فردا|tomorrow/.test(q) ? dayName(off) : '۲۴ ساعت آینده') +
          ' پیش‌بینی نمی‌شود؛ بیشترین احتمال بارش ' + fmt(maxPop) + '٪ است.' +
          (en ? ' No significant precipitation expected.' : '');
      return (snowQ ? 'برف' : 'بارش') + ' از ' + hourRange(hits) + ' پیش‌بینی می‌شود؛ ' +
        'بیشترین احتمال ' + fmt(maxPop) + '٪ و مجموع بارش حدود ' + fmt(total, 1) + ' میلی‌متر است.';
    }
    /* --- لباس --- */
    if (/بپوشم|لباس|wear|clothes|پوشش/.test(q)) {
      var di = dayIdx(off);
      var feels = off === 0 ? cur.apparent_temperature
        : di.length ? Math.max.apply(null, di.map(function (i) { return h.apparent_temperature[i]; })) : null;
      var pop = d ? d.precipitation_probability_max[off] : null;
      var windMax = d ? d.wind_gusts_10m_max[off] : cur.wind_gusts_10m;
      var uv = d ? d.uv_index_max[off] : null;
      return 'برای ' + dayName(off) + ' (دمای احساسی حدود ' + fmt(feels) + ' درجه): ' +
        clothing(feels, pop, windMax, uv);
    }
    /* --- سردترین/گرم‌ترین ساعت --- */
    if (/سردترین|گرمترین|گرم‌ترین|coldest|warmest|hottest|کمینه|بیشینه/.test(q)) {
      var cold = /سردترین|coldest|کمینه/.test(q);
      var list = idxs(24), best = list[0];
      list.forEach(function (i) {
        if (cold ? h.temperature_2m[i] < h.temperature_2m[best]
                 : h.temperature_2m[i] > h.temperature_2m[best]) best = i;
      });
      return (cold ? 'سردترین' : 'گرم‌ترین') + ' ساعت ۲۴ ساعت آینده ساعت ' +
        pn(h.time[best].slice(11, 16)) + ' با دمای ' + fmt(h.temperature_2m[best]) + ' درجه است.';
    }
    /* --- باد --- */
    if (/باد|wind|طوفان|storm/.test(q)) {
      var wl = idxs(24), wBest = wl[0];
      wl.forEach(function (i) { if ((h.wind_gusts_10m[i] || 0) > (h.wind_gusts_10m[wBest] || 0)) wBest = i; });
      return 'الآن باد ' + fmt(cur.wind_speed_10m) + ' کیلومتر بر ساعت است؛ ' +
        'شدیدترین تندباد ۲۴ ساعت آینده ' + fmt(h.wind_gusts_10m[wBest]) +
        ' کیلومتر بر ساعت، حدود ساعت ' + pn(h.time[wBest].slice(11, 16)) + ' پیش‌بینی می‌شود.';
    }
    /* --- آخر هفته --- */
    if (/آخر هفته|اخر هفته|weekend/.test(q) && d) {
      var parts = [];
      for (var j = 0; j < d.time.length; j++) {
        var dow = new Date(d.time[j] + 'T12:00:00Z').getUTCDay();
        if (dow === 5 || dow === 4) { /* پنجشنبه و جمعه */
          parts.push(DAY_FA[dow] + ': ' + condName(d.weather_code[j]) + '، ' +
            fmt(d.temperature_2m_min[j]) + ' تا ' + fmt(d.temperature_2m_max[j]) + ' درجه' +
            (d.precipitation_probability_max[j] >= 20
              ? '، احتمال بارش ' + fmt(d.precipitation_probability_max[j]) + '٪' : ''));
        }
      }
      if (parts.length) return 'آخر هفته در ' + (cityName || 'شهر') + ' — ' + parts.join('؛ ') + '.';
    }
    /* --- مقایسه روزها / بهترین روز --- */
    if (/بهترین روز|کدام روز|کدوم روز|best day|مقایسه/.test(q) && d) {
      var scores = d.time.map(function (_, j) {
        var mid = (d.temperature_2m_max[j] + d.temperature_2m_min[j]) / 2;
        return 100 - Math.abs(mid - 22) * 3 - (d.precipitation_probability_max[j] || 0) * 0.6 -
          Math.max(0, (d.wind_gusts_10m_max[j] || 0) - 30);
      });
      var bi = scores.indexOf(Math.max.apply(null, scores));
      return 'بهترین روز هفته آینده ' + dayName(bi) + ' است: ' + condName(d.weather_code[bi]) +
        '، ' + fmt(d.temperature_2m_min[bi]) + ' تا ' + fmt(d.temperature_2m_max[bi]) +
        ' درجه و احتمال بارش ' + fmt(d.precipitation_probability_max[bi] || 0) + '٪.';
    }
    /* --- بیرون رفتن / ورزش / پیاده‌روی --- */
    if (/بیرون|پیاده|ورزش|دویدن|دوچرخه|پیک نیک|پیک‌نیک|run|walk|outside|picnic/.test(q)) {
      var good = idxs(24).filter(function (i) {
        var hr = +h.time[i].slice(11, 13);
        return hr >= 6 && hr <= 21 && (h.precipitation_probability[i] || 0) < 25 &&
          h.temperature_2m[i] >= 12 && h.temperature_2m[i] <= 30 && (h.wind_gusts_10m[i] || 0) < 40;
      });
      if (!good.length) return 'در ۲۴ ساعت آینده بازه ایده‌آلی برای بیرون رفتن نیست؛ ' +
        'بهترین کار صبر کردن تا بهبود شرایط است.';
      return 'بهترین بازه برای بیرون رفتن ' + hourRange(good) + ' است؛ دما حدود ' +
        fmt(h.temperature_2m[good[0]]) + ' تا ' + fmt(h.temperature_2m[good[good.length - 1]]) +
        ' درجه و احتمال بارش پایین است.';
    }
    /* --- کیفیت هوا --- */
    if (/کیفیت هوا|آلودگی|aqi|air/.test(q)) {
      if (opts.aqi && opts.aqi.us_aqi != null)
        return 'شاخص کیفیت هوا الآن ' + fmt(opts.aqi.us_aqi) + ' است' +
          (opts.aqi.pm2_5 != null ? ' و PM2.5 حدود ' + fmt(opts.aqi.pm2_5, 1) : '') + '.';
      return 'داده کیفیت هوا در این لحظه در دسترس نیست.';
    }
    /* --- طلوع/غروب --- */
    if (/طلوع|غروب|sunrise|sunset/.test(q) && d)
      return dayName(off) + ' طلوع ساعت ' + pn((d.sunrise[off] || '').slice(11, 16)) +
        ' و غروب ساعت ' + pn((d.sunset[off] || '').slice(11, 16)) + ' است.';
    /* --- چند ساعت آینده / خلاصه --- */
    if (/چند ساعت|ساعت آینده|next hours|خلاصه|summary/.test(q)) {
      var list6 = idxs(6);
      var t0 = h.temperature_2m[list6[0]], t1 = h.temperature_2m[list6[list6.length - 1]];
      var pop6 = Math.max.apply(null, list6.map(function (i) { return h.precipitation_probability[i] || 0; }));
      return 'در ۶ ساعت آینده دما از ' + fmt(t0) + ' به ' + fmt(t1) + ' درجه می‌رسد، ' +
        'وضعیت غالب ' + condName(h.weather_code[list6[2]]) + ' و بیشترین احتمال بارش ' + fmt(pop6) + '٪ است.';
    }
    /* --- روز مشخص / عمومی --- */
    if (d && d.time[off] != null && (/فردا|پس|امروز|هوا چطور|وضعیت|tomorrow|today|weather/.test(q) || off > 0)) {
      var conf = global.WX ? global.WX.confidence(d._tempSpread[off], d._nModels[off] || data.nModels, off * 24 + 12) : null;
      return dayName(off) + ' در ' + (cityName || 'شهر') + ': ' + condName(d.weather_code[off]) +
        '، دما ' + fmt(d.temperature_2m_min[off]) + ' تا ' + fmt(d.temperature_2m_max[off]) + ' درجه' +
        (d.precipitation_probability_max[off] != null
          ? '، احتمال بارش ' + fmt(d.precipitation_probability_max[off]) + '٪' : '') +
        (conf != null ? ' (اطمینان پیش‌بینی ' + fmt(conf) + '٪)' : '') + '. ' +
        clothing((d.temperature_2m_max[off] + d.temperature_2m_min[off]) / 2,
          d.precipitation_probability_max[off], d.wind_gusts_10m_max[off], d.uv_index_max[off]);
    }
    return 'الآن در ' + (cityName || 'شهر') + ' ' + condName(cur.weather_code) + ' است و دما ' +
      fmt(cur.temperature_2m) + ' درجه (احساس ' + fmt(cur.apparent_temperature) + ' درجه)، ' +
      'رطوبت ' + fmt(cur.relative_humidity_2m) + '٪ و باد ' + fmt(cur.wind_speed_10m) +
      ' کیلومتر بر ساعت. می‌توانی درباره باران، لباس فردا، سردترین ساعت، باد یا آخر هفته بپرسی.';
  }

  var SUGGESTIONS = [
    'باران کی می‌آید؟', 'فردا چه بپوشم؟', 'سردترین ساعت کی است؟',
    'آخر هفته چطور است؟', 'بهترین زمان بیرون رفتن؟', 'باد چقدر شدید می‌شود؟',
    'بهترین روز هفته کدام است؟', '۶ ساعت آینده چه می‌شود؟'
  ];
  var api = { answer: answer, clothing: clothing, norm: norm, SUGGESTIONS: SUGGESTIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WXA = api;
})(typeof window !== 'undefined' ? window : globalThis);
