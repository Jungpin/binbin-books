{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const EV={strikeout:'三振',strikeout_double_play:'三振雙殺',walk:'保送',intent_walk:'故意四壞',hit_by_pitch:'觸身球',single:'一壘安打',double:'二壘安打',triple:'三壘安打',home_run:'全壘打',field_out:'出局',force_out:'封殺出局',grounded_into_double_play:'滾地球雙殺',double_play:'雙殺',triple_play:'三殺',field_error:'失誤上壘',fielders_choice:'野手選擇',fielders_choice_out:'野手選擇出局',sac_fly:'高飛犧牲打',sac_bunt:'犧牲短打',sac_fly_double_play:'高飛犧牲打雙殺',catcher_interf:'捕手妨礙打擊',
 stolen_base_2b:'盜上二壘',stolen_base_3b:'盜上三壘',stolen_base_home:'盜回本壘',caught_stealing_2b:'盜二壘失敗',caught_stealing_3b:'盜三壘失敗',caught_stealing_home:'盜本壘失敗',wild_pitch:'暴投',passed_ball:'捕逸',balk:'投手犯規',pickoff_1b:'一壘牽制出局',pickoff_2b:'二壘牽制出局',pickoff_3b:'三壘牽制出局',pickoff_error_1b:'牽制失誤',pickoff_caught_stealing_2b:'牽制後盜二壘失敗',pickoff_caught_stealing_3b:'牽制後盜三壘失敗',pickoff_caught_stealing_home:'牽制後盜本壘失敗',foul_error:'界外球接球失誤',defensive_indiff:'未防守的進壘',other_out:'跑壘出局',runner_placed:'突破僵局跑者上二壘',pitching_substitution:'換投',offensive_substitution:'代打或代跑',defensive_substitution:'換守備球員',defensive_switch:'守備位置調整',error:'失誤'};
const PO={1:'投手',2:'捕手',3:'一壘手',4:'二壘手',5:'三壘手',6:'游擊手',7:'左外野手',8:'中外野手',9:'右外野手',10:'指定打擊',11:'代打',12:'代跑'};
const call=c=>/[BPIV]/.test(c)?['壞球','#2f7fd6']:c==='C'||c==='A'?['好球(未揮棒)','#d3222a']:/[SMQ]/.test(c)?['揮棒落空','#d3222a']:c==='T'?['擦棒被捕','#d3222a']:c==='K'?['好球','#d3222a']:/[FLRO]/.test(c)?['界外球','#c4711a']:c==='H'?['觸身球','#2f7fd6']:/[XY]/.test(c)?['擊出','#1f8a4c']:['投球','#5b6a92'];
const swung=c=>/^[SKFTLMXYOQR]$/.test(c);
const G=['out','strikeout','walk','hit','home_run'],GN={out:['場內出局',2],strikeout:['三振',4],walk:['保送或觸身',10],hit:['安打',5],home_run:['全壘打',30]};
const kind=e=>/^strikeout/.test(e)?'strikeout':/walk|hit_by_pitch/.test(e)?'walk':e==='home_run'?'home_run':/^(single|double|triple)$/.test(e)?'hit':'out';

let g=null,S=[],paStart=[],park=null,cur=0,t=0,on=false,anim=null,last=0,lookK=0,look=[0,0,0],games=[],predict=false,pts=0,done={},won={},hl=false,mood=0,held=0,key=new Set(),len=[0,0],dirty=true,uiKey='';
const cv=$('cv'),c=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const nm=id=>{const p=g.pl[id];return p?(ZH[p[0]]||p[0]):''},full=id=>{const p=g.pl[id];return p?(ZH[p[0]]?ZH[p[0]]+' '+p[0]:p[0]):''};
const NM=nm,spoken=id=>{const p=g.pl[id];return p?(ZH[p[0]]||p[0].replace(/ Jr\.$/,'').split(' ').slice(1).join(' ')||p[0]):''};
const team=i=>TEAM[g.teams[i].id]?.[0]||g.teams[i].id,inn=p=>p.i+' 局'+(p.t?'上':'下');
const P=()=>g.plays[S[cur].p],N=()=>S[cur].n;
const before=i=>i>0&&S[i-1].p===S[i].p?S[i-1].n.st:[g.plays[S[i].p].o0,g.plays[S[i].p].b0];
function describe(p,nm=NM){
  if(p.nr){const r=p.s1[0]+p.s1[1]-p.s0[0]-p.s0[1];return action(p.ev.at(-1),nm)+(r?',得 '+r+' 分':'')}
  const h=p.ev.findLast(e=>e.h)?.h,out=EV[p.e]||p.en,who=p.ev.flatMap(e=>e.m||[]).filter(x=>x.id===p.b).flatMap(x=>x.c).find(x=>x[0]==='p');
  let s=nm(p.b)+' ';
  if(p.e==='field_out'&&h){const loc=PO[h.l]||'';s+=(h.foul?(PO[who?.[1]]||loc)+'接殺界外飛球':/ground/.test(h.t)?loc+'前滾地球出局':/line/.test(h.t)?loc+'方向平飛球遭接殺':/popup/.test(h.t)?'內野高飛球遭'+(PO[who?.[1]]||loc)+'接殺':'高飛球遭'+(PO[who?.[1]]||loc)+'接殺')}else s+=out;
  const r=p.s1[0]+p.s1[1]-p.s0[0]-p.s0[1];if(r)s+=',得 '+r+' 分';return s}
function action(n,nm=NM){const w=n.id?nm(n.id):'';
  if(n.e==='pitching_substitution')return '換投:'+w;
  if(n.e==='offensive_substitution')return (n.f==='12'?'代跑:':'代打:')+w;
  if(n.f&&/defensive/.test(n.e))return w+' 守 '+PO[n.f];
  if(!n.e&&n.x)return {stepoff:'投手退離投手板',pickoff:'牽制',no_pitch:'故意四壞球'}[n.x]||'場上狀況';
  const r=(n.m||[])[0];return (r?nm(r.id)+' ':'')+(EV[n.e]||'場上狀況')}

// 一球(或一個場上事件)的時間軸
function timeline(i){const s=S[i],p=g.plays[s.p],n=s.n,b=before(i),A={b,play:(n.h||n.m)?buildPlay(n,p,b,g.dim):null};
  A.field=!!(A.play&&A.play.moving);
  if(n.k==='p'){A.q=pitchPath(n);A.t0=i===paStart[s.p]?1.5:.9;A.tc=A.t0+A.q.T/.5;A.dur=A.tc+(A.field?A.play.dur+.9:1.25)}
  else{A.t0=A.tc=.5;A.dur=A.field?.5+A.play.dur+.6:1.5}
  A.end=A.field?A.tc+A.play.dur-1.1:A.tc+.05;
  // 停頓:臨場模式在投球前、每球之後和打席結束後都留時間;精華模式的關鍵打席也稍微停一下
  const runs=s.last?p.s1[0]+p.s1[1]-p.s0[0]-p.s0[1]:0,big=s.last&&Math.abs(p.dw||0)>=10;
  if(!hl){const w=(n.k==='p'?i===paStart[s.p]?1.8:1.3:.3)+((p.li||0)>=2.5&&n.k==='p'?1:0);A.t0+=w;A.tc+=w;A.end+=w;A.dur+=w+(n.k==='p'?1.1:.6)+(s.last?2+(runs?3:0)+(big?2:0)+(p.o1===3?3.5:0):0)}
  else if(key.has(s.p))A.dur+=s.last?1.5+(runs||big?1.5:0):.4;
  return A}
// 精華模式:關鍵指數 2.5 以上、勝率變動 10% 以上、有得分,或勝率變動在全場前 8 名
function pickKeys(){const top=g.plays.map((p,i)=>[Math.abs(p.dw||0),i]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[1]);
  key=new Set(top);g.plays.forEach((p,i)=>{if((p.li||0)>=2.5||Math.abs(p.dw||0)>=10||p.s1[0]+p.s1[1]>p.s0[0]+p.s0[1])key.add(i)})}
const shown=i=>!hl||(key.has(S[i].p)?S[i].n.k==='p'||!!S[i].n.m||S[i].last:S[i].last);
const slow=i=>!hl||key.has(S[i].p);
const FAST=4,rate=(i,A,t)=>slow(i)?1:t<A.end?FAST:Math.max(.6,(A.dur-A.end)/2);   // 快轉打席的結果停留約 2 秒
const lead=(i,A)=>slow(i)?(hl&&i===paStart[S[i].p]?.5:0):Math.max(0,A.t0-.5);
function lengths(){const k=hl;len=[0,0];[0,1].forEach(m=>{hl=!m;S.forEach((_,i)=>{if(!shown(i))return;const A=timeline(i);const l=lead(i,A);len[m]+=slow(i)?A.dur-l:Math.max(0,A.end-l)/FAST+(A.dur-A.end)/rate(i,A,A.end)})});hl=k}
const hm=m=>m<60?m+' 分':Math.floor(m/60)+' 小時'+(m%60?' '+m%60+' 分':'');
function enter(i,time=0,auto){
  cur=Math.max(0,Math.min(S.length-1,i));t=time;const s=S[cur];s.first=cur===paStart[s.p];
  anim=timeline(cur);if(auto)t=lead(cur,anim);
  if(predict&&s.first&&!done[s.p]&&!time&&slow(cur)){askGuess()}else $('guess').hidden=true;
  if(!auto)booth.stop();held=0;if(on||!$('guess').hidden)voiceIntro();
  dirty=true;uiKey='';ui();
}
function askGuess(){on=false;const p=P();$('guess').hidden=false;
  $('guess').innerHTML='<p><b>'+esc(nm(p.b))+'</b> 這個打席的結果會是?目前 '+pts+' 分</p><div>'+G.map(k=>'<button data-g="'+k+'">'+GN[k][0]+'<small>猜中得 '+GN[k][1]+' 分</small></button>').join('')+'</div>'}
$('guess').onclick=e=>{const b=e.target.closest('button');if(!b)return;done[S[cur].p]=b.dataset.g;$('guess').hidden=true;on=true;uiKey='';ui();$('play').focus()};

// ---------- 轉播 ----------
const V=script({name:spoken,team,describe,});
const vr=()=>({.5:.85,1:hl?1.1:1,1.5:hl?1.35:1.25,2:1.6,4:1.9})[+$('spd').value]+(slow(cur)?0:.1);   // 語速跟著轉播速度
function voiceIntro(){if(!booth.on||!S[cur].first||!slow(cur)||+$('spd').value>2)return;const i=S[cur].p,p=P();booth.say('a',V.intro(p,i,g),{rate:vr()});
  const s=V.stakes(p,p.re0);if(s&&(p.li>=2.5||i%3===0))booth.say('b',s,{rate:vr()})}
function voiceTick(){if(!booth.on)return;const A=anim,n=N(),p=P(),i=S[cur].p,last=isEnd(),o={rate:vr()};
  if(!A.v1&&t>=A.tc){A.v1=1;if(n.k==='a'){if(n.e&&(n.id||n.m)&&!last&&n.e!=='defensive_switch')booth.say('a',V_action(n)+'。',{...o,opt:!n.m})}
    else if(n.h){if(slow(cur))booth.say('a',V.contact(n.h,i),{...o,cut:true})}
    else if(!last&&slow(cur))booth.say('a',V.pitch(n,call(n.c)[0].replace(/[(\uff08].*/,'')),{...o,opt:true})}
  if(!A.v2&&t>=A.end){A.v2=1;if(last){booth.say('a',V.result(p,i),{...o,cut:true});const fin=cur===S.length-1;
      if(fin){booth.say('a',V.end(p,g),o);booth.say('b',V.wrap(g),o)}
      else{if(slow(cur)&&+$('spd').value<=2)booth.say('b',V.analyse(p,i,g),o);if(p.o1===3)booth.say('a',V.halfEnd(p),o)}}
    else if(n.k==='p'&&n.m)booth.say('a',n.m.map(z=>spoken(z.id)+(z.o?'出局':z.e===4?'回本壘得分':'上'+z.e+'壘')).join(',')+'。',o)}}
// ---------- 現場聲音 ----------
function crowdTick(){const A=anim,n=N(),p=P(),i=S[cur].p,li=p.li||0;crowd.tension(Math.min(1,li/5+(p.i>=7?.12:0)));
  if(!A.c0&&n.k==='p'&&t>=Math.max(.2,A.t0-2.4)){A.c0=1;if(li>=2.5&&slow(cur))crowd.clapAlong()}
  if(!A.c1&&t>=A.tc){A.c1=1;if(n.k==='p'&&slow(cur)){if(n.h){crowd.bat(false);if(n.h.la>8)crowd.rise(n.h.far?1:.35)}else if(/[FLRO]/.test(n.c))crowd.bat(true);else if(n.c!=='H')crowd.mitt()}}
  if(!A.c2&&isEnd()&&t>=(A.play?.hr?A.tc+A.play.tf*.9:A.end)){A.c2=1;const w=Math.abs(p.dw||0),r=p.s1[0]+p.s1[1]-p.s0[0]-p.s0[1],v=Math.min(1,.08+w/22+r*.22+(cur===S.length-1?1:0));if(slow(cur)||v>.4){crowd.react(v,(p.dw||0)>0);mood=Math.max(mood,v)}}}
$('cr').onclick=()=>{crowd.set(!crowd.on);$('cr').setAttribute('aria-pressed',crowd.on);$('cr').textContent='現場聲音:'+(crowd.on?'開':'關')};
document.addEventListener('visibilitychange',()=>crowd.sleep(document.hidden));
const V_action=n=>{const w=n.id?spoken(n.id):'';if(n.e==='pitching_substitution')return team(P().t?1:0)+'換投,由'+w+'上場';if(n.e==='offensive_substitution')return (n.f==='12'?'代跑,':'代打,')+w;if(n.f)return w+'上場守'+PO[n.f];const r=(n.m||[])[0];return (r?spoken(r.id):'')+(EV[n.e]||'')};
booth.hooks((w,x)=>{$('cap').innerHTML=x?'<b>'+w+'</b> '+esc(x):''},x=>{$('vst').textContent=x});
$('vo').onclick=async()=>{const b=$('vo');if(booth.on){booth.off();$('cap').hidden=true;$('vst').textContent=''}
  else{b.disabled=true;await booth.start();b.disabled=false;$('cap').hidden=false;booth.say('a',V.hello(g));if($('guess').hidden)on=true}
  b.setAttribute('aria-pressed',booth.on);b.textContent='轉播聲音:'+(booth.on?'開':'關');uiKey='';dirty=true};

const isEnd=()=>S[cur].last,settled=()=>t>=anim.end;
function ui(){
  if(!g||!anim)return;const p=P(),n=N(),fin=settled(),half=!hl&&fin&&isEnd()&&p.o1===3&&t>anim.dur-3.2,uk=half+'|'+cur+'|'+hl+'|'+$('spd').value+'|'+fin+'|'+(t>=anim.tc)+'|'+on+'|'+predict+'|'+pts;if(uk===uiKey)return;uiKey=uk;
  if(fin&&isEnd()&&done[S[cur].p]&&!won[S[cur].p]){const ok=done[S[cur].p]===kind(p.e);won[S[cur].p]=ok?1:2;if(ok)pts+=GN[kind(p.e)][1]}
  const st=fin?n.st:anim.b,sc=fin&&isEnd()?p.s1:scoreAt(cur,fin),bases=st[1],prev=cur>paStart[S[cur].p]?S.slice(paStart[S[cur].p],cur).findLast(s=>s.n.k==='p'):null;
  const cnt=t>=anim.tc&&n.k==='p'?n.n:prev?prev.n.n:[0,0];
  const dia=(b,x,y)=>'<path d="M'+x+' '+(y-7)+'l7 7-7 7-7-7z" fill="'+(bases[b]?'#ffd23f':'none')+'" stroke="#fff" stroke-width="1.5"/>';
  $('bug').innerHTML='<div class="t"><span>'+esc(team(0))+'</span><b>'+sc[0]+'</b><span>'+esc(team(1))+'</span><b>'+sc[1]+'</b></div><svg viewBox="0 0 40 30">'+dia(2,20,9)+dia(3,10,19)+dia(1,30,19)+'</svg><div class="s"><span>'+(p.t?'▲':'▼')+' '+p.i+'</span><span>'+Math.min(cnt[0],4)+'-'+Math.min(cnt[1],3)+'</span><div class="o">'+[0,1,2].map(i=>'<i class="'+(i<st[0]?'on':'')+'"></i>').join('')+'</div></div>';
  const pl=(id,l,h)=>{const q=g.pl[id]||[];return '<div><b>'+esc(nm(id))+'</b><span>'+l+','+h+(ZH[q[0]]?','+esc(q[0]):'')+'</span></div>'};
  $('match').innerHTML=pl(p.b,team(p.t?0:1)+'打者',p.bs==='L'?'左打':'右打')+pl(p.p,team(p.t?1:0)+'投手',p.ph==='L'?'左投':'右投');
  const mask=Object.keys(bases).reduce((a,b)=>a+(1<<(b-1)),0),re=st[0]>2?0:g.re[mask][st[0]],wp=fin&&isEnd()?p.wp:(g.plays[S[cur].p-1]?.wp??50);
  $('nums').innerHTML='<div><b>'+re.toFixed(2)+'</b>得分期望值</div><div><b>'+(wp==null?'–':wp.toFixed(0)+'%')+'</b>'+esc(team(1))+'勝率</div><div><b>'+(p.li==null?'–':p.li.toFixed(1))+'</b>關鍵指數 LI</div>';
  const h=t>=anim.tc?n.h:null,T=$('tag');T.hidden=!(n.k==='p'&&t>=anim.t0+.1);
  if(!T.hidden)T.textContent=h?'飛行路線為示意':'球路為示意';
  const B=$('ban');
  if(n.k==='a')B.innerHTML='<b class="q">'+esc(action(n))+'</b>';
  else if(half)B.innerHTML='<b class="q">'+inn(p)+'結束　'+esc(team(0))+' '+p.s1[0]+' : '+p.s1[1]+' '+esc(team(1))+'</b>';
  else if(fin&&isEnd())B.innerHTML='<b>'+esc(describe(p))+(won[S[cur].p]===1?' 猜中了':'')+'</b>';
  else if(t>=anim.tc&&!anim.field)B.innerHTML='<b class="q">'+call(n.c)[0]+'</b>';
  else if(fin&&n.m)B.innerHTML='<b class="q">'+esc(n.m.map(x=>nm(x.id)+(x.o?' 出局':x.e===4?' 回本壘得分':' 上 '+x.e+' 壘')).join(','))+'</b>';
  else B.innerHTML='';
  const rows=[];let k=0;for(let i=paStart[S[cur].p];i<=cur;i++){const e=S[i].n;if(e.k==='p'){k++;if(i<cur||t>=anim.tc){const q=call(e.c);rows.push('<li><i style="background:'+q[1]+'">'+k+'</i><span>'+q[0]+(e.u?',沒有逐球紀錄':'')+'</span><em>'+(e.u?'':e.n.slice(0,2).map((x,i)=>Math.min(x,i?3:4)).join('-'))+'</em></li>')}}else rows.push('<li><span class="r">'+esc(action(e))+'</span></li>')}
  if(fin&&isEnd())rows.push('<li><span class="r"><b>'+esc(describe(p))+'</b><br>得分期望值變動 '+(p.d>=0?'+':'−')+Math.abs(p.d).toFixed(2)+(p.dw!=null?',主隊勝率 '+(p.dw>=0?'+':'−')+Math.abs(p.dw).toFixed(0)+'%':'')+'</span></li>');
  $('log').innerHTML=rows.reverse().join('')||'<li><span class="r">等待第一球</span></li>';
  const F=$('fast'),kp=key.has(S[cur].p);F.hidden=!hl&&!kp;F.className=kp?'k':'';F.textContent=kp?'關鍵打席':'快轉中';
  times();
  $('play').textContent=on?'暫停':'播放';$('gm').textContent=predict?'預測模式:'+pts+' 分':'預測模式';$('gm').setAttribute('aria-pressed',predict);
  if(+$('seek').value!==S[cur].p)$('seek').value=S[cur].p;$('seek').setAttribute('aria-valuetext',inn(p)+' '+nm(p.b));
  lineScore(sc);mark();
}
function scoreAt(i,fin){const p=g.plays[S[i].p],s=[...p.s0];for(let j=paStart[S[i].p];j<=i;j++)if(j<i||fin)for(const x of S[j].n.m||[])if(x.e===4&&!x.o)s[p.t?0:1]++;return s}
function lineScore(sc){
  const p=P(),pi=S[cur].p,R=[[],[]];
  for(let i=0;i<=pi;i++){const q=g.plays[i],s=q.t?0:1,e=i===pi?sc[s]:q.s1[s];R[s][q.i-1]=(R[s][q.i-1]||0)+e-q.s0[s]}
  const cols=Math.max(9,p.i),hd=Array.from({length:cols},(_,i)=>'<th scope="col"'+(p.i===i+1?' class="now"':'')+'>'+(i+1)+'</th>').join('');
  $('line').innerHTML='<thead><tr><th></th>'+hd+'<th scope="col">分</th></tr></thead>'+[0,1].map(s=>'<tr><th scope="row">'+esc(team(s))+'</th>'+Array.from({length:cols},(_,i)=>'<td'+(p.i===i+1?' class="now"':'')+'>'+(R[s][i]??'')+'</td>').join('')+'<td class="tot">'+sc[s]+'</td></tr>').join('');
}
// 勝率圖
let X=null,Y=null;
function chart(){
  const v=$('wp').firstElementChild,W=v.clientWidth,H=v.clientHeight;if(!g||!W)return;const n=g.plays.length,T=22,B=H-26;X=i=>4+(i/(n-1))*(W-8);Y=w=>T+(1-w/100)*(B-T);v.setAttribute('viewBox','0 0 '+W+' '+H);
  let s='',st=0;const shown=predict?S[cur].p:n-1;
  for(let i=1;i<=n;i++)if(i===n||g.plays[i].i!==g.plays[st].i){const a=X(st),b=i===n?W:X(i),q=g.plays[st].i;if(!predict||st<=shown)s+=(q%2?'<rect x="'+a+'" y="'+T+'" width="'+(b-a)+'" height="'+(B-T)+'" fill="var(--tint)"/>':'')+(b-a>14?'<text x="'+(a+b)/2+'" y="'+(H-8)+'" text-anchor="middle">'+q+(b-a>44?' 局':'')+'</text>':'');st=i}
  const d=g.plays.slice(0,shown+(predict?0:1)).map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p.wp??50).toFixed(1)).join('');
  s+='<line x1="0" x2="'+W+'" y1="'+Y(50)+'" y2="'+Y(50)+'" stroke="var(--line)" stroke-dasharray="4 4"/><path d="'+(d||'M0 0')+'" fill="none" stroke="light-dark(#1a44ad,#7fa2ff)" stroke-width="2.5" stroke-linejoin="round"/>'+(hl&&!predict?[...key].map(i=>'<circle cx="'+X(i)+'" cy="'+Y(g.plays[i].wp??50)+'" r="3.5" fill="var(--bg)" stroke="var(--red)" stroke-width="2"/>').join(''):'')+'<text x="4" y="14">'+esc(team(1))+' 100%</text><text x="4" y="'+(B-6)+'">'+esc(team(0))+' 100%</text><g id="mk"><line y1="'+T+'" y2="'+B+'" stroke="var(--red)" stroke-width="2"/><circle r="6" fill="var(--red)" stroke="var(--bg)" stroke-width="2"/></g>';
  v.innerHTML=s;mark()}
