import {ledger,issue,read,check} from './proof.js';
import {routes,choices,finalOptions,ending} from './story.js';

const $ = id => document.getElementById(id);
const key = 'jwt-appraiser.chart.v1';
const phases = {
  start:[3,'朝便'], letter:[5,'朝の便り'], power:[5,'正午'], last:[7,'最終便'],
  decide:[7,'最終便'], temporary:[7,'桟橋'], night:[7,'灯送りの夜'], dawn:[8,'明け方'], end:[7,'消灯'], receipt:[8,'明け方']
};
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(key));
    if (!s || !Object.hasOwn(phases,s.phase)) return;
    if (s.phase!=='start' && !Object.hasOwn(routes,s.route)) return;
    if (!['start','letter','power'].includes(s.phase) && !['light','office'].includes(s.power)) return;
    if (s.phase==='temporary' && !finalOptions(s.route,s.power).includes('ask')) return;
    if (['night','dawn','end','receipt'].includes(s.phase)) ending(s.route,s.power,s.action);
    return {
      phase:s.phase,
      route:s.phase!=='start'?s.route:undefined,
      power:phases[s.phase][0]>=7?s.power:undefined,
      action:['night','dawn','end','receipt'].includes(s.phase)?s.action:undefined
    };
  } catch { return; }
}
let state = restore() ?? {phase:'start'};
let selected;
let generation = 0;
function go(phase,delta={}) {
  state = {...state,...delta,phase};
  try { localStorage.setItem(key, JSON.stringify(state)); }
  catch { $('storage').textContent = 'このブラウザでは進行を保存できません。'; }
  render();
  $('story').focus({preventScroll:true});
  window.scrollTo(0,0);
}

function chart() {
  const {phase,route,power,action} = state;
  const [day,time] = phases[phase];
  $('day').textContent = day+'日目';
  $('time').textContent = time;
  $('sea').dataset.day = day;
  $('signals').hidden = !action || power!=='light';
  $('sea').classList.toggle('night',phase==='night'||phase==='end');
  $('sea').classList.toggle('sailed',action ? action!=='shore' : !!route && route!=='wait');
  const mail = route==='mail'||route==='escort';
  const escort = route==='escort';
  const info = {
    mail:mail?'定期便あり。船長に袋だけを託せる。':route?'定期便は未合意。三日目の二袋目も桟橋で待っている。':'ゲンが今日の便で預かれる。乗船の許可は含まない。',
    escort:escort?'同行協定あり。配達員資格と毎回の当番照合が必要。':route==='wait'?'旅客協定は停止中。局員の立会いは七日目の放送後だけ。':'旅客協定は停止中。配達員資格だけでは乗船できない。'
  };
  if (phase==='temporary') info.escort='今夜の臨時乗船には引受が必要。A1 の券は使えない。';
  if (action && route==='wait') {
    if (action!=='shore') info.mail='二袋とも到着。明日の定期便は未合意。';
    info.escort=routes.wait[2];
  }
  // The same actions remain accessible from the desk on narrow screens.
  const shortcuts = $('crossings');
  shortcuts.replaceChildren();
  for (const choice of document.querySelectorAll('#work [data-path]')) {
    if (!selected || choice.dataset.path!==selected) continue;
    const link = document.createElement('button');
    link.textContent = choice.textContent;
    link.onclick = () => choice.click();
    shortcuts.append(link);
  }
  for (const button of document.querySelectorAll('[data-track]')) {
    const id = button.dataset.track;
    const active = id==='mail'?mail:escort;
    button.textContent = (id==='mail'?'郵袋':'旅客')+'　'+(active?'協定あり':id==='mail'?'未合意':'停止中');
    button.setAttribute('aria-pressed',String(selected===id));
    button.onclick = () => { selected=selected===id?null:id; chart(); };
    $(id).classList.toggle('live',active);
    $(id).classList.toggle('selected',selected===id);
  }
  $('route').textContent = selected ? (selected==='mail'?'郵袋便　':'旅客便　')+info[selected] :
    [route?routes[route][0]:'航路を選ぶと、運べるものと条件を確認できます',power && (power==='light'?'灯台に給電中':'発券所に給電中')].filter(Boolean).join('　／　');
}

function scene(title,person,line,text) {
  const [id,name] = {
    mio:['mio','配達員 ミオ'],kai:['kai','行商人 カイ'],ren:['ren','機関士 レン'],
    gen:['gen','船長 ゲン'],night:['mio','灯台の無線'],note:['noa','通信士 ノア']
  }[person];
  $('story').innerHTML = `<h2>${title}</h2><div class="talk"><svg aria-hidden="true" viewBox="0 0 32 32"><use href="./crew.svg#${id}"/></svg><div><b>${name}</b><div>${line}</div></div></div><p>${text}</p>`;
}

