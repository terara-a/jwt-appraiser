import {$, element} from './dom.js';
import {complete, master, visibleMedals} from './medals.js';

function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', './medals.svg#' + id);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.append(use);
  return svg;
}

function meter(book) {
  const count = Object.keys(book).length;
  const max = visibleMedals(book).length;
  const progress = element('progress', '');
  progress.max = max;
  progress.value = count;
  progress.setAttribute('aria-label', '発見した結末');
  const row = element('div', '', 'meter');
  row.append(element('b', '発見した結末　' + count + ' / ' + max), progress);
  return row;
}

function openMedal(medal, entry) {
  const owned = entry || medal === master;
  const title = element('h2', owned ? medal.title : '未獲得の勲章');
  title.id = 'medal-name';
  $('detail').replaceChildren(icon(owned ? medal.id : 'lock'), element('p', medal.number, 'kicker'), title);
  if (!owned) {
    const hint = element('details', '');
    hint.append(element('summary', 'ヒントを見る'), element('p', medal.hint));
    $('detail').append(hint);
  } else {
    $('detail').append(element('p', entry?.text ?? medal.text));
    if (entry) {
      const date = entry.date === null ? '過去の勤務記録から復元' :
        '初回獲得　' + new Date(entry.date).toLocaleDateString('ja-JP');
      $('detail').append(element('p', date + '　到達 ' + entry.count + ' 回', 'meta'));
    }
  }
  $('medal-dialog').showModal();
}

export function showAlbum(book) {
  $('collection').replaceChildren(meter(book));
  const list = visibleMedals(book);
  const display = complete(book) ? [...list, master] : list;
  $('medals').replaceChildren(...display.map(medal => {
    const entry = book[medal.id];
    const owned = entry || medal === master;
    const button = element('button', '', owned ? 'earned' : 'locked');
    const label = owned ? medal.title : medal.number;
    button.append(icon(owned ? medal.id : 'lock'), element('span', label));
    button.setAttribute('aria-label', owned ? label + 'を振り返る' : label + ' 未獲得・ヒント');
    button.onclick = () => openMedal(medal, entry);
    return button;
  }));
}

export function showAward(book, result) {
  const {medal, first, fresh, mastered} = result;
  const stamp = icon(medal.id);
  if (fresh) stamp.classList.add('new-medal');
  $('prize').replaceChildren(stamp, element('p', medal.number, 'kicker'),
    element('b', fresh ? '勲章「' + medal.title + '」を獲得！' : 'この結末への到達　' + book[medal.id].count + ' 回'),
    meter(book));
  if (first) $('prize').append(element('p', '8日目からの勤務が解放されました。ホームから別の未来を探せます。'));
  if (mastered) $('prize').append(icon(master.id), element('b', '全結末達成　' + master.title), element('p', master.text));
  if (Object.keys(book).length < visibleMedals(book).length) {
    $('prize').append(element('p', 'まだ見ぬ結末があります。ホームの勲章からヒントを読めます。'));
  }
}
