import { DurableObject } from "cloudflare:workers";

const TTL = 10 * 60 * 1000;
const MAX_FRAME = 96 * 1024;
const roomPattern = /^[a-f0-9]{32}$/;
function reply(status, message) {
  return new Response(message, {status, headers: {"Cache-Control":"no-store", "Content-Type":"text/plain; charset=utf-8"}});
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/signal/")) {
      const room = url.pathname.slice(8);
      const role = url.searchParams.get("role");
      if (!roomPattern.test(room) || !["host","guest"].includes(role)) return reply(400,"Invalid room");
      if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return reply(426,"WebSocket required");
      if (request.headers.get("Origin") !== url.origin) return reply(403,"Origin rejected");
      return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(request);
    }
    const asset = await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);
    headers.set("Referrer-Policy","no-referrer");
    headers.set("X-Content-Type-Options","nosniff");
    headers.set("X-Frame-Options","DENY");
    headers.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");
    headers.set("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' wss:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'");
    if (headers.get("Content-Type")?.includes("text/html")) headers.set("Cache-Control","no-store");
    return new Response(asset.body,{status:asset.status,statusText:asset.statusText,headers});
  }
};

export class Room extends DurableObject {
  async fetch(request) {
    const url=new URL(request.url);
    const role = url.searchParams.get("role");
    const sockets = this.ctx.getWebSockets();
    if (role === "host" && (sockets.length || await this.ctx.storage.getAlarm() !== null)) return reply(409,"Room already used");
    if (role === "guest" && (sockets.length !== 1 || sockets[0].deserializeAttachment()?.role !== "host" || sockets[0].deserializeAttachment()?.paired)) return reply(404,"Invitation unavailable");
    const [client, server] = Object.values(new WebSocketPair());
    if (role === "host") {
      // Only expiry is persisted, never SDP or messages.
      await this.ctx.storage.setAlarm(Date.now()+TTL);
      if (this.ctx.getWebSockets().length) return reply(409,"Room already used");
    }
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({role, paired:role==="guest", sent:false});
    if (role === "guest") {
      const host = sockets[0];
      host.serializeAttachment({role:"host",paired:true,sent:false});
      host.send(JSON.stringify({type:"ready"}));
      server.send(JSON.stringify({type:"ready"}));
    } else {
      server.send(JSON.stringify({type:"waiting"}));
    }
    return new Response(null,{status:101,webSocket:client});
  }
  webSocketMessage(ws, message) {
    const state = ws.deserializeAttachment();
    if (!state?.paired || state.sent || typeof message !== "string" || message.length > MAX_FRAME) {
      ws.close(1008,"Invalid signaling"); return;
    }
    // A single opaque encrypted offer or answer per participant.
    let frame;
    try { frame=JSON.parse(message); } catch { ws.close(1008,"Invalid frame"); return; }
    if (frame.type !== "sealed" || typeof frame.iv !== "string" || typeof frame.data !== "string" || frame.iv.length !== 16 || !/^[A-Za-z0-9_-]+$/.test(frame.iv) || !/^[A-Za-z0-9_-]+$/.test(frame.data)) {
      ws.close(1008,"Invalid frame"); return;
    }
    const peer = this.ctx.getWebSockets().find(s=>s!==ws && s.readyState===1);
    if (!peer) { ws.close(1008,"Peer gone"); return; }
    ws.serializeAttachment({...state,sent:true});
    peer.send(JSON.stringify({type:"sealed",iv:frame.iv,data:frame.data}));
  }
  webSocketClose(ws) { try { ws.close(1000,"Closed"); } catch {} }
  webSocketError(ws) { try { ws.close(1011,"Error"); } catch {} }
  async alarm() {
    for (const ws of this.ctx.getWebSockets()) try { ws.close(1000,"Invitation expired"); } catch {}
  }
}
