import test from 'node:test';
import assert from 'node:assert/strict';
import {award, complete, medals, visibleMedals, firstWeek, readBook, medalsKey} from '../site/medals.js';
import {visitor, judge, festivalResult} from '../site/game.js';

function path(...flips: number[]) {
  const choices = firstWeek();
  while (choices.length < 42) {
    const pass = judge(visitor(choices)).allow;
    choices.push(flips.includes(choices.length) ? !pass : pass);
  }
  return choices;
}

test('day eight starts with a perfect festival and reaches every public medal', () => {
  const start = firstWeek();
  assert.equal(start.length, 21);
  assert.equal(visitor(start).day, 8);
  assert.equal(festivalResult(start)[0], '七つの灯り');
  const book = {};
  const routes = [[],[24],[31],[21,26],[24,39],[21,26,30,31],[27,28],[21,22,23,24,25],[36]];
  routes.forEach((changes, i) => {
    const result = award(book, path(...changes), 'refused', false, String(i), 100);
    assert.equal(result.medal.id, medals[i].id);
    assert.equal(result.first, i === 0);
    assert.equal(result.fresh, true);
    assert.equal(result.mastered, false);
  });
  assert.equal(visibleMedals(book).length, 9);
  assert.equal(complete(book), false);
  const secret = path();
  secret[10] = true;
  assert.equal(award(book, secret, 'kept', false, 'pier', 110), null);
  assert.equal(visibleMedals(book).length, 9);
  assert.equal(award(book, secret, 'used', false, 'pier', 120).mastered, true);
  assert.equal(visibleMedals(book).length, 10);
  assert.ok(complete(book));
  assert.equal(award(book, secret, 'used', false, 'pier', 130).mastered, false);
});

test('a restored ending counts once and another play increments only its count', () => {
  const book = {};
  assert.equal(award(book, firstWeek(), 'none', false, 'previous', null), null);
  const result = award(book, path(), 'refused', false, 'previous', null);
  const restored = readBook({getItem(key: string) {
    assert.equal(key, medalsKey);
    return JSON.stringify(book);
  }});
  assert.equal(award(restored, path(), 'refused', false, 'previous', 10).fresh, false);
  assert.equal(restored.order.count, 1);
  award(restored, path(), 'refused', false, 'next', 20);
  assert.equal(restored.order.count, 2);
  assert.equal(restored.order.text, result.text);
  assert.equal(restored.order.date, null);
  award(restored, path(24), 'refused', false, 'third', 30);
  award(restored, path(24), 'refused', false, 'fourth', 40);
  assert.equal(restored.dawn.date, 30);
});
