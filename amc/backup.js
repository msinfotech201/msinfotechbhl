import {getAuth,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,getDocs,doc,setDoc} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const all=async c=>(await getDocs(collection(db,c))).docs.map(x=>({id:x.id,...x.data()}));
const fail=e=>alert('Error: '+e.message);
const save=(text,name,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()};
const KEYS=['amc','assets','tickets','history','payments','extras','users','engineers','logins'];
$('#backup').onclick=async()=>{try{
 const data={};for(const k of KEYS)data[k]=await all(k);
 save(JSON.stringify(data),`amc-backup-${new Date().toLocaleDateString('en-CA')}.json`,'application/json');
}catch(e){fail(e)}};
$('#restore').onchange=async e=>{try{
 const data=JSON.parse(await e.target.files[0].text());
 if(!confirm('Restore this backup? Records with the same ID will be overwritten.'))return;
 for(const k of KEYS)for(const {id,...v} of data[k]||[])await setDoc(doc(db,k,id),v);
 alert('Backup restored');
}catch(x){fail(x)}finally{e.target.value=''}};
