/* دستیار محلی آب‌وهوا — معماری فهم واحد، روی دستگاه و از داده واقعی ensemble.
 *
 * لایه‌ها:
 *  ۱) نرمال‌سازی فارسی محاوره‌ای (املاها، نیم‌فاصله، اعداد فارسی/عربی/حروفی)
 *  ۲) استخراج موجودیت: روز، دوره روز، ساعت، زمان نسبی، موضوع، تمرکز سؤال
 *  ۳) تشخیص قصد با امتیاز؛ قصد ضعیف = سؤال شفاف، نه حدس و جواب خراب
 *  ۴) ماشین حالت زمینه مکالمه: روز/موضوع/دوره فعال با قواعد روشن برای
 *     پیگیری، تأیید و اصلاح کاربر
 *  ۵) تولید جواب فقط از داده همان شهر/روز/ساعت؛ هرگز تکراری یا نامرتبط
 */
(function (global) {
  'use strict';

  /* ---------- ابزار نمایش ---------- */
  function pn(s) { return String(s).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function fmt(v, digits) {
    if (v == null || !isFinite(v)) return '—';
    var n = digits ? v.toFixed(digits) : String(Math.round(v));
    return pn(n.replace('-', '−').replace('.', '٫'));
  }
  var DAY_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
  function condName(code, isDay) { return global.UI ? global.UI.condName(code, isDay) : 'نامشخص'; }
  /* زمان‌های API محلیِ شهر و بدون آفست‌اند؛ برای محاسبه داخلی به‌صورت
     UTC خوانده می‌شوند تا ساعت دستگاه کاربر نتیجه را جابه‌جا نکند. */
  function localMs(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(iso || ''));
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : NaN;
  }
  function isRain(c) { return (c >= 51 && c <= 67) || (c >= 80 && c <= 82); }
  function isSnow(c) { return (c >= 71 && c <= 77) || c === 85 || c === 86; }
  function isPrecip(c) { return isRain(c) || isSnow(c) || c === 95 || c === 96 || c === 99; }

  function clothing(feels, pop, windKmh, uv) {
    var parts = [];
    if (feels == null || !isFinite(feels)) return 'داده دما کامل نیست، یه کم صبر کن.';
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

  /* ---------- لایه ۱: نرمال‌سازی ---------- */
  var NUM_WORDS = { 'یک': 1, 'یه': 1, 'دو': 2, 'سه': 3, 'چهار': 4, 'پنج': 5, 'شش': 6,
    'هفت': 7, 'هشت': 8, 'نه': 9, 'ده': 10, 'یازده': 11, 'دوازده': 12, 'پانزده': 15,
    'بیست': 20, 'سی': 30, 'چهل': 40, 'پنجاه': 50 };
  function norm(q) {
    var s = String(q || '').toLowerCase();
    s = s.replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
         .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
         .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
         .replace(/ؤ/g, 'و').replace(/إ|أ/g, 'ا').replace(/‌/g, ' ')
         .replace(/[؟?!.،,؛;:«»"'()]/g, ' ').replace(/\s+/g, ' ').trim();
    /* عبارت‌های چندکلمه‌ای اول، تا تکه‌تکه نشوند */
    s = s.replace(/پس فردا/g, 'پس‌فردا').replace(/نیم ساعت/g, 'نیم‌ساعت')
         .replace(/ربع ساعت/g, 'ربع‌ساعت').replace(/پنج شنبه/g, 'پنجشنبه')
         .replace(/سه شنبه/g, 'سه‌شنبه').replace(/آخر هفته|اخر هفته/g, 'آخرهفته')
         .replace(/نیمه شب/g, 'نیمه‌شب').replace(/بعد از ظهر/g, 'بعدازظهر')
         .replace(/می آید|می آد|میاد/g, 'می‌آید').replace(/می شود|می شه|میشه/g, 'می‌شود')
         .replace(/می گم|میگم/g, 'می‌گم').replace(/می خوام|میخوام/g, 'می‌خوام')
         .replace(/نمیاد|نمی آید/g, 'نمی‌آید').replace(/نمی شه|نمیشه/g, 'نمی‌شود');
    /* محاوره‌ای → معیار، کلمه‌به‌کلمه */
    var map = { 'بارون': 'باران', 'بارونی': 'بارانی', 'چیه': 'چیست', 'کیه': 'کی است',
      'چطوره': 'چطور است', 'خوبه': 'خوب است', 'سرده': 'سرد است', 'گرمه': 'گرم است',
      'اونجا': 'آنجا', 'اون': 'آن', 'همون': 'همان', 'همینو': 'همین را', 'دیگه': 'دیگر',
      'چقدره': 'چقدر است', 'چنده': 'چند است', 'کدوم': 'کدام', 'کدومه': 'کدام است',
      'منظورته': 'منظورت', 'منظورتون': 'منظورت', 'تموم': 'تمام', 'واسه': 'برای',
      'برا': 'برای', 'الان': 'الآن', 'هوا': 'هوا', 'داره': 'دارد', 'نداره': 'ندارد',
      'میادش': 'می‌آید', 'بپوشم': 'بپوشم', 'گرمتره': 'گرم‌تر است', 'سردتره': 'سردتر است',
      'بهتره': 'بهتر است', 'شدیده': 'شدید است', 'طولانیه': 'طولانی است' };
    s = s.split(' ').map(function (w) { return map[w] || w; }).join(' ');
    s = s.replace(/چی بپوشم|بپوشم چی/g, 'چه بپوشم')
         .replace(/گرم تر/g, 'گرم‌تر').replace(/سرد تر/g, 'سردتر');
    return s;
  }

  /* ---------- لایه ۲: استخراج موجودیت ---------- */
  function weekdayOf(data, off) {
    var d = data && data.daily;
    if (!d || !d.time || !d.time[0]) return -1;
    var p = d.time[0].split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]) + off * 864e5).getUTCDay();
  }
  function dayCount(data) {
    var d = data && data.daily;
    return d && d.time ? d.time.length : 7;
  }
  /* همه روزهای ذکرشده با موقعیتشان؛ برای مقایسه دو روز لازم است */
  function findDays(q, data) {
    var n = dayCount(data), found = [];
    function add(off, label, pos, weekend) {
      if (off == null || off < 0 || off >= n) return;
      if (!found.some(function (f) { return f.off === off; }))
        found.push({ off: off, label: label || '', pos: pos, weekend: !!weekend });
    }
    var m;
    if ((m = q.match(/آخرهفته|weekend/))) {
      for (var i = 0; i < n; i++) if (weekdayOf(data, i) === 5) { add(i, 'آخر هفته', m.index, true); break; }
    }
    if ((m = q.match(/پس‌فردا/))) add(2, 'پس‌فردا', m.index);
    if ((m = q.match(/(\d+|یک|دو|سه|چهار|پنج|شش)\s*روز\s*(دیگر|بعد|آینده)/)))
      add(Math.min(n - 1, NUM_WORDS[m[1]] || +m[1]), '', m.index);
    /* «فردا» نباید بخشی از «پس‌فردا» شمرده شود */
    var qNoPas = q.replace(/پس‌فردا/g, '        ');
    if ((m = qNoPas.match(/فردا|tomorrow/))) add(1, 'فردا', m.index);
    for (var j = 0; j < 7; j++) {
      var wm = q.match(new RegExp('(^| )' + norm(DAY_FA[j]) + '( |$)'));
      var idx = wm ? wm.index + wm[1].length : -1;
      if (idx >= 0) {
        for (var k = 0; k < n; k++) if (weekdayOf(data, k) === j) { add(k, DAY_FA[j], idx); break; }
      }
    }
    if ((m = q.match(/امروز|امشب|today|tonight/))) add(0, /امشب|tonight/.test(q) ? '' : 'امروز', m.index);
    return found.sort(function (a, b) { return a.pos - b.pos; });
  }
  function findPeriod(q) {
    if (/امشب|نیمه‌شب|(^| )شب( |$)|tonight/.test(q)) return 'night';
    if (/صبح/.test(q)) return 'morning';
    if (/ظهر/.test(q)) return 'noon';
    if (/بعدازظهر|عصر|غروب/.test(q)) return 'evening';
    return '';
  }
  function findRelative(q) {
    if (/نیم‌ساعت/.test(q)) return 30;
    if (/ربع‌ساعت/.test(q)) return 15;
    var m = q.match(/(\d+(?:\.\d+)?|یک|یه|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده|یازده|دوازده)\s*ساعت\s*(دیگر|بعد)/);
    if (m) return Math.round((NUM_WORDS[m[1]] || parseFloat(m[1])) * 60);
    m = q.match(/(\d+|پانزده|بیست|سی|چهل|پنجاه)\s*دقیقه\s*(دیگر|بعد)/);
    if (m) return NUM_WORDS[m[1]] || +m[1];
    if (/(^| )ساعت دیگر/.test(q)) return 60;
    return null;
  }
  function findClock(q) {
    var m = q.match(/ساعت\s*(\d{1,2}|یک|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده|یازده|دوازده)(?:[:٫](\d{2}))?/);
    if (!m) return null;
    var hh = NUM_WORDS[m[1]] != null ? NUM_WORDS[m[1]] : +m[1];
    if (hh > 23) return null;
    if (hh <= 12 && /شب|عصر|غروب|بعدازظهر/.test(q)) hh = hh % 12 + 12;
    if (hh === 12 && /نیمه‌شب/.test(q)) hh = 0;
    return { hour: hh, minute: m[2] ? +m[2] : 0 };
  }
  function findFocus(q) {
    if (/تا کی|تا چه ساعت|کی تمام|تمام می‌شود|ادامه دارد|ادامه داره|بند می‌آید|بند میاد|قطع می‌شود/.test(q)) return 'end';
    if (/از چه ساعت|چه ساعتی|کی شروع|شروع می‌شود|ساعت چند/.test(q)) return 'start';
    if (/اوج|شدیدترین لحظه|بیشترین.*کی/.test(q)) return 'peak';
    if (/چقدر طول|چند ساعت طول|مدت/.test(q)) return 'duration';
    if (/چقدر|چه مقدار|مقدار/.test(q)) return 'amount';
    return '';
  }

  /* ---------- لایه ۳: قصد با امتیاز ---------- */
  var TOPICS = [
    ['clothes', 10, /چه بپوشم|لباس|پوشش لباس|چتر ببرم|چتر لازم|چتر بردارم|بارانی ببرم|wear|clothes/],
    ['cloud', 9, /پوشش ابر|ابری است|آسمان صاف|cloud cover/],
    ['carwash', 9, /ماشین.*بشورم|شستن ماشین|کارواش|car wash/],
    ['bestday', 10, /بهترین روز|کدام روز.*بهتر|best day/],
    ['extreme', 9, /سردترین|گرم‌ترین|گرمترین|coldest|warmest|hottest/],
    ['farm', 9, /کشاورزی|باغ|آبیاری|محصول|سمپاشی|کود|گلخانه|مزرعه/],
    ['fish', 9, /ماهیگیری|ماهی/],
    ['photo', 9, /عکاسی|عکس گرفتن|نور طلایی/],
    ['swim', 9, /شنا|استخر|ساحل/],
    ['camp', 9, /کمپ|چادر|طبیعت‌گردی/],
    ['trip', 9, /سفر|رانندگی|جاده|drive|trip/],
    ['aqi', 9, /کیفیت هوا|آلودگی|aqi/],
    ['sun', 9, /طلوع|غروب آفتاب|sunrise|sunset/],
    ['frost', 9, /یخبندان|یخ می‌زند|یخ میزنه|سرمازدگی|frost|freeze/],
    ['fog', 9, /(^| )مه( |$)|مه‌آلود|دید افقی|visibility|fog/],
    ['pressure', 9, /فشار هوا|pressure/],
    ['uv', 9, /\buv\b|فرابنفش|ضدآفتاب|آفتاب‌سوخت/],
    ['humidity', 8, /رطوبت|شرجی|نقطه شبنم|humidity|dew/],
    ['feels', 8, /دمای احساسی|احساس می‌شود|حس می‌شود|feels/],
    ['outside', 8, /بیرون|پیاده|ورزش|دویدن|دوچرخه|پیک‌نیک|پیک نیک|run|walk|outside|picnic/],
    ['wind', 8, /باد|طوفان|wind|storm/],
    ['rain', 8, /باران|بارش|برف|چتر|می بارد|می باره|ببارد|باریدن|rain|snow|umbrella/],
    ['nexthours', 8, /چند ساعت (دیگر|آینده)|ساعت‌های آینده|ساعت آینده|next hours/],
    ['temp', 7, /دما|چند درجه|سرد می‌شود|گرم می‌شود|سرد است|گرم است|گرم‌تر|سردتر|سرما|گرما|داغ/],
    ['weather', 5, /وضعیت|هوا چطور|هوا چیست|هوا چه|هوا الآن|الآن چطور|weather|forecast|پیش‌بینی|پیش بینی/]
  ];
  function scoreTopics(q) {
    var best = '', bestScore = 0;
    TOPICS.forEach(function (t) {
      if (t[2].test(q) && t[1] > bestScore) { best = t[0]; bestScore = t[1]; }
    });
    return { topic: best, score: bestScore };
  }
  function speechAct(q) {
    if (/^(سلام|درود|hi|hello|hey)( |$)/.test(q) && q.split(' ').length <= 3) return 'greeting';
    if (/ممنون|مرسی|تشکر|thanks|thank/.test(q)) return 'thanks';
    if (/می‌گم|منظورم|اشتباه گفتی|اشتباه کردی|اصلاحش کن|^نه |نه برای/.test(q)) return 'correction';
    if (/منظورت|یعنی/.test(q)) return 'confirm';
    return 'question';
  }
  var FOLLOW_RE = /^(پس|خب|و|چرا|چطور|بعدش|بعد از آن)( |$)|چی شد|پس چی|همان|آن روز|آنجا|ادامه|اوجش|ببرم|نظرت|از چه ساعت|تا کی|تا چه ساعت/;
  /* مدل معنایی سبک (assets/semantic.js + semantic-model.js): وقتی قانون
   * مطمئن نیست، قصد را از روی معنا حدس می‌زند؛ قانون قوی همیشه برنده است. */
  var MODEL_TOPICS = { rain: 1, clothes: 1, temp: 1, wind: 1, humidity: 1,
    feels: 1, uv: 1, aqi: 1, sun: 1, frost: 1, fog: 1, pressure: 1,
    outside: 1, cloud: 1, carwash: 1, farm: 1, fish: 1, photo: 1, swim: 1, camp: 1, trip: 1,
    bestday: 1, extreme: 1, nexthours: 1, weather: 1 };
  function modelGuess(question) {
    try {
      if (!global.WXSEM || !global.WXSEM.predict) return null;
      return global.WXSEM.predict(question);
    } catch (e) { return null; }
  }
  function parseUtterance(question, data) {
    var q = norm(question);
    var days = findDays(q, data);
    var rel = findRelative(q);
    var clock = rel == null ? findClock(q) : null;
    var scored = scoreTopics(q);
    var act = speechAct(q);
    var focus = findFocus(q);
    var model = null, modelUsed = false;
    /* مدل فقط وقتی صدا زده می‌شود که قانون ضعیف یا عمومی باشد */
    if (act === 'question' && scored.score < 8) {
      model = modelGuess(question);
      if (model && model.prob >= 0.45 && model.margin >= 0.12) {
        var ml = model.label;
        if (MODEL_TOPICS[ml] && (scored.score === 0 || scored.topic === 'weather' ||
            (scored.score <= 7 && model.prob >= 0.8))) {
          scored = { topic: ml, score: 6 };
          modelUsed = true;
        } else if ((ml === 'correction' || ml === 'confirm') && scored.score === 0) {
          act = ml; modelUsed = true;
        } else if (ml.indexOf('follow_') === 0 && !focus) {
          focus = ml.slice(7); modelUsed = true;
        } else if (ml === 'compare' && days.length >= 1 && scored.score <= 7) {
          scored = { topic: scored.topic || 'temp', score: 6 };
          modelUsed = true;
          model._compare = true;
        }
      }
    }
    var period = findPeriod(q);
    var week = /این هفته|هفته آینده|هفته پیش رو|در هفته/.test(q);
    var compare = act === 'question' && (days.length >= 2 ||
      (/گرم‌تر|سردتر|بهتر است|مقایسه|نسبت به/.test(q) && days.length >= 1) ||
      !!(model && model._compare));
    var followUp = FOLLOW_RE.test(q) || focus !== '' ||
      (q.split(' ').length <= 3 && !scored.topic);
    var confidence = 0;
    if (act !== 'question') confidence = 1;
    else {
      if (scored.score >= 7) confidence = 0.95;
      else if (scored.score > 0) confidence = 0.8;
      if (rel != null || clock) confidence = Math.max(confidence, 0.9);
      if (days.length && (scored.topic || period)) confidence = Math.max(confidence, 0.9);
      if (week && scored.topic) confidence = Math.max(confidence, 0.9);
      if (focus && scored.topic) confidence = Math.max(confidence, 0.9);
      if (compare && days.length) confidence = Math.max(confidence, 0.9);
      /* اطمینان مدل معنایی کالیبره است؛ حدس ضعیف مدل = سؤال شفاف */
      if (modelUsed && model)
        confidence = Math.max(confidence, Math.min(0.95, 0.45 + 0.55 * model.prob));
      if (model && model.label === 'unknown' && model.prob >= 0.5 && !scored.topic)
        confidence = Math.min(confidence, 0.3);
    }
    return { q: q, days: days, day: days[0] || null, period: period, rel: rel,
      clock: clock, topic: scored.topic, topicScore: scored.score, act: act,
      focus: focus, week: week, compare: compare, followUp: followUp,
      snow: /برف|snow/.test(q), now: /الآن|همین حالا|now|current/.test(q),
      model: model ? { label: model.label, prob: model.prob, used: modelUsed } : null,
      confidence: confidence };
  }

  /* ---------- لایه ۴: ماشین حالت زمینه مکالمه ----------
   * حالت فعال: {off, dayLabel, weekend, period, topic, snow}
   * قواعد:
   *  - موجودیت صریح در پیام فعلی همیشه بر حالت قبلی غلبه می‌کند.
   *  - پیگیری («از چه ساعتی؟»، «پس چی بپوشم؟») روز و موضوع را به ارث می‌برد.
   *  - موضوع تازه بدون روز و بدون نشانه پیگیری = امروز، نه روز بحث قبلی.
   *  - روز تازه بدون موضوع = همان موضوع قبلی روی روز تازه («فردا چی؟»).
   *  - تأیید/اصلاح: موجودیت‌های گفته‌شده جایگزین می‌شوند، بقیه حفظ می‌شود. */
  function emptyState() {
    return { off: 0, dayExplicit: false, dayLabel: '', weekend: false,
      period: '', topic: '', snow: false };
  }
  function applyFrame(state, f, isCurrent) {
    var s = Object.assign({}, state);
    if (f.day) {
      s.off = f.day.off; s.dayExplicit = true;
      s.dayLabel = f.day.label || ''; s.weekend = !!f.day.weekend;
      s.period = f.period || '';
    } else if (f.period) {
      s.period = f.period;
      if (!f.followUp && f.act === 'question' && isCurrent) { s.off = 0; s.dayExplicit = false; s.dayLabel = ''; }
    } else if (isCurrent && f.topic && !f.followUp && f.act === 'question') {
      s.off = 0; s.dayExplicit = false; s.dayLabel = ''; s.weekend = false; s.period = '';
    }
    if (f.topic) s.topic = f.topic;
    if (f.snow) s.snow = true;
    else if (f.topic === 'rain') s.snow = false;
    return s;
  }
  function resolve(question, data, opts) {
    opts = opts || {};
    var state = emptyState();
    var hist = (opts.history || []).filter(function (m) { return m && m.role === 'me'; }).slice(-8);
    hist.forEach(function (m) { state = applyFrame(state, parseUtterance(m.text, data), false); });
    if (opts._inherit) state = Object.assign(state, opts._inherit);
    var f = parseUtterance(question, data);
    if (opts._inherit && !f.day) f.followUp = true;
    var hadContext = !!(state.topic || state.dayExplicit);
    var merged = applyFrame(state, f, true);
    if (f.days.length) {
      merged._labels = {};
      f.days.forEach(function (d) { if (d.label) merged._labels[d.off] = d.label; });
    }
    /* تمرکز زمانی بدون موضوع: از زمینه بگیر؛ بدون زمینه = نامفهوم */
    if (!merged.topic && f.focus && state.topic) merged.topic = state.topic;
    if (!merged.topic && (f.rel != null || f.clock)) merged.topic = 'weather';
    if (!merged.topic && f.day && state.topic) merged.topic = state.topic;
    if (!merged.topic && f.period && state.topic && f.followUp) merged.topic = state.topic;
    var confidence = f.confidence;
    if (f.act === 'question' && !f.topic && (f.followUp || f.focus) && hadContext)
      confidence = Math.max(confidence, 0.85);
    if (f.act === 'question' && !merged.topic && f.rel == null && !f.clock)
      confidence = Math.min(confidence, 0.3);
    return { frame: f, state: merged, confidence: confidence, hadContext: hadContext };
  }
  /* سازگاری با API قبلی */
  function resolveContext(question, data, opts) {
    var r = resolve(question, data, opts);
    return { q: r.frame.q, off: r.state.off, dayExplicit: r.state.dayExplicit,
      dayLabel: r.state.dayLabel, weekend: r.state.weekend, period: r.state.period,
      topic: r.state.topic, followUp: r.frame.followUp, rel: r.frame.rel != null ? { minutes: r.frame.rel } : null,
      clock: r.frame.clock, confirm: r.frame.act === 'confirm',
      correction: r.frame.act === 'correction', snow: r.state.snow,
      confidence: r.confidence };
  }

  /* ---------- لایه ۵: تولید جواب از داده واقعی ---------- */
  function makeCtx(data, cityName, state) {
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
      var out = [];
      h.time.forEach(function (t, i) { if (t.slice(0, 10) === d.time[o]) out.push(i); });
      return out;
    }
    function dayName(o) {
      if (state._labels && state._labels[o]) return state._labels[o];
      if (o === state.off && state.dayLabel) return state.dayLabel;
      if (o === 0) return 'امروز';
      if (o === 1) return 'فردا';
      if (o === 2) return 'پس‌فردا';
      var wd = weekdayOf(data, o);
      return wd >= 0 ? DAY_FA[wd] : pn(o) + ' روز دیگر';
    }
    function hh(i) { return pn(h.time[i].slice(11, 16)); }
    function hhEnd(i) { return pn(String((+h.time[i].slice(11, 13) + 1) % 24).padStart(2, '0') + ':00'); }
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
    function precipAnswer(o, snowQ, focus) {
      var list = state.dayExplicit || o > 0 ? dayIdx(o) : idxs(24);
      if (!list.length) list = idxs(24);
      var segs = precipSegments(list, snowQ);
      var maxPop = Math.max.apply(null, list.map(function (i) {
        return h.precipitation_probability[i] || 0; }).concat([0]));
      var total = list.reduce(function (s, i) { return s + (h.precipitation[i] || 0); }, 0);
      var label = state.dayExplicit || o > 0 ? dayName(o) : '۲۴ ساعت آینده';
      var what = snowQ ? 'برف' : 'بارش';
      if (!segs.length)
        return (snowQ ? 'برفی' : 'بارش قابل توجهی') + ' ' + label + ' در ' + city +
          ' پیش‌بینی نمی‌شه؛ بیشترین احتمال بارش ' + fmt(maxPop) + '٪ است.';
      var first = segs[0], last = segs[segs.length - 1];
      if (focus === 'end')
        return 'تا ساعت ' + hhEnd(last.to) + ' ادامه داره؛ ' + what + ' ' + label +
          ' از ساعت ' + hh(first.from) + ' شروع می‌شه و اوجش حدود ' + hh(first.peak) +
          ' با احتمال ' + fmt(first.maxPop) + '٪ است.';
      if (focus === 'start')
        return 'از ساعت ' + hh(first.from) + ' شروع می‌شه؛ ' + what + ' ' + label +
          ' تا ساعت ' + hhEnd(last.to) + ' ادامه داره و اوجش حدود ' + hh(first.peak) +
          ' با احتمال ' + fmt(first.maxPop) + '٪ است.';
      if (focus === 'peak')
        return 'اوج ' + what + ' ' + label + ' حدود ساعت ' + hh(first.peak) +
          ' با احتمال ' + fmt(first.maxPop) + '٪ است؛ بازه بارش ' + hh(first.from) +
          ' تا ' + hhEnd(last.to) + ' است.';
      if (focus === 'duration') {
        var hours = (+h.time[last.to].slice(11, 13) + 1) - (+h.time[first.from].slice(11, 13));
        return what + ' ' + label + ' حدود ' + pn(Math.max(1, hours)) + ' ساعت طول می‌کشه؛ از ساعت ' +
          hh(first.from) + ' تا ' + hhEnd(last.to) + '، با مجموع حدود ' + fmt(total, 1) + ' میلی‌متر.';
      }
      var desc = segs.map(function (s) {
        return 'از ساعت ' + hh(s.from) + ' تا ' + hhEnd(s.to) +
          ' (اوجش حدود ' + hh(s.peak) + ' با احتمال ' + fmt(s.maxPop) + '٪)';
      }).join(' و ');
      return what + ' ' + label + ' در ' + city + ' ' + desc +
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
    function periodIdxs(o, period) {
      var want = period === 'night' ? [21, 22, 23] :
        period === 'morning' ? [6, 7, 8, 9, 10] :
        period === 'noon' ? [11, 12, 13, 14] : [15, 16, 17, 18, 19, 20];
      var sel = dayIdx(o).filter(function (i) { return want.indexOf(+h.time[i].slice(11, 13)) >= 0; });
      if (period === 'night')
        sel = sel.concat(dayIdx(o + 1).filter(function (i) { return +h.time[i].slice(11, 13) <= 3; }));
      if (o === 0) sel = sel.filter(function (i) { return i >= start; });
      return sel;
    }
    function periodLabel(o, period) {
      var perFa = { night: 'شب', morning: 'صبح', noon: 'ظهر', evening: 'عصر' }[period];
      if (o === 0 && period === 'night' && !state.dayLabel) return 'امشب';
      return dayName(o) + ' ' + perFa;
    }
    function periodAnswer(o, period) {
      var sel = periodIdxs(o, period);
      var label = periodLabel(o, period);
      if (!sel.length) return label + ' در ' + city + ' داده ساعتی کاملی در دسترس نیست.';
      var lo = Math.min.apply(null, sel.map(function (i) { return h.temperature_2m[i]; }));
      var hi = Math.max.apply(null, sel.map(function (i) { return h.temperature_2m[i]; }));
      var pp = Math.max.apply(null, sel.map(function (i) { return h.precipitation_probability[i] || 0; }));
      var segs = precipSegments(sel, state.snow);
      var mid = sel[Math.floor(sel.length / 2)];
      var out = label + ' در ' + city + ': ' + condName(h.weather_code[mid]) +
        '، دما ' + fmt(lo) + ' تا ' + fmt(hi) + ' درجه، بیشترین احتمال بارش ' + fmt(pp) + '٪';
      if (segs.length)
        out += '؛ بارش از ساعت ' + hh(segs[0].from) + ' تا ' + hhEnd(segs[segs.length - 1].to) +
          ' (اوج حدود ' + hh(segs[0].peak) + ')';
      return out + '.';
    }
    function pointAt(targetMs, label) {
      var times = h.time.map(localMs);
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
      return label + (/ساعت [۰-۹]/.test(label) ? '' : ' (ساعت ' + clock + ')') + ' در ' + city + ': ' + condName(code) +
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
    return { h: h, d: d, cur: cur, city: city, start: start, idxs: idxs,
      dayIdx: dayIdx, dayName: dayName, hh: hh, hhEnd: hhEnd,
      precipSegments: precipSegments, precipAnswer: precipAnswer,
      daySummary: daySummary, periodAnswer: periodAnswer, periodLabel: periodLabel,
      pointAt: pointAt };
  }

  function relativeLabel(mins, q) {
    if (mins === 30 && q && /نیم‌ساعت/.test(q)) return 'نیم‌ساعت دیگر';
    if (mins === 15 && q && /ربع‌ساعت/.test(q)) return 'ربع‌ساعت دیگر';
    if (mins % 60 === 0) return pn(mins / 60) + ' ساعت دیگر';
    return pn(mins) + ' دقیقه دیگر';
  }
  function clarify(state) {
    var opts = ['«بارون کی میاد؟»', '«جمعه هوا چطوره؟»', '«فردا چی بپوشم؟»'];
    if (state.topic === 'rain') opts = ['«از چه ساعتی؟»', '«تا کی ادامه داره؟»', '«پس چتر ببرم؟»'];
    else if (state.dayExplicit) opts = ['«بارون میاد؟»', '«چی بپوشم؟»', '«دما چنده؟»'];
    return 'دقیق نفهمیدم منظورت چیه 🤔 برای اینکه جواب اشتباه ندم، یکی از اینا رو بگو: ' +
      opts.join('، ') + ' — یا سؤالت رو یه کم واضح‌تر بپرس.';
  }

  function answerInner(question, data, cityName, opts) {
    opts = opts || {};
    if (!data || !data.hourly || !data.current)
      return 'هنوز داده پیش‌بینی آماده نیست؛ یه لحظه دیگه دوباره بپرس.';
    var r = resolve(question, data, opts);
    var f = r.frame, state = r.state, q = f.q;
    var C = makeCtx(data, cityName, state);
    var h = C.h, d = C.d, cur = C.cur, city = C.city;
    var off = state.off, topic = state.topic;

    if (f.act === 'greeting')
      return 'سلام! 👋 الآن در ' + city + ' ' + condName(cur.weather_code, cur.is_day) +
        ' و دما ' + fmt(cur.temperature_2m) + ' درجه است. ازم بپرس مثلاً «بارون کی میاد؟» یا «جمعه هوا چطوره؟»';
    if (f.act === 'thanks')
      return 'خواهش می‌کنم 🌤️ هر وقت درباره هوا سؤالی داشتی اینجام.';

    /* چند قصد در یک پیام؛ هر بخش روز و زمینه کل پیام را به ارث می‌برد */
    if (f.act === 'question' && f.rel == null && !f.clock && !f.compare) {
      var parts = q.split(/\s+و\s+|؛/).filter(function (p) { return p.trim().length > 2; });
      if (parts.length > 1) {
        var topics = parts.map(function (p) { return parseUtterance(p, data).topic; }).filter(Boolean);
        var uniq = topics.filter(function (t, i) { return topics.indexOf(t) === i; });
        if (uniq.length > 1) {
          return parts.slice(0, 3).map(function (p) {
            return answerInner(p, data, cityName,
              { aqi: opts.aqi, history: opts.history,
                _inherit: { off: off, dayExplicit: state.dayExplicit,
                  dayLabel: state.dayLabel, weekend: state.weekend } });
          }).join(' ');
        }
      }
    }

    var ack = f.act === 'correction' ? 'درست می‌گی، اصلاحش می‌کنم: '
      : f.act === 'confirm' ? 'آره، دقیقاً همون رو می‌گم: ' : '';

    /* زمان نقطه‌ای: نسبی یا ساعت مشخص */
    if (f.rel != null)
      return ack + C.pointAt(localMs(cur.time) + f.rel * 60000, relativeLabel(f.rel, q));
    if (f.clock) {
      var base = d && d.time[off] ? d.time[off] : (cur.time || '').slice(0, 10);
      var target = localMs(base + 'T' + String(f.clock.hour).padStart(2, '0') + ':' +
        String(f.clock.minute).padStart(2, '0') + ':00');
      var nowMs = localMs(cur.time);
      if (!state.dayExplicit && target <= nowMs) target += 864e5;
      var label = (state.period ? C.periodLabel(off, state.period) + ' ' : '') +
        (!state.period && (off > 0 || target - nowMs > 12 * 3600000) ? C.dayName(off || 1) + ' ' : '') +
        'ساعت ' + pn(String(f.clock.hour).padStart(2, '0') + ':' + String(f.clock.minute).padStart(2, '0'));
      return ack + C.pointAt(target, label.trim());
    }

    /* اطمینان پایین = سؤال شفاف، نه حدس */
    if (r.confidence < 0.5) return clarify(state);

    /* مقایسه دو روز یا یک روز با امروز */
    if (f.compare && d) {
      var a = f.days[0] ? f.days[0].off : off;
      var b = f.days[1] ? f.days[1].off : 0;
      if (a !== b && d.time[a] && d.time[b]) {
        if (topic === 'rain') {
          var pa = d.precipitation_probability_max[a] || 0, pb = d.precipitation_probability_max[b] || 0;
          return 'احتمال بارش ' + C.dayName(a) + ' ' + fmt(pa) + '٪ و ' + C.dayName(b) + ' ' +
            fmt(pb) + '٪ است؛ ' + (pa === pb ? 'تقریباً مثل همن.' :
            (pa > pb ? C.dayName(a) : C.dayName(b)) + ' بارانی‌تره.');
        }
        var diff = d.temperature_2m_max[a] - d.temperature_2m_max[b];
        return C.dayName(a) + ' ' + (Math.abs(diff) < 1 ? 'تقریباً هم‌دمای ' + C.dayName(b) :
          fmt(Math.abs(diff)) + ' درجه ' + (diff > 0 ? 'گرم‌تر' : 'سردتر') + ' از ' + C.dayName(b)) +
          ' است؛ بیشینه ' + C.dayName(a) + ' ' + fmt(d.temperature_2m_max[a]) + ' و ' +
          C.dayName(b) + ' ' + fmt(d.temperature_2m_max[b]) + ' درجه، ' +
          C.dayName(a) + ' ' + condName(d.weather_code[a]) + ' و ' + C.dayName(b) + ' ' +
          condName(d.weather_code[b]) + '.';
      }
    }

    /* هفته */
    if (f.week && d) {
      if (topic === 'rain') {
        var rainy = [];
        d.time.forEach(function (_, j) {
          if ((d.precipitation_probability_max[j] || 0) >= 40)
            rainy.push(C.dayName(j) + ' با احتمال ' + fmt(d.precipitation_probability_max[j]) + '٪');
        });
        return rainy.length ? 'این هفته در ' + city + ' بارش بیشتر ' + rainy.join(' و ') +
          ' پیش‌بینی می‌شه.' : 'این هفته در ' + city + ' بارش قابل توجهی پیش‌بینی نمی‌شه.';
      }
      return 'این هفته در ' + city + ': ' + d.time.map(function (_, j) {
        return C.dayName(j) + ' ' + condName(d.weather_code[j]) + ' ' +
          fmt(d.temperature_2m_min[j]) + ' تا ' + fmt(d.temperature_2m_max[j]) + ' درجه';
      }).join('؛ ') + '.';
    }

    /* تأیید/اصلاح بدون موضوع تازه: همان روز/دوره اصلاح‌شده را جواب بده */
    if ((f.act === 'confirm' || f.act === 'correction') && !f.topic) {
      if (state.period) return ack + C.periodAnswer(off, state.period);
      if (topic === 'rain') return ack + C.precipAnswer(off, state.snow, f.focus);
      return ack + (C.daySummary(off) || clarify(state));
    }

    /* تمرکز زمانی روی بارش: «از چه ساعتی؟» «تا کی؟» «اوجش کیه؟» */
    if (f.focus && (topic === 'rain' || topic === 'weather'))
      return ack + C.precipAnswer(off, state.snow, f.focus);

    switch (topic) {
      case 'rain': {
        if (/رعد|برق|thunder/.test(q)) {
          var tl = state.dayExplicit || off > 0 ? C.dayIdx(off) : C.idxs(24);
          var th = tl.filter(function (i) { return h.weather_code[i] >= 95; });
          if (!th.length)
            return ack + 'رعدوبرقی ' + (state.dayExplicit || off > 0 ? C.dayName(off) : 'در ۲۴ ساعت آینده') +
              ' در ' + city + ' پیش‌بینی نمی‌شه. ' + C.precipAnswer(off, false);
          return ack + 'بله، رعدوبرق ' + (state.dayExplicit || off > 0 ? C.dayName(off) + ' ' : '') +
            'از حدود ساعت ' + C.hh(th[0]) + ' تا ' + C.hhEnd(th[th.length - 1]) +
            ' پیش‌بینی می‌شه؛ در فضای باز احتیاط کن.';
        }
        if (state.period) return ack + C.periodAnswer(off, state.period);
        return ack + C.precipAnswer(off, state.snow, f.focus);
      }
      case 'clothes': {
        var di = C.dayIdx(off);
        var feels = off === 0 && !state.dayExplicit ? cur.apparent_temperature
          : di.length ? Math.max.apply(null, di.map(function (i) { return h.apparent_temperature[i]; })) : null;
        var ca = 'برای ' + C.dayName(off) + ' (دمای احساسی حدود ' + fmt(feels) + ' درجه): ' +
          clothing(feels, d ? d.precipitation_probability_max[off] : null,
            d ? d.wind_gusts_10m_max[off] : cur.wind_gusts_10m, d ? d.uv_index_max[off] : null);
        if (/چتر/.test(q)) {
          var popC = d ? d.precipitation_probability_max[off] : null;
          ca = (popC != null && popC >= 40 ? 'بله، چتر رو حتماً ببر؛ احتمال بارش ' + fmt(popC) + '٪ است. '
            : popC != null && popC >= 20 ? 'یه چتر کوچیک ببری بد نیست؛ احتمال بارش ' + fmt(popC) + '٪ است. '
            : 'نه، چتر لازم نیست؛ احتمال بارش ' + fmt(popC || 0) + '٪ است. ') + ca;
        }
        return ack + ca;
      }
      case 'temp': {
        if (/کی.*(گرم‌تر|سردتر)|چه وقت.*(گرم|سرد)/.test(q)) {
          var warmer = /گرم/.test(q);
          var hit = C.idxs(48).find(function (i) {
            return warmer ? h.temperature_2m[i] >= cur.temperature_2m + 2
                          : h.temperature_2m[i] <= cur.temperature_2m - 2;
          });
          return ack + (hit != null
            ? 'از حدود ساعت ' + C.hh(hit) + ' دما به ' + fmt(h.temperature_2m[hit]) + ' درجه می‌رسد؛ ' +
              'یعنی ' + fmt(Math.abs(h.temperature_2m[hit] - cur.temperature_2m)) + ' درجه ' +
              (warmer ? 'گرم‌تر' : 'سردتر') + ' از الآن.'
            : 'در ۴۸ ساعت آینده تغییر دمایی چشمگیری (بیش از ۲ درجه) پیش‌بینی نمی‌شه.');
        }
        if (f.now || (!state.dayExplicit && !state.period))
          return ack + 'دما الآن در ' + city + ' ' + fmt(cur.temperature_2m) + ' درجه است' +
            ' (احساس ' + fmt(cur.apparent_temperature) + ' درجه) و ' + condName(cur.weather_code, cur.is_day) + '.';
        if (state.period) return ack + C.periodAnswer(off, state.period);
        if (d) return ack + 'دمای ' + C.dayName(off) + ' در ' + city + ' بین ' +
          fmt(d.temperature_2m_min[off]) + ' تا ' + fmt(d.temperature_2m_max[off]) + ' درجه است؛ ' +
          condName(d.weather_code[off]) + '.';
        break;
      }
      case 'extreme': {
        var cold = /سردترین|coldest/.test(q) || !/گرم/.test(q);
        if (d && (f.week || /روز هفته|کدام روز|چه روزی|شب هفته/.test(q))) {
          var bi2 = 0;
          d.time.forEach(function (_, j) {
            var v = cold ? d.temperature_2m_min[j] : d.temperature_2m_max[j];
            var bv = cold ? d.temperature_2m_min[bi2] : d.temperature_2m_max[bi2];
            if (cold ? v < bv : v > bv) bi2 = j;
          });
          return ack + (cold ? 'سردترین' : 'گرم‌ترین') + ' روز هفته ' + C.dayName(bi2) + ' است: ' +
            condName(d.weather_code[bi2]) + '، دما ' + fmt(d.temperature_2m_min[bi2]) + ' تا ' +
            fmt(d.temperature_2m_max[bi2]) + ' درجه.';
        }
        var list = state.dayExplicit ? C.dayIdx(off) : C.idxs(24);
        if (!list.length) list = C.idxs(24);
        var best = list[0];
        list.forEach(function (i) {
          if (cold ? h.temperature_2m[i] < h.temperature_2m[best]
                   : h.temperature_2m[i] > h.temperature_2m[best]) best = i;
        });
        return ack + (cold ? 'سردترین' : 'گرم‌ترین') + ' ساعت ' +
          (state.dayExplicit ? C.dayName(off) : '۲۴ ساعت آینده') + ' ساعت ' + C.hh(best) +
          ' با دمای ' + fmt(h.temperature_2m[best]) + ' درجه است.';
      }
      case 'wind': {
        var wdir = cur.wind_direction_10m != null ? cur.wind_direction_10m :
            (h.wind_direction_10m ? h.wind_direction_10m[C.start] : null);
        if (/جهت|از کجا|از سمت|سمت باد/.test(q) && wdir != null) {
          var dirs = ['شمالی','شمال‌شرقی','شرقی','جنوب‌شرقی','جنوبی','جنوب‌غربی','غربی','شمال‌غربی'];
          var dn = dirs[Math.round((((wdir % 360) + 360) % 360) / 45) % 8];
          return ack + 'باد الآن از سمت ' + dn + ' می‌وزه؛ سرعتش ' + fmt(cur.wind_speed_10m) +
            ' کیلومتر بر ساعت' + (cur.wind_gusts_10m != null ? ' و تندبادش ' + fmt(cur.wind_gusts_10m) + ' است.' : ' است.');
        }
        var wl = state.dayExplicit ? C.dayIdx(off) : C.idxs(24);
        if (!wl.length) wl = C.idxs(24);
        var wBest = wl[0];
        wl.forEach(function (i) { if ((h.wind_gusts_10m[i] || 0) > (h.wind_gusts_10m[wBest] || 0)) wBest = i; });
        return ack + (state.dayExplicit ? C.dayName(off) + ' ' : 'الآن باد ' + fmt(cur.wind_speed_10m) +
          ' کیلومتر بر ساعت است؛ ') + 'شدیدترین تندباد ' +
          (state.dayExplicit ? 'آن روز' : '۲۴ ساعت آینده') + ' ' + fmt(h.wind_gusts_10m[wBest]) +
          ' کیلومتر بر ساعت، حدود ساعت ' + C.hh(wBest) + ' پیش‌بینی می‌شه.';
      }
      case 'bestday': {
        if (!d) break;
        var scores = d.time.map(function (_, j) {
          var mid = (d.temperature_2m_max[j] + d.temperature_2m_min[j]) / 2;
          return 100 - Math.abs(mid - 22) * 3 - (d.precipitation_probability_max[j] || 0) * 0.6 -
            Math.max(0, (d.wind_gusts_10m_max[j] || 0) - 30);
        });
        var bi = scores.indexOf(Math.max.apply(null, scores));
        return ack + 'بهترین روز هفته آینده ' + C.dayName(bi) + ' است: ' + condName(d.weather_code[bi]) +
          '، ' + fmt(d.temperature_2m_min[bi]) + ' تا ' + fmt(d.temperature_2m_max[bi]) +
          ' درجه و احتمال بارش ' + fmt(d.precipitation_probability_max[bi] || 0) + '٪.';
      }
      case 'outside': case 'fish': case 'photo': case 'swim': case 'camp': {
        var base = state.period ? C.dayIdx(off).filter(function (i) {
          var hr2 = +h.time[i].slice(11, 13);
          var want2 = state.period === 'night' ? [21,22,23,0,1,2,3] :
            state.period === 'morning' ? [6,7,8,9,10] :
            state.period === 'noon' ? [11,12,13,14] : [15,16,17,18,19,20];
          return want2.indexOf(hr2) >= 0 && (off > 0 || i >= C.start);
        }) : state.dayExplicit ? C.dayIdx(off) : C.idxs(24);
        var good = base.filter(function (i) {
          var hr = +h.time[i].slice(11, 13);
          return hr >= 6 && hr <= 21 && (h.precipitation_probability[i] || 0) < 25 &&
            h.temperature_2m[i] >= 12 && h.temperature_2m[i] <= 30 && (h.wind_gusts_10m[i] || 0) < 40;
        });
        var act = { outside: 'بیرون رفتن', fish: 'ماهیگیری', photo: 'عکاسی', swim: 'شنا و ساحل', camp: 'کمپ' }[topic];
        if (!good.length)
          return ack + 'برای ' + act + ' ' + (state.period ? C.periodLabel(off, state.period) : state.dayExplicit ? C.dayName(off) : 'در ۲۴ ساعت آینده') +
            ' بازه ایده‌آلی نیست؛ ' + C.precipAnswer(off, false).replace(/^بارش/, 'بارش آن بازه');
        /* پیوسته‌ترین بازه خوب، نه کل پراکنده روز */
        var runs = [], run = [good[0]];
        good.slice(1).forEach(function (i) {
          if (i - run[run.length - 1] <= 1) run.push(i);
          else { runs.push(run); run = [i]; }
        });
        runs.push(run);
        var longest = runs.sort(function (x, y) { return y.length - x.length; })[0];
        return ack + 'بهترین بازه برای ' + act + ' ' + (state.period ? C.periodLabel(off, state.period) + ' ' : state.dayExplicit ? C.dayName(off) + ' ' : '') +
          'ساعت ' + C.hh(longest[0]) + ' تا ' + C.hhEnd(longest[longest.length - 1]) + ' است؛ دما حدود ' +
          fmt(h.temperature_2m[longest[0]]) + ' تا ' + fmt(h.temperature_2m[longest[longest.length - 1]]) +
          ' درجه و احتمال بارش پایین است.' +
          (topic === 'photo' && d ? ' نور طلایی حوالی طلوع ' + pn((d.sunrise[off] || '').slice(11, 16)) +
            ' و غروب ' + pn((d.sunset[off] || '').slice(11, 16)) + ' است.' : '');
      }
      case 'aqi':
        return ack + ((opts.aqi && opts.aqi.us_aqi != null)
          ? 'شاخص کیفیت هوا الآن ' + fmt(opts.aqi.us_aqi) + ' است' +
            (opts.aqi.pm2_5 != null ? ' و PM2.5 حدود ' + fmt(opts.aqi.pm2_5, 1) : '') + '.'
          : 'داده کیفیت هوا در این لحظه در دسترس نیست.');
      case 'sun':
        if (d) return ack + C.dayName(off) + ' طلوع ساعت ' + pn((d.sunrise[off] || '').slice(11, 16)) +
          ' و غروب ساعت ' + pn((d.sunset[off] || '').slice(11, 16)) + ' است.';
        break;
      case 'humidity': {
        if (state.dayExplicit || off > 0 || state.period) {
          var hl = state.period ? C.dayIdx(off).filter(function (i) {
            var hr3 = +h.time[i].slice(11, 13);
            return state.period === 'morning' ? hr3 >= 6 && hr3 <= 10 :
              state.period === 'noon' ? hr3 >= 11 && hr3 <= 14 :
              state.period === 'evening' ? hr3 >= 15 && hr3 <= 20 : hr3 >= 21 || hr3 <= 3;
          }) : C.dayIdx(off);
          if (hl.length) {
            var hums = hl.map(function (i) { return h.relative_humidity_2m[i]; }).filter(function (v) { return v != null; });
            var dews = hl.map(function (i) { return h.dew_point_2m ? h.dew_point_2m[i] : null; }).filter(function (v) { return v != null; });
            var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
            return ack + 'رطوبت ' + (state.period ? C.periodLabel(off, state.period) : C.dayName(off)) +
              ' در ' + city + ' به‌طور میانگین ' + fmt(avg(hums)) + '٪ است (بین ' +
              fmt(Math.min.apply(null, hums)) + ' تا ' + fmt(Math.max.apply(null, hums)) + '٪)' +
              (dews.length ? ' و نقطه شبنم حدود ' + fmt(avg(dews)) + ' درجه' : '') + '.';
          }
        }
        var dewNow = cur.dew_point_2m != null ? cur.dew_point_2m :
          (h.dew_point_2m ? h.dew_point_2m[C.start] : null);
        return ack + 'رطوبت الآن ' + fmt(cur.relative_humidity_2m) + '٪ است' +
          (dewNow != null ? ' و نقطه شبنم ' + fmt(dewNow) + ' درجه' : '') + '؛ ' +
          (cur.relative_humidity_2m >= 75 ? 'هوا شرجی حس می‌شه.' :
           cur.relative_humidity_2m <= 35 ? 'هوا خشکه؛ آب کافی بخور.' : 'در محدوده راحتی است.');
      }
      case 'cloud': {
        var cc = state.dayExplicit || off > 0 ? null : cur.cloud_cover;
        if (cc == null && h.cloud_cover) {
          var cl = C.dayIdx(off).map(function (i) { return h.cloud_cover[i]; }).filter(function (v) { return v != null; });
          if (cl.length) cc = cl.reduce(function (x, y) { return x + y; }, 0) / cl.length;
        }
        return ack + 'پوشش ابر ' + (state.dayExplicit || off > 0 ? C.dayName(off) + ' به‌طور میانگین ' : 'الآن ') +
          fmt(cc) + '٪ است؛ ' + (cc >= 80 ? 'آسمان تقریباً کاملاً ابری است.' :
          cc >= 45 ? 'آسمان نیمه‌ابری است.' : cc >= 15 ? 'ابرها پراکنده‌اند.' : 'آسمان تقریباً صاف است.');
      }
      case 'carwash': {
        var cw = C.idxs(48);
        var cwPop = Math.max.apply(null, cw.map(function (i) { return h.precipitation_probability[i] || 0; }).concat([0]));
        var cwSum = cw.reduce(function (x, i) { return x + (h.precipitation[i] || 0); }, 0);
        return ack + (cwPop >= 40 || cwSum >= 0.5
          ? 'بهتره ماشین رو فعلاً نشوری؛ در ۴۸ ساعت آینده احتمال بارش تا ' + fmt(cwPop) +
            '٪ و مجموع بارش حدود ' + fmt(cwSum, 1) + ' میلی‌متر پیش‌بینی می‌شه.'
          : 'آره، بشور؛ در ۴۸ ساعت آینده بارش قابل توجهی نیست (بیشترین احتمال ' + fmt(cwPop) + '٪).');
      }
      case 'frost': {
        if (!d) break;
        var coldDay = -1;
        for (var cj = 0; cj < d.time.length; cj++) if (d.temperature_2m_min[cj] <= 2) { coldDay = cj; break; }
        return ack + (coldDay >= 0
          ? 'بله، ' + C.dayName(coldDay) + ' کمینه دما به ' + fmt(d.temperature_2m_min[coldDay]) +
            ' درجه می‌رسد؛ مراقب یخ‌زدگی لوله‌ها و جاده باش.'
          : 'در ۷ روز آینده یخبندانی پیش‌بینی نمی‌شه؛ سردترین کمینه ' +
            fmt(Math.min.apply(null, d.temperature_2m_min)) + ' درجه است.');
      }
      case 'fog': {
        var vis = h.visibility ? h.visibility[C.start] : null;
        var foggy = cur.weather_code === 45 || cur.weather_code === 48 || (vis != null && vis < 1000);
        return ack + (vis != null ? (foggy ? 'بله، مه هست؛ ' : 'نه، مه نیست؛ ') +
          'دید افقی الآن حدود ' + fmt(vis / 1000, 1) + ' کیلومتر است' +
          (vis < 1000 ? ' و در رانندگی باید خیلی احتیاط کنی.' : '.') :
          'داده دید افقی در این لحظه در دسترس نیست.');
      }
      case 'pressure': {
        var pr = cur.pressure_msl != null ? cur.pressure_msl :
          (h.pressure_msl ? h.pressure_msl[C.start] :
          (h.surface_pressure ? h.surface_pressure[C.start] : null));
        return ack + (pr != null ? 'فشار هوا الآن حدود ' + fmt(pr) + ' هکتوپاسکال است.' :
          'داده فشار در این لحظه در دسترس نیست.');
      }
      case 'uv': {
        var uvNow = h.uv_index ? h.uv_index[C.start] : null;
        var uvMax = d ? d.uv_index_max[off] : null;
        return ack + 'شاخص UV الآن ' + fmt(uvNow, 1) + ' و بیشینه ' + C.dayName(off) + ' ' + fmt(uvMax, 1) +
          ' است' + (uvMax != null && uvMax >= 6 ? '؛ ضدآفتاب و کلاه یادت نرود.' : '.');
      }
      case 'feels':
        return ack + 'دما الآن ' + fmt(cur.temperature_2m) + ' درجه است ولی به‌خاطر ' +
          (cur.wind_speed_10m >= 20 ? 'باد' : cur.relative_humidity_2m >= 70 ? 'رطوبت' : 'شرایط محیط') +
          ' مثل ' + fmt(cur.apparent_temperature) + ' درجه حس می‌شه.';
      case 'nexthours': {
        var mN = q.match(/(\d+)\s*ساعت/);
        var count = mN ? Math.min(24, Math.max(2, +mN[1])) : 6;
        var list6 = C.idxs(count);
        var pop6 = Math.max.apply(null, list6.map(function (i) { return h.precipitation_probability[i] || 0; }));
        return ack + 'در ' + pn(count) + ' ساعت آینده دما از ' + fmt(h.temperature_2m[list6[0]]) + ' به ' +
          fmt(h.temperature_2m[list6[list6.length - 1]]) + ' درجه می‌رسد، وضعیت غالب ' +
          condName(h.weather_code[list6[Math.min(2, list6.length - 1)]]) +
          ' و بیشترین احتمال بارش ' + fmt(pop6) + '٪ است.';
      }
      case 'trip': {
        var tw = state.dayExplicit ? C.dayIdx(off) : C.idxs(24);
        var risk = tw.filter(function (i) {
          return (h.precipitation_probability[i] || 0) >= 50 || (h.wind_gusts_10m[i] || 0) >= 55 ||
            isSnow(h.weather_code[i]);
        });
        return ack + (risk.length
          ? 'برای رانندگی ' + (state.dayExplicit ? C.dayName(off) : 'در ۲۴ ساعت آینده') +
            ' حواست به ساعت ' + C.hh(risk[0]) + ' تا ' + C.hhEnd(risk[risk.length - 1]) +
            ' باشد؛ بارش یا باد شدید پیش‌بینی می‌شه.'
          : 'شرایط جاده ' + (state.dayExplicit ? C.dayName(off) : 'در ۲۴ ساعت آینده') +
            ' آرام به نظر می‌رسد؛ بارش یا باد خطرناکی پیش‌بینی نمی‌شه.');
      }
      case 'farm': {
        if (!d) break;
        var rainSoon = C.idxs(48).reduce(function (s2, i) { return s2 + (h.precipitation[i] || 0); }, 0);
        var frost = Math.min.apply(null, d.temperature_2m_min.slice(0, 3));
        return ack + 'در ۴۸ ساعت آینده مجموع بارش حدود ' + fmt(rainSoon, 1) + ' میلی‌متر و سردترین کمینه ' +
          fmt(frost) + ' درجه است؛ ' + (rainSoon >= 5 ? 'آبیاری را عقب بینداز و سم‌پاشی را به بعد از بارش موکول کن.' :
          frost <= 2 ? 'مراقب سرمازدگی محصول باش و پوشش محافظ آماده کن.' :
          'شرایط برای آبیاری صبح زود و کار باغ مناسبه.');
      }
      case 'weather': {
        if (f.now)
          return ack + 'الآن در ' + city + ' ' + condName(cur.weather_code, cur.is_day) + ' است و دما ' +
            fmt(cur.temperature_2m) + ' درجه (احساس ' + fmt(cur.apparent_temperature) + ' درجه)، رطوبت ' +
            fmt(cur.relative_humidity_2m) + '٪ و باد ' + fmt(cur.wind_speed_10m) + ' کیلومتر بر ساعت.';
        if (state.weekend && d) {
          var wp = [];
          for (var j = 0; j < d.time.length; j++) {
            var dow = weekdayOf(data, j);
            if (dow === 4 || dow === 5)
              wp.push(DAY_FA[dow] + ': ' + condName(d.weather_code[j]) + '، ' +
                fmt(d.temperature_2m_min[j]) + ' تا ' + fmt(d.temperature_2m_max[j]) + ' درجه' +
                (d.precipitation_probability_max[j] >= 20
                  ? '، احتمال بارش ' + fmt(d.precipitation_probability_max[j]) + '٪' : ''));
          }
          if (wp.length) return ack + 'آخر هفته در ' + city + ' — ' + wp.join('؛ ') + '.';
        }
        if (state.period) return ack + C.periodAnswer(off, state.period);
        return ack + (C.daySummary(off) || C.precipAnswer(off, false));
      }
    }
    return clarify(state);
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
    if (lastBot && text === lastBot) {
      var r = resolve(question, data, opts);
      if (r.confidence < 0.5) return clarify(r.state);
      return 'همان‌طور که گفتم: ' + text;
    }
    return text;
  }

  /* جواب غنی: متن + کارت ساعتی همان روزِ زمینه مکالمه */
  function answerRich(question, data, cityName, opts) {
    opts = opts || {};
    var text = answer(question, data, cityName, opts);
    var hours = null;
    try {
      var r = resolve(question, data, opts);
      var f = r.frame, state = r.state;
      if (data && data.hourly && r.confidence >= 0.5 &&
          (state.topic === 'rain' || state.topic === 'nexthours' || f.focus ||
           (state.topic === 'weather' && (state.dayExplicit || state.period)))) {
        var h = data.hourly, cur = data.current;
        var start = Math.max(0, h.time.findIndex(function (t) {
          return t.slice(0, 13) >= (cur.time || '').slice(0, 13);
        }));
        var from = start;
        if (state.dayExplicit && data.daily && data.daily.time[state.off]) {
          var fi = h.time.findIndex(function (t) { return t.slice(0, 10) === data.daily.time[state.off]; });
          if (fi >= 0) from = state.off === 0 ? Math.max(start, fi) : fi + 6;
        }
        hours = [];
        for (var k = 0; k < 8 && from + k * 2 < h.time.length; k++) {
          var i = from + k * 2;
          hours.push({ time: pn(h.time[i].slice(11, 16)), temp: h.temperature_2m[i],
            pop: h.precipitation_probability[i], code: h.weather_code[i],
            hour: +h.time[i].slice(11, 13), date: h.time[i].slice(0, 10) });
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
    resolveContext: resolveContext, parseUtterance: parseUtterance, SUGGESTIONS: SUGGESTIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WXA = api;
})(typeof window !== 'undefined' ? window : globalThis);
