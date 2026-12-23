import {test} from 'node:test';
import assert from 'node:assert/strict';
import {itinerary,days,replay,festival,tomorrow,ports,tracks} from '../chart/voyage.js';
import {issue,check,assessment,respond} from '../chart/proof.js';

function journey(plan:Record<string,string>={}) {
  const log:string[]=[];
  const state:Record<string,string>={};
  for (let i=0;i<42;i++) {
    const v=itinerary(state)[i];
    const choice=plan[v.id]??Object.keys(v.options)[0];
    assert.ok(Object.hasOwn(v.options,choice),v.id+' '+choice);
    log.push(choice);
    state[v.id]=choice;
  }
  assert.deepEqual(replay(log),state);
  return {log,state};
}

test('three visits per day, a stable week boundary and only reachable actions',()=>{
  const {log,state}=journey();
  assert.equal(days.length,14);
  assert.equal(itinerary(state).length,42);
  assert.equal(new Set(itinerary(state).map(v=>v.id)).size,42);
  assert.deepEqual(replay([]),{});
  assert.equal(festival(replay(log.slice(0,21))).title,'丸のところで');
  assert.throws(()=>replay([...log,'stop']));
  for (const [i,value] of [[20,'blank'],[32,'call'],[36,'copy']] as const) {
    const bad=log.slice();
    bad[i]=value;
    assert.throws(()=>replay(bad));
  }
  const {state:s}=journey({slip:'return',logs:'short',line:'union',privacy:'full'});
  assert.equal(s.boat,'stay');
  assert.equal(s.audit,'call');
  assert.ok(!Object.hasOwn(itinerary(s)[35].options,'pair'));
  assert.ok(!tomorrow(s).letters.some(([t])=>t==='宛先のない封筒'));
});

test('all six ports can be reached through ordinary decisions, independently of boarding',()=>{
  const plans:Record<string,string>[]=[
    {dispatch:'stop'}, {}, {share:'limit'}, {share:'refuse',rule:'joint'},
    {share:'limit',rule:'local'}, {share:'refuse',rule:'joint',pact:'single'}
  ];
  const seen=new Set();
  for (const plan of plans) {
    const {state}=journey(plan);
    const {port,closed}=tomorrow(state);
    assert.equal(tracks(state,14,true)[0]==='待機',closed);
    assert.equal(tomorrow(journey({...plan,boat:'submit'}).state).port,port);
    seen.add(port);
  }
  assert.deepEqual(seen,new Set(Object.keys(ports)));
  assert.equal(tomorrow(journey({trust:'close',dispatch:'post'}).state).port,'bay');
  assert.equal(tomorrow(journey({trust:'close',dispatch:'air',rule:'joint',share:'limit'}).state).port,'circle');
});

test('the three comparable broadcasts leave different authority for tomorrow',()=>{
  const paths=['mail','escort','wait'].map(route=>journey({route,power:'light',action:route==='escort'?'together':'signed'}).state);
  assert.equal(new Set(paths.map(s=>festival(s).title)).size,1);
  assert.equal(new Set(paths.map(s=>festival(s).handover)).size,3);
  assert.deepEqual(tracks(paths[1],3),['個別受付','停止']);
  assert.deepEqual(tracks({...paths[1],trust:undefined},5),['定期便','同行可']);
  assert.ok(tomorrow(journey({power:'light',action:'blank'}).state).letters.some(([t])=>t==='空いた一行'));
});

test('signed claims, key authority, time and device response are separate',async()=>{
  const list=itinerary(journey().state);
  const assess=async(i:number,j=0)=>{
    const p=list[i].papers[j];
    const token=await issue(p.kid,p.sub,p.fields,p);
    const valid=await check(token,p.kid);
    return {valid,result:assessment(token,valid,1+Math.floor(i/3),[9,12,17][i%3])};
  };
  assert.match((await assess(1)).result,/期限/);
  assert.equal((await assess(2)).valid,false);
  assert.match((await assess(3)).result,/開始前/);
  assert.doesNotMatch((await assess(4)).result,/開始前/);
  assert.match((await assess(9)).result,/貨物/);
  assert.match((await assess(13)).result,/漏えい/);
  assert.match((await assess(15)).result,/引換券/);
  assert.equal(list[21].papers[0].kid,'D1');
  assert.equal((await assess(22)).valid,true);
  assert.match((await assess(22)).result,/権限がない/);
  assert.match((await assess(22,1)).result,/保全局/);
  assert.equal(list[24].papers[0].fields.jti,list[26].papers[0].fields.jti);
  const token=await issue('A2','灯台守',{},{holder:'灯台守'});
  assert.ok(await respond(token,'灯台守'));
  assert.equal(await respond(token,'灯台守',true),false);
  assert.equal(await respond(token,'ミオ'),false);
});
