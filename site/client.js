import {openingBalance, payroll, rates} from './pay.js';
import {showWallet, showForecast, showCharge, showFinances} from './payslip.js';
import {award, firstWeek, medalsKey, readBook, week} from './medals.js';
import {showAlbum, showAward} from './album.js';
import {readProgress, saveKey} from './progress.js';
import {$, element} from './dom.js';
import {visitor, days, checks, judge, clock, records, newspaper, total} from './game.js';

import {ledger, issue, decode, verify} from './tokens.js';

import {slip, passage, restoreItem, inspectPass, boardingReceipt} from './passage.js';

let item = 'none';
// Before this change Mio presented a valid JWT and offered the slip separately.
let legacy = false;
let token, checked;
let skipped = [];
let choices = [];
let offset = 0;
let run = crypto.randomUUID();
let book = {};
try {
  book = readBook(localStorage);
} catch {
  $('medal-warning').hidden = false;
}
try {
  const saved = readProgress(localStorage);
  const previous = Array.isArray(saved) ? saved : saved?.choices;
  if (Array.isArray(previous) && previous.length <= total && previous.every(x => typeof x === 'boolean')) {
    choices = previous;
    if (typeof saved.run === 'string') run = saved.run;
    if (saved.offset === week && choices.length >= week) offset = week;
    legacy = choices.length >= 11 && saved.legacy !== false;
    item = restoreItem(choices.length, saved.item);
    if (!saved.run && finished()) run = 'previous';
    skipped = choices.map((_,i) => Array.isArray(saved.skipped) && saved.skipped[i] === true);
  }
} catch {
  $('save-info').textContent = '保存データを読み込めませんでした。';
}

function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify({choices, skipped, item, legacy, offset, run}));
    $('warning').hidden = true;
  } catch {
    $('warning').hidden = false;
  }
}

function showSection(id) {
  for (const section of ['intro', 'handover', 'event', 'desk', 'end']) $(section).hidden = section !== id;
  $('port').classList.toggle('compact', id === 'desk');
  $('port').classList.toggle('night', id === 'end' || (id === 'event' && choices.length === total));
}

function finances() {
  return payroll(records(choices, legacy), skipped, offset);
}

function decodedPass() {
  const decoded = decode(token);
  if (!decoded) {
    $('verification').textContent = 'デコード失敗。JWT の区切りがありません。';
    return;
  }
  const {header, payload} = decoded;
  $('json').textContent = [header,payload].map(obj => JSON.stringify(obj, null, 2)).join('\n');
  $('times').textContent = 'UTC 換算　nbf ' + clock(payload.nbf) + ' ／ exp ' + clock(payload.exp);
  $('raw').open = false;
  $('decoded').hidden = false;
  $('decode').hidden = true;
}

$('decode').onclick = decodedPass;
$('key').onchange = () => {
  checked = false;
  $('verification').textContent = '未検証';
  $('verify').disabled = !$('key').value;
};

$('verify').onclick = async () => {
  $('verify').disabled = $('key').disabled = true;
  $('allow').disabled = $('deny').disabled = true;
  try {
    const result = await verify(token, $('key').value, visitor(choices).day);
    $('error').hidden = true;
    checked = result.checked;
    $('verification').textContent = result.message;
  } catch {
    $('error').hidden = false;
  } finally {
    $('verify').disabled = $('key').disabled = false;
    $('allow').disabled = $('deny').disabled = !$('error').hidden;
  }
};

$('slip').textContent = slip;
$('read-slip').onclick = () => {
  $('unreadable').textContent = '読み取り失敗。JWT の区切りがありません。この文字列だけでは用途が分かりません。';
};

function showEvent(event) {
  showSection('event');
  $('when').textContent = event.when;
  $('event-title').textContent = event.title;
  $('story').textContent = event.story;
  $('paper-slip').textContent = slip;
  $('options').replaceChildren(...event.options.map(([label,state]) => {
    const button = element('button', label);
    button.onclick = () => {
      if (state === 'used') {
        const result = inspectPass(slip, choices.length, item);
        if (!result.active || result.scope !== 'ferry:board') return;
      }
      item = state;
      save();
      present();
    };
    return button;
  }));
  $('event-title').focus();
  $('event').scrollIntoView({block:'nearest'});
}

