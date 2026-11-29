// Browser smoke test against a running production build, using installed Chrome.
// Usage: npm run build && npm start, then in another shell: npm test
import { chromium } from "playwright-core";

const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const routes = ["/", "/platform", "/workloads", "/pricing", "/gpu-memory-calculator", "/gpus/h100-sxm", "/contact"];
// Account pages exist only when accounts are switched on (DEC-041).
if ((await fetch(base + "/login")).status === 200) routes.push("/login", "/signup");
// Blog pages exist only once a post is shown (data/blog.ts); test them when they do.
if ((await fetch(base + "/blog")).status === 200) {
  routes.push("/blog", "/blog/gpu-memory-for-llm-inference");
}
const widths = [320, 375, 768, 1024, 1440, 1920];
const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${message}`);
  if (!ok) failures.push(message);
};

const browser = await chromium.launch({ channel: "chrome", headless: true });

for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of routes) {
    const response = await page.goto(base + route, { waitUntil: "networkidle" });
    check(response?.status() === 200, `${route} returns 200 at ${width}px`);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    check(!overflow, `${route} has no horizontal overflow at ${width}px`);
  }
  check(errors.length === 0, `no console errors at ${width}px ${errors[0] ?? ""}`);
  await context.close();
}

const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto(base + "/", { waitUntil: "networkidle" });

await page.waitForTimeout(5000);
const running = await page.evaluate(
  () =>
    document
      .getAnimations()
      .filter((animation) => animation.playState === "running" && animation.timeline instanceof DocumentTimeline)
      .length,
);
check(running === 0, `no time-based animation still running after 5s (found ${running})`);

const trigger = page.getByRole("button", { name: "Workloads" });
await trigger.focus();
await page.keyboard.press("Enter");
check((await trigger.getAttribute("aria-expanded")) === "true", "nav menu opens from the keyboard");
await page.keyboard.press("Escape");
check((await trigger.getAttribute("aria-expanded")) === "false", "Escape closes the nav menu");

await trigger.click();
await page.locator("#menu-workloads").getByRole("link", { name: /^Voice AI/ }).click();
await page.waitForURL(/\/workloads#voice$/);
check(page.url().endsWith("/workloads#voice"), "nav menu links reach their page and section");

await page.goto(base + "/platform", { waitUntil: "networkidle" });
const step = page.locator("#blocks li").nth(3);
await step.getByRole("button").focus();
await page.keyboard.press("Enter");
await page.waitForTimeout(1500);
check((await step.getAttribute("aria-current")) === "step", "Engine step selectable by keyboard");

await page.goto(base + "/gpu-memory-calculator", { waitUntil: "networkidle" });
const before = await page.locator(".calc-result .t-hero").textContent();
await page.getByText("Full fine-tune", { exact: true }).click();
const after = await page.locator(".calc-result .t-hero").textContent();
check(before !== after && /mode=full/.test(page.url()), `calculator updates on input (${before} to ${after})`);

const reduced = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
const reducedPage = await reduced.newPage();
await reducedPage.goto(base + "/", { waitUntil: "networkidle" });
const animated = await reducedPage.evaluate(() => document.getAnimations().length);
check(animated === 0, `reduced motion runs no animations (found ${animated})`);
await reduced.close();

const noScript = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
const staticPage = await noScript.newPage();
for (const route of routes) {
  await staticPage.goto(base + route, { waitUntil: "load" });
  check((await staticPage.locator("h1").count()) === 1, `${route} has one h1 without JavaScript`);
}
await staticPage.goto(base + "/platform", { waitUntil: "load" });
check((await staticPage.locator("#blocks li").count()) === 6, "all Engine steps render without JavaScript");
await staticPage.goto(base + "/contact", { waitUntil: "load" });
check(await staticPage.locator("form button[type=submit]").isDisabled(), "form stays disabled without a destination");
await noScript.close();

await browser.close();

if (failures.length) {
  console.error(`\n${failures.length} failed`);
  process.exit(1);
}
console.log("\nAll passed");
