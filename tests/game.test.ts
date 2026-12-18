import {slip, passage, restoreItem, inspectPass} from '../site/passage.js';
import {decode, issue, ledger, verify} from '../site/tokens.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checks, clock, days, ending, festivalResult, newspaper, judge as inspect, records, total, visitor} from '../site/game.js';
const firstWeek = [
  true, false, false,  false, true, true,   false, false, true,
  false, false, false,  true, false, true,   false, true, false,
  false, true, true
];

const perfect = [...firstWeek,
  false,true,false, false,true,false, false,false,true, false,false,true,
  true,false,false, false,true,false, false,true,true
];

test('JWT inspector presents fourteen shifts and teaches each rule using an isolated violation', () => {
  assert.equal(days.length, 14);
  assert.equal(total, 42);
  const log = records(perfect);
  assert.equal(visitor(perfect), null);
  const fields = new Set();
  for (const [i, {person,allow,field}] of log.entries()) {
    assert.equal(allow, perfect[i], 'inspection ' + (i + 1));
    assert.equal(person.day, Math.floor(i/3) + 1);
    assert.equal(clock(person.now), ['09:00','12:00','17:00'][i % 3]);
    const failures = checks(person).filter(row => row.ok === false);
    assert.equal(failures.length, perfect[i] || person.opaque ? 0 : 1);
    if (field) fields.add(field);
  }
  assert.deepEqual(fields, new Set(['format','exp','nbf','signature','iss','aud','kid','alg','typ']));
});

test('JWT inspection uses NumericDate boundaries, exact audience membership and port policy', () => {
  const person = visitor(perfect.slice(0,19));
  const withClaims = (claims:object) => inspect({...person, payload:{...person.payload, ...claims}});
  assert.equal(withClaims({exp:person.now}).field, 'exp');
  assert.ok(withClaims({exp:person.now + 1, nbf:person.now}).allow);
  assert.equal(withClaims({nbf:person.now + 1}).field, 'nbf');
  assert.ok(withClaims({aud:['radio','gate']}).allow);
  for (const aud of ['gatehouse', 'Gate', ['cargo','gate-2']]) assert.equal(withClaims({aud}).field, 'aud');
  const old = visitor(perfect.slice(0,18));
  assert.equal(old.signature, true);
  assert.equal(inspect(old).field, 'kid');
  const unsupported = visitor(perfect.slice(0,17));
  assert.equal(unsupported.signature, null);
  assert.equal(inspect(unsupported).field, 'alg');
});

test('JWT choices change dialogue, the last visitor, the review record and five festival reports', () => {
  const change = (i:number) => firstWeek.with(i, !firstWeek[i]);
  for (const [decision, scene] of [[0,4],[6,10],[12,16],[18,19]]) {
    assert.notEqual(visitor(firstWeek.slice(0,scene)).line, visitor(change(decision).slice(0,scene)).line);
  }
  assert.equal(visitor(firstWeek.slice(0,20)).id, 'mio');
  const stopped = change(18).with(20, false);
  assert.equal(visitor(stopped.slice(0,20)).id, 'gen');
  const last = records(stopped).at(-1);
  assert.equal(last.field, 'aud');
  assert.equal(last.allow,last.granted);
  assert.deepEqual([firstWeek, change(0), stopped, change(19), change(20)].map(play => festivalResult(play)[0]),
    ['七つの灯り','霧の向こうの声','止まった汽笛','ふたりだけの放送','届かなかった一袋']);
});

test('JWT tickets verify only with the selected key, independently of policy and trust', async () => {
  for (const [i, allowed] of perfect.entries()) {
    const person = visitor(perfect.slice(0,i));
    const token = await issue(person);
    if (person.opaque) {
      assert.equal(token,slip);
      assert.equal(decode(token),null);
      for (const [issuer,kid] of ledger(person.day)) {
        assert.equal((await verify(token,issuer + '/' + kid,person.day)).checked,false);
      }
      continue;
    }
    const {header,payload} = decode(token);
    assert.deepEqual({header,payload}, {header:person.header,payload:person.payload});
    const selected = payload.iss + '/' + header.kid;
    const result = await verify(token,selected,person.day);
    if (header.alg === 'RS256') {
      assert.equal(result.valid, undefined);
      assert.equal(result.checked, false);
      continue;
    }
    assert.equal(result.checked,true);
    assert.equal(result.valid,person.signature);
    if (allowed) assert.ok(result.valid);
    const wrong = await verify(token,selected === 'akari/A1' ? 'nagi/N1' : 'akari/A1',person.day);
    assert.equal(wrong.valid,false);
    assert.equal(wrong.checked,false);
  }
  assert.equal(ledger(4)[0][2], '有効');
  assert.equal(ledger(5)[0][2], '失効');

});

