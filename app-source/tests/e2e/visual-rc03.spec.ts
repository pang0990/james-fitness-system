import {test,expect} from "./authenticated";

for (const width of [320,360,390,430,1024,1280,1440,1920]) {
  test(`RC03 workspace fidelity boundaries ${width}px`,async({page})=>{
    test.setTimeout(120000);
    await page.setViewportSize({width,height:900});
    const errors:string[]=[];
    page.on("pageerror",e=>errors.push(e.message));
    const desktop=width>=1024;
    for(const route of ["nutrition","training","progress"]){
      await page.goto("/"+route+"/");
      await expect(page.locator(".loading")).toBeHidden();
      if(route==="nutrition"){
        await expect(page.locator(".nutrition-v3b")).toBeVisible();
        await expect(page.locator(".meal-list--b2")).toBeVisible();
        await expect(page.locator(".rc03-nutrition-week")).toBeVisible();
        await expect(page.locator(".nutrition-v3b .desktop-v06-metrics .desktop-v06-metric")).toHaveCount(4);
        if(desktop) {
          await expect(page.locator(".nutrition-v3b .desktop-v06-metrics")).toBeVisible();
          await expect(page.locator(".desktop-v06-macro-ring")).toBeVisible();
        }else{
          await expect(page.locator(".nutrition-v3b .desktop-v06-metrics")).toBeHidden();
        }
      }else if(route==="training"){
        await expect(page.locator(".rc03-training-banner")).toBeVisible();
        await expect(page.locator(".rc03-brand-banner")).toBeVisible();
        await expect(page.locator(".rc03-recent-training")).toBeVisible();
        await expect(page.locator(".training-week")).toBeVisible();
        // This fixture has no plan or session; the empty panel must still render.
        await expect(page.locator(".rc03-training-table")).toBeVisible();
        await expect(page.locator(".rc03-training-table .training-v2-empty")).toBeVisible();
        await expect(page.locator(".rc03-exercise-head")).toHaveCount(0);
      }else{
        await expect(page.locator(".direction-hero")).toBeVisible();
        await expect(page.locator(".rc03-insight-metrics")).toBeVisible();
        await expect(page.locator(".rc03-responsive-trends")).toBeVisible();
        const range=page.getByRole("group",{name:"趨勢圖期間"});
        for(const label of ["7D","30D","90D","1Y"]){
          const button=range.getByRole("button",{name:label,exact:true});
          await button.click();
          await expect(button).toHaveAttribute("aria-pressed","true");
          await expect(page.locator(".rc03-responsive-trends")).toBeVisible();
        }
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),route+" "+width).toBeLessThanOrEqual(1);
      if(width===390||width===1440)await page.screenshot({path:`test-results/rc03-${route}-${width}.png`,fullPage:true});
    }
    expect(errors).toEqual([]);
  });
}
