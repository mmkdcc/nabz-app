/* v23: بدون انیمیشن پس‌زمینه؛ فقط آیکون‌های زنده، همه حالت‌ها */
'use strict';
const fs=require('fs');let pass=0,fail=0;
const ok=(c,n)=>{c?pass++:(fail++,console.log('FAIL',n));};
const css=fs.readFileSync('assets/style.css','utf8');
const html=fs.readFileSync('weather.html','utf8');
const index=fs.readFileSync('index.html','utf8');
const widget=fs.readFileSync('widget.html','utf8');
const ui=fs.readFileSync('assets/ui.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
ok(html.includes('٪ یعنی احتمال بارش همان ساعت'),'hourly hint explains percent once');
ok(html.includes('٪ یعنی احتمال بارش آن روز'),'daily hint explains percent once');
ok(css.includes('section{margin-top:42px}')&&css.includes('.hourly{gap:8px}'),'more breathing room');
['body[data-cond','body.windy','dataset.cond','ambRain','ambSnow','ambFog','ambWind','ambFlash','cardRain','cardSnow','.hour.cond-','.day.cond-']
  .forEach(k=>ok(!css.includes(k)&&!html.includes(k)&&!index.includes(k),'no ambient '+k));
['sun','moon','cloudSun','cloudMoon','cloud','fog','drizzle','rain','snow','sleet','thunder']
  .forEach(c=>ok(ui.includes("'"+c+"'"),'cond exists '+c));
['.wx-rays{','wxSpin','.scene-rain i','.scene-snow i','.scene-sleet i','.scene-cloud i','.scene-fog i','.scene-moon i',
 '.h-icon .wx-drops','.h-icon .wx-flakes','.h-icon .wx-bolt','.h-icon .wx-foglines','.h-icon .wx-moon','.hero-icon .wx-cloud']
  .forEach(k=>ok(css.includes(k),'live icon '+k));
ok(html.includes('hour cond-')&&html.includes('day cond-')&&html.includes('as-hour cond-'),'per-condition sections');
ok(widget.includes('wd-icon cond-'),'widget per-condition');
ok(css.includes('.tile .wx-drop')&&css.includes('.tile .wx-uv'),'detail tiles alive');
ok(html.includes("pn(String(hr).padStart(2,'0'))+':۰۰</bdi>'"),'clock model kept');
ok(fs.readFileSync('assets/panel.js','utf8').includes("UI.icon('gear')"),'gear kept');
ok(sw.includes('weather-shell-v26')&&html.includes('style.css?v=26'),'cache v23');
console.log(`live-site: ${pass} pass, ${fail} fail`);process.exit(fail?1:0);
