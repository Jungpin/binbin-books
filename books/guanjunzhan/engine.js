// 球場 3D 投影、球路與打擊飛行、野手與跑者動作。單位:英尺;x 向右、y 向中外野、z 向上。
const BASES=[[0,0],[63.6,63.6],[0,127.3],[-63.6,63.6],[0,0]];
const SPOT={1:[0,59],2:[0,-4.5],3:[66,92],4:[38,142],5:[-68,92],6:[-38,142],7:[-138,258],8:[0,318],9:[138,258]};
const COVER={3:1,4:2,6:2,5:3,2:4};
const lerp=(a,b,k)=>a+(b-a)*k, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), ease=k=>k*k*(3-2*k);
const mix=(p,q,k)=>[lerp(p[0],q[0],k),lerp(p[1],q[1],k)];
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);

function wallAt(dim,ang){            // 依球場官方尺寸內插全壘打牆距離
  const k=clamp((ang/(Math.PI/4)+1)*2,0,4),i=Math.min(3,Math.floor(k));
  return lerp(dim[i],dim[i+1],ease(k-i));
}
// ---------- 球路:示意,沒有實測資料 ----------
function pitchPath(n){
  let q=n.q;
  if(!q){const x=n.px??0,z=n.pz??2.5,v=(n.v||88)*1.467;q=[-1.5,50,5.8,(x+1.5)/(48/v),-v,(z-5.8)/(48/v)+16*(48/v),0,0,-32]}
  const at=t=>[q[0]+q[3]*t+q[6]*t*t/2,q[1]+q[4]*t+q[7]*t*t/2,q[2]+q[5]*t+q[8]*t*t/2];
  const hit=y=>{const a=q[7]/2,b=q[4],c=q[1]-y;if(Math.abs(a)<1e-6)return -c/b;return (-b-Math.sqrt(Math.max(0,b*b-4*a*c)))/(2*a)};
  const t0=hit(54.5),t1=hit(17/12);
  return {T:t1-t0,at:t=>at(t0+t)};
}
// ---------- 擊球:示意,由紀錄的擊球類型與落點區域推出 ----------
function flight(ev,la,D){
  const v0=ev*1.467,a=la*Math.PI/180;
  const sim=k=>{let r=0,z=3,vr=v0*Math.cos(a),vz=v0*Math.sin(a);const p=[[0,3]],h=.02;
    for(let i=0;i<600;i++){const v=Math.hypot(vr,vz),L=la>5?.35*k*v:0;
      const ar=-k*v*vr-L*vz,az=-32.2-k*v*vz+L*vr;vr+=ar*h;vz+=az*h;r+=vr*h;z+=vz*h;p.push([r,Math.max(0,z)]);if(z<=0)break}
    return p};
  let lo=0,hi=.02;for(let i=0;i<22;i++){const m=(lo+hi)/2;sim(m).at(-1)[0]>D?lo=m:hi=m}
  const p=sim((lo+hi)/2),s=D/Math.max(1,p.at(-1)[0]);
  return {T:(p.length-1)*.02,at:t=>{const i=clamp(t/.02,0,p.length-1),j=Math.min(p.length-1,Math.ceil(i)),b=p[Math.floor(i)],c=p[j],f=i%1;return [lerp(b[0],c[0],f)*s,lerp(b[1],c[1],f)]}};
}
function basePath(s,e){const out=[BASES[s]];for(let b=s+1;b<=e;b++)out.push(BASES[b]);return out}
function along(pts,k){const n=pts.length-1;if(n<1)return pts[0];const u=clamp(k,0,1)*n,i=Math.min(n-1,Math.floor(u));return mix(pts[i],pts[i+1],u-i)}

