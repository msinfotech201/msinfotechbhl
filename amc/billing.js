export const today=()=>new Date().toLocaleDateString('en-CA');
const sum=a=>a.reduce((s,x)=>s+(Number(x.amount)||0),0);
const r2=n=>Math.round(n*100)/100;
const next=m=>{let [y,n]=m.split('-').map(Number);return n===12?`${y+1}-01`:`${y}-${String(n+1).padStart(2,'0')}`};
export function ledger(c,assets,extras,payments){
 const now=today(),cur=now.slice(0,7),mine=a=>a.filter(x=>x.amc===c.id);
 const as=mine(assets),ex=mine(extras),pay=mine(payments);
 const at=d=>as.filter(a=>(a.from||c.start)<=d);
 // Bill har mahine ki 1 tareekh ko: 1 tareekh start ke baad aur expiry se pehle ho
 const billed=m=>m+'-01'>=c.start&&m+'-01'<c.end;
 let before=0,first=c.start.slice(0,7);
 if(!billed(first))first=next(first);
 for(let m=first;m<cur;m=next(m))if(billed(m))before+=sum(at(m+'-01'))/12;
 before+=sum(ex.filter(x=>x.date.slice(0,7)<cur));
 const items=billed(cur)?at(cur+'-01'):[],extra=ex.filter(x=>x.date.slice(0,7)===cur);
 const month=sum(items)/12,extraSum=sum(extra);
 const received=sum(pay.filter(p=>p.date.slice(0,7)===cur)),previous=before-sum(pay.filter(p=>p.date.slice(0,7)<cur));
 const active=c.start<=now&&now<=c.end,n=(billed(cur)?cur:first>cur?first:next(cur))+'-01',billDate=n<c.end?n:'AMC ended';
 return {items,extra,month:r2(month),extraSum,previous:r2(previous),received,due:r2(previous+month+extraSum-received),billDate,
  monthly:r2(sum(as)/12),yearly:sum(as),assets:as,pmDue:active&&(c.pmLast||'').slice(0,7)!==cur};
}

// Mahine-wise hisab: jama payment sabse purane baaki mahine me pehle lagti hai
export function monthly(c,assets,extras,payments){
 const cur=today().slice(0,7),mine=a=>a.filter(x=>x.amc===c.id),as=mine(assets),ex=mine(extras);
 const bill={},add=(m,k,v)=>{(bill[m]??={amc:0,extra:0})[k]+=v};
 let [y,n]=c.start.slice(0,7).split('-').map(Number);
 for(;;){
  const m=`${y}-${String(n).padStart(2,'0')}`,d=m+'-01';
  if(m>cur||d>=c.end)break;
  if(d>=c.start)add(m,'amc',sum(as.filter(a=>(a.from||c.start)<=d))/12);
  if(++n>12){n=1;y++}
 }
 for(const x of ex)add(x.date.slice(0,7),'extra',Number(x.amount)||0);
 const r=v=>Math.round(v*100)/100;
 const pay=mine(payments);
 let ep=sum(pay.filter(p=>p.type==='Extra')),ap=sum(pay)-ep;
 const rows=Object.keys(bill).sort().map(m=>({m,amc:r(bill[m].amc),extra:r(bill[m].extra),total:r(bill[m].amc+bill[m].extra),a:0,e:0}));
 const take=(key,field,money)=>{for(const x of rows){const v=Math.min(money,x[field]-x[key]);x[key]+=v;money-=v}return money};
 ap=take('a','amc',ap);ep=take('e','extra',ep);
 const advance=r(take('a','amc',ep)+take('e','extra',ap));
 for(const x of rows){x.paid=r(x.a+x.e);x.due=r(x.total-x.paid)}
 return {rows,advance};
}
