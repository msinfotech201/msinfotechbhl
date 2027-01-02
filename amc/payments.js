import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
import {monthly,today} from "./billing.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rs=n=>'₹'+(Math.round(n*100)/100).toLocaleString('en-IN');
const sum=a=>a.reduce((s,x)=>s+(Number(x.amount)||0),0);
const TABS={bills:'Bills',summary:'Client summary',months:'Month-wise',received:'Payment history',pending:'Pending',extra:'Extra work'};
const d={amc:[],assets:[],extras:[],payments:[]};
let tab='bills',stops=[],billMonth=today().slice(0,7);
const name=m=>new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
const table=(head,rows)=>rows.length?`<table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</table>`:'No records.';
const status=r=>r.due<=0?'<span class="ok">Paid</span>':r.paid>0?'<span class="warn">Part paid</span>':'<span class="bad">Pending</span>';
function receipt(c,p){
 const ph=String(c.phone||'').replace(/\D/g,'').replace(/^(\d{10})$/,'91$1');
 const msg=`MS INFOTECH receipt: received ${rs(p.amount)} from ${c.client} (${c.site}) on ${p.date} by ${p.mode||'-'}. Thank you.`;
 return `<a class="btn" target="_blank" rel="opener" href="print.html?type=receipt&id=${c.id}&pay=${p.id}">Receipt</a>`+(ph?` <a class="btn" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(msg)}">WhatsApp</a>`:'');
}
// har payment ke baad us AMC ka kitna baaki raha
function history(all){
 return all.flatMap(a=>{
  const years=Math.max(1,Math.round((new Date(a.c.end)-new Date(a.c.start))/31557600000)),value=a.yearly*years;
  let got=0;
  return [...a.p].reverse().map(p=>{
   if(p.type!=='Extra')got+=Number(p.amount)||0;
   return [p.date,[esc(p.date),`${esc(a.c.client)}<small>${esc(a.c.site)}</small>`,p.type==='Extra'?'Extra service':p.type==='Advance'?'Advance':'AMC',rs(p.amount),esc(p.mode),rs(value),rs(got),rs(Math.max(0,value-got)),receipt(a.c,p)+` <button data-del="payments" data-id="${p.id}">Delete</button>`]];
  });
 }).sort((a,z)=>z[0].localeCompare(a[0])).map(x=>x[1]);
}
// chune hue mahine ke sabhi bill: AMC bill aur extra work bill
function monthBills(all){
 const view=q=>`<a class="btn" target="_blank" rel="opener" href="print.html?${q}">View bill</a>`;
 return all.flatMap(a=>{
  const r=a.h.rows.find(r=>r.m===billMonth),who=`${esc(a.c.client)}<small>${esc(a.c.site)}</small>`;
  const amc=r&&r.amc?[['AMC bill',who,rs(r.amc),rs(r.a),rs(r.amc-r.a),view(`type=bill&id=${a.c.id}&m=${billMonth}`)]]:[];
  let paid=r?r.e:0;
  const extra=a.x.filter(x=>x.date.startsWith(billMonth)).map(x=>{const n=Number(x.amount)||0,got=Math.min(paid,n);paid-=got;
   return [`Extra work<small>${esc(x.desc)}</small>`,who,rs(n),rs(got),rs(n-got),view(`type=extra&id=${a.c.id}&x=${x.id}`)]});
  return [...amc,...extra];
 });
}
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
  :tab==='bills'?`<label>Select month<input type="month" id="bm" value="${billMonth}"></label>`+table(['Bill','Client (AMC)','Amount','Paid','Balance',''],monthBills(all))
  :tab==='months'?table(head,monthRows(false))
  :tab==='pending'?table(head,monthRows(true))
  :tab==='received'?table(['Date','Client (AMC)','Type','Amount','Mode','AMC value','AMC received till then','AMC balance',''],history(all))
  :table(['Service date','Client (AMC)','Work location','Problem','Work done','Solution','Amount',''],mine('extras').map(x=>[esc(x.date),`${client(x.amc)}<small>${esc(d.amc.find(c=>c.id===x.amc)?.site)}</small>`,esc(x.place),esc(x.problem),esc(x.desc),esc(x.solution),rs(x.amount),`<a class="btn" target="_blank" rel="opener" href="print.html?type=extra&id=${x.amc}&x=${x.id}">View bill</a> `+del('extras',x.id)]));
}
onAuthStateChanged(auth,u=>{
 stops.splice(0).forEach(f=>f());if(!u)return;
 stops=Object.keys(d).map(k=>onSnapshot(collection(db,k),s=>{d[k]=s.docs.map(x=>({id:x.id,...x.data()}));draw()},e=>$('#list').textContent='Could not load data: '+e.message));
});
$('#tabs').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;draw()}};
$('#client').onchange=draw;
$('#list').onchange=e=>{if(e.target.id==='bm'&&e.target.value){billMonth=e.target.value;draw()}};
$('#list').onclick=async e=>{const {del,id}=e.target.dataset;if(del&&confirm('Delete this record?'))try{await deleteDoc(doc(db,del,id))}catch(x){alert('Error: '+x.message)}};
$('#auth').onclick=()=>signOut(auth);

// teen alag entry: AMC payment, Advance, Extra service
const box=document.body.appendChild(document.createElement('dialog'));
const TITLES={AMC:'AMC payment received',Advance:'Advance received',Extra:'Extra work',ExtraPay:'Extra work payment received'};
let kind;
$('#new').onclick=e=>{
 kind=e.target.dataset.new;if(!kind)return;
 if(!d.amc.length)return alert('Add an AMC first');
 const sel=$('#client').value,extra=kind==='Extra';
 box.innerHTML=`<h3>${TITLES[kind]}</h3><form><label class="wide">Client and AMC location<select name="amc">${d.amc.map(c=>`<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(c.client)} - ${esc(c.site)}</option>`).join('')}</select></label>
 ${extra?'<label class="wide">Where was the work done (room / floor)<input name="place" required></label><label class="wide">Problem<input name="problem" required></label><label class="wide">Work done<input name="desc" required></label><label class="wide">Solution<input name="solution" required></label><label>Service amount ₹<input name="charge" type="number" min="1" step="any" required></label>':''}
 ${extra?'':'<label>Amount received ₹<input name="paid" type="number" min="1" step="any" required></label>'}
 <label>${extra?'Service date':'Payment date'}<input name="date" type="date" value="${today()}" required></label>${extra?'':'<label>Payment mode<select name="mode"><option>UPI</option><option>Cash</option><option>Bank</option><option>Cheque</option></select></label>'}
 <button>Save</button><button type="button">Cancel</button></form>`;
 box.querySelector('[type=button]').onclick=()=>box.close();
 box.querySelector('form').onsubmit=async ev=>{
  ev.preventDefault();const v=Object.fromEntries(new FormData(ev.target)),c=d.amc.find(x=>x.id===v.amc),paid=Number(v.paid);
  box.close();
  try{
   if(kind==='Extra')await addDoc(collection(db,'extras'),{amc:c.id,desc:v.desc,place:v.place,problem:v.problem,solution:v.solution,amount:Number(v.charge),date:v.date});
   if(paid>0)await addDoc(collection(db,'payments'),{amc:c.id,client:c.client,type:kind==='ExtraPay'?'Extra':kind,amount:paid,date:v.date,mode:v.mode});
  }catch(x){alert('Error: '+x.message)}
 };
 box.showModal();
};
