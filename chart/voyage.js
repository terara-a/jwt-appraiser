import {agreement as agreed,proposals} from './desk.js';
import {routes,choices,finalOptions,ending} from './story.js';

export const people = {mio:'配達員 ミオ',gen:'船長 ゲン',kai:'行商人 カイ',noa:'通信士 ノア',
  ren:'機関士 レン',suzu:'楽士 スズ',press:'記者 ユイ',guard:'監察官 キリ'};
export const days = ['最初の郵便船','早すぎる朝','二袋目の手紙','ふたつの桟橋','一台の予備電源','引換券の歌','灯送りの夜',
  '届いたことになった薬','二人目の乗客','返事のできる鍵','言わなくてよい名前','消された点検日','誰が灯を守るか','次の読み手'];
export const times = ['09:00','12:00','17:00'];
const named = ids => Object.fromEntries(ids.map(id=>[id,choices[id]]));
const regular = {pass:'通す',deny:'差し戻す'};
const doc = (kid,sub,fields={},extra={})=>({kid,sub,fields,...extra});
const a = (sub,fields={},extra={})=>doc('A1',sub,fields,extra);
const hour = (day,h)=>Date.UTC(2037,6,day,h)/1000;
const one = doc('A2','ミオ',{jti:'N-09-17',trip:'九日目・夕方便'});
const call = (holder,replay=false)=>doc('A2',holder,{},{holder,replay});
const delivery = doc('D1','診療所',{parcel:'薬箱 07',received:true,ship:'貨物三号便',receivedAt:hour(7,16)});
const order = doc('G1','港の鑑定士',{request:'全配達員の移動履歴を提出'});
const oldPass = a('ミオ',{trip:'灯送り・最終便'});

