import {updateDoc,getDocs} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {createUserWithEmailAndPassword} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {DOMAIN} from "./role.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,setDoc,deleteDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
const PERMS={assets:'View assets',tickets:'View tickets',newticket:'Raise tickets',history:'Service history',payments:'View payments'};
const base=id=>id.replace(DOMAIN,'').replace(/\+\d+$/,'');
let editing='',users=[],amcs=[],old=null;
const f=$('#f'),maker=getAuth(initializeApp(firebaseConfig,'maker'));
const STAFF={dashboard:'Dashboard and billing: view',billing:'Add payment, extra service, maintenance',amc_view:'AMC: view',amc_edit:'AMC: add, edit, delete',assets_view:'Assets: view',assets_edit:'Assets: add, edit, delete',tickets_view:'Tickets: view',tickets_edit:'Tickets: assign, close, delete',reports_view:'Reports, history, payments: view'};
let shown='';
const show=()=>{
 const r=f.elements.role.value;
 $('#client').hidden=r!=='client'&&r!=='staff';$('#locbox').hidden=r!=='client';
 if(r!==shown){shown=r;$('#perms').innerHTML=Object.entries(r==='staff'?STAFF:PERMS).map(([k,v])=>`<label class="chk"><input type="checkbox" name="perms" value="${k}" ${r==='client'&&k!=='payments'?'checked':''}>${v}</label>`).join('')}
};
show();
f.elements.role.onchange=show;
function draw(){
 $('#list').innerHTML=users.map(u=>`<div class="row"><div><b>${esc(u.name)}</b> <span class="tag">${esc(u.role)}${u.active?'':' (disabled)'}</span><div>${esc(base(u.id))}</div><small>${esc((u.amc||[]).map(i=>u.labels?.[i]+' - '+u.sites?.[i]).join(', '))}</small><small>${esc((u.perms||[]).map(p=>PERMS[p]||STAFF[p]).join(', '))}</small></div><div><button data-a="edit" data-id="${esc(u.id)}">Edit</button> <button data-a="pw" data-id="${esc(u.id)}">Set password</button> <button data-a="del" data-id="${esc(u.id)}">Delete</button></div></div>`).join('')||'No users yet.';
}
const stops=[];
onAuthStateChanged(auth,u=>{
 stops.splice(0).forEach(s=>s());if(!u)return;
 const err=e=>$('#list').textContent='Could not load data: '+e.message;
 stops.push(onSnapshot(collection(db,'users'),s=>{users=s.docs.map(d=>({id:d.id,...d.data()}));draw()},err));
 stops.push(onSnapshot(collection(db,'amc'),s=>{
  amcs=s.docs.map(d=>({id:d.id,...d.data()}));
  const on=new FormData(f).getAll('amc');
  $('#locs').innerHTML=amcs.map(a=>`<label class="chk"><input type="checkbox" name="amc" value="${a.id}" ${on.includes(a.id)?'checked':''}>${esc(a.client)} - ${esc(a.site)}</label>`).join('')||'Add an AMC first.';
 },err));
});
f.onsubmit=async e=>{
 e.preventDefault();
 const v=new FormData(f),isNew=!f.elements.username.readOnly,email=isNew?v.get('username').toLowerCase().trim()+DOMAIN:editing,pass=v.get('password'),r=v.get('role'),ids=r==='client'?v.getAll('amc'):[];
 if(r==='client'&&!ids.length)return alert('Select at least one location');
 const chosen=v.getAll('perms'),need={billing:'dashboard',amc_edit:'amc_view',assets_edit:'assets_view',tickets_edit:'tickets_view'};
 if(r==='staff'){for(const [a,b] of Object.entries(need))if(chosen.includes(a)&&!chosen.includes(b))chosen.push(b);if(!chosen.some(x=>x!=='billing'))return alert('Select at least one permission')}
 const pick=k=>Object.fromEntries(ids.map(i=>[i,amcs.find(a=>a.id===i)?.[k]||'']));
 if(isNew&&(users.some(u=>base(u.id)===base(email))||pass.length<8))return alert('Choose a new user name and a password of 8 or more characters');
 try{
  if(isNew){await createUserWithEmailAndPassword(maker,email,pass);await signOut(maker)}
  await setDoc(doc(db,'users',email),{name:v.get('name'),role:r,active:v.has('active'),amc:ids,labels:pick('client'),sites:pick('site'),perms:r==='client'||r==='staff'?chosen:[]});
  if(r==='engineer'&&v.has('active'))await setDoc(doc(db,'engineers',email),{name:v.get('name')});
  else await deleteDoc(doc(db,'engineers',email));
  f.reset();f.elements.username.readOnly=false;f.elements.password.disabled=false;shown='';show();
 }catch(x){fail(x)}
};
$('#list').onclick=async e=>{
 const {a,id}=e.target.dataset;if(!a)return;
 const u=users.find(x=>x.id===id);
 if(a==='pw')return setPassword(u);
 if(a==='del'){if(confirm('Delete '+id+'?'))try{await deleteDoc(doc(db,'users',id));await deleteDoc(doc(db,'engineers',id));await deleteDoc(doc(db,'logins',base(id)))}catch(x){fail(x)}return}
 f.reset();f.elements.name.value=u.name;editing=id;f.elements.username.value=base(id);f.elements.username.readOnly=true;f.elements.password.disabled=true;f.elements.role.value=u.role;f.elements.active.checked=u.active;
 shown='';show();
 for(const c of f.querySelectorAll('[name=amc]'))c.checked=u.amc.includes(c.value);
 for(const c of f.querySelectorAll('[name=perms]'))c.checked=u.perms.includes(c.value);
 show();f.scrollIntoView();
};

// doosre ka password browser se badla nahi ja sakta: naya login banakar purane ki permission hata dete hain
async function setPassword({id,...data}){
 const name=base(id),pass=prompt('New password for '+name+' (8 or more characters)');
 if(pass===null)return;if(pass.length<8)return alert('Password must be 8 or more characters');
 const next=name+'+'+Date.now()+DOMAIN;
 try{
  await createUserWithEmailAndPassword(maker,next,pass);await signOut(maker);
  await setDoc(doc(db,'users',next),data);
  await setDoc(doc(db,'logins',name),{email:next});
  if(data.role==='engineer'){
   await setDoc(doc(db,'engineers',next),{name:data.name});
   for(const c of ['tickets','assets'])for(const x of (await getDocs(collection(db,c))).docs)if(x.data().eng===id)await updateDoc(x.ref,{eng:next});
   await deleteDoc(doc(db,'engineers',id));
  }
  await deleteDoc(doc(db,'users',id));
  alert('Password changed for '+name);
 }catch(e){fail(e)}
}
