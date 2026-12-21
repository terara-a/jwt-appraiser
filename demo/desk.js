import {visitor, judge, records, perDay, clock, days} from './game.js';
import {issue, decode, verify, ledger} from './tokens.js';
import {payroll, rates} from './pay.js';
import {draggable} from './drag.js';
import {openBook, pagesFor} from './rules.js';
import {harbor} from './harbor.js';

const find = selector => document.querySelector(selector);
const choices = [], skipped = [];
const lastDay = 5;
const controls = find('fieldset');
const notice = find('#notice');
const next = find('#next');
const seal = find('#seal');
let person, token, checked, audio;
let scene;
try {
  scene = harbor(find('canvas'));
} catch {
  // Keep the desk playable on devices without WebGL.
  scene = {enter() {}, leave() {}};
  find('canvas').replaceWith('3D表示には WebGL 2 が必要です。');
}

const sound = find('#sound');
sound.onclick = () => {
  const enabled = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', String(enabled));
  sound.textContent = enabled ? '音あり' : '音なし';
};
function clickSound(hz, delay = 0) {
  if (!window.AudioContext || sound.getAttribute('aria-pressed') !== 'true') return;
  audio ??= new AudioContext();
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const start = audio.currentTime+delay;
  oscillator.type = 'triangle';
  oscillator.frequency.value = hz;
  volume.gain.setValueAtTime(.35,start);
  volume.gain.exponentialRampToValueAtTime(.001,start+.16);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start+.17);
}

const paper = find('#paper');
const raw = find('#raw');
const claims = find('#claims');
const decoder = find('#decoder');
const hint = find('#hint');
const flip = find('#flip');
const detail = find('#detail');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function rustle() {
  clickSound(380);
  clickSound(260,.045);
}
find('#book').onclick = () => openBook(find('#rules'),person.day,rustle);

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

