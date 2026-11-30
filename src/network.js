export const networkLabels={standard:"P2P diretto",custom:"TURN personalizzato"};
export function networkConfig(mode,options={}){
  const stun={urls:"stun:stun.cloudflare.com:3478"};
  if(mode==="standard")return {iceServers:[stun],iceTransportPolicy:"all"};
  if(mode!=="custom")throw Error("Modalità di rete non valida.");
  const url=String(options.url||"").trim(), username=String(options.username||"").trim(), credential=String(options.credential||"");
  if(!/^turns?:[a-zA-Z0-9.[\]:-]+(?:\?transport=(?:udp|tcp))?$/.test(url))throw Error("Inserisci un URL TURN valido (turn: o turns:).");
  if(!username||!credential)throw Error("Inserisci username e credenziale TURN forniti dal gestore.");
  const relay=options.relay!==false;
  return {iceServers:[...(relay?[]:[stun]),{urls:url,username,credential}],iceTransportPolicy:relay?"relay":"all"};
}