function panel(title,body='') {
  $('work').innerHTML = '<h3>'+title+'</h3><p>'+body+'</p>';
}
function button(label,fn) {
  const el=document.createElement('button');
  el.textContent=label;
  el.onclick=fn;
  $('work').append(el);
  return el;
}
function pick(options,fn) {
  for (const value of options) {
    const option = button(choices[value],()=>fn(value));
    if (['mail','sack'].includes(value)) option.dataset.path='mail';
    if (['escort','together','late','renew','ask'].includes(value)) option.dataset.path='escort';
  }
  chart();
}

// Keep only story decisions. A reload issues a new local sample for unfinished checks.
function inspect(kid,sub,done) {
  const current = generation;
  panel(ledger[kid][1],'券面の文字を読むだけでは、署名はまだ確かめられません。');
  button('JWT をデコードする',async event=>{
    event.target.disabled=true;
    try {
      const token=await issue(kid,sub);
      if (generation!==current) return;
      const [head,body]=read(token);
      const day=phases[state.phase][0];
      panel(ledger[kid][1],ledger[kid][0]+'　／　鍵番号 '+head.kid+'　／　'+sub);
      $('work').insertAdjacentHTML('beforeend',`<details><summary>JWT と読み取った内容</summary><code>${token}\n${JSON.stringify(head,null,2)}\n${JSON.stringify(body,null,2)}</code></details>
        <label>公開鍵台帳<select id="keys"><option value="">照合する鍵を選ぶ</option></select></label><p id="status" role="status">デコード済み。署名は未確認です。</p>`);
      const keys=$('keys');
      for (const id of day===3?['A1','N1']:day===8?['S1','A2','D1']:['A2','N1','A1']) {
        keys.add(new Option(ledger[id][0]+' / '+id+(day>=5 && id==='A1'?'（停止）':''),id));
      }
      const verify=button('署名を検証する',async ()=>{
        const selectedKey=keys.value;
        verify.disabled=keys.disabled=true;
        try {
          const ok=await check(token,selectedKey);
          if (generation!==current) return;
          if (ok) {
            verify.remove();
            $('status').textContent=selectedKey+'　署名は一致。'+(kid==='A1'?'鍵が漏えいしたため、この券は乗船の根拠にできません。':kid==='N1'?'配達員資格を示します。乗船には別の根拠が必要です。':'現地で薬を受け取った事実までは確かめられません。');
            done();
          } else {
            $('status').textContent=selectedKey!==kid?'鍵が違います。発行元と鍵番号を見直してください。':'署名を確認できません。';
            keys.disabled=verify.disabled=false;
          }
        } catch { if (generation===current) unavailable(); }
      });
      verify.disabled=true;
      keys.onchange=()=>{verify.disabled=!keys.value;};
    } catch { if (generation===current) unavailable(); }
  });
}
function unavailable() {
  panel('署名機が動きません','Web Crypto が使える HTTPS または localhost で開いてください。');
  button('もう一度試す',render);
}

