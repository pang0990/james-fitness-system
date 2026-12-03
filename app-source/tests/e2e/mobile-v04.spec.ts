import { test, expect } from "./authenticated";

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
        await expect(root).toHaveCSS("background-color","rgb(244, 245, 243)");
        await expect(page.locator(".sidebar")).toBeHidden();
      } else {
        await expect(dock).toBeHidden();
        expect(await root.evaluate(el=>getComputedStyle(el).getPropertyValue("--mobile-gutter").trim())).toBe("");
      }
      if(route==="today") {
        const summary=page.getByRole("region",{name:"今日數據摘要",includeHidden:true});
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
