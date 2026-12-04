import Link from "next/link";
import { CalendarDays, ChevronRight } from "lucide-react";
import type { AppState } from "@/lib/domain";

export function DesktopTodayCalendar({state,date}:{state:AppState;date:string}) {
  const [year,month] = date.split("-").map(Number);
  const first = new Date(Date.UTC(year,month-1,1));
  const offset = (first.getUTCDay()+6)%7;
  const days = new Date(Date.UTC(year,month,0)).getUTCDate();
  const completed = new Map<string,number>();
  for (const session of state.sessions) {
    if(session.status!=="completed") continue;
    const key=session.workoutDate ?? session.date;
    completed.set(key,(completed.get(key)??0)+1);
  }
  const prefix=date.slice(0,7);
  const monthTotal=[...completed].filter(([key])=>key.startsWith(prefix+"-")).reduce((sum,[,n])=>sum+n,0);
  return <section className="desktop-v06-only desktop-today-calendar card" aria-label="本月訓練日曆">
    <div className="desktop-calendar-heading"><h2><CalendarDays size={17} aria-hidden="true"/> 訓練日曆</h2><Link href="/training/calendar" aria-label="查看完整訓練日曆"><ChevronRight size={18} aria-hidden="true"/></Link></div>
    <strong className="desktop-calendar-month">{year} 年 {month} 月</strong>
    <div className="desktop-calendar-grid">
      {["一","二","三","四","五","六","日"].map(day=><span className="desktop-calendar-weekday" key={day}>{day}</span>)}
      {Array.from({length:offset},(_,i)=><span aria-hidden="true" key={"empty"+i}/>)}
      {Array.from({length:days},(_,i)=>{
        const key=prefix+"-"+String(i+1).padStart(2,"0");
        const count=completed.get(key)??0;
        return <span key={key} className={"desktop-calendar-day"+(key===date?" is-current":"")+(count?" has-session":"")} aria-current={key===date?"date":undefined} aria-label={key+(count?"，完成 "+count+" 場訓練":"，無已完成訓練")}><span>{i+1}</span>{count>0&&<i aria-hidden="true"/>}</span>;
      })}
    </div>
    <div className="desktop-calendar-footer"><span><i aria-hidden="true"/> 已完成訓練</span><strong>{monthTotal} 場</strong></div>
  </section>;
}