function mark(){const k=$('mk');if(!k||!X)return;const i=S[cur].p,q=settled()&&isEnd()?g.plays[i]:g.plays[i-1];k.firstChild.setAttribute('x1',X(i));k.firstChild.setAttribute('x2',X(i));k.lastChild.setAttribute('cx',X(i));k.lastChild.setAttribute('cy',Y(q?.wp??50))}
const ro=new ResizeObserver(()=>{chart();dirty=true});ro.observe($('wp'));ro.observe($('view'));
function times(){const L=len[hl?0:1];for(const b of $('speed').querySelectorAll('button'))b.querySelector('.mn').textContent='約 '+Math.max(1,Math.round(L/60/+b.dataset.v))+' 分';
  $('hlt').textContent=(booth.on?'開著轉播聲音,會比標示的時間久一點。':'')+(g.info?.[0]?'真實比賽打了 '+hm(g.info[0])+(g.info[1]?',現場 '+g.info[1].toLocaleString('en-US')+' 人':'')+'。':'')}
$('mode').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.m==='1';for(const x of $('mode').querySelectorAll('button'))x.setAttribute('aria-pressed',x===b);if(v===hl)return;hl=v;crowd.hush();const go=on;enter(cur);on=go&&$('guess').hidden;chart();uiKey='';dirty=true};
$('speed').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('spd').value=b.dataset.v;for(const x of $('speed').querySelectorAll('button'))x.setAttribute('aria-pressed',x===b);uiKey='';dirty=true};
function lists(){
  const K=g.plays.map((p,i)=>[i,p]).filter(x=>x[1].dw!=null).sort((a,b)=>Math.abs(b[1].dw)-Math.abs(a[1].dw)).slice(0,8);
  $('keys').innerHTML=predict?'':K.map(([i,p])=>'<li><button data-i="'+i+'"><b>'+Math.abs(p.dw).toFixed(0)+'%</b><div>'+esc(describe(p))+'<br><span>'+inn(p)+','+p.o0+' 出局,打完 '+p.s1.join(' 比 ')+'</span></div><span>有利'+esc(team(p.dw>0?1:0))+'</span></button></li>').join('');
  $('keysub').textContent=predict?'預測模式中先不顯示,以免劇透。':'依主隊勝率變動排序,點一下重播。';
  const sum=(k,sg)=>{const o={};for(const p of g.plays)o[p[k]]=(o[p[k]]||0)+p.d*sg;const a=Object.entries(o).sort((x,y)=>y[1]-x[1]),r=a.length>8?[...a.slice(0,5),...a.slice(-3)]:a,M=Math.max(...a.map(x=>Math.abs(x[1])));return predict?'<p class="sub">預測模式中先不顯示。</p>':r.map(([i,v])=>'<div class="bar"><span>'+esc(nm(i))+'</span><b>'+(v>=0?'+':'−')+Math.abs(v).toFixed(2)+'</b><i class="'+(v<0?'n':'')+'" style="width:'+Math.max(2,Math.abs(v)/M*100)+'%"></i></div>').join('')};
  $('reb').innerHTML=sum('b',1);$('rep').innerHTML=sum('p',-1)}
