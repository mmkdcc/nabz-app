/* تست تقویت موتور: اعضای چند سیستم، MET Norway، کالیبراسیون گذشته، آیکون هدر */
'use strict';
const fs = require('fs');
const WX = require('../assets/engine.js');
let pass = 0, fail = 0;
function ok(c, n) { if (c) { pass++; console.log('✓', n); } else { fail++; console.log('✗', n); } }
const near = (a, b, t) => a != null && Math.abs(a - b) <= t;

/* اعضای چند سیستم */
function sysHourly(nMembers, temp, precip) {
  const h = { time: ['2026-12-30T12:00', '2026-12-30T13:00'] };
  for (let i = 0; i < nMembers; i++) {
    const sfx = i === 0 ? '' : '_member' + String(i).padStart(2, '0');
    h['temperature_2m' + sfx] = [temp + (i % 5) - 2, temp];
    h['precipitation' + sfx] = [i % 2 ? precip : 0, 0];
    h['wind_speed_10m' + sfx] = [10 + i % 4, 12];
    h['cloud_cover' + sfx] = [50, 60];
    h['relative_humidity_2m' + sfx] = [70, 65];
  }
  return h;
}
const pooled = WX.pooledMemberStats([
  { hourly: sysHourly(51, 10, 1), w: 1 },
  { hourly: sysHourly(64, 12, 1), w: 0.85 },
  { hourly: sysHourly(31, 9, 1), w: 0.55 },
  null
]);
ok(pooled && pooled.n === 146, 'اعضای چند سیستم تجمیع می‌شوند');
ok(pooled && pooled.pop[0] > 35 && pooled.pop[0] < 65, 'احتمال بارش از سهم وزن‌دار اعضا');
ok(pooled && near(pooled.tP50[1], 11, 1.5), 'میانه دمای اعضا');
ok(pooled && pooled.windMean[0] > 9 && near(pooled.cloudMean[0],50,0.01) && near(pooled.humMean[0],70,0.01),
  'میانگین باد/ابر/رطوبت اعضا');
ok(WX.MEMBER_SYSTEMS.length === 7 && WX.ENS.length === 9, '۷ سیستم عضو و ۹ میانگین آنسامبل');

/* MET Norway */
const met = WX.parseMetNo({ properties: { timeseries: [
  { time: '2026-12-30T08:30:00Z', data: {
    instant: { details: { air_temperature: 14, relative_humidity: 60, cloud_area_fraction: 40,
      air_pressure_at_sea_level: 1018, wind_speed: 5, wind_from_direction: 270 } },
    next_1_hours: { summary: { symbol_code: 'rainandthunder_day' },
      details: { precipitation_amount: 2, probability_of_precipitation: 80 } } } }
] } }, 12600);
ok(met && met['2026-12-30T12:00'] && met['2026-12-30T12:00'].temperature_2m === 14,
  'MET Norway با ساعت محلی ایران هم‌تراز می‌شود');
ok(met['2026-12-30T12:00'].wind_speed_10m === 18, 'باد MET Norway به km/h تبدیل می‌شود');
ok(met['2026-12-30T12:00'].weather_code === 95, 'کد رعدوبرق MET Norway');
const hourly = { time: ['2026-12-30T12:00'], temperature_2m: [10], relative_humidity_2m: [70],
  cloud_cover: [60], pressure_msl: [1015], wind_speed_10m: [10], precipitation: [0],
  precipitation_probability: [20], weather_code: [2] };
WX.applyMetNo(hourly, met, () => 0);
ok(hourly.temperature_2m[0] > 10 && hourly.temperature_2m[0] < 14, 'دمای MET Norway ترکیب می‌شود');
ok(hourly.weather_code[0] === 95, 'هشدار رعدوبرق مدل مستقل گم نمی‌شود');

/* کالیبراسیون گذشته */
const times = [];
for (let d = 0; d < 10; d++) for (let h = 0; h < 24; h++)
  times.push('2026-12-' + String(10 + d) + 'T' + String(h).padStart(2, '0') + ':00');
const prev = { hourly: { time: times } }, arch = { hourly: { time: times,
  temperature_2m: times.map(() => 10), relative_humidity_2m: times.map(() => 60),
  wind_speed_10m: times.map(() => 12) } };
WX.MODELS.forEach((m, i) => {
  const err = i === 0 ? 2 : i; /* ECMWF偏差 +۲، بقیه خطای فزاینده */
  prev.hourly['temperature_2m_previous_day1_' + m.id] = times.map(() => 10 + err);
  prev.hourly['relative_humidity_2m_previous_day1_' + m.id] = times.map(() => 60 + i * 2);
  prev.hourly['wind_speed_10m_previous_day1_' + m.id] = times.map(() => 12 + i);
});
const cal = WX.calibration(prev, arch);
ok(cal && cal.models === 10, 'کالیبراسیون هر ۱۰ مدل با داده گذشته');
ok(cal && cal.weightMul[WX.MODELS[1].id] > cal.weightMul[WX.MODELS[9].id],
  'مدل دقیق‌تر در گذشته وزن بیشتری می‌گیرد');
ok(cal && near(cal.bias.temperature_2m, 1, 0.01), '偏差 دما نصف و محدود اعمال می‌شود');
const bh = { time: ['2026-12-30T12:00'], temperature_2m: [15],
  relative_humidity_2m: [70], wind_speed_10m: [10] };
WX.applyBias(bh, cal, () => 0);
ok(near(bh.temperature_2m[0], 14, 0.01), 'اصلاح偏差 دمای ساعتی');

/* آیکون هدر بدون بک‌گراند */
const css = fs.readFileSync(__dirname + '/../assets/style.css', 'utf8');
const block = css.match(/\.icon-btn\{([^}]*)\}/)[1];
ok(/background:transparent/.test(block) && /border:none/.test(block),
  'آیکون‌های هدر بک‌گراند و قاب ندارند');
ok(/min-width:44px/.test(block) && /min-height:44px/.test(block), 'ناحیه لمس آیکون هدر حفظ شده');
ok(fs.readFileSync(__dirname + '/../sw.js', 'utf8').includes('weather-shell-v31'), 'کش v23');

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
