import { test, expect } from "./authenticated";

const sections = ["today", "nutrition", "training", "progress"] as const;

for (const [width, height, dock] of [
  [390, 844, true],
  [768, 1024, true],
  [1024, 768, false],
  [1440, 900, false],
] as const) {
  test(`shared navigation: all 4 workspaces at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const section of sections) {
      await page.goto("/" + section + "/");
      await expect(page.locator(".app.jfs3-shell")).toBeVisible();
      await expect(page.locator(".topbar")).toBeVisible();
      const sidebar = page.getByRole("navigation", { name: "桌面主導覽" });
      const bottom = page.getByRole("navigation", { name: "手機主導覽" });
      if (dock) {
        await expect(bottom).toBeVisible();
        await expect(sidebar).toBeHidden();
        await expect(bottom.getByRole("link", { name: ({today:"Today",nutrition:"Journal",training:"Training",progress:"Insights"})[section] }))
          .toHaveAttribute("aria-current", "page");
      } else {
        await expect(sidebar).toBeVisible();
        await expect(bottom).toBeHidden();
        await expect(sidebar.getByRole("link", { name: ({today:"Today",nutrition:"Journal",training:"Training",progress:"Insights"})[section] }))
          .toHaveAttribute("aria-current", "page");
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        section + " at " + width + "px must not overflow",
      ).toBeLessThanOrEqual(1);
    }
    if (width === 390 || width === 1440) {
      await page.screenshot({
        path: "test-results/app-shell-v3-" + width + ".png",
        fullPage: true,
      });
    }
  });
}


for (const width of [390, 768, 1024, 1280, 1440, 1920]) {
  test(`desktop V0.6 integration boundary at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    const desktop=width>=1024;
    for (const route of ["today","nutrition","training","progress","settings"]) {
      await page.goto("/"+route+"/");
      const root=page.locator(".app.jfs-desktop-v06");
      await expect(root).toBeVisible();
      await expect(page.locator(".loading")).toBeHidden();
      const shortcuts=page.locator(".desktop-v06-content-nav");
      if(desktop) {
        await expect(shortcuts).toBeVisible();
        await expect(page.locator(".sidebar")).toHaveCSS("width","218px");
        await expect(root).toHaveCSS("background-color","rgb(244, 245, 243)");
        if(route==="today" || route==="nutrition") await expect(page.locator(".desktop-v06-metrics").first()).toBeVisible();
        if(route==="today" || route==="progress") await expect(page.locator(".desktop-v06-trends")).toBeVisible();
      } else {
        await expect(shortcuts).toBeHidden();
        for(const el of await page.locator(".desktop-v06-only").all()) await expect(el).toBeHidden();
        expect(await root.evaluate(el=>getComputedStyle(el).getPropertyValue("--desktop-gutter").trim())).toBe("");
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
      if(width===390 || width===1440) await page.screenshot({path:`test-results/desktop-v06-${route}-${width}.png`,fullPage:true});
    }
  });
}
