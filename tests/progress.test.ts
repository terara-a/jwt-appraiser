import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readProgress, saveKey} from '../site/progress.js';

test('read the latest legacy save until progress is saved under the current key', () => {
  const storage = {
    getItem(this: Record<string, unknown>, key: string) { return this[key] ?? null; },
    'other.game.v3': 'unrelated'
  };
  assert.equal(readProgress(storage), null);
  const saves = [[true], {choices:[false]}, {choices:[true, false], item:'none'}];
  saves.forEach((save, i) => {
    Object.assign(storage, {['old.jwt-inspector.v' + (i + 1)]: JSON.stringify(save)});
    assert.deepEqual(readProgress(storage), save);
  });
  Object.assign(storage, {'another.jwt-inspector.v3': '[]'});
  assert.equal(readProgress(storage), null);
  Object.assign(storage, {[saveKey]: '{"choices":[]}'});
  assert.deepEqual(readProgress(storage), {choices:[]});
});
