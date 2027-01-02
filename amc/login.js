import {signInWithEmailAndPassword,multiFactor,getMultiFactorResolver,TotpMultiFactorGenerator as T} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,setDoc,deleteDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
import {role,home,DOMAIN} from "./role.js";
let resolver,busy=false,fresh=false;
sessionStorage.removeItem('amcOk');
const gp=new GoogleAuthProvider();gp.setCustomParameters({prompt:'select_account'});
const say=t=>$('#msg').textContent=t;
const code=()=>$('#code').value.trim();
const step=t=>{$('#start').hidden=true;$('#otp').hidden=false;$('#code').focus();say(t)};
function go(r){
 const n=new URLSearchParams(location.search).get('next')||'';
 location.replace(/^[a-z]+\.html(\?.*)?$/.test(n)&&!n.startsWith('login')?n:home[r]);
}
onAuthStateChanged(auth,async u=>{
 if(!u||busy)return;
 if(!fresh)return signOut(auth);
 try{
  const r=await role(u);
  if(!r){say((u.email.endsWith(DOMAIN)?'This user':u.email)+' has no access. Wrong login. Please contact MSinfotech.');return signOut(auth)}
  sessionStorage.setItem('amcOk','1');go(r);
 }catch(e){fail(e)}
});
function problem(e){
 if(e.code==='auth/multi-factor-auth-required'){resolver=getMultiFactorResolver(auth,e);return step('Enter the 6-digit code from your authenticator app.')}
 say(e.code==='auth/invalid-credential'?'Wrong user name or password.':e.message);
}
$('#go').onclick=()=>(fresh=true,say(''),signInWithPopup(auth,gp).catch(problem));
$('#pw').onsubmit=e=>{e.preventDefault();fresh=true;say('');(async n=>{const a=(await getDoc(doc(db,'logins',n))).data();await signInWithEmailAndPassword(auth,a?.email||n+DOMAIN,$('#pass').value)})($('#user').value.trim().toLowerCase()).catch(problem)};
$('#otp').onsubmit=async e=>{
 e.preventDefault();busy=true;
 try{
  const hint=resolver.hints.find(h=>h.factorId===T.FACTOR_ID);
  const {user}=await resolver.resolveSignIn(T.assertionForSignIn(hint.uid,code()));
  await multiFactor(user).unenroll(hint.uid);
  await signOut(auth);alert('2-step is now off. Please sign in again.');location.reload();
 }catch(x){busy=false;say('Code was not accepted: '+x.message)}
};