// 依紀錄(類型、落點區域)補上示意用的方向、距離、仰角;同一球每次重播都一樣
const ZA={7:-27,78:-14,8:0,89:14,9:27,5:-36,56:-26,6:-15,46:0,4:15,34:25,3:36,1:0,13:22,15:-22,2:0,23:32,25:-32};
function sketch(p,n,seed){
  let s=seed*7919%2147483647||1;const rnd=()=>(s=s*16807%2147483647)/2147483647;rnd();
  if(n.k==='p'&&n.px==null){const b=/[BIPVH]/.test(n.c),a=rnd()*6.283;n.px=b?Math.cos(a)*1.45:(rnd()-.5)*1.1;n.pz=b?2.5+Math.sin(a)*1.6:2+rnd()*1.1;if(n.c==='H')n.px=(p.bs==='L'?1:-1)*2.2}
  const h=n.h;if(!h||h.a!=null)return;
  const m=/^(\d+)(.*)$/.exec(h.z)||[0,h.l,''],q=m[2],foul=/F/.test(q)||h.foul,hit=/^(single|double|triple)$/.test(p.e);
  let z=m[1],a=ZA[z]??ZA[z[0]]??0,out=/[789]/.test(z),r=out?285:+z===2||z==='23'||z==='25'?28:z[0]==='1'?52:125;
  if(/S/.test(q))r*=.78;if(/XD/.test(q))r=out?365:r*1.2;else if(/D/.test(q))r=out?330:r*1.12;
  if(/L/.test(q))a=a<0?-41:41;if(/M/.test(q))a*=.35;
  if(foul){a={2:175,25:-110,23:110,5:-62,3:62,7:-49,9:49}[z]??(a<0?-55:55);if(z==='2')r=38}
  if(hit&&!out&&/[789]/.test(h.l))r=235;
  if(p.e==='double'&&out&&r<300)r=300;if(p.e==='triple')r=Math.max(r,350);
  h.a=a+(foul||/L/.test(q)?0:(rnd()-.5)*8);h.r=r*(1+(rnd()-.5)*.06);
  const T=h.t;h.la=T==='popup'?66:T==='fly_ball'?36:T==='line_drive'?14:-4;h.ev=T==='popup'?74:T==='fly_ball'?94:T==='line_drive'?97:T==='bunt_grounder'?34:86;
  if(p.e==='home_run')h.d=0;else if(T!=='ground_ball'&&T!=='bunt_grounder')h.d=hit?h.r*.86:h.r;
  h.far=out&&r>=330}
