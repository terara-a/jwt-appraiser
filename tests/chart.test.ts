import {test} from 'node:test';
import assert from 'node:assert/strict';
import {issue,read,check} from '../chart/proof.js';
import {ending,finalOptions} from '../chart/story.js';

test('chart uses distinct local signing keys for each issuer and purpose', async () => {
  for (const id of ['N1','A1','A2','S1','D1','F1']) {
    const token = await issue(id,'ミオ');
    const [header,body] = read(token);
    assert.equal(header.kid,id);
    assert.equal(body.sub,'ミオ');
    assert.ok(await check(token,id));
    assert.equal(await check(token,id==='A2'?'D1':'A2'),false);
    const parts = token.split('.');
    parts[1] = (await issue(id,'カイ')).split('.')[1];
    assert.equal(await check(parts.join('.'),id),false);
  }
});

test('20 chart outcomes preserve power, authority and next shift independently', () => {
  const routes = ['mail','escort','wait'];
  const endings = [];
  for (const route of routes) {
    for (const power of ['office','light']) {
      const actions = finalOptions(route,power).flatMap(a=>a==='ask'?['signed','blank']:[a]);
      assert.equal(actions.includes('renew'),power==='office');
      assert.equal(actions.includes('together'),route==='escort');
      for (const action of actions) {
        const result = ending(route,power,action);
        assert.equal(result.reach.includes('七つ'),power==='light');
        assert.equal(result.record.includes('――'),action==='blank');
        assert.equal(result.record.includes('A2'),action==='renew');
        endings.push(result);
      }
    }
  }
  assert.equal(endings.length,20);
  const sameNight = routes.map(route=>ending(route,'light',route==='escort'?'together':'signed'));
  assert.equal(new Set(sameNight.map(item=>item.title)).size,1);
  assert.equal(new Set(sameNight.map(item=>item.handover)).size,3);
  assert.throws(()=>ending('wait','light','renew'));
  assert.throws(()=>ending('mail','office','together'));
});