async function present() {
  const event = passage(choices.length, item);
  if (event) return showEvent(event);
  if (choices.length === total) return finish();
  const person = visitor(choices);
  const [title, news] = days[person.day - 1];
  showSection('desk');
  $('day').textContent = person.day + '日目';
  $('headline').textContent = title;
  $('news').textContent = news;
  $('position').textContent = '本日 ' + (person.slot + 1) + '人目 / 3人';
  const account = finances();
  showWallet(account);
  showForecast(person.day, account);
  $('face').setAttribute('href', './crew.svg#' + person.id);
  $('name').textContent = person.name;
  const hint = item === 'kept' && person.day === 11 && person.id === 'gen'
    ? '……紙片を持ってるのか？　国境が閉じる夜、桟橋の奥に時刻表にない船が来るぞ。' : '';
  $('quote').textContent = '「' + person.line + hint + '」';
  $('bag').hidden = item !== 'held' && item !== 'kept';
  $('bag').open = false;
  $('unreadable').textContent = '';
  $('clock').textContent = clock(person.now);
  const headline = newspaper(choices, legacy);
  $('press').hidden = !headline;
  $('press').textContent = '灯ノ浦日報　' + headline;
  $('allow').disabled = $('deny').disabled = false;
  const rules = checks(person).filter(row => row.key !== 'signature');
  $('rows').replaceChildren(element('dt','署名'), element('dd','有効な鍵で一致'),
    ...rules.flatMap(row => [element('dt',row.name + ' ' + row.key), element('dd',row.rule)]));
  $('key').replaceChildren(new Option('公開鍵を選択…', ''),
    ...ledger(person.day).map(([iss,kid,status]) => new Option([iss,kid,status].join(' / '),iss + '/' + kid)));
  $('key').onchange();
  $('raw').open = true;
  $('decoded').hidden = $('report').hidden = $('error').hidden = true;
  $('actions').hidden = $('tools').hidden = true;
  $('shift').focus({preventScroll:true});
  $('shift').scrollIntoView({block:'start',behavior:'instant'});
  try {
    token = await issue(person);
    $('token').textContent = token;
    $('actions').hidden = $('tools').hidden = $('decode').hidden = false;
  } catch {
    $('error').hidden = false;
  }
}

function decide(allow) {
  if ($('actions').hidden || choices.length >= total) return;
  const person = visitor(choices);
  const answer = judge(person);
  // A non-JWT document has no signature to verify.
  const missedCheck = !person.opaque && !checked && answer.field !== 'alg';
  if (person.opaque) {
    item = allow ? 'held' : 'refused';
    $('bag').hidden = !allow;
  }
  skipped.push(missedCheck);
  choices.push(allow);
  save();
  $('actions').hidden = true;
  $('tools').hidden = true;
  $('stamp').textContent = allow ? '通行許可' : '差し戻し';
  $('stamp').classList.toggle('red', !allow);
  $('result').textContent = answer.allow ? '規則上は有効' : '規則上は無効';
  const handoff = person.opaque ? (allow ? ' ミオは紙片を窓口に残して船に乗った。' : ' ミオに紙片を返した。') : '';
  $('reason').textContent = answer.reason + handoff + (missedCheck ? ' 署名の確認が漏れています。' : '');
  const account = finances();
  showWallet(account);
  $('forecast').hidden = true;
  showCharge(account, allow);
  $('next').textContent = choices.length === total ? '国の行方を見る →' : person.slot === 2 ? '翌朝へ →' : '次の旅客へ →';
  $('report').hidden = false;
  $('result').focus({preventScroll:true});
  $('report').scrollIntoView({block:account.settled ? 'start' : 'nearest'});
}

