/* تست دستیار محلی و منطق اعلان‌ها */
'use strict';
require('../assets/ui.js');
require('../assets/semantic-model.js');
require('../assets/semantic.js');
const WXA = require('../assets/assistant.js');
const WXS = require('../assets/settings.js');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('✓', name); }
  else { fail++; console.log('✗', name, extra || ''); }
}

/* داده نمونه: امروز بارانی از ساعت ۱۴، فردا آفتابی */
function fixture() {
  const time = [], temp = [], pop = [], code = [], gust = [], prec = [], feels = [];
  for (let day = 0; day < 7; day++) {
    for (let hr = 0; hr < 24; hr++) {
      time.push(`2026-12-${29 + day}T${String(hr).padStart(2, '0')}:00`);
      const base = day === 0 ? 8 + hr * 0.3 : 14 + hr * 0.4;
      temp.push(base); feels.push(base - 2);
      const rainy = day === 0 && hr >= 14 && hr <= 18;
      pop.push(rainy ? 80 : 5); code.push(rainy ? 63 : 1);
      gust.push(day === 0 && hr === 15 ? 62 : 18);
      prec.push(rainy ? 1.2 : 0);
    }
  }
  return {
    current: { time: '2026-12-29T10:00', temperature_2m: 11, apparent_temperature: 9,
      relative_humidity_2m: 70, weather_code: 2, wind_speed_10m: 14, wind_gusts_10m: 25 },
    hourly: { time, temperature_2m: temp, apparent_temperature: feels,
      precipitation_probability: pop, precipitation: prec, weather_code: code,
      wind_gusts_10m: gust, wind_speed_10m: gust.map(() => 14), uv_index: temp.map(() => 2) },
    daily: {
      time: [0,1,2,3,4,5,6].map(i => `2026-12-${29 + i}`),
      weather_code: [63, 0, 1, 2, 0, 1, 3],
      temperature_2m_max: [15, 22, 20, 18, 23, 21, 16],
      temperature_2m_min: [6, 10, 9, 8, 11, 10, 7],
      precipitation_probability_max: [80, 5, 10, 20, 0, 15, 40],
      precipitation_sum: [6, 0, 0, 0.2, 0, 0, 1],
      wind_gusts_10m_max: [62, 25, 30, 28, 22, 26, 35],
      uv_index_max: [2, 5, 4, 3, 6, 5, 2],
      sunrise: Array(7).fill('2026-12-29T07:05'), sunset: Array(7).fill('2026-12-29T17:10'),
      _tempSpread: Array(7).fill(1), _nModels: Array(7).fill(10)
    },
    nModels: 10
  };
}
const data = fixture();

let a = WXA.answer('باران کی می‌آید؟', data, 'قائمشهر');
check('باران با ساعت دقیق', /۱۴/.test(a) && /۸۰٪/.test(a), a);
a = WXA.answer('فردا چه بپوشم؟', data, 'قائمشهر');
check('پیشنهاد لباس فردا', /فردا/.test(a) && a.length > 30, a);
a = WXA.answer('سردترین ساعت کی است؟', data, 'قائمشهر');
check('سردترین ساعت', /سردترین/.test(a), a);
a = WXA.answer('باد چقدر شدید می‌شود؟', data, 'قائمشهر');
check('باد با تندباد', /۶۲/.test(a), a);
a = WXA.answer('when will it rain?', data, 'Qaemshahr');
check('سؤال انگلیسی باران', a.length > 20, a);
a = WXA.answer('بهترین روز هفته کدام است؟', data, 'قائمشهر');
check('بهترین روز', /بهترین روز/.test(a), a);
a = WXA.answer('۶ ساعت آینده چه می‌شود؟', data, 'قائمشهر');
check('خلاصه ۶ ساعت', /۶ ساعت/.test(a), a);
a = WXA.answer('سلام', data, 'قائمشهر');
check('پاسخ عمومی با دمای فعلی', /۱۱/.test(a), a);

