/* تست جامع و سیستماتیک دستیار: ترکیب روز × دوره × موضوع، پیگیری‌های
 * چندمرحله‌ای، اصلاح/تأیید، مقایسه و نامفهوم. هدف: هیچ جوابی خالی،
 * تکراری، یا مربوط به روز/ساعت اشتباه نباشد. */
'use strict';
require('../assets/ui.js');
require('../assets/semantic-model.js');
require('../assets/semantic.js');
const WXA = require('../assets/assistant.js');

let pass = 0, fail = 0; const failures = [];
function check(name, cond, extra) {
  if (cond) pass++;
  else { fail++; failures.push(name + ' :: ' + (extra || '')); }
}

/* امروز سه‌شنبه 2026-12-29 ساعت ۱۰؛ هر روز بازه بارش و دمای متمایز دارد */
function fixture() {
  const days = ['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04'];
  const time = [], temp = [], pop = [], code = [], gust = [], prec = [], feels = [], hum = [], wind = [];
  days.forEach((ds, day) => {
    for (let hr = 0; hr < 24; hr++) {
      time.push(`${ds}T${String(hr).padStart(2,'0')}:00`);
      const t = 5 + day * 2 + hr * 0.3;
      temp.push(t); feels.push(t - 1); hum.push(60); wind.push(12);
      const rainy = hr >= 8 + day && hr <= 11 + day;
      pop.push(rainy ? 50 + day * 5 : 5);
      code.push(rainy ? 63 : 1);
      gust.push(20 + day * 3);
      prec.push(rainy ? 1 : 0);
    }
  });
  return {
    current: { time: '2026-12-29T10:00', temperature_2m: 11, apparent_temperature: 10,
      relative_humidity_2m: 65, weather_code: 2, wind_speed_10m: 12, wind_gusts_10m: 22 },
    hourly: { time, temperature_2m: temp, apparent_temperature: feels,
      precipitation_probability: pop, precipitation: prec, weather_code: code,
      wind_gusts_10m: gust, wind_speed_10m: wind, relative_humidity_2m: hum,
      uv_index: temp.map(() => 2), visibility: temp.map(() => 9000),
      surface_pressure: temp.map(() => 1015) },
    daily: { time: days, weather_code: [63,63,63,63,63,63,63],
      temperature_2m_max: [14,16,18,20,22,24,26],
      temperature_2m_min: [4,6,8,10,12,14,16],
      precipitation_probability_max: [50,55,60,65,70,75,80],
      precipitation_sum: [4,4,4,4,4,4,4],
      wind_gusts_10m_max: [30,33,36,39,42,45,48], uv_index_max: Array(7).fill(3),
      sunrise: Array(7).fill('2026-12-29T07:05'), sunset: Array(7).fill('2026-12-29T17:10'),
      _tempSpread: Array(7).fill(1), _nModels: Array(7).fill(10) },
    nModels: 10
  };
}
const data = fixture();
const ask = (q, hist) => WXA.answer(q, data, 'قائمشهر', hist ? { history: hist } : undefined);
const fa = n => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const hh = n => fa(String(n).padStart(2, '0')) + ':۰۰';

/* ۱) روز × موضوع: جواب باید نام همان روز را داشته باشد و نامفهوم نباشد */
const DAYS = [['امروز',0],['فردا',1],['پس‌فردا',2],['جمعه',3],['شنبه',4],['یکشنبه',5],['دوشنبه',6],['پنجشنبه',2]];
const TOPICS = [
  d => `${d} هوا چطوره؟`, d => `${d} بارون میاد؟`, d => `${d} چی بپوشم؟`,
  d => `دمای ${d} چنده؟`, d => `${d} باد شدیده؟`, d => `${d} وضعیت هوا چیه؟`
];
for (const [label] of DAYS) for (const t of TOPICS) {
  const q = t(label), a = ask(q);
  check(q, a.length > 15 && a.includes(label) && !/نفهمیدم/.test(a), a);
}

