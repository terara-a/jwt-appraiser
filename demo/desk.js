import {visitor, judge, records, perDay, clock, days} from './game.js';
import {issue, decode, verify, ledger} from './tokens.js';
import {payroll, rates} from './pay.js';
import {openBook} from './rules.js';
import {harbor} from './harbor.js';

const find = selector => document.querySelector(selector);
const choices = [], skipped = [];
const keys = find('select');
const controls = find('fieldset');
const result = find('output');
const next = find('#next');
const seal = find('#seal');
let person, token, checked, audio;
let showVisitor;
try {
  showVisitor = harbor(find('canvas'));
} catch {
  // Keep the desk playable on devices without WebGL.
  showVisitor = () => {};
  find('canvas').replaceWith('3D表示には WebGL 2 が必要です。');
}

const sound = find('#sound');
sound.onclick = () => {
  const enabled = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', String(enabled));
  sound.textContent = enabled ? '音あり' : '音なし';
};
function clickSound(hz) {
  if (!window.AudioContext || sound.getAttribute('aria-pressed') !== 'true') return;
  audio ??= new AudioContext();
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.type = 'triangle';
  oscillator.frequency.value = hz;
  volume.gain.setValueAtTime(.35,audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.16);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime+.17);
}

const paper = find('#paper');
const raw = find('#raw');
const claims = find('#claims');
const decoder = find('#decoder');
const hint = find('#hint');
const flip = find('#flip');
const detail = find('#detail');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

find('#book').onclick = () => openBook(find('#rules'),person.day);

function handOver() {
  if (reduced.matches) return;
  const counter = find('.window').getBoundingClientRect();
  const desk = paper.getBoundingClientRect();
  const x = counter.left+counter.width/2 - (desk.left+desk.width/2);
  const y = counter.top+counter.height*.62 - (desk.top+desk.height/2);
  paper.animate([
    {transform:`translate(${x}px,${y}px) scale(.15) rotate(8deg)`,opacity:0},
    {transform:`translate(${x*.85}px,${y*.74}px) scale(.46) rotate(-8deg)`,opacity:1,offset:.32},
    {transform:'translateY(-8px) scale(1.05) rotate(-4deg)',offset:.83},
    {transform:'rotate(-2deg)'}
  ], {duration:760,easing:'ease-out'});
}

paper.onclick = event => {
  if (dragged && event.detail) {
    dragged = false;
    return;
  }
  if (!find('#cover').hidden) {
    find('#cover').hidden = true;
    raw.textContent = token;
    detail.querySelector('code').textContent = token;
    raw.hidden = false;
    flip.textContent = 'ドラッグで読取・タップで拡大';
    decoder.disabled = false;
    hint.textContent = 'ここにドロップ またはタップ';
    result.textContent = 'デコード機で JWT の中身を読み取ってください。';
  } else if (!claims.childElementCount) {
    detail.showModal();
  } else {
    raw.hidden = !raw.hidden;
    claims.hidden = !raw.hidden;
    flip.textContent = raw.hidden ? '元の JWT を見る' : '読取結果に戻る';
  }
};

function readPass() {
  const decoded = decode(token);
  if (!decoded) {
    result.textContent = 'JWT の形式を読み取れません。';
    return;
  }
  for (const [label,fields] of [['Header',decoded.header],['Payload',decoded.payload]]) {
    const heading = document.createElement('strong');
    heading.textContent = label;
    claims.append(heading);
    for (const [key,value] of Object.entries(fields)) {
      const field = document.createElement('span');
      const data = document.createElement('b');
      field.textContent = key;
      data.textContent = ['exp','nbf'].includes(key) ? clock(value)+' UTC' : value;
      claims.append(field,data);
    }
  }
  raw.hidden = true;
  claims.hidden = false;
  flip.textContent = '元の JWT を見る';
  hint.textContent = '読取完了・詳細を見る';
  detail.querySelector('pre').textContent = JSON.stringify(decoded, null, 2);
  controls.disabled = false;
  result.textContent = '署名は未照合です。iss と kid に合う公開鍵を選んでください。';
  clickSound(880);
}
decoder.onclick = () => {
  if (claims.childElementCount) detail.showModal();
  else readPass();
};

