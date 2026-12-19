import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyPay, life, payroll} from '../site/pay.js';
import {records, judge, visitor, total} from '../site/game.js';
import {firstWeek, week} from '../site/medals.js';

const perfect = firstWeek();
while (perfect.length < total) perfect.push(judge(visitor(perfect)).allow);

test('誤拒否と誤許可、署名確認漏れを合算し、3人目で一度だけ精算する', () => {
  const log = records([false, true, false, false]);
  const skipped = [true, false, false, true];
  const partial = payroll(log.slice(0,2), skipped);
  assert.equal(partial.balance, 100);
  assert.equal(partial.pending, 45);
  assert.deepEqual(partial.charges.map(c => c.amount), [25, 20]);
  const closed = payroll(log.slice(0,3), skipped);
  assert.equal(closed.settled, true);
  assert.equal(closed.pending, 0);
  assert.deepEqual(closed.days, [{day:1, before:100, errors:2, missed:1, taxes:[], tax:0, net:-25, after:75}]);
  const resumed = payroll(log, skipped);
  assert.equal(resumed.balance, 75);
  assert.equal(resumed.pending, 5);
  assert.equal(resumed.settled, false);
});

test('8日目開始は前半の給与を引き継ぎ、後半だけ明細と成績に含める', () => {
  const log = records(perfect);
  const full = payroll(log, []);
  assert.equal(full.balance, 240);
  const later = payroll(log, Array(week).fill(true), week);
  assert.equal(later.opening, 240);
  assert.equal(later.misses, 0);
  assert.equal(later.wage, 350);
  assert.equal(later.living, 210);
  assert.equal(later.balance, full.balance);
  assert.deepEqual(later.days, full.days.slice(7));
  assert.equal(payroll(log, Array(total).fill(true), week).balance, 135);
});

test('照合できない紙片と許可対象外の署名方式は確認漏れに含めない', () => {
  const account = payroll(records(perfect), Array(total).fill(true));
  assert.equal(account.misses, 40);
  assert.equal(account.balance, 40);
  assert.equal(account.withheld, 200);
  for (const index of [10,17]) {
    const choices = perfect.slice();
    choices[index] = true;
    const result = payroll(records(choices), Array(total).fill(true));
    assert.deepEqual(result.charges[index], {wrong:true, missed:false, amount:20});
  }
});

test('借金でも14日目まで精算し、残高の境界で暮らしが変わる', () => {
  const account = payroll(records(Array(total).fill(false)), Array(total).fill(true));
  assert.equal(account.days.length, 14);
  assert.ok(account.balance < 0);
  assert.deepEqual([-1,0,29,30,99,100,199,200].map(n => life(n).title),
    ['借金','困窮','困窮','節約','節約','安定','安定','余裕']);
});

test('増税の通達は開始日だけ表示し、翌日以降も毎日徴収する', () => {
  const log = records(perfect);
  const full = payroll(log, []);
  assert.equal(full.tax, 140);
  assert.equal(payroll(log, [], week).tax, 140);
  assert.deepEqual(full.days.map(d => d.net), [20,20,20,20,20,20,20,10,10,0,0,0,-10,-10]);
  const names = ['国境警備税','戦時特別税','国家存続協力金'];
  for (const d of full.days) {
    const {notice, net} = dailyPay(d.day, 20);
    const index = [8,10,13].indexOf(d.day);
    if (index === -1) assert.equal(notice, undefined);
    else assert.ok(notice.includes(names[index]));
    assert.deepEqual(d.taxes.map(t => t.name), names.slice(0, d.tax / 10));
    assert.equal(net, d.net - 20);
  }
});

test('13日目の再開時に徴収を先取りせず、違反1件の日は30灯の赤字', () => {
  const choices = perfect.slice(0,39);
  choices[36] = !choices[36];
  const log = records(choices);
  const partial = payroll(log.slice(0,37), []);
  assert.equal(partial.balance, 260);
  assert.equal(partial.tax, 80);
  assert.equal(dailyPay(13, partial.pending).net, -30);
  assert.equal(payroll(log, []).balance, 230);
});
