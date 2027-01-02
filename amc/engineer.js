import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,updateDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
let me,stops=[],data={tickets:[],assets:[]};
const day=()=>new Date().toLocaleDateString('en-CA');
function draw(){
 const row=(k,x,h)=>`<div class="row"><div>${h}</div><button data-k="${k}" data-id="${x.id}">Close ticket</button></div>`;
 $('#list').innerHTML='<h3>My tickets</h3>'+(data.tickets.filter(t=>t.status!=='Resolved').map(t=>row('tickets',t,`<b>${esc(t.client)}: ${esc(t.subject)}</b><div>${esc(t.details)}</div>${t.priority==='Urgent'?'<b class="bad">URGENT</b>':''}${t.photo?`<details><summary>View photo</summary><img class="pic" src="${esc(t.photo)}" alt="Problem photo"></details>`:''}<small><b>${t.status==='In progress'?'Work in progress':'Open'}</b></small><small>${esc(t.assetName||'')} · ${esc(t.place||t.site)}</small>`)).join('')||'No tickets.')
 ; return;
 $('#list').innerHTML+='<h3>My service jobs</h3>'+(data.assets.map(a=>row('assets',a,`<b>${esc(a.client)}: ${esc(a.name)}</b><small>${esc(a.site)} · S/N ${esc(a.serial)} · Last service: ${esc(a.last||'not yet')} · Every ${esc(a.every)} months</small>`)).join('')||'No service jobs.');
}
onAuthStateChanged(auth,async u=>{
 stops.forEach(f=>f());stops=[];data={tickets:[],assets:[]};$('#list').innerHTML='';me=u?.email;
 $('#auth').textContent=u?'Logout':'Sign in with Google';
 if(!u){$('#msg').textContent='Sign in to see your work.';return}
 try{
  const s=await getDoc(doc(db,'engineers',me));
  if(!s.exists()){$('#msg').textContent='This account is not in the engineer list.';return}
  $('#msg').textContent=s.data().name;
  stops=['tickets','assets'].map(k=>onSnapshot(query(collection(db,k),where('eng','==',me)),q=>{data[k]=q.docs.map(d=>({id:d.id,...d.data()}));draw()},fail));
 }catch(e){fail(e)}
});
$('#auth').onclick=()=>(auth.currentUser?signOut(auth):signInWithPopup(auth,new GoogleAuthProvider())).catch(fail);
$('#list').onclick=async e=>{
 const {k,id}=e.target.dataset;if(!k)return;
 const x=data[k].find(y=>y.id===id),work=prompt('What work was done?');if(!work)return;
 const part=prompt('Which part was replaced? (optional)')||'';
 try{
  await addDoc(collection(db,'history'),{amc:x.amc,asset:k==='assets'?id:'',name:x.name||x.subject,client:x.client,eng:me,work,part,date:day(),at:Date.now()});
  await updateDoc(doc(db,k,id),k==='assets'?{last:day()}:{status:'Resolved',note:work+(part?' · Part: '+part:'')+' · Closed on '+day()});
 }catch(err){fail(err)}
};
