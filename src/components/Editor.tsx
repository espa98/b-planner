"use client";
import {useRef,useState} from "react";
import {actions,liveEntries,usePlanner} from "@/lib/store";
import {CATEGORIES,THEMES} from "@/lib/theme";
import type {Entry,CategoryId,PlannerData} from "@/lib/types";
import {diffDays,MAX_REPEAT,REPEATS,type Repeat,type Scope} from "@/lib/events";
export function Editor({date,entry}:{date:string;entry?:Entry}){
 const modal=useRef<HTMLDialogElement>(null);
 const data=usePlanner();
 const [kind,setKind]=useState(entry?.kind||"event");
 const [repeat,setRepeat]=useState<Repeat>("none");
 const scope=useRef<HTMLSelectElement>(null);
 const close=()=>{setRepeat("none");modal.current?.close()};
 return <><button className={entry?"text-xs underline":"pill"} aria-label={entry?entry.title+" 수정":"빠른 기록"} onClick={()=>modal.current?.showModal()}>{entry?"수정":"＋ 기록"}</button>
 <dialog ref={modal} className="editBox">
 <form key={entry?.updatedAt||date} onSubmit={ev=>{
 ev.preventDefault();
 const form=new FormData(ev.currentTarget);
 const val=(k:string)=>String(form.get(k)||"").trim();
 const title=val("title"),date=val("date"),startTime=val("start")||undefined,endTime=val("end")||undefined;
 if(!title)return alert("내용을 입력하세요.");
 const until=val("until"),last=val("endDate");
 if(last&&last<date)return alert("종료일은 시작일보다 빠를 수 없습니다.");
 const endDate=last>date?last:undefined;
 if(endDate&&diffDays(date,endDate)>366)return alert("기간은 1년까지 정할 수 있어요.");
 if(endTime&&(!startTime||(!endDate&&startTime>=endTime)))return alert("종료 시각은 시작 시각보다 늦어야 합니다. 자정을 넘기면 종료일을 다음 날로 정하세요.");
 const rule=kind==="event"?repeat:"none";
 if(rule!=="none"){
 if(until<date)return alert("반복 종료일은 시작일 이후로 정하세요.");
 const gap={daily:1,weekdays:1,weekly:7,biweekly:14,monthly:28,yearly:365}[rule];
 if(endDate&&diffDays(date,endDate)>=gap)return alert("일정 기간이 반복 간격보다 길어 서로 겹칩니다.");
 }
 const priority=val("important")?"high" as const:"normal" as const;
 if(priority==="high"&&data&&liveEntries(data).filter(e=>e.date===date&&e.kind==="todo"&&e.priority==="high"&&e.id!==entry?.id).length>=3)return alert("핵심 할 일은 하루 3개까지 선택할 수 있어요.");
 const patch={kind,title:kind==="memo"?title.slice(0,32):title,body:kind==="memo"?title:entry?.body,date,endDate,startTime,endTime,priority,category:val("category") as CategoryId,pinned:!!val("pinned")};
 if(rule!=="none"){
 const made=entry?actions.repeatExisting(entry.id,patch,rule,until):actions.addRepeated(patch,rule,until);
 if(!made)return alert("반복은 한 번에 "+MAX_REPEAT+"회까지 만들 수 있어요. 반복 종료일을 앞당겨 주세요.");
 }else if(entry)actions.editSeries(entry.id,patch,(scope.current?.value||"one") as Scope);
 else actions.addEntry(patch);
 ev.currentTarget.reset();close();
 }}>
 <h2>{entry?"기록 수정":"빠른 기록"}</h2>
 {!entry&&<select aria-label="기록 유형" value={kind} onChange={ev=>setKind(ev.target.value as Entry["kind"])}><option value="event">일정</option><option value="todo">할 일</option><option value="memo">메모</option></select>}
 <textarea required aria-label="내용" name="title" placeholder="내용을 적어 보세요" defaultValue={entry?.body||entry?.title}/>
 <input type="date" aria-label="날짜" name="date" required defaultValue={entry?.date||date}/>
 {kind==="event"&&<><div className="flex gap-1"><input type="time" aria-label="시작" name="start" defaultValue={entry?.startTime}/><input type="time" aria-label="종료" name="end" defaultValue={entry?.endTime==="24:00"?"":entry?.endTime}/></div>
 <label className="grid gap-1 text-sm">종료일 (여러 날 일정)<input type="date" name="endDate" defaultValue={entry?.endDate}/></label>
 {!entry?.seriesId&&<select aria-label="반복" value={repeat} onChange={ev=>setRepeat(ev.target.value as Repeat)}>{Object.entries(REPEATS).map(([k,n])=><option key={k} value={k}>{n}</option>)}</select>}
 {repeat!=="none"&&<label className="grid gap-1 text-sm">반복 종료일<input type="date" name="until" required/></label>}</>}
 {entry?.seriesId&&<label className="grid gap-1 text-sm">반복 일정: 적용 범위<select ref={scope} defaultValue="one"><option value="one">이 일정만</option><option value="following">이 일정과 이후</option><option value="all">전체 반복</option></select></label>}
 {kind==="todo"&&<label><input type="checkbox" name="important" defaultChecked={entry?.priority==="high"}/> 오늘의 핵심</label>}
 {kind==="memo"&&<label><input type="checkbox" name="pinned" defaultChecked={entry?.pinned}/> 홈에 고정</label>}
 <select aria-label="분류" name="category" defaultValue={entry?.category||"personal"}>{Object.entries(CATEGORIES).map(([k,c])=><option key={k} value={k}>{c.name}</option>)}</select>
 <div className="flex gap-2"><button type="button" className="pill" onClick={close}>취소</button><button className="pill">저장</button>
 {entry&&<button type="button" className="pill ml-auto" onClick={()=>{actions.deleteSeries(entry.id,(scope.current?.value||"one") as Scope);close()}}>삭제</button>}</div>
 </form></dialog></>
}
function valid(d:PlannerData){
 if(d?.version!==1||!THEMES.some(t=>t.id===d.settings?.theme)||![0,1].includes(d.settings.weekStartsOn)||!d.dayLogs||!Array.isArray(d.entries)||!Array.isArray(d.stickers))return false;
 if(![d.settings.hidden,d.settings.blocks].every(x=>x===undefined||Array.isArray(x)&&x.every(k=>typeof k==="string")))return false;
 return d.entries.every(e=>e&&typeof e.id==="string"&&typeof e.title==="string"&&typeof e.updatedAt==="string"&&typeof e.date==="string"&&(!e.endDate||(typeof e.endDate==="string"&&e.endDate>=e.date))&&(!e.seriesId||typeof e.seriesId==="string")&&(!e.category||Object.hasOwn(CATEGORIES,e.category))&&(!e.track||(["actual","plan"].includes(e.track)&&/^([01]\d|2[0-3]):[0-5]0$/.test(e.startTime||"")&&/^(([01]\d|2[0-3]):[0-5]0|24:00)$/.test(e.endTime||"")&&e.startTime!<e.endTime!)))&&d.stickers.every(s=>s&&typeof s.id==="string"&&typeof s.x==="number"&&typeof s.y==="number");
}
export function Library({data}:{data:PlannerData}){
 const [q,setQ]=useState("");
 return <section className="journal paper"><h1>메모와 설정</h1>
 <details><summary>기기 저장 · 백업 · 휴지통</summary>
 <div className="my-4 flex flex-wrap gap-2"><button className="pill" onClick={()=>{
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"}));a.download="B-Planner-"+Date.now()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }}>JSON 내려받기</button>
 <label className="pill cursor-pointer">백업 복원<input type="file" hidden accept=".json" onChange={async ev=>{
 const file=ev.target.files?.[0];ev.target.value="";if(!file)return;
 try{const next=JSON.parse(await file.text());if(!valid(next))throw Error();
 if(confirm("기존 기록을 백업의 "+next.entries.length+"건으로 교체할까요?"))actions.restore(next)
 }catch{alert("유효한 B-Planner 백업이 아닙니다.")}}}/></label>
 <button className="pill" onClick={()=>{if(confirm("빈 플래너로 시작할까요? 현재 기록과 스티커가 모두 지워집니다. 먼저 백업을 확인하세요."))actions.restore({...data,entries:[],stickers:[],dayLogs:{}})}}>빈 플래너로 시작</button></div>
 {data.entries.filter((e,i,all)=>e.deleted&&(!e.seriesId||all.findIndex(x=>x.deleted&&x.seriesId===e.seriesId)===i)).map(e=>{
 const count=e.seriesId?data.entries.filter(x=>x.deleted&&x.seriesId===e.seriesId).length:1;
 return <div className="record" key={e.id}>{e.date} {e.title}{count>1&&" (반복 "+count+"건)"}<button onClick={()=>e.seriesId?actions.restoreSeries(e.seriesId):actions.updateEntry(e.id,{deleted:false})}>복원</button></div>})}</details>
 <input type="search" placeholder="메모 검색" className="rounded-lg bg-white p-3" value={q} onChange={e=>setQ(e.target.value)}/>
 {liveEntries(data).filter(e=>e.kind==="memo"&&(e.body||e.title).includes(q)).sort((a,b)=>b.date.localeCompare(a.date)).map(e=><article className="blockBox" key={e.id}><small>{e.period==="month"?e.date.slice(0,7):e.date}</small><p className="whitespace-pre-wrap">{e.body||e.title}</p>
 <div className="flex gap-3 text-sm">{e.period==="day"&&<Editor date={e.date} entry={e}/>}<button onClick={()=>actions.updateEntry(e.id,{pinned:!e.pinned})}>{e.pinned?"고정 해제":"홈 고정"}</button><button onClick={()=>actions.deleteEntry(e.id)}>휴지통</button></div></article>)}</section>
}
