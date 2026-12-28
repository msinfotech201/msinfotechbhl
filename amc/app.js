import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,setDoc,doc,updateDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";

const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const $=s=>document.querySelector(s),page=document.body.dataset.page,data={amc:[],assets:[],tickets:[],engineers:[],history:[],payments:[]};
document.querySelector(`nav a[href="${page}.html"]`).className='on';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const day=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addM=(s,m)=>{const d=new Date(s+'T00:00'),n=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+ +m);d.setDate(Math.min(n,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return day(d)};
const left=s=>Math.round((new Date(s+'T00:00')-new Date(day(new Date())+'T00:00'))/864e5);
const due=a=>a.last?addM(a.last,a.every):a.first;
const tag=(d,l)=>{const n=left(d);return `<div class="${n<0?'bad':n<=30?'warn':'ok'}">${l} ${esc(d)}: ${n<0?-n+' din pehle':n+' din baaki'}</div>`};
const paid=c=>data.payments.filter(p=>p.amc===c.id).reduce((s,p)=>s+p.amount,0);
const bal=c=>(Number(c.amount)||0)-paid(c);
const assign=(k,x)=>`<select data-assign="${k}" data-id="${x.id}"><option value="">Engineer chunein</option>${data.engineers.map(g=>`<option value="${esc(g.id)}" ${g.id===x.eng?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`;
const pl=(t,id,l)=>`<a class="btn" target="_blank" href="print.html?type=${t}&id=${id}">${l}</a>`;
const wa=(c,m)=>c&&c.phone?`<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(c.phone.replace(/\D/g,'').replace(/^(\d{10})$/,'91$1'))}?text=${encodeURIComponent(m)}">WhatsApp</a>`:'';
const b=(act,id,t)=>`<button data-act="${act}" data-id="${id}">${t}</button>`;
const edit=(k,id)=>page===k?b('edit',id,'Edit'):'';
const amcRow=c=>`<div class="row"><div><b>${esc(c.client)}</b><div>${esc(c.site)} · ₹${esc(c.amount)} · Li: ${esc(c.start)}</div>${tag(c.end,'Expiry')}<div>Mila ₹${paid(c)} · Baaki ₹${bal(c)}</div></div><div>${pl('bill',c.id,'Bill')} ${pl('quote',c.id,'Quotation')} ${b('pay',c.id,'Payment add')} ${bal(c)>0?wa(c,`Namaste ${c.client}, aapka AMC payment ₹${bal(c)} baaki hai. - MSinfotech`).replace('>WhatsApp<','>Payment reminder<'):''} ${wa(c,`Namaste ${c.client}, aapki AMC ki expiry date ${c.end} hai. Renewal ke liye sampark karein. - MSinfotech`)} ${b('users',c.id,'User Gmail')} ${b('renew',c.id,'1 saal renew')} ${edit('amc',c.id)} ${b('delamc',c.id,'Delete')}</div></div>`;
const assetRow=a=>{const c=data.amc.find(x=>x.id===a.amc);return `<div class="row"><div><b>${esc(a.name)}</b><div>${esc(c?.client||'AMC deleted')} · S/N ${esc(a.serial)}</div>${tag(due(a),'Service')}</div><div>${wa(c,`Namaste ${c?.client}, ${a.name} ki service date ${due(a)} hai. - MSinfotech`)} ${pl('qr',a.id,'QR')} ${assign('assets',a)} ${b('done',a.id,'Service ho gayi')} ${edit('assets',a.id)} ${b('delassets',a.id,'Delete')}</div></div>`};

function draw(){
 const q=$('#search').value.toLowerCase();
 const am=data.amc.filter(c=>(c.client+c.site+c.phone).toLowerCase().includes(q)).sort((a,z)=>a.end.localeCompare(z.end));
 const as=data.assets.filter(a=>(a.name+a.serial+(data.amc.find(c=>c.id===a.amc)?.client||'')).toLowerCase().includes(q)).sort((a,z)=>due(a).localeCompare(due(z)));
 $('#list').innerHTML=page==='tickets'?data.tickets.filter(t=>(t.client+t.subject+t.status).toLowerCase().includes(q)).sort((a,z)=>z.created-a.created).map(ticketRow).join('')||'Koi ticket nahi.':page==='amc'?am.map(amcRow).join('')||'Koi AMC nahi mili.':page==='assets'?as.map(assetRow).join('')||'Koi asset nahi mila.':
  `<p><a href="tickets.html">${data.tickets.filter(t=>t.status!=='Resolved').length} pending tickets</a></p><p>${data.amc.length} AMC · ${data.assets.length} assets</p><h3>Expiry: 30 din ke andar ya expired</h3>${am.filter(c=>left(c.end)<=30).map(amcRow).join('')||'Kuch due nahi.'}<h3>Service: 15 din ke andar ya overdue</h3>${as.filter(a=>left(due(a))<=15).map(assetRow).join('')||'Kuch due nahi.'}`;
 const hit=x=>JSON.stringify(x).toLowerCase().includes(q),row=(h,x='')=>`<div class="row"><div>${h}</div><div>${x}</div></div>`;
 const eng=e=>data.engineers.find(g=>g.id===e)?.name||e;
 if(page==='team')$('#list').innerHTML=data.engineers.filter(hit).map(g=>row(`<b>${esc(g.name)}</b> ${esc(g.id)}`,b('delengineers',g.id,'Delete'))).join('')||'Koi engineer nahi.';
 if(page==='history')$('#list').innerHTML=data.history.filter(hit).sort((a,z)=>z.at-a.at).map(h=>row(`<b>${esc(h.client)}: ${esc(h.name)}</b><div>${esc(h.work)}${h.part?' · Part: '+esc(h.part):''}</div><small>${esc(h.date)} · ${esc(eng(h.eng))}</small>`,pl('report',h.id,'Report'))).join('')||'Abhi koi history nahi.';
 if(page==='payments')$('#list').innerHTML=data.payments.filter(hit).sort((a,z)=>z.date.localeCompare(a.date)).map(p=>row(`<b>${esc(p.client)}</b> ₹${p.amount}<small>${esc(p.date)} · ${esc(p.mode)}</small>`,b('delpayments',p.id,'Delete'))).join('')||'Abhi koi payment nahi.';
 if(page==='index')$('#list').innerHTML+=`<h3>Payment baaki</h3>${am.filter(c=>bal(c)>0).map(amcRow).join('')||'Kuch baaki nahi.'}`;
 const s=$('select[name=amc]');
 if(s){const v=s.value;s.innerHTML=data.amc.map(c=>`<option value="${c.id}">${esc(c.client)}</option>`).join('');if(v)s.value=v}
}
const ticketRow=t=>`<div class="row"><div><b>${esc(t.client)}: ${esc(t.subject)}</b><div>${esc(t.details)}</div><small>${esc(t.email)} · ${new Date(t.created).toLocaleString('en-IN')} · ${esc(t.status)}${t.note?' · Jawab: '+esc(t.note):''}</small></div><div>${assign('tickets',t)} ${b('start',t.id,'Kaam shuru')} ${b('resolve',t.id,'Resolve')}</div></div>`;
const box=document.body.appendChild(document.createElement('dialog'));
function popup(){
 const seen=JSON.parse(sessionStorage.getItem('seen')||'[]'),open=data.tickets.filter(t=>t.status==='Open');
 const fresh=open.filter(t=>!seen.includes(t.id));
 if(fresh.length&&window.Notification?.permission==='granted')new Notification(`${fresh.length} naya support ticket`);
 if(fresh.length)sessionStorage.setItem('seen',JSON.stringify([...seen,...fresh.map(t=>t.id)]));
 if(!fresh.length&&!box.open)return;
 if(!open.length)return box.close();
 box.innerHTML=`<h3>Naye support tickets</h3>${open.map(ticketRow).join('')}<form method="dialog"><button>Band karein</button></form>`;
 if(!box.open)box.showModal();
}
box.onclick=e=>act(e);
const fail=e=>alert('Error: '+e.message);
let stops=[];
onAuthStateChanged(auth,u=>{
 stops.forEach(f=>f());stops=[];data.amc=[];data.assets=[];data.tickets=[];data.engineers=[];data.history=[];data.payments=[];
 $('#auth').textContent=u?'Logout':'Google se login';
 if(!u){$('#list').textContent='Login karein.';return}
 stops=['amc','assets','tickets','engineers','history','payments'].map(k=>onSnapshot(collection(db,k),s=>{data[k]=s.docs.map(d=>({id:d.id,...d.data()}));draw();if(k==='tickets')popup()},e=>e.code==='permission-denied'?location.replace('support.html'):fail(e)));
});
$('#auth').onclick=()=>window.Notification?.requestPermission()&&0||(auth.currentUser?signOut(auth):signInWithPopup(auth,new GoogleAuthProvider())).catch(fail);
$('#search').oninput=()=>auth.currentUser&&draw();
$('#f')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!auth.currentUser)return alert('Pehle login karein');
 const f=e.target,v=Object.fromEntries(new FormData(f));
 if(v.end&&v.end<v.start)return alert('Expire date, AMC lene ki date se pehle nahi ho sakti');
 try{if(editing){await saveEdit(v);stopEdit();return}if(page==='team'){await setDoc(doc(db,'engineers',v.email.toLowerCase().trim()),{name:v.name});f.reset();return}const r=await addDoc(collection(db,page),v);if(page==='amc')await link(r.id,v.client,v.users);f.reset()}catch(x){fail(x)}
});
const emails=s=>String(s||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
const link=(amc,client,users)=>Promise.all(emails(users).map(m=>setDoc(doc(db,'clientUsers',m),{amc,client})));
const unlink=(amc,users)=>Promise.all(emails(users).map(m=>{const o=data.amc.find(x=>x.id!==amc&&emails(x.users).includes(m));return o?setDoc(doc(db,'clientUsers',m),{amc:o.id,client:o.client}):deleteDoc(doc(db,'clientUsers',m))}));
let editing=null,cancel=null;
function stopEdit(){editing=null;cancel?.remove();$('#f').reset()}
function startEdit(id){
 const f=$('#f'),x=data[page].find(y=>y.id===id);stopEdit();editing=id;
 for(const el of f.elements)if(el.name)el.value=x[el.name]??'';
 cancel=f.appendChild(document.createElement('button'));cancel.type='button';cancel.textContent='Edit cancel karein';cancel.onclick=stopEdit;
 f.scrollIntoView();
}
async function saveEdit(v){
 const id=editing,old=data[page].find(y=>y.id===id);
 if(!old)throw new Error('Ye record delete ho chuka hai');
 if(page==='amc'){
  await updateDoc(doc(db,'amc',id),v);
  await unlink(id,old.users);await link(id,v.client,v.users);
  await Promise.all([...data.assets.filter(a=>a.amc===id).map(a=>updateDoc(doc(db,'assets',a.id),{client:v.client,site:v.site})),
   ...data.payments.filter(p=>p.amc===id).map(p=>updateDoc(doc(db,'payments',p.id),{client:v.client}))]);
 }else{
  const c=data.amc.find(y=>y.id===v.amc);
  await updateDoc(doc(db,'assets',id),{...v,client:c?.client||'',site:c?.site||''});
 }
}
async function act(e){
 const {act,id}=e.target.dataset;if(!act)return;
 const c=data.amc.find(x=>x.id===id);
 try{
  if(act==='done'){const a=data.assets.find(x=>x.id===id),work=prompt('Kya kaam kiya?');if(!work)return;
   await log({asset:id,name:a.name,client:data.amc.find(x=>x.id===a.amc)?.client||'',eng:a.eng||'',work,part:prompt('Kaunsa part badla? (khali chhod sakte hain)')||''});
   await updateDoc(doc(db,'assets',id),{last:day(new Date())})}
  else if(act==='pay'){const n=Number(prompt(`Kitna payment mila? Baaki ₹${bal(c)}`));if(!(n>0))return;
   await addDoc(collection(db,'payments'),{amc:id,client:c.client,amount:n,date:day(new Date()),mode:prompt('Cash, UPI, Bank ya Cheque?','UPI')||''})}
  else if(act==='start')await updateDoc(doc(db,'tickets',id),{status:'In progress'});
  else if(act==='resolve'){const note=prompt('Client ke liye jawab likhein');if(!note)return;const t=data.tickets.find(x=>x.id===id);
   await log({asset:'',name:t.subject,client:t.client,eng:t.eng||'',work:note,part:prompt('Kaunsa part badla?')||''});
   await updateDoc(doc(db,'tickets',id),{status:'Resolved',note})}
  else if(act==='renew'){const fee=prompt('1 saal renewal ki rakam ₹',c.fee||c.amount||0);if(fee!==null)await updateDoc(doc(db,'amc',id),{end:addM(c.end,12),fee:Number(fee)||0,amount:(Number(c.amount)||0)+(Number(fee)||0)})}
  else if(act==='users'){const u=prompt('Client user Gmail (comma se alag)',c.users||'');if(u===null)return;
   await unlink(id,c.users);
   await link(id,c.client,u);await updateDoc(doc(db,'amc',id),{users:u})}
  else if(act==='edit')startEdit(id);
  else if(confirm(act==='delamc'?`Ye AMC aur iske ${data.assets.filter(a=>a.amc===id).length} assets delete honge. Pakka?`:'Pakka delete karein?')){if(act==='delamc')await Promise.all(data.assets.filter(a=>a.amc===id).map(a=>deleteDoc(doc(db,'assets',a.id))));if(act==='delamc')await unlink(id,c.users);await deleteDoc(doc(db,act.slice(3),id))}
 }catch(x){fail(x)}
}
$('#list').onclick=act;
const log=h=>addDoc(collection(db,'history'),{...h,date:day(new Date()),at:Date.now()});
document.addEventListener('change',async e=>{
 const {assign:k,id}=e.target.dataset;if(!k)return;
 const x=data[k].find(y=>y.id===id),c=data.amc.find(y=>y.id===x.amc);
 try{await updateDoc(doc(db,k,id),{eng:e.target.value,site:c?.site||'',client:c?.client||x.client||''})}catch(err){fail(err)}
});