paper.onclick = () => {
  if (!find('#cover').hidden) {
    find('#cover').hidden = true;
    rustle();
    raw.textContent = token;
    detail.querySelector('code').textContent = token;
    raw.hidden = false;
    flip.textContent = 'ドラッグで読取・タップで拡大';
    decoder.disabled = false;
    hint.textContent = 'ここにドロップ またはタップ';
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
    controls.disabled = false;
    decoder.disabled = true;
    hint.textContent = '読取不可';
    flip.textContent = 'JWT 形式ではありません';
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
  printSlip(decoded);
  clickSound(880);
}
decoder.onclick = () => {
  if (claims.childElementCount) detail.showModal();
  else readPass();
};

const documents = find('#documents');
const slip = find('#slip');
const certificate = find('#certificate');
const readers = ledger(1).map(([iss,kid]) => {
  const reader = document.createElement('button');
  reader.dataset.key = iss+'/'+kid;
  reader.className = 'reader '+iss;
  const issuer = document.createElement('small');
  issuer.textContent = (iss==='akari' ? '灯ノ浦 ' : '凪島 ')+iss;
  const slot = document.createElement('span');
  slot.className = 'slot';
  reader.append(issuer,kid,slot);
  reader.onclick = () => inspect(reader);
  find('#readers').append(reader);
  return reader;
});

function eject(item, source) {
  if (reduced.matches) return;
  const from = source.getBoundingClientRect(), to = item.getBoundingClientRect();
  const x = from.left+from.width/2-to.left-to.width/2;
  const y = from.bottom-to.top;
  item.animate([{transform:`translate(${x}px,${y}px) scale(.5,.05)`,opacity:0},
    {transform:'none',opacity:1}], {duration:350,easing:'ease-out'});
}

function printSlip({header,payload}) {
  const signature = token.split('.')[2];
  const issuer = payload.iss === 'akari' ? '灯ノ浦 akari' : '凪島 nagi';
  find('#akari').style.display = payload.iss === 'akari' ? '' : 'none';
  find('#nagi').style.display = payload.iss === 'nagi' ? '' : 'none';
  find('#issuer').textContent = issuer;
  find('#slip-detail p').textContent = issuer+' · '+header.alg;
  find('#slip-detail code').textContent = signature;
  find('#proof').textContent = signature.slice(0,12)+'…';
  documents.hidden = false;
  for (const reader of readers) reader.disabled = false;
  if (find('.machine').getBoundingClientRect().bottom > innerHeight) {
    find('.machine').scrollIntoView({block:'end'});
  }
  eject(slip,decoder);
}

async function inspect(reader) {
  if (controls.disabled || reader.disabled || documents.hidden) return;
  controls.disabled = true;
  certificate.hidden = true;
  reader.classList.add('running');
  if (!reduced.matches) {
    const slot = reader.querySelector('.slot').getBoundingClientRect();
    const ticket = slip.getBoundingClientRect();
    const x = slot.left+slot.width/2-ticket.left-ticket.width/2;
    const y = slot.top-ticket.top-ticket.height/2;
    slip.animate([{transform:'none'}, {transform:`translate(${x}px,${y}px) scale(.45,.02)`,opacity:0},
      {transform:'none'}],{duration:450,easing:'ease-in-out'});
  }
  clickSound(180);
  try {
    const key = reader.dataset.key;
    const [proof] = await Promise.all([
      verify(token,key,person.day),
      new Promise(resolve => setTimeout(resolve,reduced.matches ? 0 : 470))
    ]);
    checked ||= proof.checked;
    find('#used').textContent = '使用鍵　'+key;
    find('#match').textContent = proof.valid ? '署名一致' : '署名不一致';
    certificate.classList.toggle('valid',proof.valid);
    certificate.hidden = false;
    eject(certificate,reader);
    clickSound(480);
    clickSound(680,.08);
  } catch {
    notify('検証機のエラー','照合できませんでした。もう一度お試しください。');
  } finally {
    reader.classList.remove('running');
    controls.disabled = false;
  }
}

slip.onclick = () => find('#slip-detail').showModal();
draggable(paper,[decoder],() => !decoder.disabled && !claims.childElementCount,readPass);
draggable(slip,readers,() => !controls.disabled,inspect);

async function collect() {
  if (reduced.matches) return;
  rustle();
  const counter = find('.window').getBoundingClientRect();
  await Promise.all([paper,slip,certificate].filter(item => item.offsetWidth).map(item => {
    const rect = item.getBoundingClientRect();
    const x = counter.width/2-rect.left-rect.width/2;
    const y = counter.top+counter.height*.65-rect.top-rect.height/2;
    return item.animate([{opacity:1},{transform:`translate(${x}px,${y}px) scale(.12)`,opacity:0}],
      {duration:320,easing:'ease-in'}).finished;
  }));
}

let noticeTimer;
function dismiss() {
  clearTimeout(noticeTimer);
  notice.hidden = true;
}
notice.querySelector('button').onclick = dismiss;
function notify(title, text, container = find('main')) {
  dismiss();
  container.append(notice);
  notice.querySelector('strong').textContent = title;
  notice.querySelector('p').textContent = text;
  notice.hidden = false;
  noticeTimer = setTimeout(dismiss, 8000);
}

function reportMistake(container) {
  const verdict = judge(person);
  if (verdict.allow !== choices.at(-1)) {
    const error = verdict.allow ? '誤って差し戻しました' : '誤って許可しました';
    notify(person.name+'を'+error,verdict.reason,container);
  }
}

async function arrive() {
  next.hidden = seal.hidden = true;
  controls.disabled = true;
  checked = false;
  documents.hidden = certificate.hidden = true;
  for (const reader of readers) reader.disabled = true;
  person = visitor(choices);
  paper.style.visibility = 'hidden';
  find('#line').hidden = true;
  find('#day').textContent = '第 '+person.day+' 日';
  if (person.day > 1 && person.slot === 0) {
    find('#bookmark').textContent = '新規則　'+pagesFor(person.day).length+'頁 ›';
    find('#bookmark').classList.add('new');
  }
  find('time').textContent = clock(person.now);
  find('#line').textContent = person.line;
  find('#count').textContent = clock(person.now)+'　'+(person.slot+1)+' / '+perDay;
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
  try {
    const [issued] = await Promise.all([issue(person), scene.enter(person)]);
    token = issued;
    find('#line').hidden = false;
    paper.style.visibility = '';
    paper.disabled = false;
    handOver();
  } catch {
    notify('通行証の発行エラー','HTTPS または localhost で開いてください。');
  }
}

async function decide(allow) {
  dismiss();
  controls.disabled = true;
  choices.push(allow);
  skipped.push(!checked && !person.opaque);

  seal.textContent = allow ? '許 可' : '差し戻し';
  seal.classList.toggle('ok',allow);
  seal.hidden = false;
  next.textContent = choices.length%perDay===0 ? '給与明細を見る' : '次の旅客へ →';
  clickSound(105);
  find('#line').hidden = true;
  window.scrollTo(0,0);
  await scene.leave(person.id,allow);
  next.hidden = false;
}
find('#allow').onclick = () => decide(true);
find('#deny').onclick = () => decide(false);
const salary = find('#salary');
next.onclick = async () => {
  if (choices.length%perDay !== 0) {
    next.disabled = true;
    paper.disabled = decoder.disabled = true;
    await collect();
    next.disabled = false;
    window.scrollTo(0,0);
    reportMistake();
    return arrive();
  }
  const shift = payroll(records(choices), skipped).days.at(-1);
  const withheld = rates.error*shift.errors + rates.missed*shift.missed;
  find('#salary h1').textContent = '第 '+shift.day+' 日　給与明細';
  find('#salary pre').textContent = [
    '日給　+'+rates.wage+' 灯　生活費　−'+rates.living+' 灯',
    '誤判定 '+shift.errors+' 件　確認漏れ '+shift.missed+' 件',
    '減給　−'+withheld+' 灯',
    '所持金　'+shift.before+' → '+shift.after+' 灯'
  ].join('\n');
  find('#morning').hidden = shift.day === lastDay;
  find('#complete').hidden = shift.day !== lastDay;
  if (shift.day < lastDay) {
    const tomorrow = shift.day+1;
    find('#morning h2').textContent = '翌朝の通達　'+days[shift.day][0];
    const bulletin = tomorrow === 5 ? '公開鍵台帳が改訂された。勤務前に必ず確認すること。' : days[shift.day][1];
    find('#morning p').textContent = bulletin+' 鑑定ルールブックの'+pagesFor(tomorrow).length+'頁に追記。';
    find('#tomorrow').textContent = tomorrow+'日目へ進む →';
  }
  salary.showModal();
  reportMistake(salary);
  salary.onclose = dismiss;
};
find('#tomorrow').onclick = async () => {
  salary.close();
  next.disabled = paper.disabled = decoder.disabled = true;
  await collect();
  next.disabled = false;
  window.scrollTo(0,0);
  arrive();
};
arrive();
