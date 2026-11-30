import test from "node:test";
import assert from "node:assert/strict";
import {networkConfig} from "../src/network.js";
test("standard does not use a relay",()=>assert.deepEqual(networkConfig("standard"),{iceServers:[{urls:"stun:stun.cloudflare.com:3478"}],iceTransportPolicy:"all"}));
test("custom relay is fail closed by default",()=>{
 const settings={url:"turns:relay.example:5349?transport=tcp",username:"u",credential:"p"};
 assert.equal(networkConfig("custom",settings).iceTransportPolicy,"relay");
 assert.equal(networkConfig("custom",settings).iceServers.length,1);
 assert.equal(networkConfig("custom",{...settings,relay:false}).iceServers.length,2);
 assert.throws(()=>networkConfig("custom",{...settings,url:"stun:relay.example:3478"}));
 assert.throws(()=>networkConfig("custom",{...settings,credential:""}));
});
test("managed TURN is not supported",()=>assert.throws(()=>networkConfig("advanced")));