$('keys').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,last=paStart[i]+g.plays[i].ev.length-1;on=true;enter(last);$('view').scrollIntoView({block:'center',behavior:still?'auto':'smooth'})};

// ---------- 畫面 ----------
function draw(){
  const W=cv.clientWidth,H=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!W)return;if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
  c.setTransform(d,0,0,d,0,0);
  const p=P(),n=N(),A=anim,pt=t-A.tc,k=n.k==='a'?1:A.field?ease(clamp((pt-.05)/.55,0,1)):0;
  const cam=camera(k,W,H,look);drawPark(c,cam,park,W,H,mood,last/1000);
  const def=p.t?1:0,off=1-def,uni=i=>{const cap=TEAM[g.teams[i].id]?.[1]||'#1b2f63';return i?{shirt:'#ffffff',shirt2:'#dde4f2',pants:'#f7f9fd',pants2:'#dfe5f1',cap,sock:cap}:{shirt:'#b4bcc9',shirt2:'#98a1b1',pants:'#bcc4d0',pants2:'#a3acba',cap,sock:cap}},D=uni(def),O=uni(off),num=id=>g.pl[id]?.[1];
  const E=[],add=(pos,o)=>E.push([pos,o]);
  for(const q in SPOT){let pos=SPOT[q],pose=q==='2'?'crouch':q==='1'?'stand':'ready',kk=0;
    if(A.play&&pt>=0){const f=A.play.field(q,pt);pos=f.p;if(f.run){pose='run';kk=t}else if(dist(pos,SPOT[q])>3)pose='stand'}
    if(q==='1'&&n.k==='p'&&pt<.5){pose='pitch';kk=clamp((t-(A.t0-.85))/1.15,0,1)}
    const a=q==='2'?clamp(k*2-.4,0,1):1;if(a>0)add(pos,{...D,pose,k:kk,glove:q!=='1'||pose!=='pitch',alpha:a,num:null,flip:q==='1'&&p.ph==='L',z:q==='1'&&dist(pos,SPOT[1])<3?.7:0})}
  const moving=A.play&&pt>=0?A.play.runners:{};
  const bs=A.b[1];for(const b in bs){const id=bs[b],r=moving[id];let pos=BASES[b],pose='stand';if(r){const q=r(pt);if(!q)continue;pose=dist(q,pos)>1&&!BASES.some(z=>dist(z,q)<.5)?'run':'stand';pos=q}else if(+b<3||1)pos=mix(BASES[b],BASES[+b+1]||BASES[0],.09);add(pos,{...O,pose,k:t,flip:pos[0]<0&&pos[1]>64||b==='2'})}
  const br=moving[p.b];let batOn=n.k==='p';
  if(br&&pt>.25){const q=br(pt);batOn=false;if(q)add(q,{...O,pose:BASES.some(z=>dist(z,q)<.5)&&pt>1?'stand':'run',k:t,flip:q[0]<62&&q[1]>70})}
  if(batOn&&!(isEnd()&&pt>1.1&&!n.h)){const l=p.bs==='L',sw=swung(n.c)?clamp((pt+.16)/.26,0,1):0;add([l?3.1:-3.1,.4],{...O,pose:'bat',k:sw,flip:l,num:num(p.b),alpha:lerp(.94,1,k)})}
  E.sort((a,b)=>cam.to([...b[0],0])[2]-cam.to([...a[0],0])[2]);
  const man=e=>drawMan(c,cam,e[0],{...e[1],big:lerp(1,1.75,k)});
  const late=E.filter(e=>e[0][1]<2);for(const e of E)if(!late.includes(e))man(e);
  // 好球帶與本打席進壘點
  if(k<.6){c.globalAlpha=1-k/.6;const zt=n.zt||3.4,zb=n.zb||1.6,z=[[-.83,1.4,zt],[.83,1.4,zt],[.83,1.4,zb],[-.83,1.4,zb]].map(q=>cam.pt(q));
    if(z.every(Boolean)){c.fillStyle='rgba(255,255,255,.12)';c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();z.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fill();c.stroke()}
    for(const e of late)man(e);c.globalAlpha=1-k/.6;
    c.globalAlpha=1}else for(const e of late)man(e);
  // 球
  const dot=(q,min)=>{const s=cam.pt(q);if(!s)return;const r=Math.max(min,s[2]*.14);if(k>.5){const g0=cam.pt([q[0],q[1],0]);c.fillStyle='rgba(0,0,0,.4)';c.beginPath();c.ellipse(g0[0],g0[1],r,r*.5,0,0,7);c.fill()}c.fillStyle='#fff';c.strokeStyle='#c8102e';c.lineWidth=1.2;c.beginPath();c.arc(s[0],s[1],r,0,7);c.fill();c.stroke()};
  const trail=(f,a,b,w)=>{c.lineCap='round';let q0=null;for(let i=0;i<=26;i++){const s=cam.pt(f(lerp(a,b,i/26)));if(s&&q0){c.strokeStyle='rgba(255,226,92,'+(.1+.85*i/26)+')';c.lineWidth=w;c.beginPath();c.moveTo(q0[0],q0[1]);c.lineTo(s[0],s[1]);c.stroke()}q0=s}};
  look=[lerp(look[0],0,.08),lerp(look[1],0,.08),0];
  if(n.k==='p'){
    if(pt<0&&t>=A.t0){const u=(t-A.t0)*.5;trail(A.q.at,0,u,4);dot(A.q.at(u),3)}
    else if(pt>=0&&!n.h){if(k<.5&&/^[FLRT]$/.test(n.c)&&pt<.7){const s=n.px>0?1:-1,f=u=>[(n.px||0)+s*u*50,1-u*22,(n.pz||2)+u*55-u*u*20];dot(f(pt),3)}else if(k<.5){trail(A.q.at,0,A.q.T,3)}}}
  if(A.play&&A.play.ball&&pt>=0){const f=A.play.ball,end=Math.min(pt,A.play.tf);if(n.h)trail(f,0,end,3);const q=f(pt);dot(q,3.4);if(k>.3)look=[lerp(look[0],q[0],.12),lerp(look[1],q[1]-140,.06),0]}
}
function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;
  if(!g&&dirty){dirty=false;if(document.body.classList.contains('nogame'))empty()}
  if(g&&(on||dirty)){crowd.mix(on,booth.busy);mood*=Math.exp(-dt/3.5);if(on){t+=dt*+$('spd').value*rate(cur,anim,t);crowdTick();voiceTick();if(t>=anim.dur&&booth.busy&&held<(slow(cur)?14:5)/Math.max(1,+$('spd').value/1.5)){held+=dt;t=anim.dur}else if(t>=anim.dur){let j=cur+1;while(j<S.length&&!shown(j))j++;if(j<S.length)enter(j,0,true);else{t=anim.dur;on=false}}}dirty=false;draw();ui()}
  requestAnimationFrame(frame)}

