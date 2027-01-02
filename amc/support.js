import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,setDoc,deleteDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
let me,stops=[],data={},tab;
const names={assets:'Your assets',tickets:'Tickets',history:'Service history',payments:'Payments'};
const line={assets:a=>`<b>${esc(a.name)}</b><small>S/N ${esc(a.serial)} · Last service: ${esc(a.last||'not yet')}</small>`,
 tickets:t=>`<b>${t.priority==='Urgent'?'<span class="bad">URGENT</span> ':''}${esc(t.assetName||'')} ${esc(t.subject)}</b><small>${esc(t.place||'')}</small><small>${t.status==='Resolved'?'Closed':t.status==='In progress'?'Work in progress':'Open'}${t.note?' · '+esc(t.note):''}</small>`,
 history:h=>`<b>${esc(h.name)}</b><div>${esc(h.work)}</div><small>${esc(h.date)}</small>`,
 payments:p=>`<b>₹${esc(p.amount)}</b><small>${esc(p.date)} · ${esc(p.mode)}</small>`};
async function shrink(file){
 if(!file?.size)return '';
 const img=await createImageBitmap(file),k=Math.min(1,900/Math.max(img.width,img.height)),c=document.createElement('canvas');
 c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 for(const q of [.7,.5,.3]){const u=c.toDataURL('image/jpeg',q);if(u.length<=300000)return u}
 throw new Error('Photo is too large. Please choose a smaller one.');
}
const spot=()=>{const f=$('#f').elements,i=f.amc.value,a=(data['assets'+i]||[]).find(a=>a.id===f.asset.value);return a?[me.sites[i],a.place].filter(Boolean).join(', '):''};
const showSpot=()=>$('#loc').textContent=spot()?'Asset location: '+spot():'';
function fill(){
 const f=$('#f').elements,i=f.amc.value,old=f.asset.value;
 f.asset.innerHTML='<option value="">Select asset</option>'+(data['assets'+i]||[]).map(a=>`<option value="${esc(a.id)}">${esc(a.name)} - S/N ${esc(a.serial)}${a.place?' - '+esc(a.place):''}</option>`).join('');
 const want=old||new URLSearchParams(location.search).get('asset');
 for(const a of data['assets'+i]||[])if(a.id===want||a.name+' '+(a.serial||'')===want)f.asset.value=a.id;
 showSpot();
}
function draw(){
 fill();
 const tabs=[...(me.perms.includes('newticket')?['new']:[]),...Object.keys(names).filter(k=>me.perms.includes(k))];
 if(!tabs.includes(tab))tab=tabs[0];
 $('#tabs').innerHTML=tabs.map(k=>`<a href="#" data-tab="${k}" class="${k===tab?'on':''}">${k==='new'?'Raise ticket':names[k]}</a>`).join('');
 $('#f').hidden=tab!=='new';
 $('#list').innerHTML=tabs.filter(k=>k===tab&&k!=='new').map(k=>{
  const rows=me.amc.flatMap(i=>(data[k+i]||[]).map(x=>`<div class="row"><div>${line[k](x)}<small>${esc(me.labels[i])} - ${esc(me.sites[i])}</small></div></div>`));
  return `<h3>${names[k]}</h3>${rows.join('')||(k==='assets'?'No assets are linked to your location yet. Please contact MSinfotech.':'Nothing yet.')}`}).join('');
}
onAuthStateChanged(auth,async u=>{
 stops.splice(0).forEach(s=>s());data={};tab=undefined;$('#list').innerHTML='';$('#tabs').innerHTML='';$('#f').hidden=true;
 if(!u)return;
 try{
  me=(await getDoc(doc(db,'users',u.email))).data();
  if(!me||!me.active||me.role!=='client')return;
  me.email=u.email;$('#msg').textContent='Hello '+me.name;
  $('#f').elements.amc.innerHTML=me.amc.map(i=>`<option value="${esc(i)}">${esc(me.labels[i])} - ${esc(me.sites[i])}</option>`).join('');
  $('#f').elements.amc.onchange=fill;$('#f').elements.asset.onchange=showSpot;
  draw();
  for(const k of Object.keys(names))if(me.perms.includes(k)||(k==='assets'&&me.perms.includes('newticket')))for(const i of me.amc)
   stops.push(onSnapshot(query(collection(db,k),where('amc','==',i)),s=>{data[k+i]=s.docs.map(d=>({id:d.id,...d.data()}));draw()},fail));
 }catch(e){fail(e)}
});
$('#tabs').onclick=e=>{const k=e.target.dataset.tab;if(!k)return;e.preventDefault();tab=k;draw()};
$('#auth').onclick=()=>signOut(auth).catch(fail);
$('#f').onsubmit=async e=>{
 e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));
 try{const photo=await shrink(v.pic);delete v.pic;await addDoc(collection(db,'tickets'),{...v,photo,place:spot().slice(0,300),assetName:(data['assets'+v.amc]||[]).find(a=>a.id===v.asset).name,client:me.labels[v.amc],email:me.email,status:'Open',created:Date.now()});f.reset();alert('Ticket submitted')}catch(x){fail(x)}
};
