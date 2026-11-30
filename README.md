# ChatP2P

Experimental, privacy-oriented peer-to-peer messaging built on WebRTC DataChannels. No account is required, and the application does not maintain a central message archive.

## Try ChatP2P online

**[Launch ChatP2P — chatp2p.spettro.workers.dev](https://chatp2p.spettro.workers.dev/)**

- [Open the manual Zero Server mode](https://chatp2p.spettro.workers.dev/?legacy=1)
- [Read the network and TURN configuration guide (Italian)](https://chatp2p.spettro.workers.dev/network-guide.html)
- [Download the experimental Android APK](https://github.com/gabrieleviolait/chatp2p/releases)

> Research prototype. Not independently audited. No anonymity guarantee. Do not rely on ChatP2P for sensitive communications.

## Getting started

1. Open the web application and select your network mode.
2. Create a private chat.
3. Share the temporary invitation link privately with the intended participant.
4. The recipient opens the link, selects their network mode and joins.
5. Keep both devices online and exchange messages after the encrypted channel is established.
6. End the session to clear the local conversation from the interface.

The invitation is a bearer credential and expires after ten minutes for initial pairing. Anyone with the link may attempt to join. Share it over a trusted channel.

## Network modes

| Mode | Transport | Privacy and requirements |
| --- | --- | --- |
| Standard | Direct WebRTC with STUN | No configuration; peers may learn each other's public IPs. Some networks prevent direct connectivity. |
| Custom | User-supplied TURN | Provide a valid TURN URL, username and credential. Relay-only is enabled by default; disabling it permits direct connections. |
| Zero Server / Legacy | Manual Offer/Answer | Original protocol, no signaling server and no configured ICE servers. The application key exchange is not authenticated. |

ChatP2P does not provide a managed TURN service. Cloudflare STUN is used for Standard; it is not the TURN relay service. Both participants must use relay-only to protect both direct IP addresses from one another. TURN providers still know network metadata. TURN is not Tor.

## Architecture

```text
Online pairing:
Browser A <-- encrypted signaling --> Cloudflare Worker / Durable Object
Browser B <-- encrypted signaling --> Cloudflare Worker / Durable Object

Message transport:
Browser A <====== WebRTC DTLS + application AES-GCM ======> Browser B
                     direct or via user-supplied TURN
```

The invitation secret is carried in the URL fragment, not the HTTP request. The online protocol uses ephemeral P-256 ECDH, HKDF-SHA-256 and directional AES-256-GCM keys. The invitation secret authenticates encrypted signaling, including the WebRTC session descriptions. This is not a verified real-world identity. The application does not persist chat messages; network operators may retain infrastructure metadata.

The legacy mode preserves manual Offer/Answer exchange and its original experimental encryption protocol.

## Android APK

The existing experimental Android release is available on [GitHub Releases](https://github.com/gabrieleviolait/chatp2p/releases). Release v0.1.0 uses the original manual pairing implementation and requires sideload installation. The hosted web interface includes newer features; the existing APK has not been rebuilt as part of these web updates.

## Development and deployment

```bash
npm ci
npm run build
node --test tests/*.test.js
npx wrangler dev
```

See [DEPLOY.md](DEPLOY.md) for Cloudflare deployment, acceptance tests and the threat model. The frontend is served by Workers static assets; ephemeral signaling uses Durable Objects.

## Roadmap

- QR invitations and improved mobile experience
- Local identities and trusted contacts
- Optional encrypted local history
- Metadata minimization research
- Tor-native transport research
- Independent security and cryptographic review

## Limitations and security notice

- Both participants must be online; no offline delivery or push notifications.
- No anonymity or traffic-analysis resistance guarantee.
- The web hosting provider must be trusted to deliver the intended client code.
- The relay, network provider and signaling infrastructure may observe metadata.
- No independent security audit or formal cryptographic review has been completed.
- The protocol and implementation remain experimental and may contain vulnerabilities.

## Disclaimer

ChatP2P is intended for educational, research and testing purposes. It is not production-ready and must not be relied on where security, privacy or availability is critical. Users are responsible for evaluating the suitability of the software and for lawful use. No guarantee of anonymity, confidentiality, metadata protection or resistance to surveillance is provided.

## License

GNU Affero General Public License v3.0 (AGPL-3.0). See [LICENSE](LICENSE).