// 建立一個場上動作。t=0 是擊球(或跑者起跑)的瞬間。
function buildPlay(n,play,before,dim){
  const mv=n.m||[],bat=mv.find(m=>m.id===play.b),h=n.h,ev={};
  const hr=!!h&&play.e==='home_run',fx={},outs=mv.filter(m=>m.o);
  let ball=null,tf=.4,F=SPOT[2],who='2',caught=false,end=0;
  if(h){
    let ang,R;
    if(h.a!=null){ang=h.a*Math.PI/180;R=h.r}
    else{const p=SPOT[h.l]||SPOT[8];ang=Math.atan2(p[0],p[1]);R=dist(p,[0,0])}
    const W=wallAt(dim,clamp(ang,-.78,.78)),pt=r=>[Math.sin(ang)*r,Math.cos(ang)*r];
    const ground=/ground/.test(h.t||'')||(h.la??0)<8;
    who=String((mv.flatMap(m=>m.c).find(c=>c[0]==='f')||mv.flatMap(m=>m.c)[0]||[0,h.l||'8'])[1]);
    caught=!!bat&&!!bat.o&&!ground&&!bat.c.some(c=>c[0]==='a')&&bat.c.some(c=>c[0]==='p');
    if(hr){
      const D=W+26,f=flight(h.ev||103,h.la||28,D);let te=f.T;
      for(let t=0;t<f.T;t+=.02){const q=f.at(t);if(q[0]>W+14&&q[1]<12+(q[0]-W)*.42){te=t;break}}
      ball=t=>{const q=f.at(Math.min(t,te));return [...pt(q[0]),q[1]]};tf=te;F=pt(W-7);who=null;
    }else if(ground){
      R=clamp(R,8,W-4);const v=Math.max(35,(h.ev||80)*1.467*.66);tf=clamp(R/v,.35,6);
      ball=t=>{const k=clamp(t/tf,0,1),e=1-Math.pow(1-k,1.35);return [...pt(R*e),.3+Math.abs(Math.sin(e*Math.PI*Math.max(2,R/28)))*2.6*(1-e)]};F=pt(R);
    }else{
      let D=clamp(h.d||R,12,W-3);if(caught&&Math.abs(R-D)>60&&h.d==null)D=R;
      const f=flight(h.ev||85,clamp(h.la??20,8,80),D);
      if(caught){tf=f.T;F=pt(D);ball=t=>{const q=f.at(Math.min(t,tf-.12));return [...pt(q[0]),Math.max(q[1],3)]}}
      else{const R2=clamp(Math.max(R,D+14),D,W-3),tr=(R2-D)/48+.35;tf=f.T+tr;F=pt(R2);
        ball=t=>{if(t<f.T){const q=f.at(t);return [...pt(q[0]),q[1]]}const k=clamp((t-f.T)/tr,0,1);return [...pt(lerp(D,R2,1-(1-k)**1.6)),Math.abs(Math.sin(k*Math.PI*2.5))*5*(1-k)+.2]}}
    }
  }
  // 守備站位與補位
  const infield=dist(F,[0,60])<115,tr={};
  for(const p in SPOT){
    const a=SPOT[p];let b=a,T=2.2;
    if(p===who){b=F;T=tf}
    else if(h&&!hr){const c=COVER[p];
      if(c&&p!=='4'&&p!=='6')b=BASES[c];
      else if(p==='4'||p==='6'){const right=F[0]>0;b=(right?p==='6':p==='4')||who==='4'||who==='6'?BASES[2]:mix(a,F,.25)}
      else if(+p>=7)b=mix(a,F,infield?.08:.22);
      else if(p==='1')b=who==='3'?BASES[1]:mix(a,F,.12);
      if(p==='3'&&who==='1')b=BASES[1];
    }else if(!h&&mv.length){const c=COVER[p];if(c&&c<4&&mv.some(m=>m.e===c)&&p!=='4')b=BASES[c]}
    tr[p]=[{t:0,p:a},{t:Math.max(.3,T),p:b}];
  }
  // 傳球:依官方助殺、刺殺紀錄排出順序
  const segs=[];let cur=F,tt=tf,hold=who;
  const throwTo=(q,p)=>{const a=cur,s=tt+.55,d=dist(a,p)/112;segs.push({s,e:s+d,a,b:p});cur=p;tt=s+d;hold=q;
    const L=tr[q];if(L){const l=L.at(-1);if(dist(l.p,p)>1)tr[q]=[...L.filter(x=>x.t<tt-.1),{t:tt,p}]}};
  if(!hr&&(h||outs.some(m=>m.c.some(c=>c[0]==='a')))){
    const order=[...outs].sort((a,b)=>(caught?(b===bat)-(a===bat):(a===bat)-(b===bat)));
    for(const m of order){
      const ch=m.c.filter(c=>c[0]!=='f').map(c=>c[1]);
      if(m===bat&&caught){ev[m.id]=tf;continue}
      ch.forEach((q,i)=>{const last=i===ch.length-1,home=BASES[m.e||m.s+1];
        if(q===hold){if(last){const d=dist(cur,home);if(d>3){const s=tt,e=tt+d/21;segs.push({s,e,a:cur,b:home,carry:1});tr[q].push({t:e,p:home});cur=home;tt=e}}}
        else throwTo(q,last?home:mix(tr[q]?.at(-1).p||cur,cur,.05))});
      ev[m.id]=tt;
    }
    if(!outs.length&&h){const q=['4','6'].includes(who)?'3':(F[0]>0?'6':'4');throwTo(q,q==='3'?BASES[1]:BASES[2])}
    else if(caught&&outs.length===1&&dist(F,[0,0])>170)throwTo(F[0]>0?'4':'6',mix(F,BASES[2],.8));
  }
  const ballAt=!h&&!segs.length?null:t=>{
    if(h&&(t<=tf||hr))return ball(t);
    let p=[...F,caught?4:3];
    for(const s of segs){if(t>=s.e)p=[...s.b,4];else if(t>=s.s){const k=(t-s.s)/(s.e-s.s);return [...mix(s.a,s.b,k),s.carry?4:4.5+Math.sin(k*Math.PI)*dist(s.a,s.b)*.05]}else break}
    return p};
  // 跑者
  const runners={};
  for(const m of mv){
    if(m===bat&&m.o&&!h)continue;                     // 三振的打者不跑壘
    if(m.o){
      const to=ev[m.id]??1.8;
      if(m===bat&&caught){runners[m.id]=t=>t>to+.5?null:along(basePath(0,1),clamp((t-.3)/4.4,0,.92));end=Math.max(end,to+.6);continue}
      const p=basePath(m.s,Math.max(m.e||m.s+1,m.s)),st=caught?tf:0;
      runners[m.id]=t=>t>to+.75?null:along(p,p.length<2?0:clamp((t-st)/Math.max(.6,to+.15-st),0,1)*.985);end=Math.max(end,to+.9);
    }else{
      const nb=Math.max(0,m.e-m.s),walk=!h&&/walk|hit_by_pitch/.test(play.e)&&m===bat;
      const T=hr?nb*2.1+.4:walk?3:nb*3.55+(m.s===0?.75:.2),st=caught?tf+.1:(m.s===0?.25:0),p=basePath(m.s,m.e);
      runners[m.id]=t=>m.e===4&&t>st+T+.4?null:along(p,(t-st)/T);if(nb)end=Math.max(end,st+T);
    }
  }
  const track=(L,t)=>{for(let i=1;i<L.length;i++)if(t<L[i].t){const a=L[i-1],b=L[i];return {p:mix(a.p,b.p,clamp((t-a.t)/(b.t-a.t),0,1)),run:dist(a.p,b.p)>4}}return {p:L.at(-1).p,run:false}};
  return {ball:ballAt,runners,field:(p,t)=>track(tr[p],t),dur:Math.max(end,tt,hr?tf+1:0)+1.1,hr,F,tf,moving:!!h||mv.some(m=>m!==bat||(m.e&&!m.o))};
}