test('nine political outcomes are reachable from passage decisions alone', () => {
  const paths: [string, number[]][] = [
    ['模範審査官', []], ['革命の夜', [24,39]], ['暴かれた真実', [21,26]],
    ['無血革命', [21,26,30,31]], ['内戦', [27,28]], ['粛清', [1,2,3,6,7]],
    ['亡命', [36]], ['名もなき英雄', [31]], ['凪の朝', [24]]
  ];
  for (const [title, changes] of paths) {
    const permits = perfect.map((pass,i) => changes.includes(i) ? !pass : pass);
    assert.equal(ending(permits)[0], title);
    assert.deepEqual(records(permits).map(r => r.allow), perfect);
  }
});

test('the uprising needs a network, the altered ticket and a working transmitter', async () => {
  const rebel = perfect.with(24,true).with(39,true);
  const log = records(rebel);
  assert.equal(log[39].field,'signature');
  assert.equal(log[39].allow,false);
  assert.equal(log[39].granted,true);
  assert.notEqual(newspaper(rebel.slice(0,36)), newspaper(perfect.slice(0,36)));
  for (const i of [24,33,39,41]) assert.notEqual(ending(rebel.with(i,false))[0],'革命の夜');
  const token = await issue(log[39].person);
  const [header,,proof] = token.split('.');
  const original = Buffer.from(JSON.stringify({...decode(token).payload,aud:'cargo'})).toString('base64url');
  assert.equal((await verify(token,'akari/A2',14)).valid,false);
  assert.equal((await verify([header,original,proof].join('.'),'akari/A2',14)).valid,true);
});

test('Mio presents an unreadable pass on day four without changing the rules or past saves', () => {
  const history = perfect.slice(0,10);
  const mio = visitor(history);
  assert.equal(mio.id, 'mio');
  assert.equal(inspect(mio).field, 'format');
  const sheet = person => checks(person).filter(row => row.key !== 'signature').map(row => [row.name,row.rule]);
  assert.deepEqual(sheet(mio),sheet(visitor(history.slice(0,9))));
  assert.deepEqual(visitor(perfect.slice(0,12)).payload.aud, ['cargo','gate']);
  const old = perfect.with(10,true);
  assert.equal(records(old,true)[10].allow,true);
  assert.equal(ending(old,'none',true)[0],'模範審査官');
  assert.equal(records(old)[10].allow,false);
});

test('hidden ferry requires keeping the slip through the search and choosing to board', () => {
  assert.ok(!slip.includes('.'));
  assert.equal(passage(11,'none'), null);
  assert.deepEqual(passage(21,'held')?.options.map(option => option[1]), ['surrendered','kept']);
  assert.deepEqual(passage(total,'kept')?.options.map(option => option[1]), ['stayed','used']);
  for (const state of ['none','refused','surrendered','stayed','used']) {
    assert.equal(passage(total,state), null);
    assert.equal(inspectPass(slip,total,state).active, false);
    if (state !== 'used') assert.deepEqual(ending(perfect,state), ending(perfect));
  }
  assert.equal(passage(21,'refused'),null);
  assert.equal(inspectPass(slip,total-1,'kept').active,false);
  assert.equal(inspectPass(slip+'x',total,'kept').active,false);
  assert.deepEqual(inspectPass(slip,total,'kept'),{active:true,scope:'ferry:board'});
  assert.equal(ending(perfect,'used')[0], '地図にない島');
});

test('slip saves restore only states consistent with the shift', () => {
  for (let count = 0; count <= total; count++) {
    assert.equal(restoreItem(count,undefined), 'none');
    assert.equal(restoreItem(count,'unknown'), 'none');
    assert.equal(restoreItem(count,'held'), count >= 11 && count <= 21 ? 'held' : 'none');
    assert.equal(restoreItem(count,'kept'), count >= 21 ? 'kept' : 'none');
    assert.equal(restoreItem(count,'used'), count === total ? 'used' : 'none');
  }
});