/* ۲) روز × دوره روز */
for (const [label] of DAYS.slice(1)) for (const per of ['صبح','ظهر','عصر','شب']) {
  const q = `${label} ${per} هوا چطوره؟`, a = ask(q);
  check(q, a.includes(label) && a.includes(per) && !/نفهمیدم/.test(a), a);
}
check('امشب', /امشب/.test(ask('امشب هوا چطوره؟')), ask('امشب هوا چطوره؟'));
check('امشب سرد می‌شه؟', /امشب/.test(ask('امشب سرد می‌شه؟')), ask('امشب سرد می‌شه؟'));

/* ۳) پیگیری چندمرحله‌ای برای هر روز: ساعت شروع/پایان همان روز */
for (const [label, off] of DAYS) {
  const hist = [];
  const step = q => { const a = ask(q, hist.slice());
    hist.push({role:'me',text:q},{role:'bot',text:a}); return a; };
  let a = step(`${label} بارون میاد؟`);
  check(`${label}: بارش`, a.includes(hh(8 + off)), a);
  a = step('از چه ساعتی؟');
  check(`${label}: از چه ساعتی`, a.includes(label) && a.includes(hh(8 + off)) && a.includes(hh(12 + off)), a);
  a = step('تا کی ادامه داره؟');
  check(`${label}: تا کی`, a.includes(label) && a.includes(hh(12 + off)), a);
  a = step('اوجش کیه؟');
  check(`${label}: اوج`, /اوج/.test(a) && a.includes(label), a);
  a = step('پس چی بپوشم؟');
  check(`${label}: لباس همان روز`, a.includes(label) && /چتر/.test(a), a);
  a = step('فردا چی؟');
  check(`${label}: فردا چی = لباس فردا`, a.includes('فردا'), a);
}

/* ۴) زمان نسبی و ساعت مشخص */
for (let n = 1; n <= 8; n++) {
  const a = ask(`${fa(n)} ساعت دیگه هوا چطوره؟`);
  check(`${n} ساعت دیگر`, a.includes(`${fa(n)} ساعت دیگر`) && a.includes(hh(10 + n)), a);
}
check('دو ساعت دیگر حروفی', /۲ ساعت دیگر/.test(ask('دو ساعت دیگه وضعیت چیه؟')));
check('نیم‌ساعت', /نیم‌ساعت دیگر/.test(ask('نیم ساعت دیگه بارون میاد؟')));
check('ربع‌ساعت', /ربع‌ساعت دیگر/.test(ask('ربع ساعت دیگه هوا چطوره؟')));
check('۳۰ دقیقه', /۳۰ دقیقه دیگر/.test(ask('۳۰ دقیقه بعد هوا چطوره؟')));
check('امشب ساعت ۱۱', /۲۳:۰۰/.test(ask('امشب ساعت ۱۱ هوا چطوره؟')), ask('امشب ساعت ۱۱ هوا چطوره؟'));
check('فردا ساعت ۹ صبح', /فردا/.test(ask('فردا ساعت ۹ صبح هوا چطوره؟')) && /۰۹:۰۰/.test(ask('فردا ساعت ۹ صبح هوا چطوره؟')));
check('جمعه ساعت ۳ عصر', /۱۵:۰۰/.test(ask('جمعه ساعت ۳ عصر هوا چطوره؟')), ask('جمعه ساعت ۳ عصر هوا چطوره؟'));
check('ساعت پنج عصر', /۱۷:۰۰/.test(ask('ساعت پنج عصر هوا چطوره؟')), ask('ساعت پنج عصر هوا چطوره؟'));

/* ۵) مقایسه دو روز */
for (const [x] of [DAYS[1], DAYS[3], DAYS[4]]) for (const [y] of [DAYS[5], DAYS[6], DAYS[7]]) {
  const a = ask(`${x} سردتره یا ${y}؟`);
  check(`مقایسه ${x}/${y}`, a.includes(x) && a.includes(y) && !/نفهمیدم/.test(a), a);
  const b = ask(`${x} بارانی‌تره یا ${y}؟`);
  check(`مقایسه بارش ${x}/${y}`, b.includes(x) && b.includes(y), b);
}
check('فردا گرم‌تر یا سردتر', /فردا/.test(ask('فردا گرمتره یا سردتر؟')));

