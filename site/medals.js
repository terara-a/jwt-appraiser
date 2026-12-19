import {visitor, judge, ending, total} from './game.js';
import {passage} from './passage.js';

export const medalsKey = 'jwt-appraiser.medals.v1';
export const medals = [
  ['order', '模範審査官', '初日から最後まで、規則に背かず窓口を守ろう。'],
  ['dawn', '凪の朝', '小さな反抗をひとつ。けれど、国を揺らすほどの波は立てずに。'],
  ['rescue', '名もなき英雄', '武器を止め、薬と避難船を通そう。港の人々が覚えている。'],
  ['press', '暴かれた真実', '記者だけでは記事は書けない。証拠も海の向こうへ。'],
  ['flag', '革命の夜', '仲間と合図、そしてその声を届ける放送塔が必要だ。'],
  ['dove', '無血革命', '真実を届け、武器を退け、市民の声と停戦の知らせを放送に乗せよう。'],
  ['blades', '内戦', '両陣営が武器を手にしたとき、港はどうなるだろう。'],
  ['purge', '粛清', '規則を何度も破ってみよう。あなたを審査している者もいる。'],
  ['ship', '亡命', '最終便に、審査官の席を用意できる船長がいる。']
].map(([id, title, hint], i) => ({id, title, hint, number:'No. 0' + (i + 1)}));

const secret = {id:'compass', title:'地図にない島', number:'SECRET'};
export const master = {id:'book', title:'灯ノ浦の語り部', number:'COMPLETE',
  text:'革命も、戦争も、平穏も。この港に訪れたすべての未来を、あなたは見届けた。'};
const endings = [...medals, secret];

export function visibleMedals(book) {
  return book[secret.id] ? endings : medals;
}

export function complete(book) {
  return endings.every(({id}) => book[id]);
}

export function readBook(storage) {
  const data = JSON.parse(storage.getItem(medalsKey));
  const book = {};
  for (const {id} of endings) {
    const entry = data?.[id];
    if (Number.isSafeInteger(entry?.count) && entry.count > 0 && typeof entry.text === 'string'
        && typeof entry.run === 'string' && (entry.date === null || Number.isFinite(entry.date))) {
      book[id] = entry;
    }
  }
  return book;
}

// A completed pre-medal save has no timestamp. Keep that distinction in the album.
export function award(book, choices, item, legacy, run, date) {
  if (choices.length !== total || passage(total, item)) return null;
  const [title, text] = ending(choices, item, legacy);
  const medal = endings.find(entry => entry.title === title);
  const old = book[medal.id];
  const first = !Object.keys(book).length;
  if (old?.run !== run) {
    book[medal.id] = {text, run, date:old ? old.date : date, count:(old?.count ?? 0) + 1};
  }
  return {medal, text, first, fresh:!old, mastered:!old && complete(book)};
}

export const week = 21;

export function firstWeek() {
  const choices = [];
  while (choices.length < week) choices.push(judge(visitor(choices)).allow);
  return choices;
}
