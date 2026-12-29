import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,updateDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
import {ledger,today} from "./billing.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message),rs=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const keys=['amc','assets','extras','payments','tickets','users'];
let d={},got=new Set(),stops=[],openBefore=null;
function heal(){
 for(const u of d.users.filter(u=>u.role==='client')){
  let changed=false;const ids=u.amc.map(i=>{if(d.amc.some(a=>a.id===i))return i;const a=d.amc.find(a=>a.client===u.labels?.[i]&&a.site===u.sites?.[i]);if(a)changed=true;return a?a.id:i});
  if(changed){const pick=k=>Object.fromEntries(ids.map((n,x)=>[n,d.amc.find(a=>a.id===n)?.[k]||u[k==='client'?'labels':'sites'][u.amc[x]]]));
   updateDoc(doc(db,'users',u.id),{amc:ids,labels:pick('client'),sites:pick('site')}).catch(fail)}
 }
}
function draw(){
 if(got.size<keys.length)return;
 heal();
 const q=$('#search').value.toLowerCase(),all=d.amc.map(c=>({c,l:ledger(c,d.assets,d.extras,d.payments)}));
 const total=k=>all.reduce((s,x)=>s+x.l[k],0),open=d.tickets.filter(t=>t.status!=='Resolved').length;
 if(openBefore!==null&&open>openBefore)alert('New support ticket received');openBefore=open;
 const tile=(t,v,cls='')=>`<div class="tile ${cls}"><small>${t}</small><strong>${v}</strong></div>`;
 const card=({c,l})=>{
  const msg=`Hello ${c.client}, your MSinfotech AMC payment is ${rs(l.due)} (this month ${rs(l.month)}, extra service ${rs(l.extraSum)}, previous ${rs(l.previous)}). Due date: ${l.dueDate}.`;
  const phone=String(c.phone||'').replace(/\D/g,'').replace(/^(\d{10})$/,'91$1');
  const b=(a,t)=>`<button data-a="${a}" data-id="${c.id}">${t}</button>`;
  return `<section class="card2"><h3>${esc(c.client)}</h3><small>${esc(c.site)}</small>
  <div class="stats">${tile('Monthly AMC',rs(l.month))}${tile('Extra this month',rs(l.extraSum))}${tile('Previous balance',rs(l.previous))}${tile('Total due',rs(l.due),l.due>0?'red':'green')}</div>
  <p>Payment date: <b>${l.dueDate}</b>${l.due>0&&l.dueDate<today()?' <span class="bad">Overdue</span>':''} · AMC expiry: ${esc(c.end)}</p>
  <p class="${l.pmDue?'bad':'ok'}">${l.pmDue?'Preventive maintenance due this month':'Preventive maintenance done'+(c.pmLast?' on '+esc(c.pmLast):'')}</p>
  ${l.extra.map(x=>`<p>Extra: ${esc(x.desc)} (${esc(x.date)}) ${rs(x.amount)} <button data-a="delx" data-id="${x.id}">Remove</button></p>`).join('')}
  ${l.pmDue?b('pm','Mark maintenance done'):''} ${b('extra','Add extra service')} ${b('pay','Add payment')} <a class="btn" href="print.html?type=bill&id=${c.id}" target="_blank" rel="opener">Monthly bill</a> ${phone&&l.due>0?`<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(msg)}">Send reminder</a>`:''}</section>`};
 $('#list').innerHTML=`<div class="stats">${tile('AMC this month',rs(total('month')))}${tile('Extra this month',rs(total('extraSum')))}${tile('Received this month',rs(total('received')),'green')}${tile('Total due',rs(total('due')),'red')}${tile('Maintenance due',all.filter(x=>x.l.pmDue).length)}<a class="tile" href="tickets.html"><small>Open tickets</small><strong>${open}</strong></a></div>`
  +(all.filter(x=>(x.c.client+x.c.site).toLowerCase().includes(q)).sort((a,z)=>a.l.dueDate.localeCompare(z.l.dueDate)).map(card).join('')||'<p>No AMC found.</p>');
}
onAuthStateChanged(auth,u=>{
 stops.splice(0).forEach(f=>f());got.clear();if(!u)return;
 for(const k of keys)stops.push(onSnapshot(collection(db,k),s=>{d[k]=s.docs.map(x=>({id:x.id,...x.data()}));got.add(k);draw()},e=>$('#list').textContent=e.code==='permission-denied'?'Permission denied. Publish the new firestore.rules in Firebase Console.':e.message));
});
$('#list').onclick=async e=>{
 const {a,id}=e.target.dataset;if(!a)return;
 const c=d.amc.find(x=>x.id===id);
 try{
  if(a==='delx'){if(confirm('Remove this extra charge?'))await deleteDoc(doc(db,'extras',id))}
  else if(a==='pm'){const date=prompt('Maintenance date (YYYY-MM-DD)',today());if(!/^\d{4}-\d\d-\d\d$/.test(date||''))return;
   await addDoc(collection(db,'history'),{amc:id,asset:'',name:'Preventive maintenance (all assets)',client:c.client,eng:'',work:prompt('Notes','All assets checked')||'Done',part:'',date,at:Date.now()});
   await updateDoc(doc(db,'amc',id),{pmLast:date})}
  else if(a==='extra'){const desc=prompt('Service done on a non-AMC item');if(!desc)return;const amount=Number(prompt('Amount ₹'));if(!(amount>0))return;
   await addDoc(collection(db,'extras'),{amc:id,desc,amount,date:today()})}
  else if(a==='pay'){const amount=Number(prompt('Amount received ₹'));if(!(amount>0))return;
   await addDoc(collection(db,'payments'),{amc:id,client:c.client,amount,date:today(),mode:prompt('Cash, UPI, Bank or Cheque?','UPI')||''})}
 }catch(x){fail(x)}
};
$('#search').oninput=draw;
$('#auth').onclick=()=>signOut(auth).catch(fail);
