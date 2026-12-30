/* آیکون‌های هوا: خود عنصر رنگ واقعی‌اش را دارد، نه لایه رنگی روی آیکون خاکستری */
'use strict';
const fs = require('fs'); let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const css = fs.readFileSync('assets/style.css', 'utf8');
require('../assets/ui.js'); const UI = globalThis.UI;

/* خورشید خودش زرد است: هسته توپر زرد + پرتوهای نارنجی هماهنگ */
const sun = UI.icon('sun');
ok(sun.includes('fill="#fbbf24"') && sun.includes('fill="#fde047"'), 'sun core is yellow-filled');
ok(sun.includes('class="wx-rays"') && sun.includes('stroke="#f59e0b"'), 'sun rays match core');
ok(!UI.scene('sun').includes('<i'), 'no yellow overlay particles on sun');
ok(!UI.scene('cloudSun').includes('<i'), 'no yellow overlay particles on cloudSun');

/* هر عنصر رنگ واقعی خودش را دارد */
ok(UI.icon('moon').includes('fill="#fde68a"'), 'moon cream-filled');
ok(UI.icon('cloud').includes('fill="#eef3f9"'), 'cloud soft white-gray filled');
ok(UI.icon('rain').includes('stroke="#0284c7"'), 'rain drops blue');
ok(UI.icon('drizzle').includes('fill="#38bdf8"'), 'drizzle drops blue');
ok(UI.icon('snow').includes('stroke="#38bdf8"'), 'snowflakes icy blue-white');
ok(UI.icon('thunder').includes('fill="#facc15"'), 'bolt yellow-filled');
ok(UI.icon('fog').includes('stroke="#94a3b8"'), 'fog lines light gray');
ok(UI.icon('wind').includes('stroke="#38bdf8"'), 'wind light blue');
ok(UI.icon('drop').includes('fill="#38bdf8"'), 'drop blue-filled');
ok(UI.icon('cloudSun').includes('fill="#fbbf24"'), 'cloudSun sun yellow');
ok(UI.icon('cloudMoon').includes('fill="#fde68a"'), 'cloudMoon moon cream');
ok(UI.icon('sunrise').includes('fill="#fbbf24"'), 'sunrise sun yellow');
ok(UI.icon('sunset').includes('fill="#fb923c"'), 'sunset sun orange');

/* همه حالت‌ها آیکون دارند و کدها درست نگاشت می‌شوند */
['sun','moon','cloudSun','cloudMoon','cloud','fog','drizzle','rain','snow','sleet','thunder','wind','drop','flake','bolt','uv','sunrise','sunset']
  .forEach(n => ok(UI.icon(n).includes('wx-' + n), 'icon defined ' + n));
ok(UI.condIcon(0, 1) === 'sun' && UI.condIcon(0, 0) === 'moon', 'clear day/night');
ok(UI.condIcon(2, 1) === 'cloudSun' && UI.condIcon(2, 0) === 'cloudMoon', 'partly day/night');
ok(UI.condIcon(3, 1) === 'cloud' && UI.condIcon(45, 1) === 'fog', 'cloudy/fog');
ok(UI.condIcon(51, 1) === 'drizzle' && UI.condIcon(61, 1) === 'rain' && UI.condIcon(82, 1) === 'rain', 'drizzle/rain/shower');
ok(UI.condIcon(73, 1) === 'snow' && UI.condIcon(86, 1) === 'snow', 'snow');
ok(UI.condIcon(56, 1) === 'sleet' && UI.condIcon(66, 1) === 'sleet' && UI.condIcon(67, 1) === 'sleet', 'sleet/freezing rain');
ok(UI.condIcon(95, 1) === 'thunder' && UI.condIcon(99, 1) === 'thunder', 'thunder');

/* درصد بارش با آیکون ریزِ خودِ نوع بارش */
ok(UI.precipKind(73, -2).icon === 'flake', 'snow percent uses flake');
ok(UI.precipKind(61, 10).icon === 'drop', 'rain percent uses drop');
ok(UI.precipKind(95, 15).icon === 'bolt', 'thunder percent uses bolt');

/* انیمیشن زنده حفظ شده: فقط پرتوها می‌چرخند، هسته خورشید ثابت است */
ok(css.includes('.wx-rays{transform-box:fill-box'), 'rays rotate around own center');
ok(css.includes('@keyframes wxSpin'), 'spin animation kept');
ok(css.includes('.scene-sleet i'), 'sleet scene particles');
ok(css.includes('@media (prefers-reduced-motion:reduce){.wx-rays{animation:none!important}}'), 'reduced motion stops rays');

console.log('icons: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
