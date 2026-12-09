import assert from "node:assert/strict";
import { chromium } from "playwright";

// Run against the built site (bun run build && bun run preview).
const base = process.env.VIEWPORT_AUDIT_URL ?? "http://127.0.0.1:4321";
const routes = [
  ["/blog/componetizing-everything/", "/blog/componetizing-everything/"],
  ["/blog/2/", "/blog/componetizing-everything/"],
  ["/blog/why-i-stopped-procrastinating/", "/blog/why-i-stopped-procrastinating/"],
  ["/blog/5/", "/blog/why-i-stopped-procrastinating/"],
];

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const [route, canonical] of routes) {
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const response = await page.goto(new URL(route, base).href);
      assert.ok(response?.ok(), route);
      await page.waitForURL(new URL(canonical, base).href);
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.locator("article h1").evaluate((heading) => ({
        content: heading.clientWidth,
        heading: heading.scrollWidth,
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth,
      }));
      assert.ok(dimensions.heading <= dimensions.content + 1, `${route} title clips at ${width}px`);
      assert.ok(dimensions.page <= dimensions.viewport + 1, `${route} scrolls sideways at ${width}px`);
    }
  }
  console.log("16 article viewport checks passed.");
} finally {
  await browser.close();
}
