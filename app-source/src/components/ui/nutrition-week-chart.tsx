import { addDays, mealTotals, visibleMeals, type AppState } from "@/lib/domain";
import { BrandVisual } from "./brand-visual";
import { EmptyTrendArtwork } from "./brand-artwork";

/** Macro energy is estimated using 4/4/9, not substituted for logged kcal. */
export function NutritionWeekChart({state,date}:{state:AppState;date:string}){
  const logged=new Set([...visibleMeals(state).map(m=>m.date),...state.days.filter(d=>d.complete).map(d=>d.date)]);
  const rows=Array.from({length:7},(_,i)=>{
    const day=addDays(date,i-6);
    const m=mealTotals(state,day);
    return {day,logged:logged.has(day),p:m.p*4,c:m.c*4,f:m.f*9};
  });
  const max=Math.max(1,...rows.filter(r=>r.logged).map(r=>r.p+r.c+r.f));
  return <section className="card rc03-nutrition-week" aria-label="近七日營養供能">
    <h2>近七日營養供能</h2>
    <div className="rc03-macro-legend"><span><i className="macro-p"/>蛋白質</span><span><i className="macro-c"/>碳水</span><span><i className="macro-f"/>脂肪</span></div>
    {rows.some(r=>r.logged)?<>
      <div className="rc03-week-bars" role="img" aria-label="近七日蛋白質、碳水、脂肪換算熱量，未記錄日留白">
        {rows.map(r=><div className="rc03-week-col" key={r.day}>
          <div className="rc03-week-column" title={r.logged? r.day+"：換算 "+Math.round(r.p+r.c+r.f)+" kcal":r.day+"：尚無紀錄"}>
            {r.logged&&<div className="rc03-week-stack" style={{height:Math.max(0,(r.p+r.c+r.f)/max*100)+"%"}}>
              {(["f","c","p"] as const).map(k=><i key={k} className={"macro-"+k} style={{flexGrow:Math.max(0,r[k]),flexBasis:0}}/>)}
            </div>}
          </div><small>{r.day.slice(5).replace("-","/")}</small>
        </div>)}
      </div>
      <details><summary>每日換算數值</summary><table><thead><tr><th>日期</th><th>蛋白質</th><th>碳水</th><th>脂肪</th></tr></thead><tbody>{rows.map(r=><tr key={r.day}><td>{r.day.slice(5)}</td>{(["p","c","f"] as const).map(k=><td key={k}>{r.logged?Math.round(r[k]):"—"}</td>)}</tr>)}</tbody></table></details>
    </>:<div className="rc03-empty"><BrandVisual id="VIS-011" className="rc03-empty-image" fallback={<EmptyTrendArtwork/>}/><p>尚無飲食紀錄</p></div>}
    <small>依 4/4/9 換算 kcal；可能與食物標示熱量不同。未記錄不視為零。</small>
  </section>;
}
