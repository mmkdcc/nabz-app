/* تست ایجنت بازار: فهم فارسی، فالوآپ، پیش‌بینی، مشاوره و سازگاری داده */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');

/* مدل معنایی و تاریخچه را مثل مرورگر بارگذاری کن */
global.window = global;
eval(fs.readFileSync(path.join(root, 'assets/market-model.js'), 'utf8'));
eval(fs.readFileSync(path.join(root, 'assets/market-history.js'), 'utf8'));
const MKT = require(path.join(root, 'assets/market.js'));

let passed = 0;
function ok(cond, name) { assert.ok(cond, name); passed++; }

/* داده ساختگیِ تست با قالب واقعی منبع‌ها (عدد زنده نیست، فقط برای تست منطق) */
function fixture() {
  const hist = global.MKT_HISTORY.series;
  const last = id => hist[id].v[hist[id].v.length - 1];
  const btc = [], eth = [];
  for (let i = 0; i < 300; i++) {
    btc.push([1700000000 + i * 86400, 0, 0, 0, 40000 * Math.pow(1.001, i), 1]);
    eth.push([1700000000 + i * 86400, 0, 0, 0, 2000 * Math.pow(1.0012, i), 1]);
  }
  return MKT.buildData({
    tgju: { ok: false, e: 'cors' },
    nerkh: { ok: true, v: { date: '1405/10/09', time: '13:24',
      rates: { dollar: last('dollar'), euro: last('euro'), gold: last('geram18'),
        coin: last('sekee'), tether: last('tether'), mesghal: last('mesghal') },
      change: { dollar: 0.8, gold: 0.2, coin: 0.6, tether: 0.1 },
      ounce: last('ons') } },
    fiat: { ok: true, v: { usd: { value: last('dollar') * 1.01, date: 1798565411 },
      eur: { value: last('euro'), date: 1798565411 } } },
    gold: { ok: true, v: { '18ayar': { value: last('geram18'), date: 1798599618 },
      sekkeh: { value: last('sekee'), date: 1798599618 },
      usd_xau: { value: String(last('ons')), date: 1798599618 },
      bub_sekkeh: { value: 9000000, date: 1798599618 } } },
    btc: { ok: true, v: btc }, eth: { ok: true, v: eth },
    kraken: { ok: true, v: { result: { XXBTZUSD: { c: ['54000'] }, XETHZUSD: { c: ['2900'] } } } },
    fng: { ok: true, v: { data: [{ value: '18', value_classification: 'Extreme Fear' }] } },
    newsGdelt: { ok: true, v: { articles: [
      { title: 'US announces new sanctions on Iran oil exports', url: 'https://example.com/a',
        domain: 'reuters.com', seendate: new Date(Date.now() - 3600e3).toISOString()
          .replace(/[-:]/g, '').replace(/\.\d{3}/, '') },
      { title: 'Gold rises as safe haven demand grows amid war risk', url: 'https://example.com/b',
        domain: 'bloomberg.com', seendate: new Date(Date.now() - 2 * 3600e3).toISOString()
          .replace(/[-:]/g, '').replace(/\.\d{3}/, '') }
    ] } },
    newsFa: { ok: true, v: { items: [
      { title: 'تشدید تحریم ایران و کاهش صادرات نفت - خبرگزاری مهر',
        link: 'https://example.com/c', author: 'خبرگزاری مهر',
        pubDate: new Date(Date.now() - 3 * 3600e3).toISOString(), description: '' }
    ] } },
    newsCrypto: { ok: true, v: { articles: [
      { title: 'Bitcoin ETF record inflows as buyers return', link: 'https://example.com/d',
        source: 'CoinDesk', pubDate: new Date(Date.now() - 1800e3).toISOString(),
        description: '', credibility: 0.9 }
    ] } },
    newsFx: { ok: true, v: { articles: [
      { title: 'Federal Reserve rate cut hopes lift gold', url: 'https://example.com/e',
        publisher: 'CNBC', publishedAt: new Date(Date.now() - 4 * 3600e3).toISOString(),
        summary: '', sentiment: 'positive' }
    ] } }
  });
}
const data = fixture();

