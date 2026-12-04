import {test,expect,DATA_KEY} from "./authenticated";
import {trainingFixture,segment} from "../fixtures/training-v3";
import {dateInZone} from "../../src/lib/domain";

for(const width of [320,390,1024,1440,1920]){
  test(`Training V2 empty account ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto("/training/");
    const workspace=page.locator(".training-workspace-v2");
    await expect(workspace).toBeVisible();
    await expect(page.getByRole("region",{name:"本週訓練摘要"})).toBeVisible();
    await expect(workspace.locator(".training-v2-metrics > .card")).toHaveCount(4);
    await expect(page.getByRole("region",{name:"今日課表"})).toBeVisible();
    await expect(page.getByRole("region",{name:"本週訓練狀態"})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    if(width===1440) {
      const box=await workspace.boundingBox(), main=await page.locator(".main").boundingBox();
      expect(box!.width/main!.width).toBeGreaterThan(.8);
    }
    if(width===390||width===1440) await page.screenshot({path:`test-results/training-v2-empty-${width}.png`,fullPage:true});
  });
}
test("Training V2 retains the current session snapshot, real week and history navigation",async({page})=>{
  const state=trainingFixture(), session=state.sessions.find(s=>s.status==="in_progress")!;
  session.workoutDate=dateInZone();session.exercises[0].sets=[segment()];
  state.cycles![0].days[0].name="新的課表名稱";
  await page.addInitScript(({state,key})=>{if(!localStorage.getItem("jfs-training-v2-seeded")){localStorage.setItem(key,JSON.stringify(state));localStorage.setItem("jfs-training-v2-seeded","true");}},{state,key:DATA_KEY});
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/training/");
  await expect(page.getByRole("region",{name:"進行中的訓練"})).toContainText("上肢訓練");
  await expect(page.getByRole("region",{name:"今日課表"})).toContainText("胸推");
  await expect(page.getByRole("region",{name:"今日課表"})).not.toContainText("新的課表名稱");
  await expect(page.getByRole("navigation",{name:"訓練快捷入口"}).getByRole("link")).toHaveCount(7);
  await expect(page.locator(".rc03-exercise-head")).toBeVisible();
  await expect(page.locator(".rc03-training-table .training-v3-exercise")).toHaveCount(session.exercises.length);
  const resume=page.getByRole("link",{name:"繼續訓練"});
  await expect(resume).toHaveCSS("background-color","rgb(76, 116, 55)");
  const table=page.locator(".rc03-training-table");
  const box=await table.boundingBox();
  expect(box!.height).toBeLessThan(380);
  await page.screenshot({path:"test-results/training-v2-populated-1440.png",fullPage:true});
  await page.screenshot({path:"test-results/training-v2-populated-1440-viewport.png"});
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await expect(page.locator(".rc03-exercise-head")).toBeHidden();
  await expect(resume).toBeVisible();
  const actionBox=await resume.boundingBox();
  expect(actionBox!.height).toBeGreaterThanOrEqual(44);
  const planBox=await table.boundingBox();
  const weekBox=await page.locator(".training-week").boundingBox();
  const cycleBox=await page.locator(".training-cycle-overview").boundingBox();
  const quickBox=await page.locator(".training-quick-links").boundingBox();
  expect(planBox!.y).toBeLessThan(weekBox!.y);
  expect(cycleBox!.y).toBeLessThan(quickBox!.y);
  await page.screenshot({path:"test-results/training-v2-populated-390.png",fullPage:true});
  await page.screenshot({path:"test-results/training-v2-populated-390-viewport.png"});
  await page.getByRole("link",{name:"繼續訓練"}).click();
  await expect(page.getByRole("heading",{name:"上肢訓練",exact:true})).toBeVisible();
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).sessions.filter((s:any)=>s.status==="in_progress").length,DATA_KEY)).toBe(1);
});
