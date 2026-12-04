import { test, expect } from "./authenticated";
import { textContrast } from "./text-contrast";

const routes = ["today","nutrition","training","progress","settings","explore"] as const;
for (const width of [320,360,390,430,768,1024,1440]) {
  test(`mobile V0.4 viewport boundary at ${width}px`, async ({page}) => {
    test.setTimeout(120000);
    await page.setViewportSize({width,height:844});
    const errors:string[]=[];
    page.on("pageerror",error=>errors.push(error.message));
    const mobile=width<1024;
    for (const route of routes) {
      await page.goto("/"+route+"/");
      const root=page.locator('.app[data-mobile-design="v04"]');
      await expect(root).toBeVisible();
      await expect(page.locator(".loading")).toBeHidden();
      const dock=page.getByRole("navigation",{name:"手機主導覽"});
      if(mobile){
        await expect(dock).toBeVisible();
        await expect(dock.getByRole("link")).toHaveCount(5);
        const active = dock.locator('a[aria-current="page"]');
        if (await active.count()) {
          await expect(active).toHaveCount(1);
          expect(await textContrast(active)).toBeGreaterThanOrEqual(4.5);
        }
        await expect(root).toHaveCSS("background-color","rgb(244, 245, 243)");
        await expect(page.locator(".sidebar")).toBeHidden();
      } else {
        await expect(dock).toBeHidden();
        expect(await root.evaluate(el=>getComputedStyle(el).getPropertyValue("--mobile-gutter").trim())).toBe("");
      }
      if(route==="today") {
        const summary=page.locator(".mobile-v04-summary");
        if(mobile) await expect(summary).toBeVisible(); else await expect(summary).toBeHidden();
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),route+" at "+width).toBeLessThanOrEqual(1);
      if(width===390 || width===1440) await page.screenshot({path:`test-results/mobile-v04-${route}-${width}.png`,fullPage:true});
    }
    expect(errors).toEqual([]);
  });
}
test("Explore uses the existing content routes and selects only one mobile tab",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/today/");
  const dock=page.getByRole("navigation",{name:"手機主導覽"});
  await dock.getByRole("link",{name:"Explore"}).click();
  await expect(page.getByTestId("mobile-explore")).toBeVisible();
  await expect(dock.locator('[aria-current="page"]')).toHaveCount(1);
  for(const [name,path] of [["動作資料庫","training/exercises"],["健身誌","knowledge"],["食譜","nutrition/recipes"]]){
    await page.goto("/explore/");
    await page.getByTestId("mobile-explore").getByRole("link",{name:new RegExp(name)}).click();
    await expect(page).toHaveURL(new RegExp("/"+path+"/?$"));
    await expect(dock.getByRole("link",{name:"Explore"})).toHaveAttribute("aria-current","page");
    await expect(dock.locator('[aria-current="page"]')).toHaveCount(1);
  }
});

test("unified desktop/mobile shares one Today store across breakpoint changes",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/today/");
  const root=page.locator('.app.jfs-desktop-v06[data-mobile-design="v04"]');
  await expect(root).toBeVisible();
  await expect(page.locator(".loading")).toBeHidden();
  const mobile=page.locator(".mobile-v04-summary");
  const desktop=page.locator(".desktop-v06-metrics");
  const mobileWater=mobile.locator(".mobile-v04-metric").filter({hasText:"飲水"}).locator("strong");
  const desktopWater=desktop.locator(".desktop-v06-metric").filter({hasText:"飲水"}).locator("strong");
  const dock=page.getByRole("navigation",{name:"手機主導覽"});
  const sidebar=page.getByRole("navigation",{name:"桌面主導覽"});
  await expect(mobile).toBeVisible();
  await expect(desktop).toBeHidden();
  const previous=Number((await mobileWater.innerText()).replace(/[^0-9]/g,""));
  const add=page.locator(".today-v3-water-actions button").first();
  const increment=Number((await add.innerText()).replace(/[^0-9]/g,""));
  expect(increment).toBeGreaterThan(0);
  await add.click();
  const expected=(previous+increment).toLocaleString("en-US")+" ml";
  await expect(mobileWater).toHaveText(expected);
  for(const width of [1023,1024,1440,390]){
    await page.setViewportSize({width,height:844});
    if(width>=1024){
      await expect(mobile).toBeHidden();
      await expect(desktop).toBeVisible();
      await expect(desktopWater).toHaveText(expected);
      await expect(dock).toBeHidden();
      await expect(sidebar).toBeVisible();
    }else{
      await expect(mobile).toBeVisible();
      await expect(desktop).toBeHidden();
      await expect(mobileWater).toHaveText(expected);
      await expect(dock).toBeVisible();
      await expect(sidebar).toBeHidden();
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
  }
});

test("RC02 desktop calendar and brand artwork stay desktop-only",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/today/");
  await expect(page.locator(".loading")).toBeHidden();
  const calendar=page.locator(".desktop-today-calendar");
  const banner=page.locator(".desktop-plan-art");
  await expect(calendar).toBeVisible();
  await expect(calendar.locator('[aria-current="date"]')).toHaveCount(1);
  const days=await calendar.locator(".desktop-calendar-day").count();
  expect(days).toBeGreaterThanOrEqual(28);
  expect(days).toBeLessThanOrEqual(31);
  await expect(calendar.getByRole("link",{name:"查看完整訓練日曆"})).toHaveAttribute("href",/training\/calendar/);
  await expect(banner).toBeVisible();
  await expect(page.locator(".today-v3-grid > .desktop-v06-metrics .desktop-v06-metric")).toHaveCount(4);
  const box=await calendar.boundingBox();
  const focus=await page.locator(".today-v3-focus").boundingBox();
  expect(box!.x).toBeGreaterThan(focus!.x);
  await page.screenshot({path:"test-results/rc02-today-desktop.png",fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await expect(calendar).toBeHidden();
  await expect(banner).toBeHidden();
  await expect(page.locator(".mobile-v04-summary")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({path:"test-results/rc02-today-mobile.png",fullPage:true});
});