/* اعلان‌ها */
const s = JSON.parse(JSON.stringify(WXS.DEFAULTS));
s.notify.enabled = true;
let alerts = WXS.evaluateAlerts(data, s, new Date(2026, 11, 29, 10, 0), { us_aqi: 180 });
const ids = alerts.map(x => x.id);
check('اعلان باران', ids.includes('rain'), ids.join(','));
check('اعلان باد شدید', ids.includes('wind'), ids.join(','));
check('اعلان کیفیت هوا', ids.includes('aqi'), ids.join(','));
alerts = WXS.evaluateAlerts(data, s, new Date(2026, 11, 29, 23, 30), null);
check('ساعت سکوت جلوی اعلان را می‌گیرد', alerts.length === 0, JSON.stringify(alerts));
s.notify.enabled = false;
check('اعلان خاموش = بدون هشدار',
  WXS.evaluateAlerts(data, s, new Date(2026, 11, 29, 10, 0), null).length === 0);

/* واحدها و تم */
check('تبدیل فارنهایت', Math.abs(WXS.temp(0, { tempUnit: 'f' }) - 32) < 0.01);
check('تبدیل باد m/s', Math.abs(WXS.wind(36, { windUnit: 'ms' }) - 10) < 0.01);
check('تم روشن صریح', WXS.resolvedTheme({ theme: 'light' }) === 'light');
check('ساعت سکوت نیمه‌شب', WXS.inQuietHours(new Date(2026, 0, 1, 2, 0), '23:00', '07:00') === true);
check('خارج ساعت سکوت', WXS.inQuietHours(new Date(2026, 0, 1, 12, 0), '23:00', '07:00') === false);

/* --- دستیار غنی و نیت‌های جدید --- */
let r = WXA.answerRich('باران کی می‌آید؟', data, 'قائمشهر');
check('جواب غنی با کارت ساعتی', r.hours && r.hours.length >= 3 && /بارش/.test(r.text), JSON.stringify(r).slice(0,120));
r = WXA.answerRich('سلام', data, 'قائمشهر');
check('سلام و دمای فعلی', /سلام/.test(r.text) && !r.hours, r.text);
check('رطوبت', /رطوبت/.test(WXA.answer('رطوبت چقدره؟', data, 'قائمشهر')));
check('امشب', /امشب/.test(WXA.answer('امشب هوا چطوره؟', data, 'قائمشهر')));
check('مقایسه فردا', /فردا/.test(WXA.answer('فردا گرمتره یا سردتر؟', data, 'قائمشهر')));
check('یخبندان', /یخبندان|کمینه/.test(WXA.answer('یخبندان داریم؟', data, 'قائمشهر')));
check('سفر و رانندگی', /رانندگی|جاده/.test(WXA.answer('برای سفر جاده‌ای چطوره؟', data, 'قائمشهر')));

/* حافظه مکالمه v4 */
{
  const hist=[{role:'me',text:'فردا باران می‌آید؟'},{role:'bot',text:'...'}];
  check('پیگیری: پس چتر ببرم؟', /بارش|باران|چتر/.test(WXA.answer('پس چتر ببرم؟',data,'قائمشهر',{history:hist})));
  check('پیگیری: فردا چی؟ بعد از لباس', /لباس|کاپشن|ژاکت|تی‌شرت/.test(WXA.answer('فردا چی؟',data,'قائمشهر',{history:[{role:'me',text:'امروز چی بپوشم؟'}]})));
  check('کشاورزی', /آبیاری|بارش/.test(WXA.answer('برای آبیاری باغ چطوره؟',data,'قائمشهر')));
  check('عکاسی', /عکاسی|نور طلایی/.test(WXA.answer('برای عکاسی کی خوبه؟',data,'قائمشهر')));
  console.log('حافظه و نیت‌های v4 بررسی شد');
}

