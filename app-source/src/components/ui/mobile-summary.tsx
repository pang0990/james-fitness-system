import type { LucideIcon } from "lucide-react";

type Metric = {label:string;value:string;unit:string;target?:number|null;amount?:number;Icon:LucideIcon};
export function MobileSummary({items}:{items:Metric[]}) {
  return <section className="mobile-v04-only mobile-v04-summary" aria-label="今日數據摘要">
    {items.map(({label,value,unit,target,amount,Icon})=>{
      const percent=typeof target==="number" && target>0 && Number.isFinite(target) && typeof amount==="number" && Number.isFinite(amount)
        ? Math.max(0,Math.min(100,amount/target*100)):null;
      return <div className="mobile-v04-metric" key={label}>
        <span><Icon size={16} aria-hidden="true"/>{label}</span>
        <strong>{value}<small> {unit}</small></strong>
        {percent!==null && <><div className="mobile-v04-track" aria-hidden="true"><i style={{width:percent+"%"}}/></div><small>目標 {target} {unit}</small></>}
      </div>;
    })}
  </section>;
}
