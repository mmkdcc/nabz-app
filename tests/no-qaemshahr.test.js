/* توضیحات پروژه نباید به شهر خاصی گره بخورد؛ نام سایت «نبض» است.
 * داده شهری در فهرست شهرهای ایران عمداً می‌ماند تا جستجو و پین کاربر خراب نشود. */
'use strict';
const fs = require('fs');
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const cityFa = '\u0642\u0627\u0626\u0645\u0634\u0647\u0631';
const cityEn = new RegExp('qaem' + 'shahr', 'i');
const read = f => fs.readFileSync(f, 'utf8');

for (const f of ['index.html', 'weather.html', 'city.html', 'widget.html', 'manifest.json']) {
  const s = read(f);
  ok(!s.includes(cityFa) && !cityEn.test(s), f + ' بدون توضیح شهر خاص');
  ok(s.includes('نبض'), f + ' نام نبض دارد');
}
const readme = read('README.md');
ok(!readme.includes(cityFa), 'README بدون توضیح شهر خاص');
ok(readme.startsWith('# نبض'), 'عنوان README نبض است');
const search = read('assets/search.js');
ok(search.includes(cityFa), 'داده شهری در فهرست شهرها حفظ شده');
ok(read('sw.js').includes('weather-shell-v32'), 'کش v32');
ok(read('manifest.json').includes('"short_name": "نبض"'), 'نام کوتاه PWA نبض است');

console.log(`\n${pass} پاس، ${fail} رد`);
process.exit(fail ? 1 : 0);
