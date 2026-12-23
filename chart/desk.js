// A learned profile is a shortcut for selecting a local ledger entry.
// It is never a cached result or permission to board.
export function canAssist(paper,day,known,manual) {
  return day>1 && known.includes(paper.kid) && !manual.includes(paper.kid) &&
    !paper.type && !(day>=5 && paper.kid==='A1');
}

export function investigation(id,s) {
  switch (id) {
    case 'repair':return {
      cards:[
        ['工具箱','第六班の封印。機関室直通。'],
        ['修理班の作業票','第六班。九時から船内修理。工具だけでも先に。'],
        ['時刻表','旅客桟橋は霧のため十時に開く。']
      ],match:[0,1],choice:'toolsOnly',
      clue:'工具だけなら機関室に直送できる。レンは券が使えるまで岸で待てる。'
    };
    case 'inquiry':return {
      cards:[
        ['配達局の受領記録','七日目 16時　薬箱 07　診療所で受領。貨物三号便。'],
        ['港の運航簿','七日目　貨物三号便は欠航。代船なし。郵便船は別便。'],
        ['窓の外のミオ','未開封の薬箱 07 を抱えて、こちらに手を振っている。']
      ],match:[0,2],choice:'trace',
      clue:'届いたはずの箱がまだ港にある。箱の封印と受領記録を一緒に診療所へ送れる。',
      alternate:{match:[0,1],choice:'manifest',clue:'欠航した船で受領したことになっている。運航簿だけでも船長に確認を頼める。'}
    };
    case 'repeat':return {
      cards:[
        ['朝の乗船控え','N-09-17　'+(s.theft==='use'?'代理乗船で一席使用済み。':'提示のみ。乗船せず。')],
        ['仲買人の領収書','夕方便一席。代金受領。券番号の記載なし。'],
        ['カイの一回券','N-09-17　夕方便一席。名義はミオ。']
      ],match:[0,2],choice:'claim',
      clue:s.theft==='use'?'朝に使った券と同じ番号だ。控えを添えて仲買人へ返金を求められる。':'朝は提示だけ。席は残っている。名義人に券を返し、カイには返金を求められる。'
    };
    case 'clinic':return {
      cards:[
        ['港の作業記録','北倉庫は六日目に水没。設備の引き揚げは九日目。'],
        ['倉庫の地図','南倉庫は常温。薬の保管場所は北倉庫。'],
        ['海郵連の点検印','北倉庫　七日目に現地で冷蔵設備の動作を確認。']
      ],match:[0,2],choice:'challenge',
      clue:'点検日に設備は海の中だ。原本を残したまま、別の港に再点検を依頼できる。'
    };
  }
}

export function finding(file,pair) {
  if (pair.length!==2) return;
  return [file,file.alternate].find(rule=>rule?.match.every(i=>pair.includes(i)));
}

// A proposal takes effect only after both ports respond. The original morning
// decision stays in the log even if the player narrows the agreement.
export function agreement(s) {
  if (s.witness==='relay' || s.witness==='bags') return 'mail';
  if (s.witness==='defer') return 'wait';
  return s.route;
}

export function proposals(s) {
  const options={brief:'便と袋番号だけを送る',full:'宛先も含めて送る'};
  if (s.route==='escort') options.bags='郵袋だけの定期便を申請する';
  if (s.route!=='wait') options.defer='定期化せず、祭りの立会いを頼む';
  if (s.route==='wait' && ['pass','wait'].includes(s.noon)) options.relay='ゲンの紹介で白波島の中継便を申請';
  return options;
}

export function preview(id,choice,s) {
  if (id==='trust') return {
    cold:[agreement(s)==='wait'?'個別受付':'郵便を維持',agreement(s)==='escort'?'同行可':'個別確認','冷蔵便を止める。手紙は届くが薬の再配送は待つ。'],
    close:['停止','停止','海郵連に頼る便をすべて保留。再開には新しい合意が要る。'],
    pair:['両岸確認','立会い','ノアが両岸から得た回答を照合し、冷蔵便も動かす。'],
    bridge:['白波島経由','立会い','白波島の再点検を受け、薬を運ぶ。取扱記録は中継港にも残る。']
  }[choice];
  if (id==='witness') {
    const route=agreement({...s,witness:choice});
    if (choice==='relay') return ['白波島経由','個別確認','初日にゲンを通した縁で、中継港が袋の封印と受渡しを確認する。人の席は含まない。'];
    if (route==='wait') return ['未合意','祭りのみ','定期便は見送る。局員の立会いは放送が終わった後だけ。'];
    return ['定期便',route==='escort'?'当番限定':'個別確認',route==='escort'?
      '郵袋に加え、毎回名簿を照会した配達員だけが同行できる。':'船長に袋を預ける。配達員の乗船には別の根拠が要る。'];
  }
}

export function objective(s,day) {
  if (day<=7) return ['父娘の放送を届ける',
    s.witness ? (day<5?'両港の返事待ち':{mail:'郵袋便あり',escort:'同行便あり',wait:'立会いのみ'}[agreement(s)]) : '航路は未定',
    s.power ? (s.power==='light'?'七島に放送':'港内放送・新券あり') : '電源は未定'];
  return ['次の当番に港を託す',
    s.medicine ? (s.medicine==='wait' && !['bridge','pair'].includes(s.trust)?'薬は保留':'薬を発送') : '受領を調査',
    s.logs ? (s.logs==='names'?'実名控えあり':'番号のみ・当日限り') : '保存範囲は未定',
    s.rule ? {joint:'共同管理',central:'中央管理',local:'島別管理'}[s.rule] : '運営は未定'];
}
