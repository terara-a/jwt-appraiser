import {normalize,theories,inquiryClock,operations,deliveryNote,aftermath,disclosure} from './operations.js';
import {editor,questions,incident,responses} from './panels.js';
import {agreement,canAssist,investigation,finding,wish,role,preview} from './desk.js';
import {ledger,issue,read,check,assessment,respond} from './proof.js';
import {routes} from './story.js';
import {days,times,people,itinerary,festival,tomorrow,ports,replay,tracks,sunset} from './voyage.js';

const $ = id => document.getElementById(id);
const key='jwt-appraiser.chart.v2';
const albumKey=key+'.album';
const exercises={3:'航路をひらく',6:'規則を組む',8:'薬箱を調べる',12:'影響を調べる'};
const requested=Number(new URLSearchParams(location.search).get('day'));
const trial=Object.hasOwn(exercises,requested)?requested:0;
function sample(day) {
  const log=[];
  const plan={route:'escort',witness:'brief',logs:'short'};
  const end=day===6?18:(day-1)*3;
  for (let i=0;i<end;i++) {
    const v=itinerary(replay(log))[i];
    log.push(plan[v.id]??Object.keys(v.options)[0]);
  }
  return {log,reports:log.map(()=>''),night:day===6,ops:{running:day===12}};
}
function save(name,value) {
  if (trial) return;
  try {localStorage.setItem(name,JSON.stringify(value));}
  catch {$('storage').textContent='保存できません。この画面のまま続けてください。';}
}
function load(name) {
  if (trial) return null;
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
let game=trial?sample(trial):restore()??{log:[],reports:[]};
let ops=normalize(game.ops);
function remember() { save(key,{...game,ops}); }
const preferences=key+'.manual';
const stored=load(preferences);
const manual=Array.isArray(stored)?stored.filter(id=>Object.hasOwn(ledger,id)):[];
let selected,plan,generation=0;
let known=[];
let learned=[];
function settings() {
  const box=$('assist');
  box.replaceChildren();
  box.hidden=!known.length;
  if (box.hidden) return;
  box.innerHTML='<summary>自動照合の設定</summary><p>一度確かめた鍵で次の券から署名を照合します。新しい用途と停止済みの鍵は手動です。乗船は自分で決めます。</p>';
  for (const id of known) {
    const label=document.createElement('label');
    const toggle=document.createElement('input');
    toggle.type='checkbox';
    toggle.disabled=id==='A1' && day>=5;
    toggle.checked=!toggle.disabled && !manual.includes(id);
    toggle.onchange=()=>{
      if (toggle.checked) manual.splice(manual.indexOf(id),1);
      else manual.push(id);
      save(preferences,manual);
    };
    label.append(toggle,ledger[id][0]+' / '+id+(toggle.disabled?'（停止）':''));
    box.append(label);
  }
}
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
  game={...next,ops};
  if (next.log.length===21) save(key+'.week',{log:next.log,reports:next.reports,known:next.known,ops});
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
  const draft=plan && preview(visit.id,plan,state);
  const status=draft || tracks(state,day,finished);
  const relay= draft ? ['bridge','relay'].includes(plan) : !finished && (state.trust==='bridge'||(state.witness==='relay' && day>=5 && !['close','pair'].includes(state.trust)));
  $('sea').classList.toggle('relay',relay);
  $('sea').classList.toggle('draft',!!draft);
  $('goal').textContent=finished?'一人を通すのは、あなたの判断。明日も誰かが渡れるようにするのは、あなたの設計。':role(day)+'　／　'+wish(day,slot);
  $('day').textContent=day+'日目';
  $('time').textContent=finished?'勤務終了':game.night?'夜':times[slot]+'　'+(slot+1)+'/3';
  $('sea').dataset.day=day;
  $('sea').dataset.slot=slot;
  $('sea').classList.toggle('night',!!game.night || finished);
  $('signals').hidden=!(day===7 && game.night && state.power==='light');
  $('sea').classList.toggle('sailed',!!game.log.length && !['deny','wait','shore','stop','close'].includes(game.log.at(-1)));
  const info = finished ? [ports[tomorrow(state).port][1],ports[tomorrow(state).port][1]] :
    state.trust==='close'?['認定に頼る運航を停止。再開には新しい合意が必要。','全便待機。個人の資格証だけでは再開できない。']:
    state.trust==='bridge'?['薬は白波島で積み替える。中継港にも控えが残る。','乗船には立会いが必要。']:
    state.trust==='pair'?['冷蔵便も両岸の受領確認で運ぶ。','立会いの記録を両港で確かめる。']:
    day<3?['郵袋は船長に託せる。','灯ノ浦の乗船許可証で旅客を受け付ける。']:
    day<5?['今日の船長に袋だけ託せる。定期便の合意はまだない。','旅客協定は停止。引受は個別の便に限られる。']:
    [agreement(state)==='wait'?'定期便は未合意。': '郵袋だけでも定期便で送れる。',routes[agreement(state)][2]];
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
    el.onclick=()=>{
      const plans=[...document.querySelectorAll('.plans button')];
      if (plans.length) {
        const options=plans.filter(option=>option.dataset.trackFor===id);
        if (options.length) {
          const pos=options.findIndex(option=>option.getAttribute('aria-pressed')==='true');
          options[(pos+1)%options.length].click();
          return;
        }
      }
      selected=selected===id?null:id;
      chart();
    };
    $(id).classList.toggle('live',!['未合意','停止','個別受付','個別確認','待機'].includes(status[i]));
    $(id).classList.toggle('selected',selected===id);
  });
  $('route').textContent=draft?'計画中　'+draft[2]:selected?info[selected==='mail'?0:1]:
    finished?'十四日間の航海を終えた':days[day-1]+'　／　'+(day<5?'航路を選んで条件を確認':state.trust?{cold:'冷蔵便を停止',pair:'両岸で確認',bridge:'白波島で中継',close:'全便停止'}[state.trust]:routes[agreement(state)][0]);
  $('progress').value=game.log.length;
}
function evidence(file,choose) {
  const board=document.createElement('section');
  board.className='board';
  board.innerHTML='<h3>調べるものを二つ選ぶ</h3><div></div><p role="status">資料を照らし合わせると、別の手が見つかることがあります。</p>';
  const cards=board.querySelector('div');
  const note=board.querySelector('p');
  const pair=[];
  const found=new Set();
  file.cards.forEach(([label],i)=>{
    const el=document.createElement('button');
    el.textContent=label;
    el.setAttribute('aria-pressed','false');
    el.onclick=()=>{
      if (pair.includes(i)) pair.splice(pair.indexOf(i),1);
      else {
        if (pair.length===2) pair.shift();
        pair.push(i);
      }
      for (const [j,card] of [...cards.children].entries()) {
        card.setAttribute('aria-pressed',String(pair.includes(j)));
      }
      note.textContent=pair.map(j=>file.cards[j][1]).join(' ／ ') || '別の資料を選べます。';
      const result=finding(file,pair);
      if (result) {
        note.textContent+='　'+result.clue;
        if (!found.has(result.choice)) {
          found.add(result.choice);
          reports.push(file.cards.filter((_,j)=>pair.includes(j)).map(([title])=>title).join(' × '));
          const option=button(visit.options[result.choice],()=>choose(result.choice));
          option.className='discovery';
          option.scrollIntoView({block:'nearest'});
        }
      } else if (pair.length===2) {
        note.textContent+='　'+'別の資料とも比べられます。';
      }
    };
    cards.append(el);
  });
  $('work').append(board);
}

