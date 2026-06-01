import "./style.css";

const app = document.querySelector("#app");

app.innerHTML = `
  <main class="container">
    <h1>P2P Chat Zero Server</h1>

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
    </footer>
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