/* ۶) تأیید و اصلاح */
check('تأیید پنجشنبه شب', /آره/.test(ask('از پنجشنبه شب منظورت؟')) && /پنجشنبه شب/.test(ask('از پنجشنبه شب منظورت؟')));
check('اصلاح امروز', /اصلاحش می‌کنم/.test(ask('نه، برای امروز میگم', [{role:'me',text:'فردا هوا چطوره؟'}])));
check('اشتباه گفتی', /اصلاحش می‌کنم/.test(ask('اشتباه گفتی، جمعه رو میگم')));
check('منظورم فرداست', /اصلاحش می‌کنم/.test(ask('منظورم فرداست', [{role:'me',text:'امروز بارون میاد؟'}])));

/* ۷) محاوره‌ای و قالب‌های متنوع */
const COLLOQUIAL = ['بارون کی میاد؟','فردا بارونی میشه؟','هوا الان چطوره؟','دما چنده؟',
  'چتر ببرم؟','باد خیلی شدید می‌شه؟','کی برم بیرون بهتره؟','بهترین روز هفته کدومه؟',
  'تا چند ساعت دیگه هوا چطوره؟','آخر هفته هوا چطوره؟','این هفته بارون داریم؟',
  'برف میاد؟','رطوبت چقدره؟','طلوع کیه؟','برای سفر چطوره؟','برای آبیاری باغ چطوره؟',
  'برای عکاسی کی خوبه؟','یخبندان داریم؟','مه هست؟','فشار هوا چنده؟','ضدآفتاب بزنم؟'];
for (const q of COLLOQUIAL) {
  const a = ask(q);
  check('محاوره: ' + q, a.length > 15 && !/نفهمیدم/.test(a), a);
}
for (const q of WXA.SUGGESTIONS) {
  const a = ask(q);
  check('چیپ: ' + q, a.length > 15 && !/نفهمیدم/.test(a), a);
}

/* ۸) نامفهوم و خارج از موضوع: سؤال شفاف، نه جواب ساختگی */
for (const q of ['قیمت طلا چنده؟','این چیه واقعاً','یه چیزی بگو','فوتبال کی بازی داره؟','asdfgh']) {
  const a = ask(q);
  check('نامفهوم: ' + q, /نفهمیدم/.test(a), a);
}
check('پیگیری بدون زمینه = پرسش شفاف', /نفهمیدم/.test(ask('از چه ساعتی؟')), ask('از چه ساعتی؟'));

/* ۹) هیچ جواب تکراری عین قبلی در زنجیره سؤال‌های متفاوت */
{
  const hist = []; let prev = '';
  const chain = ['جمعه هوا چطوره؟','از چه ساعتی؟','تا کی ادامه داره؟','پس چی بپوشم؟',
    'شنبه چی؟','بارونش از کی شروع می‌شه؟','دوشنبه دما چنده؟','۲ ساعت دیگه وضعیت چیه؟'];
  for (const q of chain) {
    const a = ask(q, hist.slice());
    check('بدون تکرار: ' + q, a !== prev && a.length > 10, a);
    hist.push({role:'me',text:q},{role:'bot',text:a}); prev = a;
  }
}

/* ۱۰) چند قصد در یک پیام با روز مشترک */
{
  const a = ask('جمعه بارون کی میاد و چی بپوشم؟');
  check('چند قصد جمعه', (a.match(/جمعه/g) || []).length >= 2, a);
}

console.log(`\n${pass} پاس، ${fail} رد`);
if (failures.length) console.log(failures.slice(0, 20).join('\n'));
process.exit(fail ? 1 : 0);
