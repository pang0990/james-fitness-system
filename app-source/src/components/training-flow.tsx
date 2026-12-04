"use client";
import Link from "next/link";
import { TrainingBrandArtwork } from "./ui/brand-artwork";
import { TrainingOverviewDetails } from "./training-overview";
import { workoutProgress,remainingWorkingSets,trainingWeek } from "@/lib/training-overview";
import { WorkoutSetEntry } from "./workout-set-entry";
import { TrainingPlan } from "./training-plan";
import {
dayId,
pendingIds,
nextDayIndex,
consumeDay,
completeSession,
} from "@/lib/training-queue";
import { navigateWithMotion } from "./navigation-motion";
import {
TrainingCalendar,
MuscleProgress,WarmupPicker
} from "./training-planning";
import {
activeCycle,scheduleEntry,
cycleProgressEvents
} from "@/lib/training-model";

import { exerciseLibrary,searchExercises } from "@/lib/exercise-library";
import { removeWorkoutSet,restoreWorkoutSets,replaceWorkoutSet,previousWorkingSets } from "@/lib/workout-sets";
import { startRestInterval,endRestInterval } from "@/lib/rest-intervals";
import { useRouter } from "next/navigation";
import { useEffect,useState,type FormEvent } from "react";
import {
ArrowLeft,
ArrowRight,
Check,
ChevronRight,
Dumbbell,
Plus,
Timer
} from "lucide-react";
import { useStore } from "@/lib/store";
import { type Segment } from "@/lib/domain";
import { PageTitle,Sheet,Field,Num,uid,stamp } from "./daily";
import { UiSurface,UiButton } from "./ui/design-system";
function formatWorkoutSeconds(total:number) {
  const hours=Math.floor(total/3600),min=Math.floor(total%3600/60),sec=total%60;
  return [hours,min,sec].map(n=>String(n).padStart(2,"0")).join(":");
}
export function TrainingFlow({
  date,
  path,
  notify,
}: {
  date: string;
  path: string;
  notify: (s?: string) => void;
}) {
  const { state, save, error, saving } = useStore();
  const router = useRouter();
  const [exercise, setExercise] = useState(() => {
    if(typeof window === "undefined")return 0;
    try {
      const index=Number(sessionStorage.getItem("james-exercise-"+state.sessions.find(s=>s.status==="in_progress")?.id)??0);
      return Number.isInteger(index)&&index>=0?index:0;
    } catch {return 0;}
  });
  const [add, setAdd] = useState(false);
  const [addMode,setAddMode] = useState<"search"|"create">("search");
  const [exerciseQuery,setExerciseQuery]=useState("");
  const [extraOpen, setExtraOpen] = useState(false);
  const [review, setReview] = useState(false);
  const [cycleDecision, setCycleDecision] = useState<"count"|"keep"|null>(null);
  const [completedId, setCompletedId] = useState<string | null>(null);
  const [keyboardOpen,setKeyboardOpen] = useState(false);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setKeyboardOpen(window.innerHeight - viewport.height > 120);
    update();
    viewport.addEventListener("resize",update);
    return () => viewport.removeEventListener("resize",update);
  }, []);
  const [online,setOnline]=useState(true);
  useEffect(()=>{const update=()=>setOnline(navigator.onLine);update();window.addEventListener("online",update);window.addEventListener("offline",update);return()=>{window.removeEventListener("online",update);window.removeEventListener("offline",update);};},[]);
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [undoDeletion, setUndoDeletion] = useState<{
    sessionId:string; exerciseId:string; removed:Segment[]; indices:number[];
  } | null>(null);
  const [undoEdit,setUndoEdit]=useState<{sessionId:string;exerciseId:string;before:Segment;after:Segment}|null>(null);
  const [lastSavedId,setLastSavedId]=useState<string|null>(null);

  const [skip, setSkip] = useState(false);
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const libraryItems=exerciseLibrary(state);
  const addResults=searchExercises(libraryItems,exerciseQuery,"","training");
  const cycle = activeCycle(state);
  const count = cycle ? cycleProgressEvents(state,cycle.id).length : 0;
  const planned = scheduleEntry(state, date);
  const selectedIndex =
    cycle?.days.findIndex(
      (d, i) => dayId(cycle, i) === planned.trainingDayId,
    ) ?? -1;
  const dayIndex = cycle
    ? selectedIndex >= 0
      ? selectedIndex
      : Math.max(0, nextDayIndex(state, cycle))
    : 0;
  const missingScheduleDay = !!planned.trainingDayId && selectedIndex < 0;
  const day = missingScheduleDay ? undefined : cycle?.days[dayIndex];
  const current = state.sessions.find((s) => s.status === "in_progress");
  const completedToday = state.sessions
    .filter(s => s.status === "completed" && (s.workoutDate ?? s.date) === date)
    .slice().sort((a,b) => (a.completedAt ?? a.createdAt).localeCompare(b.completedAt ?? b.createdAt));
  // A custom Cycle day can have an optional second session, without consuming another day.
  const plannedSecondFor = completedToday.find(session => {
    if (!session.cycleId || !session.trainingDayId || session.isExtra || session.cycleCounted===false) return false;
    const plan = state.cycles?.find(c => c.id === session.cycleId);
    const sourceDay = plan?.days.find((_,i) => dayId(plan,i) === session.trainingDayId);
    return !!sourceDay?.secondSession &&
      !state.sessions.some(s => s.parentSessionId === session.id && s.status !== "discarded");
  });
  const plannedSource = plannedSecondFor?.cycleId
    ? state.cycles?.find(c => c.id === plannedSecondFor.cycleId) : undefined;
  const plannedSecond = plannedSource?.days.find((_,i) =>
    dayId(plannedSource,i) === plannedSecondFor?.trainingDayId)?.secondSession;
  useEffect(() => {
    if (current) {
      try {sessionStorage.setItem("james-exercise-" + current.id, String(exercise));} catch { /* Drafts remain in the account store. */ }
    }
  }, [exercise, current?.id]);
  useEffect(() => {
    if (current && exercise >= current.exercises.length) setExercise(0);
  }, [current?.id, current?.exercises.length, exercise]);
  const ex = current?.exercises[exercise];
  useEffect(() => {setLastSavedId(null);setEditingSetId(null);},[ex?.id,current?.id]);
  const editingSet = ex?.sets.find(s=>s.id===editingSetId);
  function deleteRecordedSet(id:string){
    if(!current || !ex) return;
    const root=ex.sets.find(s=>s.id===id);
    if(!root)return;
    const {removed,indices}=removeWorkoutSet(ex.sets,id);
    if(removed.length>1 && !window.confirm("刪除這一組會一併移除其 RP／Drop 延伸組，確定？"))return;
    if(save("刪除訓練組",draft=>{
      const target=draft.sessions.find(s=>s.id===current.id)!.exercises.find(e=>e.id===ex.id)!;
      target.sets=removeWorkoutSet(target.sets,id).remaining;
    }))setUndoDeletion({sessionId:current.id,exerciseId:ex.id,
      removed:structuredClone(removed),indices});
  }
  const previousSets = ex ? previousWorkingSets(state.sessions,ex) : undefined;
  const workout = path === "training/session" && !!current;
  useEffect(() => {
    if (!workout || state.preferences?.keepAwake === false) return;
    let lock: WakeLockSentinel | undefined;
    let cancelled = false;
    async function acquire() {
      try {
        if (
          document.visibilityState !== "visible" ||
          !("wakeLock" in navigator)
        )
          return;
        const held = await navigator.wakeLock.request("screen");
        if (cancelled) await held.release();
        else lock = held;
      } catch {}
    }
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      cancelled = true;
      lock?.release();
      document.removeEventListener("visibilitychange", acquire);
    };
  }, [workout, state.preferences?.keepAwake]);
  const rpStart=current?.rpRestStartedAt ? Date.parse(current.rpRestStartedAt) : null;
  const rpTarget=current?.rpRestTargetSeconds ?? Number(state.preferences?.rpRestSeconds ?? 20);
  const rpElapsed=rpStart === null ? 0 : Math.max(0,Math.floor(((
    current?.pausedAt ? Date.parse(current.pausedAt) : clock
  ) - rpStart)/1000));
  const rpRemaining=Math.max(0,rpTarget-rpElapsed);
  const plannedWorking=current?.exercises.reduce((n,e)=>n+(e.plannedSets??0),0)??0;
  const completedWorking=current?.exercises.reduce((n,e)=>n+e.sets.filter(s=>s.type==="working").length,0)??0;
  const progress=current?workoutProgress(current):null;
  const heroExercises=current?current.exercises.map(e=>({...e,sets:e.plannedSets})):(day?.exercises??[]);
  const isRest=planned.kind==="rest"||planned.kind==="temporary_rest";
  const extraStart=!!cycle && !!day && (!!planned.extra || !pendingIds(state,cycle).includes(dayId(cycle,dayIndex)));
  const restPreview=!current && isRest && !!day;
  const planTitle=restPreview?"待練課表":"今日課表";
  function extendRest(seconds:15|30,kind:"standard"|"rp"="standard"){
    if(!current || current.pausedAt)return;
    save(kind==="rp"?"延長 RP 短休息":"延長一般休息",draft=>{
      const session=draft.sessions.find(s=>s.id===current.id)!;
      if(session.status!=="in_progress"||session.pausedAt||!(kind === "rp" ? session.rpRestStartedAt : session.restStartedAt))throw Error("休息狀態已變更，請重新確認");
      if (kind === "rp") {session.rpRestTargetSeconds=Math.min(3600,(session.rpRestTargetSeconds??rpTarget)+seconds);return;}
      session.restTargetSeconds=Math.min(3600,(session.restTargetSeconds??restTarget)+seconds);
    });
  }

  const partialCycle=!!current?.cycleId && !current.isExtra &&
    remainingWorkingSets(current) > 0;
    const restStart=current?.restStartedAt ? Date.parse(current.restStartedAt) : null;
  const restElapsed=restStart !== null ? Math.max(0,Math.floor(((current?.pausedAt?Date.parse(current.pausedAt):clock)-restStart)/1000)) : 0;
  const restTarget=current?.restTargetSeconds ??
    Number(ex?.restSeconds ?? state.preferences?.restSeconds ?? 120);
  const remaining=Math.max(0,restTarget-restElapsed);
  function startTimer(){
    if(!current || current.pausedAt)return;
    save("開始一般組間休息",state=>{
      const session=state.sessions.find(s=>s.id===current.id)!;
      startRestInterval(session,"standard",stamp(),
        Number(ex?.restSeconds ?? state.preferences?.restSeconds ?? 120));
    });
  }
  function stopTimer(){
    if(!current?.restStartedAt)return;
    save("結束一般組間休息",state=>{
      const session=state.sessions.find(s=>s.id===current.id)!;
      endRestInterval(session,"standard",stamp());
    });
  }
  function startRpTimer(){
    if(!current || current.pausedAt)return;
    save("開始 RP 短休息",state=>{
      const session=state.sessions.find(s=>s.id===current.id)!;
      startRestInterval(session,"rp",stamp(),Number(state.preferences?.rpRestSeconds??20));
    });
  }
  function stopRpTimer(){
    if(!current?.rpRestStartedAt)return;
    save("結束 RP 短休息",state=>{
      const session=state.sessions.find(s=>s.id===current.id)!;
      endRestInterval(session,"rp",stamp());
    });
  }
  function startPlannedSecond() {
    if (current || !plannedSecondFor || !plannedSecond) return;
    const origin = plannedSecondFor;
    if (save("開始自訂課表第二場", draft => {
      if (draft.sessions.some(s => s.status === "in_progress" ||
        (s.parentSessionId === origin.id && s.status !== "discarded"))) return;
      draft.sessions.push({
        id:uid(),date,name:plannedSecond.name,
        status:"in_progress",isExtra:true,sessionPart:"second",
        parentSessionId:origin.id,
        phase:state.preferences?.warmupDefault === "skip" ? "workout" : "warmup",
        cycleId:origin.cycleId,trainingDayId:origin.trainingDayId,
        workoutDate:date,scheduledDate:date,round:origin.round,
        exercises:(plannedSecond.exercises??[]).map(ex=>{
          const clean={...ex};delete clean.rir;
          return {...clean,id:uid(),plannedSets:ex.sets,sets:[]};
        }),
        warmupIds:[...(draft.warmupPreset??[])],createdAt:stamp(),
      });
    })) {
      setExercise(0);
      navigateWithMotion(router.push,"/training/session");
      notify("第二場訓練已建立");
    }
  }
  function startExtra(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (current) return;
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    if (!name) return;
    const selectedDay = Number(data.get("templateDay"));
    const fromDay = cycle && Number.isInteger(selectedDay) && selectedDay >= 0
      ? cycle.days[selectedDay] : undefined;
    if (save("新增單次額外訓練", draft => {
      if (draft.sessions.some(s => s.status === "in_progress")) return;
      draft.sessions.push({
        id:uid(),date,name,status:"in_progress",
        isExtra:true,sessionPart:"extra",
        phase:state.preferences?.warmupDefault === "skip" ? "workout" : "warmup",
        workoutDate:date,scheduledDate:date,
        // Ad-hoc exercises are not associated with, or counted by, Cycle progression.
        exercises:(fromDay?.exercises??[]).map(ex=>{
          const clean={...ex};delete clean.rir;
          return {...clean,id:uid(),plannedSets:ex.sets,sets:[]};
        }),
        warmupIds:[...(draft.warmupPreset??[])],createdAt:stamp(),
      });
    })) {
      setExtraOpen(false);
      setExercise(0);
      navigateWithMotion(router.push,"/training/session");
      notify("額外訓練已建立");
    }
  }
  function start() {
    if (current || !cycle || !day) return;
    if (
      save("開始 Cycle 訓練", (s) => {
        if (s.sessions.some((x) => x.status === "in_progress")) return;
        s.sessions.push({
          id: uid(),
          date,
          name: `Day ${dayIndex + 1} · ${day.name}`,
          status: "in_progress",
          sessionPart:extraStart ? "extra" : "main",
          phase:
            state.preferences?.warmupDefault === "skip" ? "workout" : "warmup",
          cycleId: cycle.id,
          trainingDayId: dayId(cycle, dayIndex),
          isExtra:extraStart,
          workoutDate: date,
          scheduledDate: date,
          round: cycle.round ?? 1,
          cycleDayIndex: dayIndex,
          exercises: (day.exercises ?? []).map((e) => {
            const clean={...e};delete clean.rir;
            return {...clean,id:uid(),plannedSets:e.sets,sets:[]};
          }),
          warmupIds: [...(s.warmupPreset ?? [])],
          createdAt: stamp(),
        });
      })
    ) {
      navigateWithMotion(router.push, "/training/session");
      notify();
    }
  }
  if (path === "training/plan" || path === "training/plan/new") return <TrainingPlan notify={notify} startBlank={path === "training/plan/new"} />;
  if (path === "training/calendar")
    return (
      <div className="daily-page">
        <PageTitle title="訓練排程" eyebrow="CALENDAR" />
        <TrainingCalendar date={date} />
      </div>
    );
  if (path === "training/history")
    return (
      <div className="daily-page">
        <PageTitle title="訓練歷史" eyebrow="WORKOUT HISTORY" />
        {state.sessions
          .filter((s) => s.status !== "in_progress")
          .slice()
          .reverse()
          .map((s) => (
            <details className="card history-session" key={s.id}>
              <summary>
                <small>{s.workoutDate ?? s.date} · {s.parentSessionId || s.sessionPart==="second" ? "第二場" : s.isExtra ? "額外訓練" : "第一場"}</small>
                <strong>{s.name}</strong>
                <span>{s.status === "discarded" ? "已放棄" : "已完成"}</span>
                <small> · {s.exercises.length} 個動作 · {workoutProgress(s).working} 個 Working Sets
                  {s.activeDuration != null && " · " + Math.round(s.activeDuration / 60000) + " 分鐘"}</small>
              </summary>
              <div className="workout-history-actions">
                <Link className="text-link" href={`/training/history/session?id=${encodeURIComponent(s.id)}`}>查看單次訓練詳情 →</Link>
                <button type="button" className="button secondary" onClick={e=>{
                  e.preventDefault();
                  if(!window.confirm(`確定刪除 ${s.workoutDate??s.date}「${s.name}」的實際訓練紀錄？\n這會移除完成組數和該次進步資料，且無法復原。請先備份重要紀錄。`))return;
                  if(save("刪除單次歷史訓練",draft=>{
                    draft.sessions=draft.sessions.filter(item=>item.id!==s.id);
                    draft.cycleEvents=(draft.cycleEvents??[]).filter(ev=>ev.sessionId!==s.id);
                    // Do not change a current or future plan's pending-day sequence implicitly.
                  }))notify("這筆歷史訓練已刪除");
                }}>刪除這次訓練</button>
              </div>
              {s.exercises.map((e) => (
                <div key={e.id}>
                  <h3>{e.name}</h3>
                  {e.sets.map((t) => (
                    <p key={t.id}>
                      {t.type} · {t.weight} kg × {t.reps}
                    </p>
                  ))}
                </div>
              ))}
            </details>
          ))}
      </div>
    );
  if (completedId) {
    const finished = state.sessions.find((s) => s.id === completedId)!;
    const sets = finished.exercises
      .flatMap((e) => e.sets)
      .filter((t) => t.type === "working").length;
    const minutes = Math.max(
      0,
      Math.round(
        (finished.activeDuration ??
          Date.parse(finished.completedAt!) - Date.parse(finished.createdAt)) /
          60000,
      ),
    );
    return (
      <div className="daily-page workout-page training-v3 workout-success">
        <UiSurface className="training-v3-summary">
        <p className="eyebrow">WORKOUT COMPLETE</p>
        <h1>訓練完成</h1>
        <h2>{finished.name}</h2>
        <Check size={44} aria-hidden="true" />
        <p>
          {sets} WORKING SETS · {minutes} MIN
        </p>
        <p>{finished.isExtra ? (finished.parentSessionId ? "第二場已獨立保存" : "額外訓練已保存") : finished.cycleId ? finished.cycleCounted===false?"本次已保存，Cycle Day 保留待完成":"本次已計入 Cycle":"單次訓練已保存"}</p>
        <Link href={`/training/history/session?id=${encodeURIComponent(finished.id)}`} className="button secondary">查看本次組次紀錄</Link>
        <Link href="/today" className="button">
          返回 Today
        </Link>
        <Link href="/training" className="text-link">
          查看下一個訓練日 →
        </Link>
        </UiSurface>
      </div>
    );
  }
  if (path === "training/warmups")
    return (
      <div className="daily-page">
        <PageTitle title="暖身" />
        <WarmupPicker />
      </div>
    );
  if (path === "training/exercises")
    return (
      <div className="daily-page">
        <PageTitle title="Exercise Library" />
        <Link className="text-link" href="/training">
          ← Training
        </Link>
        <ExerciseCatalog />
      </div>
    );
  return (
    <div className={`daily-page ${workout ? "workout-page training-v3" : "training-workspace-v2"}`}>
      <PageTitle title={workout ? (review ? "結束前確認" : current.name) : "訓練首頁"} eyebrow={workout ? (review ? "FINISH REVIEW" : "ACTIVE WORKOUT") : "TRAINING"}>
        {workout ? (
          <Link href="/training" className="text-link">
            離開畫面（繼續計時）
          </Link>
        ) : null}
      </PageTitle>
      {workout ? (
        <>
          <UiSurface className="training-v3-status" aria-label="訓練狀態">
            <div><p className="eyebrow">TRAINING 3.0</p><strong>{current.pausedAt?"已暫停":review?"完成確認":restStart!==null||rpStart!==null?"休息中":"訓練中"}</strong></div>
            <div className="rc044-workout-progress">
              <span>{completedWorking} / {plannedWorking || "—"} 工作組</span>
              {plannedWorking>0&&<progress aria-label="訓練工作組進度" max={plannedWorking} value={Math.min(completedWorking,plannedWorking)}/>}
            </div>
            <span>{progress?.completedExercises} / {current.exercises.length} 動作達到計畫組數</span>
            {(!online || saving) && (
              <p role="status">{!online ? "離線 · 紀錄仍保存於此裝置" : "正在保存…"}</p>
            )}
            {error && <p role="alert">保存失敗：{error}</p>}
          </UiSurface>
          <div className="workout-heading">
            <button
              className="button secondary"
              onClick={() =>
                save(current.pausedAt ? "恢復訓練" : "暫停訓練", (s) => {
                  const x = s.sessions.find((x) => x.id === current.id)!;
                  if (x.pausedAt) {
                    const pausedMs=Date.now()-Date.parse(x.pausedAt);
                    if(x.restStartedAt) x.restStartedAt=new Date(Date.parse(x.restStartedAt)+pausedMs).toISOString();
                    if(x.rpRestStartedAt) x.rpRestStartedAt=new Date(Date.parse(x.rpRestStartedAt)+pausedMs).toISOString();
                    x.pausedDuration =
                      (x.pausedDuration ?? 0) +
                      Date.now() -
                      Date.parse(x.pausedAt);
                    delete x.pausedAt;
                  } else x.pausedAt = stamp();
                })
              }
            >
              {current.pausedAt ? "繼續訓練" : "暫停訓練"}
            </button>
            <span>
              {current.name} ·{" "}
              {formatWorkoutSeconds(Math.floor(Math.max(0,
                (current.pausedAt?Date.parse(current.pausedAt):clock) -
                  Date.parse(current.createdAt) - (current.pausedDuration??0)
              ) / 1000))}
            </span>
            <span>
              {current.phase === "warmup"
                ? "1 / 3 暖身"
                : review
                  ? "3 / 3 回顧"
                  : "2 / 3 訓練"}
            </span>
            <details className="training-other-actions workout-danger-menu">
              <summary aria-label="更多訓練操作">⋯ 更多</summary>
              <button type="button" className="button danger"
                onClick={()=>{
                  if(!window.confirm("確定放棄這場訓練？組次保留為作廢歷史，不計入課表進度。"))return;
                  if(save("放棄本次訓練",draft=>{
                    const ses=draft.sessions.find(s=>s.id===current.id)!;
                    ses.status="discarded";ses.discardedAt=stamp();
                    delete ses.restStartedAt;delete ses.restTargetSeconds;
                  })){
                    router.push("/training");notify("已放棄，歷史紀錄仍保留");
                  }
                }}>放棄本次訓練</button>
            </details>
          </div>
          {current.phase === "warmup" ? (
            <section className="card">
              <WarmupPicker sessionId={current.id} />
              <p className="muted">
                完成自己的暖身後進入訓練；暖身組可在動作中記錄。
              </p>
              <div className="two-actions">
                <button
                  className="button"
                  onClick={() =>
                    save("完成暖身", (s) => {
                      s.sessions.find((x) => x.id === current.id)!.phase =
                        "workout";
                    })
                  }
                >
                  完成暖身
                  <Check size={16} />
                </button>
                <button
                  className="button secondary"
                  onClick={() =>
                    save("選擇略過暖身", (s) => {
                      s.sessions.find((x) => x.id === current.id)!.phase =
                        "workout";
                    })
                  }
                >
                  略過暖身
                </button>
              </div>
            </section>
          ) : review ? (
            <section className="card">
              <h2>完成本次訓練</h2>
              {Object.values(current.setDrafts??{}).some(d=>d.weight||d.reps||d.rir||d.parentId||d.type!=="working") && <p className="workout-draft-status">仍有未提交草稿，草稿不計入完成組數；返回「繼續記錄」可完成輸入。</p>}
              <p>
                {current.exercises.length} 個動作 ·{" "}
                {
                  current.exercises
                    .flatMap((e) => e.sets)
                    .filter((s) => s.type === "working").length
                }{" "}
                工作組
              </p>
              {plannedWorking>0 && <p className="muted">
                課表目標 {plannedWorking} 工作組 · 實際完成 {completedWorking} 組
              </p>}
              <ul aria-label="各動作工作組">{current.exercises.map(exercise =>
                <li key={exercise.id}>{exercise.name} · {exercise.sets.filter(set=>set.type==="working").length} / {exercise.plannedSets ?? "—"} 組</li>)}</ul>
              {current.isExtra && <p>{current.parentSessionId ? "第二場" : "額外訓練"}將獨立保存。</p>}
              {partialCycle && <fieldset className="cycle-completion-choice">
                <legend>尚有 {remainingWorkingSets(current)} 組未完成。這個 Cycle Day 怎麼處理？</legend>
                <label className="check"><input type="radio" name="cycleDecision"
                  checked={cycleDecision==="count"} onChange={()=>setCycleDecision("count")}/>
                  視為完成，推進到下一個 Cycle Day
                </label>
                <label className="check"><input type="radio" name="cycleDecision"
                  checked={cycleDecision==="keep"} onChange={()=>setCycleDecision("keep")}/>
                  只保存本次訓練，保留此 Cycle Day 待完成
                </label>
              </fieldset>}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const feedback = String(
                    new FormData(e.currentTarget).get("feedback"),
                  );
                  if (partialCycle && cycleDecision===null) {
                    notify("請先選擇是否將未完成的課表計入 Cycle");
                    return;
                  }
                  if (
                    save("完成訓練與 Cycle Day", (s) => {
                      const session = s.sessions.find(
                        (x) => x.id === current.id,
                      )!;
                      if (session.status === "completed") return;
                      completeSession(s, session, stamp(), {countTowardCycle:!partialCycle || cycleDecision==="count"});
                      session.feedback = feedback;
                    })
                  ) {
                    setReview(false);
                    setCycleDecision(null);
                    setCompletedId(current.id);
                    notify(partialCycle && cycleDecision==="keep"?"已保存訓練，Cycle Day 保留待完成":"訓練已保存");
                  }
                }}
              >
                <Field label="訓練感受（選填）">
                  <textarea name="feedback" maxLength={600} />
                </Field>
                <button className="button">
                  完成訓練
                  <Check size={16} />
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setReview(false)}
                >
                  繼續記錄
                </button>
              </form>
            </section>
          ) : (
            <div className="training-v3-grid" data-keyboard={keyboardOpen?"open":"closed"}>
              {ex ? (
                <UiSurface className="card exercise-focus">
                  <div className="exercise-nav">
                    <button
                      className="icon-button"
                      aria-label="上一個動作"
                      disabled={!exercise}
                      onClick={() => {
                        setExercise(exercise - 1);
                      }}
                    >
                      <ArrowLeft />
                    </button>
                    <span>
                      動作 {exercise + 1} / {current.exercises.length}
                    </span>
                    <button
                      className="icon-button"
                      aria-label="下一個動作"
                      disabled={exercise >= current.exercises.length - 1}
                      onClick={() => {
                        setExercise(exercise + 1);
                      }}
                    >
                      <ArrowRight />
                    </button>
                  </div>
                  <Dumbbell className="exercise-symbol" size={40} />
                  <h2>{ex.name}</h2>
                  <p className="rc044-exercise-progress">本動作 · {ex.sets.filter(s=>s.type==="working").length} / {ex.plannedSets??"—"} 工作組</p>
                  <p className="muted">{ex.muscle||"肌群尚未設定"}</p>
                  {ex.exerciseLibraryId&&<Link href={`/training/exercises/detail?id=${encodeURIComponent(ex.exerciseLibraryId)}`} className="text-link">動作詳情與示範 →</Link>}
                  {ex.plannedSets && (
                    <p className="muted">
                      計畫 {ex.plannedSets} 組 × {ex.reps} · 休息{" "}
                      {ex.restSeconds} 秒{ex.targetRir !== undefined ? ` · 目標 RIR ${ex.targetRir}` : ""}
                    </p>
                  )}
                  <p className="muted">
                    上次：
                    {state.preferences?.showPrevious === false
                      ? "已隱藏"
                      : previousSets
                          ?.map((p) => `${p.weight} kg × ${p.reps}`)
                          .join(" ／ ") || "尚未紀錄"}
                  </p>
                  <details>
                    <summary>動作設定</summary>
                    {(
                      [
                        ["allowRestPause", "Rest-Pause"],
                        ["allowDropSet", "Drop Set"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="check">
                        <input
                          type="checkbox"
                          checked={ex[key] ?? false}
                          onChange={(e) => {
                                save("更新本次動作選項", (s) => {
                              s.sessions
                                .find((x) => x.id === current.id)!
                                .exercises.find((x) => x.id === ex.id)![key] =
                                e.target.checked;
                            });
                          }}
                        />
                        {label}
                      </label>
                    ))}
                  </details>
                  <WorkoutSetEntry key={current.id+ex.id} session={current} exercise={ex} onSaved={id=>{
                    setLastSavedId(id);
                  }}/>
                  <h3 className="rc044-history-heading">本次已記錄組次</h3>
                  <div className="set-history" aria-label="已記錄組次">
                    {ex.sets.filter(s=>!s.parentId || !ex.sets.some(p=>p.id===s.parentId)).map((set,i)=>(
                      <div className="set-group" key={set.id}>
                        <div className="session-set">
                          <span>{i+1} · {set.type.toUpperCase()}</span>
                          <strong>{set.weight} kg × {set.reps}{set.rir!==null ? ` · RIR ${set.rir}` : ""}</strong>
                          {set.type==="working"&&state.preferences?.showPrevious!==false&&<small className="set-previous">上次同序工作組：{(()=>{const previous=previousSets?.[ex.sets.filter(s=>s.type==="working").findIndex(s=>s.id===set.id)];return previous?`${previous.weight} kg × ${previous.reps}`:"尚無紀錄";})()}</small>}
                          <div className="set-row-controls">
                            <button type="button" className="text-link" onClick={()=>setEditingSetId(set.id)}>編輯</button>
                            <button type="button" className="text-link" onClick={()=>deleteRecordedSet(set.id)}>刪除</button>
                          </div>
                        </div>
                        {ex.sets.filter(s=>s.parentId===set.id).map(child=>(
                          <div className="session-set session-set-child" key={child.id}>
                            <span>└ {child.type.toUpperCase()}</span>
                            <strong>{child.weight} kg × {child.reps}</strong>
                            <div className="set-row-controls">
                              <button type="button" className="text-link" onClick={()=>setEditingSetId(child.id)}>編輯</button>
                              <button type="button" className="text-link" onClick={()=>deleteRecordedSet(child.id)}>刪除</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                  {ex.sets.length===0&&<p className="rc044-history-empty">尚未記錄組次</p>}
                  {undoDeletion?.sessionId===current.id &&
                   undoDeletion.exerciseId===ex.id && (
                    <div role="status" className="set-undo-banner">
                      已刪除組次
                      <button type="button" className="text-link" onClick={()=>{
                        if(save("復原刪除組次",draft=>{
                          const target=draft.sessions.find(s=>s.id===current.id)!.exercises.find(e=>e.id===ex.id)!;
                          target.sets=restoreWorkoutSets(target.sets,
                            undoDeletion.removed,undoDeletion.indices);
                        }))setUndoDeletion(null);
                      }}>復原</button>
                    </div>
                  )}
                  {undoEdit?.sessionId===current.id && undoEdit.exerciseId===ex.id && <div className="set-undo-banner" role="status">
                    已修改組次
                    <button type="button" className="text-link" onClick={()=>{
                      if(save("撤銷組次編輯",draft=>{
                        const target=draft.sessions.find(s=>s.id===current.id)!.exercises.find(e=>e.id===ex.id)!;
                        const live=target.sets.find(s=>s.id===undoEdit.after.id);
                        if(!live || live.weight!==undoEdit.after.weight || live.reps!==undoEdit.after.reps || live.type!==undoEdit.after.type)
                          throw Error("這一組已再次變更，無法撤銷舊修改");
                        target.sets=replaceWorkoutSet(target.sets,live.id,undoEdit.before);
                      }))setUndoEdit(null);
                    }}>撤銷編輯</button>
                  </div>}
                  {lastSavedId && <div className="set-undo-banner" role="status">
                    <span>已儲存組次，請輸入下一組的實際次數</span>
                    <button type="button" className="text-link" onClick={()=>{
                      if(save("撤銷誤存組次",draft=>{
                        const target=draft.sessions.find(s=>s.id===current.id)!.exercises.find(e=>e.id===ex.id)!;
                        // Never erase a group that has acquired child RP/Drop sets.
                        if(target.sets.some(s=>s.parentId===lastSavedId))
                          throw Error("此組已有延伸組，請從組次列表編輯或刪除");
                        target.sets=target.sets.filter(s=>s.id!==lastSavedId);
                      })){setLastSavedId(null);notify("已撤銷上一筆保存");}
                    }}>復原上一組</button>
                  </div>}
                </UiSurface>
              ) : (
                <section className="card">
                  <h2>新增第一個動作</h2>
                  <button className="button" onClick={() => setAdd(true)}>
                    <Plus size={16} />
                    加入動作
                  </button>
                </section>
              )}
              <nav className="exercise-queue" aria-label="動作清單">
                {current.exercises.map((item,index) => <button type="button" key={item.id}
                  aria-pressed={exercise === index} onClick={() => setExercise(index)}>
                  {item.name} · {item.sets.filter(set => set.type === "working").length} 組</button>)}
              </nav>
              <div className="two-actions">
                <button
                  className="button secondary"
                  onClick={() => setAdd(true)}
                >
                  <Plus size={16} />
                  加入動作
                </button>
                <button
                  className="button secondary"
                  onClick={() => {setCycleDecision(null);setReview(true);}}
                >
                  訓練回顧
                  <ArrowRight size={16} />
                </button>
              </div>
              {(ex?.allowRestPause || rpStart!==null) && <div className="rest-dock rest-dock-dual rp-short-rest" data-active={rpStart!==null}>
                <Timer size={19}/>
                <span>RP 短休息 · 獨立計時</span>
                {rpStart!==null && <div className="rest-adjustments">{([15,30] as const).map(seconds=>
                  <button type="button" key={seconds} disabled={!!current.pausedAt||rpTarget>=3600}
                    onClick={()=>extendRest(seconds,"rp")}>+{seconds} 秒</button>)}</div>}
                <div className="rest-times">
                  <span>已休息 <strong>{Math.floor(rpElapsed/60)}:{String(rpElapsed%60).padStart(2,"0")}</strong></span>
                  <span>{rpStart===null?"預設目標":rpElapsed>rpTarget?"超時":"剩餘"}
                    <strong>{formatWorkoutSeconds(rpStart===null?rpTarget:Math.abs(rpTarget-rpElapsed)).slice(3)}</strong>
                  </span>
                </div>
                <button type="button" className="button secondary"
                  disabled={!!current.pausedAt}
                  onClick={()=>rpStart===null?startRpTimer():stopRpTimer()}>
                  {rpStart===null?"開始 RP 短休息":"結束 RP 短休息"}
                </button>
              </div>}
                            <div className="rest-dock rest-dock-dual" data-active={restStart!==null}>
                <Timer size={19}/>
                <span>組間休息 {state.preferences?.autoRest!==false ? "· 自動" : "· 手動"}</span>
                {restStart!==null&&<div className="rest-adjustments" aria-label="調整休息時間">{([15,30] as const).map(seconds=><button type="button" className="button secondary" key={seconds} disabled={!!current.pausedAt||restTarget>=3600} onClick={()=>extendRest(seconds)}>+{seconds} 秒</button>)}</div>}
                <div className="rest-times">
                  <span>已休息 <strong>{Math.floor(restElapsed/60)}:{String(restElapsed%60).padStart(2,"0")}</strong></span>
                  <span>{restStart===null ? "預設目標" : restElapsed>restTarget ? "超時" : "剩餘"}
                    <strong>{restStart===null ? `${Math.floor(restTarget/60)}:${String(restTarget%60).padStart(2,"0")}` :
                      `${Math.floor((restElapsed>restTarget?restElapsed-restTarget:remaining)/60)}:${String((restElapsed>restTarget?restElapsed-restTarget:remaining)%60).padStart(2,"0")}`}
                    </strong>
                  </span>
                </div>
                <button type="button" className="button secondary"
                  disabled={!!current.pausedAt && restStart===null}
                  onClick={()=>restStart===null?startTimer():stopTimer()}>
                  {restStart!==null?"結束休息":"開始休息"}
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className={`training-home training-v3${heroExercises.length?"":" rc03-no-plan-exercises"}${cycle?"":" rc03-no-cycle"}`}>
          <section className="training-v2-metrics" aria-label="本週訓練摘要">
            <div className="card"><small>本週完成</small><strong>{trainingWeek(state,date).reduce((n,d)=>n+d.done,0)} <small>場</small></strong></div>
            <div className="card"><small>{restPreview?"待練計畫工作組":"今日計畫工作組"}</small><strong>{current||day?heroExercises.reduce((n,e)=>n+(e.sets??0),0):"—"} <small>組</small></strong></div>
            <div className="card"><small>本輪待練日</small><strong>{cycle?pendingIds(state,cycle).length:"—"} <small>天</small></strong></div>
            <div className="card"><small>今日完成</small><strong>{completedToday.length} <small>場</small></strong></div>
          </section>
          <UiSurface className="training-today card rc03-training-banner" aria-label={current ? "進行中的訓練" : "目前與下一次訓練"}>
            <TrainingBrandArtwork/>
            <span className="eyebrow">{current?"RESUME WORKOUT":isRest?"REST DAY":completedToday.length?"今日已完成":planned.id || state.weeklySchedule!==undefined?"今日排程":"下一個待練日"}</span>
            <p className="muted">{current?.cycleId?state.cycles?.find(c=>c.id===current.cycleId)?.name??"當次訓練計畫":cycle?.name??"建立你的訓練節奏"}{cycle&&!current?` · 第 ${cycle.round??1} 輪`:""}</p>
            {!current&&isRest&&<p>今天排定休息。你仍可自行選擇開始下方待練課表。</p>}
            {!current&&completedToday.length>0&&<p className="training-completed-status">今日已完成 {completedToday.length} 場訓練。{extraStart?"再次執行此課表將記為額外訓練，不推進 Cycle。":""}</p>}
            {current&&<p className="training-resume-progress" role="status">{current.pausedAt?"已暫停":current.phase==="warmup"?"暖身中":"訓練中"} · 已完成 {completedWorking} / {plannedWorking||"未設定"} 工作組</p>}
            <div className="training-v3-heading">
              <div><h2>{current?.name ?? (day ? day.name : "尚未建立訓練計畫")}</h2>
                <span className="training-v3-caption">{current||day ? `${heroExercises.length} 個動作 · ${heroExercises.reduce((n,e)=>n+(e.sets??0),0)} 個計畫工作組` : "先建立自己的訓練計畫"}</span>
              </div>
              <Link href="/training/plan" className="training-v3-edit" aria-label="編輯課表"><ChevronRight size={17}/></Link>
            </div>
            {current ? (
              <>
                <Link className="jfs-nav-link training-v3-start" href="/training/session">繼續訓練 <ArrowRight size={16}/></Link>
                <details className="training-other-actions">
                  <summary>其他操作</summary>
                  <div className="stack">
                    <button className="text-link" onClick={() => {
                      if (save("將訓練移到今天", s => {
                        const x=s.sessions.find(x=>x.id===current.id)!;
                        x.workoutDate=date;x.scheduledDate=date;x.date=date;
                      }))notify("已移到今天");
                    }}>移到今天</button>
                    <button className="text-link" onClick={() => {
                      if (!confirm("放棄這次訓練？完成的組數會留在歷史，但不計入成果。"))return;
                      if(save("放棄 Session", s=>{
                        const x=s.sessions.find(x=>x.id===current.id)!;
                        x.status="discarded";x.discardedAt=stamp();
                      }))notify("訓練已放棄");
                    }}>放棄本次訓練</button>
                  </div>
                </details>
              </>
            ) : day ? (
              <>
                <UiButton tone="primary" className="training-v3-start" onClick={start}>{isRest?"仍要開始訓練":extraStart?"開始額外訓練":"開始訓練"} <ArrowRight size={16}/></UiButton>
                <details className="training-other-actions">
                  <summary>其他操作</summary>
                  <div className="stack">
                    <button className="text-link" onClick={()=>{
                      if(save("今天休息",s=>(s.schedule??=[]).push({
                        id:uid(),date,kind:"rest",createdAt:stamp(),
                      })))notify("今日已安排休息");
                    }}>今天休息</button>
                    <button className="text-link" onClick={()=>setSkip(true)}>略過本輪訓練日</button>
                  </div>
                </details>
              </>
            ) : (
              <Link className="jfs-nav-link training-v3-start" href={missingScheduleDay?"/training/calendar":"/training/plan"}>{missingScheduleDay?"重新指定排程訓練日":"建立訓練課表"} <ArrowRight size={16}/></Link>
            )}
          </UiSurface>
            {<UiSurface className="card rc03-training-table" aria-label={planTitle}><div className="card-head"><h2>{planTitle}</h2><Link href="/training/exercises" className="text-link">動作資料庫 →</Link></div>{heroExercises.length===0?<div className="training-v2-empty"><Dumbbell size={30} aria-hidden="true"/><h3>尚無今日動作</h3><p className="muted">建立課表或調整排程後，即可在此查看訓練內容。</p><Link href="/training/plan" className="button secondary">前往課表管理</Link></div>:<div className="training-v3-exercises">
              <div className="desktop-v06-only rc03-exercise-head" aria-hidden="true"><span>動作</span><span>計畫組數</span><span>目標次數</span><span>休息</span><span/></div>
              {heroExercises.map((item,index)=><Link href={item.exerciseLibraryId ? `/training/exercises/detail?id=${encodeURIComponent(item.exerciseLibraryId)}` : "/training/plan"} className="training-v3-exercise" key={`${item.exerciseLibraryId??item.name}-${index}`} aria-label={item.exerciseLibraryId ? `查看${item.name}動作詳情` : `編輯${item.name}課表`}>
                <span className="training-v3-exercise-art" aria-hidden="true"><Dumbbell size={20} strokeWidth={1.3}/></span>
                <span className="training-v3-number">{index+1}</span>
                <span className="training-v3-exercise-info">
                  <strong>{item.name}</strong>
                  <small>{item.sets??"—"} × {item.reps??"未設定"}{item.restSeconds!=null?" · 休息 "+item.restSeconds+" 秒":""}</small>
                </span>
                <span className="desktop-v06-only rc03-exercise-number" aria-hidden="true">{item.sets??"—"}</span>
                <span className="desktop-v06-only rc03-exercise-number" aria-hidden="true">{item.reps??"—"}</span>
                <span className="desktop-v06-only rc03-exercise-number" aria-hidden="true">{item.restSeconds==null?"—":item.restSeconds+" 秒"}</span>
                <ChevronRight size={14} aria-hidden="true"/>
              </Link>)}
            </div>}</UiSurface>}
          <TrainingOverviewDetails date={date} />
          <section className="card rc03-recent-training" aria-label="最近訓練"><div className="card-head"><h2>最近訓練</h2><Link href="/training/history" className="text-link">全部紀錄 →</Link></div>
            {state.sessions.filter(s=>s.status==="completed").length?state.sessions.filter(s=>s.status==="completed").slice().sort((a,b)=>(b.workoutDate??b.date).localeCompare(a.workoutDate??a.date)||(b.completedAt??b.createdAt).localeCompare(a.completedAt??a.createdAt)).slice(0,3).map(s=><Link className="rc03-recent-training-row" href={`/training/history/session?id=${encodeURIComponent(s.id)}`} key={s.id}><span><strong>{s.name}</strong><small>{s.workoutDate??s.date}</small></span><strong>{workoutProgress(s).working} 組</strong><ChevronRight size={15} aria-hidden="true"/></Link>):<p className="muted">尚無已完成訓練</p>}
          </section>
          {(completedToday.length > 0 || !!plannedSecond) && (
            <UiSurface className="card stack training-daily-sessions" aria-label="今天完成的訓練">
              <div className="training-daily-sessions-heading">
                <h2>今日訓練 · {completedToday.length} 場已完成</h2>
                <small>共 {Math.round(completedToday.reduce((sum,s) => sum +
                  (s.activeDuration ?? Math.max(0,Date.parse(s.completedAt??s.createdAt)-Date.parse(s.createdAt))) / 60000,0))} 分鐘</small>
              </div>
              {completedToday.map((s,index)=> (
                <Link className="training-daily-session" href={`/training/history/session?id=${encodeURIComponent(s.id)}`} key={s.id}>
                  <span><strong>{String(index+1).padStart(2,"0")} · {s.name}</strong>
                    <small>{s.parentSessionId || s.sessionPart==="second" ? "第二場" : s.isExtra ? "額外訓練" : "第一場"} ·
                      {Math.round((s.activeDuration ??
                        Math.max(0,Date.parse(s.completedAt??s.createdAt)-Date.parse(s.createdAt))) / 60000)} 分鐘</small>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              ))}
              {!current && plannedSecond && <button type="button"
                className="button" id="planned-second" onClick={startPlannedSecond}>
                開始自訂課表第二場 · {plannedSecond.name} <ArrowRight size={16}/>
              </button>}
            </UiSurface>
          )}
          {!current && (
            <UiButton tone="secondary" className="training-add-session"
              onClick={() => setExtraOpen(true)}>＋ 新增一場訓練</UiButton>
          )}
          {cycle && <Link className="training-plan-summary" href="/training/plan">
            <span><small>目前課表</small><strong>{cycle.name}</strong><small>{cycle.days.length} 個訓練日 · 本輪尚有 {pendingIds(state,cycle).length} 天</small></span>
            <ChevronRight size={19}/>
          </Link>}
          {cycle ? (
            <section className="card training-cycle-overview" aria-label="本輪訓練進度">
              <div className="card-head">
                <h2>本輪訓練進度</h2>
                <Link className="text-link" href="/training/plan">調整課表 →</Link>
              </div>
              <div className="training-cycle-overview-metrics">
                <div>
                  <small>目前 Cycle</small>
                  <strong>第 {cycle.round ?? 1} 輪</strong>
                </div>
                <div>
                  <small>本輪已處理訓練日</small>
                  <strong>
                    {cycle.days.length - pendingIds(state, cycle).length} / {cycle.days.length}
                  </strong>
                </div>
              </div>
              <p className="muted training-cycle-overview-note">
                已處理包含完成及明確略過的訓練日，不能視為全部已完成訓練。
              </p>
              {cycle.muscleTargets?.length ? (
                <div className="training-cycle-overview-volume">
                  <MuscleProgress cycle={cycle} />
                </div>
              ) : (
                <p className="muted">尚未設定肌群目標組數。可至訓練計畫設定各肌群的 Cycle 目標。</p>
              )}
              <div className="training-home-links training-cycle-overview-links">
                <Link href="/progress/training">訓練成效 <ChevronRight size={17}/></Link>
                <Link href="/progress/weekly">週期檢視 <ChevronRight size={17}/></Link>
              </div>
            </section>
          ):<section className="card training-cycle-overview" aria-label="訓練週期"><div className="card-head"><h2>訓練週期</h2></div><div className="training-v2-empty"><p className="muted">尚未設定 Cycle 與肌群組數目標。</p><Link className="text-link" href="/training/plan">建立訓練週期 →</Link></div></section>}
          <details className="training-home-tools">
            <summary>其他訓練工具</summary>
            <div className="training-home-links">
              <Link href="/training/warmups">熱身管理 <ChevronRight size={17}/></Link>
              <Link href="/training/activity">Cardio 有氧紀錄 <ChevronRight size={17}/></Link>
            </div>
          </details>
        </div>
      )}
      {extraOpen && !current && (
        <Sheet title="新增一場訓練" onClose={() => setExtraOpen(false)}>
          <p className="muted">僅新增這一次，不會變成常態課表，也不會推進 Cycle。</p>
          <form onSubmit={startExtra} className="stack">
            <Field label="訓練名稱">
              <input name="name" defaultValue="額外訓練" maxLength={80} required />
            </Field>
            <Field label="動作來源">
              <select name="templateDay" defaultValue="-1">
                <option value="-1">空白開始，自行加入動作</option>
                {cycle?.days.map((d,i)=>(
                  <option value={i} key={dayId(cycle,i)}>
                    套用 {d.name} 的動作（不計入 Cycle）
                  </option>
                ))}
              </select>
            </Field>
            <button type="submit" className="button">開始額外訓練 <ArrowRight size={16}/></button>
          </form>
        </Sheet>
      )}
      {skip && (
        <Sheet title="本輪不做這一天" onClose={() => setSkip(false)}>
          <p>
            略過 Day {dayIndex + 1} · {day?.name}
            ，將接續下一個訓練日。臨時休息可直接返回，順序不會改變。
          </p>
          <button
            className="button"
            onClick={() => {
              if (
                cycle &&
                window.confirm("確定本輪不做這一天？這會從待完成清單移除。") &&
                save("使用者確認本輪不做", (s) => {
                  const plan = s.cycles!.find((p) => p.id === cycle.id)!;
                  consumeDay(s, plan, dayId(plan, dayIndex));
                  (s.cycleEvents ??= []).push({
                    id: uid(),
                    cycleId: cycle.id,
                    type: "skipped_for_round",
                    trainingDayId: dayId(cycle, dayIndex),
                    date,
                  });
                })
              ) {
                setSkip(false);
                notify();
              }
            }}
          >
            確認略過
          </button>
        </Sheet>
      )}
      {editingSet && current && ex && (
        <Sheet title="編輯組次" onClose={()=>setEditingSetId(null)}>
          <form className="stack" onSubmit={e=>{
            e.preventDefault();
            const data=new FormData(e.currentTarget);
            const weight=Number(data.get("weight")), reps=Number(data.get("reps"));
            const kind=String(data.get("type")) as Segment["type"];
            if(!Number.isFinite(weight)||weight<0||weight>1000 ||
              !Number.isInteger(reps)||reps<1||reps>500)return;
            if(ex.sets.some(s=>s.parentId===editingSet.id)&&kind!=="working"){
              notify("工作組含延伸組，請先移除延伸組再變更組型");return;
            }
            if(save("編輯訓練組",draft=>{
              const target=draft.sessions.find(s=>s.id===current.id)!.exercises.find(x=>x.id===ex.id)!;
              target.sets=replaceWorkoutSet(target.sets,editingSet.id,{weight,reps,type:kind});
            })){setUndoEdit({sessionId:current.id,exerciseId:ex.id,before:{...editingSet},after:{...editingSet,weight,reps,type:kind}});setEditingSetId(null);notify("已儲存修改");}
          }}>
            <Field label="組型">
              <select name="type" defaultValue={editingSet.type}>
                {editingSet.parentId ? <>
                  <option value="rp">Rest-Pause</option><option value="drop">Drop Set</option>
                </> : <>
                  <option value="working">Working Set</option>
                  {!ex.sets.some(s=>s.parentId===editingSet.id) && <>
                    <option value="warmup">Warm-up</option><option value="rampup">Ramp-up</option>
                  </>}
                </>}
              </select>
            </Field>
            <div className="set-inputs">
              <Num label="重量 kg" name="weight" max={1000} value={editingSet.weight}/>
              <Num label="次數" name="reps" min={1} max={500} step="1" value={editingSet.reps}/>
            </div>
            <button type="submit" className="button">儲存修改</button>
          </form>
        </Sheet>
      )}
      {add && (
        <Sheet title={addMode==="search"?"從動作庫加入":"建立我的動作"} onClose={()=>{setAdd(false);setAddMode("search");}}>
          {addMode==="search" ? <div className="stack">
            <Field label="搜尋動作名稱、品牌或器材">
              <input value={exerciseQuery} autoFocus
                onChange={e=>setExerciseQuery(e.target.value)}
                placeholder="例如 Newtech、器械平胸推"/>
            </Field>
            <div className="exercise-search-results">
              {addResults.slice(0,45).map(item=><button type="button"
                key={item.id} className="simple-row exercise-result"
                onClick={()=>{
                  if(!current)return;
                  const index=current.exercises.length;
                  if(save("從動作庫加入訓練動作",draft=>{
                    const session=draft.sessions.find(s=>s.id===current.id)!;
                    session.exercises.push({id:uid(),exerciseLibraryId:item.id,
                      name:item.source==="personal"?item.name:item.name,
                      muscle:item.muscle,sets:[],allowRestPause:item.allowRestPause,
                      allowDropSet:item.allowDropSet});
                  })){
                    setExercise(index);setAdd(false);setExerciseQuery("");notify("動作已加入");
                  }
                }}>
                <span><strong>{item.nameZh}</strong>
                  <small>{item.brand} · {item.muscle} · {item.source==="personal"?"我的動作":"JFS"}</small>
                </span><Plus size={16}/>
              </button>)}
              {!addResults.length && <p className="muted">沒有符合的動作，可以建立個人動作。</p>}
            </div>
            <button type="button" className="button secondary" onClick={()=>setAddMode("create")}>
              ＋ 建立我的動作
            </button>
          </div> : <form className="stack" onSubmit={e=>{
            e.preventDefault();
            if(!current)return;
            const fd=new FormData(e.currentTarget);
            const name=String(fd.get("name")??"").trim();
            const brand=String(fd.get("brand")??"").trim();
            if(!name)return;
            const id=uid(),index=current.exercises.length;
            const muscle=String(fd.get("muscle")??"Chest");
            if(save("儲存自訂動作並加入當次訓練",draft=>{
              (draft.customExercises??=[]).push({
                id,name,brand,equipment:String(fd.get("equipment")??"Machine"),
                muscle,usage:String(fd.get("usage")??"training") as "training"|"warmup"|"both",
                allowRestPause:fd.get("rp")==="on",allowDropSet:fd.get("drop")==="on",
                createdAt:stamp(),
              });
              draft.sessions.find(s=>s.id===current.id)!.exercises.push({
                id:uid(),exerciseLibraryId:id,name,muscle,sets:[],
                allowRestPause:fd.get("rp")==="on",allowDropSet:fd.get("drop")==="on",
              });
            })){setExercise(index);setAdd(false);setAddMode("search");setExerciseQuery("");notify("已儲存到我的動作庫");}
          }}>
            <Field label="動作名稱"><input name="name" required maxLength={80} placeholder="器械平胸推"/></Field>
            <Field label="器械品牌"><input name="brand" maxLength={80} placeholder="Newtech"/></Field>
            <Field label="器材類型"><select name="equipment" defaultValue="Machine">
              <option>Machine</option><option>Cable</option><option>Dumbbell</option>
              <option>Barbell</option><option>Bodyweight</option><option>Other</option>
            </select></Field>
            <Field label="主要肌群"><select name="muscle">
              {["Chest","Back","Shoulders","Quads","Hamstrings","Glutes","Biceps","Triceps","Calves","Core"]
                .map(m=><option key={m}>{m}</option>)}
            </select></Field>
            <Field label="可使用於"><select name="usage" defaultValue="training">
              <option value="training">訓練</option>
              <option value="warmup">暖身</option>
              <option value="both">暖身與訓練</option>
            </select></Field>
            <label className="check"><input type="checkbox" name="rp"/>Rest-Pause</label>
            <label className="check"><input type="checkbox" name="drop"/>Drop Set</label>
            <button type="submit" className="button">儲存並加入訓練</button>
            <button type="button" className="text-link" onClick={()=>setAddMode("search")}>返回搜尋</button>
          </form>}
        </Sheet>
      )}
    </div>
  );
}

function ExerciseCatalog() {
  const {state,save}=useStore();
  const [query,setQuery]=useState("");
  const [muscle,setMuscle]=useState("");
  const [usage,setUsage]=useState<"all"|"training"|"warmup">("all");
  const [create,setCreate]=useState(false);
  const list=searchExercises(exerciseLibrary(state),query,muscle,usage);
  return <div className="stack">
    <Field label="搜尋名稱、器材或品牌">
      <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Newtech · 平胸推"/>
    </Field>
    <Field label="動作用途">
      <select aria-label="動作用途" value={usage} onChange={e=>setUsage(e.target.value as "all"|"training"|"warmup")}>
        <option value="all">全部動作</option>
        <option value="training">正式訓練</option>
        <option value="warmup">暖身動作</option>
      </select>
    </Field>
    <Field label="肌群">
      <select value={muscle} onChange={e=>setMuscle(e.target.value)}>
        <option value="">全部</option>
        {["Warm-up","Chest","Back","Shoulders","Quads","Hamstrings","Glutes","Biceps","Triceps","Calves","Core"]
          .map(m=><option key={m} value={m}>{m}</option>)}
      </select>
    </Field>
    <button className="button secondary" type="button" onClick={()=>setCreate(true)}>＋ 建立我的動作</button>
    <p className="muted">JFS 動作與我的動作一起搜尋 · {list.length} 個結果</p>
    {list.map(item=><details className="history-list" key={item.id}>
      <summary>{item.nameZh} · {item.brand}</summary>
      <p>{item.muscle} · {item.equipment} · {item.usage==="warmup"?"專用暖身":item.usage==="both"?"暖身與訓練":"正式訓練"} · {item.source==="personal"?"我的動作":"JFS"}</p>
      <div className="exercise-video-placeholder">
        <strong>示範影片待補上</strong>
        <div className="exercise-video-angles">
          {(["正面","側面","45°","背面"] as const).map(label=><span key={label}>{label}</span>)}
        </div>
      </div>
      <Link className="text-link"
        href={item.usage==="warmup"?"/training/warmups":`/training/exercises/detail?id=${encodeURIComponent(item.id)}`}>
        {item.usage==="warmup"?"至暖身管理加入 →":"查看示範與動作詳情 →"}
      </Link>
    </details>)}
    {create && <Sheet title="建立我的動作" onClose={()=>setCreate(false)}>
      <form className="stack" onSubmit={e=>{
        e.preventDefault();
        const fd=new FormData(e.currentTarget);
        const name=String(fd.get("name")??"").trim();
        if(!name)return;
        if(save("新增個人動作庫項目",draft=>{
          (draft.customExercises??=[]).push({
            id:uid(),name,brand:String(fd.get("brand")??"").trim(),
            equipment:String(fd.get("equipment")??"Machine"),
            muscle:String(fd.get("muscle")??"Chest"),
            usage:String(fd.get("usage")??"training") as "warmup"|"training"|"both",
            allowRestPause:false,allowDropSet:false,createdAt:stamp(),
          });
        }))setCreate(false);
      }}>
        <Field label="動作名稱"><input name="name" maxLength={80} required/></Field>
        <Field label="器械品牌"><input name="brand" placeholder="例如 Newtech"/></Field>
        <Field label="器材"><select name="equipment"><option>Machine</option><option>Cable</option>
          <option>Dumbbell</option><option>Barbell</option><option>Bodyweight</option><option>Other</option></select></Field>
        <Field label="肌群"><select name="muscle">
          {["Chest","Back","Shoulders","Quads","Hamstrings","Glutes","Biceps","Triceps","Calves","Core"]
            .map(m=><option key={m}>{m}</option>)}</select></Field>
        <Field label="用途"><select name="usage">
          <option value="training">訓練</option><option value="warmup">暖身</option>
          <option value="both">兩者皆可</option>
        </select></Field>
        <button className="button">儲存到我的動作庫</button>
      </form>
    </Sheet>}
  </div>;
}