/* موجودیت‌ها */
ok(MKT.findAssets(MKT.norm('قیمت دلار و طلا چنده')).join() === 'dollar,geram18', 'assets dollar+gold');
ok(MKT.findAssets(MKT.norm('سکه بهتره یا طلا')).includes('sekee'), 'coin asset');
ok(MKT.findHorizon(MKT.norm('یک سال آینده')) === 365, 'horizon year');
ok(MKT.findHorizon(MKT.norm('ماه بعد')) === 30, 'horizon month');
ok(MKT.findAmount(MKT.norm('۲۰۰ میلیون دارم')) === 200e6, 'amount fa digits');
ok(MKT.findAmount(MKT.norm('دو میلیارد')) === 2e9, 'amount words');
ok(MKT.findRisk(MKT.norm('ریسک نمیخوام اصل پولم حفظ بشه')) === 'low', 'risk low');

/* مدل معنایی */
for (const [q, label] of [
  ['دلار ماه آینده چقدر میشه', 'forecast'],
  ['حباب سکه چقدره', 'bubble'],
  ['چرا طلا بالا رفت', 'why'],
  ['طلا بهتره یا سکه', 'compare'],
  ['سلام خوبی', 'greeting'],
]) {
  const p = MKT.semPredict(q);
  ok(p && p.label === label, 'semantic ' + q + ' -> ' + (p && p.label));
}

/* داده و چک متقابل */
ok(data.live.dollar && data.live.geram18 && data.live.sekee && data.live.btc, 'live assets');
ok(data.live.dollar.checks.length >= 1, 'cross check dollar');
ok(data.derived.coinBubblePct != null, 'coin bubble derived');
ok(data.derived.tetherPremiumPct != null, 'tether premium');
ok(data.series.dollar.length >= 900, 'long history');
ok(data.errors.includes('TGJU'), 'failed source reported');

/* پیش‌بینی و بک‌تست */
for (const h of [7, 30, 365]) {
  const f = MKT.forecast(data.series.dollar, h);
  ok(f.lo80 < f.median && f.median < f.hi80, 'forecast band ' + h);
  ok(f.pUp >= 8 && f.pUp <= 92, 'forecast prob ' + h);
  ok(f.confidence >= 35 && f.confidence <= 88, 'forecast conf ' + h);
}
const bt = MKT.backtest(data.series.dollar, 30);
ok(bt && bt.samples > 10 && bt.coverage >= 0 && bt.coverage <= 1, 'backtest');
ok(MKT.correlation(data.series.geram18, data.series.dollar) != null, 'correlation');

/* گفتگو و فالوآپ چندمرحله‌ای */
const brain = MKT.createBrain();
let a = brain.ask(data, 'دلار الان چنده؟');
ok(/دلار/.test(a) && /منبع/.test(a), 'price answer with source');
a = brain.ask(data, 'ماه آینده چی؟');
ok(/پیش‌بینی دلار/.test(a) && /ماه آینده/.test(a), 'followup horizon keeps asset');
a = brain.ask(data, 'نه منظورم طلا بود');
ok(/پیش‌بینی گرم ۱۸/.test(a), 'correction switches asset');
a = brain.ask(data, 'یک سال آینده چقدر میشه؟');
ok(/یک سال آینده/.test(a) && /بازه محتمل/.test(a) && /سطح ابطال/.test(a), 'year forecast');
a = brain.ask(data, 'طلا بهتره یا سکه؟');
ok(/مقایسه/.test(a) && /همبستگی/.test(a), 'compare');
a = brain.ask(data, 'حباب سکه چقدره؟');
ok(/حباب سکه/.test(a), 'bubble answer');
a = brain.ask(data, 'چرا بیت کوین ریخت؟');
ok(/ترس و طمع/.test(a), 'why crypto sentiment');
a = brain.ask(data, 'دلار ماه قبل چقدر بود؟');
ok(/تاریخچه دلار/.test(a) && /ماه قبل/.test(a), 'history answer');

/* مشاور مالی: اول سؤال، بعد سبد شخصی */
const brain2 = MKT.createBrain();
a = brain2.ask(data, 'میخوام سرمایه گذاری کنم');
ok(/چقدر پول/.test(a), 'advisor asks amount');
a = brain2.ask(data, '۲۰۰ میلیون دارم، یک سال، ریسک متوسط');
ok(/پیشنهاد سبد/.test(a) && /گرم ۱۸/.test(a) && /پله‌ای/.test(a), 'advisor portfolio');
ok(/نه سود قطعی/.test(a), 'advisor disclaimer');
a = brain2.ask(data, 'اگه ریسکم کم باشه چی؟');
ok(/ریسک کم/.test(a), 'advisor risk followup');

