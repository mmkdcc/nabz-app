/* آموزش مدل معنایی ایجنت بازار: Naive Bayes روی جمله‌های محاوره‌ای فارسی.
 * خروجی: assets/market-model.js — فقط وقتی چت بازار باز شود بارگذاری می‌شود.
 * اجرا: node tools/train-market-semantic.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ASSETS = ['دلار', 'طلا', 'گرم ۱۸', 'سکه', 'تتر', 'بیت کوین', 'اتریوم', 'انس', 'یورو', 'مثقال', 'بازار'];
const HORIZONS = ['فردا', 'هفته آینده', 'ماه آینده', 'یک سال آینده', 'تا آخر سال', 'شش ماه دیگه', 'سه ماه دیگه', 'هفته بعد', 'ماه بعد', 'سال آینده'];
const AMOUNTS = ['صد میلیون', '۵۰۰ میلیون', 'یک میلیارد', '۵۰ میلیون', '۲۰۰ میلیون', 'ده میلیون', '۲ میلیارد'];

const TEMPLATES = {
  price: [
    '{a} الان چنده', 'قیمت {a} چقدره', '{a} چند شده', 'نرخ {a} رو بگو', '{a} امروز چنده',
    'آخرین قیمت {a}', '{a} الان روی چنده', 'قیمت لحظه ای {a}', '{a} چنده داداش',
    'یه نگاه بنداز {a} چنده', 'وضعیت قیمت {a} چطوره', '{a} امروز چند معامله میشه',
    '{a} چن شده', '{a} چقد شده', '{a} چن تومنه', 'بیت کویین چنده', 'دللار چنده',
  ],
  forecast: [
    '{a} {h} چقدر میشه', 'پیش بینی {a} {h}', '{a} {h} بالا میره یا پایین',
    '{a} تا {h} به کجا میرسه', 'روند {a} {h} چطوره', '{a} {h} صعودیه یا نزولی',
    'به نظرت {a} {h} چی میشه', '{a} {h} گرون میشه', '{a} {h} ارزون میشه',
    'سناریوی {a} برای {h}', '{a} {h} چقدر رشد میکنه', 'هدف قیمتی {a} {h}',
    '{a} یه سال دیگه چقدر میشه', '{a} میریزه یا میره بالا', '{a} گرون میشه یا ارزون',
  ],
  compare: [
    '{a} بهتره یا {b}', 'بین {a} و {b} کدوم بهتره', '{a} رو با {b} مقایسه کن',
    'کدوم بیشتر رشد کرده {a} یا {b}', '{a} یا {b} برای سرمایه گذاری',
    'بازدهی {a} بیشتره یا {b}', '{a} و {b} کدوم امن تره',
  ],
  advice: [
    '{m} پول دارم چیکار کنم', 'با {m} چی بخرم', 'سرمایه ام رو کجا بزارم',
    'پیشنهادت برای سرمایه گذاری چیه', 'پولم رو چطور تقسیم کنم', 'سبد سرمایه گذاری بچین',
    'برای {h} چی بخرم خوبه', 'مشاوره مالی بده', 'پولم خوابیده چیکارش کنم',
    'میخوام سرمایه گذاری کنم از کجا شروع کنم', '{m} دارم طلا بخرم یا دلار',
    'پولمو کجا بزارم که ضرر نکنم', 'میخوام سود کنم چیکار کنم', '{m} ملیون دارم چیکار کنم',
    'وام بگیرم طلا بخرم', 'برای خرید خونه پول لازم دارم',
  ],
  buysell: [
    'الان {a} بخرم یا صبر کنم', 'وقت خرید {a} هست', '{a} رو بفروشم', 'الان بخرم یا دیر شده',
    '{a} خریدش خوبه الان', 'صبر کنم {a} ارزون بشه', '{a} رو نگه دارم یا بفروشم',
    'ورود به {a} الان منطقیه', 'از {a} خارج بشم',
  ],
  bubble: [
    'حباب {a} چقدره', '{a} حباب داره', 'حباب سکه الان چنده', '{a} گرون تر از ارزش واقعیشه',
    'ارزش ذاتی {a} چقدره', 'پرمیوم تتر چقدره', 'اسپرد دلار چنده',
  ],
  why: [
    'چرا {a} بالا رفت', 'علت رشد {a} چیه', 'چرا {a} ریخت', '{a} چرا اینقدر گرون شد',
    'محرک {a} الان چیه', 'چرا بازار اینطوری شده', 'دلیل افت {a}',
  ],
  history: [
    '{a} ماه قبل چقدر بود', '{a} هفته قبل چند بود', 'تغییر {a} نسبت به ماه قبل',
    '{a} یک سال قبل چنده بود', 'روند {a} توی ماه های قبل', '{a} نسبت به پارسال چقدر رشد کرده',
    'سقف و کف {a} توی یک ماه اخیر',
  ],
  risk: [
    'ریسک {a} چقدره', '{a} چقدر نوسان داره', 'حد ضرر {a} کجاست', 'حمایت و مقاومت {a}',
    'بدترین حالت {a} چیه', 'چقدر ممکنه ضرر کنم', 'نوسان {a} زیاده',
  ],
  portfolio: [
    'سبدم رو چطور بچینم', 'درصد بندی سبد چطور باشه', 'چند درصد طلا چند درصد دلار',
    'تنوع سبد یعنی چی', 'همه پولم رو یه جا بزارم', 'مدیریت ریسک سبد',
  ],
  convert: [
    '{m} تومان چند دلار میشه', '{m} چند گرم طلا میشه', 'با {m} چند سکه میتونم بخرم',
    '{m} تومان چند تتره', 'صد دلار چند تومانه', '{m} چند بیت کوین میشه', '{m} چند اتریوم میشه',
  ],
  greeting: ['سلام', 'سلام خوبی', 'درود', 'سلام ربات', 'هی', 'سلام چطوری', 'خوبی', 'چطوری'],
  thanks: ['مرسی', 'ممنون', 'دمت گرم', 'عالی بود', 'خیلی ممنون', 'آفرین'],
  correction: [
    'نه منظورم {a} بود', 'اشتباه گفتی منظورم {a} بود', 'نه برای {h} میگم',
    'اصلاح میکنم {a}', 'نه اون نه {a}', 'منظورم رو اشتباه فهمیدی',
  ],
  confirm: ['آره', 'بله درسته', 'دقیقا', 'همینو میگم', 'آره همون', 'درسته'],
  followup: [
    'پس چی', 'بعدش چی میشه', 'و {h}', 'برای {h} چی', 'ادامه بده', 'بیشتر توضیح بده',
    'چرا', 'یعنی چی', 'مثال بزن', 'خلاصه اش چی شد', 'پس بخرم', 'پس صبر کنم',
  ],
  unknown: [
    'هوا چطوره', 'بارون میاد', 'قیمت گوشی چنده', 'یه جوک بگو', 'ساعت چنده',
    'فوتبال کی بازی داره', 'غذا چی بپزم', 'ترجمه کن اینو', 'بورس چطوره',
    'شاخص بورس چنده', 'قیمت ماشین چنده', 'قیمت خونه چنده', 'زمین بخرم',
  ],
};

function fill(t) {
  const out = [];
  const combos = [];
  if (t.includes('{a}') && t.includes('{b}')) {
    for (const a of ASSETS) for (const b of ASSETS) if (a !== b) combos.push({ a, b });
  } else if (t.includes('{a}') && t.includes('{h}')) {
    for (const a of ASSETS) for (const h of HORIZONS) combos.push({ a, h });
  } else if (t.includes('{a}')) {
    for (const a of ASSETS) combos.push({ a });
  } else if (t.includes('{m}')) {
    for (const m of AMOUNTS) combos.push({ m });
  } else if (t.includes('{h}')) {
    for (const h of HORIZONS) combos.push({ h });
  } else combos.push({});
  for (const c of combos) {
    let s = t;
    for (const [k, v] of Object.entries(c)) s = s.replaceAll('{' + k + '}', v);
    out.push(s);
  }
  return out;
}

/* نرمال‌سازی هم‌سان با assets/market.js */
function norm(q) {
  let s = String(q || '').toLowerCase();
  s = s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
       .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
       .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه')
       .replace(/ؤ/g, 'و').replace(/إ|أ/g, 'ا').replace(/‌/g, ' ')
       .replace(/[؟?!.،,؛;:«»"'()]/g, ' ').replace(/\s+/g, ' ').trim();
  const map = { 'چیه': 'چیست', 'چطوره': 'چطور است', 'چنده': 'چند است', 'چقدره': 'چقدر است',
    'کدوم': 'کدام', 'کدومه': 'کدام است', 'اون': 'آن', 'همون': 'همان', 'دیگه': 'دیگر',
    'واسه': 'برای', 'برا': 'برای', 'الان': 'الآن', 'بهتره': 'بهتر است', 'میشه': 'می شود',
    'نمیشه': 'نمی شود', 'میخوام': 'می خواهم', 'بیتکوین': 'بیت کوین', 'بیت‌کوین': 'بیت کوین' };
  return s.split(' ').map(w => map[w] || w).join(' ');
}
function features(q) {
  const words = norm(q).split(' ').filter(Boolean);
  const out = {};
  const add = (f, w) => { out[f] = (out[f] || 0) + w; };
  words.forEach((w, i) => {
    add('w:' + w, 1);
    if (i + 1 < words.length) add('b:' + w + ' ' + words[i + 1], 1.2);
    const padded = '^' + w + '$';
    for (let n = 3; n <= 5; n++)
      for (let j = 0; j + n <= padded.length; j++) add('c:' + padded.slice(j, j + n), 0.45);
  });
  return out;
}

const labels = Object.keys(TEMPLATES);
const docs = [];
for (const label of labels)
  for (const t of TEMPLATES[label])
    for (const s of fill(t)) docs.push({ label, feats: features(s) });

const featSet = new Set();
docs.forEach(d => Object.keys(d.feats).forEach(f => featSet.add(f)));
const featList = [...featSet];
const idx = {}; featList.forEach((f, i) => idx[f] = i);

const alpha = 0.35;
const priors = [], defaults = [], weights = [];
for (const label of labels) {
  const mine = docs.filter(d => d.label === label);
  priors.push(Math.log(mine.length / docs.length));
  const counts = new Map(); let total = 0;
  for (const d of mine) for (const [f, w] of Object.entries(d.feats)) {
    counts.set(f, (counts.get(f) || 0) + w); total += w;
  }
  const denom = total + alpha * featList.length;
  const def = Math.log(alpha / denom);
  defaults.push(def);
  const pairs = [];
  for (const [f, c] of counts) {
    const w = Math.log((c + alpha) / denom);
    if (Math.abs(w - def) > 0.02) pairs.push(idx[f], Math.round((w + 14) * 16));
  }
  weights.push(pairs);
}

const model = { labels, features: featList, priors, defaults, weights, temperature: 6,
  trained: docs.length };
const outPath = path.join(__dirname, '..', 'assets', 'market-model.js');
fs.writeFileSync(outPath,
  '/* تولیدشده با tools/train-market-semantic.js — دستی ویرایش نکنید. */\n' +
  '(function(g){g.MKT_MODEL=' + JSON.stringify(model) + ';})' +
  '(typeof window!=="undefined"?window:globalThis);\n');
console.log('docs', docs.length, 'features', featList.length,
  'bytes', fs.statSync(outPath).size);
