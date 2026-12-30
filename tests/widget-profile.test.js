/* v33: ویجت مرتب + پروفایل نصب حرفه‌ای نبض */
'use strict';
const fs = require('fs');
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const widget = fs.readFileSync('widget.html', 'utf8');
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
const icon = fs.readFileSync('icon.svg', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');

/* ویجت: ساعت و تاریخ شمسی، آیکون زنده، طلوع/غروب، احتمال بارش امروز */
ok(widget.includes('id="clock"') && widget.includes('shamsiLabel'), 'widget clock + shamsi');
ok(widget.includes("ic.className='w-icon cond-'") && widget.includes('UI.scene(ci)'), 'widget live main icon');
ok(widget.includes('طلوع') && widget.includes('غروب'), 'widget sunrise sunset');
ok(widget.includes('precipitation_probability_max[0]'), 'widget today precip chance');
ok(!widget.includes('.slice(0,3)'), 'widget full day names');
ok(widget.includes('rel="manifest"') && widget.includes('icon.svg'), 'widget profile links');
ok(widget.includes('?v=33') && sw.includes('weather-shell-v33'), 'cache v33');

/* پروفایل نصب */
ok(manifest.name === 'نبض | آب‌وهوا و بازار' && manifest.short_name === 'نبض', 'profile name');
ok(manifest.description.includes('بازار') && manifest.description.includes('شمسی'), 'profile description');
ok(manifest.icons[0].src === 'icon.svg' && manifest.icons[0].purpose.includes('maskable'), 'svg maskable icon first');
ok(manifest.icons.some(i => i.sizes === '192x192') && manifest.icons.some(i => i.sizes === '512x512'), 'png install fallback kept');
ok(manifest.categories.includes('weather') && manifest.categories.includes('finance'), 'profile categories');
ok(manifest.shortcuts.every(s => s.icons[0].src === 'icon.svg'), 'shortcut icons');
ok(icon.includes('#fde047') && icon.includes('#0b1e3a') && icon.includes('stroke="#facc15"'), 'icon sun + pulse brand');
ok(sw.includes("'icon.svg'"), 'icon precached');
for (const f of ['index.html', 'weather.html', 'city.html'])
  ok(fs.readFileSync(f, 'utf8').includes('rel="icon" href="icon.svg"'), 'favicon svg ' + f);

console.log(`widget-profile: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
