import {test,expect,DATA_KEY} from "./authenticated";
import {trainingFixture,segment} from "../fixtures/training-v3";
import {addDays,dateInZone,type Session,type CycleExercise} from "../../src/lib/domain";

const exercises: CycleExercise[] = [
  ["槓鈴臥推","Chest",4,"6–8",180],
  ["上斜啞鈴臥推","Chest",3,"8–12",120],
  ["坐姿划船","Back",3,"10–12",120],
  ["高位下拉","Back",3,"10–12",90],
  ["啞鈴側平舉","Shoulders",3,"12–15",60],
  ["繩索三頭下壓","Triceps",3,"10–15",60],
].map(([name,muscle,sets,reps,restSeconds])=>({name:String(name),muscle:String(muscle),sets:Number(sets),reps:String(reps),restSeconds:Number(restSeconds),allowRestPause:false,allowDropSet:false}));
type Scenario="planned"|"rest"|"completed"|"active";
function scenario(kind:Scenario){
  const date=dateInZone(),state=trainingFixture(),cycle=state.cycles![0];
  cycle.name="RC04.3 隔離驗收課表";
  cycle.days=[{id:"day-a",name:"上肢",exercises},{id:"day-b",name:"下肢",exercises:[{...exercises[0],name:"深蹲",muscle:"Quads"}]},{id:"day-c",name:"全身",exercises}];
  cycle.pending=["day-b","day-c"];
  cycle.muscleTargets=[{muscle:"Chest",target:8,frequency:2,priority:true,allocation:[0,2]},{muscle:"Back",target:6,frequency:2,priority:false,allocation:[0,2]},{muscle:"Shoulders",target:3,frequency:1,priority:false,allocation:[0]},{muscle:"Triceps",target:3,frequency:1,priority:false,allocation:[0]}];
  const make=(id:string,when:string,name:string,status:Session["status"],counted=false):Session=>({id,date:when,workoutDate:when,name,status,createdAt:when+"T01:00:00Z",completedAt:status==="completed"?when+"T02:00:00Z":undefined,activeDuration:3600000,cycleId:counted?cycle.id:undefined,trainingDayId:counted?"day-a":undefined,cycleCounted:counted,round:1,phase:"workout",exercises:[{id:id+"-ex",name:"槓鈴臥推",muscle:"Chest",plannedSets:4,sets:[segment(id+"-1"),segment(id+"-2"),{...segment(id+"-rp"),type:"rp",parentId:id+"-2"},{...segment(id+"-warmup"),type:"warmup"}]}]});
  const completed=make("done-a",kind==="completed"?date:addDays(date,-1),"上肢已完成","completed",true);
  state.sessions=[make("old-3",addDays(date,-6),"較舊訓練","completed"),make("old-2",addDays(date,-3),"前次訓練","completed"),completed,make("discarded",date,"已放棄不顯示","discarded")];
  state.cycleEvents=[{id:"event-a",cycleId:cycle.id,type:"completed",date:completed.date,trainingDayId:"day-a",sessionId:completed.id}];
  state.schedule=[{id:"today-schedule",date,kind:kind==="rest"?"rest":"train",trainingDayId:kind==="rest"?undefined:kind==="completed"?"day-a":"day-c",createdAt:date+"T00:00:00Z"}];
  if(kind==="active"){
    const active=make("active-c",date,"全身進行中","in_progress",true);
    active.trainingDayId="day-c";
    active.exercises=exercises.map((e,i)=>({id:"active-"+i,name:e.name,muscle:e.muscle,plannedSets:e.sets,reps:e.reps,restSeconds:e.restSeconds,sets:i===0?[segment("new-working")]:[]}));
    state.sessions.push(active);
  }
  return {state,date};
}
for(const kind of ["planned","rest","completed","active"] as const){
  test("RC04.3 "+kind+" — complete data and responsive layout",async({page})=>{
    const {state,date}=scenario(kind);
    await page.addInitScript(({state,key})=>{if(!localStorage.getItem("rc043-seeded")){localStorage.setItem(key,JSON.stringify(state));localStorage.setItem("rc043-seeded","1");}},{state,key:DATA_KEY});
    await page.setViewportSize({width:1440,height:900});
    const errors:string[]=[];page.on("pageerror",e=>{errors.push(e.message);console.log("RC043_PAGE_ERROR",e.stack??e.message);});
    await page.goto("/training/");
    const home=page.locator(".training-workspace-v2");
    await expect(home).toBeVisible();
    const progress=page.getByRole("region",{name:"本輪訓練進度"});
    await expect(progress.getByRole("progressbar")).toHaveCount(4);
    await expect(progress.getByRole("progressbar",{name:"Chest 工作組"})).toHaveAttribute("aria-valuenow",kind==="active"?"3":"2");
    await expect(progress.getByRole("progressbar",{name:"Back 工作組"})).toHaveAttribute("aria-valuenow","0");
    const recent=page.getByRole("region",{name:"最近訓練"});
    await expect(recent.locator(".rc03-recent-training-row")).toHaveCount(3);
    await expect(recent.locator(".rc03-recent-training-row").first()).toContainText("上肢已完成");
    await expect(recent).not.toContainText("已放棄");
    const day=page.getByRole("region",{name:"本週訓練狀態"}).locator('[aria-current="date"]');
    await expect(day).toHaveAttribute("aria-label",date+" "+({planned:"已排定",rest:"休息日",completed:"已完成",active:"進行中"}[kind]));
    const banner=home.locator(".rc03-training-banner");
    await expect(banner).toContainText(kind==="rest"?"REST DAY":kind==="active"?"全身進行中":kind==="completed"?"上肢":"全身");
    const table=home.locator(".rc03-training-table");
    await expect(table.locator(".training-v3-exercise")).toHaveCount(kind==="rest"?1:6);
    if(kind==="rest"){
      await expect(page.getByRole("region",{name:"待練課表"})).toBeVisible();
      await expect(banner.getByRole("button",{name:"仍要開始訓練"})).toBeVisible();
    }
    if(kind==="completed"){
      await expect(banner).toContainText("今日已完成 1 場訓練");
      await expect(banner.getByRole("button",{name:"開始額外訓練"})).toBeVisible();
      const done=page.getByRole("region",{name:"今天完成的訓練"});
      await expect(done).toContainText("1 場已完成");
      await expect(done.getByRole("link",{name:/上肢已完成/})).toHaveAttribute("href",/training\/history\/session\/?\?id=done-a/);
    }
    for(const width of [1440,1280,1024,768,430,390,320]){
      await page.setViewportSize({width,height:900});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),kind+" "+width).toBeLessThanOrEqual(1);
      for(const selector of [".rc03-training-banner",".rc03-training-table",".training-week",".training-cycle-overview",".rc03-recent-training"]){
        const box=await home.locator(selector).boundingBox();expect(box).not.toBeNull();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width+1);
      }
      if(width===390||width===1440)await page.screenshot({path:"test-results/rc043-"+kind+"-"+width+".png",fullPage:true});
    }
    if(kind==="completed"){
      await banner.getByRole("button",{name:"開始額外訓練"}).click();
      await expect(page).toHaveURL(/training\/session/);
      const stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DATA_KEY);
      const active=stored.sessions.find((s:Session)=>s.status==="in_progress");
      expect(active.isExtra).toBe(true);
      expect(active.sessionPart).toBe("extra");
      expect(stored.cycles[0].pending).toEqual(["day-b","day-c"]);
    }
    expect(errors).toEqual([]);
  });
}
