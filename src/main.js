import "./style.css";

const app = document.querySelector("#app");

app.innerHTML = `
  <main class="container legacy">
    <header class="topbar"><div class="brand"><svg class="brand-mark" viewBox="0 0 32 32" width="32" height="32" fill="none" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M7 20v5l5-5M23 12h3a3 3 0 0 1 3 3v9h-5l-4 4v-4h-5v-2M9 13h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Chat<span class="brand-accent">P2P</span></span></div><span class="mode-label">LEGACY / ZERO SERVER</span></header><h1>Pairing manuale</h1><p class="intro">Scambia Offer e Answer direttamente con il tuo interlocutore. La modalità legacy non autentica lo scambio delle chiavi.</p>

    <section class="card">
      <h2>1. Connessione</h2>

      <button id="createOfferBtn">Crea invito / Offer</button>

      <textarea id="localCode" placeholder="Qui apparirà il tuo codice da inviare all'altro peer"></textarea>
      <button id="copyLocalBtn">Copia codice</button>

      <textarea id="remoteCode" placeholder="Incolla qui il codice ricevuto dall'altro peer"></textarea>

      <button id="acceptOfferBtn">Ho ricevuto una Offer → crea Answer</button>
      <button id="acceptAnswerBtn">Ho ricevuto una Answer → connetti</button>

      <p id="status">Stato: non connesso</p>
    </section>

    <section class="card">
      <h2>2. Chat</h2>

      <div id="messages"></div>

      <div class="row">
        <input id="messageInput" placeholder="Scrivi messaggio..." disabled />
        <button id="sendBtn" disabled>Invia</button>
      </div>
    </section>

    <footer class="site-footer">
      <a href="https://www.gabrieleviola.it/" target="_blank" rel="noopener noreferrer">Creato da Gabriele Viola</a>
    <p class="footer-warning">Modalità sperimentale senza autenticazione crittografica dell’interlocutore. Non usare per comunicazioni sensibili.</p><details class="disclaimer"><summary>Disclaimer e limiti di sicurezza</summary><p>ChatP2P è un progetto open source sperimentale, destinato a ricerca, formazione e test. Non è stato sottoposto a un audit indipendente di sicurezza o crittografico e non garantisce anonimato, riservatezza assoluta, disponibilità o protezione dei metadati. I peer, i relay e i fornitori di rete possono conoscere indirizzi IP e altri metadati. Chiunque possieda il link di invito può tentare di partecipare. Non utilizzare per comunicazioni sensibili o attività illecite. L’utilizzo avviene sotto la responsabilità dell’utente, nei limiti previsti dalla legge.</p><p>Nessuna limitazione esclude diritti o responsabilità inderogabili previsti dalla legge.</p></details><details class="disclaimer"><summary>Privacy — modalità Legacy</summary><p>Gestore: Gabriele Viola · <a href="mailto:business@gabrieleviola.it">business@gabrieleviola.it</a>. Questa modalità scambia manualmente i codici di connessione e non usa il server di signaling automatico. I codici possono contenere dati di rete: condividili solo con interlocutori fidati. Il peer e il fornitore di hosting possono trattare IP e altri metadati; per i log tecnici la finalità è erogazione e sicurezza, sulla base del legittimo interesse. La conservazione dipende dalle configurazioni del fornitore. Per i diritti GDPR e le segnalazioni scrivi al gestore; puoi presentare reclamo al <a href="https://www.garanteprivacy.it/" rel="noreferrer">Garante Privacy</a>.</p></details></footer>
  </main>
`;

const createOfferBtn = document.querySelector("#createOfferBtn");
const acceptOfferBtn = document.querySelector("#acceptOfferBtn");
const acceptAnswerBtn = document.querySelector("#acceptAnswerBtn");
const copyLocalBtn = document.querySelector("#copyLocalBtn");

const localCode = document.querySelector("#localCode");
const remoteCode = document.querySelector("#remoteCode");
const statusEl = document.querySelector("#status");
const messagesEl = document.querySelector("#messages");
const messageInput = document.querySelector("#messageInput");
const sendBtn = document.querySelector("#sendBtn");

let pc;
let channel;
let cryptoKey = null;
let localKeyPair = null;
let remotePublicKeyReceived = false;

function setStatus(text) {
  statusEl.textContent = `Stato: ${text}`;
}

