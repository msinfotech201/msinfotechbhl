import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,getDocs,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {ledger} from "./billing.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
const p=new URLSearchParams(location.search),type=p.get('type'),id=p.get('id');
const get=async(c,i)=>(await getDoc(doc(db,c,i))).data();
const table=r=>'<table>'+r.map(([k,v])=>`<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')+'</table>';
$('#print').onclick=()=>window.print();
function sign(){
 const c=$('canvas'),x=c.getContext('2d');let on=false;
 const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 c.onpointerdown=e=>{on=true;x.beginPath();x.moveTo(...at(e))};
 c.onpointermove=e=>{if(on){x.lineTo(...at(e));x.stroke()}};
 c.onpointerup=c.onpointercancel=()=>on=false;
}
onAuthStateChanged(auth,async u=>{
 if(!u)return $('#doc').textContent='Please sign in from the Dashboard first.';
 try{
  const d=await get(type==='report'?'history':type==='qr'?'assets':'amc',id);
  if(!d)return $('#doc').textContent='Record not found.';
  const all=async c=>(await getDocs(query(collection(db,c),where('amc','==',id)))).docs.map(x=>x.data());
  const items=type==='quote'||type==='bill'?await all('assets'):[];
  const total=items.reduce((s,a)=>s+(Number(a.amount)||0),0);
  const list=a=>table(a.map(x=>[esc(x.name+' '+(x.serial||'')),'₹'+(x.amount||0)]));
  const head=t=>`<h2>MSinfotech</h2><h3>${t}</h3><p>Date: ${new Date().toLocaleDateString('en-IN')}</p>`;
  if(type==='qr'){
   $('#doc').innerHTML=`<b>MSinfotech Support</b><div id="qr"></div><p>${esc(d.name)} · ${esc(d.serial)}<br>Scan to report a problem</p>`;
   new QRCode($('#qr'),{text:new URL('support.html?asset='+id,location.href).href,width:160,height:160});
  }else if(type==='report'){
   $('#doc').innerHTML=head('Service report')+table([['Client',d.client],['Asset / problem',d.name],['Service date',d.date],['Work done',d.work],['Part replaced',d.part||'-'],['Engineer',d.eng?(await get('engineers',d.eng))?.name||d.eng:'-']])+'<p>Client signature:</p><canvas width="400" height="140"></canvas>';
   sign();
  }else if(type==='quote'){
   $('#doc').innerHTML=head('AMC renewal quotation')+table([['Client',d.client],['Site',d.site],['Current expiry',d.end],['Yearly amount (12 months)','₹'+total],['Monthly amount','₹'+Math.round(total/12*100)/100]])+'<h3>Asset wise charge per year</h3>'+list(items)+'<p>Authorised signature: ______________</p>';
  }else{
   const l=ledger({...d,id},items,await all('extras'),await all('payments'));
   $('#doc').innerHTML=head('Monthly AMC bill')+table([['Client',d.client],['Site',d.site],['Bill date',l.billDate]])
    +'<h3>AMC assets (yearly charge; billed 1/12 every month)</h3>'+list(l.items)+(l.extra.length?'<h3>Extra service (non-AMC)</h3>'+table(l.extra.map(x=>[esc(x.desc+' '+x.date),'₹'+x.amount])):'')
    +'<h3>Summary</h3>'+table([['AMC this month','₹'+l.month],['Extra service','₹'+l.extraSum],['Previous balance','₹'+l.previous],['Paid this month','₹'+l.received],['Balance payable','₹'+l.due]])+'<p>Authorised signature: ______________</p>';
  }
 }catch(e){fail(e)}
});
