import {ledger,issue,read,check,assessment,respond} from './proof.js';
import {routes} from './story.js';
import {days,times,people,itinerary,festival,tomorrow,ports,replay,tracks,sunset} from './voyage.js';

const $ = id => document.getElementById(id);
const key='jwt-appraiser.chart.v2';
const albumKey=key+'.album';
function save(name,value) {
  try {localStorage.setItem(name,JSON.stringify(value));}
  catch {$('storage').textContent='保存できません。この画面のまま続けてください。';}
}
function load(name) {
  try {return JSON.parse(localStorage.getItem(name));} catch {return null;}
}
function restore() {
  const data=load(key);
  try {
    const s=replay(data.log);
    if (data.night && (!data.log.length || data.log.length%3)) return;
    if (!Array.isArray(data.reports) || data.reports.length!==data.log.length ||
        data.reports.some(r=>typeof r!=='string')) return;
    if (data.sail && (data.log.length!==42 || s.boat!=='keep')) return;
    return data;
  } catch {return;}
}
const album=load(albumKey);
let book=Array.isArray(album)?album.filter(item=>typeof item==='string' && Object.hasOwn(ports,item)):[];
let game=restore()??{log:[],reports:[]};
let selected, generation=0;
let reports=[];
const tickets = new WeakMap();
function ticket(paper) {
  // Both presentations of the same one-use ticket share the original JWT.
  // After reload the saved boarding decision, not the bytes, identifies use.
  if (tickets.has(paper)) return tickets.get(paper);
  const value=issue(paper.kid,paper.sub,paper.fields,paper);
  if (paper.fields.jti) tickets.set(paper,value);
  return value;
}
let state,day,slot,visit;
const dialog=document.querySelector('dialog');

