import {getAuth,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,getDocs,doc,setDoc} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const all=async c=>(await getDocs(collection(db,c))).docs.map(x=>({id:x.id,...x.data()}));
const fail=e=>alert('Error: '+e.message);
const save=(text,name,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let d,rows=[];
const month=$('#month');month.value=new Date().toLocaleDateString('en-CA').slice(0,7);
const inMonth=s=>String(s||'').slice(0,7)===month.value;
function draw(){
 if(!d)return;
 const t=d.tickets.filter(t=>inMonth(new Date(t.created).toLocaleDateString('en-CA'))),sum=a=>a.reduce((s,x)=>s+(Number(x.amount)||0),0);
 const tile=(n,v)=>`<div class="tile"><small>${n}</small><strong>${v}</strong></div>`;
 rows=[['Date','Type','Client','Detail','Amount'],
  ...t.map(x=>[new Date(x.created).toLocaleDateString('en-CA'),'Ticket ('+(x.status==='Resolved'?'Closed':x.status)+')',x.client,[x.assetName,x.subject,x.note].filter(Boolean).join(' - '),'']),
  ...['history','payments','extras'].flatMap(k=>d[k].filter(x=>inMonth(x.date)).map(x=>[x.date,{history:'Service',payments:'Payment',extras:'Extra service'}[k],x.client||d.amc.find(c=>c.id===x.amc)?.client||'',x.name?x.name+' - '+x.work:x.desc||x.mode,x.amount||'']))];
 $('#list').innerHTML=`<div class="panel"><div class="stats">${tile('Tickets raised',t.length)}${tile('Closed',t.filter(x=>x.status==='Resolved').length)}${tile('Maintenance done',d.history.filter(x=>inMonth(x.date)&&x.name?.startsWith('Preventive')).length)}${tile('Extra service','₹'+sum(d.extras.filter(x=>inMonth(x.date))))}${tile('Payment received','₹'+sum(d.payments.filter(x=>inMonth(x.date))))}</div></div>
 <div class="panel scroll"><h3>Details of the month</h3><table>${rows.map((r,i)=>`<tr>${r.map(v=>i?`<td>${esc(v)}</td>`:`<th>${v}</th>`).join('')}</tr>`).join('')}</table></div>`;
}
month.onchange=draw;
$('#print').onclick=()=>window.print();
// =, +, -, @ se shuru text ko Excel formula na samjhe
$('#csv').onclick=()=>save('\ufeff'+rows.map(r=>r.map(v=>`"${String(v??'').replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`).join(',')).join('\r\n'),`report-${month.value}.csv`,'text/csv');
$('#auth').onclick=()=>signOut(auth).catch(fail);
onAuthStateChanged(auth,async u=>{if(!u)return;try{const k=['amc','tickets','history','payments','extras'];const v=await Promise.all(k.map(c=>all(c).catch(()=>[])));d=Object.fromEntries(k.map((n,i)=>[n,v[i]]));draw()}catch(e){fail(e)}});