let dragged = false;
paper.onpointerdown = start => {
  if (!start.isPrimary || start.button !== 0) return;
  dragged = false;
  if (decoder.disabled || claims.childElementCount) return;
  paper.setPointerCapture(start.pointerId);
  const overSlot = event => {
    const box = decoder.getBoundingClientRect();
    return event.clientX >= box.left && event.clientX <= box.right &&
      event.clientY >= box.top && event.clientY <= box.bottom;
  };
  paper.onpointermove = move => {
    if (move.pointerId !== start.pointerId) return;
    const x = move.clientX-start.clientX, y = move.clientY-start.clientY;
    if (!dragged && Math.hypot(x,y)<6) return;
    dragged = true;
    paper.classList.add('dragging');
    paper.style.translate = x+'px '+y+'px';
    decoder.classList.toggle('ready',overSlot(move));
  };
  paper.onpointerup = end => {
    if (end.pointerId === start.pointerId && dragged && overSlot(end) && !claims.childElementCount) readPass();
  };
  paper.onlostpointercapture = event => {
    if (event.pointerId !== start.pointerId) return;
    paper.classList.remove('dragging');
    decoder.classList.remove('ready');
    paper.style.translate = '';
    paper.onpointermove = paper.onpointerup = null;
  };
};

async function arrive() {
  next.hidden = seal.hidden = true;
  controls.disabled = true;
  checked = false;
  person = visitor(choices);
  showVisitor(person);
  find('#day').textContent = '第 '+person.day+' 日';
  if (person.day === 2 && person.slot === 0) {
    find('#bookmark').textContent = '新規則　3頁 ›';
    find('#bookmark').classList.add('new');
  }
  find('time').textContent = clock(person.now);
  find('#line').textContent = person.line;
  find('#count').textContent = (person.slot+1)+' / '+perDay;
  find('#name').textContent = person.name;
  paper.disabled = decoder.disabled = true;
  raw.hidden = claims.hidden = true;
  raw.textContent = '';
  claims.replaceChildren();
  detail.querySelector('pre').textContent = '';
  detail.querySelector('code').textContent = '';
  find('#cover').hidden = false;
  flip.textContent = '通行証を開く';
  hint.textContent = '通行証を開いてください';
  keys.replaceChildren(...ledger(person.day).map(([iss,kid,state]) =>
    new Option(iss+' / '+kid+'　'+state,iss+'/'+kid)));
  result.textContent = '通行証を開き、デコード機に入れてください。';
  try {
    token = await issue(person);
    paper.disabled = false;
    handOver();
  } catch {
    result.textContent = '通行証を発行できません。HTTPS または localhost で開いてください。';
  }
}

keys.onchange = () => {
  result.textContent = checked ? '照合済み。選択した鍵で再照合できます。' : '未照合';
};
find('#verify').onclick = async () => {
  controls.disabled = true;
  try {
    const proof = await verify(token,keys.value,person.day);
    checked ||= proof.checked;
    result.textContent = proof.message;
  } catch {
    result.textContent = '照合できませんでした。もう一度お試しください。';
  } finally {
    controls.disabled = false;
  }
  clickSound(640);
};

function decide(allow) {
  controls.disabled = true;
  choices.push(allow);
  skipped.push(!checked);

  seal.textContent = allow ? '許 可' : '差し戻し';
  seal.classList.toggle('ok',allow);
  seal.hidden = false;
  const verdict = judge(person);
  result.textContent = (verdict.allow===allow ? '正解' : '誤判定')+'　'+verdict.reason+
    (checked ? '' : '（署名確認漏れ）');
  next.textContent = choices.length%perDay===0 ? '給与明細を見る' : '次の旅客へ →';
  next.hidden = false;
  clickSound(105);
}
find('#allow').onclick = () => decide(true);
find('#deny').onclick = () => decide(false);
const salary = find('#salary');
next.onclick = () => {
  if (choices.length%perDay !== 0) return arrive();
  const shift = payroll(records(choices), skipped).days.at(-1);
  const withheld = rates.error*shift.errors + rates.missed*shift.missed;
  find('#salary h1').textContent = '第 '+shift.day+' 日　給与明細';
  find('#salary pre').textContent = [
    '日給　+'+rates.wage+' 灯　生活費　−'+rates.living+' 灯',
    '誤判定 '+shift.errors+' 件　確認漏れ '+shift.missed+' 件',
    '減給　−'+withheld+' 灯',
    '所持金　'+shift.before+' → '+shift.after+' 灯'
  ].join('\n');
  find('#morning').hidden = shift.day !== 1;
  find('#complete').hidden = shift.day !== 2;
  salary.showModal();
};
find('#morning h2').textContent = '翌朝の通達　'+days[1][0];
find('#morning p').textContent = days[1][1]+' 鑑定ルールブックの3頁に追記。';
find('#tomorrow').onclick = () => {
  salary.close();
  window.scrollTo(0,0);
  arrive();
};
arrive();
