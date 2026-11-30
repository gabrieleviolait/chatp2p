import "./style.css";
import "./online.css";
import {networkConfig, networkLabels} from "./network.js";
import {random,b64,unb64,roomId,derive,seal,open,ephemeral,shared} from "./privacy.js";

const app=document.querySelector("#app");
app.innerHTML=`<main class="container online">
  <header class="topbar"><a class="brand" href="./" aria-label="ChatP2P, pagina iniziale"><svg class="brand-mark" viewBox="0 0 32 32" width="32" height="32" fill="none" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M7 20v5l5-5M23 12h3a3 3 0 0 1 3 3v9h-5l-4 4v-4h-5v-2M9 13h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Chat<span class="brand-accent">P2P</span></span></a><span class="mode-label">WEB / EXPERIMENTAL</span></header>
  <div class="workspace">
    <aside class="card session-panel" aria-label="Gestione sessione">
      <div class="section-index">01 / SESSIONE</div>
      <h1>Connessione privata</h1>
      <p class="intro">Un invito, due partecipanti. Nessun account.</p>
      <div class="connection-status"><span class="status-dot" aria-hidden="true"></span><p id="status" role="status">Pronto per una nuova chat.</p></div>
      <button id="create" class="primary">Crea chat privata <span aria-hidden="true">+</span></button>
      <div id="inviteBox" class="form-section" hidden><label for="invite">Link segreto <small>10 min</small></label><input id="invite" readonly spellcheck="false" autocomplete="off"><button id="copy" class="secondary">Copia link</button></div>
      <div id="joinBox" class="form-section"><label for="joinLink">Hai ricevuto un invito?</label><input id="joinLink" autocomplete="off" spellcheck="false" placeholder="Incolla il link"><button id="join" class="secondary">Entra nella chat</button></div>
      <p class="hint">Il link è una credenziale: condividilo solo con la persona desiderata, su un canale fidato.</p>
      <section class="network-settings" aria-label="Modalità di rete">
        <h2>Modalità di rete</h2>
        <fieldset class="network-modes"><legend class="sr-only">Scegli il trasporto</legend>
          <label class="mode-option"><input type="radio" name="networkMode" value="standard" checked><span><strong>Standard</strong><small>P2P diretto · IP visibile al peer</small></span></label>
          <label class="mode-option"><input type="radio" name="networkMode" value="custom"><span><strong>Personalizzata</strong><small>Server TURN a tua scelta</small></span></label>
        </fieldset>
        <p id="networkHelp" aria-live="polite"></p>
        <div id="customTurn" hidden>
          <label for="turnUrl">URL TURN</label><input id="turnUrl" spellcheck="false" autocomplete="off" placeholder="turns:relay.example:5349?transport=tcp">
          <label for="turnUser">Nome utente TURN</label><input id="turnUser" autocomplete="off" spellcheck="false">
          <label for="turnPass">Credenziale TURN</label><input id="turnPass" type="password" autocomplete="off">
          <label class="checkbox-label"><input id="relay" type="checkbox" checked> Solo relay (consigliato per la privacy)</label>
          <p>Ottieni URL, username e credenziale dal gestore TURN oppure configura un tuo server coturn. Non usare la chiave API del provider. I dati restano nel browser e non vengono inclusi nell’invito. Se disattivi solo relay, il peer può conoscere il tuo IP.</p>
        </div>
        <details class="network-guide"><summary>Guida: come funziona TURN?</summary><p>Standard usa STUN per tentare la connessione diretta, senza relay. ChatP2P non offre un relay TURN gestito: per usare un relay, scegli Personalizzata e fornisci le tue credenziali.</p><p>Per Personalizzata, chiedi al provider una credenziale ICE/TURN valida, inserisci l’indirizzo (es. turns:relay.example:5349?transport=tcp), username e password, poi crea o accetta l’invito. L’indirizzo di esempio non è un server funzionante. Ogni partecipante sceglie la propria modalità; entrambi devono selezionare solo relay per proteggere reciprocamente gli IP diretti. Un relay può osservare IP e metadati: TURN non è Tor.</p><a href="/network-guide.html" target="_blank" rel="noopener noreferrer">Documentazione completa ↗</a></details>
      </section>
      <button id="stop" class="danger" disabled>Termina e cancella</button>
    </aside>
    <section class="card chat-panel" aria-label="Chat">
      <div class="chat-header"><div><div class="section-index">02 / MESSAGGI</div><h2>Conversazione</h2></div><span id="secure" class="secure-status"></span></div>
      <div class="chat-content"><div id="messages" role="log" aria-live="polite"></div><div class="empty-state" aria-hidden="true"><svg width="40" height="40" viewBox="0 0 40 40" fill="none"><rect x="9" y="18" width="22" height="16" rx="3" stroke="currentColor" stroke-width="1.4"/><path d="M14 18v-6a6 6 0 0 1 12 0v6M20 24v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg><strong>Nessun messaggio</strong><span>La conversazione inizia dopo la connessione.</span></div></div>
      <div class="composer"><div class="row"><input id="message" aria-label="Messaggio" maxlength="4000" autocomplete="off" placeholder="Scrivi un messaggio" disabled><button id="send" class="primary" disabled>Invia <span aria-hidden="true">↗</span></button></div><p class="composer-note">Nessuna cronologia salvata dall’applicazione.</p></div>
    </section>
  </div>
  <footer class="site-footer"><div class="footer-nav"><span>ChatP2P · AGPL-3.0 · © 2026 <a href="https://www.gabrieleviola.it/" rel="author">gabrieleviola.it</a></span><nav aria-label="Link del progetto"><a href="?legacy=1">Zero Server / Legacy</a><a href="https://github.com/gabrieleviolait/chatp2p" rel="noreferrer">Codice sorgente ↗</a></nav></div><p class="footer-warning">Prototipo non sottoposto ad audit. Non garantisce anonimato. Non usare per comunicazioni sensibili.</p><details class="disclaimer"><summary>Disclaimer e limiti di sicurezza</summary><p>ChatP2P è un progetto open source sperimentale, destinato a ricerca, formazione e test. Non è stato sottoposto a un audit indipendente di sicurezza o crittografico e non garantisce anonimato, riservatezza assoluta, disponibilità o protezione dei metadati. I peer, i relay e i fornitori di rete possono conoscere indirizzi IP e altri metadati. Chiunque possieda il link di invito può tentare di partecipare. Non utilizzare per comunicazioni sensibili o attività illecite. L’utilizzo avviene sotto la responsabilità dell’utente, nei limiti previsti dalla legge.</p><p>Nessuna limitazione esclude responsabilità o diritti inderogabili previsti dalla legge.</p></details><details class="disclaimer"><summary>Privacy e trattamento dei dati</summary><p>Gestore: Gabriele Viola · <a href="mailto:business@gabrieleviola.it">business@gabrieleviola.it</a>. Non è richiesto un account. Il servizio di signaling Cloudflare riceve richieste WebSocket, identificativi casuali di stanza e ruoli dei partecipanti; il codice inoltra offer/answer cifrate e conserva la scadenza dell’invito (10 minuti), non un archivio dei messaggi. I fornitori di rete e hosting possono trattare dati tecnici, inclusi IP e orari, per erogazione e sicurezza. Nelle modalità dirette il peer può conoscere l’IP; servizi STUN/TURN configurati dall’utente possono ricevere metadati. I dati tecnici necessari sono trattati per fornire il servizio richiesto e per il legittimo interesse alla sicurezza; la conservazione dei log infrastrutturali dipende dalle configurazioni applicabili. Non inviare dati sensibili. Per informazioni, accesso, rettifica, cancellazione, limitazione, portabilità ove applicabile e opposizione scrivi al gestore; puoi presentare reclamo al <a href="https://www.garanteprivacy.it/" rel="noreferrer">Garante Privacy</a>. Segnala vulnerabilità o abusi allo stesso indirizzo senza includere dati riservati.</p></details></footer>
</main>`;
const $=id=>document.getElementById(id);
let session=null;
const status=t=>{$("status").textContent=t;};
enabled(false);
function add(text,kind="system"){
  const el=document.createElement("div");el.className="message "+kind;el.textContent=text;
  $("messages").append(el);while($("messages").children.length>200)$("messages").firstChild.remove();
  $("messages").scrollTop=$("messages").scrollHeight;
}
function enabled(on){$("message").disabled=!on;$("send").disabled=!on;$("secure").textContent=on?"Cifratura attiva":"Non connesso";document.querySelector(".online").classList.toggle("is-connected",on);}
function busy(on){document.querySelector(".online").classList.toggle("is-busy",on);$("create").disabled=on;$("join").disabled=on;$("stop").disabled=!on;for(const id of ["turnUrl","turnUser","turnPass","relay"])$(id).disabled=on;document.querySelectorAll('input[name="networkMode"]').forEach(el=>el.disabled=on);}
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
function selectedMode(){return document.querySelector('input[name="networkMode"]:checked').value;}
function updateNetwork(){
  const mode=selectedMode();
  $("customTurn").hidden=mode!=="custom";
  $("networkHelp").textContent=mode==="standard"?"Usa STUN gratuito per collegarti direttamente. Non nasconde il tuo IP all’interlocutore.":"Usa il tuo relay di fiducia. Per nascondere il tuo IP diretto mantieni Solo relay attivo.";
}
document.querySelectorAll('input[name="networkMode"]').forEach(el=>el.addEventListener("change",updateNetwork));
updateNetwork();
function ice(){
  return networkConfig(selectedMode(),{url:$("turnUrl").value,username:$("turnUser").value,credential:$("turnPass").value,relay:$("relay").checked});
}
function makePeer(s,config){
  s.pc=new RTCPeerConnection(config);
  if(s.role==="guest")s.pc.ondatachannel=e=>{if(e.channel.label==="chat"&&!s.ch)attach(s,e.channel);else e.channel.close();};
  s.pc.onconnectionstatechange=()=>{if(s.pc.connectionState==="failed"||s.pc.connectionState==="closed")fail(s,"Connessione non riuscita o chiusa. Verifica la modalità di rete e crea un nuovo invito.");};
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
    s.connected=true;clearTimeout(s.timer);enabled(true);status("Connesso · AES-GCM · "+networkLabels[s.mode]+(s.mode==="custom"?(s.config.iceTransportPolicy==="relay"?" / solo relay":" / fallback diretto consentito"):""));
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
  if(s.config?.iceTransportPolicy==="relay"&&!/\btyp relay\b/.test(s.pc.localDescription.sdp))throw Error("Nessun candidato relay disponibile. Connessione interrotta senza fallback.");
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
    makePeer(s,s.config);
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
  const mode=selectedMode(),config=ice();
  if(!globalThis.crypto?.subtle||!globalThis.RTCPeerConnection)throw Error("Serve un browser compatibile in HTTPS");
  const s={role,...invite,mode,config,rx:0,tx:0,recv:Promise.resolve(),signals:Promise.resolve(),send:Promise.resolve()};
  session=s;busy(true);enabled(false);status("Apertura sessione…");
  try{
    s.timer=setTimeout(()=>fail(s,"Invito scaduto o connessione non riuscita. Crea un nuovo invito."),600000);
    s.signalOut=await derive(s.secret,new Uint8Array(32),"signal/"+s.room+"/"+role);
    s.signalIn=await derive(s.secret,new Uint8Array(32),"signal/"+s.room+"/"+other(s));
    s.eph=await ephemeral();s.pub=s.eph.pub;active(s);
    const u=new URL("/signal/"+s.room,location.origin);u.protocol=location.protocol==="https:"?"wss:":"ws:";u.searchParams.set("role",role);
    s.ws=new WebSocket(u);
    s.ws.onmessage=e=>{
      s.signals=s.signals.then(()=>handle(s,e)).catch(error=>fail(s,error.message==="Session ended"?"Sessione terminata.":error.message||"Negoziazione non riuscita. Crea un nuovo invito."));
    };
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
  try{const invite=parseInvite(location.href);history.replaceState(null,"",location.pathname+location.search);$("joinLink").value=location.origin+location.pathname+"#v2."+invite.room+"."+b64(invite.secret);invite.secret.fill(0);status("Invito ricevuto. Scegli la modalità di rete e premi Entra nella chat.");}
  catch{history.replaceState(null,"",location.pathname+location.search);status("Invito non valido.");}
}
