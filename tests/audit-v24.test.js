/* ممیزی v24: موتور همه متغیرها، دستیار، ساعت زنده، تم، اعلان، جستجو، ویجت، آفلاین */
'use strict';
const fs = require('fs');
let pass = 0, fail = 0;
const ok = (c, n) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
const read = p => fs.readFileSync(__dirname + '/../' + p, 'utf8');
const engine = read('assets/engine.js'), assistant = read('assets/assistant.js'),
  weather = read('weather.html'), settings = read('assets/settings.js'),
  search = read('assets/search.js'), widget = read('widget.html'),
  sw = read('sw.js'), css = read('assets/style.css');

/* موتور: همه متغیرهای ساعتی از آنسامبل سهم می‌گیرند */
['apparent_temperature','dew_point_2m','relative_humidity_2m','pressure_msl',
 'wind_gusts_10m','visibility','uv_index'].forEach(v =>
  ok(engine.includes("['" + v + "'"), 'ensemble blends ' + v));
ok(engine.includes('deadline(ensP, 9000)'), 'extras do not block paint');
ok(engine.includes('wf[b] - wf[a]'), 'daily wet code by frequency');
ok(engine.includes('out.precipitation >= 0.2'), 'current code consistent with precip');

/* دستیار: جواب واقعی برای موضوع‌های قبلاً خراب */
require('../assets/ui.js');
require('../assets/semantic-model.js');
require('../assets/semantic.js');
const WXA = require('../assets/assistant.js');
const days = ['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04'];
const time=[],temp=[],pop=[],code=[],gust=[],prec=[],feels=[],hum=[],wind=[];
days.forEach((ds,day)=>{for(let hr=0;hr<24;hr++){
  time.push(ds+'T'+String(hr).padStart(2,'0')+':00');
  const t=5+day*2+hr*0.3; temp.push(t); feels.push(t-1); hum.push(60); wind.push(12);
  const rainy=hr>=8+day&&hr<=11+day;
  pop.push(rainy?50+day*5:5); code.push(rainy?63:1); gust.push(20+day*3); prec.push(rainy?1:0);
}});
const data = {
  current:{time:'2026-12-29T10:00',temperature_2m:11,apparent_temperature:10,
    relative_humidity_2m:65,weather_code:2,wind_speed_10m:12,wind_gusts_10m:22,
    pressure_msl:1015,cloud_cover:40,wind_direction_10m:45},
  hourly:{time,temperature_2m:temp,apparent_temperature:feels,precipitation_probability:pop,
    precipitation:prec,weather_code:code,wind_gusts_10m:gust,wind_speed_10m:wind,
    relative_humidity_2m:hum,uv_index:temp.map(()=>2),visibility:temp.map(()=>9000),
    pressure_msl:temp.map(()=>1015),cloud_cover:temp.map(()=>40),
    dew_point_2m:temp.map(()=>3),wind_direction_10m:temp.map(()=>45)},
  daily:{time:days,weather_code:Array(7).fill(63),
    temperature_2m_max:[14,16,18,20,22,24,26],temperature_2m_min:[4,6,8,10,12,14,16],
    precipitation_probability_max:[50,55,60,65,70,75,80],precipitation_sum:Array(7).fill(4),
    wind_gusts_10m_max:[30,33,36,39,42,45,48],uv_index_max:Array(7).fill(3),
    sunrise:days.map(d=>d+'T07:05'),sunset:days.map(d=>d+'T17:10'),
    _tempSpread:Array(7).fill(1),_nModels:Array(7).fill(10)},
  nModels:10 };
const ask = q => WXA.answer(q, data, 'تهران');
ok(ask('فشار هوا چنده؟').includes('۱۰۱۵'), 'pressure from pressure_msl');
ok(ask('پوشش ابر چقدره؟').includes('۴۰٪'), 'cloud cover topic');
ok(ask('جهت باد از کجاست؟').includes('شمال‌شرقی'), 'wind direction');
ok(ask('نقطه شبنم چنده؟').includes('نقطه شبنم ۳'), 'dew point');
ok(ask('رطوبت فردا چقدره؟').includes('فردا'), 'humidity tomorrow not now');
ok(ask('رعدوبرق داریم؟').includes('رعدوبرقی'), 'thunder explicit no');
ok(ask('مه هست؟').includes('مه نیست'), 'fog verdict');
ok(ask('گرم‌ترین روز هفته کدومه؟').includes('دوشنبه'), 'warmest day of week');
ok(ask('ماشین رو امروز بشورم؟').includes('نشوری'), 'car wash');
ok(!ask('ساعت ۱۵ فردا دما چنده؟').includes('(ساعت'), 'no duplicate clock label');
ok(ask('فردا چتر لازم دارم؟').includes('چتر'), 'umbrella needed');
ok(ask('کی هوا گرم‌تر می‌شه؟').includes('گرم‌تر'), 'temp trend');
ok(assistant.includes('date: h.time[i].slice(0, 10)'), 'assistant hours carry date');

/* صفحه هوا */
ok(weather.includes('function isDayAt'), 'isDay from sunrise/sunset');
ok(!weather.includes("icon==='snow'"), 'nowcast snow icon fixed');
ok(weather.includes("pn(Math.round(v))") && weather.includes("pn(Math.round(temps[i]))"),
  'chart labels Persian digits');
ok(weather.includes('longestRun(good'), 'contiguous good window');
ok(weather.includes('id="heroClock"') && weather.includes('utcOffsetSeconds'),
  'live city clock');
ok(weather.includes('asGen'), 'chat clear while busy guarded');
ok(!weather.includes('localStorage.setItem(\'wx-chat\''), 'chat still resets on refresh');

/* تم و اعلان */
ok(settings.includes("return prefersDark ? 'dark' : 'light'"), 'auto theme = system');
ok(settings.includes("mq.addEventListener('change'"), 'system theme change listened');
ok(settings.includes('(h.precipitation[i] || 0) >= 0.5'), 'rain alert respects threshold');
ok(settings.includes('!(n.cold && lo <= n.coldC)'), 'frost independent of cold toggle');
ok(css.includes('--on-accent'), 'on-accent contrast var');

/* جستجو و ویجت و آفلاین */
ok(search.includes("lastQ=''; if(ctrl)ctrl.abort()"), 'search race on clear/short');
ok(search.includes("compact(c.name)+'|'"), 'dedupe by name+coords');
ok(search.includes('function compact'), 'compact Persian matching');
ok(widget.includes('Number.isFinite(x)?x:fb'), 'widget lat/lon zero safe');
ok(widget.includes("saved.tempUnit"), 'widget uses saved unit');
ok(widget.includes('داده ذخیره‌شده'), 'widget offline cache');
ok(sw.includes('weather-shell-v31') && sw.includes("assets/engine.js?v=31"),
  'sw precaches versioned assets v25');
ok(weather.includes('assets/style.css?v=31'), 'assets v25');

console.log('audit-v24: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
