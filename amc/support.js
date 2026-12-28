import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
let me,stop;
onAuthStateChanged(auth,async u=>{
 stop?.();me=null;$('#list').innerHTML='';$('#f').hidden=true;
 $('#auth').textContent=u?'Logout':'Google se login';
 if(!u){$('#msg').textContent='Ticket dalne ke liye login karein.';return}
 try{
  const s=await getDoc(doc(db,'clientUsers',u.email));
  if(!s.exists()){if((await getDoc(doc(db,'engineers',u.email))).exists())return location.replace('engineer.html');$('#msg').textContent='Ye Gmail kisi AMC se juda nahi hai. MSinfotech se sampark karein.';return}
  me={...s.data(),email:u.email};$('#msg').textContent=me.client;$('#f').hidden=false;
  const a=new URLSearchParams(location.search).get('asset');if(a)$('#f').elements.subject.value=a.slice(0,100);
  stop=onSnapshot(query(collection(db,'tickets'),where('email','==',u.email)),q=>{
   $('#list').innerHTML=q.docs.map(d=>d.data()).sort((a,b)=>b.created-a.created).map(t=>`<div class="row"><div><b>${esc(t.subject)}</b><div>${esc(t.status)}${t.note?' · '+esc(t.note):''}</div></div></div>`).join('')||'Abhi koi ticket nahi.';
  },fail);
 }catch(e){fail(e)}
});
$('#auth').onclick=()=>(auth.currentUser?signOut(auth):signInWithPopup(auth,new GoogleAuthProvider())).catch(fail);
$('#f').onsubmit=async e=>{
 e.preventDefault();const f=e.target;
 try{await addDoc(collection(db,'tickets'),{...Object.fromEntries(new FormData(f)),amc:me.amc,client:me.client,email:me.email,status:'Open',created:Date.now()});f.reset();alert('Ticket bhej diya gaya')}catch(x){fail(x)}
};
