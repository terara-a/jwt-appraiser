import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canAssist,investigation,finding,agreement,preview} from '../chart/desk.js';
import {itinerary,replay,festival,tomorrow,tracks} from '../chart/voyage.js';

function play(plan:Record<string,string>={}) {
  const log:string[]=[];
  const state:Record<string,string>={};
  const learned:string[]=[];
  let manual=0,auto=0;
  for (let i=0;i<42;i++) {
    const visit=itinerary(state)[i];
    const choice=plan[visit.id]??Object.keys(visit.options)[0];
    assert.ok(Object.hasOwn(visit.options,choice),visit.id);
    const day=Math.floor(i/3)+1;
    for (const paper of visit.papers) {
      if (canAssist(paper,day,learned,[])) auto++;
      else manual++;
      if (!paper.damaged && !paper.type) learned.push(paper.kid);
    }
    state[visit.id]=choice;
    log.push(choice);
  }
  assert.deepEqual(replay(log),state);
  return {state,manual,auto};
}

test('assistance learns an issuer key but never clears a new purpose or suspended key',()=>{
  const paper={kid:'A1'};
  assert.equal(canAssist(paper,1,['A1'],[]),false);
  assert.equal(canAssist(paper,2,[],[]),false);
  assert.equal(canAssist(paper,2,['A1'],[]),true);
  assert.equal(canAssist(paper,2,['A1'],['A1']),false);
  assert.equal(canAssist(paper,5,['A1'],[]),false);
  assert.equal(canAssist({kid:'A2'},5,['A1'],[]),false);
  assert.equal(canAssist({kid:'A2',type:'coupon'},6,['A2'],[]),false);
  const {manual,auto}=play();
  assert.deepEqual([manual,auto],[13,13]);
});

test('a comparison is order independent and one receipt supports two different leads',()=>{
  const {state}=play();
  for (const v of itinerary(state)) {
    const file=investigation(v.id,state);
    if (!file) continue;
    const [a,b]=file.match;
    assert.equal(finding(file,[a]),undefined);
    assert.equal(finding(file,[b,a])?.choice,file.choice);
    assert.ok(Object.hasOwn(v.options,file.choice));
  }
  const file=investigation('inquiry',state);
  assert.equal(finding(file,[0,1])?.choice,'manifest');
  assert.equal(finding(file,[0,2])?.choice,'trace');
  assert.equal(finding(file,[1,2]),undefined);
  assert.ok(!tomorrow(play({inquiry:'manifest',medicine:'wait'}).state).letters.some(([t])=>t==='欠航の日の船長'));
  assert.ok(tomorrow(play({inquiry:'manifest',medicine:'staff'}).state).letters.some(([t])=>t==='欠航の日の船長'));
  assert.notEqual(investigation('repeat',{theft:'deny'}).clue,investigation('repeat',{theft:'use'}).clue);
});

test('a single crossing need not become a permanent escort agreement',()=>{
  const {state}=play({route:'escort',witness:'bags',power:'light'});
  assert.equal(state.route,'escort');
  assert.equal(agreement(state),'mail');
  assert.equal(festival(state).title,'丸のところで');
  assert.equal(itinerary(state)[20].options.together,undefined);
  assert.equal(preview('witness','bags',state)[1],'個別確認');
  assert.ok(!tomorrow(state).letters.some(([t])=>t==='余白から始まった便'));
  assert.equal(agreement(play({route:'escort',witness:'defer'}).state),'wait');
});

test('a new route needs either the captain introduction or independent reinspection',()=>{
  const old=play({route:'wait',noon:'deny',line:'union'}).state;
  assert.equal(itinerary(old)[8].options.relay,undefined);
  assert.equal(itinerary(old)[35].options.bridge,undefined);
  const {state}=play({route:'wait',witness:'relay',clinic:'challenge',line:'union',trust:'bridge'});
  assert.equal(agreement(state),'mail');
  assert.equal(tracks(state,12)[0],'中継便');
  assert.ok(tomorrow(state).letters.some(([t])=>t==='三つ目の港'));
});