// ---------- 操作 ----------
const go=(i,end)=>{enter(i);if(!on&&end){t=anim.end}uiKey='';dirty=true};
const toggle=()=>{crowd.unlock();if(!$('guess').hidden)return;if(!on&&cur===S.length-1&&t>=anim.dur)enter(0);on=!on;if(!on)booth.stop();uiKey='';dirty=true};
$('play').onclick=toggle;$('p1').onclick=()=>go(cur+1);$('p0').onclick=()=>go(t>anim.t0+.4&&cur>=0?cur:cur-1);
$('pa1').onclick=()=>go(paStart[Math.min(g.plays.length-1,S[cur].p+1)]);$('pa0').onclick=()=>go(paStart[Math.max(0,S[cur].p-(cur===paStart[S[cur].p]?1:0))]);
$('seek').oninput=e=>go(paStart[+e.target.value]);
$('gm').onclick=()=>{predict=!predict;if(predict&&slow(cur)&&cur===paStart[S[cur].p]&&!done[S[cur].p])askGuess();else if(!predict)$('guess').hidden=true;chart();lists();uiKey='';dirty=true};
addEventListener('keydown',e=>{if(!g||/SELECT|INPUT/.test(e.target.tagName))return;const f={ArrowRight:'p1',ArrowLeft:'p0',ArrowDown:'pa1',ArrowUp:'pa0'}[e.key];if(f){e.preventDefault();$(f).click()}else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}});
let loading=0,years=[],yr=null;
const clearGame=()=>{loading++;crowd.hush();mood=0;on=false;booth.stop();g=null;S=[];paStart=[];anim=null;park=null;key=new Set();done={};won={};pts=0;X=null;predict=false;$('guess').hidden=true;
  for(const i of ['match','nums','log','line','bug','ban','tag','keys','reb','rep','cap','now'])$(i).innerHTML='';$('wp').firstElementChild.innerHTML='';document.body.classList.add('nogame');dirty=true};
