"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { addDays, setDayType, type Cycle } from "@/lib/domain";
import {
  activeCycle,
  muscles,
  stages,
  muscleCompleted,
  scheduleKind,
  scheduleEntry,
  warmups,
  type MuscleTarget,
} from "@/lib/training-model";
import { nextDayIndex, dayId } from "@/lib/training-queue";
import { Field, Sheet, uid, stamp } from "./daily";
import {exerciseLibrary} from "@/lib/exercise-library";
export function TrainingCalendar({ date }: { date: string }) {
  const { state, save } = useStore();
  const [month,setMonth]=useState(date.slice(0,7));
  const [selected,setSelected]=useState<string|null>(null);
  useEffect(()=>{
    const requested=new URLSearchParams(window.location.search).get("date");
    if(requested&&/^\d{4}-\d{2}-\d{2}$/.test(requested)&&Number.isFinite(Date.parse(requested))&&new Date(requested+"T12:00:00Z").toISOString().slice(0,10)===requested){setMonth(requested.slice(0,7));setSelected(requested);}
  },[]);
  const [batchStart,setBatchStart]=useState(date);
  const [batchTrainingDays,setBatchTrainingDays]=useState<number[]>([1,3,5]);
  const [repeatWeekly,setRepeatWeekly]=useState(false);
  const [batchMessage,setBatchMessage]=useState("");
  const plan = activeCycle(state),
    next = plan ? plan.days[nextDayIndex(state, plan)]?.name : "尚未設定";
  const first = month + "-01",
    length = new Date(
      Number(month.slice(0, 4)),
      Number(month.slice(5)),
      0,
    ).getDate(),
    weekStart = Number(state.preferences?.weekStart ?? 1),
    offset = (new Date(first + "T12:00:00Z").getUTCDay() - weekStart + 7) % 7;
  function change(n: number) {
    const d = new Date(first + "T12:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + n);
    setMonth(d.toISOString().slice(0, 7));
  }
  function put(
    kind: "train" | "rest",
    trainingDayId?: string,
    extra = false,
    cleared = false,
  ) {
    const syncNutrition = selected !== null && selected >= date &&
      window.confirm(`是否同時更新 ${selected} 的 Nutrition Day Type 為「${kind === "train" ? "訓練日" : "休息日"}」？\n確定＝同步 Nutrition；取消＝只修改 Training Calendar。`);
    if (
      save("更新單日安排", (s) => {
        (s.schedule ??= []).push({
          id: uid(),
          date: selected!,
          kind,
          trainingDayId,
          extra,
          cleared,
          source: "single",
          createdAt: stamp(),
        });
        if (syncNutrition) setDayType(s, selected!, kind === "train" ? "training" : "rest");
      })
    )
      setSelected(null);
  }
  function applyBatch() {
    if (batchStart < date) {setBatchMessage("批次排程只能修改今天及未來日期。");return;}
    const plannedDays=Array.from({length:7},(_,i)=>addDays(batchStart,i));
    if(!window.confirm("更新所選日期開始的七天排程？既有單日更改與歷史訓練都會保留。"))return;
    if(save("批次訓練排程",draft=>{
      draft.schedule=(draft.schedule??[]).filter(e=>e.source!=="batch"||!plannedDays.includes(e.date));
      for(const d of plannedDays) {
        const dow=new Date(d+"T12:00:00Z").getUTCDay();
        draft.schedule.push({id:uid(),date:d,kind:batchTrainingDays.includes(dow)?"train":"rest",source:"batch",createdAt:stamp()});
      }
      if(repeatWeekly) draft.weeklySchedule=[...batchTrainingDays];
      // Nutrition Day Types and existing Session snapshots are never changed here.
    }))setBatchMessage("已保存七天安排。單日更改優先；選取重複時也更新未來的每週預設曜日。");
  }
  return (
    <section className="calendar-section">
      <details className="card stack training-batch-planning">
        <summary>批次排程 · Plan Schedule</summary>
        <p className="muted">選擇訓練與休息日。訓練日預設跟隨 Pending Queue；單日更改與歷史不會被覆寫。</p>
        <Field label="排程開始日期"><input type="date" min={date} value={batchStart} onChange={e=>setBatchStart(e.target.value)}/></Field>
        <fieldset className="training-batch-weekdays">
          <legend>每週訓練日（未勾選即休息）</legend>
          {(["日","一","二","三","四","五","六"] as const).map((name,day)=>(
            <label className="check" key={day}><input type="checkbox"
              checked={batchTrainingDays.includes(day)} onChange={e=>setBatchTrainingDays(list=>e.target.checked?[...list,day]:list.filter(x=>x!==day))}/>
              週{name}
            </label>
          ))}
        </fieldset>
        <label className="check"><input type="checkbox" checked={repeatWeekly} onChange={e=>setRepeatWeekly(e.target.checked)}/>以相同星期重複後續週次</label>
        <button type="button" className="button secondary" onClick={applyBatch}>儲存七天排程</button>
        {batchMessage && <p role="status" className="muted">{batchMessage}</p>}
      </details>
      <div className="card-head">
        <h2>{month}</h2>
        <div>
          <button
            className="icon-button"
            onClick={() => change(-1)}
            aria-label="上個月"
          >
            <ChevronLeft />
          </button>
          <button
            className="icon-button"
            onClick={() => change(1)}
            aria-label="下個月"
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="month-grid">
        {Array.from({ length: 7 }, (_, i) => (
          <small key={i}>{"日一二三四五六"[(i + weekStart) % 7]}</small>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={"b" + i} />
        ))}
        {Array.from({ length }, (_, i) => {
          const d = addDays(first, i),
            entry = scheduleEntry(state,d),
            done = state.sessions.filter(
              (s) =>
                (s.workoutDate ?? s.date) === d && s.status === "completed",
            );
          return (
            <button
              key={d}
              className={`${entry?.kind === "rest" ? "rest-day" : ""} ${d === date ? "is-today" : ""}`}
              onClick={() => setSelected(d)}
            >
              <strong>{i + 1}</strong>
              <small>
                {done.length
                  ? `✓ ${done.length} 場`
                  : entry.kind === "rest" || entry.kind === "temporary_rest" ? "Rest"
                  : entry.trainingDayId
                    ? (plan?.days.find((x,j)=>dayId(plan,j)===entry.trainingDayId)?.name??"已移除")
                    : next}
              </small>
            </button>
          );
        })}
      </div>
      <p className="muted">
        日曆顯示單日安排、批次／重複排程與已完成紀錄；訓練日依 Pending Queue 決定。
      </p>
      <p className="muted">點選日期可單獨更改；任何排程都不會覆寫已完成的 Session。</p>
      {selected && (
        <Sheet title={selected} onClose={() => setSelected(null)}>
          <div className="action-list">
            {state.sessions.filter(s =>
              (s.workoutDate ?? s.date) === selected && s.status === "completed"
            ).map(s => (
              <div className="training-calendar-session" key={s.id}>
                <strong>{s.name}</strong>
                <small>{s.isExtra ? "額外訓練" : "課表訓練"} ·
                  {Math.round((s.activeDuration ?? Math.max(0,
                    Date.parse(s.completedAt??s.createdAt) - Date.parse(s.createdAt))) / 60000)} 分鐘</small>
              </div>
            ))}
            <p>調整這天的後續安排（不會刪除已完成紀錄）</p>
            <button type="button" onClick={() => put("train")}>照 Pending Queue 安排訓練</button>
             <button type="button" onClick={() => put("rest")}>休息日</button>
            {plan?.days.map((d, i) => (
              <button
                key={dayId(plan, i)}
                onClick={() => put("train", dayId(plan, i))}
              >
                今天改練 {d.name}
              </button>
            ))}
            <button type="button" onClick={() => {
              if(save("清除單日訓練安排",draft=>{
                draft.schedule=(draft.schedule??[]).filter(r=>r.date!==selected || r.source==="batch");
                (draft.schedule??=[]).push({id:uid(),date:selected!,kind:"rest",cleared:true,source:"single",createdAt:stamp()});
              }))setSelected(null);
            }}>清除這天的安排</button>
          </div>
        </Sheet>
      )}
    </section>
  );
}
export function MuscleProgress({ cycle }: { cycle: Cycle }) {
  const { state } = useStore();
  return (
    <section>
      <div className="card-head">
        <h2>Muscle Volume</h2>
        <small>{cycle.stage ?? "Intensity"}</small>
      </div>
      {cycle.muscleTargets?.length ? (
        cycle.muscleTargets
          .slice()
          .sort((a, b) => Number(b.priority) - Number(a.priority))
          .map((m) => (
            <div className="muscle-row rc03-muscle-progress" key={m.muscle}>
              <span>
                {m.muscle}
                {m.priority ? " · Priority" : ""}
                <small>
                  {m.frequency} 次 / Cycle · Day{" "}
                  {m.allocation.map((i) => i + 1).join(", ") || "未分配"}
                </small>
              </span>
              <div className="rc03-muscle-track" role={m.target>0?"progressbar":"img"} aria-label={m.muscle+" 工作組"} aria-valuemin={m.target>0?0:undefined} aria-valuemax={m.target>0?m.target:undefined} aria-valuenow={m.target>0?Math.min(m.target,Math.max(0,muscleCompleted(state,cycle,m.muscle))):undefined} aria-valuetext={muscleCompleted(state,cycle,m.muscle)+" / "+m.target}><i style={{width:(m.target>0?Math.max(0,Math.min(100,muscleCompleted(state,cycle,m.muscle)/m.target*100)):0)+"%"}}/></div>
              <strong>
                {muscleCompleted(state, cycle, m.muscle)} / {m.target}
              </strong>
            </div>
          ))
      ) : (
        <p className="muted">到 Cycle 設定填寫各肌群目標組數。</p>
      )}
      <p className="muted">
        目前計入主要肌群的 Working Sets；RP / Drop 保留段落，不重複計組。
      </p>
    </section>
  );
}
export function MuscleEditor({
  value,
  onChange,
  dayCount,
}: {
  value: MuscleTarget[];
  onChange: (v: MuscleTarget[]) => void;
  dayCount: number;
}) {
  return (
    <details>
      <summary>肌群目標與優先順序</summary>
      <p className="muted">
        請依自己的課表填寫目標，未設定的肌群不套用預設訓練量。
      </p>
      {muscles.map((name) => {
        const m = value.find((m) => m.muscle === name) ?? {
          muscle: name,
          target: 0,
          frequency: 1,
          priority: false,
          allocation: [],
        };
        const update = (patch: Partial<MuscleTarget>) =>
          onChange([
            ...value.filter((x) => x.muscle !== name),
            { ...m, ...patch },
          ]);
        return (
          <fieldset key={name}>
            <legend>{name}</legend>
            <div className="form-grid">
              <Field label="Working Sets">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={m.target}
                  onChange={(e) => update({ target: Number(e.target.value) })}
                />
              </Field>
              <Field label="Frequency">
                <input
                  type="number"
                  min="1"
                  max={dayCount || 1}
                  value={m.frequency}
                  onChange={(e) =>
                    update({ frequency: Number(e.target.value) })
                  }
                />
              </Field>
              <label className="check">
                <input
                  type="checkbox"
                  checked={m.priority}
                  onChange={(e) => update({ priority: e.target.checked })}
                />
                Priority
              </label>
            </div>
            <div className="day-allocation">
              {Array.from({ length: dayCount }, (_, i) => (
                <label key={i}>
                  <input
                    type="checkbox"
                    checked={m.allocation.includes(i)}
                    onChange={(e) =>
                      update({
                        allocation: e.target.checked
                          ? [...m.allocation, i]
                          : m.allocation.filter((n) => n !== i),
                      })
                    }
                  />
                  Day {i + 1}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </details>
  );
}
export function WarmupPicker({sessionId}:{sessionId?:string}){
  const {state,save}=useStore();
  const session=state.sessions.find(s=>s.id===sessionId);
  const selected=session?.warmupIds??state.warmupPreset??[];
  const [name,setName]=useState("");
  const [minutes,setMinutes]=useState("");
  const [kind,setKind]=useState<"minutes"|"reps">("minutes");
  const [editing,setEditing]=useState<string|null>(null);
  const [adding,setAdding]=useState(false);
  const [error,setError]=useState("");
  const custom=state.customWarmups??[];
  const availableExercises=exerciseLibrary(state).filter(x=>x.usage==="warmup"||x.usage==="both");
  // Legacy warm-up identifiers are retained only for existing saved sessions.
  const historical=warmups.filter(w=>selected.includes(w.id)).map(w=>({id:w.id,name:w.name,minutes:w.minutes,reps:undefined as number|undefined,archived:true}));
  const available=[...custom.filter(w=>!w.archived), ...custom.filter(w=>w.archived&&selected.includes(w.id)),...historical];
  const duration=available.filter(w=>selected.includes(w.id)).reduce((sum,w)=>sum+w.minutes,0);
  const setSelected=(id:string,on:boolean)=>{
    save("修改熱身安排",s=>{
      const ses=s.sessions.find(item=>item.id===sessionId);
      const base=ses?.warmupIds??s.warmupPreset??[];
      const next=on?[...new Set([...base,id])]:base.filter(k=>k!==id);
      if(ses)ses.warmupIds=next;else s.warmupPreset=next;
    });
  };
  function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();const trim=name.trim(),mins=Number(minutes);
    if(!trim||!Number.isInteger(mins)||mins<=0||mins>(kind==="reps"?500:120)){setError("請輸入有效的次數或時間。");return;}
    if(save(editing?"編輯自訂熱身":"新增自訂熱身",s=>{
      (s.customWarmups??=[]);
      if(editing){
        const item=s.customWarmups.find(w=>w.id===editing);
        if(item){item.name=trim;item.minutes=kind==="minutes"?mins:0;item.reps=kind==="reps"?mins:undefined;}
      }else{
        const id=uid();
        s.customWarmups.push({id,name:trim,minutes:kind==="minutes"?mins:0,reps:kind==="reps"?mins:undefined});
        const ses=s.sessions.find(x=>x.id===sessionId);
        if(ses)ses.warmupIds=[...(ses.warmupIds??[]),id];
        else s.warmupPreset=[...(s.warmupPreset??[]),id];
      }
    })){setName("");setMinutes("");setEditing(null);setError("");setAdding(false);}
  }
  return <div className="warmup-editor">
    <h2>我的熱身</h2>
    <p className="muted">已選 {selected.length} 項 · 計時項目約 {duration} 分鐘（計次項目不計入）</p>
    <div className="stack">{available.map((w,index)=><section key={w.id} className="card warmup-row">
      <label className="check">
        <input type="checkbox" checked={selected.includes(w.id)} onChange={e=>setSelected(w.id,e.target.checked)}/>
        <span><strong>{w.name}</strong><br/><small>{w.reps?`${w.reps} 次`:`約 ${w.minutes} 分鐘`} {w.archived?"· 歷史項目":""}</small></span>
      </label>
      {!w.archived&&<div className="two-actions">
        <button type="button" className="text-link" disabled={index===0}
          onClick={()=>save("暖身順序上移",draft=>{
            const entries=draft.customWarmups??[];
            const a=entries.findIndex(x=>x.id===w.id),b=a-1;
            if(a>0)[entries[b],entries[a]]=[entries[a],entries[b]];
          })}>上移</button>
        <button type="button" className="text-link" disabled={index===available.length-1}
          onClick={()=>save("暖身順序下移",draft=>{
            const entries=draft.customWarmups??[];
            const a=entries.findIndex(x=>x.id===w.id),b=a+1;
            if(a>=0&&b<entries.length)[entries[b],entries[a]]=[entries[a],entries[b]];
          })}>下移</button>
        <button type="button" className="text-link" onClick={()=>{setEditing(w.id);setAdding(false);setName(w.name);setKind(w.reps?"reps":"minutes");setMinutes(String(w.reps??w.minutes));}}>修改</button>
        <button type="button" className="text-link" onClick={()=>{
          if(!confirm(`從熱身選單移除「${w.name}」？舊訓練的紀錄不會刪除。`))return;
          save("移除自訂熱身",s=>{
            const item=s.customWarmups?.find(item=>item.id===w.id);
            if(item)item.archived=true;
            s.warmupPreset=(s.warmupPreset??[]).filter(k=>k!==w.id);
            if(sessionId){const ses=s.sessions.find(x=>x.id===sessionId);if(ses)ses.warmupIds=(ses.warmupIds??[]).filter(k=>k!==w.id);}
          });
        }}>移除</button>
      </div>}
    </section>)}</div>
    <button type="button" className="button secondary"
      onClick={()=>{setAdding(!adding);setEditing(null);setName("");setMinutes("");}}>
      {adding?"收起新增表單":"＋ 新增暖身"}
    </button>
    {!editing && !!availableExercises.length && <div className="warmup-library-picker">
      <Field label="從動作庫加入暖身">
        <select defaultValue="" onChange={e=>{
          const entry=availableExercises.find(x=>x.id===e.target.value);
          if(!entry)return;
          if(entry.id.startsWith("personal-warmup:")) {
            setSelected(entry.id.slice("personal-warmup:".length),true);
            return;
          }
          const existed=(state.customWarmups??[]).find(w=>w.exerciseLibraryId===entry.id&&!w.archived);
          if(existed){setSelected(existed.id,true);return;}
          save("從動作庫加入暖身",draft=>{
            const id=uid();
            (draft.customWarmups??=[]).push({
              id,name:entry.nameZh,minutes:warmups.find(w=>"jfs-warmup:"+w.id===entry.id)?.minutes??3,exerciseLibraryId:entry.id,
            });
            const session=draft.sessions.find(s=>s.id===sessionId);
            if(session)session.warmupIds=[...(session.warmupIds??[]),id];
            else draft.warmupPreset=[...(draft.warmupPreset??[]),id];
          });
        }}>
          <option value="">請選擇動作</option>
          {availableExercises.map(e=><option key={e.id} value={e.id}>{e.nameZh} · {e.brand}</option>)}
        </select>
      </Field>
      <small className="muted">從統一動作庫選取，加入後可修改時間或次數。原有暖身也可直接找到。</small>
      <Link className="text-link" href="/training/exercises">查看完整動作庫 →</Link>
    </div>}
    {(adding || editing) && <form onSubmit={submit} className="card stack">
      <h3>{editing?"編輯熱身項目":"新增熱身項目"}</h3>
      <Field label="熱身名稱"><input value={name} maxLength={80} required placeholder="例如 肩關節活動" onChange={e=>setName(e.target.value)}/></Field>
      <Field label="暖身方式"><select value={kind} onChange={e=>{setKind(e.target.value as "minutes"|"reps");setMinutes("");}}>
        <option value="minutes">計時（分鐘）</option><option value="reps">計次（次）</option>
      </select></Field>
      <Field label={kind==="minutes"?"預計時間（分鐘）":"次數"}>
        <input type="number" min="1" max={kind==="minutes"?"120":"500"} inputMode="numeric" value={minutes}
        placeholder={kind==="minutes"?"例如 5":"例如 12"} onChange={e=>setMinutes(e.target.value)} required/></Field>
      {error&&<p className="form-error" role="alert">{error}</p>}
      <div className="two-actions">
        <button className="button" type="submit">{editing?"儲存修改":"＋ 加入熱身"}</button>
        {editing&&<button className="button secondary" type="button" onClick={()=>{setEditing(null);setName("");setMinutes("");}}>取消</button>}
      </div>
    </form>}
  </div>;
}
