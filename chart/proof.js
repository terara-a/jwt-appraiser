// Fictional, locally issued credentials only. No user-supplied keys or tokens.
export const ledger = {
  N1: ['凪島郵便局', '配達員資格証', 'nagi-post', 'courier'],
  A1: ['灯ノ浦発券所', '乗船許可証', 'akari', 'pass'],
  A2: ['灯ノ浦発券所', '乗船許可証', 'akari', 'pass'],
  S1: ['灯ノ浦保全局', '鍵更新通知', 'safety', 'update'],
  D1: ['配達局', '受領記録', 'delivery', 'receipt'],
  F1: ['海郵連', '配達局の認定', 'union', 'mark']
};
const keys = new Map();
const utf = new TextEncoder();
const alg = {name:'ECDSA', hash:'SHA-256'};
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
const decode = part => Uint8Array.from(atob(part.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
const pack = data => encode(utf.encode(JSON.stringify(data)));

function pair(kid) {
  if (!Object.hasOwn(ledger, kid)) throw new Error('Unknown key');
  if (!keys.has(kid)) keys.set(kid, crypto.subtle.generateKey(
    {name:'ECDSA',namedCurve:'P-256'}, false, ['sign','verify']));
  return keys.get(kid);
}

export async function issue(kid, sub) {
  const [,,iss,type] = ledger[kid];
  const data = pack({alg:'ES256',typ:type+'+jwt',kid})+'.'+pack({iss,sub,aud:'akari-port'});
  const signature = await crypto.subtle.sign(alg, (await pair(kid)).privateKey, utf.encode(data));
  return data+'.'+encode(new Uint8Array(signature));
}

export function read(token) {
  return token.split('.').slice(0,2).map(part => JSON.parse(new TextDecoder().decode(decode(part))));
}

// Signature and profile checks do not establish current authority or truth.
export async function check(token, selected) {
  const [head,body,signature] = token.split('.');
  const [header,claims] = read(token);
  const entry = ledger[selected];
  if (header.alg !== 'ES256' || header.kid !== selected || !entry ||
      header.typ !== entry[3]+'+jwt' || claims.iss !== entry[2] || claims.aud !== 'akari-port') return false;
  return crypto.subtle.verify(alg, (await pair(selected)).publicKey, decode(signature), utf.encode(head+'.'+body));
}