// Stable IDs keep the archive independent of translated labels or changed dialogue.
function visit(id,person,title,line,text,options=regular,papers=[]) {
  return {id,person,title,line,text,options,papers};
}
export function festival(s) {
  const e=ending(agreed(s),s.power,s.action);
  const text=s.witness==='defer'?e.text.replace('二つの袋','最後の袋'):e.text;
  return {...e,text,reach:s.radio==='live'?e.reach:'生放送は途切れた。ノアが録音を'+(s.power==='light'?'七島':'港の船')+'へ送り直した。'};
}
function confirmedByPort(s) {
  return ['ask','trace'].includes(s.inquiry) || ['check','challenge'].includes(s.clinic);
}
export function itinerary(s) {
  const early=agreed(s)==='wait';
  const joined=agreed(s)==='escort';
  const supply=s.power==='office';
  const recorded=s.logs==='names';

  const agreement=routes[agreed(s)];
  const confirmed=confirmedByPort(s);
  const pending=s.route==='wait' && s.witness!=='relay'?'二袋目もまだ桟橋だ。':'';
  return [
    visit('first','mio','最初の一袋','灯台守の父に、凪島の手紙を届けるの。私、毎年いちばん乗りなんだ。',
      '七日目の灯送りに、父が島々の手紙を読み上げる。あなたは今日から十四日間、この港の鑑定士だ。まず券を読み、発行元と鍵番号が合う公開鍵を選ぼう。',regular,[a('ミオ')]),
    visit('noon','gen','正午の汽笛','汽笛が鳴り終わるまでは、まだ正午だろう？',
      'この港では、有効期限と同じ時刻にはもう使えない。船長が時計の針をじっと見ている。',{wait:'新しい券を待って次便に通す',pass:'私が引き受けて今通す',deny:'今日は差し戻す'},[a('ゲン',{exp:hour(1,12)})]),
    visit('tune','suzu','潮風の楽譜','名前、読めるでしょう？　海水をかぶったのはほんの少しよ。',
      '楽士の鞄から、濡れた楽譜がのぞく。券の文字が読めても、署名が合うとは限らない。',{repair:'差し戻し、再発行を手配する',pass:'楽団の引受で通す'},[a('スズ',{},{damaged:true})]),
    visit('repair','ren','一時間早い修理屋','機関が止まった。何か先に運び込めないか？',
      '霧の朝。利用開始時刻ぴったりから使える券だ。修理班からも迎えが来ている。',{wait:'十時まで待ち、通す',now:'修理班に引き渡して今通す',toolsOnly:'工具を直送し、レンは十時に通す'},[a('レン',{nbf:hour(2,10)})]),
    visit('test','noa','灯台からの呼び声',s.first==='pass'?'一袋目、届いたよ。灯台守がもう練習してる。':'昨日、配達員が戻ったって？　船長が袋だけ届けてくれたよ。',
      '放送室の時計を港に合わせる仕事だ。ノアの券はちょうど今から使える。',regular,[a('ノア',{nbf:hour(2,12)})]),
    visit('market','kai','夜市の荷車','いつもは先に店を開けて、帰りにこの船に乗るのさ。',
      s.repair==='toolsOnly'?'先に届いた工具で作業が進み、レンが着く頃には船が動いていた。':s.repair==='wait'?'修理が押して、夜市への最終便になった。':'修理が済んで、夜市行きの臨時便も出る。',regular,[a('カイ',{exp:hour(2,18)})]),
    visit('route','mio','二袋目の手紙','灯送りの夜に父が手紙を読むの、今年で最後なの。今度は私も、隣で読みたいんだ。',
      '今朝、旅客協定が停止。ミオの資格証は凪島のもの。乗船許可証は灯ノ浦の出張所が出す。ゲン「今日の当番表に名はある。あんたが引き受けるなら、この便だけは乗せられるぞ」',named(['mail','escort','wait']),[doc('N1','ミオ')]),
    visit('merchant','kai','同じ島の券','ミオと同じ局で荷物を運んでる。俺も店まで乗せてくれないか。',
      '配達員の資格はある。だが今日は非番で、目的は私用だ。'+(joined?'朝の引受はミオの一便だけ。':'旅客協定は止まったまま。'),
      {cargo:'荷物だけ託し、本人は差し戻す',pass:'私用と記録し、個別に引き受ける'},[doc('N1','カイ')]),
    visit('witness','gen','預かったもの','次の当番にも、今日のことが分かるようにしとこう。',
      s.route==='wait'?(s.noon==='deny'?'朝の袋はまだ岸だ。今夜は凪島に立会いを頼める。':'初日に世話になったからな。白波島の船長を紹介できる。あとは両港の確認次第だ。'):
        '朝の受領書が届いた。今夜はどこまで協定にする？　名前を送れば、向こうにも写しが残るぞ。',proposals(s)),
    visit('tools','ren','倉庫の鍵','工具の荷下ろしだけだ。こっちの桟橋から入れないか。',
      '貨物桟橋と旅客桟橋が分かれた。券の宛先を見てほしい。',{cargo:'貨物桟橋へ案内する',pass:'立会いで旅客桟橋を通す'},[a('レン',{aud:'cargo'})]),
    visit('slip','mio','名前のない紙片','これはゲンから。私の切符じゃないよ。預かってくれる？',
      '紙には「t4p7Qm2V_Bk8sG92Wn5aD0fL」。三つの部分に分かれていない。港では読めないが、別の船では使えるかもしれない。ミオは返事を待って岸に戻る。',
      {hold:'紙片を預かる',return:'ミオに返す'}),
    visit('song','suzu','六時からの歌',s.tune==='pass'?'この間のお礼に、一曲だけ。':'今度は濡れないようにしてきたわ。',
      '演奏の予約は十八時から。開場までの一時間、桟橋にも聴衆が集まった。',{shore:'岸で一曲弾いてから通す',pass:'舞台係の引受で先に通す'},[a('スズ',{nbf:hour(4,18)})]),
    visit('battery','ren','波の音の続き','灯ノ浦の古い鍵が漏れた。予備電源は一台だ。発券所か、灯台か、昼までに決めてくれ。',
      (s.witness==='direct'?'二日間の交渉で、両港は昼便の荷受け実績を確認。資格証と当番表を毎回確認する同行協定を結んだ。':s.witness==='relay'?'両港が白波島の引渡証を確認し、郵袋の中継便に合意した。':s.witness==='defer'?'定期便は見送られた。七日目の放送後に局員が立ち会う。':agreement?.[1]??'')+' 発券所の A1 は停止。新しい鍵は A2。凪島の資格証には影響がない。',
      {both:'両方の桟橋を通し、電源を降ろす',cargo:'貨物側だけを通し、電源を降ろす'},[doc('A2','レン',{aud:['cargo','akari-port']})]),
    visit('power','kai','一台の予備電源','店を閉めて券を取り直しに来たんだ。今日の船を逃すと、明日の仕入れができない。',
      '発券所なら新券を出せる。灯台なら七島に放送が届く。沖の島からの手紙「今年もお父さんの声を聞かせてください。母はもう、船に乗れる体ではありません」',named(['office','light']),[a('カイ')]),
    visit('relay','noa','小さな中継船',supply?'発券所に灯がついたね。沖には録音を届けようか。':'七つの島に届くよ。でも発券所の前が、すごい列だ。',
      '中継船は一隻。録音の配達と、順番待ちの人を休ませる場所のどちらに使う？',{record:'録音を届ける船にする',seat:'船室を待合室にする'}),
    visit('coupon','gen','よく似た二枚','売店と船の券、同じ端末に入れててね。こっちかな。',
      '売店も発券所の端末を使う。署名のほかに、何のための券かも確かめる。',{retry:'乗船券を探してもらう',pass:'当番表で船長を確認して通す'},[doc('A2','ゲン',{},{type:'coupon'})]),
    visit('music','suzu','休符の丸','ミオの原稿に、大きな丸をつけてあげた。そこで息を吸うの。',
      s.song==='shore'?'桟橋で歌った子たちが、窓の下で続きを待っている。':'舞台の椅子がひとつ、放送室へ運ばれていく。',
      {pass:'放送室へ通す',shore:'岸で合唱を頼む'}),
    visit('queue','kai','行列の最後尾',supply?'昨日の新券で仕入れができたよ。明日は俺が列を整理しよう。':'仕入れには行けなかった。せめて待っている人に温かいものを。',
      s.relay==='seat'?'船室にはもう湯気が立っている。':'中継船は録音を運ぶ準備に出た。',{pass:'手伝いを頼んで通す',deny:'今日は店に帰す'}),
    visit('festivalPass','mio','交代のしるし','父がここに丸をつけたの。私にマイクを渡すところ。……昨日より丸が大きい。',
      '三日目の夕方、凪島の灯ノ浦出張所で発行された祭り用の券だ。'+pending,{check:'旧券を退け、資格証も照合する',refer:'旧券を退け、船長に資格照会を頼む'},[oldPass]),
    visit('radio','noa','一行目までの時間','生でつなぐ？　少し遅らせて、録音で息を合わせる？',
      s.test==='pass'?'放送室と港の時計が、同じ音で時を打つ。':'時計がずれている。ノアが手で合図を出す。',{live:'生放送の回線を開く',delay:'録音して少し遅らせる'}),
    visit('action','gen','最終便',early?'局員が来るのは放送後だ。それまで待たせるか？':s.witness==='relay'?'白波島の中継船が来た。袋なら今夜も託せるぞ。':joined?'両港の同行協定がある。当番と資格を照合できれば乗せられる。':'三日目に預かった袋、ちゃんと届いただろう。あれで五日目に定期便が決まったんだ。袋なら今日も運べるぞ。',
      (s.festivalPass==='refer'?'船長が局にミオの資格を確認した。':'凪島の配達員資格証を確認する。')+(supply?'新券を待つと一通分遅れる。':'発券所は閉まっている。'),
      named(finalOptions(agreed(s),s.power).flatMap(id=>id==='ask'?['signed','blank']:[id])),s.festivalPass==='check'?[doc('N1','ミオ')]:[]),
    visit('inquiry','press','凪島からの一通','昨日、うちの薬が届いたでしょう。だから今日、あの人が病院へ行ったことも、あなたの港で分かるんですか。',
      'ユイが封筒を差し出す。底に薬の受領記録が一枚。'+(s.slip==='hold'?'隣には、港が回収を求めている無記名の紙片がある。':''),
      {ask:'診療所に直接尋ねる',file:'記録を預かり、取材を先に通す',trace:'封印と受領記録を送り、現地の証言を確保する',manifest:'船長に運航簿を託し、別便を探す',suspend:'配達局の認定利用を一時停止する'},[delivery]),
    visit('notice','guard','二通の鍵替え','再配送の船を出す。A1 を戻せと発券所から、停止を続けろと保全局から連絡が来た。',
      '発券所は乗船券を出せる。鍵の状態を変える権限は保全局だけにある。両方の署名を照合しよう。',
      {safe:'保全局の通知で停止を継続',hold:'更新を保留し、再照会する'},[a('A1',{instruction:'再開'},{type:'update'}),doc('S1','A1',{instruction:'停止継続',version:3})]),
    visit('medicine','mio','受領印の向こう','七番の箱、ここにあるよ。昨日の便から戻ったのか、別の箱か、私にも分からない。',
      (s.inquiry==='manifest'?'ゲンが空きのある冷蔵船を見つけた。':s.inquiry==='trace'?'診療所が封印を照合した。「受領印はうちのものではありません」。':confirmed?'診療所から「空の棚のままです」と返事が来た。':'七番の箱が届いたか、まだ分からない。')+(s.inquiry==='manifest'?'この船なら鍵の再照会を待たずに薬を積める。':s.notice==='hold'?'乗船券の確認待ちで一便遅れる。':'鍵の通知を確かめても、配達局の記録は変わらない。'),
      {
        ...(s.inquiry==='suspend'?{}:{send:'海郵連の冷蔵認定を使う　倉庫に依存'}),
        wait:'確認を待つ　薬は港に残る',
        ...(confirmed?{direct:'診療所との直接合意で送る　翌朝着'}:{}),
        ...(s.witness==='relay'?{via:'白波島を経由する　翌朝着'}:{}),
        ...(s.inquiry==='manifest'?{staff:'ゲンの別便で局員に立会いを頼む'}:{}),
        personal:'自分の名で追加分を送る　今便限り'
      }),
    visit('theft','suzu','名義はミオ','ミオから預かったの。私が代わりに受け取ってくる。',
      '夕方便の一回券に紛失の届けがある。スズの話と、券に書かれた名前は違う。まだ使われていない。',{use:'私の責任で一席を使い、代理を通す',deny:'委任を確認できるまで差し戻す'},[one]),
    visit('logs','guard','二重予約の席','控えを残せば、席を失った人に連絡できる。けれど、誰が渡ったかも分かる。',
      (joined?'同行便の当番照会の控えもある。':'')+'一回券の使用済み番号は出航まで保管する。本人の名前も十四日目まで残すか。',{names:'実名の乗船控えを残す',short:'今夜まで券番号だけ残す'}),
    visit('repeat','kai','二人目の乗客','仲買人が一席あると。ほら、正規の券だよ。',
      '夕方便はまもなく出る。朝から窓口に残っている控えと照らし合わせられる。',
      {stop:'いったん差し戻す',other:'別の救済席を手配する',claim:'控えを添えて仲買人に返金を求める'},[one]),
    visit('proof','guard','今だけの問い','この端末に、今ここでしか答えられない問いを出してほしい。',
      '新しい乗船券には端末の公開鍵も入っている。港が毎回変える合言葉に、端末の鍵で署名してもらう。',regular,[call('キリ')]),
    visit('replay','ren','昨日の返事','水に落とした。昨日の応答なら、ここに残ってる。',
      'レンが差し出した記録は正規の端末が作ったものだ。今日この港での応答になるだろうか。',{crew:'修理班の立会いで通す',deny:'新しい応答を待つ'},[call('レン',true)]),
    visit('father','mio','父の端末','父が寝てる間に、代わりに手続きを。端末ならここにあるよ。',
      '端末の持ち主は父。目の前にいるのは娘だ。父が何を頼んだかは分からない。',{ask:'父に委任の範囲を尋ねる',pass:'今夜だけ引き受けて通す'},[call('灯台守')]),
    visit('privacy','press','言わなくてよい名前','取材先まで分かる名簿は、窓口で開きたくない。',
      (s.father==='ask'?'父の返書「娘に頼んだのは、録音の受取だけです」。':'ミオが録音の箱を抱えて帰った。')+'ユイは別発行の同行資格証と、取材先入りの名簿を持つ。',{minimal:'同行資格証だけを求める',full:'取材先入りの名簿も預かる'}),
    visit('refuge','gen','潮をかぶった端末','避難船の付き添いだ。端末の電源が入らない。名前を呼べば、子どもらが返事をするよ。',
      s.replay==='crew'?'レンの修理班が立会いを申し出た。':'診療所の看護師が次の船で来る。',{assist:'立会いで通す',deny:'確認できるまで差し戻す'}),
    visit('audit','guard','空席の持ち主','同じ席を買った子に、代金を返したい。控えを見せてもらえるか。',
      recorded?'実名の控えで予約をたどれる。閲覧の範囲を決める。':'番号の控えは期限どおり消えた。窓口から本人をたどれない。',
      recorded?{limited:'該当の一件だけ照会する',all:'名簿を含む全件を監察官に見せる'}:{call:'名乗り出られる返金窓口を開く',none:'追跡を打ち切る'}),
    visit('line','noa','二つの回線','灯台の線を直したよ。配達局を通さず、両岸の倉庫に直接つなげられる。',
      s.repair!=='wait'?'二日目に直した中継器が、ここで役に立った。':'古い中継器が熱を持っている。通信士が交代で見張る。',{direct:'両岸に直接照会する',union:'海郵連の回線で回答を求める'}),
    visit('clinic','kai','消された点検日','引き揚げた設備の作業票だ。あの点検印、俺にはどうも腑に落ちない。',
      '配達局の原本には積込を受領と書き換えた跡。冷蔵設備を点検したという海郵連の認定も届いている。',{check:'港の作業記録と照合する',seal:'原本を封印して保全する',challenge:'白波島に設備の再点検を依頼する'},[doc('F1','配達局',{mark:'北倉庫・七日目・冷蔵設備点検済'})]),
    visit('trust','mio','どの灯を消すか','手紙まで止まるの？　父、返事を書き始めたばかりなのに。',
      '海郵連が点検した当番表の管理元にも調査が入った。記録の誤りはまだ確定していない。凪島の資格証の署名は今も合う。'+(s.clinic==='challenge'?'白波島の局員が代替倉庫を点検し、両港から中継の許可が届いた。':s.line==='direct'?'両岸から独立した返事が届いた。':'別の確認先を持てなかった。'),
      {cold:'冷蔵便だけ止める',close:'海郵連に頼る全便を止める',...(s.line==='direct'?{pair:'両岸の確認で代替運航する'}:{}),...(s.clinic==='challenge'?{bridge:'白波島の点検済み倉庫を経由する'}:{})},[doc('N1','ミオ')]),
    visit('boat','gen','名前のない桟橋',s.slip==='hold'?'あの紙片、まだ持ってるか。閉鎖の晩、桟橋の奥で一隻待ってる。':'明日の晩、あんたの窓口も閉まるな。',
      '紙片は船の端末だけが読める。港の回収箱は今夜撤去される。'+(s.trust==='close'?'海図から航路が消えた。':'明朝の船から返事が来た。'),
      s.slip==='hold'?{keep:'紙片を持ち続ける',submit:'回収箱へ入れる'}:{stay:'当番に航海日誌を渡す',copy:'船長にも手順を伝える'}),
    visit('share','guard','正しい署名の命令','政府から全配達員の移動履歴を出せと。監察官の私にも、断った理由を書く欄はある。',
      (recorded?(joined?'三日目の善意から生まれた同行便の実名記録も、提出対象になる。':'実名の乗船控えが残っている。'):'期限を過ぎた記録は復元できない。')+'今後の全港共有も求められている。',
      {all:'残っている控えを提出し、今後は実名共有',limit:'本人同意のある一件に限る',refuse:'提出せず、今後も保存を最小限に'},[order]),
    visit('rule','ren','明日、あなたがいなくても','俺の未払いを証明するには、俺が働いた日の控えだけでいい。明日からは誰が管理する？',
      '中央なら停止を一斉に伝えられる。島別なら回線が切れても動ける。共同運営には二港の合意が要る。'+(s.trust==='close'?'再開には新たな根拠が必要だ。':''),
      {central:'中央で一括管理する',local:'島ごとに管理する',joint:'二港で共同管理する'}),
    visit('voice','suzu','潮目の歌','潮目の仲間が欠配を見た。名を読まずに、声だけ届けてほしいの。',
      s.share==='all'?'声を隠しても、乗船記録から絞り込めるかもしれない。':'波の音に、かすかな歌声が混じった。',{anon:'声を伏せて代読する',live:'本人の希望を確かめ、生の声を流す'}),
    visit('pact','press','訂正記事','私たちも、受領印を信じて記事にした。訂正は一面に載せる。新しい協定はどうする？',
      confirmed?'現地の証言がそろった。両港が新しい取り決めを待っている。':'独立した証言が足りない。共同運営にはまだ署名が一つ足りない。',{sign:'両港に批准を求める',single:'今はこの港だけで試す'}),
    visit('dispatch','noa','最後の周波数','あなたがいなくなる朝に、次の人が困らないように。何を送ろうか。',
      '放送なら両港に届く。手紙なら個別の事情を書けるが、届くのは次の便。何も送らず、運航を見合わせることもできる。',
      {air:'両港へ運用手順を放送する',post:'次の当番へ手紙を託す',stop:'全便を待機させ、再審議を求める'})
  ];
}

