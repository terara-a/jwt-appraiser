// Fictional, locally issued credentials only. No user-supplied keys or tokens.
export const ledger = {
  N1: ['凪島郵便局', '配達員資格証', 'nagi-post', 'courier'],
  A1: ['灯ノ浦発券所', '乗船許可証', 'akari', 'pass'],
  A2: ['灯ノ浦発券所', '乗船許可証', 'akari', 'pass'],
  S1: ['灯ノ浦保全局', '鍵更新通知', 'safety', 'update'],
  D1: ['配達局', '受領記録', 'delivery', 'receipt'],
  G1: ['政府公文書局', '履歴提出命令', 'government', 'order'],
  F1: ['海郵連', '配達局の認定', 'union', 'mark']
};
const keys = new Map();
const utf = new TextEncoder();
const alg = {name:'ECDSA', hash:'SHA-256'};
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
const decode = part => Uint8Array.from(atob(part.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
const pack = data => encode(utf.encode(JSON.stringify(data)));

function pair(kid) {
  if (!Object.hasOwn(ledger, kid) && !kid.startsWith('device:')) throw new Error('Unknown key');
  if (!keys.has(kid)) keys.set(kid, crypto.subtle.generateKey(
    {name:'ECDSA',namedCurve:'P-256'}, false, ['sign','verify']));
  return keys.get(kid);
}

export async function issue(kid, sub, fields={}, {type:purpose,damaged,holder}={}) {
  const [,,iss,type] = ledger[kid];
  const cnf=holder ? {jwk:await crypto.subtle.exportKey('jwk',(await pair('device:'+holder)).publicKey)} : undefined;
  const data = pack({alg:'ES256',typ:(purpose??type)+'+jwt',kid})+'.'+pack({iss,sub,aud:'akari-port',...fields,cnf});
  const signature = await crypto.subtle.sign(alg, (await pair(kid)).privateKey, utf.encode(data));
  if (damaged) new Uint8Array(signature)[0]^=1;
  return data+'.'+encode(new Uint8Array(signature));
}

export function read(token) {
  return token.split('.').slice(0,2).map(part => JSON.parse(new TextDecoder().decode(decode(part))));
}

// Only check the signature here. In particular, a signed coupon is not a pass.
export async function check(token, selected) {
  const [head,body,signature] = token.split('.');
  const [header,claims] = read(token);
  if (header.alg !== 'ES256' || header.kid !== selected || !Object.hasOwn(ledger,selected) ||
      claims.iss !== ledger[selected][2]) return false;
  return crypto.subtle.verify(alg, (await pair(selected)).publicKey, decode(signature), utf.encode(head+'.'+body));
}

// Each challenge belongs to this presentation only. It is never stored or reused.
export async function respond(token,holder,replay=false) {
  const [,claims]=read(token);
  const verifier=await crypto.subtle.importKey('jwk',claims.cnf.jwk,
    {name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const nonce=()=>encode(crypto.getRandomValues(new Uint8Array(16)));
  const now=nonce();
  const data=value=>utf.encode(JSON.stringify(['akari-port',token,value]));
  const answer=await crypto.subtle.sign(alg,(await pair('device:'+holder)).privateKey,data(replay?nonce():now));
  return crypto.subtle.verify(alg,verifier,answer,data(now));
}

export function assessment(token,valid,day,hour) {
  const [header,body]=read(token);
  const {kid,typ}=header;
  const now=Date.UTC(2037,6,day,hour)/1000;
  if (!valid) return '署名不一致。読み取れた内容を根拠にできない。';
  if (typ!==ledger[kid][3]+'+jwt') return typ==='coupon+jwt'?'売店の引換券。乗船には使えない。':'発券所には鍵を更新する権限がない。';
  if (kid==='A1' && day>=5) return '漏えいした旧鍵。この券は乗船の根拠にできない。';
  if (![body.aud].flat().includes('akari-port')) return '貨物専用。旅客桟橋は対象外。';
  if (now>=body.exp) return '有効期限を迎えた。';
  if (now<body.nbf) return '利用開始前。';
  return {N1:'配達員の資格。乗船許可は別に必要。',D1:'受領の事実までは確認できない。',
    S1:'保全局に鍵の更新権限あり。',F1:'認定の署名だけでは点検の実施は分からない。',
    G1:'提出命令は本物。何を渡すかはあなたが決める。'}[kid]??'券の条件は一致。提示者の身元は別に確認する。';
}
