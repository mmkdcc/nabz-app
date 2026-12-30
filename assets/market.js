/* ایجنت محلی بازار — فهم فارسی محاوره‌ای + تحلیل چندعاملی روی داده زنده و تاریخچه.
 * بدون سرور و بدون کلید؛ فقط وقتی چت بازار باز شود بارگذاری می‌شود.
 * عدد ساختگی نمی‌سازد: منبع خراب بخش خودش را حذف می‌کند و زمان داده گفته می‌شود.
 * تحلیل آماری است، نه سود قطعی؛ تصمیم نهایی با کاربر است.
 */
(function (global) {
  'use strict';

  /* ---------- نرمال‌سازی و موجودیت‌ها ---------- */
  function norm(q) {
    var s = String(q || '').toLowerCase();
    s = s.replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
         .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
         .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
         .replace(/ؤ/g, 'و').replace(/إ|أ/g, 'ا').replace(/‌/g, ' ')
         .replace(/[؟?!.،,؛;:«»"'()]/g, ' ').replace(/\s+/g, ' ').trim();
    var map = { 'چیه': 'چیست', 'چطوره': 'چطور است', 'چنده': 'چند است', 'چقدره': 'چقدر است',
      'کدوم': 'کدام', 'کدومه': 'کدام است', 'اون': 'آن', 'همون': 'همان', 'دیگه': 'دیگر',
      'واسه': 'برای', 'برا': 'برای', 'الان': 'الآن', 'بهتره': 'بهتر است', 'میشه': 'می شود',
      'نمیشه': 'نمی شود', 'میخوام': 'می خواهم', 'بیتکوین': 'بیت کوین' };
    return s.split(' ').map(function (w) { return map[w] || w; }).join(' ');
  }

  var ASSETS = {
    dollar:  { fa: 'دلار', unit: 'تومان', keys: ['دلار', 'دللار', 'dollar', 'usd'] },
    euro:    { fa: 'یورو', unit: 'تومان', keys: ['یورو', 'euro'] },
    geram18: { fa: 'گرم ۱۸', unit: 'تومان', keys: ['گرم 18', 'گرم ۱۸', 'طلای 18', 'طلای ۱۸', 'طلا', 'طللا', 'gold'] },
    sekee:   { fa: 'سکه امامی', unit: 'تومان', keys: ['سکه امامی', 'سکه', 'تمام سکه', 'نیم سکه', 'ربع سکه'] },
    tether:  { fa: 'تتر', unit: 'تومان', keys: ['تتر', 'tether', 'usdt'] },
    mesghal: { fa: 'مثقال', unit: 'تومان', keys: ['مثقال', 'آبشده', 'ابشده'] },
    ons:     { fa: 'انس جهانی', unit: 'دلار', keys: ['انس', 'اونس', 'ounce'] },
    btc:     { fa: 'بیت‌کوین', unit: 'دلار', keys: ['بیت کوین', 'بیتکوین', 'بیت کویین', 'بیتکویین', 'btc', 'bitcoin'] },
    eth:     { fa: 'اتریوم', unit: 'دلار', keys: ['اتریوم', 'اتریوم', 'eth', 'ethereum'] }
  };
  var ASSET_ORDER = ['dollar', 'tether', 'geram18', 'sekee', 'mesghal', 'ons', 'btc', 'eth', 'euro'];

  function findAssets(s) {
    var found = [];
    ASSET_ORDER.forEach(function (id) {
      var hit = ASSETS[id].keys.some(function (k) { return s.indexOf(norm(k)) >= 0; });
      if (hit) found.push(id);
    });
    /* «طلا» وقتی سکه/مثقال صریح آمده، دارایی جدا حساب نشود */
    if (found.indexOf('sekee') >= 0 || found.indexOf('mesghal') >= 0) {
      var explicitGold = /گرم|طلای 18|طلای ۱۸/.test(s);
      if (!explicitGold) found = found.filter(function (x) { return x !== 'geram18'; });
    }
    return found;
  }

  function findHorizon(s) {
    if (/یک سال|یه سال|1 سال|سال آینده|سال اینده|سال دیگه|سال دیگر|12 ماه|۱۲ ماه|تا سال بعد|یکسال|تا آخر سال|تا اخر سال/.test(s)) return 365;
    if (/شش ماه|6 ماه|۶ ماه|نیم سال/.test(s)) return 180;
    if (/سه ماه|3 ماه|۳ ماه/.test(s)) return 90;
    if (/دو ماه|2 ماه|۲ ماه/.test(s)) return 60;
    if (/ماه آینده|ماه اینده|ماه بعد|ماه دیگه|یک ماه|یه ماه|1 ماه|تا آخر ماه|تا اخر ماه|30 روز|۳0 روز/.test(s)) return 30;
    if (/دو هفته|2 هفته/.test(s)) return 14;
    if (/هفته آینده|هفته اینده|هفته بعد|هفته دیگه|یک هفته|یه هفته|7 روز|۷ روز/.test(s)) return 7;
    if (/فردا/.test(s)) return 1;
    return null;
  }
  function horizonFa(days) {
    return days === 1 ? 'فردا' : days === 7 ? 'هفته آینده' : days === 14 ? 'دو هفته آینده'
      : days === 30 ? 'ماه آینده' : days === 60 ? 'دو ماه آینده' : days === 90 ? 'سه ماه آینده'
      : days === 180 ? 'شش ماه آینده' : days === 365 ? 'یک سال آینده' : days + ' روز آینده';
  }

  var WORD_NUM = { 'یک': 1, 'دو': 2, 'سه': 3, 'چهار': 4, 'پنج': 5, 'شش': 6, 'هفت': 7,
    'هشت': 8, 'نه': 9, 'ده': 10, 'پانزده': 15, 'بیست': 20, 'سی': 30, 'چهل': 40,
    'پنجاه': 50, 'شصت': 60, 'هفتاد': 70, 'هشتاد': 80, 'نود': 90, 'صد': 100,
    'دویست': 200, 'سیصد': 300, 'چهارصد': 400, 'پانصد': 500, 'ششصد': 600,
    'هفتصد': 700, 'هشتصد': 800, 'نهصد': 900, 'نیم': 0.5 };
  function findAmount(s) {
    var m = s.match(/([\d][\d,]*\.?\d*)\s*(میلیارد|میلیون|هزار)?/);
    var word = null;
    Object.keys(WORD_NUM).forEach(function (w) {
      if (new RegExp('(^| )' + w + '( |$)').test(s)) word = WORD_NUM[w];
    });
    var mult = /میلیارد|ملیارد/.test(s) ? 1e9 : /میلیون|ملیون|میلییون/.test(s) ? 1e6 : /هزار/.test(s) ? 1e3 : 1;
    if (m && mult > 1) return parseFloat(m[1].replace(/,/g, '')) * mult;
    if (word != null && mult > 1) return word * mult;
    if (m && parseFloat(m[1].replace(/,/g, '')) >= 1000000)
      return parseFloat(m[1].replace(/,/g, ''));
    return null;
  }
  function findRisk(s) {
    if (/کم ریسک|ریسک[^ ]* کم|محافظه|امن|بدون ریسک|ریسک نمی|ضرر نکن|نمی خواهم ضرر|اصل پول|حفظ اصل|خرید خونه|خرید خانه|پول لازم دارم/.test(s)) return 'low';
    if (/پرریسک|ریسک بالا|ریسک[^ ]* زیاد|جسور|نوسان مهم نیست|سود زیاد/.test(s)) return 'high';
    if (/متوسط|متعادل/.test(s)) return 'mid';
    return null;
  }

  /* ---------- مدل معنایی (Naive Bayes) ---------- */
  function semFeatures(q) {
    var words = norm(q).split(' ').filter(Boolean), out = {};
    function add(f, w) { out[f] = (out[f] || 0) + w; }
    words.forEach(function (w, i) {
      add('w:' + w, 1);
      if (i + 1 < words.length) add('b:' + w + ' ' + words[i + 1], 1.2);
      var padded = '^' + w + '$';
      for (var n = 3; n <= 5; n++)
        for (var j = 0; j + n <= padded.length; j++) add('c:' + padded.slice(j, j + n), 0.45);
    });
    return out;
  }
  function semPredict(q) {
    var m = global.MKT_MODEL;
    if (!m) return null;
    if (!m._idx) {
      m._idx = {}; m.features.forEach(function (f, i) { m._idx[f] = i; });
      m._w = m.weights.map(function (pairs) {
        var o = {};
        for (var k = 0; k < pairs.length; k += 2) o[pairs[k]] = pairs[k + 1] / 16 - 14;
        return o;
      });
    }
    var feats = semFeatures(q), present = [];
    Object.keys(feats).forEach(function (f) {
      if (m._idx[f] != null) present.push([m._idx[f], feats[f]]);
    });
    if (!present.length) return { label: 'unknown', prob: 0, margin: 0 };
    var scores = m.labels.map(function (_, ci) {
      var sc = m.priors[ci], w = m._w[ci], def = m.defaults[ci];
      present.forEach(function (p) { sc += p[1] * (w[p[0]] != null ? w[p[0]] : def); });
      return sc;
    });
    var T = m.temperature || 1, mx = Math.max.apply(null, scores);
    var exps = scores.map(function (sc) { return Math.exp((sc - mx) / T); });
    var sum = exps.reduce(function (a, b) { return a + b; }, 0);
    var ranked = m.labels.map(function (label, ci) {
      return { label: label, prob: exps[ci] / sum };
    }).sort(function (a, b) { return b.prob - a.prob; });
    return { label: ranked[0].label, prob: ranked[0].prob,
      margin: ranked[0].prob - (ranked[1] ? ranked[1].prob : 0), ranked: ranked.slice(0, 3) };
  }

  /* ---------- آمار و اندیکاتور ---------- */
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function stdev(a) {
    if (a.length < 2) return 0;
    var m = mean(a);
    return Math.sqrt(a.reduce(function (x, y) { return x + (y - m) * (y - m); }, 0) / (a.length - 1));
  }
  function sma(v, n) { return v.length >= n ? mean(v.slice(-n)) : null; }
  function emaSeries(v, n) {
    if (v.length < n) return [];
    var k = 2 / (n + 1), out = [mean(v.slice(0, n))];
    for (var i = n; i < v.length; i++) out.push(v[i] * k + out[out.length - 1] * (1 - k));
    return out;
  }
  function rsi(v, n) {
    n = n || 14;
    if (v.length <= n) return null;
    var gains = [], losses = [], i, d;
    for (i = 1; i < v.length; i++) { d = v[i] - v[i - 1]; gains.push(Math.max(d, 0)); losses.push(Math.max(-d, 0)); }
    var ag = mean(gains.slice(0, n)), al = mean(losses.slice(0, n));
    for (i = n; i < gains.length; i++) {
      ag = (ag * (n - 1) + gains[i]) / n; al = (al * (n - 1) + losses[i]) / n;
    }
    return al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  }
  function macdHist(v) {
    var fast = emaSeries(v, 12), slow = emaSeries(v, 26);
    if (!fast.length || !slow.length) return null;
    var off = fast.length - slow.length, line = [];
    for (var i = 0; i < slow.length; i++) line.push(fast[off + i] - slow[i]);
    var sig = emaSeries(line, 9);
    return sig.length ? line[line.length - 1] - sig[sig.length - 1] : null;
  }
  function pctChange(v, days) {
    if (v.length <= days || !v[v.length - days - 1]) return null;
    return (v[v.length - 1] / v[v.length - days - 1] - 1) * 100;
  }
  function logReturns(v) {
    var out = [];
    for (var i = 1; i < v.length; i++) if (v[i] > 0 && v[i - 1] > 0) out.push(Math.log(v[i] / v[i - 1]));
    return out;
  }
  function correlation(a, b) {
    /* تقویم سری‌ها یکی نیست؛ بازده هفتگی همبستگی را قابل‌اتکا می‌کند */
    var step = 7;
    var sa = a.filter(function (_, i) { return i % step === 0; });
    var sb = b.filter(function (_, i) { return i % step === 0; });
    var n = Math.min(sa.length, sb.length);
    if (n < 20) return null;
    var x = logReturns(sa.slice(-n)), y = logReturns(sb.slice(-n));
    var m = Math.min(x.length, y.length);
    x = x.slice(-m); y = y.slice(-m);
    var mx = mean(x), my = mean(y), num = 0, dx = 0, dy = 0;
    for (var i = 0; i < m; i++) { num += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; }
    return dx && dy ? num / Math.sqrt(dx * dy) : null;
  }
  function maxDrawdown(v) {
    var peak = -Infinity, worst = 0;
    v.forEach(function (x) { peak = Math.max(peak, x); worst = Math.min(worst, x / peak - 1); });
    return worst * 100;
  }
  function trendLabel(v) {
    var s7 = sma(v, 7), s20 = sma(v, 20), s50 = sma(v, 50), p = v[v.length - 1];
    if (s7 == null || s20 == null) return 'نامشخص';
    if (s7 < s20 && p > s7 && (pctChange(v, 7) || 0) > 0.5) return 'در حال برگشت';
    if (s7 > s20 && p < s7 && (pctChange(v, 7) || 0) < -0.5) return 'در حال تضعیف';
    if (s50 && s7 > s20 && s20 > s50 && s7 / s50 - 1 > 0.005) return 'صعودی';
    if (s50 && s7 < s20 && s20 < s50 && 1 - s7 / s50 > 0.005) return 'نزولی';
    return s7 > s20 ? 'متمایل به صعود' : s7 < s20 ? 'متمایل به نزول' : 'خنثی';
  }

  /* بک‌تست: پوشش بازه ۸۰٪ روی گذشته؛ ضریب کالیبراسیون نوسان برمی‌گرداند */
  function backtest(v, horizon) {
    var step = Math.max(1, Math.floor(horizon / 2)), hits = 0, total = 0, errs = [];
    for (var end = v.length - horizon; end > 120; end -= step) {
      var hist = v.slice(0, end), rets = logReturns(hist.slice(-180));
      if (rets.length < 60) break;
      var drift = mean(rets), vol = stdev(rets);
      var mu = Math.log(hist[hist.length - 1]) + drift * horizon * 0.35;
      var sd = vol * Math.sqrt(horizon);
      var actual = Math.log(v[end + horizon - 1]);
      if (Math.abs(actual - mu) <= 1.28 * sd) hits++;
      errs.push(Math.abs(actual - mu) / (sd || 1));
      total++;
      if (total >= 60) break;
    }
    if (!total) return null;
    errs.sort(function (a, b) { return a - b; });
    var q80 = errs[Math.floor(0.8 * (errs.length - 1))];
    return { coverage: hits / total, samples: total,
      calib: Math.max(0.7, Math.min(1.8, q80 / 1.28)) };
  }

  function forecast(v, horizon) {
    var price = v[v.length - 1];
    var rets = logReturns(v.slice(-365)).map(function (r) {
      return Math.max(-0.06, Math.min(0.06, r)); });
    var driftRaw = mean(rets);
    var vol = Math.max(0.004, Math.min(0.035, stdev(rets)));
    /* رانش را محافظه‌کارانه مهار کن؛ روند گذشته تا ابد ادامه ندارد */
    var trend = trendLabel(v);
    var trendBoost = { 'صعودی': 0.35, 'متمایل به صعود': 0.2, 'در حال برگشت': 0.15,
      'خنثی': 0, 'در حال تضعیف': -0.15, 'متمایل به نزول': -0.2, 'نزولی': -0.35 }[trend] || 0;
    var r = rsi(v);
    var rsiAdj = r == null ? 0 : r >= 70 ? -0.25 : r <= 30 ? 0.25 : (r - 50) / 200;
    var bt = backtest(v, Math.min(horizon, 90));
    var calib = bt && bt.samples >= 8 ? bt.calib : 1.15;
    var sd = Math.min(0.65, vol * Math.sqrt(horizon) * calib);
    /* تعدیل روند/RSI اثر کل محدود دارد، نه روزانه تا یک سال */
    var adjScale = Math.min(1, horizon / 90);
    var totalDrift = Math.max(-0.55, Math.min(0.55,
      Math.max(-0.0015, Math.min(0.0015, driftRaw)) * 0.35 * horizon +
      trendBoost * 0.12 * adjScale + rsiAdj * 0.1 * adjScale));
    var mu = Math.log(price) + totalDrift;
    var z = function (q) { return Math.exp(mu + q * sd); };
    var pUp = 0.5 * (1 + erf((mu - Math.log(price)) / (sd * Math.SQRT2 || 1)));
    var recent = v.slice(-Math.min(180, Math.max(30, horizon)));
    var confCap = horizon <= 7 ? 85 : horizon <= 30 ? 80 : horizon <= 90 ? 72
      : horizon <= 180 ? 65 : 58;
    var conf = Math.round(Math.max(35, Math.min(confCap,
      62 + Math.min(14, v.length / 60) - Math.min(18, sd * 45) +
      (bt && bt.samples >= 8 && bt.coverage > 0.65 && bt.coverage < 0.95 ? 8 : 0) -
      (bt && bt.samples < 8 ? 10 : 0))));
    return {
      horizon: horizon, price: price, median: z(0),
      lo80: z(-1.28), hi80: z(1.28), lo50: z(-0.67), hi50: z(0.67),
      pUp: Math.round(Math.max(8, Math.min(92, pUp * 100))),
      volDaily: vol * 100, trend: trend, rsi: r, macd: macdHist(v),
      support: Math.min.apply(null, recent), resistance: Math.max.apply(null, recent),
      confidence: conf, backtest: bt,
      change7: pctChange(v, 7), change30: pctChange(v, 30),
      change90: pctChange(v, 90), change365: pctChange(v, 365)
    };
  }
  function erf(x) {
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }

  /* ---------- داده زنده (چند منبع + چک متقابل) ---------- */
  var cache = null, cacheAt = 0;
  function fetchJSON(url, ms) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms || 9000) : null;
    return fetch(url, ctl ? { signal: ctl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .finally(function () { if (timer) clearTimeout(timer); });
  }
  function settled(p) { return p.then(function (v) { return { ok: true, v: v }; },
    function (e) { return { ok: false, e: String(e && e.message || e) }; }); }

  function loadData(force) {
    if (cache && !force && Date.now() - cacheAt < 5 * 60 * 1000) return Promise.resolve(cache);
    var jobs = {
      tgju: settled(fetchJSON('https://call1.tgju.org/ajax.json')),
      nerkh: settled(fetchJSON('https://nerkh.jahankhahan.shop/data/live.json')),
      fiat: settled(fetchJSON('https://raw.githubusercontent.com/HosseinOdd/Navasan-API/main/data/fiat.json')),
      gold: settled(fetchJSON('https://raw.githubusercontent.com/HosseinOdd/Navasan-API/main/data/gold.json')),
      btc: settled(fetchJSON('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400')),
      eth: settled(fetchJSON('https://api.exchange.coinbase.com/products/ETH-USD/candles?granularity=86400')),
      kraken: settled(fetchJSON('https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD')),
      fng: settled(fetchJSON('https://api.alternative.me/fng/?limit=2'))
    };
    var keys = Object.keys(jobs);
    return Promise.all(keys.map(function (k) { return jobs[k]; })).then(function (res) {
      var raw = {}; keys.forEach(function (k, i) { raw[k] = res[i]; });
      cache = buildData(raw); cacheAt = Date.now();
      return cache;
    });
  }

  function buildData(raw) {
    var live = {}, sources = {}, errors = [], candidates = {};
    function set(id, price, change, source, ts) {
      price = Number(price);
      if (!(price > 0) || !isFinite(price)) return;
      (candidates[id] = candidates[id] || []).push(
        { price: price, change: change, source: source, ts: ts });
    }
    function finalizeLive() {
      Object.keys(candidates).forEach(function (id) {
        var list = candidates[id].slice().sort(function (a, b) { return a.price - b.price; });
        var mid = list.length % 2
          ? list[(list.length - 1) / 2].price
          : (list[list.length / 2 - 1].price + list[list.length / 2].price) / 2;
        /* نزدیک‌ترین منبع به میانه، منبع اصلی و تغییر روزانه‌اش ملاک است */
        var main = list.slice().sort(function (a, b) {
          return Math.abs(a.price - mid) - Math.abs(b.price - mid); })[0];
        live[id] = { price: mid, change: main.change, source: main.source,
          ts: main.ts, checks: list.filter(function (c) { return c !== main; })
            .map(function (c) { return { price: c.price, source: c.source,
              diffPct: (c.price / mid - 1) * 100 }; }) };
      });
    }
    /* TGJU (اگر CORS اجازه بدهد) */
    if (raw.tgju.ok && raw.tgju.v.current) {
      var cur = raw.tgju.v.current;
      var map = { dollar: 'price_dollar_rl', euro: 'price_eur', geram18: 'geram18',
        mesghal: 'mesghal', sekee: 'sekee', tether: 'crypto-tether-irr' };
      Object.keys(map).forEach(function (id) {
        var it = cur[map[id]];
        if (it) set(id, parseFloat(String(it.p).replace(/,/g, '')) / 10,
          parseFloat(it.dp), 'TGJU', it.ts || null);
      });
      if (cur.ons) set('ons', parseFloat(String(cur.ons.p).replace(/,/g, '')), parseFloat(cur.ons.dp), 'TGJU', cur.ons.ts);
      sources.tgju = true;
    } else errors.push('TGJU');
    /* نرخ‌سنج */
    if (raw.nerkh.ok && raw.nerkh.v.rates) {
      var r = raw.nerkh.v.rates, ch = raw.nerkh.v.change || {};
      var ts = (raw.nerkh.v.date || '') + ' ' + (raw.nerkh.v.time || '');
      set('dollar', r.dollar, ch.dollar, 'نرخ‌سنج', ts);
      set('euro', r.euro, ch.euro, 'نرخ‌سنج', ts);
      set('geram18', r.gold, ch.gold, 'نرخ‌سنج', ts);
      set('sekee', r.coin, ch.coin, 'نرخ‌سنج', ts);
      set('tether', r.tether, ch.tether, 'نرخ‌سنج', ts);
      set('mesghal', r.mesghal, ch.mesghal, 'نرخ‌سنج', ts);
      set('ons', raw.nerkh.v.ounce, null, 'نرخ‌سنج', ts);
      sources.nerkh = ts;
    } else errors.push('نرخ‌سنج');
    /* نوسان (raw گیت‌هاب، CORS باز) */
    if (raw.fiat.ok && raw.fiat.v.usd)
      set('dollar', raw.fiat.v.usd.value, null, 'نوسان', raw.fiat.v.usd.date);
    else errors.push('نوسان ارز');
    if (raw.fiat.ok && raw.fiat.v.eur)
      set('euro', raw.fiat.v.eur.value, null, 'نوسان', raw.fiat.v.eur.date);
    if (raw.gold.ok) {
      var g = raw.gold.v;
      if (g['18ayar']) set('geram18', g['18ayar'].value, null, 'نوسان', g['18ayar'].date);
      if (g.sekkeh) set('sekee', g.sekkeh.value, null, 'نوسان', g.sekkeh.date);
      if (g.usd_xau) set('ons', parseFloat(g.usd_xau.value), null, 'نوسان', g.usd_xau.date);
      if (g.abshodeh) set('mesghal', g.abshodeh.value, null, 'نوسان', g.abshodeh.date);
      var bubbleAbs = g.bub_sekkeh ? g.bub_sekkeh.value : null;
    } else errors.push('نوسان طلا');
    /* کریپتو */
    var series = {};
    [['btc', raw.btc], ['eth', raw.eth]].forEach(function (pair) {
      if (pair[1].ok && Array.isArray(pair[1].v)) {
        var rows = pair[1].v.slice().sort(function (a, b) { return a[0] - b[0]; });
        series[pair[0]] = rows.map(function (x) { return x[4]; });
        var last = series[pair[0]][series[pair[0]].length - 1];
        var prev = series[pair[0]][series[pair[0]].length - 2];
        set(pair[0], last, prev ? (last / prev - 1) * 100 : null, 'Coinbase', rows[rows.length - 1][0] * 1000);
      } else errors.push(pair[0] === 'btc' ? 'Coinbase بیت‌کوین' : 'Coinbase اتریوم');
    });
    if (raw.kraken.ok && raw.kraken.v.result) {
      var kr = raw.kraken.v.result;
      if (kr.XXBTZUSD) set('btc', parseFloat(kr.XXBTZUSD.c[0]), null, 'Kraken', null);
      if (kr.XETHZUSD) set('eth', parseFloat(kr.XETHZUSD.c[0]), null, 'Kraken', null);
    }
    var fng = null;
    if (raw.fng.ok && raw.fng.v.data && raw.fng.v.data[0])
      fng = { value: parseInt(raw.fng.v.data[0].value, 10),
        label: raw.fng.v.data[0].value_classification };
    finalizeLive();
    /* تاریخچه داخلی + قیمت زنده در انتها */
    var hist = (global.MKT_HISTORY && global.MKT_HISTORY.series) || {};
    Object.keys(hist).forEach(function (id) {
      series[id] = hist[id].v.slice();
      if (live[id]) series[id].push(live[id].price);
    });
    /* مشتق‌ها */
    var derived = {};
    if (live.sekee && live.geram18 && live.ons && live.dollar) {
      var intrinsic = live.ons.price / 31.1035 * 0.75 * live.dollar.price * 9.94;
      derived.coinIntrinsic = intrinsic;
      derived.coinBubblePct = (live.sekee.price / intrinsic - 1) * 100;
    } else if (bubbleAbs && live.sekee) {
      derived.coinBubblePct = bubbleAbs / (live.sekee.price - bubbleAbs) * 100;
      derived.coinIntrinsic = live.sekee.price - bubbleAbs;
    }
    if (live.tether && live.dollar)
      derived.tetherPremiumPct = (live.tether.price / live.dollar.price - 1) * 100;
    if (live.geram18 && live.ons && live.dollar) {
      var gi = live.ons.price / 31.1035 * 0.75 * live.dollar.price;
      derived.geramIntrinsic = gi;
      derived.geramPremiumPct = (live.geram18.price / gi - 1) * 100;
    }
    var dc = live.dollar ? live.dollar.change : null;
    var oc = live.ons ? live.ons.change : null;
    if (dc == null && series.dollar) dc = pctChange(series.dollar, 7);
    if (oc == null && series.ons) oc = pctChange(series.ons, 7);
    if (dc != null && oc != null) {
      derived.driver = Math.abs(dc) < 0.3 && Math.abs(oc) >= 0.3
        ? 'دلار تقریباً صافه؛ طلا بیشتر با انس حرکت می‌کنه'
        : Math.abs(dc) >= 0.3 && Math.abs(oc) < 0.3
        ? 'انس تقریباً صافه؛ طلای تومانی به تبع دلار حرکت می‌کنه'
        : dc * oc > 0 ? 'دلار و انس هم‌جهتن؛ اثرشون روی طلای تومانی جمع می‌شه'
        : 'دلار و انس خلاف جهتن و اثر هم رو خنثی می‌کنن';
    }
    return { live: live, series: series, derived: derived, fng: fng,
      errors: errors, fetchedAt: new Date() };
  }

  /* ---------- قالب‌بندی ---------- */
  var FA_D = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n, digits) {
    if (n == null || !isFinite(n)) return '—';
    var s = Number(n).toLocaleString('en-US', { maximumFractionDigits: digits || 0,
      minimumFractionDigits: digits || 0 });
    return s.replace(/\d/g, function (d) { return FA_D[d]; }).replace(/,/g, '٬');
  }
  function faPct(n, digits) {
    if (n == null || !isFinite(n)) return '—';
    var sign = n > 0 ? '+' : n < 0 ? '−' : '';
    return sign + fa(Math.abs(n), digits == null ? 1 : digits) + '٪';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function priceFa(id, v) {
    return '<b>' + fa(v, id === 'ons' ? 0 : 0) + ' ' + ASSETS[id].unit + '</b>';
  }
  function tsFa(ts) {
    if (!ts) return '';
    if (typeof ts === 'number') {
      var d = new Date(ts < 1e12 ? ts * 1000 : ts);
      return d.toLocaleString('fa-IR', { timeZone: 'Asia/Tehran',
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    return String(ts).replace(/\d/g, function (d) { return FA_D[d]; });
  }
  var DISCLAIMER = '<br><small>⚠️ تحلیل آماریه، نه سود قطعی؛ حد ضرر رو از قبل مشخص کن.</small>';

  /* ---------- پاسخ‌ها ---------- */
  function assetAnalysis(data, id) {
    var v = data.series[id];
    if (!v || v.length < 40) return null;
    return { v: v, trend: trendLabel(v), rsi: rsi(v), macd: macdHist(v),
      c7: pctChange(v, 7), c30: pctChange(v, 30), c90: pctChange(v, 90),
      c365: pctChange(v, 365), vol: stdev(logReturns(v.slice(-90))) * 100,
      dd: maxDrawdown(v.slice(-365)),
      sup: Math.min.apply(null, v.slice(-30)), res: Math.max.apply(null, v.slice(-30)) };
  }

  function answerPrice(data, ids) {
    var shown = ids.filter(function (id) { return data.live[id]; });
    var lines = shown.map(function (id) {
      var L = data.live[id], a = assetAnalysis(data, id);
      var s = '• ' + ASSETS[id].fa + ': ' + priceFa(id, L.price);
      if (L.change != null) s += ' ' + faPct(L.change, 2);
      if (a) s += ' <small>هفته ' + faPct(a.c7) + ' · ماه ' + faPct(a.c30) +
        ' · ' + a.trend + '</small>';
      if ((L.checks || []).some(function (c) { return Math.abs(c.diffPct) > 2; }))
        s += ' <small>⚠️ اختلاف منبع‌ها بالاست؛ میانه رو گرفتم</small>';
      return s;
    });
    if (!lines.length) return 'داده زنده الان در دسترس نیست؛ عدد ساختگی هم نمی‌سازم.';
    var extra = '';
    if (data.derived.coinBubblePct != null && ids.indexOf('sekee') >= 0)
      extra += '<br>🫧 حباب سکه: <b>' + fa(data.derived.coinBubblePct, 1) + '٪</b>' +
        (data.derived.coinBubblePct > 10 ? ' ⚠️ بالاست؛ گرم ۱۸ امن‌تره' : '');
    if (data.derived.tetherPremiumPct != null && ids.indexOf('tether') >= 0 &&
        Math.abs(data.derived.tetherPremiumPct) > 1)
      extra += '<br>پرمیوم تتر: <b>' + faPct(data.derived.tetherPremiumPct, 2) + '</b>';
    var first = data.live[shown[0]];
    var foot = first ? '<br><small>منبع: ' + esc(first.source) +
      (first.ts ? ' · ' + esc(tsFa(first.ts)) : '') + '</small>' : '';
    return lines.join('<br>') + extra + foot;
  }

  function answerForecast(data, id, horizon) {
    var v = data.series[id];
    if (!v || v.length < 60)
      return 'برای پیش‌بینی ' + ASSETS[id].fa + ' تاریخچه کافی ندارم؛ عدد الکی نمی‌سازم.';
    var f = forecast(v, horizon);
    var name = ASSETS[id].fa, unit = ASSETS[id].unit;
    var s = '🔮 پیش‌بینی ' + name + ' · ' + horizonFa(horizon) + '<br>' +
      (data.live[id] ? 'الان ' : 'آخرین قیمت تاریخی ') + priceFa(id, f.price) +
      ' · روند ' + f.trend + '<br>' +
      'سناریوی میانی: <b>' + fa(f.median) + ' ' + unit + '</b> (' +
      faPct((f.median / f.price - 1) * 100) + ') · بازه محتمل ۸۰٪: <b>' +
      fa(f.lo80) + ' تا ' + fa(f.hi80) + '</b><br>' +
      'احتمال صعود <b>' + fa(f.pUp) + '٪</b> · اطمینان ' + fa(f.confidence) +
      '٪ · حمایت ' + fa(f.support) + ' · مقاومت ' + fa(f.resistance) + '<br>' +
      '<small>گذشته: هفته ' + faPct(f.change7) + ' · ماه ' + faPct(f.change30) +
      ' · سال ' + faPct(f.change365) + '</small>';
    if (f.backtest && f.backtest.samples >= 8)
      s += '<br><small>بک‌تست: بازه در ' + fa(f.backtest.coverage * 100) +
        '٪ دوره‌های گذشته قیمت واقعی رو گرفته.</small>';
    s += '<br><small>سطح ابطال: شکست حمایت ' + fa(f.support) + '.</small>';
    if (id === 'geram18' || id === 'sekee') {
      var cd = correlation(data.series.geram18 || [], data.series.dollar || []);
      var co = correlation(data.series.geram18 || [], data.series.ons || []);
      if (cd != null && co != null)
        s += '<br><small>همبستگی طلا با دلار ' + fa(cd, 2) + ' و با انس ' + fa(co, 2) +
          '؛ یعنی ' + (cd > co ? 'دلار محرک اصلی‌تره.' : 'انس محرک اصلی‌تره.') + '</small>';
    }
    return s + DISCLAIMER;
  }

  function answerCompare(data, a, b, horizon) {
    var va = data.series[a], vb = data.series[b];
    if (!va || !vb) return 'داده مقایسه کامل نیست.';
    var fa7 = forecast(va, horizon), fb7 = forecast(vb, horizon);
    var rows = [[a, fa7], [b, fb7]].map(function (pair) {
      var id = pair[0], f = pair[1];
      return '• ' + ASSETS[id].fa + ': ' + priceFa(id, f.price) + ' · ' + f.trend +
        ' · ماه ' + faPct(f.change30) + ' · نوسان ' + fa(f.volDaily, 2) + '٪' +
        '<br>&nbsp;&nbsp;' + horizonFa(horizon) + ': میانی ' + faPct((f.median / f.price - 1) * 100) +
        ' · صعود ' + fa(f.pUp) + '٪';
    }).join('<br>');
    var corr = correlation(va, vb);
    var sameUnderlying = (a === 'dollar' && b === 'tether') || (a === 'tether' && b === 'dollar');
    var better = (fa7.median / fa7.price) > (fb7.median / fb7.price) ? a : b;
    var safer = fa7.volDaily < fb7.volDaily ? a : b;
    return '⚖️ مقایسه ' + ASSETS[a].fa + ' و ' + ASSETS[b].fa + ' (' + horizonFa(horizon) + ')<br>' + rows +
      (sameUnderlying ? '<br>تتر عملاً دلار دیجیتال است؛ کنار دلار تنوع نمی‌سازد و ملاک اصلی پرمیوم تتر است' +
        (data.derived.tetherPremiumPct != null ? ' (الان ' + faPct(data.derived.tetherPremiumPct, 2) + ').' : '.')
        : corr != null ? '<br>همبستگی هفتگی‌شون ' + fa(corr, 2) + ' هست؛ ' +
        (corr > 0.7 ? 'تقریباً با هم حرکت می‌کنن و تنوع زیادی نمی‌سازن.'
          : corr > 0.3 ? 'نیمه‌هم‌جهتن.'
          : 'کم‌همبستن و کنار هم سبد رو متعادل‌تر می‌کنن.') : '') +
      '<br><b>جمع‌بندی:</b> بازده ' + ASSETS[better].fa + ' بیشتره، ' +
      ASSETS[safer].fa + ' کم‌نوسان‌تره.' + DISCLAIMER;
  }

  function answerAdvice(data, ctx) {
    var amount = ctx.amount, horizon = ctx.horizon || 180, risk = ctx.risk || 'mid';
    if (!amount)
      return 'حتماً 🤝 یکجا بگو: چقدر پول، چه مدتی، ریسک کم/متوسط/زیاد؟<br>' +
        'مثلاً: «۲۰۰ میلیون دارم، یک سال، ریسک متوسط».';
    var alloc = risk === 'low'
      ? { geram18: 45, dollar: 25, tether: 20, sekee: 0, btc: 0, cash: 10 }
      : risk === 'high'
      ? { geram18: 30, dollar: 15, tether: 15, sekee: 10, btc: 25, cash: 5 }
      : { geram18: 40, dollar: 20, tether: 15, sekee: 10, btc: 10, cash: 5 };
    if (horizon <= 30) { alloc.btc = 0; alloc.sekee = 0; alloc.cash += 10; }
    if (amount < 5000000) alloc = { geram18: 70, dollar: 0, tether: 20, sekee: 0, btc: 0, cash: 10 };
    var bubble = data.derived.coinBubblePct;
    if (bubble != null && bubble > 10 && alloc.sekee > 0) {
      alloc.geram18 += alloc.sekee; alloc.sekee = 0;
    }
    var allocSum = Object.keys(alloc).reduce(function (t, k) { return t + alloc[k]; }, 0);
    Object.keys(alloc).forEach(function (k) { alloc[k] = Math.round(alloc[k] / allocSum * 100); });
    var lines = Object.keys(alloc).filter(function (k) { return alloc[k] > 0; }).map(function (k) {
      var money = amount * alloc[k] / 100;
      var name = k === 'cash' ? 'نقد برای فرصت و هزینه پیش‌بینی‌نشده' : ASSETS[k].fa;
      var qty = '';
      if (k !== 'cash' && data.live[k]) {
        var tomanPrice = (k === 'btc' || k === 'eth' || k === 'ons') && data.live.dollar
          ? data.live[k].price * data.live.dollar.price : data.live[k].price;
        var q = money / tomanPrice;
        qty = ' ≈ ' + fa(q, q < 10 ? 3 : q < 1000 ? 1 : 0) + ' ' +
          (k === 'geram18' ? 'گرم' : k === 'sekee' ? 'سکه' : k === 'btc' ? 'بیت‌کوین'
            : k === 'dollar' ? 'دلار' : k === 'tether' ? 'تتر' : 'واحد');
      }
      return '• ' + name + ': <b>' + fa(alloc[k]) + '٪</b> = ' + fa(money) + ' تومان' + qty;
    }).join('<br>');
    var fc = ['geram18', 'dollar', 'btc'].filter(function (id) { return data.series[id]; })
      .map(function (id) {
        var f = forecast(data.series[id], horizon);
        return ASSETS[id].fa + ' ' + faPct((f.median / f.price - 1) * 100) +
          ' (احتمال صعود ' + fa(f.pUp) + '٪)';
      }).join(' · ');
    return '🧭 پیشنهاد سبد <b>' + fa(amount) + ' تومان</b> · ' + horizonFa(horizon) +
      ' · ریسک ' + (risk === 'low' ? 'کم' : risk === 'high' ? 'زیاد' : 'متوسط') + ':<br>' + lines +
      (amount < 5000000 ? '<br>مبلغت کمه؛ سبد شلوغ کارمزد و دردسرش بیشتر از سودشه، برای همین ساده‌اش کردم.' : '') +
      (Object.keys(data.live).length < 3 ? '<br>⚠️ داده زنده کامل نیامد؛ درصدها بر اساس آخرین داده موجود است و مقدار هر بخش را موقع خرید چک کن.' : '') +
      '' +
      (bubble != null && bubble > 10 ? '<br>🫧 حباب سکه ' + fa(bubble, 1) +
        '٪ بالاست؛ برای همین سکه رو حذف کردم و گرم ۱۸ رو بیشتر کردم.' : '') +
      '<br><small>برآورد ' + horizonFa(horizon) + ': ' + fc + '</small>' +
      '<br>پله‌ای بخر (۳ تا ۴ مرحله)، نه یکجا.' +
      DISCLAIMER;
  }

  function answerBuySell(data, id, horizon) {
    var a = assetAnalysis(data, id);
    if (!a || !data.live[id]) return 'داده کافی برای قضاوت ندارم.';
    var f = forecast(data.series[id], Math.min(horizon || 30, 90));
    var bubbleWarn = id === 'sekee' && data.derived.coinBubblePct > 10;
    var verdict, why = [];
    if (bubbleWarn) { verdict = 'الان خرید سکه رو پیشنهاد نمی‌کنم'; why.push('حبابش ' + fa(data.derived.coinBubblePct, 1) + '٪ بالاست'); }
    else if (a.rsi >= 72) { verdict = 'برای خرید عجله نکن؛ پله‌ای و با صبر'; why.push('RSI ' + fa(a.rsi) + ' یعنی اشباع خرید کوتاه‌مدت'); }
    else if (f.pUp >= 58 && a.trend !== 'نزولی') { verdict = 'خرید پله‌ای منطقیه'; why.push('روند ' + a.trend + ' و احتمال صعود ' + fa(f.pUp) + '٪'); }
    else if (f.pUp <= 42) { verdict = 'فعلاً صبر بهتره'; why.push('احتمال صعود فقط ' + fa(f.pUp) + '٪ برآورد می‌شه'); }
    else { verdict = 'خنثی‌ام؛ خرید پله‌ای کوچک یا صبر هر دو قابل دفاعه'; why.push('سیگنال‌ها هم‌جهت نیستن'); }
    return '🎯 ' + ASSETS[id].fa + ' الان ' + priceFa(id, data.live[id].price) + '<br>' +
      '<b>' + verdict + '.</b> ' + why.join('؛ ') + '.<br>' +
      'حمایت ' + fa(f.support) + ' · مقاومت ' + fa(f.resistance) + ' · بازه ' + horizonFa(f.horizon) +
      ': ' + fa(f.lo80) + ' تا ' + fa(f.hi80) + ' ' + ASSETS[id].unit +
      '<br>اگه می‌خری، یکجا نخر؛ ۳ پله و حد ضرر زیر حمایت.' + DISCLAIMER;
  }

  function answerWhy(data, id) {
    var a = assetAnalysis(data, id);
    if (!a) return 'داده کافی ندارم.';
    var s = '🧭 ' + ASSETS[id].fa + ': روند ' + a.trend + ' · هفته ' + faPct(a.c7) +
      ' · ماه ' + faPct(a.c30) + ' · RSI ' + fa(a.rsi);
    if (data.derived.driver && (id === 'geram18' || id === 'sekee' || id === 'dollar'))
      s += '<br>' + data.derived.driver;
    if (id === 'btc' || id === 'eth') {
      if (data.fng) s += '<br>ترس و طمع کریپتو: <b>' + fa(data.fng.value) + '</b> (' +
        esc(data.fng.label) + ')؛ ' +
        (data.fng.value < 25 ? 'ترس شدید معمولاً یعنی فروش هیجانی و گاهی فرصت خلاف جهت.'
          : data.fng.value > 75 ? 'طمع شدید یعنی احتیاط بیشتر.'
          : 'حال‌وهوای بازار نه خیلی ترسیده‌ست نه خیلی حریص.');
      var corr = correlation(data.series.btc || [], data.series.eth || []);
      if (corr != null) s += '<br>همبستگی بیت‌کوین و اتریوم ' + fa(corr, 2) + ' هست.';
    }
    if (data.derived.tetherPremiumPct != null && (id === 'tether' || id === 'dollar'))
      s += '<br>پرمیوم تتر ' + faPct(data.derived.tetherPremiumPct, 2) + '؛ ' +
        (data.derived.tetherPremiumPct > 1 ? 'یعنی تقاضای پناهگاه تتری بالاست.'
          : data.derived.tetherPremiumPct < -1 ? 'یعنی خروج از ریل کریپتو دیده می‌شه.'
          : 'یعنی تتر و دلار تقریباً یه قیمت دارن.');
    return s + '<br><small>یه خبر سیاسی می‌تونه همه‌چی رو یه‌شبه عوض کنه.</small>';
  }

  function answerHistory(data, id) {
    var a = assetAnalysis(data, id), v = data.series[id];
    if (!a) return 'تاریخچه کافی ندارم.';
    return '🗂️ تاریخچه ' + ASSETS[id].fa + ' · الان ' + priceFa(id, v[v.length - 1]) + '<br>' +
      'هفته قبل ' + fa(v[v.length - 8]) + ' (' + faPct(a.c7) + ') · ماه قبل ' +
      fa(v[v.length - 31]) + ' (' + faPct(a.c30) + ')' +
      (v.length > 366 ? '<br>یک سال قبل ' + fa(v[v.length - 366]) + ' (' + faPct(a.c365) + ')' : '') +
      '<br><small>بیشترین افت سال اخیر ' + faPct(a.dd) + ' · سقف ۳۰ روزه ' + fa(a.res) +
      ' · کف ' + fa(a.sup) + '</small>';
  }

  function marketMood(data) {
    var d = assetAnalysis(data, 'dollar'), g = assetAnalysis(data, 'geram18');
    if (!d && !g) return '';
    var score = ((d ? d.c30 : 0) + (g ? g.c30 : 0)) / ((d ? 1 : 0) + (g ? 1 : 0));
    return score > 3 ? '📈 حال‌وهوای بازار: صعودی'
      : score < -3 ? '📉 حال‌وهوای بازار: نزولی' : '➖ حال‌وهوای بازار: خنثی';
  }
  function answerOverview(data) {
    var ids = ['dollar', 'tether', 'geram18', 'sekee', 'ons', 'btc', 'eth'];
    var mood = marketMood(data);
    var s = (mood ? '<b>' + mood + '</b><br>' : '') + answerPrice(data, ids);
    if (data.fng) s += '<br>😨 ترس و طمع: <b>' + fa(data.fng.value) + '</b> (' + esc(data.fng.label) + ')';
    var f = data.series.dollar ? forecast(data.series.dollar, 30) : null;
    if (f) s += '<br>🔮 دلار ماه آینده: میانی <b>' + fa(f.median) + '</b> · بازه ' +
      fa(f.lo80) + ' تا ' + fa(f.hi80) + ' · صعود ' + fa(f.pUp) + '٪';
    return s + DISCLAIMER;
  }
  /* کارت خلاصه فشرده برای باز شدن چت */
  function summaryCard(data) {
    var pick = ['dollar', 'geram18', 'btc'].filter(function (id) { return data.live[id]; });
    if (!pick.length) return '';
    var mood = marketMood(data);
    var s = '<b>خلاصه بازار</b>' + (mood ? ' · ' + mood.replace(/^\S+ /, '') : '') + '<br>' +
      pick.map(function (id) {
        var L = data.live[id];
        return ASSETS[id].fa + ' ' + priceFa(id, L.price) +
          (L.change != null ? ' ' + faPct(L.change, 2) : '');
      }).join('<br>');
    if (data.derived.coinBubblePct != null && data.derived.coinBubblePct > 10)
      s += '<br>⚠️ حباب سکه ' + fa(data.derived.coinBubblePct, 1) + '٪ بالاست';
    s += plainExplain(data, 'price', 'dollar', {});
    return s;
  }

  /* توضیح عامیانه زیر هر جواب: غیرحرفه‌ای هم بفهمد چه خبر است */
  function plainExplain(data, intent, main, ctx) {
    var name = ASSETS[main] ? ASSETS[main].fa : 'بازار';
    var a = assetAnalysis(data, main);
    var t = '';
    if (intent === 'price' || intent === 'default') {
      var mood = marketMood(data);
      t = mood.indexOf('صعودی') >= 0
        ? 'بازار رو به بالاست؛ اگه می‌خری پله‌ای بخر، نه یکجا و با عجله.'
        : mood.indexOf('نزولی') >= 0
        ? 'بازار رو به پایینه؛ برای خرید عجله نکن، شاید ارزون‌تر هم بشه.'
        : 'بازار فعلاً آرومه و جهت مشخصی نداره؛ عجله‌ای برای خرید یکجا نیست.';
    } else if (intent === 'forecast' && data.series[main]) {
      var f = forecast(data.series[main], ctx.horizon || 30);
      t = 'محتمل‌ترین حالت ' + name + ' حدود ' + fa(f.median) + ' ' + ASSETS[main].unit +
        'ه، ولی می‌تونه بین ' + fa(f.lo80) + ' تا ' + fa(f.hi80) +
        ' بچرخه. قطعی نیست، فقط برآورده.';
    } else if (intent === 'compare') {
      t = 'اونی که بازدهش بیشتره معمولاً بالا و پایینش هم بیشتره؛ ' +
        'اگه دلت آروم‌تر می‌خواد، کم‌نوسان‌تر رو انتخاب کن یا هر دو رو قاطی کن.';
    } else if (intent === 'advice' || intent === 'portfolio') {
      t = 'همه پولت رو یه جا نذار؛ پخشش کن و پله‌ای بخر تا اگه بازار برگشت، کمتر ضرر کنی.';
    } else if (intent === 'buysell') {
      t = 'حمایت یعنی کفی که قیمت معمولاً ازش برمی‌گرده و مقاومت سقفیه که رد کردنش سخته؛ ' +
        'نزدیک سقف، خرید پرریسک‌تره.';
    } else if (intent === 'bubble') {
      var b = data.derived.coinBubblePct;
      t = b != null && b > 10
        ? 'حباب یعنی سکه گرون‌تر از طلای داخلشه؛ الان خریدش یعنی پول اضافه برای هیجان می‌دی.'
        : 'حباب یعنی سکه چقدر گرون‌تر از طلای داخلشه؛ الان این اضافه‌قیمت کمه و سکه قیمت عجیبی نداره.';
    } else if (intent === 'why' && a) {
      t = a.trend === 'صعودی' ? name + ' داره می‌ره بالا؛ ولی بالا رفتن همیشگی نیست، با احتیاط بخر.'
        : a.trend === 'نزولی' ? name + ' داره میاد پایین؛ صبر کردن فعلاً امن‌تره.'
        : name + ' فعلاً نه بالا می‌ره نه پایین؛ منتظر جهت مشخص موندن منطقیه.';
    } else if (intent === 'history' && a) {
      t = 'یعنی نسبت به ماه قبل ' + (a.c30 >= 0 ? 'گرون‌تر' : 'ارزون‌تر') +
        ' شده؛ گذشته رو ببین ولی فقط با گذشته تصمیم نگیر.';
    } else if (intent === 'risk' && a) {
      t = 'نوسان یعنی قیمت چقدر بالا و پایین می‌پره؛ هرچی بیشتر، سود و ضرر هر دو تندترن.';
    } else if (intent === 'convert') {
      t = 'با قیمت همین الان حساب کردم؛ موقع خرید، قیمت لحظه‌ای رو دوباره چک کن.';
    }
    return t ? '<br><small>💬 یعنی چی؟ ' + t + '</small>' : '';
  }

  /* ---------- مغز گفتگو: نیت + زمینه + فالوآپ ---------- */
  function createBrain() {
    var ctx = { assets: [], horizon: null, amount: null, risk: null,
      intent: null, pendingAdvice: false, lastAnswer: '' };
    function ruleIntent(s, assets) {
      if (/هوا|بارون|باران می|جوک|فوتبال|غذا|ترجمه|بورس|شاخص|ماشین|خودرو|زمین|آپارتمان/.test(s) && !assets.length) return 'unknown';
      if (/^(سلام|درود|هی|خوبی|چطوری)( |$)/.test(s)) return 'greeting';
      if (/مرسی|ممنون|دمت گرم|عالی بود|آفرین/.test(s)) return 'thanks';
      if (/^نه\b|اشتباه|منظورم/.test(s)) return 'correction';
      if (/^(آره|بله|دقیقا|درسته|همین)/.test(s)) return 'confirm';
      if (/حباب|ارزش ذاتی|پرمیوم|اسپرد/.test(s)) return 'bubble';
      if (/چرا|علت|دلیل|محرک/.test(s)) return 'why';
      if (/ماه قبل|هفته قبل|سال قبل|پارسال|تاریخچه|نسبت به قبل|سقف و کف/.test(s)) return 'history';
      if (/سرمایه|مشاوره|مشاور|پول دارم|پولم|چی بخرم|کجا بزارم|کجا بذارم|چیکار کنم|سود کنم|ضرر نکن|وام بگیرم|خونه بخرم|خانه بخرم/.test(s)) return 'advice';
      if (/ریسک|نوسان|حد ضرر|حمایت|مقاومت|ضرر کنم|بدترین/.test(s) && !findAmount(s)) return 'risk';
      if (/سبد|درصد بندی|تنوع|تقسیم کنم/.test(s)) return 'portfolio';
      if (/چند دلار|چند گرم|چند سکه|چند تتر|چند بیت|چند اتریوم|چند یورو|چند مثقال|تبدیل/.test(s)) return 'convert';
      if (/بخرم|بفروشم|وقت خرید|صبر کنم|نگه دارم|خارج بشم|ورود/.test(s)) return 'buysell';
      if (assets.length >= 2 || /مقایسه|کدام بهتر|کدوم بهتر/.test(s)) return 'compare';
      if (/پیش بینی|پیشبینی|آینده|اینده|بالا میره|پایین میاد|گرون می شود|گرون میشه|ارزون|سناریو|هدف قیمتی|به کجا میرسه|چقدر می شود|میریزه|می ره بالا|میره بالا|صعودیه|نزولیه/.test(s)) return 'forecast';
      if (/قیمت|چند است|چقدر است|چن شده|چن تومن|چقد شده|چنده|چقدره|نرخ|وضعیت|بازار/.test(s)) return 'price';
      if (/پس|بعدش|ادامه|بیشتر توضیح|یعنی چی|مثال|خلاصه/.test(s)) return 'followup';
      return null;
    }
    function ask(data, q) {
      var s = norm(q);
      var assets = findAssets(s);
      var horizon = findHorizon(s);
      var amount = findAmount(s);
      var risk = findRisk(s);
      if (assets.length) ctx.assets = assets;
      var intent = ruleIntent(s, assets);
      var adviceLike = intent === 'advice' || intent === 'portfolio' ||
        intent === 'convert' || ctx.pendingAdvice ||
        (amount && /دارم|سرمایه|پول/.test(s));
      if (amount && adviceLike) {
        /* سؤال مشاوره تازه: افق و ریسک قبلی بی‌صدا به ارث نمی‌رسد */
        if (!ctx.pendingAdvice && intent !== 'convert') {
          ctx.horizon = horizon || 180;
          ctx.risk = risk || 'mid';
        } else {
          if (horizon) ctx.horizon = horizon;
          if (risk) ctx.risk = risk;
        }
        ctx.amount = amount;
      } else {
        if (horizon) ctx.horizon = horizon;
        if (risk) ctx.risk = risk;
      }
      /* مشاوره تازه بدون مبلغ: مبلغ قبلی را دوباره استفاده نکن */
      if ((intent === 'advice' || intent === 'portfolio') && !amount &&
          !ctx.pendingAdvice && !/ریسکم|افقم/.test(s) &&
          (/چیکار کنم|کجا بزارم|کجا بذارم|سود کنم|سرمایه|مشاور/.test(s) || (!horizon && !risk)))
        ctx.amount = null;
      var sem = semPredict(q);
      if (!intent && sem && sem.prob >= 0.34 && sem.margin >= 0.08) intent = sem.label;
      if (ctx.pendingAdvice && (amount || horizon || risk)) intent = 'advice';
      if ((ctx.intent === 'advice' || ctx.intent === 'portfolio') &&
          (amount || horizon || risk) && !assets.length) intent = 'advice';
      if (!intent) intent = ctx.assets.length ? 'followup' : 'unknown';
      if (intent === 'followup' && ctx.intent && ctx.intent !== 'followup')
        intent = ctx.intent === 'price' && horizon ? 'forecast' : ctx.intent;
      if (intent === 'correction') {
        intent = ctx.intent && ctx.intent !== 'correction' ? ctx.intent
          : (horizon ? 'forecast' : 'price');
      }
      if (intent === 'confirm') intent = ctx.intent || 'price';
      var main = ctx.assets[0] || 'dollar';
      var out;
      switch (intent) {
        case 'greeting':
          out = 'سلام 👋 من <b>مشاور بازارتم</b>؛ چی رو بررسی کنیم؟';
          break;
        case 'thanks': out = 'خواهش می‌کنم 🌿 باز هم سؤال داشتی بپرس.'; break;
        case 'unknown':
          out = /بورس|شاخص|ماشین|خودرو|زمین|آپارتمان/.test(s)
            ? 'برای بورس، ماشین و مسکن داده ندارم و عدد ساختگی نمی‌سازم. بازارهای من: دلار، طلا، سکه، تتر، بیت‌کوین و اتریوم.'
            : 'دقیق نفهمیدم منظورت چیه 🤔 مثلاً بپرس: «دلار ماه آینده چقدر می‌شه؟»، «طلا بهتره یا سکه؟» یا «۲۰۰ میلیون دارم چیکار کنم؟»';
          break;
        case 'price':
          out = assets.length || /بازار|وضعیت/.test(s)
            ? (assets.length ? answerPrice(data, assets) : answerOverview(data))
            : answerPrice(data, [main]);
          break;
        case 'forecast': out = answerForecast(data, main, ctx.horizon || 30); break;
        case 'compare': {
          if (ctx.assets.length >= 3) {
            var ranked = ctx.assets.filter(function (id) { return data.series[id]; })
              .map(function (id) { var f = forecast(data.series[id], ctx.horizon || 90);
                return { id: id, f: f, exp: f.median / f.price - 1 }; })
              .sort(function (x, y) { return y.exp - x.exp; });
            out = '⚖️ رتبه‌بندی آماری (افق ' + horizonFa(ctx.horizon || 90) + '):<br>' +
              ranked.map(function (r, i) {
                return fa(i + 1) + ') ' + ASSETS[r.id].fa + ': بازده میانی ' +
                  faPct(r.exp * 100) + ' · احتمال صعود ' + fa(r.f.pUp) +
                  '٪ · نوسان روزانه ' + fa(r.f.volDaily, 2) + '٪';
              }).join('<br>') +
              '<br>بازده بیشتر یعنی نوسان بیشتر؛ برای سبد، ترکیب چندتاشون از تک‌دارایی امن‌تره.' + DISCLAIMER;
          } else {
            var pair = ctx.assets.length >= 2 ? ctx.assets.slice(0, 2) : [main, main === 'geram18' ? 'sekee' : 'geram18'];
            out = answerCompare(data, pair[0], pair[1], ctx.horizon || 90);
          }
          break;
        }
        case 'advice': case 'portfolio':
          out = answerAdvice(data, ctx);
          if (/وام/.test(s))
            out = '⚠️ اول این: با وام و پول قرضی وارد بازار پرنوسان نشو؛ بهره وام قطعی است ولی سود بازار نه.<br>' + out;
          if (/خونه|خانه/.test(s))
            out = 'داده قیمت مسکن ندارم، پس درباره خود خانه عدد نمی‌سازم؛ برای پولی که برای خرید خانه کنار گذاشتی این سبد کم‌ریسک‌تر است:<br>' + out;
          ctx.pendingAdvice = !ctx.amount;
          break;
        case 'buysell': out = answerBuySell(data, main, ctx.horizon || 30); break;
        case 'bubble': {
          var parts = [];
          if (/اسپرد/.test(s)) {
            var dl = data.live.dollar;
            var diffs = dl ? (dl.checks || []).map(function (c) { return Math.abs(c.diffPct); }) : [];
            parts.push('اسپرد خرید و فروش صرافی را منبع‌هایم نمی‌دهند، پس عدد نمی‌سازم.' +
              (diffs.length ? ' اختلاف قیمت بین منبع‌ها الان حداکثر ' +
                fa(Math.max.apply(null, diffs), 2) + '٪ است.' : ''));
          }
          if (data.derived.coinBubblePct != null)
            parts.push('🫧 حباب سکه امامی: <b>' + fa(data.derived.coinBubblePct, 1) + '٪</b>' +
              (data.derived.coinIntrinsic ? ' · ارزش ذاتی حدود ' + fa(data.derived.coinIntrinsic) + ' تومان' : '') +
              '<br>' + (data.derived.coinBubblePct > 10
                ? 'بالای ۱۰٪ یعنی مردم هیجانی خریدن؛ الان گرم ۱۸ امن‌تر از سکه‌ست.'
                : 'زیر ۱۰٪ یعنی اضافه‌قیمت سکه کمه و عجیب نیست.'));
          if (data.derived.geramPremiumPct != null)
            parts.push('گرم ۱۸ نسبت به ارزش ذاتی انس و دلار: <b>' + faPct(data.derived.geramPremiumPct, 2) + '</b>');
          if (data.derived.tetherPremiumPct != null)
            parts.push('پرمیوم تتر نسبت به دلار: <b>' + faPct(data.derived.tetherPremiumPct, 2) + '</b>');
          out = parts.length ? parts.join('<br>') : 'داده حباب الان کامل نیست.';
          break;
        }
        case 'why': out = answerWhy(data, main); break;
        case 'history': out = answerHistory(data, main); break;
        case 'risk': {
          var a = assetAnalysis(data, main);
          out = a ? '⚠️ ریسک ' + ASSETS[main].fa + ': نوسان روزانه ' + fa(a.vol, 2) +
            '٪ · بیشترین افت یک‌سال اخیر ' + faPct(a.dd) + ' · RSI ' + fa(a.rsi) +
            '<br>حمایت ' + fa(a.sup) + ' · مقاومت ' + fa(a.res) +
            '<br>قاعده ساده: در هر معامله بیشتر از ۲٪ کل سرمایه‌ات رو در معرض ضرر نزار و حد ضرر رو قبل از خرید مشخص کن.' + DISCLAIMER
            : 'داده ریسک کامل نیست.';
          break;
        }
        case 'convert': {
          if (!ctx.amount) { out = 'مبلغ رو بگو؛ مثلاً «۱۰۰ میلیون چند گرم طلا می‌شه؟»'; break; }
          var target = ctx.assets[0] || 'dollar';
          var tomanPrice = data.live[target]
            ? (ASSETS[target].unit === 'دلار' && data.live.dollar
              ? data.live[target].price * data.live.dollar.price
              : data.live[target].price) : null;
          out = tomanPrice
            ? fa(ctx.amount) + ' تومان ≈ <b>' + fa(ctx.amount / tomanPrice,
                ctx.amount / tomanPrice < 10 ? 4 : 1) + ' ' +
              (target === 'geram18' ? 'گرم طلای ۱۸' : ASSETS[target].fa) + '</b> با قیمت الان.'
            : 'قیمت زنده مقصد در دسترس نیست.';
          break;
        }
        default: out = answerOverview(data);
      }
      /* زیر هر جواب واقعی، توضیح عامیانه؛ نه برای سلام و سؤالِ پرسیدن مبلغ */
      if (['price', 'forecast', 'compare', 'advice', 'portfolio', 'buysell',
           'bubble', 'why', 'history', 'risk', 'convert'].indexOf(intent) >= 0 &&
          !/چقدر پول|داده.*ندارم|کافی ندارم|در دسترس نیست|کامل نیست/.test(out))
        out += plainExplain(data, intent, main, ctx);
      if (intent !== 'greeting' && intent !== 'thanks' && intent !== 'unknown')
        ctx.intent = intent;
      if (out === ctx.lastAnswer && intent === 'forecast')
        out += '<br><small>برآورد نسبت به سؤال قبلی عوض نشده، چون داده تازه‌ای نیامده.</small>';
      ctx.lastAnswer = out;
      return out;
    }
    return { ask: ask, ctx: ctx };
  }

  /* ---------- رابط چت ---------- */
  var CHIPS = ['بازار الان چطوره؟', 'دلار ماه آینده چقدر می‌شه؟', 'طلا بهتره یا سکه؟',
    '۲۰۰ میلیون دارم چیکار کنم؟', 'بیت‌کوین یک سال آینده؟', 'حباب سکه چقدره؟'];
  function initUI() {
    var fab = document.getElementById('marketFab');
    var ov = document.getElementById('marketOverlay');
    if (!fab || !ov) return;
    var msgs = document.getElementById('mkMsgs');
    var chips = document.getElementById('mkChips');
    var form = document.getElementById('mkForm');
    var input = document.getElementById('mkInput');
    var brain = createBrain();
    var dataPromise = null, greeted = false;
    function robotIcon(el) {
      if (global.UI && UI.icon) el.innerHTML = UI.icon('robot');
    }
    ov.querySelectorAll('[data-ic]').forEach(robotIcon);
    robotIcon(fab.querySelector('.fab-ic'));
    function addMsg(html, me) {
      var row = document.createElement('div');
      row.className = 'as-row' + (me ? ' me' : '');
      if (!me) {
        var mini = document.createElement('div');
        mini.className = 'as-mini mk-mini'; robotIcon(mini); row.appendChild(mini);
      }
      var bubble = document.createElement('div');
      bubble.className = 'as-msg ' + (me ? 'me mk-me' : 'bot mk-bot');
      bubble.innerHTML = html;
      row.appendChild(bubble);
      msgs.appendChild(row);
      msgs.scrollTop = msgs.scrollHeight;
      return row;
    }
    function typing() {
      var row = addMsg('<span class="as-typing"><i></i><i></i><i></i></span>', false);
      return row;
    }
    function ensureData() {
      if (!dataPromise) dataPromise = loadData(false);
      return dataPromise;
    }
    function send(q) {
      q = String(q || '').trim();
      if (!q) return;
      addMsg(esc(q), true);
      input.value = '';
      var t = typing();
      ensureData().then(function (data) {
        t.remove();
        addMsg(brain.ask(data, q), false);
      }).catch(function () {
        t.remove();
        addMsg('داده بازار الان نیامد؛ اینترنت رو چک کن و دوباره بپرس. عدد ساختگی هم نمی‌سازم.', false);
      });
    }
    chips.innerHTML = CHIPS.map(function (c) {
      return '<button type="button" class="as-chip mk-chip">' + esc(c) + '</button>';
    }).join('');
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('.mk-chip');
      if (b) send(b.textContent);
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    function open() {
      ov.hidden = false;
      requestAnimationFrame(function () { ov.classList.add('show'); });
      document.body.classList.add('chat-open');
      if (!greeted) {
        greeted = true;
        addMsg('سلام 👋 من <b>مشاور بازارتم</b>؛ قیمت زنده، پیش‌بینی و سبد سرمایه‌گذاری. چی رو بررسی کنیم؟', false);
        ensureData().then(function (data) {
          var card = summaryCard(data);
          if (card) addMsg(card, false);
        }).catch(function () {});
      }
      /* فوکوس خودکار نیست: کیبورد گوشی با باز شدن چت بالا نمی‌آید */
    }
    function close() {
      ov.classList.remove('show');
      document.body.classList.remove('chat-open');
      setTimeout(function () { ov.hidden = true; }, 220);
      fab.focus();
    }
    fab.addEventListener('click', open);
    document.getElementById('mkClose').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !ov.hidden) close();
    });
    document.getElementById('mkClear').addEventListener('click', function () {
      msgs.innerHTML = ''; brain = createBrain(); greeted = false; open();
    });
  }

  var api = { norm: norm, findAssets: findAssets, findHorizon: findHorizon,
    findAmount: findAmount, findRisk: findRisk, semPredict: semPredict,
    forecast: forecast, backtest: backtest, correlation: correlation,
    createBrain: createBrain, buildData: buildData, loadData: loadData, initUI: initUI,
    summaryCard: summaryCard, marketMood: marketMood };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MKT = api;
  if (typeof document !== 'undefined' && document.getElementById('marketFab')) initUI();
})(typeof window !== 'undefined' ? window : globalThis);