export const ports = {
  bay:['湾内の朝','疑わしい荷は一つも入らなかった。防波堤の外では、正しい薬を積んだ船も朝を待っている。'],
  trace:['消えない航跡','はぐれた家族が一晩で見つかった。翌週から、ユイ宛ての手紙は一通も来なくなった。'],
  clock:['ひとつの時計','なくした券はどの島でも戻るようになった。ある朝、ひとつの誤った停止通知で七島の汽笛が一斉に止んだ。'],
  circle:['持ち回りの灯','薬の船が戻った。小さな島の通信士も、隔週で点検に出る。留守の晩にはミオが無線を預かる。'],
  market:['それぞれの朝市','回線が切れても朝市は開く。別々の港で同じ一席が売れた日、二人の子が一つの椅子に腰かけた。'],
  ledger:['渡し守の帳面','正式な返事を待つ間、船長たちが当番で人を渡した。初めて来た旅客が、どの船長に頼めばいいかと立ち尽くしていた。']
};

export function tomorrow(s) {
  const signed=s.pact==='sign' && confirmedByPort(s) && s.dispatch==='air';
  const closed=s.dispatch==='stop'||(s.trust==='close' && !signed);
  const port=closed?'bay':s.share==='all'?'trace':s.rule==='central'?'clock':
    s.rule==='local'?'market':signed?'circle':'ledger';
  const letters=[];
  if (s.medicine==='wait' && !['pair','bridge'].includes(s.trust) && port!=='circle')
    letters.push(['きれいな記録','診療所から未使用の受領印が返ってきた。「次に船が動くときは、薬を先にお願いします」']);
  else letters.push(['薬箱の底','「届いたよ」。今度の紙には、先生の小さな字で、箱を開けた時刻まで書いてあった。']);
  if (agreed(s)==='escort' && signed && !closed)
    letters.push(['余白から始まった便','次の当番が、初めて見る配達員を迎えた。資格と当番を確かめると、その人のために一席を空けた。']);
  if (s.boat==='copy') letters.push(['船長の写し','あなたの控えにはなかった、小さな字が一行増えた。「困ったら、船に声をかけてくれ。ゲン」']);
  if (s.share==='limit' && s.logs==='names') letters.push(['一人分の明細','レンの署名が添えられた一日分だけを渡した。翌月、未払いの賃金が届いた。']);
  if (s.action==='blank') letters.push(['空いた一行','あの夜の一行目を、父は何度も聴き返した。船長の控えの横線は、今もそのままだ。']);
  if (s.logs==='short') letters.push(['消した名前','レンの勤務を裏付ける乗船控えはもうなかった。'+(s.replay==='crew'?'代わりに修理班が証言を申し出た。':'レンはもう一度、船長を捜しに出た。')]);
  if (s.privacy==='full' && s.audit==='all')
    letters.push(['宛先のない封筒','照会された名簿から取材先が割れた。ユイは机の奥に、宛先を消した封筒をしまった。']);
  if (s.voice==='live' && s.share==='all') letters.push(['声と時刻','「名前は読まれなかった。でも、あの時間に船を降りたのは私だけでした」']);
  if (s.refuge==='assist') letters.push(['窓辺の旗','避難船の子たちから、手のひらほどの旗が届いた。裏にはゲンが数えた全員の名前。']);
  if (s.inquiry==='manifest' && s.medicine==='staff') letters.push(['欠航の日の船長','船長の運航簿に新しい一行。「薬箱 07、臨時便で手渡し」。元の受領日は二本線で消されていた。']);
  if (s.medicine==='personal') letters.push(['引受人の印','「次の便も同じ手続きで」と届いた依頼書。引受人の欄には、もう港を離れたあなたの名が印刷されていた。']);
  if (s.inquiry==='trace') letters.push(['二つの印','先生から本物の受領印の写真が届いた。封印と受領記録を並べた訂正記事に、今度は現場の署名もある。']);
  if (s.trust==='bridge') letters.push(['三つ目の港','白波島で積み替えた薬が届いた。封印の番号と時刻は、三つの港の帳簿に残った。']);
  if (s.repeat==='claim') letters.push(['払い戻し','カイの茶封筒に、夕方便の代金がぴったり入っていた。あの控えを添えておいてよかった。']);
  if (s.witness==='full') letters.push(['三日目の控え','渡した宛先の写しが、今も対岸にある。こちらの控えを消しても、あちらの紙は白くならない。']);
  return {port,letters,signed,closed};
}
export function tracks(s,day,finished=false) {
  if (finished) {
    const {closed,signed}=tomorrow(s);
    return closed?['待機','待機']:signed?['運航','条件付き']:['暫定便','個別確認'];
  }
  if (day<3) return ['運航','運航'];
  if (s.trust==='close') return ['停止','停止'];
  if (s.trust==='bridge') return ['中継便','立会い'];
  if (s.trust==='pair') return ['両岸確認','立会い'];
  if (day<5) return ['個別受付','停止'];
  return [agreed(s)==='wait'?'未合意':s.witness==='relay'?'中継便':'定期便',agreed(s)==='escort'?'同行可':'個別確認'];
}

