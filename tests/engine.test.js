/* تست موتور ensemble با داده نمونه — اجرا: node tests/engine.test.js */
'use strict';
const WX = require('../assets/engine.js');
let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) { pass++; console.log('✓', name); }
  else { fail++; console.log('✗', name); }
}
const near = (a, b, tol) => a != null && Math.abs(a - b) <= tol;

/* ساخت پاسخ نمونه شبیه Open-Meteo با ۱۰ مدل */
function fixture() {
  const hours = [], days = [];
  for (let d = 0; d < 7; d++) {
    days.push('2026-12-' + (29 + d > 31 ? '0' + (d - 2) : 29 + d));
    for (let h = 0; h < 24; h++)
      hours.push(days[d] + 'T' + String(h).padStart(2, '0') + ':00');
  }
  const hourly = { time: hours }, daily = { time: days }, current = { time: '2026-12-29T14:30' };
  WX.MODELS.forEach((m, mi) => {
    const bias = (mi - 4) * 0.3; // اختلاف نظام‌مند مدل‌ها
    hourly['temperature_2m_' + m.id] = hours.map((t, i) =>
      10 + 5 * Math.sin((i % 24) / 24 * Math.PI * 2) + bias + (mi === 9 && i === 20 ? 25 : 0)); // یک داده پرت
    hourly['apparent_temperature_' + m.id] = hourly['temperature_2m_' + m.id].map(v => v - 1);
    hourly['relative_humidity_2m_' + m.id] = hours.map(() => 70 + mi);
    hourly['dew_point_2m_' + m.id] = hours.map(() => 5);
    hourly['precipitation_' + m.id] = hours.map((t, i) => (i > 30 && i < 36 && mi < 6) ? 0.8 : 0);
    hourly['precipitation_probability_' + m.id] = hours.map((t, i) => (i > 30 && i < 36) ? 60 : 5);
    hourly['weather_code_' + m.id] = hours.map((t, i) => (i > 30 && i < 36) ? (mi < 7 ? 61 : 3) : 2);
    hourly['cloud_cover_' + m.id] = hours.map(() => 60);
    hourly['visibility_' + m.id] = hours.map(() => 18000);
    hourly['wind_speed_10m_' + m.id] = hours.map(() => 12 + mi);
    hourly['wind_direction_10m_' + m.id] = hours.map(() => 350 + mi * 3); // دور ۰ درجه
    hourly['wind_gusts_10m_' + m.id] = hours.map(() => 25);
    hourly['pressure_msl_' + m.id] = hours.map(() => 1015 + mi * 0.4);
    hourly['uv_index_' + m.id] = hours.map((t, i) => Math.max(0, Math.sin((i % 24) / 24 * Math.PI)) * 4);
    daily['weather_code_' + m.id] = days.map(() => 61);
    daily['temperature_2m_max_' + m.id] = days.map(() => 16 + bias);
    daily['temperature_2m_min_' + m.id] = days.map(() => 6 + bias);
    daily['sunrise_' + m.id] = days.map(d => d + 'T07:05');
    daily['sunset_' + m.id] = days.map(d => d + 'T17:12');
    daily['uv_index_max_' + m.id] = days.map(() => 3.5);
    daily['precipitation_sum_' + m.id] = days.map(() => 4.2);
    daily['precipitation_probability_max_' + m.id] = days.map(() => 70);
    daily['wind_speed_10m_max_' + m.id] = days.map(() => 20);
    daily['wind_gusts_10m_max_' + m.id] = days.map(() => 34);
    current['temperature_2m_' + m.id] = 13 + bias;
    current['apparent_temperature_' + m.id] = 12 + bias;
    current['relative_humidity_2m_' + m.id] = 72;
    current['is_day_' + m.id] = 1;
    current['precipitation_' + m.id] = 0;
    current['weather_code_' + m.id] = mi < 8 ? 2 : 61;
    current['cloud_cover_' + m.id] = 55;
    current['pressure_msl_' + m.id] = 1016;
    current['wind_speed_10m_' + m.id] = 11;
    current['wind_direction_10m_' + m.id] = 355 + mi * 2;
    current['wind_gusts_10m_' + m.id] = 22;
  });
  return { current, hourly, daily, utc_offset_seconds: 12600, timezone: 'Asia/Tehran' };
}

