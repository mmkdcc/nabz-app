/* آموزش مدل فهم معنایی دستیار: Naive Bayes روی ویژگی‌های کلمه/جفت‌کلمه/حرفی.
 * خروجی: assets/semantic-model.js (وزن‌های هرس‌شده و کوانتیزه، سبک برای گوشی)
 * اجرا: node tools/train-semantic.js
 * دقت روی جمله‌های دیده‌نشده (HELDOUT) در پایان گزارش می‌شود و در آموزش نیستند.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const WXS = require('../assets/semantic.js');
const { TRAIN, HELDOUT, expand } = require('./semantic-data.js');

const train = expand(TRAIN, 420, 12345, true);
const validation = expand(TRAIN, 120, 777, true);
const heldout = expand(HELDOUT, 60, 999, false);

/* هم‌پوشانی دقیق آموزش و تست دیده‌نشده نباید باشد */
const trainSet = new Set(train.map(x => WXS.norm(x.text)));
const overlap = heldout.filter(x => trainSet.has(WXS.norm(x.text)));
if (overlap.length) {
  console.error('هم‌پوشانی آموزش/تست:', overlap.map(x => x.text));
  process.exit(1);
}

const labels = Object.keys(TRAIN);
const ALPHA = 0.05;
const classDocs = {}, classFeat = {}, classTotal = {}, df = {};
labels.forEach(l => { classDocs[l] = 0; classFeat[l] = {}; classTotal[l] = 0; });
for (const { text, label } of train) {
  classDocs[label]++;
  const feats = WXS.features(text);
  for (const [f, w] of Object.entries(feats)) {
    classFeat[label][f] = (classFeat[label][f] || 0) + w;
    classTotal[label] += w;
    df[f] = (df[f] || 0) + 1;
  }
}
const vocabAll = Object.keys(df).filter(f => df[f] >= 2);
const V = vocabAll.length;
const logProb = {}, defaults = {};
labels.forEach(l => {
  defaults[l] = Math.log(ALPHA / (classTotal[l] + ALPHA * V));
  logProb[l] = {};
  for (const f of vocabAll)
    logProb[l][f] = Math.log(((classFeat[l][f] || 0) + ALPHA) / (classTotal[l] + ALPHA * V));
});

/* هرس: فقط ویژگی‌های اطلاع‌رسان می‌مانند تا مدل سبک شود */
const scored = vocabAll.map(f => {
  const vals = labels.map(l => logProb[l][f]);
  const spread = Math.max(...vals) - Math.min(...vals);
  return { f, score: spread * Math.sqrt(df[f]) };
}).filter(x => x.score > 0.4).sort((a, b) => b.score - a.score).slice(0, 9000);
const features = scored.map(x => x.f);
const fIdx = {}; features.forEach((f, i) => { fIdx[f] = i; });

const totalDocs = train.length;
const model = {
  labels,
  features,
  priors: labels.map(() => Math.log(1 / labels.length)), /* پیشین یکنواخت: قصدهای کم‌نمونه عقب نمانند */
  defaults: labels.map(l => +defaults[l].toFixed(4)),
  weights: labels.map(l => {
    const pairs = [];
    for (const f of features) {
      const lp = logProb[l][f];
      if (lp > defaults[l] + 0.3) {
        const q = Math.max(0, Math.min(255, Math.round((lp + 14) * 16)));
        pairs.push(fIdx[f], q);
      }
    }
    return pairs;
  }),
  temperature: 1
};

/* دمای کالیبراسیون روی داده اعتبارسنجی (نه تست دیده‌نشده) */
WXS.setModel(model);
function logLoss(data, T) {
  model.temperature = T; delete model._idx; delete model._w;
  let loss = 0;
  for (const { text, label } of data) {
    const p = WXS.predict(text);
    const hit = p.ranked.find(r => r.label === label);
    loss += -Math.log(Math.max(1e-9, hit ? hit.prob : 1e-9));
  }
  return loss / data.length;
}
let bestT = 1, bestLoss = Infinity;
for (const T of [1, 2, 3, 4, 5, 6, 8, 10, 13, 16, 20]) {
  const l = logLoss(validation, T);
  if (l < bestLoss) { bestLoss = l; bestT = T; }
}
model.temperature = bestT;
delete model._idx; delete model._w;
WXS.setModel(model);

function evaluate(data, name) {
  let ok = 0; const conf = {};
  for (const { text, label } of data) {
    const p = WXS.predict(text);
    if (p.label === label) ok++;
    else conf[label + '→' + p.label] = (conf[label + '→' + p.label] || 0) + 1;
  }
  console.log(`${name}: ${ok}/${data.length} = ${(100 * ok / data.length).toFixed(1)}٪`);
  const top = Object.entries(conf).sort((a, b) => b[1] - a[1]).slice(0, 12);
  if (top.length) console.log('  خطاهای پرتکرار:', top.map(([k, v]) => `${k} (${v})`).join('، '));
  return ok / data.length;
}

const out = '/* تولیدشده با tools/train-semantic.js — دستی ویرایش نکنید. */\n' +
  '(function(g){g.WXSEM_MODEL=' + JSON.stringify(model) +
  ';if(typeof module!=="undefined"&&module.exports)module.exports=g.WXSEM_MODEL;})' +
  '(typeof window!=="undefined"?window:globalThis);\n';
const outPath = path.join(__dirname, '..', 'assets', 'semantic-model.js');
fs.writeFileSync(outPath, out);

console.log(`داده آموزش: ${train.length} جمله، ${labels.length} قصد، واژگان هرس‌شده: ${features.length}`);
console.log(`دمای کالیبراسیون: ${bestT}`);
evaluate(train, 'دقت آموزش');
evaluate(validation, 'دقت اعتبارسنجی');
const acc = evaluate(heldout, 'دقت تست دیده‌نشده');
console.log(`حجم مدل: ${(Buffer.byteLength(out) / 1024).toFixed(1)} کیلوبایت`);
if (acc < 0.85) { console.error('دقت دیده‌نشده پایین است'); process.exit(1); }