/* خرید/فروش و تبدیل و ناشناخته */
a = MKT.createBrain().ask(data, 'الان سکه بخرم یا صبر کنم؟');
ok(/حمایت/.test(a) && /حد ضرر|پله/.test(a), 'buy sell guidance');
a = MKT.createBrain().ask(data, '۱۰۰ میلیون چند گرم طلا میشه؟');
ok(/گرم طلای ۱۸/.test(a), 'convert');
a = MKT.createBrain().ask(data, 'هوا چطوره؟');
ok(/نفهمیدم|مثلاً بپرس/.test(a), 'unknown clarifies');

/* جای دکمه زرد: دقیقاً بالای ربات آبی */
const css = fs.readFileSync(path.join(root, 'assets/style.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'weather.html'), 'utf8');
ok(/\.market-fab\{bottom:calc\(92px/.test(css), 'yellow fab above blue');
ok(/#ffd94d|#f5b301/.test(css), 'yellow fab color');
ok(html.indexOf('marketFab') > html.indexOf('robotFab'), 'market fab in page');
ok(/market-history\.js\?v=34/.test(html) && /market\.js\?v=34/.test(html), 'lazy load market');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
ok(sw.includes('weather-shell-v34'), 'sw v27');
ok(!sw.includes('market.js'), 'market not precached (light)');


/* رگرسیون: انس TGJU با کاما، مشاوره همراه ریسک، حمایت واقعی */
const d2 = MKT.buildData({ tgju: { ok: true, v: { current: {
  price_dollar_rl: { p: '2,928,000', dp: 0.7 }, ons: { p: '3,549.43', dp: 0.1 } } } },
  nerkh: { ok: false }, fiat: { ok: false }, gold: { ok: false },
  btc: { ok: false }, eth: { ok: false }, kraken: { ok: false }, fng: { ok: false } });
ok(Math.abs(d2.live.ons.price - 3549.43) < 0.01, 'ons comma parse');
a = MKT.createBrain().ask(data, '۲۰۰ میلیون دارم یک سال ریسک متوسط چیکار کنم؟');
ok(/پیشنهاد سبد/.test(a), 'advice with risk word');
a = MKT.createBrain().ask(data, 'دلار یک سال آینده چقدر میشه؟');
ok(!/حمایت نزدیک: —/.test(a), 'support real number');
/* تست فشار v28: ضعف‌هایی که قبل از کاربر پیدا و ریشه‌ای رفع شدند */
const stress = MKT.createBrain();
a = stress.ask(data, 'دلار چن شده؟');
ok(/دلار:/.test(a) && !/بیت‌کوین:/.test(a), 'colloquial price only asked asset');
a = stress.ask(data, 'بیت کویین چنده');
ok(/بیت‌کوین:/.test(a), 'typo bitcoin recognized');
a = stress.ask(data, 'یه سال دیگه؟');
ok(/یک سال آینده/.test(a), 'horizon ye sal dige');
a = MKT.createBrain().ask(data, '۲۰۰ ملیون دارم یک سال');
ok(/۲۰۰٬۰۰۰٬۰۰۰/.test(a) && /یک سال آینده/.test(a), 'typo melion amount');
const leak = MKT.createBrain();
leak.ask(data, 'پنجاه میلیون دارم شش ماه ریسک کم');
a = leak.ask(data, 'یک میلیارد دارم');
ok(/ریسک متوسط/.test(a) && !/ریسک کم/.test(a), 'fresh advice no risk leak');
a = leak.ask(data, 'پولمو کجا بزارم که ضرر نکنم؟');
ok(/چقدر پول/.test(a), 'fresh advice asks amount, no reuse');
a = MKT.createBrain().ask(data, 'برای خرید خونه یک سال دیگه پول لازم دارم ۳۰۰ میلیون');
ok(/ریسک کم/.test(a) && /یک سال آینده/.test(a) && !/بیت‌کوین:/.test(a), 'house goal low risk no btc');
a = MKT.createBrain().ask(data, 'وام بگیرم طلا بخرم؟');
ok(/وام/.test(a) && /بهره وام قطعی/.test(a), 'loan warning');
a = MKT.createBrain().ask(data, 'طلا و دلار و بیت کوین کدوم بهتره؟');
ok(/رتبه‌بندی/.test(a) && /گرم ۱۸/.test(a) && /بیت‌کوین/.test(a), 'compare three assets');
a = MKT.createBrain().ask(data, '۲۰۰ میلیون چند بیت کوین میشه؟');
ok(/۰\.۰/.test(a) && !/۳٬۷۰۸/.test(a), 'convert btc in toman');
a = MKT.createBrain().ask(data, 'قیمت ماشین چنده؟');
ok(/داده ندارم/.test(a), 'offtopic car honest');
a = MKT.createBrain().ask(data, 'بورس چطوره؟');
ok(/داده ندارم/.test(a), 'offtopic bourse honest');
a = MKT.createBrain().ask(data, 'اسپرد دلار چقدره؟');
ok(/عدد نمی‌سازم/.test(a), 'spread honest no fake');
a = MKT.createBrain().ask(data, 'خوبی؟');
ok(/مشاور بازارتم/.test(a), 'greeting khubi');
/* سبد کوتاه‌مدت جمع درصدها ۱۰۰ است */
a = MKT.createBrain().ask(data, '۲۰۰ میلیون دارم یک هفته ریسک کم');
const pcts = [...a.matchAll(/<b>([۰-۹]+)٪<\/b>/g)].map(m =>
  parseInt(m[1].replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)), 10));
ok(pcts.reduce((x, y) => x + y, 0) >= 99 && pcts.reduce((x, y) => x + y, 0) <= 101,
  'alloc sums to 100: ' + pcts.join('+'));
/* قطع همه منبع‌ها: پیش‌بینی با برچسب داده تاریخی، نه «الان» */
const down = MKT.buildData({ tgju: { ok: false }, nerkh: { ok: false },
  fiat: { ok: false }, gold: { ok: false }, btc: { ok: false },
  eth: { ok: false }, kraken: { ok: false }, fng: { ok: false } });
a = MKT.createBrain().ask(down, 'دلار ماه آینده؟');
ok(/آخرین قیمت تاریخی/.test(a), 'stale forecast labeled');
a = MKT.createBrain().ask(down, '۲۰۰ میلیون دارم یک سال ریسک متوسط');
ok(/داده زنده کامل نیامد/.test(a), 'advice warns missing live data');
/* بازه پیش‌بینی هرگز صفر یا وارونه نیست */
for (const id of ['dollar', 'geram18', 'sekee', 'tether', 'btc', 'eth'])
  for (const h of [1, 7, 30, 90, 180, 365]) {
    const f = MKT.forecast(data.series[id], h);
    ok(f.lo80 < f.median && f.median < f.hi80 && f.confidence <= 85,
      'sane band ' + id + ' ' + h);
  }
ok(MKT.correlation(data.series.geram18, data.series.dollar) > 0.5,
  'weekly correlation gold-dollar sane');
a = MKT.createBrain().ask(data, 'تتر بهتره یا دلار؟');
ok(/دلار دیجیتال/.test(a), 'tether-dollar same underlying');
/* خلوتی متن‌ها و باگ «م» رنگی + کارت خلاصه و حال‌وهوای بازار (v29) */
{
  const fs = require('fs');
  const src = fs.readFileSync(__dirname + '/../assets/market.js', 'utf8');
  ok(!/<b>مشاور بازار<\/b>م/.test(src) && /<b>مشاور بازارتم<\/b>/.test(src),
    'trailing م inside bold welcome');
  const plain = h => h.replace(/<[^>]+>/g, '');
  a = MKT.createBrain().ask(data, 'بازار الان چطوره؟');
  ok(/حال‌وهوای بازار/.test(a), 'overview mood line');
  ok(plain(a).length < 1150, 'overview decluttered: ' + plain(a).length);
  a = MKT.createBrain().ask(data, 'دلار ماه آینده چقدر می‌شه؟');
  ok(plain(a).length < 820, 'forecast decluttered: ' + plain(a).length);
  a = MKT.createBrain().ask(data, '۲۰۰ میلیون دارم یک سال ریسک متوسط');
  ok(plain(a).length < 1050, 'advice decluttered: ' + plain(a).length);
  const card = MKT.summaryCard(data);
  ok(/خلاصه بازار/.test(card) && /دلار/.test(card) && plain(card).length < 620,
    'summary card compact');
  ok(MKT.summaryCard(down) === '', 'summary card empty without live data');
}
/* توضیح عامیانه «یعنی چی؟» زیر هر جواب + کیبورد با باز شدن چت بالا نمی‌آید (v30) */
{
  for (const q of ['بازار الان چطوره؟', 'دلار ماه آینده چقدر می‌شه؟',
      'طلا بهتره یا سکه؟', '۲۰۰ میلیون دارم یک سال ریسک متوسط',
      'حباب سکه چقدره؟', 'الان سکه بخرم یا صبر کنم؟', 'چرا طلا بالا رفت؟',
      'دلار ماه قبل چقدر بود؟', '۱۰۰ میلیون چند گرم طلا میشه؟']) {
    a = MKT.createBrain().ask(data, q);
    ok(/یعنی چی؟/.test(a), 'plain explain: ' + q);
  }
  a = MKT.createBrain().ask(data, 'سلام');
  ok(!/یعنی چی؟/.test(a), 'no plain explain on greeting');
  a = MKT.createBrain().ask(data, 'میخوام سرمایه گذاری کنم');
  ok(!/یعنی چی؟/.test(a), 'no plain explain when asking amount');
  ok(/یعنی چی؟/.test(MKT.summaryCard(data)), 'summary card plain explain');
  const msrc = fs.readFileSync(path.join(root, 'assets/market.js'), 'utf8');
  ok(!/input\.focus\(\)/.test(msrc), 'market chat no autofocus keyboard');
  ok(!/getElementById\('asInput'\)\.focus/.test(html),
    'weather chat no autofocus keyboard');
}

/* اخبار زنده v31: منبع، زمان، سنتیمنت محدود و اثر واقعی روی پیش‌بینی */
{
  ok(data.news && data.news.items.length >= 4, 'news items extracted');
  ok(data.news.signals.dollar.count >= 2 && data.news.signals.dollar.score > 0,
    'sanctions news positive for dollar');
  ok(data.news.signals.geram18.score > 0, 'gold news positive');
  ok(data.news.signals.btc.score > 0, 'crypto ETF news positive');
  const base = MKT.forecast(data.series.dollar, 30);
  const withNews = MKT.forecastFor(data, 'dollar', 30);
  ok(withNews.median > base.median, 'news moves forecast median');
  ok(Math.abs(withNews.newsAdj) <= 0.025, 'news adjustment capped');
  a = MKT.createBrain().ask(data, 'خبر مهم بازار چیه؟');
  ok(/مهم‌ترین خبرهای اثرگذار/.test(a) && /reuters|مهر/.test(a) && /پیش/.test(a),
    'news answer with source and time');
  ok(/یعنی چی؟/.test(a), 'news plain explain');
  a = MKT.createBrain().ask(data, 'دلار ماه آینده چقدر می‌شه؟');
  ok(/خبر اثرگذار/.test(a) && /اثرش روی دلار مثبته/.test(a),
    'forecast names affecting news');
  const agree = MKT.analyzeNews([
    { title: 'Iran nuclear agreement reached and sanctions lifted',
      source: 'Reuters', ts: new Date().toISOString(), url: 'https://example.com/x' },
    { title: 'Ceasefire agreement lowers Iran risk', source: 'BBC',
      ts: new Date().toISOString(), url: 'https://example.com/y' }
  ]);
  ok(agree.signals.dollar.score < 0, 'agreement news negative for dollar');
  const oldNews = MKT.analyzeNews([
    { title: 'New sanctions on Iran oil exports', source: 'Reuters',
      ts: new Date(Date.now() - 10 * 86400e3).toISOString() }
  ]);
  ok(oldNews.items.length === 0 && oldNews.signals.dollar.count === 0,
    'stale news ignored');
  const dup = MKT.analyzeNews([
    { title: 'New sanctions on Iran oil exports', source: 'Reuters',
      ts: new Date().toISOString() },
    { title: 'New sanctions on Iran oil exports', source: 'Unknown',
      ts: new Date().toISOString() }
  ]);
  ok(dup.items.length === 1, 'duplicate news deduped');
  const rumor = MKT.analyzeNews([
    { title: 'War attack on Iran blockade begins', source: 'Unknown Blog',
      ts: new Date().toISOString() }
  ]);
  ok(rumor.signals.dollar.strength < data.news.signals.dollar.strength,
    'single rumor weaker than corroborated news');
  const noNews = MKT.buildData({ tgju: { ok: false }, nerkh: { ok: false },
    fiat: { ok: false }, gold: { ok: false }, btc: { ok: false },
    eth: { ok: false }, kraken: { ok: false }, fng: { ok: false },
    newsGdelt: { ok: false }, newsFa: { ok: false },
    newsCrypto: { ok: false }, newsFx: { ok: false } });
  a = MKT.createBrain().ask(noNews, 'خبر مهم بازار چیه؟');
  ok(/خبر ساختگی نمی‌سازم/.test(a), 'news failure honest');
  a = MKT.createBrain().ask(noNews, 'دلار ماه آینده چقدر می‌شه؟');
  ok(/خبر تازه اثرگذاری/.test(a) && /فقط از داده قیمت/.test(a),
    'forecast honest without news');
  const msrc2 = fs.readFileSync(path.join(root, 'assets/market.js'), 'utf8');
  ok(/api\.gdeltproject\.org/.test(msrc2) && /api\.rss2json\.com/.test(msrc2) &&
     /cryptocurrency\.cv\/api\/news/.test(msrc2) &&
     /fxtrusts\.com\/api\/v1\/market-news/.test(msrc2),
    'news sources wired');
}


/* v34: تقویت همه‌جانبه ایجنت بازار برای سطح درآمدی */
{
  const f = MKT.forecast(data.series.dollar, 30);
  ok(f.methodWeights && Math.abs(
    f.methodWeights.drift + f.methodWeights.momentum +
    f.methodWeights.meanrev - 1) < 0.001, 'ensemble weights sum to 1');
  ok(f.backtest && f.backtest.mae && f.backtest.mae.naive > 0 &&
     typeof f.backtest.skill === 'number', 'backtest skill vs naive');
  ok(data.live.dollar.quality >= 20 && data.live.dollar.sourceCount >= 2,
     'data quality score');
  ok(/کیفیت داده/.test(MKT.createBrain().ask(data, 'دلار چنده؟')),
     'price shows data quality');
  a = MKT.createBrain().ask(data, 'دلار تا ماه آینده به ۳۰۰ هزار می‌رسه؟');
  ok(/احتمال رسیدن/.test(a) && /٪/.test(a), 'target probability');
  a = MKT.createBrain().ask(data, 'دلار رو ۲۸۰ هزار خریدم الان سودم چقدره؟');
  ok(/تو سودی|تو ضرری/.test(a), 'pnl answer');
  a = MKT.createBrain().ask(data, 'وقتی دلار به ۳۰۰ هزار رسید خبرم کن');
  ok(/هشدار گذاشتم/.test(a) && /سرور ندارد/.test(a), 'alert honest static limit');
  a = MKT.createBrain().ask(data, 'تحلیل ها بر چه اساسه؟');
  ok(/مبنای تحلیل/.test(a) && /بک‌تست/.test(a), 'methodology answer');
  ok(/<svg/.test(MKT.sparkline(data.series.dollar)), 'sparkline svg');
  a = MKT.createBrain().ask(data, 'دلار ماه آینده چقدر می‌شه؟');
  ok(/<svg/.test(a) && /بک‌تست سه‌مدلی/.test(a), 'forecast sparkline+skill');
  /* داده پرت منبع خراب نباید قیمت را خراب کند */
  const outlier = MKT.buildData({
    tgju: { ok: false },
    nerkh: { ok: true, v: { date: '1405/10/09', time: '13:24',
      rates: { dollar: 290000 }, change: {}, ounce: 3500 } },
    fiat: { ok: true, v: { usd: { value: 291000, date: 1798565411 } } },
    gold: { ok: true, v: { '18ayar': { value: 25000000, date: 1 } } },
    btc: { ok: false }, eth: { ok: false }, kraken: { ok: false },
    fng: { ok: false } });
  ok(outlier.live.dollar.price > 280000 && outlier.live.dollar.price < 300000,
     'median robust price');
}

console.log('market tests passed:', passed);
