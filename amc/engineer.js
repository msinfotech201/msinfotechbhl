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
 const row=(k,x,h)=>`<div class="row"><div>${h}</div><button data-k="${k}" data-id="${x.id}">Ho gaya</button></div>`;
 $('#list').innerHTML='<h3>Mere tickets</h3>'+(data.tickets.filter(t=>t.status!=='Resolved').map(t=>row('tickets',t,`<b>${esc(t.client)}: ${esc(t.subject)}</b><div>${esc(t.details)}</div><small>${esc(t.site)}</small>`)).join('')||'Koi ticket nahi.')
 +'<h3>Meri service</h3>'+(data.assets.map(a=>row('assets',a,`<b>${esc(a.client)}: ${esc(a.name)}</b><small>${esc(a.site)} · S/N ${esc(a.serial)} · Last service: ${esc(a.last||'abhi nahi')} · Har ${esc(a.every)} mahine</small>`)).join('')||'Koi service nahi.');
}
onAuthStateChanged(auth,async u=>{
 stops.forEach(f=>f());stops=[];data={tickets:[],assets:[]};$('#list').innerHTML='';me=u?.email;
 $('#auth').textContent=u?'Logout':'Google se login';
 if(!u){$('#msg').textContent='Apna kaam dekhne ke liye login karein.';return}
 try{
  const s=await getDoc(doc(db,'engineers',me));
  if(!s.exists()){$('#msg').textContent='Ye Gmail engineer list mein nahi hai.';return}
  $('#msg').textContent=s.data().name;
  stops=['tickets','assets'].map(k=>onSnapshot(query(collection(db,k),where('eng','==',me)),q=>{data[k]=q.docs.map(d=>({id:d.id,...d.data()}));draw()},fail));
 }catch(e){fail(e)}
});
$('#auth').onclick=()=>(auth.currentUser?signOut(auth):signInWithPopup(auth,new GoogleAuthProvider())).catch(fail);
$('#list').onclick=async e=>{
 const {k,id}=e.target.dataset;if(!k)return;
 const x=data[k].find(y=>y.id===id),work=prompt('Kya kaam kiya?');if(!work)return;
 const part=prompt('Kaunsa part badla? (khali chhod sakte hain)')||'';
 try{
  await addDoc(collection(db,'history'),{amc:x.amc,asset:k==='assets'?id:'',name:x.name||x.subject,client:x.client,eng:me,work,part,date:day(),at:Date.now()});
  await updateDoc(doc(db,k,id),k==='assets'?{last:day()}:{status:'Resolved',note:work});
 }catch(err){fail(err)}
};
