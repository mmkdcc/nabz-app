/* انیمیشن سایت و هوا، باگ تم، آیکون اشتراک، ریست چت با رفرش */
'use strict';
const fs=require('fs');let pass=0,fail=0;
const ok=(c,n)=>{c?pass++:(fail++,console.log('FAIL',n));};
const css=fs.readFileSync('assets/style.css','utf8');
const html=fs.readFileSync('weather.html','utf8');
const ui=fs.readFileSync('assets/ui.js','utf8');
const sw=fs.readFileSync('sw.js','utf8');
/* انیمیشن کلی */
ok(css.includes('@keyframes rise')&&css.includes('.tile,.hour,.chip,.fact{animation:rise'),'staggered entrance');
ok(css.includes('transition:background-color .35s'),'smooth theme transition');
ok(css.includes('.tile:hover{transform:translateY(-3px)}'),'card hover lift');
ok(css.includes('@keyframes barGrow'),'bars grow');
/* انیمیشن نمایش هوا */
['wxFloat','wxSpin','wxSway','wxDrift','wxRain','wxSnow','wxBolt','wxFog','wxWind']
  .forEach(k=>ok(css.includes('@keyframes '+k),'weather anim '+k));
ok(ui.includes('class="wx-drops"')&&ui.includes('class="wx-flakes"')&&ui.includes('class="wx-bolt"'),'animated icon parts');
ok(ui.includes('wx-ic wx-')&&ui.includes('+ name'),'icon carries wx class');
ok(html.includes("hero-icon cond-'+UI.condIcon"),'hero icon condition class');
ok(css.includes('prefers-reduced-motion:reduce')&&css.includes('.wx-drops,.wx-flakes,.wx-bolt'),'reduced motion respected');
/* باگ تم: تغییر فقط تم رندر دوباره نمی‌کند */
ok(html.includes('delete s.theme')&&html.includes('__lastSetSig'),'theme-only change skips re-render');
/* آیکون اشتراک */
ok(ui.includes("share: '<circle cx=\"18\" cy=\"5\""),'share icon defined');
ok(html.includes('id="shareBtn" type="button" aria-label="اشتراک‌گذاری"><span data-ic="share">'),'share button has icon');
/* ریست چت با رفرش */
ok(!html.includes("localStorage.setItem('wx-chat'"),'chat not persisted');
ok(!html.includes("localStorage.getItem('wx-chat'"),'chat not restored');
ok(html.includes("localStorage.removeItem('wx-chat')")&&html.includes('window.__asChat=[]'),'chat starts fresh, old wiped');
ok(html.includes('history:window.__asChat.slice(0,-1)'),'follow-ups still work in-session');
/* کش */
ok(sw.includes('weather-shell-v25'),'cache v23');
ok(html.includes('assets/style.css?v=25'),'assets v23');
console.log(`ui-polish: ${pass} pass, ${fail} fail`);process.exit(fail?1:0);
