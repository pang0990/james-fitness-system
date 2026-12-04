import {test,expect,DATA_KEY} from "./authenticated";
import {trainingFixture,segment} from "../fixtures/training-v3";
import {textContrast} from "./text-contrast";

for(const width of [320,390,768,1024,1440]){
  test("RC04.4 recording and timer accessibility "+width,async({page})=>{
    const state=trainingFixture();
    const session=state.sessions.find(s=>s.status==="in_progress")!;
    session.exercises[0].sets=[segment()];
    await page.addInitScript(({state,key})=>{if(!localStorage.getItem("rc044-seeded")){localStorage.setItem(key,JSON.stringify(state));localStorage.setItem("rc044-seeded","1");}},{state,key:DATA_KEY});
    await page.setViewportSize({width,height:844});
    const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto("/training/session/");
    const form=page.locator(".workout-set-entry");
    await expect(form).toBeVisible();
    await expect(page.getByRole("progressbar",{name:"訓練工作組進度"})).toHaveAttribute("value","1");
    await expect(page.locator(".rc044-exercise-progress")).toContainText("1 / 3");
    await expect(page.locator(".rest-dock:not(.rp-short-rest)")).toHaveCSS("position","static");
    const weight=form.locator('[name="weight"]'),reps=form.locator('[name="reps"]'),rir=form.locator('[name="rir"]');
    await weight.fill("62.5");await reps.fill("9");await rir.fill("2");
    const submit=page.getByRole("button",{name:"完成這一組",exact:true});
    await submit.scrollIntoViewIfNeeded();
    await submit.click({trial:true});await submit.click();
    await expect(page.getByRole("progressbar",{name:"訓練工作組進度"})).toHaveAttribute("value","2");
    await expect(page.locator(".set-history")).toContainText("62.5 kg × 9 · RIR 2");
    await expect(page.locator(".rest-dock:not(.rp-short-rest)")).toHaveAttribute("data-active","true");
    await expect(page.locator(".rest-dock:not(.rp-short-rest)")).toHaveCSS("position","static");
    await page.getByRole("button",{name:"開始 RP 短休息",exact:true}).click();
    await expect(page.locator(".rp-short-rest")).toHaveCSS("position","static");
    await expect(page.locator(".rest-dock:not(.rp-short-rest)")).toBeVisible();
    await expect(page.locator(".rp-short-rest")).toHaveAttribute("data-active","true");
    await page.getByRole("button",{name:"暫停訓練",exact:true}).click();
    await expect(submit).toBeDisabled();
    await page.getByRole("button",{name:"繼續訓練",exact:true}).click();
    await expect(submit).toBeEnabled();
    expect(await textContrast(page.locator(".exercise-focus h2").first())).toBeGreaterThanOrEqual(4.5);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    await submit.scrollIntoViewIfNeeded();
    await submit.click({trial:true});
    if(width===390||width===1440)await page.screenshot({path:"test-results/rc044-active-"+width+".png",fullPage:true});
    expect(errors).toEqual([]);
  });
}