function recordEnding(date) {
  // Keep medals earned in another tab since this page was opened.
  try {
    Object.assign(book, readBook(localStorage));
  } catch {
    $('medal-warning').hidden = false;
  }
  const result = award(book, choices, item, legacy, run, date);
  if (result) {
    try {
      localStorage.setItem(medalsKey, JSON.stringify(book));
      $('medal-warning').hidden = true;
    } catch {
      $('medal-warning').hidden = false;
    }
  }
  return result;
}

function finish() {
  showSection('end');
  const result = recordEnding(Date.now());
  showAward(book, result);
  $('terminal').hidden = item !== 'used';
  $('terminal').open = false;
  $('receipt').textContent = item === 'used' ? JSON.stringify(boardingReceipt, null, 2) : '';
  $('ending').textContent = result.medal.title;
  $('epilogue').textContent = result.text;
  const history = records(choices, legacy);
  const account = payroll(history, skipped, offset);
  showFinances(account);
  const log = history.slice(offset);
  const aligned = log.filter(entry => entry.granted === entry.allow).length;
  $('stats').textContent = (offset ? '後半の成績　' : '') + '規則に沿った判断 ' + aligned + ' / ' + log.length + ' 件　署名確認漏れ ' + account.misses + ' 件';
  $('log-title').textContent = '通行記録を見る';
  $('journal').open = false;
  $('log').replaceChildren(...log.map(({person,allow,reason,granted},i) => {
    const item = element('li', '');
    const heading = person.day + '日目 ' + clock(person.now) + '　' + person.name;
    item.append(element('b', heading), element('div', granted ? '通行許可' : '差し戻し'),
      element('div', '規則上は' + (allow ? '有効' : '無効') + '。' + reason + (account.charges[i].missed ? ' 署名未確認。' : '')));
    return item;
  }));
  $('ending').focus({preventScroll:true});
  $('end').scrollIntoView({block:'start'});
}

function finished() {
  return choices.length === total && !passage(total, item);
}

function viewed() {
  return finished() && Object.values(book).some(entry => entry.run === run);
}

function restart(later) {
  if (choices.length && !viewed() &&
      !confirm('進行中の勤務を上書きします。獲得した勲章は残ります。よろしいですか？')) return;
  run = crypto.randomUUID();
  legacy = false;
  item = 'none';
  choices = later ? firstWeek() : [];
  offset = choices.length;
  skipped = choices.map(() => false);
  save();
  present();
}

function home() {
  showSection('intro');
  showAlbum(book);
  $('savings').textContent = '所持金　' + finances().balance + ' 灯';
  $('later').hidden = !Object.keys(book).length;
  $('reset').hidden = !choices.length;
  if (choices.length) {
    $('resume').textContent = (offset ? '後半　' : '') + (choices.length - offset) + ' / ' + (total - offset) + ' 人を審査済み';
    $('start').textContent = finished() ? '結末を見る →' : '勤務を再開する →';
    $('intro').classList.toggle('cleared', viewed());
    if (viewed()) $('start').textContent = '前回の結末を見る →';
  }
}

$('terms').textContent = '初日は' + rates.initial + '灯（とう）から。日給は' + rates.wage + '灯、生活費は毎日' + rates.living +
  '灯。誤許可・誤拒否は1件につき' + rates.error + '灯、必要な署名の確認漏れは1件につき' + rates.missed + '灯の減給です。両方に該当すると合算されます。';
$('carry').textContent = '前半の給与と生活費を精算し、所持金' + openingBalance(week) + '灯で始まります。';

// Old saves did not distinguish the final decision from viewing its ending.
if (run === 'previous' && finished()) recordEnding(null);
home();
$('start').disabled = false;
$('start').onclick = $('next').onclick = present;
$('later').onclick = () => {
  showSection('handover');
  $('handover-title').focus();
};
$('takeover').onclick = () => restart(true);
$('cancel').onclick = () => {
  home();
  $('later').focus();
};
$('again').onclick = () => {
  home();
  $('later').focus({preventScroll:true});
  window.scrollTo(0, 0);
};
$('reset').onclick = () => restart(false);
$('allow').onclick = () => decide(true);
$('deny').onclick = () => decide(false);
