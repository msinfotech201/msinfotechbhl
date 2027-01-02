import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,setDoc,doc,updateDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";

const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app);
const $=s=>document.querySelector(s),page=document.body.dataset.page,data={amc:[],assets:[],tickets:[],engineers:[],history:[],payments:[]};

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const day=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addM=(s,m)=>{const d=new Date(s+'T00:00'),n=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+ +m);d.setDate(Math.min(n,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return day(d)};
const left=s=>Math.round((new Date(s+'T00:00')-new Date(day(new Date())+'T00:00'))/864e5);
const due=a=>a.last?addM(a.last,a.every):a.first;
const tag=(d,l)=>{const n=left(d);return `<div class="${n<0?'bad':n<=30?'warn':'ok'}">${l} ${esc(d)}: ${n<0?-n+' days ago':n+' days left'}</div>`};
const paid=c=>data.payments.filter(p=>p.amc===c.id).reduce((s,p)=>s+p.amount,0);
const bal=c=>(Number(c.amount)||0)-paid(c);
const assign=(k,x)=>`<select data-assign="${k}" data-id="${x.id}"><option value="">Select engineer</option>${data.engineers.map(g=>`<option value="${esc(g.id)}" ${g.id===x.eng?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`;
const pl=(t,id,l)=>`<a class="btn" target="_blank" rel="opener" href="print.html?type=${t}&id=${id}">${l}</a>`;
const wa=(c,m)=>c&&c.phone?`<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${esc(c.phone.replace(/\D/g,'').replace(/^(\d{10})$/,'91$1'))}?text=${encodeURIComponent(m)}">WhatsApp</a>`:'';
const b=(act,id,t)=>`<button data-act="${act}" data-id="${id}">${t}</button>`;
const edit=(k,id)=>page===k?b('edit',id,'Edit'):'';
const amcRow=c=>`<div class="row"><div><b>${esc(c.client)}</b><div>${esc(c.site)} · Yearly AMC ₹${charge(c.id)} · Monthly ₹${Math.round(charge(c.id)/12*100)/100} · Started: ${esc(c.start)}</div>${tag(c.end,'Expiry')}</div><div>${pl('quote',c.id,'Quotation')} ${b('renew',c.id,'Renew 1 year')} ${edit('amc',c.id)} ${b('delamc',c.id,'Delete')}</div></div>`;
const assetRow=a=>{const c=data.amc.find(x=>x.id===a.amc);return `<div class="row"><div><b>${esc(a.name)}</b><div>${esc(c?.client||'AMC deleted')} · S/N ${esc(a.serial)} · Location: ${esc([c?.site,a.place].filter(Boolean).join(', '))} · AMC ₹${esc(a.amount||0)}/year</div></div><div>${pl('qr',a.id,'QR')} ${edit('assets',a.id)} ${b('delassets',a.id,'Delete')}</div></div>`};

const charge=id=>data.assets.filter(a=>a.amc===id).reduce((s,a)=>s+(Number(a.amount)||0),0);
function draw(){

 const q=$('#search').value.toLowerCase();
 const am=data.amc.filter(c=>(c.client+c.site+c.phone).toLowerCase().includes(q)).sort((a,z)=>a.end.localeCompare(z.end));
 const as=data.assets.filter(a=>(a.name+a.serial+(data.amc.find(c=>c.id===a.amc)?.client||'')).toLowerCase().includes(q)).sort((a,z)=>String(a.name).localeCompare(z.name));
 $('#list').innerHTML=page==='tickets'?ticketList(q):page==='amc'?am.map(amcRow).join('')||'No AMC found.':page==='assets'?as.map(assetRow).join('')||'No assets found.':
  `<p><a href="tickets.html">${data.tickets.filter(t=>t.status!=='Resolved').length} pending tickets</a></p><p>${data.amc.length} AMC · ${data.assets.length} assets</p><h3>Expiry: within 30 days or expired</h3>${am.filter(c=>left(c.end)<=30).map(amcRow).join('')||'Nothing due.'}<h3>Service: within 15 days or overdue</h3>${as.filter(a=>left(due(a))<=15).map(assetRow).join('')||'Nothing due.'}`;
 const hit=x=>JSON.stringify(x).toLowerCase().includes(q),row=(h,x='')=>`<div class="row"><div>${h}</div><div>${x}</div></div>`;
 const eng=e=>data.engineers.find(g=>g.id===e)?.name||e;
 if(page==='team')$('#list').innerHTML=data.engineers.filter(hit).map(g=>row(`<b>${esc(g.name)}</b> ${esc(g.id)}`,b('delengineers',g.id,'Delete'))).join('')||'No engineers.';
 if(page==='history')$('#list').innerHTML=data.history.filter(hit).sort((a,z)=>z.at-a.at).map(h=>row(`<b>${esc(h.client)}: ${esc(h.name)}</b><div>${esc(h.work)}${h.part?' · Part: '+esc(h.part):''}</div><small>${esc(h.date)} · ${esc(eng(h.eng))}</small>`,pl('report',h.id,'Report'))).join('')||'No history yet.';
 if(page==='payments')$('#list').innerHTML=data.payments.filter(hit).sort((a,z)=>z.date.localeCompare(a.date)).map(p=>row(`<b>${esc(p.client)}</b> ₹${p.amount}<small>${esc(p.date)} · ${esc(p.mode)}</small>`,b('delpayments',p.id,'Delete'))).join('')||'No payments yet.';
 if(page==='index')$('#list').innerHTML+=`<h3>Pending payments</h3>${am.filter(c=>bal(c)>0).map(amcRow).join('')||'Nothing pending.'}`;
 const s=$('select[name=amc]');
 if(s){const v=s.value;s.innerHTML=data.amc.map(c=>`<option value="${c.id}">${esc(c.client)}</option>`).join('');if(v)s.value=v}
}
const assetInfo=t=>{const a=data.assets.find(x=>x.id===t.asset),c=data.amc.find(x=>x.id===t.amc);if(!a&&t.place)return `<div><b>Asset:</b> ${esc(t.assetName)}<br><b>Location:</b> ${esc(t.place)}</div>`;return a?`<div><b>Asset:</b> ${esc(a.name)} · S/N ${esc(a.serial)}<br><b>Location:</b> ${esc([c?.site,a.place].filter(Boolean).join(', '))}</div>`:''};
const STAGES={'Open':'Open','In progress':'Work in progress','Resolved':'Closed'};
let tab='Open';
const ticketList=q=>{const all=data.tickets.filter(t=>(t.client+t.subject+t.assetName).toLowerCase().includes(q)).sort((a,z)=>(z.priority==='Urgent')-(a.priority==='Urgent')||z.created-a.created);
 return `<p>${Object.entries(STAGES).map(([k,v])=>`<button class="${k===tab?'primary':''}" data-tab="${k}">${v} (${all.filter(t=>t.status===k).length})</button>`).join(' ')}</p>`+(all.filter(t=>t.status===tab).map(ticketRow).join('')||'No tickets.')};
const ticketRow=t=>`<div class="row"><div><b>${esc(t.client)}: ${esc(t.subject)}</b><div>${esc(t.details)}</div>${assetInfo(t)}${t.priority==='Urgent'?'<span class="tag urgent">URGENT</span>':''}${t.photo?`<details><summary>View photo</summary><img class="pic" src="${esc(t.photo)}" alt="Problem photo"></details>`:''}<small>${esc(t.email)} · ${new Date(t.created).toLocaleString('en-IN')} · ${STAGES[t.status]}${t.note?' · Work done: '+esc(t.note):''}</small></div><div>${t.status==='Resolved'?'':`${assign('tickets',t)} ${t.status==='Open'?b('start',t.id,'Start work'):''} ${b('resolve',t.id,'Close ticket')}`} ${b('deltickets',t.id,'Delete')}</div></div>`;
const box=document.body.appendChild(document.createElement('dialog'));
function popup(){
 const seen=JSON.parse(sessionStorage.getItem('seen')||'[]'),open=data.tickets.filter(t=>t.status==='Open');
 const fresh=open.filter(t=>!seen.includes(t.id));
 if(fresh.length&&window.Notification?.permission==='granted')new Notification(`${fresh.length} new support ticket`);
 if(fresh.length)sessionStorage.setItem('seen',JSON.stringify([...seen,...fresh.map(t=>t.id)]));
 if(!fresh.length&&!box.open)return;
 if(!open.length)return box.close();
 box.innerHTML=`<h3>New support tickets</h3>${open.map(ticketRow).join('')}<form method="dialog"><button>Close</button></form>`;
 if(!box.open)box.showModal();
}
box.onclick=e=>act(e);
const fail=e=>alert('Error: '+e.message);
let stops=[];
onAuthStateChanged(auth,u=>{
 stops.forEach(f=>f());stops=[];data.amc=[];data.assets=[];data.tickets=[];data.engineers=[];data.history=[];data.payments=[];
 $('#auth').textContent=u?'Logout':'Sign in with Google';
 if(!u){$('#list').textContent='Please sign in.';return}
 stops=['amc','assets','tickets','engineers','history','payments'].map(k=>onSnapshot(collection(db,k),s=>{data[k]=s.docs.map(d=>({id:d.id,...d.data()}));draw();if(k==='tickets')popup()},e=>{if(e.code==='permission-denied'&&auth.currentUser?.providerData[0]?.providerId==='password')return;$('#list').textContent=e.code==='permission-denied'?'Permission denied. Publish the new firestore.rules in Firebase Console, then reload this page.':'Could not load data: '+e.message}));
});
$('#auth').onclick=()=>window.Notification?.requestPermission()&&0||(auth.currentUser?signOut(auth):signInWithPopup(auth,new GoogleAuthProvider())).catch(fail);
$('#search').oninput=()=>auth.currentUser&&draw();
$('#f')?.addEventListener('submit',async e=>{
 e.preventDefault();if(!auth.currentUser)return alert('Please sign in first');
 const f=e.target,v=Object.fromEntries(new FormData(f));
 if(v.end&&v.end<v.start)return alert('Expiry date cannot be before the start date');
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
 cancel=f.appendChild(document.createElement('button'));cancel.type='button';cancel.textContent='Cancel edit';cancel.onclick=stopEdit;
 f.scrollIntoView();
}
async function saveEdit(v){
 const id=editing,old=data[page].find(y=>y.id===id);
 if(!old)throw new Error('This record has been deleted');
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
  if(act==='done'){const a=data.assets.find(x=>x.id===id),work=prompt('What work was done?');if(!work)return;
   await log({amc:a.amc,asset:id,name:a.name,client:data.amc.find(x=>x.id===a.amc)?.client||'',eng:a.eng||'',work,part:prompt('Which part was replaced? (optional)')||''});
   await updateDoc(doc(db,'assets',id),{last:day(new Date())})}
  else if(act==='pay'){const n=Number(prompt(`Amount received? Due ₹${bal(c)}`));if(!(n>0))return;
   await addDoc(collection(db,'payments'),{amc:id,client:c.client,amount:n,date:day(new Date()),mode:prompt('Cash, UPI, Bank or Cheque?','UPI')||''})}
  else if(act==='start')await updateDoc(doc(db,'tickets',id),{status:'In progress'});
  else if(act==='resolve'){const note=prompt('What work was done?');if(!note)return;const t=data.tickets.find(x=>x.id===id),part=prompt('Which part was replaced? (optional)')||'';
   await log({amc:t.amc,asset:'',name:t.subject,client:t.client,eng:t.eng||'',work:note,part});
   await updateDoc(doc(db,'tickets',id),{status:'Resolved',note:note+(part?' · Part: '+part:'')+' · Closed on '+day(new Date())})}
  else if(act==='renew'){if(confirm('Extend this AMC by 1 year?'))await updateDoc(doc(db,'amc',id),{end:addM(c.end,12)})}
  else if(act==='users'){const u=prompt('Client user Gmail (comma separated)',c.users||'');if(u===null)return;
   await unlink(id,c.users);
   await link(id,c.client,u);await updateDoc(doc(db,'amc',id),{users:u})}
  else if(act==='edit')startEdit(id);
  else if(confirm(act==='delamc'?`This AMC and its ${data.assets.filter(a=>a.amc===id).length} assets will be deleted. Continue?`:'Delete this record?')){if(act==='delamc')await Promise.all(data.assets.filter(a=>a.amc===id).map(a=>deleteDoc(doc(db,'assets',a.id))));if(act==='delamc')await unlink(id,c.users);await deleteDoc(doc(db,act.slice(3),id))}
 }catch(x){fail(x)}
}
$('#list').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;draw()}else act(e)};
const log=h=>addDoc(collection(db,'history'),{...h,date:day(new Date()),at:Date.now()});
document.addEventListener('change',async e=>{
 const {assign:k,id}=e.target.dataset;if(!k)return;
 const x=data[k].find(y=>y.id===id),c=data.amc.find(y=>y.id===x.amc);
 try{await updateDoc(doc(db,k,id),{eng:e.target.value,...(k==='tickets'?{status:e.target.value?'In progress':'Open'}:{}),site:c?.site||'',client:c?.client||x.client||''})}catch(err){fail(err)}
});
