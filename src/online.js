import "./style.css";
import "./online.css";
import {random,b64,unb64,roomId,derive,seal,open,ephemeral,shared} from "./privacy.js";

const app=document.querySelector("#app");
app.innerHTML='<main class="container online"><header><span class="eyebrow">CHATP2P / EXPERIMENTAL</span><h1>Chat privata, senza account.</h1><p>Un invito, due dispositivi. I messaggi restano tra i partecipanti.</p></header><section class="card"><h2>Connessione</h2><p id="status" role="status">Pronto per una nuova chat.</p><button id="create">Crea chat privata</button><button id="stop" disabled>Termina e cancella</button><div id="inviteBox" hidden><label for="invite">Invito segreto · valido fino a 10 minuti</label><input id="invite" readonly><button id="copy">Copia link</button></div><div id="joinBox"><label for="joinLink">Hai ricevuto un invito?</label><input id="joinLink" autocomplete="off" placeholder="Incolla link di invito"><button id="join">Entra nella chat</button></div><p class="hint">Il link è una credenziale: condividilo solo con la persona desiderata su un canale fidato. I peer e i provider di rete possono vedere metadati e indirizzi IP. Non è un sistema anonimo.</p><details><summary>Privacy di rete / TURN opzionale</summary><p>La modalità relay-only nasconde il tuo IP diretto al peer se un TURN affidabile è disponibile; il relay conosce il tuo IP. Configura entrambi i dispositivi prima della connessione.</p><label>URL TURN <input id="turnUrl" placeholder="turns:relay.example:5349"></label><label>Username <input id="turnUser" autocomplete="off"></label><label>Credenziale <input id="turnPass" type="password" autocomplete="off"></label><label><input id="relay" type="checkbox"> Solo relay (nessun fallback diretto)</label></details></section><section class="card"><h2>Messaggi <span id="secure"></span></h2><div id="messages" role="log" aria-live="polite"></div><div class="row"><input id="message" maxlength="4000" autocomplete="off" placeholder="Scrivi un messaggio" disabled><button id="send" disabled>Invia</button></div></section><footer class="site-footer"><a href="?legacy=1">Modalità legacy · Zero Server</a> · <a href="https://github.com/gabrieleviolait/chatp2p" rel="noreferrer">Codice sorgente</a><p>Prototipo non sottoposto ad audit. Non usare per comunicazioni sensibili.</p></footer></main>';
const $=id=>document.getElementById(id);
let session=null;
const status=t=>{$("status").textContent=t;};
function add(text,kind="system"){
  const el=document.createElement("div");el.className="message "+kind;el.textContent=text;
  $("messages").append(el);while($("messages").children.length>200)$("messages").firstChild.remove();
  $("messages").scrollTop=$("messages").scrollHeight;
}
function enabled(on){$("message").disabled=!on;$("send").disabled=!on;$("secure").textContent=on?"· Cifratura attiva":"";}
function busy(on){$("create").disabled=on;$("join").disabled=on;$("stop").disabled=!on;for(const id of ["turnUrl","turnUser","turnPass","relay"])$(id).disabled=on;}
function end(text="Sessione terminata."){
  const s=session;session=null;
  if(s){clearTimeout(s.timer);try{s.ws?.close();}catch{}try{s.pc?.close();}catch{}s.secret?.fill(0);}
  enabled(false);busy(false);$("invite").value="";$("inviteBox").hidden=true;$("joinLink").value="";$("message").value="";$("turnPass").value="";$("messages").replaceChildren();status(text);
}
function fail(s, message){if(session===s)end(message);}
function active(s){if(session!==s)throw Error("Session ended");}
function parseInvite(value){
  const u=new URL(value,location.href);
  if(u.origin!==location.origin || u.pathname!==location.pathname)throw Error("Invito non appartenente a questo sito");
  const m=/^#v2\.([a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/.exec(u.hash);
  if(!m)throw Error("Invito non valido");
  const secret=unb64(m[2]);if(secret.length!==32)throw Error("Invito non valido");
  return {room:m[1],secret};
}
function ice(){
  const url=$("turnUrl").value.trim(),relay=$("relay").checked;
  if(relay&&!url)throw Error("La modalità solo relay richiede un server TURN");
  if(url&&!/^turns?:[a-zA-Z0-9.[\]:-]+(?:\?transport=(?:udp|tcp))?$/.test(url))throw Error("URL TURN non valido");
  const servers=relay?[]:[{urls:"stun:stun.cloudflare.com:3478"}];
  if(url)servers.push({urls:url,username:$("turnUser").value,credential:$("turnPass").value});
  return {iceServers:servers,iceTransportPolicy:relay?"relay":"all"};
}
function gather(pc){
  if(pc.iceGatheringState==="complete")return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const done=()=>{clearTimeout(timer);pc.removeEventListener("icegatheringstatechange",change);};
    const change=()=>{if(pc.iceGatheringState==="complete"){done();resolve();}};
    const timer=setTimeout(()=>{done();reject(Error("ICE timeout"));},20000);
    pc.addEventListener("icegatheringstatechange",change);change();
  });
}
const other=s=>s.role==="host"?"guest":"host";
const aad=(s,p,r)=>"ChatP2P/v2/"+s.room+"/"+p+"/"+r;
async function deriveChat(s,pub){
  const bits=await shared(s.eph.pair,pub);
  try {
    s.out=await derive(bits,s.secret,"chat/"+s.room+"/"+s.role);
    s.in=await derive(bits,s.secret,"chat/"+s.room+"/"+other(s));
  } finally {bits.fill(0);s.eph=null;}
}
function attach(s,ch){
  s.ch=ch;
  ch.onopen=()=>{
    if(session!==s)return;
    if(!s.out||!s.in){fail(s,"Chiavi non pronte. Connessione chiusa.");return;}
    s.connected=true;clearTimeout(s.timer);enabled(true);status("Connesso · canale WebRTC e AES-GCM attivi");
    $("invite").value="";$("inviteBox").hidden=true;
    s.secret.fill(0);s.signalIn=null;s.signalOut=null;try{s.ws.close(1000,"Connected");}catch{}
    add("Sessione cifrata attiva. Nessuna cronologia salvata.");
  };
  ch.onclose=()=>fail(s,"Canale chiuso. Messaggi locali cancellati.");
  ch.onerror=()=>fail(s,"Errore del canale. Sessione chiusa.");
  ch.onmessage=event=>{
    s.recv=s.recv.then(async()=>{
      active(s);
      if(typeof event.data!=="string"||event.data.length>32000)throw Error("Invalid frame");
      const frame=JSON.parse(event.data), next=s.rx+1;
      if(frame.n!==next)throw Error("Unexpected sequence");
      const m=await open(s.in,frame,aad(s,"message/"+next,other(s)));active(s);
      if(typeof m.text!=="string"||m.text.length>4000)throw Error("Invalid message");
      s.rx=next;add(m.text,"remote");
    }).catch(()=>fail(s,"Messaggio non autenticato. Sessione chiusa."));
  };
}
async function sendSignal(s,type){
  await gather(s.pc);active(s);
  const frame=await seal(s.signalOut,{type,sdp:s.pc.localDescription.sdp,pub:s.pub},aad(s,"signal",s.role));active(s);
  s.ws.send(JSON.stringify({type:"sealed",...frame}));
}
async function handle(s,event){
  active(s);
  if(typeof event.data!=="string"||event.data.length>100000)throw Error("Invalid signal");
  const f=JSON.parse(event.data);
  if(f.type==="waiting"&&s.role==="host"&&!s.started){
    $("invite").value=location.origin+location.pathname+"#v2."+s.room+"."+b64(s.secret);
    $("inviteBox").hidden=false;status("Invia il link segreto e attendi l'altra persona.");return;
  }
  if(f.type==="ready"&&!s.started){
    s.started=true;$("invite").value="";$("inviteBox").hidden=true;
    status("Negoziazione cifrata in corso…");
    if(s.role==="host"){
      attach(s,s.pc.createDataChannel("chat",{ordered:true}));
      await s.pc.setLocalDescription(await s.pc.createOffer());await sendSignal(s,"offer");
    }
    return;
  }
  if(f.type!=="sealed"||!s.started||s.gotSignal)throw Error("Unexpected signal");
  s.gotSignal=true;
  const data=await open(s.signalIn,f,aad(s,"signal",other(s)));active(s);
  const expected=s.role==="host"?"answer":"offer";
  if(data.type!==expected||typeof data.sdp!=="string"||data.sdp.length>60000)throw Error("Invalid description");
  await deriveChat(s,data.pub);active(s);
  await s.pc.setRemoteDescription({type:expected,sdp:data.sdp});
  if(s.role==="guest"){await s.pc.setLocalDescription(await s.pc.createAnswer());await sendSignal(s,"answer");}
  status("Identificativo d'invito verificato. Connessione WebRTC in corso…");
}
async function start(role,invite){
  if(session)return;
  const config=ice();
  if(!globalThis.crypto?.subtle||!globalThis.RTCPeerConnection)throw Error("Serve un browser compatibile in HTTPS");
  const s={role,...invite,rx:0,tx:0,recv:Promise.resolve(),signals:Promise.resolve(),send:Promise.resolve()};
  session=s;busy(true);enabled(false);status("Apertura sessione…");
  try{
    s.timer=setTimeout(()=>fail(s,"Invito scaduto o connessione non riuscita. Crea un nuovo invito."),600000);
    s.signalOut=await derive(s.secret,new Uint8Array(32),"signal/"+s.room+"/"+role);
    s.signalIn=await derive(s.secret,new Uint8Array(32),"signal/"+s.room+"/"+other(s));
    s.eph=await ephemeral();s.pub=s.eph.pub;active(s);
    s.pc=new RTCPeerConnection(config);
    if(role==="guest")s.pc.ondatachannel=e=>{if(e.channel.label==="chat"&&!s.ch)attach(s,e.channel);else e.channel.close();};
    s.pc.onconnectionstatechange=()=>{if(s.pc.connectionState==="failed"||s.pc.connectionState==="closed")fail(s,"Connessione non riuscita o chiusa. Prova un TURN se le reti sono restrittive.");};
    const u=new URL("/signal/"+s.room,location.origin);u.protocol=location.protocol==="https:"?"wss:":"ws:";u.searchParams.set("role",role);
    s.ws=new WebSocket(u);
    s.ws.onmessage=e=>{s.signals=s.signals.then(()=>handle(s,e)).catch(()=>fail(s,"Negoziazione non valida o rete non raggiungibile. Crea un nuovo invito."));};
    s.ws.onclose=()=>{if(!s.connected&&!s.gotSignal)fail(s,"Invito non disponibile o signaling non raggiungibile.");};
    s.ws.onerror=()=>{if(!s.connected&&!s.gotSignal)fail(s,"Servizio di signaling non disponibile.");};
  }catch{fail(s,"Impossibile iniziare la sessione.");}
}
async function guarded(fn){try{await fn();}catch(e){status(e.message||"Errore");}}
$("create").onclick=()=>guarded(()=>start("host",{room:roomId(),secret:random(32)}));
$("join").onclick=()=>guarded(()=>start("guest",parseInvite($("joinLink").value)));
$("copy").onclick=()=>guarded(async()=>{await navigator.clipboard.writeText($("invite").value);status("Link copiato. Condividilo solo con il destinatario.");});
$("stop").onclick=()=>end();
function send(){
  const s=session,text=$("message").value.trim();
  if(!s?.connected||!text||text.length>4000)return;
  $("message").value="";
  s.send=s.send.then(async()=>{
    active(s);const n=++s.tx;
    const frame=await seal(s.out,{text},aad(s,"message/"+n,s.role));active(s);
    if(s.ch.readyState!=="open"||s.ch.bufferedAmount>1024*1024)throw Error("Channel unavailable");
    s.ch.send(JSON.stringify({n,...frame}));add(text,"local");
  }).catch(()=>fail(s,"Invio non riuscito. Sessione chiusa."));
}
$("send").onclick=send;$("message").onkeydown=e=>{if(e.key==="Enter")send();};
addEventListener("pagehide",()=>end());
if(location.hash){
  try{const invite=parseInvite(location.href);history.replaceState(null,"",location.pathname+location.search);$("joinLink").value=location.origin+location.pathname+"#v2."+invite.room+"."+b64(invite.secret);invite.secret.fill(0);status("Invito ricevuto. Premi Entra nella chat; puoi configurare il relay prima di entrare.");}
  catch{history.replaceState(null,"",location.pathname+location.search);status("Invito non valido.");}
}
