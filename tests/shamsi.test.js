'use strict';
const fs = require('fs');
require('../assets/ui.js');
let n = 0, fail = 0;
function ok(c, m) { n++; if (!c) { fail++; console.log('FAIL', m); } }

/* تاریخ‌های معلوم شمسی */
ok(UI.shamsiLabel('2026-12-30') === '۹ دی ۱۴۰۵', '2026-12-30 = ۹ دی ۱۴۰۵: ' + UI.shamsiLabel('2026-12-30'));
ok(UI.shamsiLabel('2026-03-21') === '۱ فروردین ۱۴۰۵', 'nowruz 1405: ' + UI.shamsiLabel('2026-03-21'));
ok(UI.shamsiLabel('2025-03-20') === '۳۰ اسفند ۱۴۰۳', 'leap esfand: ' + UI.shamsiLabel('2025-03-20'));
ok(UI.shamsiLabel('2024-02-29') === '۱۰ اسفند ۱۴۰۲', 'gregorian leap: ' + UI.shamsiLabel('2024-02-29'));
ok(UI.shamsiLabel('') === '', 'empty date');
ok(UI.shamsiLabel('bad') === '', 'bad date');
/* ورودی کامل ISO محلی شهر هم کار کند */
ok(UI.shamsiLabel('2026-12-30T13:14') === '۹ دی ۱۴۰۵', 'full local iso');

/* بالای سایت: شمسی کنار میلادی و ساعت، و در تیک زنده به‌روز شود */
const w = fs.readFileSync(__dirname + '/../weather.html', 'utf8');
ok(w.includes('UI.shamsiLabel((cur.time'), 'hero uses shamsi');
ok(w.includes('UI.shamsiLabel(iso.slice(0,10))'), 'live tick updates shamsi');
ok(w.includes('id="heroDate"') && w.includes('id="heroClock"'), 'date beside clock');
const css = fs.readFileSync(__dirname + '/../assets/style.css', 'utf8');
ok(/\.hero-date\{[^}]*flex-wrap:wrap/.test(css), 'hero date wraps on mobile');
const sw = fs.readFileSync(__dirname + '/../sw.js', 'utf8');
ok(sw.includes('weather-shell-v29'), 'cache bumped v26');

console.log((n - fail) + '/' + n + ' shamsi tests passed');
process.exit(fail ? 1 : 0);
