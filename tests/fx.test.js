// ภาพเอฟเฟกต์อัลติ: ฮีโร่ทุกตัวมีภาพคู่กาย และทุกภาพที่เรียกใช้มีไฟล์กับอยู่ในรายชื่อโหลด
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = path.join(__dirname, '../game'), read = f => fs.readFileSync(path.join(G, f), 'utf8'), { DATA } = require('../game/core.js');
const FX = read('view.js').match(/const FX = '([^']+)'/)[1].split(' '), awake = read('awake.js'), all = awake + read('ult.js');
const table = awake.slice(awake.indexOf('const SPIRIT = {'), awake.indexOf('const spirit ='));
test('ทุกฮีโร่มีภาพคู่กาย', () => { for (const id in DATA.heroes) { const m = table.match(new RegExp(`\\b${id}: \\{ n: '(\\w+)'`)); assert.ok(m, id); assert.ok(FX.includes(m[1]), m[1]); } });
test('ทุกภาพที่เรียกใช้มีไฟล์', () => {
  for (const n of FX) assert.ok(fs.existsSync(path.join(G, `assets/fx_${n}.webp`)), n);
  for (const [, n] of all.matchAll(/(?:View\.pic\(k, |\bw: )'(\w+)'/g)) assert.ok(FX.includes(n), n);
  const ult = read('ult.js'), mini = ult.match(/const MINI = \{(.+)\};/)[1];
  for (const [, id, n] of mini.matchAll(/(\w+): \['(\w+)'/g)) { assert.ok(DATA.heroes[id], id); assert.ok(FX.includes(n), n); }
  for (const [, n] of ult.matchAll(/(?:mini\(v, |\bn: )'(\w+)'/g)) assert.ok(FX.includes(n), n);
});
