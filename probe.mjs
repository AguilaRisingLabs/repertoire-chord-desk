import { chromium } from "/home/ubuntu/.npm-global/lib/node_modules/playwright/index.mjs";

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
await page
  .goto("http://localhost:5199/", { waitUntil: "networkidle", timeout: 20000 })
  .catch((e) => errors.push("GOTO: " + e.message));
await page.waitForTimeout(2500);
const body = await page.locator("body").innerText().catch(() => "(none)");
console.log("BODY:", body.slice(0, 800));
console.log("ERRORS:", errors.slice(0, 12).join("\n"));
await browser.close();