/* سناریوی اسکرین‌شات: زمینه روز و موضوع در پیگیری‌ها حفظ شود */
{
  const time=[],temp=[],pop=[],code=[],gust=[],prec=[],feels=[];
  const days=['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04'];
  days.forEach((ds,day)=>{ for(let hr=0;hr<24;hr++){
    time.push(`${ds}T${String(hr).padStart(2,'0')}:00`);
    const base=7+hr*0.2; temp.push(base); feels.push(base-1);
    const rainy=day===3&&hr>=9&&hr<=15; // جمعه ۹ تا ۱۶، اوج ۱۲
    pop.push(rainy?(hr===12?99:70):5); code.push(rainy?61:2);
    gust.push(20); prec.push(rainy?0.8:0);
  }});
  const fri={ current:{time:'2026-12-29T22:00',temperature_2m:7,apparent_temperature:6,
      relative_humidity_2m:93,weather_code:0,wind_speed_10m:3,wind_gusts_10m:8},
    hourly:{time,temperature_2m:temp,apparent_temperature:feels,precipitation_probability:pop,
      precipitation:prec,weather_code:code,wind_gusts_10m:gust,wind_speed_10m:gust.map(()=>10),
      uv_index:temp.map(()=>1)},
    daily:{time:days,weather_code:[0,1,2,61,1,2,3],
      temperature_2m_max:[12,13,11,9,14,13,12],temperature_2m_min:[5,6,5,7,6,5,4],
      precipitation_probability_max:[5,10,20,99,10,15,30],precipitation_sum:[0,0,0.2,5.6,0,0,1],
      wind_gusts_10m_max:Array(7).fill(30),uv_index_max:Array(7).fill(2),
      sunrise:Array(7).fill('2026-12-29T07:05'),sunset:Array(7).fill('2026-12-29T17:10'),
      _tempSpread:Array(7).fill(1),_nModels:Array(7).fill(10)}, nModels:10 };
  const hist=[];
  const ask=q=>{ const t=WXA.answer(q,fri,'قائمشهر',{history:hist.slice()});
    hist.push({role:'me',text:q},{role:'bot',text:t}); return t; };
  let t=ask('جمعه وضعیت هوا چیه');
  check('سناریو: جمعه بارانی', /جمعه/.test(t)&&/۹۹٪/.test(t), t);
  t=ask('از چه ساعتی');
  check('سناریو: از چه ساعتی = بازه بارش جمعه', /جمعه/.test(t)&&/۰۹:۰۰/.test(t)&&/۱۶:۰۰/.test(t)&&/اوج/.test(t), t);
  t=ask('تا کی ادامه داره');
  check('سناریو: تا کی = همان بازه جمعه', /جمعه/.test(t)&&/۱۶:۰۰/.test(t), t);
  t=ask('پس چی بپوشم');
  check('سناریو: لباس جمعه با چتر', /جمعه/.test(t)&&/چتر/.test(t), t);
  t=ask('فردا چی');
  check('سناریو: فردا چی = لباس فردا', /فردا/.test(t), t);
  check('نامفهوم = پرسش شفاف، نه متن آماده',
    /نفهمیدم/.test(WXA.answer('این چیه واقعاً نمی‌دونم چی بگم',fri,'قائمشهر')));
  check('چند قصد در یک پیام',
    /بارش|باران/.test(WXA.answer('جمعه بارون کی میاد و چی بپوشم؟',fri,'قائمشهر')));
}


