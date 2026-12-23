import {agreement} from './desk.js';

// Save only player selections, never a computed authorization or raw identity data.
export const theories={
  unknown:'まだ決められない',other:'別便で届いたか、返送された',duplicate:'番号が重複した',
  error:'受領入力を誤った',falseReport:'意図的に受領と記した'
};
export const replies={
  captain:['ゲンに聞く','「臨時の小舟は出た。荷は封をしたままで、中身までは見ていないよ」'],
  radio:['診療所を呼ぶ','「今も薬は足りません。番号だけでは、受け取った箱か分かりません」'],
  office:['配達局に照会','「積込と受領の入力が同じ時刻です。原本の確認には数日かかります」']
};
export function normalize(data={}) {
  const calls=[...new Set(Array.isArray(data?.calls)?data.calls:[])].filter(id=>typeof id==='string' && Object.hasOwn(replies,id)).slice(0,2);
  return {
    calls,
    theory:Object.hasOwn(theories,data?.theory) && typeof data.theory==='string'?data.theory:'unknown',
    duty:data?.duty!==false, bag:data?.bag!==false, local:data?.local===true,
    running:data?.running===true,
    response:['pause','review','continue'].includes(data?.response)?data.response:null
  };
}

export function inquiryClock(data) {
  const n=data.calls.length;
  return {time:(9+n).toString().padStart(2,'0')+':00',missed:n>=2};
}

// Replay the recorded facts under today's agreement. The other pier's
// scheduled crossings are fictional inputs, not additional player visits.
const courier={issuer:'凪島郵便局',signature:true,current:true,type:'配達員'};
export function sampleRows(s) {
  return [
    {name:'ミオ',then:s.route==='escort'?'個別引受':'岸で待機',...courier,duty:true,bag:true},
    {name:'カイ',then:s.merchant==='pass'?'私用で引受':'荷物のみ',...courier,duty:false,bag:false},
    {name:'ゲン',then:'船長として受付',duty:true,bag:true}
  ];
}
export function assess(s,rule,row) {
  if (row.issuer!==courier.issuer || row.type!==courier.type || !row.signature || !row.current) return '資格を確認できない';
  if (agreement(s)!=='escort') return '同行協定なし';
  if ((rule.duty || s.witness==='direct') && !row.duty) return '当番外';
  if (rule.bag && !row.bag) return '郵袋なし';
  if (rule.local && !row.witness) return '立会い待ち';
  return '';
}

export function operations(s,rule) {
  const rows=[
    {day:8,...courier,duty:true,bag:true,witness:true},
    {day:9,...courier,duty:true,bag:false,witness:false},
    {day:10,...courier,duty:false,bag:true,witness:false},
    {day:11,...courier,duty:true,bag:true,witness:false}
  ];
  const automatic=rows.filter(row=>rule.running && !assess(s,rule,row));
  // The union certified both the cold store and the duty-list operator.
  // An independent witness supplies another basis for the duty claim.
  const affected=rule.local?[]:automatic;
  return {automatic,affected,usesList:rule.duty || s.witness==='direct',
    identifiable:s.logs==='names' && affected.length>0,
    cold:s.medicine==='send'};
}
export function impact(s,rule) {
  const {automatic,affected,usesList,identifiable,cold}=operations(s,rule);
  const basis=usesList?'当番表の裏付けが揺らいだ。':'当番を条件にしなかった便を見直す。';
  const who=identifiable?'実名控えで当事者を呼べる。':'集計だけが残り、窓口から個人をたどれない。';
  const note=affected.length?basis+' '+who:automatic.length?'全件に独立した立会いがある。':'自動で通した便はない。';
  return '別桟橋の四便中、自動同行 '+automatic.length+' 件。要再確認 '+affected.length+' 件。'+note+
    (cold?' 薬も海郵連認定の倉庫を経由した。':'');
}
export function deliveryNote(s,rule) {
  if (s.medicine==='wait') return '薬は港に残った。診療所では残りを分け合った。';
  if (inquiryClock(rule).missed || s.medicine==='via' || s.medicine==='direct' || (s.notice==='hold' && s.inquiry!=='manifest'))
    return '到着は翌朝。夜の分は隣の診療所から借りた。';
  return '夕方、診療所から薬を受け取ったと無線が入った。';
}
export function aftermath(s,rule) {
  const {affected,identifiable}=operations(s,rule);
  if (!rule.response) return '';
  if (s.trust==='close') return '全便停止に伴い、別桟橋の端末も止まった。再開の判断は次の当番に残った。';
  if (rule.response==='pause') return '自動同行を止めた。ゲンが窓口に椅子を並べた。最後の人が渡ったのは翌朝だった。';
  if (rule.response==='review') {
    if (!affected.length) return '次便からは必ず局員が立ち会う。夜の当番が一人増えた。';
    return identifiable?'控えをたどって本人に確認した。連絡のたびに、誰がどこへ渡ったのかを口にした。':
      '名前は残っていない。船長は桟橋で一人ずつ申し出を待った。';
  }
  return affected.length?'船は定刻に出た。控えの「未確認」の欄だけが、次の当番の机に残った。':
    '引き継いだ手順で、明日の第一便が動き出した。';
}

export function disclosure(s,rule) {
  const {automatic,affected,identifiable}=operations(s,rule);
  if (!automatic.length) return '';
  if (s.logs!=='names') return '別桟橋から送れるのは便ごとの人数だけ。名前を控えなかったので、今日も渡せない。';
  const count='別桟橋の自動同行 '+automatic.length+' 件。控えには名前と渡った日が並ぶ。';
  if (!identifiable || rule.response!=='review' || s.trust==='close') return count;
  return count+' 昨日、当番を確かめるために開いた '+affected.length+' 件にも、提出用の付箋がついている。';
}
