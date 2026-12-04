import {test,expect,DATA_KEY} from "./authenticated";
import {trainingFixture} from "../fixtures/training-v3";
import type {AppState} from "../../src/lib/domain";

const groups=["個人資料與目標","健身偏好","個人化","帳號與資料"];
for(const width of [320,390,768,1024,1440]){
  test("RC04.5 settings and explore "+width,async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.emulateMedia({reducedMotion:"reduce"});
    const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto("/settings/");
    const home=page.locator(".settings-index");
    await expect(home).toBeVisible();
    for(const name of groups)await expect(home.getByRole("region",{name,exact:true})).toBeVisible();
    await expect(home.locator(".rc045-setting-row")).toHaveCount(13);
    await expect(home.getByRole("region",{name:"帳號摘要"})).toContainText("尚未完成個人資料設定");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    if([390,1440].includes(width))await page.screenshot({path:"test-results/rc045-settings-"+width+".png",fullPage:true});
    await home.getByRole("link",{name:/個人資料 稱呼/}).click();
    await expect(page.getByRole("link",{name:"完成首次設定"})).toBeVisible();
    await expect(page.getByRole("button",{name:"儲存設定"})).toHaveCount(0);
    await page.goto("/settings/");
    await home.getByRole("link",{name:/健康資料 Apple Health/}).click();
    await expect(page.getByRole("heading",{name:"尚未連接 Apple 健康"})).toBeVisible();
    if(width>=1024){
      const nav=page.getByRole("navigation",{name:"桌面內容導覽"});
      await expect(nav.getByRole("link",{name:"設定",exact:true})).toHaveAttribute("aria-current","page");
      await nav.getByRole("link",{name:"Explore",exact:true}).click();
      await expect(nav.getByRole("link",{name:"Explore",exact:true})).toHaveAttribute("aria-current","page");
    }else await page.getByRole("navigation",{name:"手機主導覽"}).getByRole("link",{name:"Explore"}).click();
    const explore=page.getByTestId("mobile-explore");
    await expect(explore.getByRole("heading",{name:"探索你的健康日常"})).toBeVisible();
    await expect(explore.getByRole("link")).toHaveCount(3);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    if([390,1440].includes(width)){
      await page.goto("/explore/");
      await expect(explore).toBeVisible();
      await page.screenshot({path:"test-results/rc045-explore-"+width+".png",fullPage:true,animations:"disabled"});
    }
    for(const [name,path] of [["動作資料庫","training/exercises"],["健身誌","knowledge"],["食譜","nutrition/recipes"]]){
      await page.goto("/explore/");
      await explore.getByRole("link",{name:new RegExp(name)}).click();
      await expect(page).toHaveURL(new RegExp("/"+path+"/?$"));
      if(width>=1024) await expect(page.getByRole("navigation",{name:"桌面內容導覽"}).getByRole("link",{name,exact:true})).toHaveAttribute("aria-current","page");
    }
    expect(errors).toEqual([]);
  });
}
test("RC04.5 profile and preference save, optional body fat and no training data changes",async({page})=>{
  const state=trainingFixture();
  state.profile={name:"測試帳號",age:30,height:175,weight:75,sex:"male",frequency:2,experiencedCut:false,goal:"GAIN",eligible:true,timezone:"Asia/Taipei",waterTarget:2000,bodyFat:18};
  await page.addInitScript(({state,key})=>{if(!localStorage.getItem("rc045-seeded")){localStorage.setItem(key,JSON.stringify(state));localStorage.setItem("rc045-seeded","1");}},{state,key:DATA_KEY});
  await page.goto("/settings/");
  await expect(page.getByRole("region",{name:"帳號摘要"})).toContainText("測試帳號");
  await page.getByRole("link",{name:/個人資料 稱呼/}).click();
  await page.getByLabel("稱呼",{exact:true}).fill("RC045");
  await page.getByRole("button",{name:"儲存設定"}).click();
  const stored=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!) as AppState,DATA_KEY);
  await expect.poll(async()=>(await stored()).profile?.name).toBe("RC045");
  await page.goto("/settings/body/");
  const bodyFat=page.getByLabel("體脂率 %（選填）",{exact:true});
  await bodyFat.fill("20");
  await page.getByRole("button",{name:"儲存設定"}).click();
  await expect.poll(async()=>(await stored()).profile?.bodyFat).toBe(20);
  await page.reload();await expect(bodyFat).toHaveValue("20");
  await bodyFat.clear();await page.getByRole("button",{name:"儲存設定"}).click();
  await expect.poll(async()=>(await stored()).profile?.bodyFat).toBeUndefined();
  await page.reload();await expect(bodyFat).toHaveValue("");
  await page.goto("/settings/training/");
  await page.getByLabel("預設休息秒數",{exact:true}).fill("90");
  await page.getByLabel("訓練時顯示 RIR 輸入（不影響既有歷史）",{exact:true}).uncheck();
  await page.getByRole("button",{name:"儲存設定"}).click();
  await expect.poll(async()=>(await stored()).preferences?.restSeconds).toBe(90);
  const final=await stored();
  expect(final.preferences?.showRir).toBe(false);
  expect(final.sessions).toEqual(state.sessions);
  expect(final.cycles).toEqual(state.cycles);
});