function propose(choose) {
  const plans=document.createElement('div');
  plans.className='plans';
  $('work').append(plans);
  const note=document.createElement('p');
  note.setAttribute('role','status');
  note.textContent='案を選ぶと海図に反映されます。確定前に比べられます。';
  $('work').append(note);
  const confirmPlan=button(visit.id==='witness'?'両港へ提案を送る':'この航路で運用する',()=>choose(plan));
  confirmPlan.disabled=true;
  for (const [id,label] of Object.entries(visit.options)) {
    const el=document.createElement('button');
    el.textContent=label;
    el.dataset.trackFor=visit.id==='trust'?
      (['cold','bridge'].includes(id)?'mail':'escort'):
      (['bags','relay'].includes(id) || (state.route!=='escort' && id==='brief')?'mail':'escort');
    el.setAttribute('aria-pressed','false');
    el.onclick=()=>{
      plan=id;
      selected=el.dataset.trackFor;
      for (const item of plans.children) item.setAttribute('aria-pressed',String(item===el));
      const [mail,escort,detail]=preview(visit.id,id,state);
      note.textContent='郵袋　'+mail+' ／ 旅客　'+escort+'。'+detail;
      confirmPlan.disabled=false;
      chart();
    };
    plans.append(el);
  }
  chart();
  $('route').textContent='海図で郵袋か旅客を選ぶと、その航路の案を切り替えられます。';
}

