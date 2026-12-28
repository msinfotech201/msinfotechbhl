import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,addDoc,doc,getDoc,getDocs,setDoc,query,where,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fail=e=>alert('Error: '+e.message);
const day=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const date=v=>v instanceof Date?day(new Date(+v+432e5)):/^\d{4}-\d{2}-\d{2}$/.test(String(v).trim())?String(v).trim():'';
const all=async c=>(await getDocs(collection(db,c))).docs.map(d=>({id:d.id,...d.data()}));
const book=sheets=>{const w=XLSX.utils.book_new();for(const [n,r] of sheets)XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet(r),n);return w};
$('#export').onclick=async()=>{try{const s=[];for(const c of ['amc','assets','tickets','history','payments','engineers'])s.push([c,await all(c)]);XLSX.writeFile(book(s),'msinfotech-backup.xlsx')}catch(e){fail(e)}};
$('#template').onclick=()=>XLSX.writeFile(book([['AMC',[{client:'ABC School',site:'Bhilwara',phone:'',users:'',start:'2026-04-01',end:'2027-03-31',amount:12000}]],['Assets',[{client:'ABC School',name:'PC-1',serial:'SN001',first:'2027-01-10',every:3}]]]),'import-template.xlsx');
$('#file').onchange=async e=>{
 const file=e.target.files[0];if(!file||!confirm('Import shuru karein? Template wali example row hata di hai na?'))return;
 try{
  const w=XLSX.read(await file.arrayBuffer(),{cellDates:true}),rows=n=>w.Sheets[n]?XLSX.utils.sheet_to_json(w.Sheets[n],{defval:''}):[];
  const amc=await all('amc'),assets=await all('assets'),skip=[];let n=0;
  const find=c=>amc.filter(x=>x.client.toLowerCase()===String(c).trim().toLowerCase()).sort((a,b)=>b.end.localeCompare(a.end))[0];
  for(const [i,r] of rows('AMC').entries()){
   const v={client:String(r.client).trim(),site:String(r.site),phone:String(r.phone),users:String(r.users).toLowerCase(),start:date(r.start),end:date(r.end),amount:Number(r.amount)||0};
   if(!v.client||!v.start||!v.end||v.end<v.start||amc.some(x=>x.client===v.client&&x.start===v.start)){skip.push('AMC row '+(i+2));continue}
   const ref=await addDoc(collection(db,'amc'),v);amc.push({id:ref.id,...v});n++;
   for(const m of v.users.split(',').map(x=>x.trim()).filter(Boolean))await setDoc(doc(db,'clientUsers',m),{amc:ref.id,client:v.client});
  }
  for(const [i,r] of rows('Assets').entries()){
   const c=find(r.client),v={amc:c?.id,name:String(r.name).trim(),serial:String(r.serial),first:date(r.first),every:Number(r.every)||3};
   if(!c||!v.name||!v.first||assets.some(x=>x.amc===v.amc&&x.name===v.name&&x.serial===v.serial)){skip.push('Assets row '+(i+2));continue}
   await addDoc(collection(db,'assets'),v);assets.push(v);n++;
  }
  $('#msg').textContent=`${n} record import hue.`+(skip.length?' Chhode gaye (galat ya pehle se maujood): '+skip.join(', '):'');
 }catch(x){fail(x)}
 e.target.value='';
};
