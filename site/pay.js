import {perDay} from './game.js';

// Only completed shifts settle. The saved decisions are the ledger, including
// the seven perfect shifts supplied by a day-eight start.
export const rates = {initial:100, wage:50, living:30, error:20, missed:5};

const levies = [
  {start:8, name:'国境警備税', amount:10,
    notice:'国境警備の強化に伴い、本日より国境警備税として日額10灯を徴収する。なお、本措置は一時的なものである。'},
  {start:10, name:'戦時特別税', amount:10,
    notice:'情勢の緊迫化に伴い、戦時特別税として日額10灯を追加徴収する。国境警備税の廃止時期は未定とする。'},
  {start:13, name:'国家存続協力金', amount:10,
    notice:'国家存続協力金として、日額10灯の自発的な拠出を求める。なお、給与からの天引きとする。'}
];

export function dailyPay(day, penalty) {
  const taxes = levies.filter(t => day >= t.start);
  const tax = taxes.reduce((sum,t) => sum + t.amount, 0);
  const notice = taxes.find(t => day === t.start)?.notice;
  return {taxes, tax, notice, net:rates.wage - rates.living - penalty - tax};
}

export function openingBalance(offset) {
  return rates.initial + offset / perDay * (rates.wage - rates.living);
}

function deduction(entry, skipped) {
  const wrong = entry.granted !== entry.allow;
  const missed = Boolean(skipped && !entry.person.opaque && entry.field !== 'alg');
  return {
    wrong, missed,
    amount:(wrong ? rates.error : 0) + (missed ? rates.missed : 0)
  };
}

export function payroll(log, skipped, offset = 0) {
  const opening = openingBalance(offset);
  let balance = opening;
  const days = [];
  const charges = log.slice(offset).map((entry,i) => deduction(entry, skipped[offset+i]));
  for (let i = perDay; i <= charges.length; i += perDay) {
    const shift = charges.slice(i-perDay, i);
    const errors = shift.filter(c => c.wrong).length;
    const missed = shift.filter(c => c.missed).length;
    const day = (offset+i)/perDay;
    const {taxes, tax, net} = dailyPay(day, errors * rates.error + missed * rates.missed);
    days.push({day, before:balance, errors, missed, taxes, tax, net, after:balance+net});
    balance += net;
  }
  const settled = charges.length > 0 && charges.length % perDay === 0;
  const pending = charges.slice(days.length * perDay).reduce((sum,c) => sum + c.amount, 0);
  const wage = days.length * rates.wage;
  const living = days.length * rates.living;
  const withheld = days.reduce((sum,d) => sum + d.errors * rates.error + d.missed * rates.missed, 0);
  const misses = charges.filter(c => c.missed).length;
  const tax = days.reduce((sum,d) => sum + d.tax, 0);
  return {opening, balance, days, charges, pending, wage, living, withheld, tax, misses, settled};
}

export function life(balance) {
  if (balance >= 200) return {
    title:'余裕', night:'港の食堂で、焼き魚を一尾まるごと頼んだ。',
    after:'小舟を買えるほどの蓄えができた。帳簿の隅に、いつか乗りたい船の絵を描いた。'
  };
  if (balance >= 100) return {
    title:'安定', night:'明日の朝のパンも買って帰った。',
    after:'来月の家賃を先に払った。久しぶりに目覚ましをかけずに眠れそうだ。'
  };
  if (balance >= 30) return {
    title:'節約', night:'今夜はスープだけで済ませた。',
    after:'擦り切れた上着に、もう一度だけ継ぎを当てた。次の給料日までは持つだろう。'
  };
  if (balance >= 0) return {
    title:'困窮', night:'暖房を切って、毛布にくるまった。',
    after:'財布の底を確かめ、夜明け前の荷下ろしの仕事に名前を書いた。'
  };
  return {
    title:'借金', night:'扉の下に家賃の督促状が届いていた。',
    after:'港の帳簿は閉じた。あなたの名前が残っているのは、大家の帳簿だ。'
  };
}
