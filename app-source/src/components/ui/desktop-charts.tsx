import { addDays, type AppState } from "@/lib/domain";
import { metricPoints, LineChart, type Point } from "../trends";
import { EmptyTrendArtwork } from "./brand-artwork";

function DailyBars({ points, start, end, unit, color, bucketDays=1 }: {
  points: Point[]; start: string; end: string; unit: string; color: string; bucketDays?:number;
}) {
  const count = Math.max(1, Math.ceil((Math.round((Date.parse(end)-Date.parse(start))/86400000)+1)/bucketDays));
  const maximum = Math.max(1, ...points.map(p=>p.value));
  const step = 410/count;
  if (!points.length) return <div className="desktop-chart-empty"><EmptyTrendArtwork/><p>此期間尚無紀錄</p></div>;
  return <>
    <svg viewBox="0 0 480 175" role="img" aria-label={`${bucketDays===7?"每七日訓練量":"每日紀錄"}，${unit}，${points.length} 個有紀錄區段`}>
      {[0,.5,1].map(f=><g key={f}><line x1="55" x2="465" y1={150-f*125} y2={150-f*125} stroke="currentColor" opacity=".13"/><text x="49" y={153-f*125} textAnchor="end" fontSize="10" fill="currentColor">{Math.round(maximum*f).toLocaleString()}</text></g>)}
      {points.map(p=>{
        const i=Math.floor(Math.round((Date.parse(p.date)-Date.parse(start))/86400000)/bucketDays);
        const h=Math.max(0,p.value/maximum*125);
        return <rect key={p.date} x={55+i*step+step*.12} y={150-h} width={step*.76} height={h} rx={Math.min(3,step*.12)} fill={color}><title>{p.date}: {p.value} {unit}</title></rect>;
      })}
      <text x="55" y="167" fontSize="10" fill="currentColor">{start}</text><text x="465" y="167" fontSize="10" textAnchor="end" fill="currentColor">{end}</text>
    </svg>
    <details><summary>{bucketDays===7?"查看每七日數值":"查看每日數值"}</summary><table><thead><tr><th>{bucketDays===7?"區間起日":"日期"}</th><th>{unit}</th></tr></thead><tbody>{points.map(p=><tr key={p.date}><td>{p.date}</td><td>{p.value}</td></tr>)}</tbody></table></details>
  </>;
}
function weeklyLoad(points:Point[],start:string):Point[]{
  const buckets=new Map<string,number>();
  for(const p of points){
    const days=Math.round((Date.parse(p.date)-Date.parse(start))/86400000);
    const key=addDays(start,Math.floor(days/7)*7);
    buckets.set(key,(buckets.get(key)??0)+p.value);
  }
  return [...buckets].sort(([a],[b])=>a.localeCompare(b)).map(([date,value])=>({date,value:Math.round(value*100)/100}));
}
export function DesktopTrends({ state, date, start=addDays(date,-6),responsive=false }: { state: AppState; date: string; start?: string;responsive?:boolean }) {
  const points=(key:string)=>metricPoints(state,key).filter(p=>p.date>=start && p.date<=date && Number.isFinite(p.value));
  return <section className={(responsive?"rc03-responsive-trends":"desktop-v06-only")+" desktop-v06-trends"} aria-label="期間數據圖表">
    <div className="card"><h2>每日熱量 · kcal</h2><DailyBars points={points("kcal")} start={start} end={date} unit="kcal" color="#efdaaa"/><small>僅顯示已記錄數值，未完整記餐日可能只含部分攝取。</small></div>
    <div className="card"><h2>{responsive?"每七日訓練總重量":"訓練總重量"} · kg</h2><DailyBars points={responsive?weeklyLoad(points("load"),start):points("load")} start={start} end={date} unit="kg" color="#b5d8e6" bucketDays={responsive?7:1}/><small>已完成訓練，排除暖身及遞增組；空白表示無紀錄。{responsive?"依所選起日每七日分組，末段可能不足七日。":""}</small></div>
    <div className="card"><h2>蛋白質 · g</h2><LineChart points={points("p")} unit="g"/><small>已記錄的每日攝取量。</small></div>
  </section>;
}
export function DesktopMacroRing({ p,c,f }: {p:number;c:number;f:number}) {
  const amounts=[p*4,c*4,f*9], total=amounts.reduce((a,b)=>a+b,0);
  const colors=["#99bc82","#b5d8e6","#e4c68e"];
  let offset=0;
  return <div className="desktop-v06-only desktop-v06-macro-ring">
    <h2>營養供能比例</h2>
    {total>0 && amounts.every(v=>Number.isFinite(v)&&v>=0) ? <>
      <svg viewBox="0 0 150 150" role="img" aria-label={`蛋白質 ${p} g，碳水 ${c} g，脂肪 ${f} g`}>
        {amounts.map((v,i)=>{const length=v/total*339.292;const from=offset;offset+=length;return <circle key={i} cx="75" cy="75" r="54" fill="none" stroke={colors[i]} strokeWidth="16" strokeDasharray={`${length} ${339.292-length}`} strokeDashoffset={-from} transform="rotate(-90 75 75)"/>;})}
        <text x="75" y="73" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor">{Math.round(total)}</text><text x="75" y="92" textAnchor="middle" fontSize="11" fill="currentColor">換算 kcal</text>
      </svg>
      <div>{["蛋白質","碳水","脂肪"].map((label,i)=><p key={label}>{label} · {Math.round(amounts[i]/total*100)}%</p>)}</div>
      <small>依 4/4/9 換算，可能與食物標示熱量不同。</small>
    </> : <p>尚無可計算的營養紀錄</p>}
  </div>;
}
