export const networkLabels={standard:"P2P diretto",advanced:"TURN Cloudflare / solo relay",custom:"TURN personalizzato"};
export function networkConfig(mode,options={}){
  const stun={urls:"stun:stun.cloudflare.com:3478"};
  if(mode==="standard")return {iceServers:[stun],iceTransportPolicy:"all"};
  if(mode==="advanced")return null;
  if(mode!=="custom")throw Error("Modalità di rete non valida.");
  const url=String(options.url||"").trim(), username=String(options.username||"").trim(), credential=String(options.credential||"");
  if(!/^turns?:[a-zA-Z0-9.[\]:-]+(?:\?transport=(?:udp|tcp))?$/.test(url))throw Error("Inserisci un URL TURN valido (turn: o turns:).");
  if(!username||!credential)throw Error("Inserisci username e credenziale TURN forniti dal gestore.");
  const relay=options.relay!==false;
  return {iceServers:[...(relay?[]:[stun]),{urls:url,username,credential}],iceTransportPolicy:relay?"relay":"all"};
}
export function managedConfig(servers){
  if(!Array.isArray(servers))throw Error("Risposta TURN non valida.");
  const iceServers=servers.flatMap(server=>{
    const urls=(Array.isArray(server?.urls)?server.urls:[server?.urls]).filter(u=>typeof u==="string"&&/^turns?:turn\.cloudflare\.com:(?:3478|443|80|5349)(?:\?transport=(?:udp|tcp))?$/.test(u));
    return urls.length&&typeof server.username==="string"&&server.username&&typeof server.credential==="string"&&server.credential?[{urls,username:server.username,credential:server.credential}]:[];
  });
  if(!iceServers.length)throw Error("Il servizio non ha fornito credenziali TURN valide.");
  return {iceServers,iceTransportPolicy:"relay"};
}
