/* مدل فهم معنایی سبک آب‌وهوای فارسی — طبقه‌بند Naive Bayes آموزش‌دیده
 * روی جمله‌های محاوره‌ای فارسی (داده و اسکریپت آموزش در tools/).
 * ویژگی‌ها: کلمه، جفت‌کلمه و تکه‌های حرفی؛ روی گوشی و بدون سرور اجرا می‌شود.
 * وزن‌ها در assets/semantic-model.js است (تولیدشده با tools/train-semantic.js).
 */
(function (global) {
  'use strict';

  /* نرمال‌سازی هم‌سان با آموزش و اجرا؛ محاوره‌ای‌ها را به شکل معیار می‌برد */
  function norm(q) {
    var s = String(q || '').toLowerCase();
    s = s.replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
         .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
         .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
         .replace(/ؤ/g, 'و').replace(/إ|أ/g, 'ا').replace(/‌/g, ' ')
         .replace(/[؟?!.،,؛;:«»"'()]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/پس فردا/g, 'پس‌فردا').replace(/نیم ساعت/g, 'نیم‌ساعت')
         .replace(/پنج شنبه/g, 'پنجشنبه').replace(/سه شنبه/g, 'سه‌شنبه')
         .replace(/آخر هفته|اخر هفته/g, 'آخرهفته').replace(/نیمه شب/g, 'نیمه‌شب')
         .replace(/بعد از ظهر/g, 'بعدازظهر')
         .replace(/می آید|می آد|میاد/g, 'می‌آید').replace(/می شود|می شه|میشه/g, 'می‌شود')
         .replace(/نمیاد|نمی آید/g, 'نمی‌آید').replace(/نمی شه|نمیشه/g, 'نمی‌شود')
         .replace(/می گم|میگم/g, 'می‌گم').replace(/می خوام|میخوام/g, 'می‌خوام');
    var map = { 'بارون': 'باران', 'بارونی': 'بارانی', 'چیه': 'چیست', 'چطوره': 'چطور است',
      'خوبه': 'خوب است', 'سرده': 'سرد است', 'گرمه': 'گرم است', 'اونجا': 'آنجا',
      'اون': 'آن', 'همون': 'همان', 'دیگه': 'دیگر', 'چقدره': 'چقدر است',
      'چنده': 'چند است', 'کدوم': 'کدام', 'کدومه': 'کدام است', 'منظورته': 'منظورت',
      'تموم': 'تمام', 'واسه': 'برای', 'برا': 'برای', 'الان': 'الآن', 'داره': 'دارد',
      'نداره': 'ندارد', 'بهتره': 'بهتر است', 'شدیده': 'شدید است', 'شرجیه': 'شرجی است',
      'آلودست': 'آلوده است', 'آلوده‌ست': 'آلوده است', 'می‌باره': 'می‌بارد',
      'میباره': 'می‌بارد', 'بباره': 'ببارد', 'می‌وزه': 'می‌وزد', 'میوزه': 'می‌وزد' };
    s = s.split(' ').map(function (w) { return map[w] || w; }).join(' ');
    s = s.replace(/چی بپوشم/g, 'چه بپوشم').replace(/گرم تر/g, 'گرم‌تر')
         .replace(/سرد تر/g, 'سردتر');
    return s;
  }

  /* ویژگی‌ها: کلمه (وزن ۱)، جفت‌کلمه (۱٫۲)، تکه حرفی ۳ تا ۵ (۰٫۴۵) */
  function features(q) {
    var s = norm(q);
    var words = s ? s.split(' ') : [];
    var out = {};
    function add(f, w) { out[f] = (out[f] || 0) + w; }
    words.forEach(function (w, i) {
      add('w:' + w, 1);
      if (i + 1 < words.length) add('b:' + w + ' ' + words[i + 1], 1.2);
      var padded = '^' + w + '$';
      for (var n = 3; n <= 5; n++)
        for (var j = 0; j + n <= padded.length; j++)
          add('c:' + padded.slice(j, j + n), 0.45);
    });
    return out;
  }

  var model = null;
  function setModel(m) { model = m; }
  function getModel() {
    if (model) return model;
    if (global.WXSEM_MODEL) model = global.WXSEM_MODEL;
    return model;
  }

  /* خروجی: {label, prob, margin, ranked:[{label,prob}]} یا null اگر مدل نیست */
  function predict(q) {
    var m = getModel();
    if (!m) return null;
    var feats = features(q);
    var idx = m._idx;
    if (!idx) {
      idx = m._idx = {};
      m.features.forEach(function (f, i) { idx[f] = i; });
      m._w = m.weights.map(function (pairs) {
        var o = {};
        for (var k = 0; k < pairs.length; k += 2) o[pairs[k]] = pairs[k + 1] / 16 - 14;
        return o;
      });
    }
    var present = [];
    Object.keys(feats).forEach(function (f) {
      if (idx[f] != null) present.push([idx[f], feats[f]]);
    });
    if (!present.length) return { label: 'unknown', prob: 0, margin: 0, ranked: [] };
    var scores = m.labels.map(function (_, ci) {
      var sc = m.priors[ci], w = m._w[ci], def = m.defaults[ci];
      present.forEach(function (p) {
        sc += p[1] * (w[p[0]] != null ? w[p[0]] : def);
      });
      return sc;
    });
    var T = m.temperature || 1;
    var mx = Math.max.apply(null, scores);
    var exps = scores.map(function (sc) { return Math.exp((sc - mx) / T); });
    var sum = exps.reduce(function (a, b) { return a + b; }, 0);
    var ranked = m.labels.map(function (label, ci) {
      return { label: label, prob: exps[ci] / sum, score: scores[ci] };
    }).sort(function (a, b) { return b.prob - a.prob; });
    return { label: ranked[0].label, prob: ranked[0].prob,
      margin: ranked[0].prob - (ranked[1] ? ranked[1].prob : 0),
      ranked: ranked.slice(0, 3) };
  }

  var api = { norm: norm, features: features, predict: predict, setModel: setModel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WXSEM = api;
})(typeof window !== 'undefined' ? window : globalThis);
