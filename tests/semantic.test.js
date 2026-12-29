/* تست مدل فهم معنایی: دقت روی جمله‌های دیده‌نشده + ادغام با دستیار.
 * اجرا: node tests/semantic.test.js */
'use strict';
const fs = require('fs');
const path = require('path');
require('../assets/ui.js');
require('../assets/semantic-model.js');
const WXSEM = require('../assets/semantic.js');
const WXA = require('../assets/assistant.js');
const { TRAIN, HELDOUT, expand } = require('../tools/semantic-data.js');

let pass = 0, fail = 0; const failures = [];
function check(name, cond, extra) {
  if (cond) pass++;
  else { fail++; failures.push(name + ' :: ' + (extra || '')); }
}

/* ۱) دقت روی تست دیده‌نشده (در آموزش نبوده‌اند) */
const train = expand(TRAIN, 420, 12345, true);
const heldout = expand(HELDOUT, 60, 999, false);
const trainSet = new Set(train.map(x => WXSEM.norm(x.text)));
check('بدون هم‌پوشانی آموزش/تست',
  heldout.every(x => !trainSet.has(WXSEM.norm(x.text))));
let ok = 0;
for (const { text, label } of heldout)
  if (WXSEM.predict(text).label === label) ok++;
const acc = ok / heldout.length;
console.log(`دقت دیده‌نشده: ${ok}/${heldout.length} = ${(100 * acc).toFixed(1)}٪`);
check('دقت دیده‌نشده بالای ۸۵٪', acc >= 0.85, acc.toFixed(3));

/* ۲) حجم مدل زیر ۱ مگابایت */
const size = fs.statSync(path.join(__dirname, '..', 'assets', 'semantic-model.js')).size;
console.log(`حجم مدل: ${(size / 1024).toFixed(1)} کیلوبایت`);
check('حجم مدل زیر ۱ مگابایت', size < 1024 * 1024, String(size));

/* ۳) جمله‌هایی که قانون به‌تنهایی نمی‌فهمید، حالا با مدل فهمیده می‌شوند */
const cases = [
  ['آفتاب می‌سوزونه؟', 'uv'], ['گیاهامو آب بدم؟', 'farm'],
  ['موج دریا چطوره؟', 'fish'], ['نور واسه عکس خوبه؟', 'photo'],
  ['هوا آلوده‌ست؟', 'aqi'], ['خورشید کی درمیاد؟', 'sun'],
  ['آسمون کی می‌باره؟', 'rain'], ['چقدر می‌باره؟', 'rain']
];
for (const [q, topic] of cases) {
  const p = WXA.parseUtterance(q, null);
  check(`فهم «${q}»`, p.topic === topic && p.confidence >= 0.5,
    `${p.topic} conf=${p.confidence}`);
}

/* ۴) خارج از موضوع: جواب خراب نمی‌دهد، سؤال شفاف می‌پرسد */
for (const q of ['قیمت دلار چنده؟', 'یه جوک بگو', 'فوتبال کی بازی داره؟']) {
  const p = WXA.parseUtterance(q, null);
  check(`خارج از موضوع «${q}»`, !p.topic && p.confidence < 0.5,
    `${p.topic} conf=${p.confidence}`);
}

/* ۵) قانون قوی بر مدل غلبه می‌کند و سناریوهای قبلی سالم‌اند */
check('قانون باران', WXA.parseUtterance('بارون کی میاد؟', null).topic === 'rain');
check('قانون لباس', WXA.parseUtterance('فردا چی بپوشم؟', null).topic === 'clothes');
const follow = WXA.parseUtterance('بند میاد بالاخره؟', null);
check('پیگیری پایان بارش', follow.focus === 'end', JSON.stringify(follow));

console.log(`semantic: ${pass} پاس، ${fail} خطا`);
if (failures.length) { console.log(failures.join('\n')); process.exit(1); }
