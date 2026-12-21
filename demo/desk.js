import {visitor, judge, records, perDay, clock} from './game.js';
import {issue, verify, ledger} from './tokens.js';
import {payroll} from './pay.js';
import {harbor} from './harbor.js';

const find = selector => document.querySelector(selector);
const choices = [], skipped = [];
const keys = find('select');
const controls = find('fieldset');
const result = find('output');
const next = find('#next');
const seal = find('#seal');
const lift = find('#lift');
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

function zoom(active) {
  lift.setAttribute('aria-pressed', String(active));
  lift.textContent = active ? '戻す' : '拡大';
}
lift.onclick = () => zoom(lift.getAttribute('aria-pressed') !== 'true');

// Pick up the pass and return it to the desk on release.
const paper = find('#paper');
paper.onpointerdown = event => {
  if (event.target === lift || !event.isPrimary || event.button !== 0) return;
  paper.setPointerCapture(event.pointerId);
  paper.classList.add('dragging');
  paper.onpointermove = move => {
    if (move.pointerId !== event.pointerId) return;
    paper.style.translate = (move.clientX-event.clientX)+'px '+(move.clientY-event.clientY)+'px';
  };
};
paper.onlostpointercapture = event => {
  if (event.target !== paper) return;
  paper.classList.remove('dragging');
  paper.style.translate = '';
  paper.onpointermove = null;
};

async function arrive() {
  next.hidden = seal.hidden = true;
  controls.disabled = true;
  checked = false;
  person = visitor(choices);
  showVisitor(person.slot);
  find('time').textContent = clock(person.now);
  find('#line').textContent = person.line;
  find('#count').textContent = (person.slot+1)+' / '+perDay;
  find('#name').textContent = person.name;
  find('#issuer').textContent = person.payload.iss;
  find('#kid').textContent = person.header.kid;
  find('#aud').textContent = person.payload.aud;
  find('#expiry').textContent = clock(person.payload.exp);
  keys.replaceChildren(...ledger(person.day).map(([iss,kid,state]) =>
    new Option(iss+' / '+kid+'　'+state,iss+'/'+kid)));
  result.textContent = '未照合　確認漏れは 5 灯の減給';
  try {
    token = await issue(person);
    controls.disabled = false;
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
  zoom(false);
  seal.textContent = allow ? '許 可' : '差し戻し';
  seal.classList.toggle('ok',allow);
  seal.hidden = false;
  const verdict = judge(person);
  result.textContent = (verdict.allow===allow ? '正解' : '誤判定')+'　'+verdict.reason+
    (checked ? '' : '（署名確認漏れ）');
  next.textContent = choices.length===perDay ? '給与明細を見る' : '次の旅客へ →';
  next.hidden = false;
  clickSound(105);
}
find('#allow').onclick = () => decide(true);
find('#deny').onclick = () => decide(false);
next.onclick = () => {
  if (choices.length<perDay) return arrive();
  const pay = payroll(records(choices),skipped);
  find('pre').textContent = [
    '日給　+'+pay.wage+' 灯　生活費　−'+pay.living+' 灯',
    '誤判定 '+pay.days[0].errors+' 件　確認漏れ '+pay.misses+' 件',
    '減給　−'+pay.withheld+' 灯',
    '所持金　'+pay.opening+' → '+pay.balance+' 灯'
  ].join('\n');
  find('dialog').showModal();
};
arrive();