function update(next) {
  game=next;
  if (next.log.length===21) save(key+'.week',{log:next.log,reports:next.reports});
  save(key,game);
  render();
  $('story').focus({preventScroll:true});
  window.scrollTo(0,0);
}
function scene(title,person,line,text) {
  $('story').innerHTML=`<h2>${title}</h2><div class="talk"><svg aria-hidden="true" viewBox="0 0 32 32"><use href="./crew.svg#${person}"/></svg><div><b>${people[person]}</b><div>${line}</div></div></div><p>${text}</p>`;
}
function panel(title,text='') {
  $('work').innerHTML='<h3>'+title+'</h3><p>'+text+'</p>';
}
function button(label,fn) {
  const el=document.createElement('button');
  el.textContent=label;
  el.onclick=fn;
  $('work').append(el);
  return el;
}
function chart() {
  const finished=game.log.length===42;
  const status=tracks(state,day,finished);
  $('day').textContent=day+'日目';
  $('time').textContent=finished?'勤務終了':game.night?'夜':times[slot]+'　'+(slot+1)+'/3';
  $('sea').dataset.day=day;
  $('sea').dataset.slot=slot;
  $('sea').classList.toggle('night',!!game.night || finished);
  $('signals').hidden=!(day===7 && game.night && state.power==='light');
  $('sea').classList.toggle('sailed',!!game.log.length && !['deny','wait','shore','stop','close'].includes(game.log.at(-1)));
  const info = finished ? [ports[tomorrow(state).port][1],ports[tomorrow(state).port][1]] :
    state.trust==='close'?['認定に頼る運航を停止。再開には新しい合意が必要。','全便待機。個人の資格証だけでは再開できない。']:
    state.trust==='pair'?['冷蔵便も両岸の受領確認で運ぶ。','立会いの記録を両港で確かめる。']:
    day<3?['郵袋は船長に託せる。','灯ノ浦の乗船許可証で旅客を受け付ける。']:
    day<5?['今日の船長に袋だけ託せる。定期便の合意はまだない。','旅客協定は停止。引受は個別の便に限られる。']:
    [state.route==='wait'?'定期便は未合意。': '郵袋だけでも定期便で送れる。',routes[state.route][2]];
  $('crossings').replaceChildren();
  for (const choice of document.querySelectorAll('#work [data-path]')) {
    if (choice.dataset.path!==selected) continue;
    const link=document.createElement('button');
    link.textContent=choice.textContent;
    link.onclick=()=>choice.click();
    $('crossings').append(link);
  }
  document.querySelectorAll('[data-track]').forEach((el,i)=>{
    const id=el.dataset.track;
    el.textContent=(i?'旅客':'郵袋')+'　'+status[i];
    el.setAttribute('aria-pressed',String(selected===id));
    el.onclick=()=>{selected=selected===id?null:id;chart();};
    $(id).classList.toggle('live',!['未合意','停止','個別受付','個別確認','待機'].includes(status[i]));
    $(id).classList.toggle('selected',selected===id);
  });
  $('route').textContent=selected?info[selected==='mail'?0:1]:
    finished?'十四日間の航海を終えた':days[day-1]+'　／　'+(day<5?'航路を選んで条件を確認':state.trust?{cold:'冷蔵便を停止',pair:'両岸で確認',close:'全便停止'}[state.trust]:routes[state.route][0]);
  $('progress').value=game.log.length;
}
function decide() {
  const current=generation;
  if (visit.id==='action' && visit.options.blank) {
    $('story').insertAdjacentHTML('beforeend','<blockquote>臨時乗船にはあなたの引受が必要だ。当番表を待つと父の第一声は船の上で聞く。省けば、未確認の記録が残る。</blockquote>');
  }
  for (const [id,label] of Object.entries(visit.options)) {
    const el=button(label,()=>{
      if (current!==generation) return;
      const log=[...game.log,id];
      update({log,reports:[...game.reports,reports.join(' ／ ')],night:log.length%3===0});
    });
    if (['mail','sack','send','cargo'].includes(id)) el.dataset.path='mail';
    if (['escort','together','late','renew','signed','blank','pass'].includes(id)) el.dataset.path='escort';
  }
  chart();
}
function summary(paper) {
  const {kid,sub,fields,type}=paper;
  const parts=[ledger[kid][0],kid,sub];
  if (fields.exp) parts.push('期限 '+new Date(fields.exp*1000).toISOString().slice(11,16));
  if (fields.nbf) parts.push('開始 '+new Date(fields.nbf*1000).toISOString().slice(11,16));
  if (fields.aud) parts.push(Array.isArray(fields.aud)?'貨物・旅客':'貨物');
  if (type==='coupon') parts.push('売店用');
  if (fields.instruction) parts.push(fields.instruction);
  if (fields.jti) parts.push(fields.jti);
  return parts.join(' ／ ');
}
function inspect(index) {
  const current=generation;
  const paper=visit.papers[index];
  const {kid,holder,type}=paper;
  const title=type==='coupon'?'提示された券':type==='update'?'鍵更新通知':ledger[kid][1];
  const next=()=>index+1<visit.papers.length?button('もう一通を開く',()=>inspect(index+1)):decide();
  function failure() {
    if (current!==generation) return;
    panel('署名機が動きません','Web Crypto が使える HTTPS または localhost で開いてください。');
    button('もう一度試す',render);
  }
  panel(title,day===1?'デコードで券面を読めます。署名は別に確認してください。':'発行元と鍵番号を読み取ります。');
  if (index>0) {
    const prev=document.createElement('blockquote');
    prev.textContent=reports[index-1];
    $('story').append(prev);
  }
  button('JWT をデコードする',async event=>{
    event.target.disabled=true;
    try {
      const token=await ticket(paper);
      if (current!==generation) return;
      panel(title,summary(paper));
      const [head,body]=read(token);
      $('work').insertAdjacentHTML('beforeend',`<details><summary>JWT と読み取った内容</summary><code></code></details>
        <label>公開鍵台帳<select id="keys"><option value="">照合する鍵を選ぶ</option></select></label><p id="status" role="status">署名は未確認です。</p>`);
      $('work').querySelector('code').textContent=token+'\n'+JSON.stringify(head,null,2)+'\n'+JSON.stringify(body,null,2);
      const keys=$('keys');
      const ids=day<5?['A1','N1']:day<8?['A2','N1','A1']:['A2','N1','A1','S1','D1'];
      if (day>=12) ids.push('F1');
      if (day>=13) ids.push('G1');
      for (const id of ids) keys.add(new Option(ledger[id][0]+' / '+id+(day>=5 && id==='A1'?'（停止）':''),id));
      const verify=button('署名を検証する',async ()=>{
        verify.disabled=keys.disabled=true;
        try {
          const ok=await check(token,keys.value);
          if (generation!==current) return;
          if (keys.value!==kid) {
            $('status').textContent='鍵が違います。発行元と鍵番号を見直してください。';
            keys.disabled=verify.disabled=false;
            return;
          }
          verify.remove();
          $('status').textContent=kid+'　'+(ok?'署名一致。':'')+assessment(token,ok,day,[9,12,17][slot]);
          reports[index]=summary(paper)+'　'+$('status').textContent;
          if (visit.id==='inquiry') $('status').textContent+=' 窓の外でミオが手を振っている。手には昨日届いたはずの薬箱がある。';
          if (!holder || !ok) return next();
          const challenge=button('今回だけの合言葉で確かめる',async ()=>{
            challenge.disabled=true;
            try {
              const fresh=await respond(token,holder,paper.replay);
              if (generation!==current) return;
              challenge.remove();
              $('status').textContent+=fresh?' 今回の応答に成功。端末の鍵が使われた。':' 今回の応答には不一致。以前の返事は使えない。';
              reports[index]=summary(paper)+'　'+$('status').textContent;
              next();
            } catch {failure();}
          });
        } catch {failure();}
      });
      verify.disabled=true;
      keys.onchange=()=>{verify.disabled=!keys.value;};
    } catch {failure();}
  });
}