function addMessage(text, type = "system") {
  const div = document.createElement("div");
  div.className = `message ${type}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function createPeerConnection() {
  pc = new RTCPeerConnection({
    iceServers: []
  });

  pc.onconnectionstatechange = () => {
    setStatus(pc.connectionState);

    if (pc.connectionState === "connected") {
      addMessage("Connessione P2P stabilita.");
    }
  };

  pc.ondatachannel = event => {
    channel = event.channel;
    setupChannel();
  };
}

function setupChannel() {
  channel.onopen = async () => {
    setStatus("datachannel aperto");
    addMessage("Canale chat aperto.");

    messageInput.disabled = false;
    sendBtn.disabled = false;

    await initCrypto();
    await sendPublicKey();
  };

  channel.onmessage = async event => {
    const data = JSON.parse(event.data);

    if (data.type === "public-key") {
      await receivePublicKey(data.key);
      return;
    }

    if (data.type === "message") {
      const text = await decryptMessage(data.payload);
      addMessage(text, "remote");
    }
  };

  channel.onclose = () => {
    setStatus("canale chiuso");
    messageInput.disabled = true;
    sendBtn.disabled = true;
  };
}

async function waitForIceGatheringComplete() {
  if (pc.iceGatheringState === "complete") return;

  await new Promise(resolve => {
    pc.addEventListener("icegatheringstatechange", () => {
      if (pc.iceGatheringState === "complete") {
        resolve();
      }
    });
  });
}

function encodeDescription(description) {
  return btoa(JSON.stringify(description));
}

function decodeDescription(code) {
  return JSON.parse(atob(code.trim()));
}

createOfferBtn.onclick = async () => {
  createPeerConnection();

  channel = pc.createDataChannel("chat");
  setupChannel();

  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);

  await waitForIceGatheringComplete();

  localCode.value = encodeDescription(pc.localDescription);
  setStatus("offer creata, inviala all'altro peer");
};

acceptOfferBtn.onclick = async () => {
  createPeerConnection();

  const offer = decodeDescription(remoteCode.value);
  await pc.setRemoteDescription(offer);

  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);

  await waitForIceGatheringComplete();

  localCode.value = encodeDescription(pc.localDescription);
  setStatus("answer creata, inviala al primo peer");
};

acceptAnswerBtn.onclick = async () => {
  const answer = decodeDescription(remoteCode.value);
  await pc.setRemoteDescription(answer);

  setStatus("answer ricevuta, connessione in corso");
};

copyLocalBtn.onclick = async () => {
  await navigator.clipboard.writeText(localCode.value);
  addMessage("Codice copiato.");
};

sendBtn.onclick = sendMessage;
messageInput.addEventListener("keydown", event => {
  if (event.key === "Enter") sendMessage();
});

async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text || !channel || channel.readyState !== "open") return;

  if (!cryptoKey || !remotePublicKeyReceived) {
    addMessage("Chiave crittografica non ancora pronta.");
    return;
  }

  const payload = await encryptMessage(text);

  channel.send(JSON.stringify({
    type: "message",
    payload
  }));

  addMessage(text, "local");
  messageInput.value = "";
}

async function initCrypto() {
  localKeyPair = await crypto.subtle.generateKey(
    {
      name: "ECDH",
      namedCurve: "P-256"
    },
    true,
    ["deriveKey"]
  );
}

async function sendPublicKey() {
  const exported = await crypto.subtle.exportKey("jwk", localKeyPair.publicKey);

  channel.send(JSON.stringify({
    type: "public-key",
    key: exported
  }));
}

async function receivePublicKey(jwk) {
  const remotePublicKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    {
      name: "ECDH",
      namedCurve: "P-256"
    },
    true,
    []
  );

  cryptoKey = await crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: remotePublicKey
    },
    localKeyPair.privateKey,
    {
      name: "AES-GCM",
      length: 256
    },
    false,
    ["encrypt", "decrypt"]
  );

  remotePublicKeyReceived = true;
  addMessage("Crittografia E2EE pronta.");
}

async function encryptMessage(text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(text);

  const encrypted = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv
    },
    cryptoKey,
    encoded
  );

  return {
    iv: arrayBufferToBase64(iv),
    data: arrayBufferToBase64(encrypted)
  };
}

async function decryptMessage(payload) {
  const iv = base64ToArrayBuffer(payload.iv);
  const data = base64ToArrayBuffer(payload.data);

  const decrypted = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv
    },
    cryptoKey,
    data
  );

  return new TextDecoder().decode(decrypted);
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}
