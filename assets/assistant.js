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
      .replace(/[؟?!.،,]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/بارون/g,'باران').replace(/میاد|می آد/g,'می‌آید')
      .replace(/میشه|می شه/g,'می‌شود').replace(/چیه/g,'چیست')
      .replace(/کیه/g,'کی است').replace(/چطوره/g,'چطور است')
      .replace(/خوبه/g,'خوب است').replace(/سرده/g,'سرد است')
      .replace(/گرمه/g,'گرم است').replace(/بپوشم چی|چی بپوشم/g,'چه بپوشم');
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
    if (feels == null) return 'داده دما کامل نیست، یه کم صبر کن.';
    if (feels <= 0) parts.push('لباس خیلی گرم: کاپشن ضخیم، شال و دستکش');
    else if (feels <= 8) parts.push('کاپشن گرم و لباس لایه‌ای');
    else if (feels <= 14) parts.push('ژاکت یا کاپشن سبک');
    else if (feels <= 20) parts.push('لباس آستین‌بلند سبک کافیه');
    else if (feels <= 27) parts.push('تی‌شرت و لباس خنک');
    else parts.push('لباس خیلی خنک و روشن؛ آب همرات باشه');
    if (pop != null && pop >= 40) parts.push('چتر یا بارانی حتماً بردار');
    else if (pop != null && pop >= 20) parts.push('یه چتر کوچیک بد نیست');
    if (windKmh != null && windKmh >= 35) parts.push('بادگیر هم لازم می‌شه');
    if (uv != null && uv >= 6) parts.push('ضدآفتاب و عینک آفتابی یادت نره');
    return parts.join('؛ ') + '.';
  }

  /* data: خروجی WX.merge؛ cityName: نام شهر؛ opts:{aqi, nowcast} */
  function answer(question, data, cityName, opts) {
    opts = opts || {};
    if (!data || !data.hourly || !data.current)
      return 'هنوز داده پیش‌بینی آماده نیست؛ یه لحظه دیگه دوباره بپرس.';
    var q = norm(question);
    /* حافظه مکالمه: موضوع و روز سؤال قبلی برای پیگیری‌های کوتاه */
    var hist = (opts.history || []).filter(function (m) { return m && m.role === 'me'; });
    var prevQ = hist.length ? norm(hist[hist.length - 1].text) : '';
    function topicOf(t) {
      if (/باران|بارش|برف|چتر|rain|snow/.test(t)) return 'rain';
      if (/بپوشم|لباس|wear/.test(t)) return 'clothes';
      if (/باد|طوفان|wind/.test(t)) return 'wind';
      if (/بیرون|پیاده|ورزش|دویدن|پیک/.test(t)) return 'outside';
      if (/سفر|رانندگی|جاده/.test(t)) return 'trip';
      if (/کشاورزی|باغ|آبیاری|محصول|سمپاشی/.test(t)) return 'farm';
      if (/ماهیگیری|ماهی/.test(t)) return 'fish';
      if (/عکاسی|عکس/.test(t)) return 'photo';
      if (/شنا|استخر|دریا|ساحل/.test(t)) return 'swim';
      if (/کمپ|چادر|طبیعت/.test(t)) return 'camp';
      return '';
    }
    var prevTopic = topicOf(prevQ);
    var followUp = /^(پس|خب|و|چرا|چطور|کی|کجا|چقدر|چند)/.test(q) ||
      /چی شد|پس چی|همون|همان|اون|آن روز|ببرم|بپوشم چی|نظرت/.test(q) || q.split(' ').length <= 3;
    if (prevTopic && followUp && !topicOf(q)) {
      var topicWords = { rain: 'باران', clothes: 'لباس', wind: 'باد', outside: 'بیرون رفتن',
        trip: 'رانندگی', farm: 'کشاورزی', fish: 'ماهیگیری', photo: 'عکاسی', swim: 'شنا', camp: 'کمپ' };
      if (/چتر|ببرم/.test(q)) q = 'باران چتر ' + q;
      else q = topicWords[prevTopic] + ' ' + q;
      if (!/فردا|پس|امروز|امشب/.test(q) && /فردا/.test(prevQ)) q += ' فردا';
    }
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
          ' پیش‌بینی نمی‌شه؛ بیشترین احتمال بارش ' + fmt(maxPop) + '٪ است.' +
          (en ? ' No significant precipitation expected.' : '');
      return (snowQ ? 'برف' : 'بارش') + ' از ' + hourRange(hits) + ' پیش‌بینی می‌شه؛ ' +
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
        ' کیلومتر بر ساعت، حدود ساعت ' + pn(h.time[wBest].slice(11, 16)) + ' پیش‌بینی می‌شه.';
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

    /* --- سلام و تشکر --- */
    if (/^(سلام|درود|hi|hello|hey)/.test(q))
      return 'سلام! 👋 الآن در ' + (cityName || 'شهر') + ' ' + condName(cur.weather_code) +
        ' و دما ' + fmt(cur.temperature_2m) + ' درجه است. درباره باران، لباس، باد یا آخر هفته ازم بپرس.';
    if (/ممنون|مرسی|تشکر|thanks|thank/.test(q))
      return 'خواهش می‌کنم 🌤️ هر وقت درباره هوا سؤالی داشتی اینجام.';
    /* --- رطوبت / فشار / UV / احساس --- */
    if (/رطوبت|humidity|شرجی/.test(q))
      return 'رطوبت الآن ' + fmt(cur.relative_humidity_2m) + '٪ است' +
        (cur.dew_point_2m != null ? ' و نقطه شبنم ' + fmt(cur.dew_point_2m) + ' درجه' : '') + '؛ ' +
        (cur.relative_humidity_2m >= 75 ? 'هوا شرجی حس می‌شه.' :
         cur.relative_humidity_2m <= 35 ? 'هوا خشکه؛ آب کافی بخور.' : 'در محدوده راحتی است.');
    if (/فشار|pressure/.test(q)) {
      var pr = h.surface_pressure ? h.surface_pressure[start] : null;
      return pr != null ? 'فشار هوا الآن حدود ' + fmt(pr) + ' هکتوپاسکال است.' :
        'داده فشار در این لحظه در دسترس نیست.';
    }
    if (/uv|فرابنفش|ضدآفتاب|آفتاب سوخت/.test(q)) {
      var uvNow = h.uv_index ? h.uv_index[start] : null;
      var uvMax = d ? d.uv_index_max[off] : null;
      return 'شاخص UV الآن ' + fmt(uvNow, 1) + ' و بیشینه ' + dayName(off) + ' ' + fmt(uvMax, 1) +
        ' است' + (uvMax != null && uvMax >= 6 ? '؛ ضدآفتاب و کلاه یادت نرود.' : '.');
    }
    if (/احساس|حس می|feels/.test(q))
      return 'دما الآن ' + fmt(cur.temperature_2m) + ' درجه است ولی به‌خاطر ' +
        (cur.wind_speed_10m >= 20 ? 'باد' : cur.relative_humidity_2m >= 70 ? 'رطوبت' : 'شرایط محیط') +
        ' مثل ' + fmt(cur.apparent_temperature) + ' درجه حس می‌شه.';
    /* --- امشب / صبح / عصر --- */
    if (/امشب|tonight|صبح|عصر|ظهر|نیمه شب|نیمه‌شب/.test(q)) {
      var want = /امشب|tonight|نیمه/.test(q) ? [21, 22, 23, 0, 1, 2, 3] :
                 /صبح/.test(q) ? [6, 7, 8, 9, 10] : /ظهر/.test(q) ? [11, 12, 13, 14] : [16, 17, 18, 19, 20];
      var sel = idxs(30).filter(function (i) { return want.indexOf(+h.time[i].slice(11, 13)) >= 0; }).slice(0, 7);
      if (sel.length) {
        var lo = Math.min.apply(null, sel.map(function (i) { return h.temperature_2m[i]; }));
        var hi2 = Math.max.apply(null, sel.map(function (i) { return h.temperature_2m[i]; }));
        var pp = Math.max.apply(null, sel.map(function (i) { return h.precipitation_probability[i] || 0; }));
        return (/امشب|tonight/.test(q) ? 'امشب' : /صبح/.test(q) ? 'صبح' : /ظهر/.test(q) ? 'ظهر' : 'عصر') +
          ' در ' + (cityName || 'شهر') + ': ' + condName(h.weather_code[sel[Math.floor(sel.length / 2)]]) +
          '، دما ' + fmt(lo) + ' تا ' + fmt(hi2) + ' درجه و بیشترین احتمال بارش ' + fmt(pp) + '٪.';
      }
    }
    /* --- یخبندان / گرما --- */
    if (/یخبندان|یخ می|سرما|frost|freeze/.test(q) && d) {
      var coldDay = -1;
      for (var cj = 0; cj < d.time.length; cj++) if (d.temperature_2m_min[cj] <= 2) { coldDay = cj; break; }
      return coldDay >= 0
        ? 'بله، ' + dayName(coldDay) + ' کمینه دما به ' + fmt(d.temperature_2m_min[coldDay]) +
          ' درجه می‌رسد؛ مراقب یخ‌زدگی لوله‌ها و جاده باش.'
        : 'در ۷ روز آینده یخبندانی پیش‌بینی نمی‌شه؛ سردترین کمینه ' +
          fmt(Math.min.apply(null, d.temperature_2m_min)) + ' درجه است.';
    }
    if (/گرما|گرم می|heat|داغ/.test(q) && d) {
      var hotDay = d.temperature_2m_max.indexOf(Math.max.apply(null, d.temperature_2m_max));
      return 'گرم‌ترین روز پیش رو ' + dayName(hotDay) + ' با بیشینه ' +
        fmt(d.temperature_2m_max[hotDay]) + ' درجه است.';
    }
    /* --- مقایسه فردا با امروز --- */
    if (/مقایسه|نسبت به امروز|گرمتر|سردتر|گرم‌تر|سرد‌تر/.test(q) && d && d.time[1]) {
      var diff = d.temperature_2m_max[1] - d.temperature_2m_max[0];
      return 'فردا ' + (Math.abs(diff) < 1 ? 'تقریباً مثل امروز' :
        fmt(Math.abs(diff)) + ' درجه ' + (diff > 0 ? 'گرم‌تر' : 'سردتر') + ' از امروز') +
        ' است؛ بیشینه ' + fmt(d.temperature_2m_max[1]) + ' درجه و ' + condName(d.weather_code[1]) + '.';
    }
    /* --- سفر / رانندگی --- */
    if (/سفر|رانندگی|جاده|drive|trip/.test(q)) {
      var risk = idxs(24).filter(function (i) {
        return (h.precipitation_probability[i] || 0) >= 50 || (h.wind_gusts_10m[i] || 0) >= 55 ||
          isSnow(h.weather_code[i]);
      });
      return risk.length
        ? 'برای رانندگی در ۲۴ ساعت آینده حواست به ' + hourRange(risk) +
          ' باشد؛ بارش یا باد شدید پیش‌بینی می‌شه.'
        : 'شرایط جاده در ۲۴ ساعت آینده آرام به نظر می‌رسد؛ بارش یا باد خطرناکی پیش‌بینی نمی‌شه.';
    }
    /* --- کشاورزی و باغ --- */
    if (/کشاورزی|باغ|آبیاری|محصول|سمپاشی|کود|گلخانه/.test(q) && d) {
      var rainSoon = idxs(48).reduce(function (s2, i) { return s2 + (h.precipitation[i] || 0); }, 0);
      var frost = Math.min.apply(null, d.temperature_2m_min.slice(0, 3));
      return 'در ۴۸ ساعت آینده مجموع بارش حدود ' + fmt(rainSoon, 1) + ' میلی‌متر و سردترین کمینه ' +
        fmt(frost) + ' درجه است؛ ' + (rainSoon >= 5 ? 'آبیاری را عقب بینداز و سم‌پاشی را به بعد از بارش موکول کن.' :
        frost <= 2 ? 'مراقب سرمازدگی محصول باش و پوشش محافظ آماده کن.' :
        'شرایط برای آبیاری صبح زود و کار باغ مناسبه.') +
        ' اگر خواستی، ساعت دقیق بارش را هم می‌گویم.';
    }
    /* --- ماهیگیری / شنا / کمپ / عکاسی --- */
    if (/ماهیگیری|ماهی|شنا|استخر|دریا|ساحل|کمپ|چادر|عکاسی|عکس/.test(q)) {
      var calm = idxs(24).filter(function (i) {
        var hr = +h.time[i].slice(11, 13);
        return hr >= 5 && hr <= 20 && (h.precipitation_probability[i] || 0) < 30 &&
          (h.wind_gusts_10m[i] || 0) < 35;
      });
      var act = /ماهی/.test(q) ? 'ماهیگیری' : /شنا|استخر|دریا|ساحل/.test(q) ? 'شنا و ساحل' :
        /کمپ|چادر/.test(q) ? 'کمپ' : 'عکاسی';
      if (!calm.length) return 'برای ' + act + ' در ۲۴ ساعت آینده بازه آرامی نیست؛ بارش یا باد مزاحم است. ' +
        'اگر برنامه‌ات قطعی است، ساعت دقیق بارش را ازم بپرس.';
      return 'بهترین بازه برای ' + act + ' ' + hourRange(calm) + ' است؛ دما ' +
        fmt(h.temperature_2m[calm[0]]) + ' تا ' + fmt(h.temperature_2m[calm[calm.length - 1]]) +
        ' درجه، باد ملایم و احتمال بارش پایین.' +
        (/عکس/.test(q) && d ? ' نور طلایی حوالی طلوع ' + pn((d.sunrise[0] || '').slice(11, 16)) +
          ' و غروب ' + pn((d.sunset[0] || '').slice(11, 16)) + ' است.' : '');
    }
    /* --- مه و دید --- */
    if (/مه|دید|visibility|fog/.test(q)) {
      var vis = h.visibility ? h.visibility[start] : null;
      return vis != null ? 'دید افقی الآن حدود ' + fmt(vis / 1000, 1) + ' کیلومتر است' +
        (vis < 1000 ? '؛ مه غلیظ است، در رانندگی خیلی احتیاط کن.' : '.') :
        'داده دید افقی در این لحظه در دسترس نیست.';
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


  /* جواب غنی: متن + کارت ساعتی کوچک برای سؤال‌های زمانی/بارشی */
  function answerRich(question, data, cityName, opts) {
    var text = answer(question, data, cityName, opts);
    try {
      var cur = data && data.current, d = data && data.daily;
      var histN = ((opts && opts.history) || []).length;
      if (cur && d && histN % 2 === 0 && !/ممنون|مرسی/.test(norm(question))) {
        var pop = d.precipitation_probability_max[0] || 0;
        if (pop >= 50) text += ' راستی، امروز احتمال بارش بالاست؛ چتر را دم دست بگذار.';
        else if ((d.uv_index_max[0] || 0) >= 7) text += ' راستی، UV امروز بالاست؛ ضدآفتاب یادت نرود.';
        else if (d.temperature_2m_min[0] <= 2) text += ' راستی، امشب سرد می‌شود؛ لباس گرم آماده کن.';
        else text += ' اگر برنامه خاصی داری بگو تا دقیق‌تر راهنمایی کنم.';
      }
    } catch (e) {}
    var hours = null;
    try {
      var q = norm(question);
      if (data && data.hourly && /باران|بارش|برف|rain|snow|چند ساعت|ساعت آینده|امشب|فردا|tomorrow|tonight/.test(q)) {
        var h = data.hourly, cur = data.current;
        var start = Math.max(0, h.time.findIndex(function (t) {
          return t.slice(0, 13) >= (cur.time || '').slice(0, 13);
        }));
        var from = start;
        if (/فردا|tomorrow/.test(q) && data.daily && data.daily.time[1]) {
          var fi = h.time.findIndex(function (t) { return t.slice(0, 10) === data.daily.time[1]; });
          if (fi >= 0) from = fi + 6;
        }
        hours = [];
        for (var k = 0; k < 8 && from + k * 2 < h.time.length; k++) {
          var i = from + k * 2;
          hours.push({
            time: pn(h.time[i].slice(11, 16)),
            temp: h.temperature_2m[i],
            pop: h.precipitation_probability[i],
            code: h.weather_code[i],
            hour: +h.time[i].slice(11, 13)
          });
        }
        if (hours.length < 3) hours = null;
      }
    } catch (e) { hours = null; }
    return { text: text, hours: hours };
  }

  var SUGGESTIONS = [
    'بارون کی میاد؟', 'فردا چی بپوشم؟', 'امشب سرد می‌شه؟',
    'آخر هفته هوا چطوره؟', 'کی برم بیرون بهتره؟', 'باد خیلی شدید می‌شه؟',
    'بهترین روز هفته کدومه؟', 'تا چند ساعت دیگه هوا چطوره؟'
  ];
  var api = { answer: answer, answerRich: answerRich, clothing: clothing, norm: norm, SUGGESTIONS: SUGGESTIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WXA = api;
})(typeof window !== 'undefined' ? window : globalThis);
