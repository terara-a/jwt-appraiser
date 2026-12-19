import {$, element} from './dom.js';
import {rates, life, dailyPay} from './pay.js';

const money = n => n + ' 灯';
const signed = n => (n > 0 ? '+' : '') + money(n);

function row(label, value, style = '') {
  const line = element('div', '', 'pay-row ' + style);
  line.append(element('span', label), element('b', value));
  return line;
}

function receipt(day) {
  const situation = life(day.after);
  const slip = element('div', '', 'payslip');
  slip.append(
    element('h3', '第' + day.day + '日　給与明細'),
    row('基本給', signed(rates.wage)),
    row('審査規則違反　' + day.errors + '件', signed(-day.errors * rates.error)),
    row('署名確認漏れ　' + day.missed + '件', signed(-day.missed * rates.missed)),
    row('生活費', signed(-rates.living)),
    ...day.taxes.map(t => row(t.name, signed(-t.amount))),
    row('本日の収支', signed(day.net), day.net < 0 ? 'net loss' : 'net'),
    row('所持金', money(day.before) + ' → ' + money(day.after)),
    element('p', situation.night, 'night-note')
  );
  return slip;
}

export function showWallet(account) {
  $('wallet').textContent = '所持金 ' + money(account.balance);
  $('score').textContent = '署名確認漏れ ' + account.misses + ' 件';
}

export function showForecast(day, account) {
  const previous = account.days.at(-1);
  $('previous-pay').hidden = !previous;
  $('previous-pay').open = false;
  $('previous-slip').replaceChildren();
  if (previous) $('previous-slip').append(receipt(previous));
  const {notice, net, tax} = dailyPay(day, account.pending);
  $('tax-news').hidden = !notice;
  $('tax-news').textContent = notice ? '給与通達　' + notice : '';
  $('forecast').hidden = false;
  $('forecast').textContent = '本日の収支見込　' + signed(net) + (tax ? '（徴収額 ' + money(tax) + '）' : '');
  $('forecast').classList.toggle('loss', net < 0);
}

export function showCharge(account, granted) {
  const charge = account.charges.at(-1);
  const reasons = [];
  if (charge.wrong) reasons.push(granted ? '誤許可' : '誤拒否');
  if (charge.missed) reasons.push('署名確認漏れ');
  $('charge').textContent = charge.amount ? reasons.join('・') + '　減給 ' + signed(-charge.amount) : '今回の減給なし';
  $('charge').classList.toggle('loss', charge.amount > 0);
  const day = account.days.at(-1);
  $('daily').replaceChildren();
  if (account.settled) {
    $('daily').append(receipt(day));
  }
}

export function showFinances(account) {
  const situation = life(account.balance);
  $('life').textContent = situation.title + '　／　所持金 ' + money(account.balance);
  $('after').textContent = situation.after;
  $('accounts').open = false;
  $('period').textContent = '給与と生活費を見る（' + account.days[0].day + '〜' + account.days.at(-1).day + '日目）';
  $('ledger').replaceChildren(
    row('開始時の所持金', money(account.opening)),
    row('基本給の合計', signed(account.wage)),
    row('減給の合計', signed(-account.withheld)),
    row('生活費の合計', signed(-account.living)),
    row('税・協力金の合計', signed(-account.tax)),
    row('最終所持金', money(account.balance), 'net'),
    ...account.days.map(day => {
      const details = element('details', '');
      details.append(element('summary', '第' + day.day + '日　' + signed(day.net)), receipt(day));
      return details;
    })
  );
}