function notice(text,btns=[]){const L=$('load');L.hidden=!text;L.textContent='';if(!text)return;const d=document.createElement('div'),p=document.createElement('p');p.textContent=text;d.append(p);for(const [t,f] of btns){const b=document.createElement('button');b.textContent=t;b.onclick=f;d.append(b)}L.append(d)}
function empty(){const W=cv.clientWidth,H=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!W)return;cv.width=Math.round(W*d);cv.height=Math.round(H*d);c.setTransform(d,0,0,d,0,0);drawPark(c,camera(1,W,H),stadium(DIM),W,H)}
const DIM=[330,375,400,375,330];
function picks(){const Y=years.find(x=>x.y===yr);$('yr').value=yr;
  $('games').innerHTML=Y?Y.g.map(([n,d,a,h,p])=>'<button data-n="'+n+'"><b>第 '+n+' 戰</b><span>'+d.slice(5).replace('-','/')+' '+esc(TEAM[a]?.[0]||a)+'在'+esc(TEAM[h]?.[0]||h)+'主場'+(p?'':'(無逐球紀錄)')+'</span></button>').join(''):''}
async function load(y,n){
  clearGame();const mine=loading;$('picker').hidden=true;notice('正在下載 '+y+' 年的紀錄');let a;
  try{const r=await fetch('data/'+y+'.json',{cache:'no-store'});if(!r.ok)throw 0;a=(await r.json())[n-1];if(!a)throw 0}
  catch(e){if(mine===loading){$('picker').hidden=false;notice('下載失敗。請檢查網路後再試一次。',[['重試',()=>load(y,n)]])}return}
  if(mine!==loading)return;
  g=a;g.dim=DIM;g.info=years.find(x=>x.y===y)?.g[n-1]?.slice(5);park=stadium(DIM);document.body.classList.remove('nogame');
  g.plays.forEach((p,i)=>{paStart.push(S.length);p.ev.forEach((v,j)=>{sketch(p,v,i*31+j+1);S.push({p:i,n:v,last:j===p.ev.length-1})})});
  pickKeys();lengths();$('seek').max=g.plays.length-1;$('wpt').textContent=team(1)+'勝率走勢';$('load').hidden=true;$('now').textContent=g.label;$('nopitch').hidden=!!g.pitches;
  enter(0);on=!still;chart();lists();uiKey='';$('play').focus({preventScroll:true})}
