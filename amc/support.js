import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,setDoc,deleteDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
let me,stops=[],data={};
const names={assets:'Aapke assets',tickets:'Tickets',history:'Service history',payments:'Payments'};
const line={assets:a=>`<b>${esc(a.name)}</b><small>S/N ${esc(a.serial)} · Last service: ${esc(a.last||'abhi nahi')}</small>`,
 tickets:t=>`<b>${esc(t.subject)}</b><small>${esc(t.status)}${t.note?' · '+esc(t.note):''}</small>`,
 history:h=>`<b>${esc(h.name)}</b><div>${esc(h.work)}</div><small>${esc(h.date)}</small>`,
 payments:p=>`<b>₹${esc(p.amount)}</b><small>${esc(p.date)} · ${esc(p.mode)}</small>`};
function draw(){
 $('#list').innerHTML=Object.keys(names).filter(k=>me.perms.includes(k)).map(k=>{
  const rows=me.amc.flatMap(i=>(data[k+i]||[]).map(x=>`<div class="row"><div>${line[k](x)}<small>${esc(me.labels[i])} - ${esc(me.sites[i])}</small></div></div>`));
  return `<h3>${names[k]}</h3>${rows.join('')||'Abhi kuch nahi.'}`}).join('');
}
onAuthStateChanged(auth,async u=>{
 stops.splice(0).forEach(s=>s());data={};$('#list').innerHTML='';$('#f').hidden=true;
 if(!u)return;
 try{
  me=(await getDoc(doc(db,'users',u.email))).data();
  if(!me||!me.active||me.role!=='client')return;
  me.email=u.email;$('#msg').textContent='Namaste '+me.name;
  $('#f').hidden=!me.perms.includes('newticket');
  $('#f').elements.amc.innerHTML=me.amc.map(i=>`<option value="${esc(i)}">${esc(me.labels[i])} - ${esc(me.sites[i])}</option>`).join('');
  const a=new URLSearchParams(location.search).get('asset');if(a)$('#f').elements.subject.value=a.slice(0,100);
  draw();
  for(const k of Object.keys(names))if(me.perms.includes(k))for(const i of me.amc)
   stops.push(onSnapshot(query(collection(db,k),where('amc','==',i)),s=>{data[k+i]=s.docs.map(d=>d.data());draw()},fail));
 }catch(e){fail(e)}
});
$('#auth').onclick=()=>signOut(auth).catch(fail);
$('#f').onsubmit=async e=>{
 e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));
 try{await addDoc(collection(db,'tickets'),{...v,client:me.labels[v.amc],email:me.email,status:'Open',created:Date.now()});f.reset();alert('Ticket bhej diya gaya')}catch(x){fail(x)}
};
