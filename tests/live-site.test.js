/* v19: خلوتی درصدها + زنده بودن همه بخش‌ها و همه حالت‌ها */
'use strict';
const fs=require('fs');let pass=0,fail=0;
const ok=(c,n)=>{c?pass++:(fail++,console.log('FAIL',n));};
const css=fs.readFileSync('assets/style.css','utf8');
const html=fs.readFileSync('weather.html','utf8');
const index=fs.readFileSync('index.html','utf8');
const widget=fs.readFileSync('widget.html','utf8');
const sw=fs.readFileSync('sw.js','utf8');
/* خلوتی: کلمه باران/برف کنار هر درصد تکرار نمی‌شود */
ok(!html.includes('.short+')&&!html.includes('pk.short'),'no repeated rain/snow word per percent');
ok(html.includes('٪ یعنی احتمال بارش همان ساعت'),'hourly hint explains percent once');
ok(html.includes('٪ یعنی احتمال بارش آن روز'),'daily hint explains percent once');
ok(html.includes("title=\"'+pk.label+'\""),'percent meaning kept in title/aria');
ok(css.includes('section{margin-top:42px}')&&css.includes('.hourly{gap:8px}'),'more breathing room');
ok(!html.includes('modelNames.join'),'footer decluttered');
/* پس‌زمینه زنده همه حالت‌ها */
['rain','drizzle','thunder','snow','sun','cloudSun','moon','cloudMoon','cloud','fog']
  .forEach(c=>ok(css.includes('body[data-cond="'+c+'"]::before'),'ambient '+c));
ok(css.includes('body.windy::after'),'ambient wind');
ok(html.includes('document.body.dataset.cond=UI.condIcon'),'weather sets ambient');
ok(index.includes('document.body.dataset.cond=UI.condIcon'),'home sets ambient');
['ambRain','ambSnow','ambSun','ambStars','ambCloud','ambFog','ambWind','ambFlash','cardRain','cardSnow']
  .forEach(k=>ok(css.includes('@keyframes '+k),'anim '+k));
/* هر بخش با وضعیت خودش */
ok(html.includes('hour cond-'),'hourly card per-condition');
ok(html.includes('day cond-'),'daily row per-condition');
ok(html.includes('mh cond-'),'mini hour per-condition');
ok(html.includes('as-hour cond-'),'assistant hour per-condition');
ok(widget.includes('wd-icon cond-'),'widget day per-condition');
['rain','snow','sun','moon','cloud','fog','thunder'].forEach(c=>
  ok(css.includes('.hour.cond-'+c+'::before'),'hour particles '+c));
ok(css.includes('.h-icon .wx-drops,.d-icon .wx-drops,.ah-i .wx-drops{animation:wxRain'),'small icons alive not hover-only');
ok(css.includes('.tile .wx-drop')&&css.includes('.tile .wx-uv')&&css.includes('.tile .wx-eye'),'detail tiles alive');
ok(css.includes('.temp-line')&&css.includes('@keyframes lineDraw'),'temp chart draws');
ok(css.includes('.chart-dot')&&css.includes('@keyframes dotPulse'),'chart dots pulse');
ok(css.includes('@keyframes barShine')&&css.includes('@keyframes ncWave'),'bars shine/wave');
/* ساعت و چرخ‌دنده حفظ شده‌اند */
ok(html.includes("pn(String(hr).padStart(2,'0'))+':۰۰</bdi>'"),'clock model kept');
ok(fs.readFileSync('assets/panel.js','utf8').includes("UI.icon('gear')"),'gear kept');
/* کش و reduced-motion */
ok(sw.includes('weather-shell-v19')&&html.includes('style.css?v=19'),'cache v19');
ok(css.includes('body::before,body.windy::after{display:none}'),'reduced motion hides ambient');
console.log(`live-site: ${pass} pass, ${fail} fail`);process.exit(fail?1:0);
