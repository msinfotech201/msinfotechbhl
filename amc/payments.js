import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,doc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
import {monthly,today} from "./billing.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rs=n=>'₹'+(Math.round(n*100)/100).toLocaleString('en-IN');
const sum=a=>a.reduce((s,x)=>s+(Number(x.amount)||0),0);
const TABS={summary:'Client summary',months:'Month-wise',received:'Received payments',pending:'Pending',extra:'Extra work'};
const d={amc:[],assets:[],extras:[],payments:[]};
let tab='summary',stops=[];
const name=m=>new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
const table=(head,rows)=>rows.length?`<table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</table>`:'No records.';
const status=r=>r.due<=0?'<span class="ok">Paid</span>':r.paid>0?'<span class="warn">Part paid</span>':'<span class="bad">Pending</span>';
function draw(){
 const pick=$('#client').value,cur=today().slice(0,7);
 $('#client').innerHTML='<option value="">All clients</option>'+d.amc.map(c=>`<option value="${c.id}" ${c.id===pick?'selected':''}>${esc(c.client)} - ${esc(c.site)}</option>`).join('');
 $('#tabs').innerHTML=Object.entries(TABS).map(([k,v])=>`<button class="${k===tab?'primary':''}" data-tab="${k}">${v}</button>`).join(' ');
 const list=d.amc.filter(c=>!pick||c.id===pick),ids=new Set(list.map(c=>c.id));
 const all=list.map(c=>({c,h:monthly(c,d.assets,d.extras,d.payments),p:d.payments.filter(p=>p.amc===c.id).sort((a,z)=>z.date.localeCompare(a.date)),x:d.extras.filter(x=>x.amc===c.id),yearly:sum(d.assets.filter(a=>a.amc===c.id))}));
 const client=id=>esc(d.amc.find(c=>c.id===id)?.client||'Deleted AMC');
 const mine=k=>d[k].filter(x=>!pick||ids.has(x.amc)).sort((a,z)=>z.date.localeCompare(a.date));
 const del=(k,id)=>`<button data-del="${k}" data-id="${id}">Delete</button>`;
 const due=a=>a.h.rows.reduce((s,r)=>s+r.due,0);
 const tile=(t,v,cls='')=>`<div class="tile ${cls}"><small>${t}</small><strong>${v}</strong></div>`;
 $('#totals').innerHTML=tile('Yearly AMC value',rs(all.reduce((s,a)=>s+a.yearly,0)))+tile('Received this month',rs(sum(mine('payments').filter(p=>p.date.startsWith(cur)))),'green')+tile('Total received',rs(sum(mine('payments'))),'green')+tile('Total pending',rs(all.reduce((s,a)=>s+due(a),0)),'red');
 const monthRows=only=>all.flatMap(a=>a.h.rows.filter(r=>!only||r.due>0).map(r=>[name(r.m),esc(a.c.client),rs(r.amc),rs(r.extra),rs(r.total),rs(r.paid),rs(r.due),status(r)]));
 const head=['Month','Client','AMC','Extra work','Bill','Paid','Balance','Status'];
 $('#list').innerHTML=tab==='summary'?table(['Client','AMC yearly','Monthly','Received total','Last payment','Balance','Advance'],all.map(a=>[esc(a.c.client),rs(a.yearly),rs(a.yearly/12),rs(sum(a.p)),a.p[0]?`${rs(a.p[0].amount)} on ${esc(a.p[0].date)}`:'-',rs(due(a)),rs(a.h.advance)]))
  :tab==='months'?table(head,monthRows(false))
  :tab==='pending'?table(head,monthRows(true))
  :tab==='received'?table(['Date','Client','Amount','Mode',''],mine('payments').map(p=>[esc(p.date),client(p.amc),rs(p.amount),esc(p.mode),del('payments',p.id)]))
  :table(['Date','Client','Work','Amount',''],mine('extras').map(x=>[esc(x.date),client(x.amc),esc(x.desc),rs(x.amount),del('extras',x.id)]));
}
onAuthStateChanged(auth,u=>{
 stops.splice(0).forEach(f=>f());if(!u)return;
 stops=Object.keys(d).map(k=>onSnapshot(collection(db,k),s=>{d[k]=s.docs.map(x=>({id:x.id,...x.data()}));draw()},e=>$('#list').textContent='Could not load data: '+e.message));
});
$('#tabs').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;draw()}};
$('#client').onchange=draw;
$('#list').onclick=async e=>{const {del,id}=e.target.dataset;if(del&&confirm('Delete this record?'))try{await deleteDoc(doc(db,del,id))}catch(x){alert('Error: '+x.message)}};
$('#auth').onclick=()=>signOut(auth);