function decide() {
  const current=generation;
  function choose(id) {
    if (current!==generation) return;
    if (visit.id==='inquiry') reports.push('見立て「'+theories[ops.theory]+'」　照会 '+ops.calls.length+' 件');
    if (visit.id==='trust' && ops.running) {
      ops.response??='pause';
      reports.push('別桟橋　'+responses[ops.response]);
    }
    const log=[...game.log,id];
    update({log,known:[...new Set([...known,...learned])],reports:[...game.reports,reports.join(' ／ ')],night:log.length%3===0});
  }
  if (visit.id==='trust') incident($('story'),state,ops,remember);
  if (['witness','trust'].includes(visit.id)) return propose(choose);
  if (visit.id==='inquiry') questions($('story'),ops,remember);
  if (visit.id==='action' && visit.options.blank) {
    $('story').insertAdjacentHTML('beforeend','<blockquote>臨時乗船にはあなたの引受が必要だ。当番表を待つと父の第一声は船の上で聞く。省けば、未確認の記録が残る。</blockquote>');
  }
  const file=investigation(visit.id,state);
  if (file) evidence(file,choose);
  for (const [id,label] of Object.entries(visit.options)) {
    if (file?.choice===id || file?.alternate?.choice===id) continue;
    const el=button(label,()=>choose(id));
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
  const automatic=canAssist(paper,day,known,manual);
  async function decode() {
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
      async function verifySignature() {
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
          if (ok && !type) learned.push(kid);
          const status=assessment(token,ok,day,[9,12,17][slot]);
          const investigating=investigation(visit.id,state);
          $('status').textContent=(automatic?'自動照合　':'')+kid+'　'+(ok?'署名一致。':'')+(ok && investigating?'':status);
          reports[index]=summary(paper)+'　'+$('status').textContent;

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
      }
      const verify=button('署名を検証する',verifySignature);
      if (automatic) {
        keys.value=kid;
        keys.parentElement.hidden=true;
        await verifySignature();
      } else {
        verify.disabled=true;
        keys.onchange=()=>{verify.disabled=!keys.value;};
      }
    } catch {failure();}
  }
  if (automatic) {
    panel(title,'自動照合中…');
    decode();
  } else {
    button('JWT をデコードする',event=>{
      event.target.disabled=true;
      decode();
    });
  }
}