/* سناریوی اسکرین‌شات دوم: تأیید، زمان نسبی و اصلاح کاربر */
{
  const time=[],temp=[],pop=[],code=[],gust=[],prec=[],feels=[],hum=[],wind=[];
  const days=['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04'];
  days.forEach((ds,day)=>{ for(let hr=0;hr<24;hr++){
    time.push(`${ds}T${String(hr).padStart(2,'0')}:00`);
    const t = day===0 ? 7 : day===1 && hr<3 ? 5 : 10+hr*0.2;
    temp.push(t); feels.push(t-1); hum.push(80); wind.push(12); gust.push(20);
    const thuNight = (day===2 && hr>=21) || (day===3 && hr<=2);
    pop.push(thuNight?85:10); code.push(thuNight?63:2); prec.push(thuNight?1:0);
  }});
  const d2={ current:{time:'2026-12-29T22:58',temperature_2m:7,apparent_temperature:6,
      relative_humidity_2m:93,weather_code:0,wind_speed_10m:3,wind_gusts_10m:8},
    hourly:{time,temperature_2m:temp,apparent_temperature:feels,precipitation_probability:pop,
      precipitation:prec,weather_code:code,wind_gusts_10m:gust,wind_speed_10m:wind,
      relative_humidity_2m:hum,uv_index:temp.map(()=>1)},
    daily:{time:days,weather_code:[0,1,63,61,1,2,3],
      temperature_2m_max:[16,14,13,9,14,13,12],temperature_2m_min:[5,5,7,7,6,5,4],
      precipitation_probability_max:[20,10,85,99,10,15,30],precipitation_sum:[0,0,4,5,0,0,1],
      wind_gusts_10m_max:Array(7).fill(30),uv_index_max:Array(7).fill(2),
      sunrise:Array(7).fill('2026-12-29T07:05'),sunset:Array(7).fill('2026-12-29T17:10'),
      _tempSpread:Array(7).fill(1),_nModels:Array(7).fill(10)}, nModels:10 };
  const hist=[];
  const ask=q=>{ const t=WXA.answer(q,d2,'قائمشهر',{history:hist.slice()});
    hist.push({role:'me',text:q},{role:'bot',text:t}); return t; };
  let t=ask('از پنجشنبه شب منظورت؟');
  check('تأیید: پنجشنبه شب', /آره/.test(t)&&/پنجشنبه شب/.test(t)&&/۸۵٪/.test(t), t);
  t=ask('۲ ساعت دیگه وضعیت چیه');
  check('زمان نسبی: ۲ ساعت دیگر نقطه‌ای', /۲ ساعت دیگر/.test(t)&&/۰۰:۵۸/.test(t)&&/۵ درجه/.test(t), t);
  const prev=t;
  t=ask('۲ ساعت دیگه رو میگم برای امروز');
  check('اصلاح کاربر: همان ۲ ساعت، بدون تکرار عین جواب',
    /اصلاحش می‌کنم/.test(t)&&/۰۰:۵۸/.test(t)&&t!==prev, t);
  check('نیم‌ساعت دیگر', /نیم‌ساعت دیگر/.test(WXA.answer('نیم ساعت دیگه هوا چطوره؟',d2,'قائمشهر')));
  check('یک ساعت بعد', /۱ ساعت دیگر/.test(WXA.answer('یه ساعت دیگه بارون میاد؟',d2,'قائمشهر')));
  check('۴۵ دقیقه بعد', /۴۵ دقیقه دیگر/.test(WXA.answer('۴۵ دقیقه بعد وضعیت چیه؟',d2,'قائمشهر')));
  check('ساعت مشخص امشب', /۲۳:۰۰/.test(WXA.answer('امشب ساعت ۱۱ هوا چطوره؟',d2,'قائمشهر')));
  check('فردا صبح', /فردا صبح/.test(WXA.answer('فردا صبح هوا چطوره؟',d2,'قائمشهر')));
  check('نه، برای امروز میگم', /اصلاحش می‌کنم/.test(
    WXA.answer('نه، برای امروز میگم',d2,'قائمشهر',{history:[{role:'me',text:'فردا هوا چطوره؟'}]})));
  check('اشتباه گفتی', /اصلاحش می‌کنم/.test(
    WXA.answer('اشتباه گفتی، پنجشنبه شب رو میگم',d2,'قائمشهر')));
}

console.log(`\n${pass} پاس، ${fail} رد`);
process.exit(fail ? 1 : 0);
