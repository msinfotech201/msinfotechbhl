import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,getDocs,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {monthly} from "./billing.js";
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
  }else if(type==='receipt'){
   const y=(await getDoc(doc(db,'payments',p.get('pay')))).data();
   if(!y||y.amc!==id){$('#doc').textContent='Payment not found';return}
   const line=(k,v)=>`<tr><td>${k}</td><td>${esc(v)}</td></tr>`;
   $('#doc').innerHTML=`<div class="bill"><div class="bhead"><img src="../assets/logo.png" alt="MS INFOTECH"><div><h1>MS INFOTECH</h1>Kumbha Circle Road, Near S.K. Plaza, Azad Nagar,<br>Bhilwara, Rajasthan<br>Phone: +91 73002 57678 · msinfotech.bhilwara@gmail.com</div></div>
   <h2>Payment receipt</h2><table>${line('Receipt no.','RC/'+y.date.replaceAll('-','')+'/'+p.get('pay').slice(-4).toUpperCase())}${line('Date',y.date)}${line('Received from',d.client)}${line('AMC location',d.site)}${line('Payment for',y.type==='Extra'?'Extra service':y.type==='Advance'?'Advance':'AMC')}${line('Mode',y.mode||'-')}</table>
   <table class="total"><tr class="grand"><td>Amount received</td><td>₹${Number(y.amount).toLocaleString('en-IN')}</td></tr></table>
   <div class="bfoot"><div>Thank you.</div><div>For MS INFOTECH<br><br><br>Authorised signatory</div></div></div>`;
  }else{
   const h=monthly({...d,id},items,await all('extras'),await all('payments'));
   const m=p.get('m')||h.rows.at(-1)?.m,row=h.rows.find(x=>x.m===m);
   if(!row){$('#doc').textContent='No bill yet. The first bill is made on the 1st of the month after the AMC starts.';return}
   const rs=n=>'₹'+(Math.round(n*100)/100).toLocaleString('en-IN',{minimumFractionDigits:2});
   const prev=h.rows.filter(x=>x.m<m).reduce((s,x)=>s+x.due,0),title=new Date(m+'-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
   const used=items.filter(a=>(a.from||d.start)<=m+'-01'),extra=(await all('extras')).filter(x=>x.date.startsWith(m));
   const lines=[...(row.amc?used.map(a=>[esc(a.name),`S/N ${esc(a.serial)}${a.place?' · '+esc(a.place):''}`,rs((Number(a.amount)||0)/12)]):[]),
    ...extra.map(x=>['Extra service',[['Location',x.place],['Problem',x.problem],['Work',x.desc],['Solution',x.solution],['Service date',x.date]].filter(v=>v[1]).map(([k,v])=>k+': '+esc(v)).join('<br>'),rs(x.amount)])];
   const years=Math.max(1,Math.round((new Date(d.end)-new Date(d.start))/31557600000));
   const got=(await all('payments')).filter(x=>x.type!=='Extra').reduce((s,x)=>s+(Number(x.amount)||0),0);
   const sumRow=(k,v,c='')=>`<tr class="${c}"><td>${k}</td><td>${v}</td></tr>`;
   $('#doc').innerHTML=`<div class="bill">
   <div class="bhead"><img src="../assets/logo.png" alt="MS INFOTECH"><div><h1>MS INFOTECH</h1>Kumbha Circle Road, Near S.K. Plaza, Azad Nagar,<br>Bhilwara, Rajasthan<br>Phone: +91 73002 57678 · msinfotech.bhilwara@gmail.com<br>www.msinfotechbhl.com</div></div>
   <div class="binfo"><div><small>BILL TO</small><b>${esc(d.client)}</b>${esc(d.site)}${d.phone?'<br>Phone: '+esc(d.phone):''}</div>
   <div><small>AMC BILL</small><b>MS/${m.replace('-','')}/${esc(id.slice(-4).toUpperCase())}</b>Month: ${title}<br>Bill date: 01-${m.slice(5)}-${m.slice(0,4)}<br>AMC period: ${esc(d.start)} to ${esc(d.end)}</div></div>
   <table class="items"><tr><th>Item</th><th>Details</th><th>Amount</th></tr>${lines.map(l=>`<tr>${l.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</table>
   <table class="total">${sumRow(years>1?`AMC value (${years} years)`:'AMC value (full year)',rs(total*years))}${sumRow('AMC payment received till now',rs(got))}${sumRow('AMC for '+title,rs(row.amc))}${sumRow('Extra service',rs(row.extra))}${sumRow('Previous balance',rs(prev))}${sumRow('Paid / advance adjusted','- '+rs(row.paid))}${sumRow('Total payable',rs(prev+row.due),'grand')}</table>
   <div class="bfoot"><div>Thank you for your business.<br><small>Please pay by the bill date.</small></div><div>For MS INFOTECH<br><br><br>Authorised signatory</div></div></div>`;
  }
 }catch(e){fail(e)}
});