// ---------- 繪圖 ----------
const CAM={pitch:{p:[.6,-11,6.2],l:[0,40,-2],f:(w,h)=>1.5*Math.min(h,w*.95)},field:{p:[0,-150,132],l:[0,165,0],f:(w,h)=>Math.min(.84*w,1.25*h)}};
function camera(k,w,h,look){
  const A=CAM.pitch,B=CAM.field,p=A.p.map((v,i)=>lerp(v,B.p[i],k)),l=A.l.map((v,i)=>lerp(v,B.l[i]+(look?look[i]*.12:0),k)),f=lerp(A.f(w,h),B.f(w,h),k);
  let fx=l[0]-p[0],fy=l[1]-p[1],fz=l[2]-p[2];const L=Math.hypot(fx,fy,fz);fx/=L;fy/=L;fz/=L;
  const n=Math.hypot(fx,fy),rx=fy/n,ry=-fx/n,ux=-ry*0+ -fz*fx/n,uy=-fz*fy/n,uz=n;
  const to=q=>{const a=q[0]-p[0],b=q[1]-p[1],c=(q[2]||0)-p[2];return [a*rx+b*ry,a*ux+b*uy+c*uz,a*fx+b*fy+c*fz]};
  const pr=c=>[w/2+c[0]/c[2]*f,h/2-c[1]/c[2]*f];
  return {to,f,pt:q=>{const c=to(q);return c[2]<.5?null:[...pr(c),f/c[2],c[2]]},
    poly:Q=>{const c=Q.map(to),o=[];for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length],N=1;if(a[2]>=N)o.push(a);if((a[2]>=N)!==(b[2]>=N)){const s=(N-a[2])/(b[2]-a[2]);o.push(a.map((v,j)=>lerp(v,b[j],s)))}}return o.map(pr)}};
}
const circle=(x,y,r,z=0,n=28)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*6.2832)*r,y+Math.sin(i/n*6.2832)*r,z]);
function stadium(dim){
  const out=[];for(let i=0;i<=24;i++){const a=(-45+i*3.75)*Math.PI/180,r=wallAt(dim,a);out.push([Math.sin(a)*r,Math.cos(a)*r])}
  const l=out[0],r=out[24];
  const B=[[-52,-34],[-78,-2],[-150,95],[l[0]-22,l[1]-12],...out,[r[0]+22,r[1]-12],[150,95],[78,-2],[52,-34]];
  const O=B.map(p=>{const d=Math.hypot(p[0],p[1]-60)||1;return [p[0]/d,(p[1]-60)/d]}),up=(d,z)=>B.map((p,i)=>[p[0]+O[i][0]*d,p[1]+O[i][1]*d,z]);
  let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const crowd=[];for(let i=0;i<1500;i++){const k=rnd()*(B.length-1),j=Math.floor(k),u=k-j,t=rnd()<.55,v=Math.floor(rnd()*9)/9,d=t?lerp(6,80,v):lerp(95,165,v),z=t?lerp(13,42,v):lerp(62,108,v);
    const o=[lerp(O[j][0],O[j+1][0],u),lerp(O[j][1],O[j+1][1],u)],b=mix(B[j],B[j+1],u);crowd.push([b[0]+o[0]*d,b[1]+o[1]*d,z,rnd()*6|0])}
  const dirt=[[0,-9]];for(let i=0;i<=40;i++){const a=(-30+i*6)*Math.PI/180,x=Math.cos(a)*95,y=60.5+Math.sin(a)*95;if(y>=Math.abs(x)-9)dirt.push([x,y])}
  return {out,B,crowd,dirt,w0:up(0,0),w1:up(0,11),a0:up(4,12),a1:up(84,44),b0:up(90,60),b1:up(170,110),c1:up(176,122),pole:[l,r]};
}
const CROWD=['#f3f6ff','#7ea2f0','#e0413a','#c9d6f7','#3d63c9','#f0c9a8'];
function drawPark(c,cam,S,w,h,mood=0,clock=0){
  const g=c.createLinearGradient(0,0,0,h*.6);g.addColorStop(0,'#0a1638');g.addColorStop(1,'#2c4da0');c.fillStyle=g;c.fillRect(0,0,w,h);
  const fill=(Q,col)=>{const p=cam.poly(Q);if(p.length<3)return;c.fillStyle=col;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fill()};
  const strip=(a,b,x,y)=>{for(let i=0;i<a.length-1;i++)fill([a[i],a[i+1],b[i+1],b[i]],i%2?x:y)};
  strip(S.b1,S.c1,'#8fa9e6','#a7bdf0');strip(S.b0,S.b1,'#1c3a86','#1a367e');strip(S.a1,S.b0,'#0e2258','#10265f');strip(S.a0,S.a1,'#24489c','#224494');
  for(const q of S.crowd){const p=cam.pt(mood>.04?[q[0],q[1],q[2]+Math.max(0,Math.sin(clock*9+q[0]*7+q[1]*3))*mood*5]:q);if(!p||p[0]<0||p[0]>w||p[1]<0)continue;c.fillStyle=CROWD[q[3]];const s=clamp(p[2]*1.7,1.1,5);c.fillRect(p[0],p[1]-s,s,s)}
  const G=cam.poly(S.w0);c.save();c.beginPath();G.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fillStyle='#3c8b45';c.fill();c.clip();
  for(let y=-40;y<440;y+=44)fill([[-330,y],[330,y],[330,y+22],[-330,y+22]],'#46994e');
  // 警戒區
  for(let i=0;i<S.out.length-1;i++){const a=S.out[i],b=S.out[i+1],k=.955;fill([a,b,b.map(v=>v*k),a.map(v=>v*k)],'#a9683f')}
  c.restore();
  strip(S.w0,S.w1,'#17408f','#153a84');
  fill(S.dirt,'#b8754b');fill([[0,5],[58.5,63.6],[0,122],[-58.5,63.6]],'#449750');
  for(const b of BASES.slice(0,4))fill(circle(b[0],b[1]+(b===BASES[0]?0:0),13),'#b8754b');
  fill(circle(0,60.5,9),'#b8754b');fill(circle(0,60.5,6,.6),'#c98a5e');fill([[-1,60.2,.8],[1,60.2,.8],[1,60.7,.8],[-1,60.7,.8]],'#fff');
  const line=(a,b,W=.35)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),x=-dy/L*W/2,y=dx/L*W/2;fill([[a[0]+x,a[1]+y],[b[0]+x,b[1]+y],[b[0]-x,b[1]-y],[a[0]-x,a[1]-y]],'#f7f8f4')};
  line([1.6,1.6],S.pole[1],.7);line([-1.6,1.6],S.pole[0],.7);
  for(const s of[-1,1]){const x=s*1.2,X=s*5.2;line([x,-2.3],[x,3.7],.25);line([X,-2.3],[X,3.7],.25);line([x,3.7],[X,3.7],.25);line([x,-2.3],[X,-2.3],.25)}
  fill([[-.71,1.42],[.71,1.42],[.71,.71],[0,0],[-.71,.71]],'#fff');
  for(const i of[1,2,3]){const b=BASES[i],o=i===2?0:0;fill([[b[0]+o,b[1]-1.3,.3],[b[0]+1.3,b[1],.3],[b[0],b[1]+1.3,.3],[b[0]-1.3,b[1],.3]],'#fff')}
  for(const p of S.pole){const a=cam.pt([...p,0]),b=cam.pt([...p,48]);if(a&&b){c.strokeStyle='#ffd23f';c.lineWidth=Math.max(1.5,a[2]*.7);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}}
}
// 球員小人。o: shirt, pants, cap, pose, k(動作進度), flip, num
function drawMan(c,cam,pos,o){
  const g=cam.pt([pos[0],pos[1],o.z||0]);if(!g)return;const s=Math.max(g[2],2.15)*(o.big||1);
  c.save();c.globalAlpha=o.alpha??1;c.translate(g[0],g[1]);
  c.fillStyle='rgba(8,24,20,.32)';c.beginPath();c.ellipse(s*.5,0,s*1.5,s*.42,0,0,7);c.fill();
  c.scale(o.flip?-s:s,s);c.lineCap=c.lineJoin='round';
  let hip=[0,-2.9],neck=[0,-4.95],F1=[-.65,0],F2=[.65,0],K1=[-.6,-1.5],K2=[.6,-1.5],H1=[-1,-3],H2=[1,-3],E1=[-1,-4],E2=[1,-4],bat=null;const k=o.k||0;
  if(o.pose==='ready'){hip=[0,-2.35];neck=[0,-4.2];F1=[-1.05,0];F2=[1.05,0];K1=[-1,-1.35];K2=[1,-1.35];H1=[-.75,-1.9];H2=[.75,-1.9];E1=[-1.2,-3];E2=[1.2,-3]}
  if(o.pose==='crouch'){hip=[0,-1.3];neck=[0,-3.1];F1=[-.9,0];F2=[.9,0];K1=[-1.35,-1.4];K2=[1.35,-1.4];H1=[-.3,-2.1];H2=[.9,-1.6];E1=[-1,-2.2];E2=[1.1,-2.2]}
  if(o.pose==='run'){const a=Math.sin(k*11),b=-a;F1=[a*1.35,Math.min(0,-.5+a*.5)];F2=[b*1.35,Math.min(0,-.5+b*.5)];K1=[a*.75+.25,-1.6];K2=[b*.75+.25,-1.6];neck=[.35,-4.9];H1=[b*1.1+.4,-3.7];H2=[a*1.1+.4,-3.7];E1=[b*.7,-3.6];E2=[a*.7,-3.6]}
  if(o.pose==='pitch'){const u=clamp(k/.45,0,1),v=clamp((k-.45)/.35,0,1),w=clamp((k-.72)/.28,0,1);
    F2=[lerp(.65,.3,u)+v*.9,-2*Math.sin(u*Math.PI/2)*(1-v)];K2=[.7+v*.2,-1.5-1.5*u*(1-v)];neck=[v*.3,-4.95+v*.7];hip=[0,-2.9+v*.6];
    H1=w>0?[lerp(-1.6,.9,w),lerp(-6.3,-2.2,w)]:[lerp(-.2,-1.6,v),lerp(-4,-6.3,v)];E1=[lerp(-.9,-1.2,v),lerp(-3.6,-5,v)-w*-1];H2=[lerp(.2,.9,v),-4];E2=[.9,-3.6]}
  if(o.pose==='bat'){F1=[-1,0];F2=[1.05,0];K1=[-.8,-1.4];K2=[.85,-1.4];hip=[0,-2.7];neck=[-.05,-4.75];
    const a=lerp(-2.05,.35,ease(k));H1=[lerp(-.75,.95,k),lerp(-4.5,-3.4,k)];H2=[H1[0]+.15,H1[1]-.15];E1=[-1+k*1.2,-3.9];E2=[.75,-3.9];bat=[H1,[H1[0]+Math.cos(a)*2.75,H1[1]+Math.sin(a)*2.75]]}
  const L=(p,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()};
  const h1=[hip[0]-.28,hip[1]],h2=[hip[0]+.28,hip[1]],s1=[neck[0]-.62,neck[1]+.25],s2=[neck[0]+.62,neck[1]+.25];
  L([h1,K1,F1],.66,o.pants2);L([h2,K2,F2],.66,o.pants);L([mix(K1,F1,.55),F1],.5,o.sock);L([mix(K2,F2,.55),F2],.5,o.sock);
  L([[F1[0]-.05,F1[1]-.08],[F1[0]+.3,F1[1]-.08]],.34,'#15171c');L([[F2[0]-.05,F2[1]-.08],[F2[0]+.3,F2[1]-.08]],.34,'#15171c');
  L([s1,E1],.52,o.shirt2);L([E1,H1],.34,'#d9a079');
  c.fillStyle=o.shirt;c.beginPath();c.moveTo(s1[0]-.2,s1[1]);c.quadraticCurveTo(neck[0],neck[1]-.25,s2[0]+.2,s2[1]);c.lineTo(h2[0]+.3,h2[1]);c.lineTo(h1[0]-.3,h1[1]);c.closePath();c.fill();
  c.fillStyle='rgba(20,35,80,.13)';c.beginPath();c.moveTo(s1[0]-.2,s1[1]);c.lineTo(neck[0]-.1,neck[1]);c.lineTo(hip[0]-.1,hip[1]);c.lineTo(h1[0]-.3,h1[1]);c.closePath();c.fill();
  L([[h1[0]-.2,hip[1]],[h2[0]+.2,hip[1]]],.22,o.cap);
  if(o.num&&s>14){c.save();if(o.flip)c.scale(-1,1);c.fillStyle=o.cap;c.font='800 1.15px "Barlow Condensed",sans-serif';c.textAlign='center';c.fillText(o.num,(neck[0]+hip[0])/2*(o.flip?-1:1),(neck[1]+hip[1])/2+.45);c.restore()}
  if(bat){L(bat,.17,'#c08a4e');L([mix(bat[0],bat[1],.45),bat[1]],.27,'#d6a263')}
  L([s2,E2],.52,o.shirt);L([E2,H2],.34,'#e4ae88');
  if(o.glove){c.fillStyle='#8a4a22';c.beginPath();c.arc(H2[0],H2[1],.42,0,7);c.fill()}
  c.fillStyle='#e4ae88';c.beginPath();c.arc(neck[0],neck[1]-.5,.5,0,7);c.fill();
  c.fillStyle=o.cap;c.beginPath();c.arc(neck[0],neck[1]-.6,.54,Math.PI,0);c.lineTo(neck[0]+.95,neck[1]-.55);c.lineTo(neck[0]-.54,neck[1]-.5);c.fill();
  c.restore();
}
// 得分期望值表:鍵為壘包位元(1=一壘、2=二壘、4=三壘),值為 0、1、2 出局
const RE=[[0.497,0.265,0.104],[0.876,0.512,0.219],[1.155,0.65,0.32],[1.602,0.933,0.451],[1.299,0.905,0.325],[1.837,1.206,0.444],[1.965,1.398,0.548],[2.496,1.579,0.719]];
