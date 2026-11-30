# ChatP2P online

Cloudflare Workers + static assets + one SQLite Durable Object class for short-lived signaling. The Worker does not receive chat messages; each signaling socket can forward only one encrypted SDP envelope. No chat database or account. The alarm expires waiting rooms after ten minutes. Cloudflare may retain infrastructure/security metadata independently.

## Deploy
Target: account c32ec0b1f6668921b2b20665e77ecfd0, Worker name chatp2p. Use Node.js 22. Authenticate with Wrangler in the intended account before deployment.

    npm ci
    node --test tests/*.test.js
    npm run build
    npx wrangler login
    npx wrangler whoami
    npx wrangler deploy

For Workers Builds, connect this GitHub repo, branch main, build command npm run build, deploy command npx wrangler deploy. Do not select Pages: the Worker owns its Durable Object and static assets. Do not reuse another project's Worker name.

## Manual acceptance checks
Open the deployed HTTPS address on two separate devices/networks. Create a chat, copy the URL, open it on the second device, select Join, exchange messages both directions. Test a modified invite secret, third participant, expiration, disconnection, legacy pairing, and optional relay-only with valid TURN credentials on both ends. Test Android APK separately. npm run dev alone serves the front end but not the signaling endpoint; after building use npx wrangler dev for local signaling.

## Threat model
The fragment contains a random 256-bit bearer secret and random 128-bit room identifier. The fragment is not part of HTTP requests; it is removed from the address bar on load. The invitation must be delivered over a trusted channel: anyone possessing it can impersonate the intended participant. SDP and ephemeral P-256 public keys are authenticated and encrypted with directional HKDF-SHA-256/AES-256-GCM keys derived from the invitation. The WebRTC DTLS fingerprint is inside authenticated SDP. Chat keys derive from ephemeral ECDH and the invitation, with separate directional keys and authenticated sequence numbers. No custom cryptographic primitive is implemented. No claim of independent protocol audit or anonymous identity is made. The server delivering JavaScript must be trusted; compromised clients, malicious deployments, clipboard/history, screenshots, traffic analysis and IP metadata remain risks. TURN supports managed relay-only and user-supplied credentials; managed mode never falls back to direct connections. Direct mode uses Cloudflare STUN and may expose public IPs to the other peer. Relay-only requires a trusted TURN provider and is not anonymity against that provider. No offline messages, persistence or push notifications. The original manual mode remains experimental and retains its original unauthenticated key exchange. The browser build has not been independently audited.

## Legacy
Use ?legacy=1 or the existing Android app. The original src/main.js protocol is unchanged.

## Managed TURN activation (optional)
In the same Cloudflare account open Realtime > TURN and create a dedicated key named chatp2p. In Worker chatp2p > Settings > Variables and Secrets add TURN_KEY_ID and TURN_KEY_API_TOKEN as encrypted secrets. Alternatively use `npx wrangler secret put TURN_KEY_ID` and `npx wrangler secret put TURN_KEY_API_TOKEN`. Never commit them. Configure optional TURN_DAILY_LIMIT (default 20 issued credentials UTC/day, maximum 1000, zero disables issuance) as a Worker variable. The quota counts credentials, not bandwidth, and is not a hard billing cap. Enable billing alerts and monitor Realtime usage before enabling public use. See https://developers.cloudflare.com/realtime/turn/generate-credentials/ and https://developers.cloudflare.com/realtime/turn/faq/. Standard remains default to avoid surprise charges. Managed credentials are issued once per participant of a paired room, expire after 3600 seconds, and are not logged or persisted by the application; the aggregate daily quota is stored in a separate Durable Object instance. Credentials can be reused by their recipient until expiry; public anonymous pairing does not prevent deliberate abuse. Disable or revoke the dedicated TURN key if abuse occurs. No automatic renewal is implemented.
Test Standard, advanced with/without secrets, exhaustion, bad credentials, custom TLS and no direct fallback. Inspect the selected ICE candidate pair locally via browser WebRTC diagnostics; a relay-only client must have a relay local candidate. Both peers must select relay-only to protect both addresses.
User guide: /network-guide.html.
