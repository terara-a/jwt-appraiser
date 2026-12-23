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
        ['港の運航簿','七日目　貨物三号便は欠航。臨時便は別帳簿。'],
        ['窓の外のミオ','未開封の薬箱 07 を抱えて、こちらに手を振っている。']
      ],match:[0,2],choice:'trace',
      clue:'番号は同じ。返送や重複もあり得る。封印を診療所と照合できる。',
      alternate:{match:[0,1],choice:'manifest',clue:'予定の船は欠航。別便や記入違いの可能性が残る。'}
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
  if (s.witness==='direct') return 'escort';
  if (s.witness==='defer') return 'wait';
  return s.route;
}

export function proposals(s) {
  const options={brief:'便と袋番号だけを送る',full:'宛先も含めて送る'};
  if (s.route==='escort') options.bags='郵袋だけの定期便を申請する';
  if (s.route!=='wait') options.defer='定期化せず、祭りの立会いを頼む';
  if (s.route==='wait' && ['pass','wait'].includes(s.noon)) options.relay='ゲンの紹介で白波島の中継便を申請';
  if (s.route!=='escort' && s.merchant==='cargo') options.direct='荷受けの実績で両港に同行協定を打診';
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
    if (choice==='direct') return ['交渉中','同行を打診','昼便の引渡証を添え、毎回の当番照会を条件にする。合意まで二日。名簿を扱う人が増える。'];
    if (choice==='relay') return ['白波島経由','個別確認','初日にゲンを通した縁で、中継港が袋の封印と受渡しを確認する。人の席は含まない。'];
    if (route==='wait') return ['未合意','祭りのみ','定期便は見送る。局員の立会いは放送が終わった後だけ。'];
    return ['定期便',route==='escort'?'当番限定':'個別確認',route==='escort'?
      '郵袋に加え、毎回名簿を照会した配達員だけが同行できる。':'船長に袋を預ける。配達員の乗船には別の根拠が要る。'];
  }
}

export function wish(day,slot) {
  const lines=[
    'ミオ「父の声が届くうちに、隣で一通だけ読んでみたい」',
    'ゲン「明日の朝も、無事に船を出したいんだ」',
    'ミオ「私が休みでも、次の子が袋を運べたらな」',
    'スズ「桟橋にも歌を待ってる子がいるの」',
    'カイ「明日の仕入れに間に合わせたい」',
    'ノア「沖の島まで、七つ全部に届けたいな」',
    '父の手紙「最後の一行は、おまえに頼みたい」',
    '診療所「夜の分だけでも、薬がほしいのです」',
    'キリ「二度も同じ席の代金を払わせたくない」',
    'ミオ「今日は父を、家で休ませたい」',
    'ユイ「話してくれた人の名は守りたい」',
    'ゲン「止めるなら、待たせる人に理由を話したい」',
    'レン「働いた日のことだけ、証明してほしいんだ」',
    'ノア「明日の当番が迷わないように」'
  ];
  if (day===7 && slot===1) return lines[5];
  return lines[day-1];
}

export function role(day) {
  return day<=3?'鑑定士':day<=7?'審査責任者':day<=11?'信頼基盤の設計者':'信頼基盤の運営責任者';
}
