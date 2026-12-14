"use client";
import {useState} from "react";
import {addDays, addMonths, fromKey, monthGrid, pad, startOfWeek, weekdayLabels, WEEKDAYS} from "@/lib/date";
import {actions,liveEntries} from "@/lib/store";
import type {Entry,PlannerData} from "@/lib/types";
import {AddLine} from "./DailyView";
import {StickerTray,StickerLayer} from "./StickerLayer";
import {summary} from "@/lib/times";
import {byTime,occursOn,overlaps,spanOf,timeLabel} from "@/lib/events";

type Props={data:PlannerData; date:string; today:string; onDate:(d:string)=>void; openDay:(d:string)=>void; openMonth:(d:string)=>void};
function Rows({items,move,day}:{items:Entry[];move?:string;day?:string}){
 return <>{items.map(e=><div className="record" key={e.id}>
 {["todo","goal"].includes(e.kind)&&<input type="checkbox" aria-label={e.title} checked={e.done} onChange={()=>actions.updateEntry(e.id,{done:!e.done})}/>}
 <span className={e.done?"line-through opacity-60":""}>{day&&spanOf(e)?timeLabel(e,day):e.startTime} {e.priority==="high"?"★ ":""}{e.kind==="memo"?e.body||e.title:e.title}</span>
 {move&&<button onClick={()=>moveTodo(e,move)}>오늘로</button>}
 </div>)}{!items.length&&<p className="py-2 text-sm text-stone-500">기록 없음</p>}</>
}
export function moveTodo(e:Entry,date:string){
 actions.moveEntry(e.id,{date});
}
function Goals({data,date,period}:{data:PlannerData;date:string;period:"week"|"year"}){
 return <section className="blockBox"><h3>{period==="week"?"이번 주":"올해"} 목표</h3>
 <Rows items={liveEntries(data).filter(e=>e.kind==="goal"&&e.period===period&&e.date===date)}/>
 <AddLine placeholder="+ 목표 추가" onAdd={title=>actions.addEntry({title,date,period,kind:"goal"})}/></section>
}
function Mini({data,date,today,openDay,openMonth}:Props){
 const days=monthGrid(date,data.settings.weekStartsOn);
 return <div><button className="mb-2 font-bold" onClick={()=>openMonth(date)}>{Number(date.slice(5,7))}월 ↗</button>
 <div className="grid grid-cols-7 text-center text-xs">{weekdayLabels(data.settings.weekStartsOn).map(l=><b key={l}>{l}</b>)}
 {days.map(d=><button key={d} aria-label={d} disabled={d.slice(0,7)!==date.slice(0,7)} className={"rounded-full py-1 disabled:invisible "+(d===today?"bg-[var(--accent)]":liveEntries(data).some(e=>e.period==="day"&&occursOn(e,d))?"underline underline-offset-2":"")} onClick={()=>openDay(d)}>{+d.slice(8)}</button>)}</div></div>
}
export function Year(p:Props){
 const year=p.date.slice(0,4), first=year+"-01-01";
 return <div className="paper journal"><h1><button aria-label="이전 해" onClick={()=>p.onDate(addMonths(first,-12))}>‹</button> {year} 연간 기록 <button aria-label="다음 해" onClick={()=>p.onDate(addMonths(first,12))}>›</button></h1>
 <Goals data={p.data} date={first} period="year"/>
 <div className="tiles">{Array.from({length:12},(_,i)=>{
 const date=addMonths(first,i),note=liveEntries(p.data).find(e=>e.period==="month"&&e.kind==="memo"&&e.date===date);
 return <section className="blockBox" key={date}><Mini {...p} date={date}/><input className="mt-3 w-full border-b border-stone-200" placeholder="한 줄 회고" aria-label={i+1+"월 회고"} defaultValue={note?.body} onBlur={ev=>{const body=ev.target.value;if(note)actions.updateEntry(note.id,{body});else if(body.trim())actions.addEntry({date,period:"month",kind:"memo",title:"이달의 메모",body})}}/></section>})}</div></div>
}
export function Week(p:Props){
 const {date,data,onDate,openDay}=p;
 const start=startOfWeek(date,data.settings.weekStartsOn), days=Array.from({length:7},(_,i)=>addDays(start,i));
 const [only,setOnly]=useState(false);
 const entries=liveEntries(data).filter(e=>e.period==="day"&&overlaps(e,days));
 return <div className="paper journal relative">
 <header className="flex flex-wrap items-center justify-between gap-2"><h1><button aria-label="이전 주" onClick={()=>onDate(addDays(date,-7))}>‹</button> {start.slice(5)} – {days[6].slice(5)} <button aria-label="다음 주" onClick={()=>onDate(addDays(date,7))}>›</button></h1><StickerTray date={start} view="weekly"/></header>
 <div className="flex flex-wrap justify-between gap-2"><b>{summary(entries)}</b><label><input type="checkbox" checked={only} onChange={()=>setOnly(!only)}/> 미완료만 보기</label></div>
 <div className="grid grid-cols-7 gap-1 xl:hidden">{days.map(d=><button key={d} className={"rounded-lg py-2 "+(d===date?"bg-[var(--accent)]":"bg-white")} onClick={()=>onDate(d)}>{WEEKDAYS[fromKey(d).getDay()]}<br/>{+d.slice(8)}</button>)}</div>
 <div className="grid gap-1 xl:grid-cols-7">{days.map(d=>{
 const items=entries.filter(e=>occursOn(e,d));
 return <section key={d} className={"min-w-0 rounded-xl bg-white p-2 text-sm xl:block "+(date!==d?"hidden":"")}>
 <button onClick={()=>openDay(d)} className={"w-full rounded-lg py-3 font-bold "+(d===p.today?"bg-[var(--accent)]":"bg-[var(--soft)]")}>{WEEKDAYS[fromKey(d).getDay()]} {+d.slice(8)} ↗</button>
 {!only&&<><h4>일정</h4><Rows day={d} items={items.filter(e=>e.kind==="event").sort(byTime)}/></>}
 <h4>할 일</h4><Rows items={items.filter(e=>e.kind==="todo"&&(!only||!e.done))}/>
 {!only&&<><h4>메모</h4><Rows items={items.filter(e=>e.kind==="memo")}/></>}</section>})}</div>
 <Goals data={data} date={start} period="week"/><StickerLayer stickers={data.stickers.filter(s=>s.view==="weekly"&&s.date===start)}/></div>
}
export function Home(p:Props){
 const {today,data,openDay}=p, all=liveEntries(data), day=all.filter(e=>e.period==="day"&&occursOn(e,today));
 const start=startOfWeek(today,data.settings.weekStartsOn), week=all.filter(e=>e.date>=start&&e.date<addDays(start,7));
 const todos=week.filter(e=>e.kind==="todo"), progress=todos.filter(e=>e.done).length;
 const cards:Record<string,React.ReactNode>={
 "오늘의 할 일":<Rows items={day.filter(e=>e.kind==="todo").sort((a,b)=>Number(b.priority==="high")-Number(a.priority==="high"))}/>,
 "오늘의 시간표":<Rows day={today} items={day.filter(e=>e.kind==="event"||e.track==="plan").sort(byTime)}/>,
 "미니 달력":<Mini {...p} date={today}/>,
 "이번 주":<><p>{summary(week)}</p><progress aria-label="주간 완료율" className="w-full" max={todos.length||1} value={progress}/></>,
 "고정 · 최근 메모":<>{data.stickers.filter(s=>s.pinned).map(s=><p className="mb-2 bg-yellow-100 p-2" key={s.id}>{s.text}</p>)}{all.filter(e=>e.kind==="memo"&&e.body).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.updatedAt.localeCompare(a.updatedAt)).slice(0,5).map(e=><button className="block w-full truncate py-1 text-left" key={e.id} onClick={()=>e.period==="month"?p.openMonth(e.date):openDay(e.date)}>{e.pinned?"★ ":""}{e.body}</button>)}</>,
 "지난 할 일":<Rows items={all.filter(e=>e.kind==="todo"&&!e.done&&e.date<today)} move={today}/>,
 "월별 바로가기":<div className="grid grid-cols-4 gap-1">{Array.from({length:12},(_,i)=><button className="rounded bg-[var(--soft)] py-2" key={i} onClick={()=>p.openMonth(today.slice(0,5)+pad(i+1)+"-01")}>{i+1}월</button>)}</div>
 };
 const keys=Object.keys(cards),order=Array.from(new Set([...(data.settings.blocks||[]),...keys])).filter(k=>keys.includes(k)),hidden=data.settings.hidden||[];
 return <div className="paper journal"><header className="cover"><small>MY DAILY PLANNER</small><h1>{+today.slice(5,7)}월 {+today.slice(8)}일 {WEEKDAYS[fromKey(today).getDay()]}요일</h1><button onClick={()=>openDay(today)}>오늘의 다이어리 열기 →</button></header>
 <details><summary>블록 편집</summary>{order.map((k,i)=><div key={k} className="record"><input type="checkbox" aria-label={k} checked={!hidden.includes(k)} onChange={()=>actions.setSettings({hidden:hidden.includes(k)?hidden.filter(x=>x!==k):[...hidden,k]})}/>{k}<button disabled={!i} onClick={()=>{[order[i-1],order[i]]=[order[i],order[i-1]];actions.setSettings({blocks:[...order]})}}>↑ 위로</button></div>)}</details>
 <div className="tiles">{order.filter(k=>!hidden.includes(k)).map(k=><section className="blockBox" key={k}><h3>{k}</h3>{cards[k]}</section>)}</div></div>
}
