// Focused browser check for the read-only editorial projection in Analytics (demo mode).
import { chromium } from "playwright";
import assert from "node:assert/strict";
const baseURL = process.env.TEST_BASE_URL || "http://localhost:3005";
const out = process.env.EVIDENCE_DIR || "/tmp";
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  headless: true,
  args: ["--no-sandbox"],
});
for (const [label, viewport] of [
  ["desktop", { width: 1440, height: 1100 }],
  ["phone", { width: 390, height: 844 }],
]) {
  const page = await (await browser.newContext({ viewport })).newPage();
  const errors = [];
  const external = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    const h = new URL(r.url()).hostname;
    if (!["127.0.0.1", "localhost"].includes(h) && /linkedin|supabase/.test(h))
      external.push(r.url());
  });
  await page.goto(baseURL);
  await page
    .getByRole("heading", { name: "Your campaign command center", exact: true })
    .waitFor({ timeout: 120000 });
  const menu = page.getByRole("button", { name: "Open menu", exact: true });
  if (await menu.isVisible()) await menu.click();
  await page
    .locator(".s-sidebar")
    .getByRole("button", { name: "Analytics", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Editorial publications", exact: true })
    .waitFor();
  const prov = await page.getByTestId("editorial-provenance").innerText();
  assert.match(
    prov,
    /Fixture data \(reconstructed from source records\), not a live feed/,
  );
  assert.match(prov, /a99eaa7/);
  await page.getByText("Planned, not scheduled", { exact: true }).waitFor();
  assert.equal(
    await page.getByRole("row").filter({ hasText: "Founder reshare" }).count(),
    2,
  );
  assert.equal(
    await page.getByRole("row").filter({ hasText: "Company Page" }).count(),
    2,
  );
  const routes = await page.locator(".s-analytics-route").allInnerTexts();
  assert.ok(routes.join("\n").includes("deleted duplicate"));
  assert.ok(
    !/views for this link: 0\b|Gross impressions: 0\b/.test(routes.join("\n")),
    "no false zero",
  );
  assert.equal((await page.getByText(/Unavailable: /).count()) >= 4, true);
  assert.deepEqual(errors, []);
  assert.deepEqual(
    external,
    [],
    "projection must not call LinkedIn or a database",
  );
  const section = page.locator(
    "section[aria-labelledby=editorial-publications]",
  );
  await section.screenshot({
    path: `${out}/editorial-projection-${label}.png`,
  });
  const width = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  console.log(`${label}: PASS (horizontal overflow ${width}px)`);
}
await browser.close();