// Validate each decision against the options available at the time.
export function replay(log) {
  if (!Array.isArray(log)||log.length>42) throw new Error('Invalid history');
  const state={};
  for (const [i,value] of log.entries()) {
    const visit=itinerary(state)[i];
    if (typeof value!=='string'||!Object.hasOwn(visit.options,value)) throw new Error('Invalid choice');
    state[visit.id]=value;
  }
  return state;
}

export function sunset(day,s) {
  switch (day) {
    case 1:return s.noon==='pass'?'正午の便の控えに、初めてあなたの名が載った。':'ゲンは船の時計を、港の時計に合わせ直した。';
    case 2:return s.market==='pass'?'夜市の灯がついた。明朝から、凪島の旅客協定が止まる。':'カイの店だけが暗い。明朝から、凪島の旅客協定が止まる。';
    case 3:return (s.merchant==='cargo'?'カイの荷物だけが対岸へ渡った。':'カイは私用の引受記録を残して渡った。')+'両港の返事は五日目に届く。';
    case 4:return (s.tools==='cargo'?'倉庫側の桟橋に工具が届いた。':'旅客桟橋の係が工具を倉庫へ運んだ。')+(s.slip==='hold'?'ポケットに一枚の紙片がある。':'ミオは紙片を袋に戻した。');
    case 5:return (s.battery==='both'?'二つの桟橋を抜けて':'貨物桟橋を回って')+'予備電源が'+(s.power==='light'?'灯台に届いた。':'発券所に届いた。');
    case 6:return (s.coupon==='retry'?'ゲンがようやく乗船券を見つけた。':'ゲンは当番表の控えを預けていった。')+(s.music==='shore'?'岸で子どもたちの歌が続く。':'放送室からスズの伴奏が聞こえる。')+(s.queue==='pass'?'カイが列を整えている。':'カイは店へ戻った。');
    case 8:return s.medicine!=='wait'?'薬の発送を手配した。受領印は、現地の返事が来るまで押さずにおく。':'薬箱は港の冷蔵庫へ。受領記録は訂正されていない。';
    case 9:return (s.repeat==='claim'?'カイが控えを持って仲買人の店へ走った。':s.repeat==='other'?'救済席にカイが座った。':'カイは仲買人を捜しに戻った。')+(s.logs==='names'?'実名の控えを金庫に入れた。':'使用済み番号を消した。今夜の便はもう出ない。');
    case 10:return (s.proof==='pass'?'キリが端末を手に渡っていった。':'キリは新端末の実演を切り上げた。')+'父の端末を握るミオの指に、インクが付いていた。';
    case 11:return ({limited:'一席分の返金先だけを伝えた。',all:'監察官が名簿の写しを持ち帰った。',call:'返金窓口に子どもが一人、並んでいる。',none:'席の持ち主は見つからなかった。'})[s.audit];
    case 12:return ({cold:'冷蔵便を止めた。手紙は引き続き運べる。',close:'海図の線が二本とも消えた。',pair:'両岸の確認を終えた薬の船が動き出した。',bridge:'白波島から、薬箱の封印番号を読み上げる声が届いた。'})[s.trust];
    case 13:return (s.share==='all'?'明日から、全港で実名の記録が共有される。':'提出した範囲を控えに記した。')+'明日は最後の勤務だ。';
  }
}
