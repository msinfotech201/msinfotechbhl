export const today=()=>new Date().toLocaleDateString('en-CA');
const sum=a=>a.reduce((s,x)=>s+(Number(x.amount)||0),0);
const next=m=>{let [y,n]=m.split('-').map(Number);return n===12?`${y+1}-01`:`${y}-${String(n+1).padStart(2,'0')}`};
export function ledger(c,assets,extras,payments){
 const now=today(),cur=now.slice(0,7),mine=a=>a.filter(x=>x.amc===c.id);
 const as=mine(assets),ex=mine(extras),pay=mine(payments);
 const at=m=>as.filter(a=>(a.from||c.start).slice(0,7)<=m);
 let before=0;
 const running=m=>m>=c.start.slice(0,7)&&(m<c.end.slice(0,7)||(m===c.end.slice(0,7)&&c.end.slice(8)>c.start.slice(8)));
 for(let m=c.start.slice(0,7);m<cur;m=next(m))if(running(m))before+=sum(at(m));
 before+=sum(ex.filter(x=>x.date.slice(0,7)<cur));
 const items=running(cur)?at(cur):[],extra=ex.filter(x=>x.date.slice(0,7)===cur);
 const month=sum(items),extraSum=sum(extra),paid=sum(pay);
 const [y,m]=cur.split('-').map(Number),day=Math.min(Number(c.payDay)||Number(c.start.slice(8)),new Date(y,m,0).getDate());
 return {items,extra,month,extraSum,previous:before-paid,due:before+month+extraSum-paid,
  received:sum(pay.filter(p=>p.date.slice(0,7)===cur)),dueDate:`${cur}-${String(day).padStart(2,'0')}`,
  pmDue:running(cur)&&(c.pmLast||'').slice(0,7)!==cur};
}
