import {agreement} from './desk.js';
import {assess,sampleRows,theories,replies,inquiryClock,impact,operations} from './operations.js';

function box(root,title) {
  const section=document.createElement('section');
  section.className='board';
  const heading=document.createElement('h3');
  heading.textContent=title;
  section.append(heading);
  root.append(section);
  return section;
}
function line(section,text) {
  const p=document.createElement('p');
  p.textContent=text;
  section.append(p);
  return p;
}
function select(root,label,values,chosen,update) {
  const caption=document.createElement('label');
  caption.textContent=label;
  const input=document.createElement('select');
  for (const [key,text] of Object.entries(values)) input.add(new Option(text,key));
  input.value=chosen;
  input.onchange=()=>update(input.value);
  caption.append(input);
  root.append(caption);
}
export function questions(root,data,save) {
  const section=box(root,'無線室　／　任意の照会');
  const clock=line(section,'');
  const calls=document.createElement('div');
  section.append(calls);
  const notes=line(section,'');
  notes.setAttribute('role','status');
  function refresh() {
    const {time,missed}=inquiryClock(data);
    clock.textContent=time+(missed?'　当日便の予約は締切。発送は明朝。':
      '　当日便の予約は10:30まで。照会は一件一時間。資料を読む間は進みません。');
    notes.textContent=data.calls.map(id=>replies[id][1]).join(' ');
    for (const el of calls.children) el.disabled=missed || data.calls.includes(el.value);
  }
  for (const [id,[name]] of Object.entries(replies)) {
    const el=document.createElement('button');
    el.value=id;
    el.textContent=name;
    el.onclick=()=>{data.calls.push(id);save();refresh();};
    calls.append(el);
  }
  refresh();
  select(section,'いまの見立て（確定ではない）',theories,data.theory,value=>{
    data.theory=value;
    save();
  });
}

export function editor(root,state,data,save) {
  const section=box(root,'別桟橋の同行規則');
  const enabled=agreement(state)==='escort';
  line(section,'必須　凪島郵便局の配達員資格・署名一致・期限内・有効な同行協定。分からなければ窓口へ。');
  if (!enabled) line(section,'今は同行協定がない。条件を試せるが、実際の乗船はすべて手動になる。');
  const required=state.witness==='direct';
  if (required) {
    data.duty=true;
    line(section,'昼便を根拠に結んだ協定では、当番照合を外せない。');
  } else if (enabled) line(section,'別桟橋だけは両港の試行区。通常の当番照合を外す場合、あなたが一括で引き受ける。');
  const controls=document.createElement('div');
  section.append(controls);
  const result=document.createElement('div');
  result.className='samples';
  result.setAttribute('aria-live','polite');
  function refresh() {
    result.replaceChildren();
    for (const row of sampleRows(state)) {
      const why=assess(state,data,row);
      line(result,row.name+'　'+row.then+' → '+(why?'手動（'+why+'）':'同行許可'));
    }
    line(result,data.local?'独立確認が必要。局員のいない便は窓口で待つ。':
      data.duty?'海郵連が認定した当番表に頼る。':'非番の人でも、残りの条件がそろえば通れる。');
  }
  for (const [id,label] of [['duty','当番表に載っている'],['bag','郵袋を持っている'],['local','局員も現地で確認']]) {
    const el=document.createElement('button');
    el.disabled=required && id==='duty';
    el.textContent=label;
    el.setAttribute('aria-pressed',String(data[id]));
    el.onclick=()=>{
      data[id]=!data[id];
      el.setAttribute('aria-pressed',String(data[id]));
      save();
      refresh();
    };
    controls.append(el);
  }
  line(section,'三日目の記録で試す　当時 → 今の案');
  section.append(result);
  refresh();
}

export const responses={pause:'端末を止めて全員を窓口へ',review:'過去の便を調べ、今後は局員も立会い',continue:'現行の条件を維持する'};
export function incident(root,s,data,save) {
  const section=box(root,'別桟橋　／　六日目の規則を再点検');
  line(section,impact(s,data));
  const {affected,identifiable}=operations(s,data);
  if (identifiable) {
    line(section,'照会できる便　'+affected.map(row=>row.day+'日目').join('・'));
  }
  if (data.running) {
    select(section,'端末の扱い（全便停止が優先）',responses,data.response??'pause',id=>{
      data.response=id;
      save();
    });
  } else line(section,'手動受付を継続。');
}
