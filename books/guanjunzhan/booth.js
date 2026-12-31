// 轉播席:主播(實況)與球評(數據)。優先用電腦內建的中文語音,發不出聲音時改用 Claude 語音,再不行就只顯示字幕。
const booth=(()=>{
  let on=false,q=[],now=null,voices={},engine=null,seq=0,caption=()=>{},status=()=>{};
  const syn=self.speechSynthesis,WHO={a:'主播',b:'球評'};
  const list=()=>new Promise(r=>{let n=0;const f=()=>{const v=syn?syn.getVoices():[];v.length||n++>12?r(v):setTimeout(f,120)};f()});
  async function pick(){
    const all=(await list()).filter(v=>/^(zh|cmn)/i.test(v.lang)&&!/HK|yue/i.test(v.lang+v.name)),tw=all.filter(v=>/TW|Hant/i.test(v.lang)),L=tw.length?tw:all;
    const a=L.find(v=>/Zhiwei|YunJhe|Yun-?Jhe|志偉|雲哲/i.test(v.name))||L[0],b=L.find(v=>v!==a&&/Yating|HsiaoChen|HsiaoYu|雅婷|曉臻|曉雨/i.test(v.name))||L.find(v=>v!==a)||a;
    voices={a,b,same:a===b};return !!a}
  const local=(who,text,rate)=>new Promise((ok,no)=>{
    const u=new SpeechSynthesisUtterance(text);u.voice=voices[who];u.lang=voices[who].lang;u.rate=rate;u.pitch=voices.same?(who==='a'?.85:1.2):1;
    let begun=false;const z=setTimeout(ok,text.length*420/rate+5000);
    u.onstart=()=>begun=true;u.onend=()=>{clearTimeout(z);begun?ok():no('silent')};u.onerror=e=>{clearTimeout(z);/interrupted|canceled/.test(e.error)?ok():no(e.error)};
    local.u=u;syn.speak(u)});
  let tts=null;
  const cloud=(who,text,rate)=>tts.speak(text,{voice:who==='a'?'rounded':'airy',rate:Math.min(1.5,rate),language:'zh-TW'}).catch(e=>{if(e.code!=='stopped')throw e.code;if(/viewer_stopped/.test(e.reason))api.off()});
  async function fallback(){
    tts=tts||await Promise.race([self.claude?.use?.('tts').catch(()=>null)??null,new Promise(r=>setTimeout(r,8000,null))]);
    engine=tts?cloud:null;status(engine?'電腦語音沒有聲音,改用 Claude 語音。':'這個瀏覽器發不出中文語音,先以字幕顯示。')}
  const quiet=text=>new Promise(r=>setTimeout(r,text.length*110));
  async function pump(){
    if(now||!q.length)return;const x=now=q.shift(),id=++seq;caption(WHO[x.who],x.text);
    try{await (engine||((w,t)=>quiet(t)))(x.who,x.say,x.rate)}
    catch(e){if(id===seq&&on){if(engine===local)await fallback();else if(e!=='busy'){engine=null;status('語音暫時不能用,先以字幕顯示。')}
      if(id===seq&&on&&engine)try{await engine(x.who,x.say,x.rate)}catch(e){}else if(id===seq&&on)await quiet(x.text)}}
    if(id===seq){now=null;pump()}}
  const hush=()=>{seq++;q=[];now=null;if(engine===local)syn.cancel();else if(engine===cloud)tts.stop().catch(()=>{})};
  const api={
    get on(){return on},get busy(){return on&&(!!now||q.length>0)},log:[],
    hooks(c,s){caption=c;status=s},
    async start(){on=true;engine=await pick()?local:null;if(!engine)await fallback();else status(voices.same?'只找到一種中文聲音,兩人以音調區分。':'')},
    off(){hush();on=false;caption('','')},
    stop(){if(on)hush()},
    // cut:打斷正在講的話;否則 opt 台詞在忙線時直接略過
    say(who,text,{cut=false,opt=false,rate=1.15}={}){if(!on||!text||(opt&&api.busy))return;if(cut)hush();api.log.push(WHO[who]+' '+text);q.push({who,text,rate,say:text.replace(/[A-Z]·/g,'').replace(/−/g,'負').replace(/%/g,' 趴')});pump()}};
  return api})();

