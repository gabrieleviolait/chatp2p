import test from "node:test";
import assert from "node:assert/strict";
import {networkConfig,managedConfig} from "../src/network.js";
test("standard does not use a relay",()=>assert.deepEqual(networkConfig("standard"),{iceServers:[{urls:"stun:stun.cloudflare.com:3478"}],iceTransportPolicy:"all"}));
test("custom relay is fail closed by default",()=>{
 const settings={url:"turns:relay.example:5349?transport=tcp",username:"u",credential:"p"};
 assert.equal(networkConfig("custom",settings).iceTransportPolicy,"relay");
 assert.equal(networkConfig("custom",settings).iceServers.length,1);
 assert.equal(networkConfig("custom",{...settings,relay:false}).iceServers.length,2);
 assert.throws(()=>networkConfig("custom",{...settings,url:"stun:relay.example:3478"}));
 assert.throws(()=>networkConfig("custom",{...settings,credential:""}));
});
test("managed TURN only accepts Cloudflare TURN URLs",()=>{
 const conf=managedConfig([{urls:["stun:stun.cloudflare.com:3478","turns:turn.cloudflare.com:5349?transport=tcp","turn:other.example:3478"],username:"u",credential:"p"}]);
 assert.equal(conf.iceTransportPolicy,"relay");
 assert.deepEqual(conf.iceServers[0].urls,["turns:turn.cloudflare.com:5349?transport=tcp"]);
 assert.throws(()=>managedConfig([{urls:"stun:stun.cloudflare.com:3478"}]));
});
