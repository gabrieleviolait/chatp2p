// Browser WebCrypto only. No external crypto dependencies.
const enc = new TextEncoder(), dec = new TextDecoder("utf-8",{fatal:true});
export const random = n=>crypto.getRandomValues(new Uint8Array(n));
export function b64(bytes) {
  return btoa(Array.from(new Uint8Array(bytes), x=>String.fromCharCode(x)).join("")).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
export function unb64(s) {
  if(typeof s!=="string" || !/^[A-Za-z0-9_-]+$/.test(s) || s.length%4===1) throw Error("Invalid encoding");
  const bin=atob(s.replace(/-/g,"+").replace(/_/g,"/"));
  return Uint8Array.from(bin,x=>x.charCodeAt(0));
}
export const roomId=()=>Array.from(random(16),x=>x.toString(16).padStart(2,"0")).join("");
export async function derive(ikm,salt,label) {
  const base=await crypto.subtle.importKey("raw",ikm,"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt,info:enc.encode("ChatP2P/v2/"+label)},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export async function seal(key,value,aad) {
  const iv=random(12);
  const bytes=enc.encode(JSON.stringify(value));
  const data=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(aad)},key,bytes);
  return {iv:b64(iv),data:b64(data)};
}
export async function open(key,frame,aad) {
  const iv=unb64(frame.iv),data=unb64(frame.data);
  if(iv.length!==12 || data.length>96*1024 || data.length<16) throw Error("Invalid ciphertext");
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:enc.encode(aad)},key,data)));
}
export async function ephemeral() {
  const pair=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},false,["deriveBits"]);
  return {pair,pub:b64(await crypto.subtle.exportKey("raw",pair.publicKey))};
}
export async function shared(pair,pub) {
  const raw=unb64(pub);
  if(raw.length!==65 || raw[0]!==4) throw Error("Invalid peer key");
  const key=await crypto.subtle.importKey("raw",raw,{name:"ECDH",namedCurve:"P-256"},false,[]);
  return new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:key},pair.privateKey,256));
}