$('yr').onchange=e=>{yr=+e.target.value;picks()};
$('games').onclick=e=>{const b=e.target.closest('button');if(b){crowd.unlock();load(yr,b.dataset.n)}};
const leave=m=>{clearGame();$('picker').hidden=false;notice(m||'選一場冠軍戰,從第一個打席開始重播。')};
$('quit').onclick=()=>{leave('這場的資料已清除。可以再選一場。');$('yr').focus()};
// 離開或切到別頁時清掉;按「上一頁」回來會看到選單
addEventListener('pagehide',()=>{if(g)leave()});
(async()=>{requestAnimationFrame(frame);document.body.classList.add('nogame');dirty=true;
  try{const r=await fetch('data/index.json',{cache:'no-store'});if(!r.ok)throw 0;years=await r.json()}catch(e){notice('場次清單下載失敗,請重新整理。');return}
  $('yr').innerHTML=years.map(x=>'<option value="'+x.y+'">'+x.y+' 年'+(x.g[0]?' '+esc(TEAM[x.g[0][2]]?.[0]||x.g[0][2])+'對'+esc(TEAM[x.g[0][3]]?.[0]||x.g[0][3]):'')+'</option>').join('');yr=years[0].y;picks();leave()})();
window.replay={goto:(pi,j=0,time=0)=>{on=false;enter(paStart[pi]+j);t=time;uiKey='';dirty=true},get g(){return g},get S(){return S},get anim(){return anim},get len(){return len},get key(){return key},booth,crowd,get mood(){return mood},get t(){return t},lines:()=>g.plays.map((p,i)=>[V.intro(p,i,g),V.stakes(p,p.re0),V.result(p,i),V.analyse(p,i,g),p.o1===3?V.halfEnd(p):''])};
}
