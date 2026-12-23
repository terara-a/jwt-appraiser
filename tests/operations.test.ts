import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalize,inquiryClock,deliveryNote,assess,sampleRows,operations,aftermath,disclosure} from '../chart/operations.js';

const port={route:'escort',witness:'brief',merchant:'cargo',logs:'names',medicine:'send'};
const rule=normalize({running:true});

test('radio time advances only on distinct calls and preserves their order',()=>{
  const saved=normalize({calls:['radio','unknown','radio','captain','office'],theory:'error'});
  assert.deepEqual(saved.calls,['radio','captain']);
  assert.equal(saved.theory,'error');
  assert.deepEqual(inquiryClock(saved),{time:'11:00',missed:true});
  assert.match(deliveryNote(port,saved),/翌朝/);
  assert.match(deliveryNote({...port,medicine:'wait'},saved),/港に残った/);
  assert.match(deliveryNote(port,normalize({calls:['office']})),/夕方/);
  assert.match(deliveryNote({...port,notice:'hold'},rule),/翌朝/);
  assert.match(deliveryNote({...port,notice:'hold',inquiry:'manifest',medicine:'staff'},rule),/夕方/);
});

test('rehearsal enforces credential and agreement even when optional checks are off',()=>{
  const [mio,kai,gen]=sampleRows(port);
  const relaxed=normalize({bag:false,duty:false});
  assert.equal(assess(port,rule,mio),'');
  assert.equal(assess(port,rule,kai),'当番外');
  assert.equal(assess(port,relaxed,kai),'');
  assert.equal(assess({...port,witness:'direct'},relaxed,kai),'当番外');
  assert.equal(assess({...port,witness:'bags'},relaxed,mio),'同行協定なし');
  for(const row of [gen,{...mio,type:'旅客'},{...mio,issuer:'別の局'},{...mio,current:false},{...mio,signature:false}])
    assert.equal(assess(port,relaxed,row),'資格を確認できない');
});

test('the incident depends on the deployed conditions and retained records',()=>{
  assert.equal(operations(port,normalize()).automatic.length,0);
  assert.deepEqual(operations(port,rule).affected.map(r=>r.day),[8,11]);
  assert.equal(operations(port,{...rule,duty:false,bag:false}).affected.length,4);
  const witnessed=operations(port,{...rule,local:true});
  assert.equal(witnessed.automatic.length,1);
  assert.equal(witnessed.affected.length,0);
  const review={...rule,response:'review'};
  assert.match(aftermath(port,review),/本人に確認/);
  assert.match(disclosure(port,review),/開いた 2 件/);
  assert.match(disclosure({...port,logs:'short'},review),/人数だけ/);
  assert.equal(disclosure(port,normalize()),'');
  assert.match(aftermath({...port,logs:'short'},review),/名前は残っていない/);
  assert.match(aftermath({...port,trust:'close'},review),/全便停止/);
});
