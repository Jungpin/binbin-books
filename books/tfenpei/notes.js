// 筆記本：筆記只存在讀者自己的瀏覽器
{
const KEY='t-notes',VER='初稿 2026-12-31',KINDS=['筆記','看不懂','可能有錯','建議修改'];
let mem={name:'',n:{}},ok=true;
const load=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&v.n)mem=v}catch{}return mem};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));ok=true}catch{ok=false}count()};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const day=()=>{const d=new Date(),z=v=>String(v).padStart(2,'0');return`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};
const count=()=>{const k=Object.keys(mem.n).length;document.querySelectorAll('.nbc').forEach(e=>e.textContent=k?`（${k}）`:'')};
const page=document.body.dataset.p,where=document.body.dataset.w;
load();
/* 內文頁：每一節、定理、步驟旁的按鈕 */
if(page&&page!='notes'&&page!='index'){let sec='';const seen={};
document.querySelectorAll('main h2,main .thm>b:first-child,main .st>h3').forEach((h,o)=>{
  let s=h.textContent.trim();if(h.tagName=='H2')sec=s;else if(h.tagName=='H3')s=sec+'／'+s;
  seen[s]=(seen[s]||0)+1;if(seen[s]>1)s+='（'+seen[s]+'）';
  const key=page+'|'+s,box=el('div','nbx'),b=el('button','nb');b.type='button';box.id='n'+o;box.append(b);let form;
  const label=()=>{const v=mem.n[key];b.textContent=form?'收起筆記':v?'看我的筆記':'寫筆記';b.classList.toggle('has',!!v);b.setAttribute('aria-expanded',!!form);b.setAttribute('aria-label',b.textContent+'：'+s)};
  const open=()=>{load();const v=mem.n[key]||{};form=el('div','nf');const sel=el('select'),ta=el('textarea'),st=el('p','note');sel.setAttribute('aria-label','筆記的種類');ta.setAttribute('aria-label','筆記：'+s);st.setAttribute('role','status');
    KINDS.forEach(k=>sel.append(new Option(k,k)));sel.value=v.k||KINDS[0];ta.value=v.t||'';ta.placeholder='寫在這裡，會自動儲存。指出錯誤時，請抄下那一句或那一條公式的開頭。';
    st.textContent='只存在這個瀏覽器裡，別人看不到。';
    const put=()=>{load();if(ta.value.trim())mem.n[key]={p:page,o,w:where,s,k:sel.value,t:ta.value,d:day()};else delete mem.n[key];save();st.textContent=!ok?'這個瀏覽器不允許儲存。離開前請先複製您寫的內容。':ta.value.trim()?'已儲存在這個瀏覽器裡。寫完後到「我的筆記本」匯出。':'筆記是空的，沒有儲存。'};
    ta.oninput=put;sel.onchange=()=>ta.value.trim()&&put();form.append(sel,ta,st);box.append(form);ta.focus({preventScroll:true})};
  b.onclick=()=>{if(form){form.remove();form=null}else open();label()};label();
  h.after(box);
});
if(/^#n\d+$/.test(location.hash)){const t=document.getElementById(location.hash.slice(1));if(t){t.querySelector('button').click();t.scrollIntoView({block:'center'})}}
}
/* 筆記本頁 */
if(page=='notes'){const $=i=>document.getElementById(i),pages=JSON.parse($('pages').textContent);let sv=null;
const list=()=>Object.entries(mem.n).sort((a,b)=>pages.indexOf(a[1].p)-pages.indexOf(b[1].p)||a[1].o-b[1].o);
const text=()=>{const L=list();let w='',o=`《t 分配來到人間》審稿筆記\r\n版本：${VER}\r\n姓名：${mem.name||'（未填）'}\r\n匯出日期：${day()}\r\n共 ${L.length} 則\r\n`;L.forEach(([,v],i)=>{if(v.w!=w){w=v.w;o+=`\r\n==== ${w} ====\r\n`}o+=`\r\n${i+1}. 【${v.k}】${v.s}（${v.d}）\r\n${v.t.trim().replace(/\r?\n/g,'\r\n')}\r\n`});return o};
const draw=()=>{const L=list(),box=$('list');box.replaceChildren();$('acts').hidden=!L.length;$('none').hidden=!!L.length;let w='';
  L.forEach(([key,v])=>{if(v.w!=w){w=v.w;box.append(el('h2','',w))}const a=el('article','ni'),h=el('h3'),l=el('a','',v.s);l.href=(pages.includes(v.p)?v.p:'index')+'.html#n'+(+v.o||0);h.append(el('b','k',v.k),l);const p=el('p','nt',v.t),d=el('button','nb','刪除');d.type='button';
    d.onclick=()=>{if(d.dataset.y){load();delete mem.n[key];save();draw()}else{d.dataset.y=1;d.textContent='確定刪除？無法復原'}};a.append(h,p,el('p','note',v.d),d);box.append(a)});$('raw').value=text()};
$('who').value=mem.name;$('who').oninput=()=>{load();mem.name=$('who').value.trim();save();$('raw').value=text()};
$('copy').onclick=async()=>{const say=t=>$('say').textContent=t;$('raw').value=text();try{await navigator.clipboard.writeText(text());say('已複製。可以貼到電子郵件裡寄回。')}catch{$('rawbox').open=true;$('raw').focus();$('raw').select();say('瀏覽器不讓網頁複製。下面的文字已選取，請自己按複製。')}};
const file=()=>`審稿筆記_${(mem.name||'未填姓名').replace(/[\\/:*?"<>|]/g,'')}_${day()}.txt`;
$('down').onclick=async()=>{const data='\ufeff'+text();if(sv){try{await sv.save({filename:file(),data});$('say').textContent='已送出下載。'}catch{$('say').textContent='沒有下載成功，請改用「複製全部」。'}return}
  const u=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'})),a=el('a');a.href=u;a.download=file();a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);$('say').textContent='已下載文字檔，請把它寄回。'};
if(window.claude&&claude.use){$('down').hidden=true;claude.use('downloads').then(d=>{if(d){sv=d;$('down').hidden=false}}).catch(()=>{})}
draw();save();if(!ok)$('say').textContent='這個瀏覽器不允許儲存筆記。';
addEventListener('storage',()=>{load();draw();count()});
}
count();
}
