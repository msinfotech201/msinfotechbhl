import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,setDoc,deleteDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
import {role,home,perms,PAGES} from "./role.js";
const need=document.body.dataset.role;
const login=()=>location.replace('login.html?next='+encodeURIComponent(location.pathname.split('/').pop()+location.search));
onAuthStateChanged(auth,async u=>{
 document.body.classList.remove('ok');
 if(!u)return login();
 if(!sessionStorage.getItem('amcOk'))return signOut(auth).then(login);
 try{const r=await role(u);
  if(r==='staff'&&need==='admin')return staff(u);
  if(r===need){document.body.classList.add('ok');const m=document.querySelector('#me');if(m)m.textContent=u.email.split('@msinfotech.user')[0].replace(/\+\d+$/,'')+' ('+r+')'}else if(r)location.replace(home[r]);else login()}catch(e){document.body.classList.add('ok');document.querySelector('main').textContent='Could not check your access: '+e.message}
});
// staff ko sirf permission wale page aur button dikhte hain
function staff(u){
 const file=location.pathname.split('/').pop()||'index.html',key=PAGES[file];
 if(!(key?perms.includes(key):file==='print.html'))return location.replace(home.staff);
 for(const a of document.querySelectorAll('nav a'))if(!perms.includes(PAGES[a.getAttribute('href')]))a.remove();
 for(const k of ['billing','amc_edit','assets_edit','tickets_edit'])if(!perms.includes(k))document.body.classList.add('no-'+k);
 const m=document.querySelector('#me');if(m)m.textContent=u.email.split('@msinfotech.user')[0].replace(/\+\d+$/,'')+' (staff)';
 document.body.classList.add('ok');
}
