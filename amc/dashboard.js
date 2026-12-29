import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,updateDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
import {ledger,today} from "./billing.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message),rs=n=>'₹'+(Math.round(n*100)/100).toLocaleString('en-IN');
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
 const bars=(title,list)=>{const n={};for(const k of list)n[k]=(n[k]||0)+1;const top=Math.max(1,...Object.values(n));return `<div class="panel"><h3>${title}</h3>${Object.entries(n).sort((a,z)=>z[1]-a[1]).slice(0,10).map(([k,v])=>`<div class="bar"><span>${esc(k)}</span><span><i style="width:${v/top*100}%"></i></span><b>${v}</b></div>`).join('')||'No data yet.'}</div>`};
 const latest=[...d.tickets].sort((a,z)=>z.created-a.created).slice(0,5).map(t=>`<tr><td>${esc(t.client)}</td><td>${esc(t.assetName||'-')}<small>${esc(t.place||'')}</small></td><td>${esc(t.subject)}</td><td>${t.status==='Resolved'?'Closed':t.status==='In progress'?'Work in progress':'Open'}</td></tr>`).join('');
 const card=({c,l})=>{
  const asRows=l.assets.map(a=>`<p>${esc(a.name)} · ${esc(a.serial)}: <b>${rs(a.amount||0)}</b>/year <button data-a="charge" data-id="${a.id}">Change charge</button></p>`).join('')||'<p>No assets added.</p>';
  const msg=`Hello ${c.client}, your MSinfotech AMC payment is ${rs(l.due)} (this month ${rs(l.month)}, extra service ${rs(l.extraSum)}, previous ${rs(l.previous)}). Bill date: ${l.billDate}.`;
  const phone=String(c.phone||'').replace(/\D/g,'').replace(/^(\d{10})$/,'91$1');
  const b=(a,t)=>`<button data-a="${a}" data-id="${c.id}">${t}</button>`;
  return `<section class="card2"><h3>${esc(c.client)}</h3><small>${esc(c.site)}</small>
  <div class="stats">${tile('Monthly AMC',rs(l.monthly))}${tile('12 months AMC',rs(l.yearly))}${tile('Extra this month',rs(l.extraSum))}${tile('Previous balance',rs(l.previous))}${tile('Paid this month',rs(l.received),'green')}${tile('Balance due',rs(l.due),l.due>0?'red':'green')}</div>
  <p>${l.month?'Bill date':'Next bill date'}: <b>${l.billDate}</b> · AMC expiry: ${esc(c.end)}</p>
  ${asRows}
  <p class="${l.pmDue?'bad':'ok'}">${l.pmDue?'Preventive maintenance due this month':'Preventive maintenance done'+(c.pmLast?' on '+esc(c.pmLast):'')}</p>
  ${l.extra.map(x=>`<p>Extra: ${esc(x.desc)} (${esc(x.date)}) ${rs(x.amount)} <button data-a="delx" data-id="${x.id}">Remove</button></p>`).join('')}
  ${l.pmDue?b('pm','Mark maintenance done'):''} ${b('extra','Add extra service / payment')} <a class="btn" href="print.html?type=bill&id=${c.id}" target="_blank" rel="opener">Monthly bill</a> ${phone&&l.due>0?`<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(msg)}">Send reminder</a>`:''}</section>`};
 $('#list').innerHTML=`<div class="panel"><h2>Dashboard</h2><div class="stats">${tile('Total assets',d.assets.length)}${tile('AMC billed this month',rs(total('month')))}${tile('Extra this month',rs(total('extraSum')))}${tile('Received this month',rs(total('received')),'green')}${tile('Total due',rs(total('due')),'red')}${tile('Maintenance due',all.filter(x=>x.l.pmDue).length)}<a class="tile" href="tickets.html"><small>Open tickets</small><strong>${open}</strong></a></div></div><div class="cols">${bars('Assets by client',d.assets.map(a=>d.amc.find(c=>c.id===a.amc)?.client||'Other'))}${bars('Assets by type',d.assets.map(a=>a.name))}</div><div class="panel scroll"><h3>Latest tickets</h3><table><tr><th>Client</th><th>Asset / location</th><th>Problem</th><th>Status</th></tr>${latest}</table></div>`
  +(all.filter(x=>(x.c.client+x.c.site).toLowerCase().includes(q)).sort((a,z)=>a.l.billDate.localeCompare(z.l.billDate)).map(card).join('')||'<p>No AMC found.</p>');
}
onAuthStateChanged(auth,u=>{
 stops.splice(0).forEach(f=>f());got.clear();if(!u)return;
 for(const k of keys)stops.push(onSnapshot(collection(db,k),s=>{d[k]=s.docs.map(x=>({id:x.id,...x.data()}));got.add(k);draw()},e=>{d[k]=[];got.add(k);if(k==='amc')$('#list').textContent=e.code==='permission-denied'?'Permission denied. Publish the new firestore.rules in Firebase Console.':e.message;else draw()}));
});
$('#list').onclick=async e=>{
 const {a,id}=e.target.dataset;if(!a)return;
 const c=d.amc.find(x=>x.id===id);
 try{
  if(a==='delx'){if(confirm('Remove this extra charge?'))await deleteDoc(doc(db,'extras',id))}
  else if(a==='pm'){const date=prompt('Maintenance date (YYYY-MM-DD)',today());if(!/^\d{4}-\d\d-\d\d$/.test(date||''))return;
   await addDoc(collection(db,'history'),{amc:id,asset:'',name:'Preventive maintenance (all assets)',client:c.client,eng:'',work:prompt('Notes','All assets checked')||'Done',part:'',date,at:Date.now()});
   await updateDoc(doc(db,'amc',id),{pmLast:date})}
  else if(a==='extra'){form.reset();form.dataset.amc=id;$('#who').textContent=c.client;box.showModal()}
  else if(a==='charge'){const x=d.assets.find(y=>y.id===id),v=prompt(`Yearly AMC charge ₹ for ${x.name}`,x.amount||0);
   if(v===null||v.trim()===''||!(Number(v)>=0))return;await updateDoc(doc(db,'assets',id),{amount:Number(v)})}
 }catch(x){fail(x)}
};
$('#search').oninput=draw;
$('#auth').onclick=()=>signOut(auth).catch(fail);
const box=document.body.appendChild(document.createElement('dialog'));
box.innerHTML=`<h3 id="who"></h3><form id="x"><label class="wide">Extra service (non-AMC item)<input name="desc"></label><label>Service amount ₹<input name="charge" type="number" min="0"></label><label>Payment received ₹<input name="paid" type="number" min="0"></label><label>Payment mode<select name="mode"><option>UPI</option><option>Cash</option><option>Bank</option><option>Cheque</option></select></label><button>Save</button><button type="button" id="no">Cancel</button></form>`;
const form=$('#x');$('#no').onclick=()=>box.close();
form.onsubmit=async e=>{
 e.preventDefault();
 const v=Object.fromEntries(new FormData(form)),id=form.dataset.amc,c=d.amc.find(x=>x.id===id),charge=Number(v.charge),paid=Number(v.paid),desc=v.desc.trim();
 if(!!desc!==charge>0)return alert('Enter both the service name and its amount');
 if(!desc&&!(paid>0))return alert('Enter an extra service or a payment');
 box.close();
 try{
  if(desc)await addDoc(collection(db,'extras'),{amc:id,desc,amount:charge,date:today()});
  if(paid>0)await addDoc(collection(db,'payments'),{amc:id,client:c.client,amount:paid,date:today(),mode:v.mode});
 }catch(x){fail(x)}
};
