import test from "node:test";
import assert from "node:assert/strict";
import {random,b64,unb64,derive,seal,open,ephemeral,shared} from "../src/privacy.js";
test("invite encryption, context binding and tampering",async()=>{
  const secret=random(32);assert.deepEqual(unb64(b64(secret)),secret);
  const key=await derive(secret,new Uint8Array(32),"signal/room/host");
  const frame=await seal(key,{sdp:"fingerprint"}, "offer");
  assert.deepEqual(await open(key,frame,"offer"),{sdp:"fingerprint"});
  await assert.rejects(open(key,frame,"answer"));
  const changed=unb64(frame.data);changed[0]^=1;
  await assert.rejects(open(key,{...frame,data:b64(changed)},"offer"));
  const wrong=await derive(secret,new Uint8Array(32),"signal/room/guest");
  await assert.rejects(open(wrong,frame,"offer"));
});
test("ephemeral ECDH agreement and directional key separation",async()=>{
  const a=await ephemeral(),b=await ephemeral(),salt=random(32);
  const ab=await shared(a.pair,b.pub),ba=await shared(b.pair,a.pub);
  assert.deepEqual(ab,ba);
  const send=await derive(ab,salt,"host"),recv=await derive(ba,salt,"host"),reverse=await derive(ba,salt,"guest");
  const frame=await seal(send,{text:"hello"},"1");
  assert.deepEqual(await open(recv,frame,"1"),{text:"hello"});
  await assert.rejects(open(reverse,frame,"1"));
  await assert.rejects(open(recv,frame,"2"));
});