const FIXED_NOW = Date.UTC(2026, 11, 29, 11, 0); // 14:30 Tehran
const data = WX.merge(fixture(), { nowMs: FIXED_NOW });
ok(data.nModels === 10, 'هر ۱۰ مدل شناسایی شدند');
ok(data.hourly.temperature_2m.length === 168, '۱۶۸ ساعت ادغام شد');
ok(near(data.current.temperature_2m, 13, 1.2), 'دمای فعلی وزن‌دار نزدیک مقدار واقعی: ' + data.current.temperature_2m.toFixed(2));
ok(data.current.weather_code === 2, 'رأی وزن‌دار کد وضعیت (نیمه‌ابری)');
ok(data.hourly.weather_code[33] === 61, 'رأی بارش در ساعت بارانی');
/* داده پرت ساعت ۲۰ نباید دما را خراب کند */
const t19 = data.hourly.temperature_2m[19], t20 = data.hourly.temperature_2m[20], t21 = data.hourly.temperature_2m[21];
ok(Math.abs(t20 - (t19 + t21) / 2) < 1.5, 'داده پرت (+۲۵ درجه) حذف شد: ' + t20.toFixed(2));
/* جهت باد دور صفر: میانگین دایره‌ای نزدیک شمال، نه جنوب */
const dir = data.current.wind_direction_10m;
ok(dir > 330 || dir < 30, 'میانگین دایره‌ای جهت باد درست است: ' + Math.round(dir));
/* احتمال بارش ترکیبی */
const popRain = data.hourly.precipitation_probability[33];
const popDry = data.hourly.precipitation_probability[10];
ok(popRain > 45 && popRain <= 100, 'احتمال بارش ساعت بارانی بالا: ' + Math.round(popRain));
ok(popDry < 25, 'احتمال بارش ساعت خشک پایین: ' + Math.round(popDry));
/* پراکندگی و اطمینان */
ok(data.hourly._tempSpread[20] != null && data.hourly._tempSpread[20] < 3, 'پراکندگی دما محاسبه شد');
const cNear = WX.confidence(0.6, 10, 2), cFar = WX.confidence(2.8, 10, 140);
ok(cNear > 80 && cFar < cNear, 'اطمینان نزدیک بالا و دور پایین: ' + cNear + ' / ' + cFar);
/* روزانه */
ok(data.daily.temperature_2m_max.length === 7, '۷ روز ادغام شد');
ok(data.daily.sunrise[0].endsWith('07:05'), 'طلوع خورشید حفظ شد');
ok(near(data.daily.temperature_2m_max[0], 16, 1.2), 'بیشینه روزانه وزن‌دار');
/* وزن افق: مدل ضعیف سریع‌تر افت می‌کند */
const ecmwf = WX.MODELS[0], grap = WX.MODELS[9];
ok(WX.effW(ecmwf, 120) / WX.effW(ecmwf, 0) > WX.effW(grap, 120) / WX.effW(grap, 0),
  'افت وزن مدل ضعیف در افق دور بیشتر است');
/* fallback تک‌مدلی */
const single = WX.merge({
  current: { time: '2026-12-29T14:30', temperature_2m: 10, weather_code: 0, is_day: 1 },
  hourly: { time: ['2026-12-29T14:00'], temperature_2m: [10], weather_code: [0] },
  daily: { time: ['2026-12-29'], temperature_2m_max: [14], temperature_2m_min: [4],
    sunrise: ['2026-12-29T07:05'], sunset: ['2026-12-29T17:12'] },
  utc_offset_seconds: 12600, timezone: 'Asia/Tehran'
}, { nowMs: FIXED_NOW });
ok(single.current.temperature_2m === 10 && single.nModels === 1, 'fallback تک‌مدلی کار می‌کند');
/* URL */
const url = WX.forecastUrl(36.46, 52.86, WX.MODELS.map(m => m.id));
ok(url.includes('models=ecmwf_ifs025') && url.includes('timezone=auto'), 'URL درخواست درست ساخته شد');


