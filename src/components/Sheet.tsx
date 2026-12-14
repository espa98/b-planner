"use client";
import {useEffect,useState,useRef} from "react";
import {actions,liveEntries} from "@/lib/store";
import {clock,slot,summary,replaceRange,type Track} from "@/lib/times";
import type {PlannerData,Entry} from "@/lib/types";
import {BlockNotes} from "./BlockNotes";
const labels={focus:"집중",life:"생활",rest:"휴식"};
const tracks:Track[]=["plan","actual"];
type Range={track:Track;a:number;b:number};
export function Sheet({data,date}:{data:PlannerData;date:string}){
 const day=liveEntries(data).filter(e=>e.date===date);
 const [task,setTask]=useState(""),[paint,setPaint]=useState<keyof typeof labels|"erase">("focus");
 const [range,setRange]=useState<Range|null>(null);
 const grid=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=grid.current;if(el)el.scrollTop=(el.firstElementChild?.clientHeight||0)*new Date().getHours()},[date]);
 const todos=day.filter(e=>e.kind==="todo"),chosen=todos.find(e=>e.id===task);
 const cells:Record<Track,Entry[]>={plan:[],actual:[]};
 for(const e of day)if(e.track)for(let i=slot(e.startTime!);i<slot(e.endTime!);i++)cells[e.track][i]=e;
 const scored=day.filter(e=>e.track==="actual"&&e.score);
 function apply({a,b,track}:Range){
 setRange(null);
 const start=Math.min(a,b),end=Math.max(a,b)+1;
 if(paint!=="erase"&&cells[track].slice(start,end).some(Boolean)&&!confirm("겹치는 구간만 교체할까요?"))return;
 actions.replaceEntries(replaceRange(data.entries,date,track,start,end,paint==="erase"?null:{timeClass:paint,taskId:chosen?.id,title:chosen?.title||labels[paint]}))
 }
 function copy(){
 const plans=day.filter(e=>e.track==="plan");
 if(plans.some(e=>cells.actual.slice(slot(e.startTime!),slot(e.endTime!)).some(Boolean))&&!confirm("계획과 겹치는 실천 기록을 교체할까요?"))return;
 let entries=data.entries;
 for(const plan of plans)entries=replaceRange(entries,date,"actual",slot(plan.startTime!),slot(plan.endTime!),plan);
 actions.replaceEntries(entries);
 }
 return <section className="paper journal"><h1>10분 생산성 시트</h1><b>{summary(day)}{scored.length>0&&" · 평균 평가 "+(scored.reduce((n,e)=>n+e.score!,0)/scored.length).toFixed(1)+"점"}</b>
 <div className="flex flex-wrap gap-2"><select aria-label="연결할 할 일" value={task} onChange={e=>setTask(e.target.value)}><option value="">할 일 연결 없이</option>{todos.map(t=><option key={t.id} value={t.id}>{t.priority==="high"?"★ ":""}{t.title}</option>)}</select>
 {(["focus","life","rest","erase"] as const).map(k=><button key={k} className={"pill "+(paint===k?k:"")} aria-pressed={paint===k} onClick={()=>{setRange(null);setPaint(k)}}>{k==="erase"?"지우기":labels[k]}</button>)}
 <button className="pill" disabled={!cells.plan.some(Boolean)} onClick={copy}>계획대로 기록</button></div>
 <p className="text-sm">{range?<button onClick={()=>setRange(null)}>{clock(range.a)} 시작 · 마지막 칸 선택 또는 취소 ×</button>:"마우스로 끌거나 터치로 시작과 마지막 칸을 누르세요. 한 칸은 두 번 탭하세요."}</p>
 <div className="slots">{["시각","1","2","3","4","5","6"].map(x=><b key={x}>{x}</b>)}</div>
 <div ref={grid} className="max-h-[50dvh] overflow-y-auto" onPointerLeave={ev=>{if(ev.pointerType==="mouse"&&ev.buttons)setRange(null)}} onPointerCancel={ev=>{if(ev.pointerType==="mouse")setRange(null)}}>
 {Array.from({length:24},(_,h)=><div className="py-1" key={h}>
 {tracks.map(track=><div key={track} className="slots"><b>{h} {track==="plan"?"계획":"실천"}</b>
 {Array.from({length:6},(_,m)=>{
 const i=h*6+m,e=cells[track][i],selected=range?.track===track&&i>=Math.min(range.a,range.b)&&i<=Math.max(range.a,range.b);
 return <button key={i} className={e?.timeClass} title={clock(i)+" "+(e?.title||"")} aria-label={clock(i)+(track==="plan"?" 계획":" 실천")+(e?.title||"")} aria-pressed={!!selected}
 onPointerDown={ev=>{if(ev.pointerType==="mouse"&&ev.button===0)setRange({track,a:i,b:i})}}
 onPointerEnter={ev=>{if(ev.pointerType==="mouse"&&ev.buttons===1&&range?.track===track)setRange({...range,b:i})}}
 onPointerUp={ev=>{if(ev.pointerType==="mouse"&&range)apply({...range,b:i})}}
 onClick={ev=>{if(ev.detail===0||(ev.nativeEvent as PointerEvent).pointerType!=="mouse"&&window.matchMedia("(pointer: coarse)").matches){if(range?.track===track)apply({...range,b:i});else setRange({track,a:i,b:i})}}}>{e?.title}</button>})}</div>)}</div>)}</div>
 <BlockNotes blocks={day.filter(e=>e.track)}/>
 <h3>하루 회고</h3><textarea className="lined w-full leading-8" placeholder="집중이 잘된 시간과 내일 바꿀 점" defaultValue={data.dayLogs[date]?.note} onBlur={e=>actions.setDayLog(date,{note:e.target.value})}/></section>
}
