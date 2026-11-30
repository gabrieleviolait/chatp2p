# ChatP2P

## Online mode (experimental)

The repository now includes a browser mode with secret-link invitations, encrypted signaling, ephemeral ECDH and directional AES-GCM message keys, with no central message storage. It requires a deployed Cloudflare Worker. Manual pairing remains available via `?legacy=1`. Network modes: Standard (direct), Advanced Privacy (managed TURN, optional activation), and Custom (user-provided TURN). See the [user guide](https://chatp2p.spettro.workers.dev/network-guide.html) and [DEPLOY.md](DEPLOY.md) for deployment, threat model and acceptance tests. The descriptions below primarily refer to the original legacy prototype. Neither mode guarantees anonymity or has been independently audited.

ChatP2P is an experimental peer-to-peer messaging application built with WebRTC and end-to-end encryption concepts.

The project explores decentralized communication, direct peer connectivity, local identity management, and privacy-oriented messaging without relying on traditional centralized messaging infrastructures.

The current implementation is an early-stage prototype intended for research, experimentation, and learning purposes.

---

## Download APK

The latest experimental Android APK is available from the GitHub Releases page:

➡️ **Download ChatP2P APK:**  
https://github.com/gabrieleviolait/chatp2p/releases

Current release:

- `v0.1.0`
- experimental APK
- Android sideload installation required
- not production-ready

> This APK is provided for testing and research purposes only.

## Features

Current prototype:

* Peer-to-peer communication using WebRTC DataChannels
* Manual peer pairing through Offer/Answer exchange
* End-to-end encrypted message exchange
* No central messaging server
* Android APK support via Capacitor
* Offline-distributable application package
* Experimental privacy-focused architecture

Planned features:

* QR-based pairing
* Persistent local identities
* Trusted contacts
* Encrypted local chat history
* Metadata resistance techniques
* Tor integration research
* Privacy-first mobile UX
* Anonymous invitation system

---

## Architecture

Current architecture:

```text
User A
   │
Offer / Answer
(QR or Code)
   │
User B

      ▼

WebRTC DataChannel
      ▼
Encrypted Messages
```

No centralized message storage is currently used.

Peers must exchange connection information manually and be online simultaneously.

---

## Project Goals

The long-term goal of ChatP2P is to explore:

* Decentralized communication
* End-to-end encryption
* Local-first identity systems
* Privacy-preserving messaging
* Metadata minimization
* Tor-native communication models
* Offline and resilient communication architectures

The project is heavily inspired by privacy-oriented communication systems and is intended as a research platform rather than a commercial product.

---

## Current Limitations

The current prototype has significant limitations.

Examples include:

* Manual peer pairing
* Limited NAT traversal
* No automatic peer discovery
* No offline messaging
* No push notifications
* No metadata protection
* No anonymity guarantees
* No Tor integration
* No formal security audit
* No cryptographic review
* No production hardening
* Manual signaling only (Offer/Answer exchange)
* Both peers must be online simultaneously
* No signaling server
* No DHT-based peer discovery
* No automatic NAT traversal infrastructure

---

## Security Notice

Although the project uses encryption mechanisms, security should not be assumed.

This software has not undergone:

* Professional security auditing
* Penetration testing
* Formal cryptographic review
* Independent code review

Users should assume vulnerabilities may exist.

---

## Disclaimer

This project is experimental and intended for educational and research purposes only.

It is not production-ready and should not be used in environments where security, privacy, reliability, or legal compliance are required.

The author is not responsible for misuse, damage, data loss, security incidents, or any consequences resulting from the use of this software.

Use at your own risk.

This project does not guarantee anonymity, confidentiality, metadata protection, or resistance against surveillance or traffic analysis.

The presence of encryption features must not be interpreted as a guarantee of security.

Users are solely responsible for evaluating whether the software is appropriate for their intended use.

---

## Important Notice

ChatP2P is an experimental privacy research project and should not be compared to mature systems such as Signal, Briar, Session, SimpleX, or other professionally audited messaging platforms.

The project is currently a prototype under active development and has not undergone formal security audits, cryptographic review, independent code assessment, or large-scale real-world testing.

Any security, privacy, anonymity, or metadata-resistance claims should be considered experimental and subject to change as the project evolves.

---

## License

This project is released under the GNU Affero General Public License v3.0 (AGPL-3.0).

See the LICENSE file for details.