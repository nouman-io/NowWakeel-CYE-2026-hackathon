import { expect, test } from "@playwright/test";

test("an unsigned browser cannot read or signal an Emergency call", async ({ request }) => {
  const path="/api/emergency-calls/12345678-1234-4234-8234-123456789012";
  expect((await request.get(path)).status()).toBe(401);
  expect((await request.put(path+"/signals",{data:{}})).status()).toBe(401);
});

test("two isolated browser sessions exchange real WebRTC media using generated test tracks", async ({ browser }) => {
  const first = await browser.newContext(), second = await browser.newContext();
  try {
    const a=await first.newPage(), b=await second.newPage();
    await Promise.all([a.goto("/urgent-help"),b.goto("/urgent-help")]);
    const prepare=async()=>{
      const peer=new RTCPeerConnection();
      const canvas=document.createElement("canvas");
      canvas.width=64;canvas.height=64;
      const paint=canvas.getContext("2d")!;
      const timer=window.setInterval(()=>{paint.fillStyle="#2874b2";paint.fillRect(0,0,64,64)},40);
      const video=canvas.captureStream(20);
      const audio=new AudioContext();
      const oscillator=audio.createOscillator();
      const destination=audio.createMediaStreamDestination();
      oscillator.connect(destination);oscillator.start();
      await audio.resume();
      const media=new MediaStream([...video.getTracks(),...destination.stream.getTracks()]);
      media.getTracks().forEach(track=>peer.addTrack(track,media));
      const app=window as typeof window & { testPeer:RTCPeerConnection; stopMedia:()=>void };
      app.testPeer=peer;
      app.stopMedia=()=>{window.clearInterval(timer);peer.close();media.getTracks().forEach(track=>track.stop());void audio.close()};
    };
    for(const page of [a,b]){
      await page.evaluate(()=>{
        document.body.addEventListener("click",()=>{void new AudioContext().close()},{once:true});
      });
      await page.locator("body").click({position:{x:5,y:5}});
      await page.evaluate(prepare);
    }
    const offer=await a.evaluate(async()=>{
      const {testPeer:peer}=window as typeof window & {testPeer:RTCPeerConnection};
      await peer.setLocalDescription(await peer.createOffer());
      return peer.localDescription!.toJSON();
    });
    const answer=await b.evaluate(async(offer)=>{
      const {testPeer:peer}=window as typeof window & {testPeer:RTCPeerConnection};
      await peer.setRemoteDescription(offer);
      await peer.setLocalDescription(await peer.createAnswer());
      return peer.localDescription!.toJSON();
    },offer);
    await a.evaluate(async(answer)=>{
      const {testPeer:peer}=window as typeof window & {testPeer:RTCPeerConnection};
      await peer.setRemoteDescription(answer);
    },answer);
    for(const [source,target] of [[a,b],[b,a]]){
      await source.waitForFunction(()=> (window as typeof window & {testPeer:RTCPeerConnection}).testPeer.iceGatheringState==="complete");
      const description=await source.evaluate(()=> (window as typeof window & {testPeer:RTCPeerConnection}).testPeer.localDescription!.sdp);
      const candidates=description.split("\r\n").filter(line=>line.startsWith("a=candidate:"));
      await target.evaluate(async(candidates)=>{
        const {testPeer:peer}=window as typeof window & {testPeer:RTCPeerConnection};
        for(const line of candidates)await peer.addIceCandidate({candidate:line.slice(2),sdpMLineIndex:0});
      },candidates);
    }
    for(const page of [a,b]){
      await expect.poll(()=>page.evaluate(async()=>{
        const stats=await (window as typeof window & {testPeer:RTCPeerConnection}).testPeer.getStats();
        return [...stats.values()].filter(row=>row.type==="inbound-rtp"&&row.bytesReceived>0).map(row=>row.kind).sort();
      })).toEqual(["audio","video"]);
      await page.evaluate(()=> (window as typeof window & {stopMedia:()=>void}).stopMedia());
    }
  } finally {await Promise.all([first.close(),second.close()])}
});