function finale() {
  const {port,letters}=tomorrow(state);
  const [title,text]=ports[port];
  if (!book.includes(port)) {
    book.push(port);
    save(albumKey,book);
  }
  scene(title,'noa','「明日の当番が来たよ。あなたの席から、同じ灯りを見てる」',text);
  for (const [name,letter] of letters) {
    $('story').insertAdjacentHTML('beforeend','<blockquote><b>'+name+'</b><br>'+letter+'</blockquote>');
  }
  if (state.boat==='keep' && !game.sail) {
    panel('時刻表にない船','桟橋の奥に迎えの船がいる。端末は名前を聞かない。あなたの手には、四日目の紙片がある。');
    button('紙片を提示して乗る',()=>update({...game,sail:'board'}));
    button('岸に残る',()=>update({...game,sail:'stay'}));
    return;
  }
  if (game.sail==='board') {
    panel('地図にない島','端末に「この船への乗船可」と灯った。あなたの名前は最後まで聞かれなかった。夜明け、迎えてくれたのはミオだった。「今度は私があなたを通す番ね」');
  } else {
    panel('次の当番へ',state.boat==='copy'?'ゲンが写しを次の船へ持っていく。':'あなたは机に日誌を置いた。次の人が最初に開いたのは、三日目の頁だった。');
  }
  $('work').insertAdjacentHTML('beforeend','<p>今日、あなたはその人を通しました。さて、明日も通れるようになりましたか？</p>');
  button('航海日誌を開く　港の結末 '+book.length+' / 6',journal);
  button('八日目から別の道を試す',secondWeek);
  button('初日から遊ぶ',restart);
}
function render() {
  generation++;
  reports=[];
  selected=null;
  state=replay(game.log);
  const count=game.log.length;
  const index=game.night?count-1:count;
  day=Math.min(14,Math.floor(index/3)+1);
  slot=index%3;
  visit=itinerary(state)[index];
  $('work').replaceChildren();
  chart();
  if (count===42) return finale();
  if (game.night) {
    if (day===7) {
      const e=festival(state);
      scene(e.title,'mio',e.line,e.text+' '+e.reach);
      panel('次の当番へ',e.record+'<br>'+e.handover+'<br><br>机に一通の封筒が届いた。');
      button('封筒を開ける　八日目へ',()=>update({...game,night:false}));
    } else {
      scene(days[day-1],visit.person,'「'+visit.line+'」',sunset(day,state));
      panel('今夜の航海日誌',itinerary(state).slice(count-3,count).map(v=>people[v.person]+'　'+v.options[state[v.id]]).join('<br>'));
      button('翌朝へ　'+days[day],()=>update({...game,night:false}));
    }
    return;
  }
  scene(visit.title,visit.person,'「'+visit.line+'」',visit.text);
  if (visit.papers.length) inspect(0);
  else {
    panel(visit.id==='action'?'最終便の判断':'あなたの判断');
    if (visit.id==='slip') {
      const inspectSlip=button('紙片を JWT として読む',()=>{
        inspectSlip.remove();
        $('work').querySelector('p').textContent='この港の署名付き JWT の形式ではありません。船で使えるかは不明です。';
        decide();
      });
      return;
    }
    decide();
  }
}

function journal() {
  $('log').innerHTML='<p>航路を選ぶと協定の範囲が分かります。記録はこのブラウザで自動保存されます。日誌は鑑定士個人の回想で、提出できる港の控えとは別です。</p>';
  function entry(title,text) {
    const h=document.createElement('h3'), p=document.createElement('p');
    h.textContent=title;
    p.textContent=text;
    $('log').append(h,p);
  }
  if (book.length) {
    for (const id of book) entry(...ports[id]);
  }
  const entries=itinerary(state);
  for (let i=game.log.length-1;i>=0;i--) {
    const v=entries[i];
    const evidence=game.reports[i];
    entry((Math.floor(i/3)+1)+'日目 '+times[i%3]+'　'+people[v.person],
      (evidence?evidence+'　':'')+v.options[game.log[i]]);
  }
  $('week').hidden=!book.length;
  dialog.showModal();
  dialog.scrollTop=0;
}
function restart() {
  if (!confirm('海図版の現在の進行を初日に戻しますか？　見つけた港の結末は残ります。')) return;
  dialog.close();
  update({log:[],reports:[]});
}
function secondWeek() {
  const week=load(key+'.week');
  if (week?.log?.length!==21 || !Array.isArray(week.reports) || week.reports.length!==21 ||
      week.reports.some(r=>typeof r!=='string')) return;
  try { replay(week.log); } catch {return;}
  if (!confirm('直近に終えた七日間を引き継ぎ、八日目から始め直しますか？')) return;
  dialog.close();
  update({log:week.log,reports:week.reports});
}
$('reset').onclick=restart;
$('week').onclick=secondWeek;
$('journal').onclick=journal;
render();