function finale() {
  const {port,letters}=tomorrow(state);
  const [title,text]=ports[port];
  if (ops.response) letters.push(['別桟橋の翌朝',aftermath(state,ops)]);
  if (ops.calls.length || ops.theory!=='unknown')
    letters.push(['ユイの取材帳','あの朝の見立ては「'+theories[ops.theory]+'」。記録の書き換えは分かった。誰が何のためにしたのかは、まだ紙面に書けない。']);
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
  learned=[];
  known=Array.isArray(game.known)?game.known.filter(id=>typeof id==='string' && Object.hasOwn(ledger,id)):[];
  selected=null;
  plan=null;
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
    if (trial && day===trial && day!==6) {
      const note=day===8?deliveryNote(state,ops):day===12?aftermath(state,ops):preview('witness',state.witness,state)[2];
      scene(exercises[trial],'noa','「この先を、次の当番はどうするだろう」',note);
      panel('この場面の終わり',sunset(day,state));
      button('もう一度試す',()=>location.reload());
      return;
    }
    if (day===6) {
      scene('別桟橋の灯','noa','「いつもの判断、端末に教えてみない？　朝の別桟橋を任せられたら、私も放送室へ戻れるよ」',
        sunset(day,state)+' 八日目から十一日目までの別桟橋で試せる。条件に合わない人は係に引き継ぐ。');
      panel('条件を選び、過去の三人で試す');
      editor($('work'),state,ops,remember);
      function start(running) {
        ops.running=running;
        if (trial) {
          panel('四便を試算した結果','この規則で自動同行になるのは '+operations(state,ops).automatic.length+' 件。ほかは窓口に回ります。');
          button('条件を組み直す',render);
        } else update({...game,night:false});
      }
      if (agreement(state)==='escort') button('別桟橋に規則を託す',()=>start(true));
      button('窓口で一件ずつ確認する',()=>start(false));
      return;
    }
    if (day===7) {
      const e=festival(state);
      scene(e.title,'mio',e.line,e.text+' '+e.reach);
      panel('次の当番へ',e.record+'<br>'+e.handover+'<br><br>机に一通の封筒が届いた。');
      button('封筒を開ける　八日目へ',()=>update({...game,night:false}));
    } else {
      const note=day===8?deliveryNote(state,ops):day===12?aftermath(state,ops):'';
      scene(days[day-1],visit.person,'「'+visit.line+'」',sunset(day,state)+note);
      if (day>=8 && day<=11 && ops.running) {
        const passed=operations(state,ops).automatic.some(item=>item.day===day);
        $('story').insertAdjacentHTML('beforeend','<blockquote>別桟橋の朝便　'+(passed?'設定した規則で同行を許可。':'端末から窓口へ。係が個別に確認した。')+'</blockquote>');
      }
      panel('今夜の航海日誌',itinerary(state).slice(count-3,count).map(v=>people[v.person]+'　'+v.options[state[v.id]]).join('<br>'));
      button('翌朝へ　'+days[day],()=>update({...game,night:false}));
    }
    return;
  }
  scene(visit.title,visit.person,'「'+visit.line+'」',visit.text);
  if (visit.id==='share') {
    const note=disclosure(state,ops);
    if (note) $('story').insertAdjacentHTML('beforeend','<blockquote>'+note+'</blockquote>');
  }
  if (visit.id==='medicine') {
    const note=inquiryClock(ops).missed?'照会の間に予約が締め切られた。今からの発送は明朝になる。':
      state.notice==='hold' && state.inquiry!=='manifest'?'鍵の再照会で、到着は明朝になる。':'夕方の枠は確保できた。中継や直接交渉を選ぶと到着は明朝になる。';
    $('story').insertAdjacentHTML('beforeend','<blockquote>朝の見立て　'+theories[ops.theory]+'<br>'+note+'</blockquote>');
  }
  if (visit.id==='repair') $('story').insertAdjacentHTML('beforeend','<blockquote>ノア「昨日覚えた鍵は、次から自動で照合するよ。航海日誌で切り替えられるからね」</blockquote>');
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
  if (game.log.length>=18 && !trial) {
    const p=document.createElement('p');
    p.textContent='別桟橋　'+(ops.running?'同行規則　'+[ops.duty?'当番照合':'当番不問',ops.bag?'郵袋必須':'郵袋不問',ops.local?'局員立会い':'立会い不要'].join('・'):'手動審査');
    $('log').append(p);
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
  settings();
  $('week').hidden=!book.length;
  dialog.showModal();
  dialog.scrollTop=0;
}
function restart() {
  if (!confirm('海図版の現在の進行を初日に戻しますか？　見つけた港の結末は残ります。')) return;
  dialog.close();
  ops=normalize();
  update({log:[],reports:[]});
}
function secondWeek() {
  const week=load(key+'.week');
  if (week?.log?.length!==21 || !Array.isArray(week.reports) || week.reports.length!==21 ||
      week.reports.some(r=>typeof r!=='string')) return;
  try { replay(week.log); } catch {return;}
  if (!confirm('直近に終えた七日間を引き継ぎ、八日目から始め直しますか？')) return;
  dialog.close();
  ops=normalize(week.ops);
  update({log:week.log,reports:week.reports,known:week.known});
}
if (trial) {
  $('trial').hidden=false;
  $('trial').innerHTML='場面試遊　'+exercises[trial]+'　／　仮の前歴・保存なし　<a href="./">本編に戻る</a>';
  $('reset').hidden=true;
}
for (const [id,label] of Object.entries(exercises)) {
  const link=document.createElement('a');
  link.href='?day='+id;
  link.target='_blank';
  link.rel='noopener';
  link.textContent=id+'日目　'+label;
  $('exercises').append(link);
}
$('reset').onclick=restart;
$('week').onclick=secondWeek;
$('journal').onclick=journal;
render();
