/* دستیار محلی آب‌وهوا — روی دستگاه، از داده واقعی ensemble جواب می‌دهد.
   موتور مکالمه داده‌محور: زمینه گفتگو (روز، موضوع، قصد) را نگه می‌دارد تا
   پیگیری‌های کوتاه مثل «از چه ساعتی؟» بر اساس همان بحث قبلی جواب داده شوند. */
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
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه').replace(/‌/g, ' ')
      .replace(/[؟?!.،,؛;]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/بارون/g, 'باران').replace(/میاد|می آد|می آید/g, 'می‌آید')
      .replace(/میشه|می شه/g, 'می‌شود').replace(/چیه/g, 'چیست')
      .replace(/کیه/g, 'کی است').replace(/چطوره/g, 'چطور است')
      .replace(/خوبه/g, 'خوب است').replace(/سرده/g, 'سرد است')
      .replace(/گرمه/g, 'گرم است').replace(/اونجا/g, 'آنجا')
      .replace(/اون/g, 'آن').replace(/همون/g, 'همان')
      .replace(/بپوشم چی|چی بپوشم/g, 'چه بپوشم')
      .replace(/پس فردا/g, 'پس‌فردا')
      .replace(/میگم|می گم/g, 'می‌گم').replace(/منظورته|منظورتون/g, 'منظورت')
      .replace(/دیگه/g, 'دیگر').replace(/یه ساعت/g, 'یک ساعت')
      .replace(/نیم ساعت/g, 'نیم‌ساعت').replace(/ربع ساعت/g, 'ربع‌ساعت');
  }
  var DAY_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
  function condName(code) { return global.UI ? global.UI.condName(code) : 'نامشخص'; }
  function isRain(c) { return (c >= 51 && c <= 67) || (c >= 80 && c <= 82); }
  function isSnow(c) { return (c >= 71 && c <= 77) || c === 85 || c === 86; }
  function isPrecip(c) { return isRain(c) || isSnow(c) || c === 95 || c === 96 || c === 99; }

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

  /* ---------- تشخیص روز و موضوع ---------- */
  function weekdayOf(data, off) {
    var d = data && data.daily;
    if (!d || !d.time || !d.time[0]) return -1;
    var p = d.time[0].split('-');
    var base = Date.UTC(+p[0], +p[1] - 1, +p[2]);
    return new Date(base + off * 864e5).getUTCDay();
  }
  function detectDay(q, data) {
    var d = data && data.daily, n = d && d.time ? d.time.length : 7;
    if (/آخر هفته|اخر هفته|weekend/.test(q)) {
      for (var i = 0; i < n; i++) if (weekdayOf(data, i) === 5) return { off: i, weekend: true };
      return { off: Math.min(4, n - 1), weekend: true };
    }
    if (/پس‌فردا|day after tomorrow/.test(q)) return { off: 2 };
    var m = q.match(/(\d+)\s*(روز دیگر|روز دیگه|روز بعد|days?)/);
    if (m) return { off: Math.min(n - 1, Math.max(0, +m[1])) };
    if (/فردا|tomorrow/.test(q)) return { off: 1 };
    for (var j = 0; j < 7; j++) {
      if (q.indexOf(norm(DAY_FA[j])) >= 0) {
        for (var k = 0; k < n; k++) if (weekdayOf(data, k) === j) return { off: k };
        return { off: 0 };
      }
    }
    if (/امروز|امشب|today|tonight/.test(q)) return { off: 0 };
    return null;
  }
  function detectTopic(q) {
    if (/چه بپوشم|لباس|پوشش|wear|clothes|چتر ببرم|بارانی ببرم/.test(q)) return 'clothes';
    if (/باران|بارش|برف|چتر|rain|snow|umbrella/.test(q)) return 'rain';
    if (/باد|طوفان|wind|storm/.test(q)) return 'wind';
    if (/سردترین|گرمترین|گرم‌ترین|کمینه|بیشینه|coldest|warmest|hottest/.test(q)) return 'extreme';
    if (/بهترین روز|کدام روز|کدوم روز|best day/.test(q)) return 'bestday';
    if (/بیرون|پیاده|ورزش|دویدن|دوچرخه|پیک نیک|run|walk|outside|picnic/.test(q)) return 'outside';
    if (/کشاورزی|باغ|آبیاری|محصول|سمپاشی|کود|گلخانه/.test(q)) return 'farm';
    if (/ماهیگیری|ماهی/.test(q)) return 'fish';
    if (/عکاسی|عکس/.test(q)) return 'photo';
    if (/شنا|استخر|دریا|ساحل/.test(q)) return 'swim';
    if (/کمپ|چادر|طبیعت/.test(q)) return 'camp';
    if (/سفر|رانندگی|جاده|drive|trip/.test(q)) return 'trip';
    if (/کیفیت هوا|آلودگی|aqi/.test(q)) return 'aqi';
    if (/طلوع|غروب|sunrise|sunset/.test(q)) return 'sun';
    if (/رطوبت|شرجی|humidity/.test(q)) return 'humidity';
    if (/یخبندان|یخ می|سرمازدگی|frost|freeze/.test(q)) return 'frost';
    if (/(^| )مه( |$)|دید افقی|visibility|fog/.test(q)) return 'fog';
    if (/چند ساعت|ساعت آینده|next hours|خلاصه|summary/.test(q)) return 'nexthours';
    if (/وضعیت|هوا چطور|هوا چیست|weather|forecast|پیش بینی|پیش‌بینی/.test(q)) return 'weather';
    return '';
  }
  var FOLLOW = /^(پس|خب|و|چرا|چطور|کی|کجا|چقدر|چند|از چه|تا کی|تا چه|اوج|شروع|تمام|تموم|ادامه|بعدش|بعد از|آن روز|همان روز|آنجا|همین|این|آن)\b/;
  function isFollowUp(q) {
    return FOLLOW.test(q) || /چی شد|پس چی|همان|آن روز|ببرم|نظرت|ادامه دارد|ادامه داره|شروع می|تمام می|اوجش|از چه ساعت|تا چه ساعت/.test(q) ||
      q.split(' ').length <= 3;
  }
  var NUM_FA = { 'یک':1,'دو':2,'سه':3,'چهار':4,'پنج':5,'شش':6,'هفت':7,'هشت':8,'نه':9,'ده':10,'یازده':11,'دوازده':12 };
  function numOf(tok) { return NUM_FA[tok] != null ? NUM_FA[tok] : parseFloat(tok); }
  /* زمان نسبی: «۲ ساعت دیگر»، «نیم‌ساعت دیگر»، «۴۵ دقیقه بعد» → دقیقه از الان */
  function parseRelative(q) {
    if (/نیم‌ساعت\s*(دیگر|بعد|آینده)?/.test(q) && /نیم‌ساعت/.test(q)) return { minutes: 30 };
    if (/ربع‌ساعت/.test(q)) return { minutes: 15 };
    var m = q.match(/(\d+(?:\.\d+)?|یک|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده|یازده|دوازده)\s*ساعت\s*(دیگر|بعد|آینده)/);
    if (m) return { minutes: Math.round(numOf(m[1]) * 60) };
    m = q.match(/(\d+|پانزده|بیست|سی|چهل|پنجاه)\s*دقیقه\s*(دیگر|بعد|آینده)/);
    if (m) return { minutes: { 'پانزده':15,'بیست':20,'سی':30,'چهل':40,'پنجاه':50 }[m[1]] || +m[1] };
    if (/یک ساعت دیگر|ساعت دیگر/.test(q)) return { minutes: 60 };
    return null;
  }
  /* ساعت مشخص: «ساعت ۹»، «امشب ساعت ۲۱:۳۰» */
  function parseClock(q) {
    var m = q.match(/ساعت\s*(\d{1,2})(?::(\d{2}))?/);
    if (!m || parseRelative(q)) return null;
    var hh = +m[1];
    if (hh > 23) return null;
    if (hh <= 12 && /شب|عصر|غروب|بعدازظهر/.test(q)) hh = hh % 12 + 12;
    if (hh === 12 && /نیمه شب/.test(q)) hh = 0;
    return { hour: hh, minute: m[2] ? +m[2] : 0 };
  }
  function isConfirm(q) { return /منظورت|یعنی/.test(q); }
  function isCorrection(q) {
    return /می‌گم|منظورم|اشتباه گفتی|اشتباه کردی|اصلاح/.test(q) ||
      /^نه[ ،]/.test(q) || /نه،? ?برای/.test(q);
  }

  /* زمینه مکالمه از تاریخچه + سؤال فعلی */
  function resolveContext(question, data, opts) {
    var hist = ((opts && opts.history) || []).filter(function (m) { return m && m.role === 'me'; }).slice(-6);
    var ctx = { off: 0, dayExplicit: false, weekend: false, topic: '', period: '', dayLabel: '' };
    function apply(q, isCurrent) {
      var day = detectDay(q, data), topic = detectTopic(q);
      var per = /امشب|نیمه شب|(^| )شب( |$)|tonight/.test(q) ? 'night' : /صبح/.test(q) ? 'morning' :
        /ظهر/.test(q) ? 'noon' : /عصر|غروب/.test(q) ? 'evening' : '';
      if (day) { ctx.off = day.off; ctx.dayExplicit = true; ctx.weekend = !!day.weekend;
        var wdName = DAY_FA.filter(function (dn) { return q.indexOf(norm(dn)) >= 0; })[0];
        ctx.dayLabel = wdName || ''; }
      else if (isCurrent && topic && !isFollowUp(q) && topic !== 'weather') {
        /* سؤال تازه بدون روز = امروز/۲۴ ساعت آینده، نه روز بحث قبلی */
        ctx.off = 0; ctx.dayExplicit = false; ctx.weekend = false;
      }
      if (topic) ctx.topic = topic;
      if (per) ctx.period = per;
      else if (isCurrent && day) ctx.period = '';
    }
    hist.forEach(function (m) { apply(norm(m.text), false); });
    var q = norm(question);
    var follow = isFollowUp(q);
    apply(q, true);
    ctx.q = q; ctx.followUp = follow;
    ctx.rel = parseRelative(q);
    ctx.clock = ctx.rel ? null : parseClock(q);
    ctx.confirm = isConfirm(q);
    ctx.correction = isCorrection(q);
    if (ctx.rel || ctx.clock) { ctx.topic = ctx.topic || 'weather'; }
    ctx.snow = /برف|snow/.test(q) || (follow && hist.some(function (m) { return /برف/.test(norm(m.text)); }));
    return ctx;
  }

  function answerInner(question, data, cityName, opts) {
    opts = opts || {};
    if (!data || !data.hourly || !data.current)
      return 'هنوز داده پیش‌بینی آماده نیست؛ یه لحظه دیگه دوباره بپرس.';
    var ctx = resolveContext(question, data, opts);
    var q = ctx.q, off = ctx.off, topic = ctx.topic;
    var h = data.hourly, d = data.daily, cur = data.current;
    var city = cityName || 'شهر';
    var start = Math.max(0, h.time.findIndex(function (t) {
      return t.slice(0, 13) >= (cur.time || '').slice(0, 13);
    }));
    function idxs(count, from) {
      var out = [], s = from == null ? start : from;
      for (var k = 0; k < count && s + k < h.time.length; k++) out.push(s + k);
      return out;
    }
    function dayIdx(o) {
      if (!d || !d.time[o]) return [];
      return h.time.map(function (t, i) { return t.slice(0, 10) === d.time[o] ? i : -1; })
        .filter(function (i) { return i >= 0; });
    }
    function dayName(o) {
      if (o === ctx.off && ctx.dayLabel) return ctx.dayLabel;
      if (o === 0) return 'امروز';
      if (o === 1) return 'فردا';
      if (o === 2) return 'پس‌فردا';
      var wd = weekdayOf(data, o);
      return wd >= 0 ? DAY_FA[wd] : pn(o) + ' روز دیگر';
    }
    function hh(i) { return pn(h.time[i].slice(11, 16)); }
    function hhEnd(i) { /* پایان بازه = یک ساعت بعد از آخرین ساعت */
      var hr = +h.time[i].slice(11, 13) + 1;
      return pn(String(hr % 24).padStart(2, '0') + ':00');
    }
    /* بازه‌های بارش یک روز: شروع، اوج، پایان، احتمال و مقدار */
    function precipSegments(list, snowQ) {
      var hits = list.filter(function (i) {
        return snowQ ? isSnow(h.weather_code[i])
          : (isPrecip(h.weather_code[i]) || (h.precipitation_probability[i] || 0) >= 40 ||
             (h.precipitation[i] || 0) >= 0.2);
      });
      var segs = [];
      hits.forEach(function (i) {
        var last = segs[segs.length - 1];
        if (last && i - last[last.length - 1] <= 2) last.push(i); else segs.push([i]);
      });
      return segs.map(function (seg) {
        var peak = seg[0], total = 0;
        seg.forEach(function (i) {
          if ((h.precipitation_probability[i] || 0) > (h.precipitation_probability[peak] || 0)) peak = i;
          total += h.precipitation[i] || 0;
        });
        return { from: seg[0], to: seg[seg.length - 1], peak: peak,
          maxPop: h.precipitation_probability[peak] || 0, total: total };
      });
    }
    function precipAnswer(o, snowQ, whenLabel, focus) {
      var list = ctx.dayExplicit || o > 0 ? dayIdx(o) : idxs(24);
      if (!list.length) list = idxs(24);
      var segs = precipSegments(list, snowQ);
      var maxPop = Math.max.apply(null, list.map(function (i) {
        return h.precipitation_probability[i] || 0; }).concat([0]));
      var total = list.reduce(function (s, i) { return s + (h.precipitation[i] || 0); }, 0);
      var label = whenLabel || (ctx.dayExplicit || o > 0 ? dayName(o) : '۲۴ ساعت آینده');
      if (!segs.length)
        return (snowQ ? 'برفی' : 'بارش قابل توجهی') + ' ' + label + ' در ' + city +
          ' پیش‌بینی نمی‌شه؛ بیشترین احتمال بارش ' + fmt(maxPop) + '٪ است.';
      if (focus === 'end')
        return 'تا ساعت ' + hhEnd(segs[segs.length - 1].to) + ' ادامه داره؛ ' +
          (snowQ ? 'برف' : 'بارش') + ' ' + label + ' از ساعت ' + hh(segs[0].from) +
          ' شروع می‌شه و اوجش حدود ' + hh(segs[0].peak) +
          ' با احتمال ' + fmt(segs[0].maxPop) + '٪ است.';
      if (focus === 'start')
        return 'از ساعت ' + hh(segs[0].from) + ' شروع می‌شه؛ ' +
          (snowQ ? 'برف' : 'بارش') + ' ' + label + ' تا ساعت ' +
          hhEnd(segs[segs.length - 1].to) + ' ادامه داره و اوجش حدود ' +
          hh(segs[0].peak) + ' با احتمال ' + fmt(segs[0].maxPop) + '٪ است.';
      var desc = segs.map(function (s) {
        return 'از ساعت ' + hh(s.from) + ' تا ' + hhEnd(s.to) +
          ' (اوجش حدود ' + hh(s.peak) + ' با احتمال ' + fmt(s.maxPop) + '٪)';
      }).join(' و ');
      return (snowQ ? 'برف' : 'بارش') + ' ' + label + ' در ' + city + ' ' + desc +
        ' پیش‌بینی می‌شه؛ مجموع بارش حدود ' + fmt(total, 1) + ' میلی‌متر است.';
    }
    function daySummary(o) {
      if (!d || d.time[o] == null) return null;
      var conf = (global.WX && d._tempSpread) ?
        global.WX.confidence(d._tempSpread[o], (d._nModels && d._nModels[o]) || data.nModels, o * 24 + 12) : null;
      return dayName(o) + ' در ' + city + ': ' + condName(d.weather_code[o]) +
        '، دما ' + fmt(d.temperature_2m_min[o]) + ' تا ' + fmt(d.temperature_2m_max[o]) + ' درجه' +
        (d.precipitation_probability_max[o] != null
          ? '، احتمال بارش ' + fmt(d.precipitation_probability_max[o]) + '٪' : '') +
        (conf != null ? ' (اطمینان پیش‌بینی ' + fmt(conf) + '٪)' : '') + '. ' +
        clothing((d.temperature_2m_max[o] + d.temperature_2m_min[o]) / 2,
          d.precipitation_probability_max[o], d.wind_gusts_10m_max[o], d.uv_index_max[o]);
    }
    function clothingAnswer(o) {
      var di = dayIdx(o);
      var feels = o === 0 && !ctx.dayExplicit ? cur.apparent_temperature
        : di.length ? Math.max.apply(null, di.map(function (i) { return h.apparent_temperature[i]; })) : null;
      return 'برای ' + dayName(o) + ' (دمای احساسی حدود ' + fmt(feels) + ' درجه): ' +
        clothing(feels, d ? d.precipitation_probability_max[o] : null,
          d ? d.wind_gusts_10m_max[o] : cur.wind_gusts_10m, d ? d.uv_index_max[o] : null);
    }

    /* وضعیت نقطه‌ای یک لحظه مشخص با درون‌یابی بین ساعت‌ها */
    function pointAt(targetMs, label) {
      var times = h.time.map(function (t) { return Date.parse(t); });
      if (targetMs <= times[0] || targetMs > times[times.length - 1])
        return 'برای ' + label + ' داده ساعتی در دسترس نیست؛ پیش‌بینی فقط تا ۷ روز آینده است.';
      var i = 0;
      while (i < times.length - 2 && times[i + 1] < targetMs) i++;
      var f = (targetMs - times[i]) / Math.max(1, times[i + 1] - times[i]);
      function ip(arr) {
        if (!arr || arr[i] == null) return arr ? arr[i + 1] : null;
        if (arr[i + 1] == null) return arr[i];
        return arr[i] + (arr[i + 1] - arr[i]) * f;
      }
      var temp = ip(h.temperature_2m), feels = ip(h.apparent_temperature);
      var pop = ip(h.precipitation_probability), wind = ip(h.wind_speed_10m);
      var gust = ip(h.wind_gusts_10m), hum = ip(h.relative_humidity_2m);
      var code = h.weather_code[f < 0.5 ? i : i + 1];
      var clock = pn(new Date(targetMs).toISOString().slice(11, 16));
      var diff = temp != null && cur.temperature_2m != null ? temp - cur.temperature_2m : null;
      return label + ' (ساعت ' + clock + ') در ' + city + ': ' + condName(code) +
        '، دما ' + fmt(temp) + ' درجه' +
        (feels != null ? ' (احساس ' + fmt(feels) + ' درجه)' : '') +
        (pop != null ? '، احتمال بارش ' + fmt(pop) + '٪' : '') +
        (wind != null ? '، باد ' + fmt(wind) + ' کیلومتر بر ساعت' : '') +
        (gust != null && gust >= 35 ? ' با تندباد ' + fmt(gust) : '') +
        (hum != null ? ' و رطوبت ' + fmt(hum) + '٪' : '') + '.' +
        (diff != null && Math.abs(diff) >= 1
          ? ' نسبت به الان ' + fmt(Math.abs(diff)) + ' درجه ' + (diff > 0 ? 'گرم‌تر' : 'سردتر') + ' می‌شه.'
          : ' تقریباً مثل الان می‌مونه.') +
        (pop != null && pop >= 40 ? ' چتر یادت نره.' : '');
    }
    function relativeLabel(mins) {
      if (mins === 30) return 'نیم‌ساعت دیگر';
      if (mins === 15) return 'ربع‌ساعت دیگر';
      if (mins % 60 === 0) return pn(mins / 60) + ' ساعت دیگر';
      return pn(mins) + ' دقیقه دیگر';
    }
    /* بازه دوره روز؛ شب از ۲۱ تا ۳ بامداد روز بعد */
    function periodIdxs(o, period) {
      var want = period === 'night' ? [21, 22, 23] :
        period === 'morning' ? [6, 7, 8, 9, 10] :
        period === 'noon' ? [11, 12, 13, 14] : [15, 16, 17, 18, 19, 20];
      var sel = dayIdx(o).filter(function (i) { return want.indexOf(+h.time[i].slice(11, 13)) >= 0; });
      if (period === 'night')
        sel = sel.concat(dayIdx(o + 1).filter(function (i) { return +h.time[i].slice(11, 13) <= 3; }));
      if (o === 0 && !ctx.confirm) sel = sel.filter(function (i) { return i >= start; });
      return sel;
    }
    function periodAnswer(o, period) {
      var sel = periodIdxs(o, period);
      var perFa = { night: 'شب', morning: 'صبح', noon: 'ظهر', evening: 'عصر' }[period];
      var label = (o === 0 && period === 'night' && !ctx.dayLabel) ? 'امشب'
        : dayName(o) + ' ' + perFa;
      if (!sel.length) return label + ' در ' + city + ' داده ساعتی کاملی در دسترس نیست.';
      var lo = Math.min.apply(null, sel.map(function (i) { return h.temperature_2m[i]; }));
      var hi = Math.max.apply(null, sel.map(function (i) { return h.temperature_2m[i]; }));
      var pp = Math.max.apply(null, sel.map(function (i) { return h.precipitation_probability[i] || 0; }));
      var segs = precipSegments(sel, ctx.snow);
      var mid = sel[Math.floor(sel.length / 2)];
      var out = label + ' در ' + city + ': ' + condName(h.weather_code[mid]) +
        '، دما ' + fmt(lo) + ' تا ' + fmt(hi) + ' درجه، بیشترین احتمال بارش ' + fmt(pp) + '٪';
      if (segs.length)
        out += '؛ بارش از ساعت ' + hh(segs[0].from) + ' تا ' + hhEnd(segs[segs.length - 1].to) +
          ' (اوج حدود ' + hh(segs[0].peak) + ')';
      return out + '.';
    }

    /* چند قصد در یک پیام: «بارون کی میاد و چی بپوشم؟» */
    var parts = q.split(/\s+و\s+|؛/).filter(function (p) { return p.trim().length > 2; });
    if (parts.length > 1 && !ctx.followUp && !ctx.rel && !ctx.confirm && !ctx.correction) {
      var topics = parts.map(detectTopic).filter(Boolean);
      var uniq = topics.filter(function (t, i) { return topics.indexOf(t) === i; });
      if (uniq.length > 1) {
        return parts.slice(0, 3).map(function (p) {
          return answer(p, data, cityName, { aqi: opts.aqi, history: opts.history });
        }).join(' ');
      }
    }

    /* اصلاح یا تأیید کاربر: اول زمینه را اصلاح کن، بعد جواب بده */
    var ack = ctx.correction ? 'درست می‌گی، اصلاحش می‌کنم: '
      : ctx.confirm ? 'آره، دقیقاً همون رو می‌گم: ' : '';
    if (ctx.rel) {
      var nowMs = Date.parse(cur.time);
      return ack + pointAt(nowMs + ctx.rel.minutes * 60000, relativeLabel(ctx.rel.minutes));
    }
    if (ctx.clock) {
      var base = d && d.time[off] ? d.time[off] : (cur.time || '').slice(0, 10);
      var target = Date.parse(base + 'T' + String(ctx.clock.hour).padStart(2, '0') + ':' +
        String(ctx.clock.minute).padStart(2, '0') + ':00');
      var nowMs2 = Date.parse(cur.time);
      if (!ctx.dayExplicit && target <= nowMs2) target += 864e5;
      var clockLabel = (ctx.period ? { night:'امشب', morning:'صبح', noon:'ظهر', evening:'عصر' }[ctx.period] + ' ' : '') +
        (off > 0 || target - nowMs2 > 12 * 3600000 ? dayName(off || 1) + ' ' : '') +
        'ساعت ' + pn(String(ctx.clock.hour).padStart(2, '0') + ':' + String(ctx.clock.minute).padStart(2, '0'));
      return ack + pointAt(target, clockLabel.trim());
    }
    if ((ctx.confirm || ctx.correction) && (ctx.dayExplicit || ctx.period)) {
      if (ctx.period) return ack + periodAnswer(off, ctx.period);
      return ack + (daySummary(off) || precipAnswer(off, ctx.snow));
    }
    if (ctx.confirm || ctx.correction) {
      return 'بذار دقیق بگم: منظورت ' + dayName(off) +
        (topic === 'rain' ? ' و بارشش' : '') + ' است؟ ' +
        (topic === 'rain' ? precipAnswer(off, ctx.snow) : (daySummary(off) || ''));
    }

    /* پیگیری زمانی: «از چه ساعتی؟» «تا کی ادامه داره؟» «اوجش کیه؟» */
    if (/از چه ساعت|چه ساعتی|کی شروع|شروع می|تا کی|تا چه ساعت|تمام می|تموم می|ادامه|اوج|چقدر طول/.test(q) &&
        (topic === 'rain' || topic === 'weather' || topic === '')) {
      return precipAnswer(off, ctx.snow, null,
        /تا کی|تا چه ساعت|تمام|تموم|ادامه/.test(q) ? 'end' : 'start');
    }
    if (/چقدر/.test(q) && topic === 'rain') return precipAnswer(off, ctx.snow);
    if (ctx.followUp && /آنجا|آن روز|همان روز/.test(q)) return daySummary(off) || precipAnswer(off, ctx.snow);

    if (/^(سلام|درود|hi|hello|hey)/.test(q) && q.split(' ').length <= 3)
      return 'سلام! 👋 الآن در ' + city + ' ' + condName(cur.weather_code) +
        ' و دما ' + fmt(cur.temperature_2m) + ' درجه است. ازم بپرس مثلاً «بارون کی میاد؟» یا «جمعه هوا چطوره؟»';
    if (/ممنون|مرسی|تشکر|thanks|thank/.test(q))
      return 'خواهش می‌کنم 🌤️ هر وقت درباره هوا سؤالی داشتی اینجام.';

    switch (topic) {
      case 'rain': return precipAnswer(off, ctx.snow);
      case 'clothes': {
        var ca = clothingAnswer(off);
        if (/چتر/.test(q)) {
          var popC = d ? d.precipitation_probability_max[off] : null;
          ca = (popC != null && popC >= 40 ? 'بله، چتر رو حتماً ببر؛ احتمال بارش ' + fmt(popC) + '٪ است. '
            : popC != null && popC >= 20 ? 'یه چتر کوچیک ببری بد نیست؛ احتمال بارش ' + fmt(popC) + '٪ است. '
            : 'نه، چتر لازم نیست؛ احتمال بارش ' + fmt(popC || 0) + '٪ است. ') + ca;
        }
        return ca;
      }
      case 'extreme': {
        var cold = /سردترین|coldest|کمینه/.test(q) || !/گرم/.test(q);
        var list = ctx.dayExplicit ? dayIdx(off) : idxs(24);
        if (!list.length) list = idxs(24);
        var best = list[0];
        list.forEach(function (i) {
          if (cold ? h.temperature_2m[i] < h.temperature_2m[best]
                   : h.temperature_2m[i] > h.temperature_2m[best]) best = i;
        });
        return (cold ? 'سردترین' : 'گرم‌ترین') + ' ساعت ' +
          (ctx.dayExplicit ? dayName(off) : '۲۴ ساعت آینده') + ' ساعت ' + hh(best) +
          ' با دمای ' + fmt(h.temperature_2m[best]) + ' درجه است.';
      }
      case 'wind': {
        var wl = ctx.dayExplicit ? dayIdx(off) : idxs(24);
        if (!wl.length) wl = idxs(24);
        var wBest = wl[0];
        wl.forEach(function (i) { if ((h.wind_gusts_10m[i] || 0) > (h.wind_gusts_10m[wBest] || 0)) wBest = i; });
        return (ctx.dayExplicit ? dayName(off) + ' ' : 'الآن باد ' + fmt(cur.wind_speed_10m) +
          ' کیلومتر بر ساعت است؛ ') + 'شدیدترین تندباد ' +
          (ctx.dayExplicit ? 'آن روز' : '۲۴ ساعت آینده') + ' ' + fmt(h.wind_gusts_10m[wBest]) +
          ' کیلومتر بر ساعت، حدود ساعت ' + hh(wBest) + ' پیش‌بینی می‌شه.';
      }
      case 'bestday': {
        if (!d) break;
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
      case 'outside': case 'fish': case 'photo': case 'swim': case 'camp': {
        var base = ctx.dayExplicit ? dayIdx(off) : idxs(24);
        var good = base.filter(function (i) {
          var hr = +h.time[i].slice(11, 13);
          return hr >= 6 && hr <= 21 && (h.precipitation_probability[i] || 0) < 25 &&
            h.temperature_2m[i] >= 12 && h.temperature_2m[i] <= 30 && (h.wind_gusts_10m[i] || 0) < 40;
        });
        var act = { outside: 'بیرون رفتن', fish: 'ماهیگیری', photo: 'عکاسی', swim: 'شنا و ساحل', camp: 'کمپ' }[topic];
        if (!good.length)
          return 'برای ' + act + ' ' + (ctx.dayExplicit ? dayName(off) : 'در ۲۴ ساعت آینده') +
            ' بازه ایده‌آلی نیست؛ ' + precipAnswer(off, false).replace(/^بارش/, 'بارش آن بازه');
        return 'بهترین بازه برای ' + act + ' ' + (ctx.dayExplicit ? dayName(off) + ' ' : '') +
          'ساعت ' + hh(good[0]) + ' تا ' + hhEnd(good[good.length - 1]) + ' است؛ دما حدود ' +
          fmt(h.temperature_2m[good[0]]) + ' تا ' + fmt(h.temperature_2m[good[good.length - 1]]) +
          ' درجه و احتمال بارش پایین است.' +
          (topic === 'photo' && d ? ' نور طلایی حوالی طلوع ' + pn((d.sunrise[off] || '').slice(11, 16)) +
            ' و غروب ' + pn((d.sunset[off] || '').slice(11, 16)) + ' است.' : '');
      }
      case 'aqi':
        return (opts.aqi && opts.aqi.us_aqi != null)
          ? 'شاخص کیفیت هوا الآن ' + fmt(opts.aqi.us_aqi) + ' است' +
            (opts.aqi.pm2_5 != null ? ' و PM2.5 حدود ' + fmt(opts.aqi.pm2_5, 1) : '') + '.'
          : 'داده کیفیت هوا در این لحظه در دسترس نیست.';
      case 'sun':
        if (d) return dayName(off) + ' طلوع ساعت ' + pn((d.sunrise[off] || '').slice(11, 16)) +
          ' و غروب ساعت ' + pn((d.sunset[off] || '').slice(11, 16)) + ' است.';
        break;
      case 'humidity':
        return 'رطوبت الآن ' + fmt(cur.relative_humidity_2m) + '٪ است' +
          (cur.dew_point_2m != null ? ' و نقطه شبنم ' + fmt(cur.dew_point_2m) + ' درجه' : '') + '؛ ' +
          (cur.relative_humidity_2m >= 75 ? 'هوا شرجی حس می‌شه.' :
           cur.relative_humidity_2m <= 35 ? 'هوا خشکه؛ آب کافی بخور.' : 'در محدوده راحتی است.');
      case 'frost': {
        if (!d) break;
        var coldDay = -1;
        for (var cj = 0; cj < d.time.length; cj++) if (d.temperature_2m_min[cj] <= 2) { coldDay = cj; break; }
        return coldDay >= 0
          ? 'بله، ' + dayName(coldDay) + ' کمینه دما به ' + fmt(d.temperature_2m_min[coldDay]) +
            ' درجه می‌رسد؛ مراقب یخ‌زدگی لوله‌ها و جاده باش.'
          : 'در ۷ روز آینده یخبندانی پیش‌بینی نمی‌شه؛ سردترین کمینه ' +
            fmt(Math.min.apply(null, d.temperature_2m_min)) + ' درجه است.';
      }
      case 'fog': {
        var vis = h.visibility ? h.visibility[start] : null;
        return vis != null ? 'دید افقی الآن حدود ' + fmt(vis / 1000, 1) + ' کیلومتر است' +
          (vis < 1000 ? '؛ مه غلیظ است، در رانندگی خیلی احتیاط کن.' : '.') :
          'داده دید افقی در این لحظه در دسترس نیست.';
      }
      case 'nexthours': {
        var list6 = idxs(6);
        var pop6 = Math.max.apply(null, list6.map(function (i) { return h.precipitation_probability[i] || 0; }));
        return 'در ۶ ساعت آینده دما از ' + fmt(h.temperature_2m[list6[0]]) + ' به ' +
          fmt(h.temperature_2m[list6[list6.length - 1]]) + ' درجه می‌رسد، وضعیت غالب ' +
          condName(h.weather_code[list6[2]]) + ' و بیشترین احتمال بارش ' + fmt(pop6) + '٪ است.';
      }
      case 'trip': {
        var tw = ctx.dayExplicit ? dayIdx(off) : idxs(24);
        var risk = tw.filter(function (i) {
          return (h.precipitation_probability[i] || 0) >= 50 || (h.wind_gusts_10m[i] || 0) >= 55 ||
            isSnow(h.weather_code[i]);
        });
        return risk.length
          ? 'برای رانندگی ' + (ctx.dayExplicit ? dayName(off) : 'در ۲۴ ساعت آینده') +
            ' حواست به ساعت ' + hh(risk[0]) + ' تا ' + hhEnd(risk[risk.length - 1]) +
            ' باشد؛ بارش یا باد شدید پیش‌بینی می‌شه.'
          : 'شرایط جاده ' + (ctx.dayExplicit ? dayName(off) : 'در ۲۴ ساعت آینده') +
            ' آرام به نظر می‌رسد؛ بارش یا باد خطرناکی پیش‌بینی نمی‌شه.';
      }
      case 'farm': {
        if (!d) break;
        var rainSoon = idxs(48).reduce(function (s2, i) { return s2 + (h.precipitation[i] || 0); }, 0);
        var frost = Math.min.apply(null, d.temperature_2m_min.slice(0, 3));
        return 'در ۴۸ ساعت آینده مجموع بارش حدود ' + fmt(rainSoon, 1) + ' میلی‌متر و سردترین کمینه ' +
          fmt(frost) + ' درجه است؛ ' + (rainSoon >= 5 ? 'آبیاری را عقب بینداز و سم‌پاشی را به بعد از بارش موکول کن.' :
          frost <= 2 ? 'مراقب سرمازدگی محصول باش و پوشش محافظ آماده کن.' :
          'شرایط برای آبیاری صبح زود و کار باغ مناسبه.');
      }
      case 'weather': {
        if (ctx.weekend && d) {
          var wp = [];
          for (var j = 0; j < d.time.length; j++) {
            var dow = weekdayOf(data, j);
            if (dow === 4 || dow === 5)
              wp.push(DAY_FA[dow] + ': ' + condName(d.weather_code[j]) + '، ' +
                fmt(d.temperature_2m_min[j]) + ' تا ' + fmt(d.temperature_2m_max[j]) + ' درجه' +
                (d.precipitation_probability_max[j] >= 20
                  ? '، احتمال بارش ' + fmt(d.precipitation_probability_max[j]) + '٪' : ''));
          }
          if (wp.length) return 'آخر هفته در ' + city + ' — ' + wp.join('؛ ') + '.';
        }
        if (ctx.period) return periodAnswer(off, ctx.period);
        return daySummary(off) || precipAnswer(off, false);
      }
    }
    /* مقایسه و چند مورد خاص */
    if (/مقایسه|نسبت به امروز|گرمتر|سردتر|گرم تر|سرد تر/.test(q) && d && d.time[1]) {
      var diff = d.temperature_2m_max[1] - d.temperature_2m_max[0];
      return 'فردا ' + (Math.abs(diff) < 1 ? 'تقریباً مثل امروز' :
        fmt(Math.abs(diff)) + ' درجه ' + (diff > 0 ? 'گرم‌تر' : 'سردتر') + ' از امروز') +
        ' است؛ بیشینه ' + fmt(d.temperature_2m_max[1]) + ' درجه و ' + condName(d.weather_code[1]) + '.';
    }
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
    if (/گرما|گرم می|heat|داغ/.test(q) && d) {
      var hotDay = d.temperature_2m_max.indexOf(Math.max.apply(null, d.temperature_2m_max));
      return 'گرم‌ترین روز پیش رو ' + dayName(hotDay) + ' با بیشینه ' +
        fmt(d.temperature_2m_max[hotDay]) + ' درجه است.';
    }
    if (ctx.followUp && ctx.topic) return daySummary(off) || precipAnswer(off, ctx.snow);
    if (/الآن|الان|now|current/.test(q) || q.length < 2)
      return 'الآن در ' + city + ' ' + condName(cur.weather_code) + ' است و دما ' +
        fmt(cur.temperature_2m) + ' درجه (احساس ' + fmt(cur.apparent_temperature) + ' درجه)، رطوبت ' +
        fmt(cur.relative_humidity_2m) + '٪ و باد ' + fmt(cur.wind_speed_10m) + ' کیلومتر بر ساعت.';
    /* نامفهوم: شفاف بپرس، متن آماده تکراری نده */
    return 'دقیق نفهمیدم منظورت چیه 🤔 درباره چی می‌خوای بدونی؟ مثلاً بگو «بارون کی میاد؟»، ' +
      '«جمعه هوا چطوره؟» یا «فردا چی بپوشم؟» تا دقیق جواب بدم.';
  }

  /* هرگز جواب قبلی را عیناً تکرار نکن */
  function answer(question, data, cityName, opts) {
    opts = opts || {};
    var text = answerInner(question, data, cityName, opts);
    var hist = opts.history || [];
    var lastBot = null, lastMe = null;
    hist.forEach(function (m) {
      if (m && m.role === 'bot') lastBot = m.text;
      if (m && m.role === 'me') lastMe = m.text;
    });
    if (lastBot && text === lastBot && norm(question) !== norm(lastMe || '')) {
      return 'این سؤال رو دقیق نگرفتم تا جواب تکراری ندم 🤔 منظورت ساعت مشخصیه، یه روز خاصه، یا بارش و لباس؟ ' +
        'مثلاً بگو «۲ ساعت دیگر هوا چطوره؟» یا «پنجشنبه شب بارون میاد؟»';
    }
    return text;
  }

  /* جواب غنی: متن + کارت ساعتی همان روزِ زمینه مکالمه */
  function answerRich(question, data, cityName, opts) {
    opts = opts || {};
    var text = answer(question, data, cityName, opts);
    var hours = null;
    try {
      var ctx = resolveContext(question, data, opts);
      var q = ctx.q;
      if (data && data.hourly &&
          (/باران|بارش|برف|rain|snow|چند ساعت|ساعت آینده|امشب|فردا|tomorrow|tonight/.test(q) ||
           /از چه ساعت|تا کی|ادامه|اوج/.test(q))) {
        var h = data.hourly, cur = data.current;
        var start = Math.max(0, h.time.findIndex(function (t) {
          return t.slice(0, 13) >= (cur.time || '').slice(0, 13);
        }));
        var from = start;
        if (ctx.dayExplicit && data.daily && data.daily.time[ctx.off]) {
          var fi = h.time.findIndex(function (t) { return t.slice(0, 10) === data.daily.time[ctx.off]; });
          if (fi >= 0) from = ctx.off === 0 ? Math.max(start, fi) : fi + 6;
        }
        hours = [];
        for (var k = 0; k < 8 && from + k * 2 < h.time.length; k++) {
          var i = from + k * 2;
          hours.push({ time: pn(h.time[i].slice(11, 16)), temp: h.temperature_2m[i],
            pop: h.precipitation_probability[i], code: h.weather_code[i],
            hour: +h.time[i].slice(11, 13) });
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
  var api = { answer: answer, answerRich: answerRich, clothing: clothing, norm: norm,
    resolveContext: resolveContext, SUGGESTIONS: SUGGESTIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WXA = api;
})(typeof window !== 'undefined' ? window : globalThis);
