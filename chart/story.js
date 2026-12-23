export const routes = {
  mail: ['郵袋の定期便','受領書を確かめた両港は、五日目に郵袋だけの定期便に合意した。','明日も袋はゲンに託せます。人の席には別の手続きが必要です。'],
  escort: ['配達員の同行便','三日目の引受と配達記録を両港が確認し、五日目に同行協定が成立した。','次の配達員も同行できます。本人の資格証とその日の当番表を照合してください。'],
  wait: ['一夜の立会い','凪島から返事が来た。七日目の放送後だけ局員が立ち会える。二袋目はまだ桟橋だ。','明日は立会いも定期便もありません。臨時に乗せるなら改めて確認と引受が必要です。']
};
export const choices = {
  mail: '袋だけをゲンに託す', escort: '私が引き受け、ミオと袋を通す', wait: '両方を止め、凪島に照会する',
  office:'発券所へ　カイは新券で通す', light:'灯台へ　カイは一度差し戻す',
  sack:'袋だけ託し、ミオは岸に残す', together:'協定で通す　資格と当番を照合', late:'放送後に局員の立会いで通す',
  renew:'新券を待って通す　一通分遅れる', ask:'ゲンに臨時乗船の方法を聞く', shore:'人も袋も岸に残し、無線で読む',
  signed:'当番を照合し、私が引き受ける', blank:'当番は未確認と記し、すぐ引き受ける', back:'桟橋に戻る'
};
export const reasons = {
  sack:'郵袋のみ。ミオは乗船せず。', together:'同行協定。凪島の資格証と当番表を確認。',
  late:'局員の立会い。今夜の便のみ。', renew:'発券所で再発行した A2 の新券を使用。',
  shore:'乗船なし。手紙は岸から朗読。', signed:'臨時乗船　当番の確認　済　／　引受人　あなた',
  blank:'臨時乗船　当番の確認　――　／　引受人　あなた'
};

export function finalOptions(route,power) {
  const regular = {mail:'sack',escort:'together',wait:'late'}[route];
  return [regular, power==='office' ? 'renew' : route==='escort' ? 'sack' : 'ask','shore'];
}

export function ending(route,power,action) {
  if (!finalOptions(route,power).flatMap(a => a==='ask' ? ['signed','blank'] : [a]).includes(action))
    throw new Error('Unavailable crossing');
  const scenes = {
    sack:['丸のところで','「ここで、お父さんと交代」','しばらくして、父は同じ一行をもう一度読んだ。岸で聞いていたミオが、「そこは読まなくていいのに」と笑った。'],
    late:['放送のあとで','「もう誰も聞いてないよ」「一人、いるだろう」','二つの袋が着いたとき、放送は終わっていた。父は椅子を回して、ミオの前に座った。ミオは宛名をひとつずつ、父にだけ読み上げた。'],
    shore:['対岸の二人','「お父さん、丸のところまで読んで」「……おまえ、そこから入るのか」','ミオは一番上の手紙を開き、小さな無線機に向けて読み始めた。'],
    blank:['空いた一行','「お父さん、一行目は私が読むね」','返事の代わりに、椅子を引く音がした。ゲンが控えを返しに来た。引受人の欄にはあなたの名。その上の「当番の確認」には、横線が一本引いてある。']
  };
  const [title,line,text] = scenes[action] ?? ['マイクの向こう','「ここで、お父さんと交代」「それは読まなくていいんだよ」',
    (action==='signed'?'父の第一声は船の上で聞いた。':'')+'灯台で、二人の笑い声がしばらく波の音に重なった。'+(action==='renew'?'再発行を待った分、最後の一通は読めずに残った。':'')];
  return {title,line,text,reach:power==='light'?'七つの島から放送を聞いた合図の灯が返った。':'返事の灯は港の船だけ。沖の島々は暗い。',record:reasons[action],handover:routes[route][2]};
}