// 台詞:全部由比賽資料算出。x 提供 name、team、describe、kmh 等工具。
function script(x){
  const N='零一二三四五六七八九',v=(i,a)=>a[i%a.length],outs=o=>o?['','一','兩'][o]+'出局':'無人出局';
  const on=b=>{const k=Object.keys(b).sort();return k.length===3?'滿壘':k.length?k.map(i=>N[i]).join('')+'壘有人':'壘上無人'};
  const half=p=>p.i+'局'+(p.t?'上':'下')+'半',sc=s=>x.team(0)+s[0]+'比'+s[1]+x.team(1);
  return {
    hello:g=>'各位觀眾大家好,歡迎收看'+g.label+','+x.team(0)+'對'+x.team(1)+'的重播。',
    intro(p,i,g){const tm=g.plays.slice(0,i).filter(q=>q.b===p.b).length+1,b=x.name(p.b),w=x.name(p.p),nw=!i||g.plays[i-1].t!==p.t||g.plays[i-1].i!==p.i;
      return (nw?half(p)+','+x.team(p.t?0:1)+'進攻。':'')+v(i,[b+'上場打擊。','輪到'+b+',面對'+w+'。','打擊區是'+b+',第'+tm+'個打席。'])},
    stakes(p,re){const s=outs(p.o0)+'、'+on(p.b0);return p.li>=2.5?s+',這個打席的重要性是平均的'+p.li.toFixed(1)+'倍。':Object.keys(p.b0).length?s+',這種局面平均還能得'+re.toFixed(1)+'分。':''},
    pitch(n,name){const [b,s]=n.n;if(n.u)return '';const c=b===3&&s===2?'滿球數':(s?N[s].replace('二','兩')+'好':'')+(b?N[b].replace('二','兩')+'壞':'');return name+'。'+c+'。'},
    contact(h,i){return /ground/.test(h.t)?v(i,['滾地球!','打成滾地球!']):/line/.test(h.t)?'平飛球!':/popup/.test(h.t)?'打得很高!':h.far?v(i,['打得又高又遠!','這球飛得很深遠!']):'高飛球!'},
    result(p,i){const r=p.s1[0]+p.s1[1]-p.s0[0]-p.s0[1],b=x.name(p.b),k=p.ev.at(-1);let s;
      if(p.e==='home_run')s='全壘打!'+b+'的'+['','陽春','兩分','三分','滿貫'][r]+'砲!';
      else if(p.e==='strikeout')s=k.c==='C'?b+'沒有揮棒,三振出局!':v(i,['揮棒落空,三振!',b+'遭到三振!']);
      else s=x.describe(p,x.name).replace(/,得 .*$/,'').replace(' ','')+(r?',跑回'+r+'分!':'。');
      return s+(r?'比數'+sc(p.s1)+'。':'')},
    quick(p,i){return this.result(p,i)},
    analyse(p,i,g){const h=p.ev.findLast(e=>e.h)?.h,P=p.ev.filter(e=>e.k==='p'),a=[];
      if(P.length>=8)a.push('這個打席纏鬥了'+P.length+'球');
      const w0=g.plays[i-1]?.wp??50,w1=p.wp;
      if(w1!=null&&Math.abs(w1-w0)>=4){const up=w1>w0,T=x.team(up?1:0),f=z=>Math.round(up?z:100-z);a.push(T+'的勝率從'+f(w0)+'%升到'+f(w1)+'%')}
      else if(Math.abs(p.d)>=.25)a.push('得分期望值'+(p.d>0?'增加':'減少')+Math.abs(p.d).toFixed(1)+'分');
      return a.length?a.join('。')+'。':''},
    halfEnd:p=>half(p)+'結束,'+sc(p.s1)+'。',
    end(p,g){const w=p.s1[0]>p.s1[1]?0:1;return '比賽結束!'+x.team(w)+'以'+Math.max(...p.s1)+'比'+Math.min(...p.s1)+'擊敗'+x.team(1-w)+'!'},
    wrap(g){let m=0;g.plays.forEach((p,i)=>{if(Math.abs(p.dw||0)>Math.abs(g.plays[m].dw||0))m=i});const p=g.plays[m];return '全場影響最大的是'+(m===g.plays.length-1?'最後這個打席':half(p)+x.name(p.b)+'的打席')+',勝率變動'+Math.abs(p.dw).toFixed(0)+'個百分點。'}
  }}
