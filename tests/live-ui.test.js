/* صحنه زنده هوا، چرخ‌دنده تنظیمات، ساعت هم‌مدل دستیار، درصد برچسب‌دار */
'use strict';
const fs=require('fs');let pass=0,fail=0;
const ok=(c,n)=>{c?pass++:(fail++,console.log('FAIL',n));};
const css=fs.readFileSync('assets/style.css','utf8');
const html=fs.readFileSync('weather.html','utf8');
const index=fs.readFileSync('index.html','utf8');
const panel=fs.readFileSync('assets/panel.js','utf8');
require('../assets/ui.js');const UI=globalThis.UI;
/* انیمیشن محسوس */
['wxHalo','wxFall','wxFlake','wxRay','wxCloudPass','wxDriftBig','wxRainBig','wxSnowBig']
  .forEach(k=>ok(css.includes('@keyframes '+k),'scene anim '+k));
ok(html.includes('UI.scene(UI.condIcon'),'hero live scene');
ok(index.includes('UI.scene(UI.condIcon'),'home live scene');
ok(UI.scene('rain').includes('scene-rain')&&UI.scene('snow').includes('scene-snow'),'scene per condition');
ok(css.includes('.wx-scene{display:none}'),'reduced motion hides scene');
/* چرخ‌دنده */
ok(panel.includes("UI.icon('gear')"),'settings gear icon');
ok(!panel.includes('M12 2.8v3'),'old sun-like settings icon gone');
ok(UI.icon('gear').includes('wx-gear'),'gear defined');
ok(html.includes('delete s.theme'),'theme bug fix kept');
/* ساعت هم‌مدل دستیار */
ok(css.includes('.hour{flex:0 0 66px')&&css.includes('border-radius:13px;padding:8px 2px 7px'),'hourly card = assistant card');
ok(html.includes("pn(String(hr).padStart(2,'0'))+':۰۰</bdi>'"),'hourly HH:MM Persian');
ok(html.includes('<bdi class="clk" dir="ltr">'),'clock isolated accent');
/* درصد مشخص: باران یا برف */
ok(UI.precipKind(61,10).label==='احتمال باران','rain code -> rain label');
ok(UI.precipKind(73,-2).label==='احتمال برف','snow code -> snow label');
ok(UI.precipKind(3,-1).label==='احتمال برف','cold cloudy -> snow label');
ok(UI.precipKind(3,12).label==='احتمال باران','warm cloudy -> rain label');
ok(UI.precipKind(95,15).label==='احتمال رعدوبرق','thunder label');
ok(!html.includes('pk.short')&&html.includes('pk.label'),'hourly percent clean icon+percent');
ok(html.includes("UI.precipKind(x.code,x.temp)"),'assistant percent labelled');
ok(html.includes('٪ یعنی احتمال بارش'),'percent explained in hint');
console.log(`live-ui: ${pass} pass, ${fail} fail`);process.exit(fail?1:0);
