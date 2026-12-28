import {createUserWithEmailAndPassword} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {DOMAIN} from "./role.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,setDoc,deleteDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
const PERMS={assets:'Assets dekhna',tickets:'Tickets dekhna',newticket:'Ticket dalna',history:'Service history',payments:'Payments dekhna'};
let users=[],amcs=[],old=null;
const f=$('#f'),maker=getAuth(initializeApp(firebaseConfig,'maker'));
$('#perms').innerHTML=Object.entries(PERMS).map(([k,v])=>`<label class="chk"><input type="checkbox" name="perms" value="${k}" ${k!=='payments'?'checked':''}>${v}</label>`).join('');
const show=()=>$('#client').hidden=f.elements.role.value!=='client';
f.elements.role.onchange=show;
function draw(){
 $('#list').innerHTML=users.map(u=>`<div class="row"><div><b>${esc(u.name)}</b> <span class="tag">${esc(u.role)}${u.active?'':' (band)'}</span><div>${esc(u.id.replace(DOMAIN,''))}</div><small>${esc((u.amc||[]).map(i=>u.labels?.[i]+' - '+u.sites?.[i]).join(', '))}</small><small>${esc((u.perms||[]).map(p=>PERMS[p]).join(', '))}</small></div><div><button data-a="edit" data-id="${esc(u.id)}">Edit</button> <button data-a="del" data-id="${esc(u.id)}">Delete</button></div></div>`).join('')||'Abhi koi user nahi.';
}
const stops=[];
onAuthStateChanged(auth,u=>{
 stops.splice(0).forEach(s=>s());if(!u)return;
 const err=e=>$('#list').textContent='Data load nahi hua: '+e.message;
 stops.push(onSnapshot(collection(db,'users'),s=>{users=s.docs.map(d=>({id:d.id,...d.data()}));draw()},err));
 stops.push(onSnapshot(collection(db,'amc'),s=>{
  amcs=s.docs.map(d=>({id:d.id,...d.data()}));
  const on=new FormData(f).getAll('amc');
  $('#locs').innerHTML=amcs.map(a=>`<label class="chk"><input type="checkbox" name="amc" value="${a.id}" ${on.includes(a.id)?'checked':''}>${esc(a.client)} - ${esc(a.site)}</label>`).join('')||'Pehle AMC jodein.';
 },err));
});
f.onsubmit=async e=>{
 e.preventDefault();
 const v=new FormData(f),email=v.get('username').toLowerCase().trim()+DOMAIN,isNew=!f.elements.username.readOnly,pass=v.get('password'),r=v.get('role'),ids=r==='client'?v.getAll('amc'):[];
 if(r==='client'&&!ids.length)return alert('Kam se kam ek location chunein');
 const pick=k=>Object.fromEntries(ids.map(i=>[i,amcs.find(a=>a.id===i)?.[k]||'']));
 if(isNew&&(users.some(u=>u.id===email)||pass.length<8))return alert('Naya user name chunein aur 8+ akshar ka password dein');
 try{
  if(isNew){await createUserWithEmailAndPassword(maker,email,pass);await signOut(maker)}
  await setDoc(doc(db,'users',email),{name:v.get('name'),role:r,active:v.has('active'),amc:ids,labels:pick('client'),sites:pick('site'),perms:r==='client'?v.getAll('perms'):[]});
  if(r==='engineer'&&v.has('active'))await setDoc(doc(db,'engineers',email),{name:v.get('name')});
  else await deleteDoc(doc(db,'engineers',email));
  f.reset();f.elements.username.readOnly=false;f.elements.password.disabled=false;show();
 }catch(x){fail(x)}
};
$('#list').onclick=async e=>{
 const {a,id}=e.target.dataset;if(!a)return;
 const u=users.find(x=>x.id===id);
 if(a==='del'){if(confirm(id+' ko delete karein?'))try{await deleteDoc(doc(db,'users',id));await deleteDoc(doc(db,'engineers',id))}catch(x){fail(x)}return}
 f.reset();f.elements.name.value=u.name;f.elements.username.value=id.replace(DOMAIN,'');f.elements.username.readOnly=true;f.elements.password.disabled=true;f.elements.role.value=u.role;f.elements.active.checked=u.active;
 for(const c of f.querySelectorAll('[name=amc]'))c.checked=u.amc.includes(c.value);
 for(const c of f.querySelectorAll('[name=perms]'))c.checked=u.perms.includes(c.value);
 show();f.scrollIntoView();
};
const t=new Date().toLocaleDateString('en-CA'),next=new Date(Date.now()+365*864e5).toLocaleDateString('en-CA');
const DEMO=[];
for(const [n,site] of [[1,'Bhilwara office'],[2,'Chittorgarh branch']]){
 const id='demo-amc-'+n,client='Demo School '+n;
 DEMO.push(['amc',id,{client,site,phone:'',start:t,end:next,amount:12000}]);
 for(const [k,name] of [['a','Computer'],['b','Printer']])DEMO.push(['assets',`demo-asset-${n}${k}`,{amc:id,client,site,name:`Demo ${name} ${n}`,serial:`DEMO-${n}${k}`,first:t,every:3}]);
 DEMO.push(['tickets','demo-ticket-'+n,{amc:id,client,subject:'Demo: printer print nahi kar raha',details:'Ye demo entry hai',email:'demo@example.com',status:'Open',created:Date.now()}]);
 DEMO.push(['history','demo-history-'+n,{amc:id,client,asset:'demo-asset-'+n+'a',name:'Demo Computer '+n,work:'Demo service',part:'',eng:'',date:t,at:Date.now()}]);
}
$('#demo').onclick=()=>Promise.all(DEMO.map(([c,i,d])=>setDoc(doc(db,c,i),d))).then(()=>alert('Demo entries jud gayi'),fail);
$('#undemo').onclick=()=>confirm('Saari demo entries hatayein?')&&Promise.all(DEMO.map(([c,i])=>deleteDoc(doc(db,c,i)))).then(()=>alert('Demo entries hat gayi'),fail);
