import {checks} from './game.js';

const notes = {
  signature:'発行者 iss と鍵番号 kid が両方合う公開鍵を選び、署名鑑定機で照合する。デコードだけでは署名の正しさは分からない。鍵が違うときは選び直すこと。',
  exp:'時計と通行証の exp を UTC で比べる。期限と同じ時刻になったら、もう通せない。署名が一致しても、期限切れは差し戻す。',
  nbf:'利用開始時刻ちょうどから通行できる。',
  iss:'凪島との協定は停止中。発行者も確認する。',
  aud:'宛先が複数の場合は、その中に gate があればよい。',
  kid:'灯ノ浦の旧鍵 A1 は失効。署名が一致しても差し戻す。',
  alg:'対象外の署名方式は照合する前に差し戻す。',
  typ:'売店の引換券は旅客通行証として使えない。'
};

// Build the notebook from the port's rules without exposing a visitor's answers.
export function pagesFor(day) {
  const pages = new Map();
  for (let date = 1; date <= day; date++) {
    for (const {key,name,rule} of checks({day:date,opaque:true,signature:true})) {
      if (pages.get(key)?.rule !== rule) pages.set(key, {date,key,name,rule});
    }
  }
  return [...pages.values()];
}

export function openBook(book, day) {
  const pages = pagesFor(day);
  const page = book.querySelector('article');
  const back = book.querySelector('#back');
  const forward = book.querySelector('#forward');
  let index = 0;

  function turn(step) {
    if (index+step < 0 || index+step >= pages.length) return;
    index += step;
    const {date,key,name,rule} = pages[index];
    page.querySelector('#effective').textContent = '第 '+date+' 日　施行'+(date === day && day > 1 ? '　✦ 新規則' : '');
    page.querySelector('h2').textContent = name+'　'+key;
    page.querySelector('#condition').textContent = rule;
    page.querySelector('#note').textContent = notes[key];
    book.querySelector('#folio').textContent = (index+1)+' / '+pages.length;
    back.disabled = index === 0;
    forward.disabled = index === pages.length-1;
    if (step && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      page.animate([{transform:'perspective(600px) rotateY('+step*65+'deg)',opacity:.3},
        {transform:'none',opacity:1}], {duration:280,easing:'ease-out'});
    }
  }

  back.onclick = () => turn(-1);
  forward.onclick = () => turn(1);
  book.onkeydown = event => {
    if (event.key === 'ArrowRight') turn(1);
    if (event.key === 'ArrowLeft') turn(-1);
  };
  book.onpointerdown = start => {
    if (!start.isPrimary || start.button !== 0 || start.target.closest('button')) return;
    book.setPointerCapture(start.pointerId);
    book.onpointerup = end => {
      if (end.pointerId !== start.pointerId) return;
      const dx = end.clientX-start.clientX;
      if (Math.abs(dx) > Math.max(35, Math.abs(end.clientY-start.clientY))) turn(-Math.sign(dx));
    };
  };
  turn(0);
  book.showModal();
}
