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
