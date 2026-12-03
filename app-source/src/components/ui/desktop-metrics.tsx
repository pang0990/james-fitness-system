import type { LucideIcon } from "lucide-react";
export type DesktopMetric = {
  label: string;
  value: string | number;
  unit: string;
  target?: number | null;
  amount?: number;
  icon: LucideIcon;
  trend?: {date:string;value:number}[];
  trendLabel?: string;
  accent?: string;
};
function MetricTrend({points,color,label}:{points:{date:string;value:number}[];color:string;label:string}){
  if(!points.length)return null;
  const first=Date.parse(points[0].date);
  const end=Date.parse(points[points.length-1].date);
  const span=Math.max(86400000,end-first);
  const max=Math.max(1,...points.map(p=>p.value));
  return <svg className="desktop-metric-trend" viewBox="0 0 112 30" role="img" aria-label={label+"，"+points.length+" 天有紀錄"}>
    <path d="M3 27H109" stroke="currentColor" opacity=".12"/>
    {points.map(p=>{const x=5+(Date.parse(p.date)-first)/span*101;const h=Math.max(1,Math.min(25,p.value/max*25));return <rect key={p.date} x={x-2} y={27-h} width="4" height={h} rx="2" fill={color}><title>{p.date}: {p.value}</title></rect>;})}
  </svg>;
}
export function DesktopMetrics({ items }: { items: DesktopMetric[] }) {
  return (
    <section className="desktop-v06-only desktop-v06-metrics" aria-label="數據摘要">
      {items.map(({ label, value, unit, target, amount, icon: Icon,trend,trendLabel,accent }) => {
        const percent = typeof target === "number" && target > 0 && typeof amount === "number" && Number.isFinite(amount)
          ? Math.max(0, Math.min(100, amount / target * 100)) : null;
        return <div className="desktop-v06-metric" key={label}>
          <span className="desktop-v06-metric-label"><span className="desktop-metric-icon"><Icon aria-hidden="true" /></span>{label}</span>
          <strong>{value} <small>{unit}</small></strong>
          {trend&&<MetricTrend points={trend} color={accent??"#769d60"} label={trendLabel??"近7日"+label}/>}
          {percent !== null && <><span className="desktop-v06-metric-track" aria-hidden="true"><i style={{ width: percent + "%" }} /></span>
            <small>目標 {target} {unit}</small></>}
        </div>;
      })}
    </section>
  );
}
