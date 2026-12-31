// 現場聲音:全部用 Web Audio 即時合成(雜訊、濾波、包絡),沒有使用任何錄音。
const crowd=(()=>{
  let x=null,on=true,out,bed,bedF,roar,roarF,clapBus,noise,claps,level=0,timer=0,beat=0;
  const now=()=>x.currentTime;
  function buf(sec,fn){const b=x.createBuffer(1,sec*x.sampleRate,x.sampleRate),d=b.getChannelData(0);fn(d,x.sampleRate);return b}
  const loop=(b,node,rate=1)=>{const s=x.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=rate;s.connect(node);s.start(0,Math.random()*b.duration);return s};
  const G=(v,to)=>{const g=x.createGain();g.gain.value=v;g.connect(to);return g},F=(type,f,q,to)=>{const n=x.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n};
  function build(){
    const C=self.AudioContext||self.webkitAudioContext;if(!C)return false;x=new C();
    const lim=x.createDynamicsCompressor();lim.connect(x.destination);out=G(0,lim);
    // 粉紅雜訊,再疊上緩慢起伏,聽起來像一大群人說話
    noise=buf(7,(d,r)=>{let a=0,b=0,c=0,m=1,goal=1;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;a=.997*a+w*.03;b=.963*b+w*.08;c=.57*c+w*.3;if(i%2600===0)goal=.55+Math.random()*.9;m+=(goal-m)*.0006;d[i]=(a+b+c+w*.08)*.7*m}
      const k=r/4|0;for(let i=0;i<k;i++){const u=i/k;d[i]=d[i]*u+d[d.length-k+i]*(1-u)}});
    // 掌聲:大量隨機的短促爆音
    claps=buf(5,(d,r)=>{for(let n=0;n<2600;n++){const s=Math.random()*(d.length-900)|0,v=.05+Math.random()*.16,l=120+Math.random()*420;for(let i=0;i<l*2;i++)d[s+i]+=(Math.random()*2-1)*v*Math.exp(-i/l*2.4)}});
    bed=G(0,out);bedF=F('bandpass',520,.5,bed);loop(noise,bedF);loop(noise,F('bandpass',1050,.8,G(.45,bed)),.83);
    roar=G(0,out);roarF=F('bandpass',800,.45,roar);loop(noise,roarF,1.21);loop(noise,F('bandpass',1900,.9,G(.35,roar)),1.07);
    clapBus=G(0,out);loop(claps,F('bandpass',1700,.6,clapBus));
    timer=setInterval(drift,700);return true}
  function drift(){if(!x)return;const v=(.1+level*.28)*(.8+Math.random()*.4);bed.gain.setTargetAtTime(v,now(),.6);bedF.frequency.setTargetAtTime(460+level*260+Math.random()*80,now(),.8)}
  const swell=(g,peak,up,hold,down)=>{const t=now();g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(peak,t+up);g.setValueAtTime(peak,t+up+hold);g.setTargetAtTime(0,t+up+hold,down)};
  const hit=(f,q,v,len,tone)=>{if(!ready())return;const t=now(),g=G(0,out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);const s=x.createBufferSource();s.buffer=noise;s.connect(F('bandpass',f,q,g));s.start(t,Math.random()*6,len+.05);
    if(tone){const o=x.createOscillator(),k=G(0,out);o.type='triangle';o.frequency.setValueAtTime(tone,t);o.frequency.exponentialRampToValueAtTime(tone*.55,t+len);k.gain.setValueAtTime(v*.22,t);k.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(k);o.start(t);o.stop(t+len+.02)}};
  const ready=()=>x&&on&&x.state==='running';
  const api={
    get on(){return on},get state(){return x?x.state:'none'},get level(){return level},log:[],
    unlock(){if(!on)return;if(!x&&!build())return;x.resume?.()},          // 必須在使用者點擊時呼叫
    set(v){on=v;if(v)api.unlock();else if(x)out.gain.setTargetAtTime(0,now(),.1)},
    // 每格呼叫:play=播放中,duck=主播正在講話
    mix(play,duck){if(!x)return;const v=on?(play?(duck?.42:.85):.12):0;if(api.v!==v){api.v=v;out.gain.setTargetAtTime(v,now(),.25)}},
    tension(v){level=Math.max(0,Math.min(1,v))},
    bat(foul){api.log.push(foul?'foul':'bat');hit(foul?2600:1900,1.3,foul?2.2:4,foul?.07:.12,foul?620:430)},
    mitt(){api.log.push('mitt');hit(420,.9,2.6,.11,150)},
    rise(v){api.log.push('rise');if(ready()){roarF.frequency.setTargetAtTime(760,now(),.2);swell(roar.gain,.25+v*.35,.7,.6,.5)}},
    // v=強度;home=是否對主隊有利(主場球迷多,歡呼較大;不利時是低沉的嘆息)
    react(v,home){api.log.push((home?'cheer':'groan')+v.toFixed(2));if(!ready())return;
      if(home){roarF.frequency.setTargetAtTime(850+v*450,now(),.15);swell(roar.gain,.3+v*1.1,.25,.8+v*3.2,.9+v*1.4);swell(clapBus.gain,.12+v*.6,.7,1+v*3.5,1.2)}
      else{roarF.frequency.setTargetAtTime(400,now(),.2);swell(roar.gain,.2+v*.45,.3,.4+v,.8);swell(clapBus.gain,.03+v*.12,.6,.6+v*2,.8)}},
    clapAlong(){const t=performance.now();if(!ready()||t-beat<6500)return;beat=t;api.log.push('clap');[0,.46,.92,1.15,1.38].forEach(d=>setTimeout(()=>{for(let i=0;i<5;i++)setTimeout(()=>hit(1300+Math.random()*900,.8,.8,.07),Math.random()*45)},d*1000))},
    hush(){level=0;if(x){for(const g of [roar,clapBus]){g.gain.cancelScheduledValues(now());g.gain.setTargetAtTime(0,now(),.2)}bed.gain.setTargetAtTime(0,now(),.3);api.mix(false)}},
    sleep(z){if(x)z?x.suspend():on&&x.resume()}};
  return api})();