/* سازگاری روزانه با ساعتی + کالیبراسیون اطمینان */
{
  const time=[],temp=[],pop=[],prec=[],code=[],gust=[],wind=[],uv=[];
  for(let hr=0;hr<24;hr++){ time.push(`2026-12-29T${String(hr).padStart(2,'0')}:00`);
    temp.push(hr); pop.push(hr===15?90:10); prec.push(hr>=14&&hr<=16?1:0);
    code.push(hr>=14&&hr<=16?63:1); gust.push(hr===15?55:20); wind.push(15); uv.push(3); }
  const daily={time:['2026-12-29'],weather_code:[0],temperature_2m_max:[99],
    temperature_2m_min:[-9],precipitation_probability_max:[1],precipitation_sum:[0],
    wind_gusts_10m_max:[1],wind_speed_10m_max:[1],uv_index_max:[0]};
  WX.reconcileDaily({time,temperature_2m:temp,precipitation_probability:pop,precipitation:prec,
    weather_code:code,wind_gusts_10m:gust,wind_speed_10m:wind,uv_index:uv},daily);
  ok(daily.temperature_2m_max[0]===23&&daily.temperature_2m_min[0]===0,'روزانه از ساعتی: بیشینه/کمینه');
  ok(daily.precipitation_probability_max[0]===90&&daily.precipitation_sum[0]===3,'روزانه از ساعتی: بارش و احتمال');
  ok(daily.weather_code[0]===63&&daily.wind_gusts_10m_max[0]===55,'روزانه از ساعتی: کد وضعیت و تندباد');
  ok(WX.confidence(0.3,10,0)>WX.confidence(1,10,0)&&WX.confidence(1,10,0)>WX.confidence(3,10,120),
    'اطمینان با پراکندگی و افق کم می‌شود');
  ok(WX.confidence(0,10,0)<=96,'اطمینان سقف صادقانه دارد');
}

/* آنسامبل ساعتی: احتمال بارش از اعضا، ترکیب دما، سازگاری وضعیت ساعت */
{
  const raw = fixture();
  const hours = raw.hourly.time;
  const ensH = { time: hours };
  WX.ENS.forEach(m => {
    ensH['temperature_2m_' + m.id] = hours.map(() => 20);
    ensH['temperature_2m_spread_' + m.id] = hours.map(() => 1.2);
    ensH['precipitation_' + m.id] = hours.map((t, i) => (i > 30 && i < 36) ? 1.0 : 0);
    ensH['wind_speed_10m_' + m.id] = hours.map(() => 10);
    ensH['cloud_cover_' + m.id] = hours.map(() => 80);
  });
  raw._ens = { hourly: ensH };
  const memH = { time: hours, temperature_2m: hours.map(() => 20), precipitation: hours.map((t, i) => (i > 30 && i < 36) ? 1 : 0) };
  for (let k = 1; k <= 50; k++) {
    const id = 'member' + String(k).padStart(2, '0');
    memH['temperature_2m_' + id] = hours.map(() => 20 + (k % 5) - 2);
    memH['precipitation_' + id] = hours.map((t, i) => (i > 30 && i < 36 && k <= 40) ? 1 : 0);
  }
  raw._members = WX.memberStats(memH);
  ok(raw._members && raw._members.n === 51, '۵۱ عضو آنسامبل خوانده شد');
  ok(Math.abs(raw._members.pop[33] - 80.4) < 1, 'احتمال بارش از سهم اعضا: ' + Math.round(raw._members.pop[33]));
  const d2 = WX.merge(raw, { nowMs: FIXED_NOW });
  ok(d2.ensMembers === 51 && d2.hourly._ensApplied, 'آنسامبل در ادغام ساعتی اعمال شد');
  ok(d2.hourly.temperature_2m[100] > 14, 'دمای ساعتی به میانگین آنسامبل کشیده شد: ' + d2.hourly.temperature_2m[100].toFixed(1));
  ok(d2.hourly.precipitation_probability[33] > 65, 'احتمال بارش ساعت بارانی با اعضا بالا رفت: ' + Math.round(d2.hourly.precipitation_probability[33]));
  ok(d2.hourly.precipitation_probability[10] < 20, 'احتمال بارش ساعت خشک پایین ماند');
  ok(d2.hourly.weather_code[33] >= 61, 'وضعیت ساعت بارانی با احتمال بارش سازگار است');
  ok(d2.hourly._tempSpread[33] > 0.5, 'عدم‌قطعیت از پهنای آنسامبل آمد');
  ok(Math.abs(d2.daily.precipitation_sum[1] - d2.hourly.precipitation.slice(24, 48).reduce((a, b) => a + b, 0)) < 0.01,
    'مجموع بارش روزانه با ساعتی آنسامبلی سازگار است');
}

console.log('\n' + pass + ' پاس، ' + fail + ' خطا');
process.exit(fail ? 1 : 0);
