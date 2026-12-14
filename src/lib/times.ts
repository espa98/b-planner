import type {Entry} from "./types";
export type Track="plan"|"actual";
export const clock=(i:number)=>String(Math.floor(i/6)).padStart(2,"0")+":"+String(i%6*10).padStart(2,"0");
export function slot(time:string){
 const [h,m]=time.split(":").map(Number);
 return h*6+m/10;
}
export function summary(entries:Entry[]){
 const tasks=entries.filter(e=>e.kind==="todo");
 function minutes(track:Track){
 return entries.filter(e=>e.track===track&&e.timeClass==="focus").reduce((n,e)=>n+(slot(e.endTime!)-slot(e.startTime!))*10,0)
 }
 return "할 일 "+tasks.filter(e=>e.done).length+"/"+tasks.length+" 완료 · 집중 계획 "+minutes("plan")+"분 / 실천 "+minutes("actual")+"분";
}
export function replaceRange(entries:Entry[],date:string,track:Track,start:number,end:number,paint:Partial<Entry>|null){
 const now=new Date().toISOString();
 const create=(a:number,b:number,source:Partial<Entry>):Entry=>({
 title:"집중",...source,id:crypto.randomUUID(),date,track,kind:"timeblock",period:"day",done:false,deleted:false,updatedAt:now,startTime:clock(a),endTime:clock(b)
 });
 const result=entries.flatMap(e=>{
 if(e.deleted||e.date!==date||e.track!==track)return [e];
 const a=slot(e.startTime!),b=slot(e.endTime!);
 if(a>=end||b<=start)return [e];
 const pieces:Entry[]=[];
 if(a<start)pieces.push(create(a,start,e));
 if(b>end)pieces.push(create(end,b,e));
 return pieces;
 });
 if(paint)result.push(create(start,end,paint));
 return result;
}
