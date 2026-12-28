import {signInWithEmailAndPassword,multiFactor,getMultiFactorResolver,TotpMultiFactorGenerator as T} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,setDoc,deleteDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
import {role,home,DOMAIN} from "./role.js";
let resolver,secret,busy=false;
const say=t=>$('#msg').textContent=t;
const code=()=>$('#code').value.trim();
const step=t=>{$('#start').hidden=true;$('#otp').hidden=false;$('#code').focus();say(t)};
function go(r){
 const n=new URLSearchParams(location.search).get('next')||'';
 if(r==='admin'&&n==='shop')return location.replace('../admin.html');
 if(r==='admin'&&n==='shop2')return location.replace('../admin/panel.html');
 location.replace(/^[a-z]+\.html(\?.*)?$/.test(n)&&!n.startsWith('login')?n:home[r]);
}
async function enroll(u){
 const session=await multiFactor(u).getSession();
 secret=await T.generateSecret(session);
 $('#qr').innerHTML='';
 new QRCode($('#qr'),{text:secret.generateQrCodeUrl(u.email,'MSinfotech'),width:180,height:180});
 $('#key').textContent='Key: '+secret.secretKey;
 step('Google Authenticator app me QR scan karein, phir 6 digit code likhein.');
}
onAuthStateChanged(auth,async u=>{
 if(!u||busy)return;
 try{
  const r=await role(u);
  if(r==='enroll')return await enroll(u);
  if(!r){say('Is login ko permission nahi hai. MSinfotech se sampark karein.');return signOut(auth)}
  go(r);
 }catch(e){fail(e)}
});
function problem(e){
 if(e.code==='auth/multi-factor-auth-required'){resolver=getMultiFactorResolver(auth,e);return step('Authenticator app ka 6 digit code likhein.')}
 say(e.code==='auth/invalid-credential'?'User name ya password galat hai.':e.message);
}
$('#go').onclick=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(problem);
$('#pw').onsubmit=e=>{e.preventDefault();signInWithEmailAndPassword(auth,$('#user').value.trim().toLowerCase()+DOMAIN,$('#pass').value).catch(problem)};
$('#otp').onsubmit=async e=>{
 e.preventDefault();
 try{
  if(resolver){
   const hint=resolver.hints.find(h=>h.factorId===T.FACTOR_ID);
   await resolver.resolveSignIn(T.assertionForSignIn(hint.uid,code()));
  }else{
   busy=true;
   await multiFactor(auth.currentUser).enroll(T.assertionForEnrollment(secret,code()),'Authenticator');
   await signOut(auth);alert('2-step chalu ho gaya. Ab dobara login karein.');location.reload();
  }
 }catch(x){busy=false;say('Code sahi nahi hua: '+x.message)}
};
