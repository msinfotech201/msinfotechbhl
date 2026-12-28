import {multiFactor} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,setDoc,deleteDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
const SUPER=['msinfotech.bhilwara@gmail.com'];
export const DOMAIN='@msinfotech.user';
export async function role(u){
 const m=u.email,by=u.providerData[0]?.providerId;
 if(by==='google.com')return SUPER.includes(m)?(multiFactor(u).enrolledFactors.length?'admin':'enroll'):null;
 if(by!=='password'||!m.endsWith(DOMAIN))return null;
 const p=(await getDoc(doc(db,'users',m))).data();
 return p?.active&&p.role!=='admin'?p.role:null;
}
export const home={admin:'index.html',engineer:'engineer.html',client:'support.html'};
