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
 if(by==='google.com')return SUPER.includes(m)?'admin':null;
 if(by!=='password'||!m.endsWith(DOMAIN))return null;
 const p=(await getDoc(doc(db,'users',m))).data();
 if(!p?.active)return null;
 if(p.role==='staff'){perms=p.perms||[];home.staff=Object.keys(PAGES).find(f=>perms.includes(PAGES[f]));return home.staff?'staff':null}
 return p.role;
}
export let perms=[];
export const PAGES={'index.html':'dashboard','amc.html':'amc_view','assets.html':'assets_view','tickets.html':'tickets_view','reports.html':'reports_view','history.html':'reports_view','payments.html':'reports_view'};
export const home={admin:'index.html',engineer:'engineer.html',client:'support.html'};