function render() {
  generation++;
  $('work').replaceChildren();
  selected=null;
  chart();
  const {phase,route,power,action}=state;
  switch (phase) {
    case 'start':
      scene('二袋目の手紙','mio','「灯送りの夜に父が手紙を読むの、今年で最後なの。今度は私も、隣で読みたいんだ」','祭りまで四日。凪島との旅客協定が今朝止まった。ミオが差し出したのは配達員資格証だ。灯ノ浦の乗船許可証はまだない。');
      inspect('N1','ミオ',()=>{
        $('story').insertAdjacentHTML('beforeend','<blockquote>ゲン「当番表にミオの名はある。あんたが引き受けるなら、この便だけは乗せられるぞ」</blockquote>');
        panel('朝便の判断','N1 の署名は一致。凪島が配達員と認めたことを示します。乗船の許可は別です。海図からも航路を選べます。');
        pick(['mail','escort','wait'],route=>go('letter',{route}));
        $('story').scrollIntoView({block:'nearest'});
      });
      break;
    case 'letter':
      scene('波の音の続き','ren','「灯ノ浦の古い鍵が漏れた。発券所に行列ができてる。予備電源は一台だ。どこに運ぶ？」','乗船許可証の鍵は A1 から A2 に更新された。凪島の配達員資格証には影響がない。');
      panel(routes[route][0],{
        mail:'父からの受領書に細い字が添えてある。「二袋目、受け取ったよ。録音の続きは、また今度」',
        escort:'父から練習の録音が届いた。ミオが一行読むたびに、小さく「うん」と声が入る。',
        wait:'桟橋のミオは、毎朝、袋のそばで手紙を音読している。'
      }[route]+'<br><br>'+routes[route][1]);
      button('昼の窓口へ',()=>go('power'));
      break;
    case 'power':
      scene('一台の予備電源','kai','「店を閉めて、券を取り直しに来たんだ。今日の船を逃すと、明日の仕入れができない」','発券所なら今から新券を出せる。灯台なら、港の船だけでなく七島に放送が届く。');
      $('story').insertAdjacentHTML('beforeend','<blockquote>沖の島から<br>「今年もお父さんの声を聞かせてください。母はもう、船に乗れる体ではありません」</blockquote>');
      inspect('A1','カイ',()=>pick(['office','light'],power=>go('last',{power})));
      break;
    case 'last':
    case 'decide':
      scene('交代のしるし','mio','「父がここに丸をつけたの。私にマイクを渡すところ。……昨日より丸が大きい」','三日目の夕方、凪島にある灯ノ浦の出張所で発行された祭り用の乗船許可証だ。'+(power==='office'?'カイが発券所の列を整理してくれた。':'発券所は閉まったまま。'));
      if (phase==='last') {
        inspect('A1','ミオ',()=>button('別の乗船方法を調べる',()=>go('decide')));
        break;
      }
      panel('最終便の判断',{
        mail:'ゲン「三日目に預かった袋、ちゃんと届いただろう。あれで定期便が決まったんだ。袋なら今日も運べるぞ」',
        escort:'ゲン「両港の同行協定がある。資格証と今日の当番表を確認すれば、乗せられる」',
        wait:'ゲン「局員が来るのは放送の後だ。二袋とも待たせるか？」'
      }[route]);
      pick(finalOptions(route,power),value=>value==='ask'?go('temporary'):go('night',{action:value}));
      break;
    case 'temporary':
      scene('船長の控え','gen','「俺が局から直接預かった当番表がある。ミオの資格証と照らす間、少し待てるか？」','凪島の資格証は確認済み。今日の担当かはまだ不明だ。名簿を待てば、父の第一声は船の上で聞くことになる。');
      panel('臨時乗船　今夜限り','古い券は使わない。あなたの名と、当番を確認したかどうかが記録に残る。');
      pick(['signed','blank','back'],value=>value==='back'?go('decide'):go('night',{action:value}));
      break;
    case 'night': {
      const e=ending(route,power,action);
      scene(e.title,'night',e.line,e.text+' '+e.reach);
      panel('次の当番へ',e.record+'<br>'+e.handover+'<br><br>机に、一通の封筒が届いた。');
      button('今夜はここまでにする',()=>go('end'));
      button('封筒を開ける',()=>go('dawn'));
      break;
    }
    case 'end':
      scene('消灯','note','「おやすみなさい。また明日」','封筒は引き継ぎのノートの隣に置いた。波の音だけが残った。');
      panel('試遊終了','航海日誌から、あなたの判断を振り返れます。');
      button('封筒を開ける',()=>go('dawn'));
      button('最初から遊ぶ',restart);
      break;
    case 'dawn':
    case 'receipt':
      scene('凪島からの一通','note','「昨日、うちの薬が届いたでしょう。だから今日、あの人が病院へ行ったことも、あなたの港で分かるんですか」','封筒の底に、もう一枚。薬の受領記録だ。');
      if (phase==='dawn') inspect('D1','診療所・薬箱受領済み',()=>button('窓の外を見る',()=>go('receipt')));
      else {
        panel('署名は一致した。','窓の外でミオが手を振っている。手には、昨日届いたはずの薬箱がある。<br><br>灯台の信頼海図　試遊終了');
        button('航海日誌を読む',journal);
        button('最初から遊ぶ',restart);
      }
  }
}
function journal() {
  const {route,power,action,phase}=state;
  $('log').innerHTML='<h3>灯台の信頼海図　試遊版</h3><p>三・五・七日目と八日目の導入を遊べます。海図の線は協定を、船は運航を示します。進行はこのブラウザに保存されます。</p>';
  function entry(title,text) {
    $('log').insertAdjacentHTML('beforeend','<h3>'+title+'</h3><p>'+text+'</p>');
  }
  if (route) entry('三日目　'+choices[route],'凪島郵便局 N1　配達員資格証の署名が一致。');
  if (route) entry('五日目　'+routes[route][0],routes[route][1]);
  if (power) entry('予備電源　'+choices[power],'発券所 A1　署名は一致。漏えいのため旧券は不採用。');
  if (action) {
    const e=ending(route,power,action);
    entry('七日目　'+e.title,'発券所 A1　署名一致・旧券不採用。'+e.record+'<br>'+e.handover);
  }
  if (phase==='receipt') entry('八日目','配達局 D1　署名は一致。配達の事実は未確認。');
  document.querySelector('dialog').showModal();
}
function restart() {
  if (!confirm('海図の試遊だけを最初からやり直しますか？')) return;
  document.querySelector('dialog').close();
  state={};
  go('start');
}
$('reset').onclick=restart;
$('journal').onclick=journal;
render();
