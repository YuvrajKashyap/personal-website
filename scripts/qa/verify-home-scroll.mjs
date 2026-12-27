import assert from "node:assert/strict";

const { webkit, chromium } = await import(process.env.PLAYWRIGHT_MODULE_URL || "playwright");
const base = process.env.HOME_QA_BASE_URL || "http://localhost:3000";
const browsers = { webkit, chromium };
const engine = process.argv[2] || "webkit";
const browser = await browsers[engine].launch();

try {
  for (const theme of ["dark", "light"]) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    await context.addCookies([{ name: "yk-theme", value: theme, url: base }]);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("crash", () => errors.push("renderer crashed"));
    for (const motion of ["no-preference", "reduce"]) {
      await page.emulateMedia({ reducedMotion: motion });
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("html[data-motion-ready]", { state: "attached" });
      const cards = page.locator(".project-card");
      const cardsVisible = () => page.waitForFunction(() => {
        const all = Array.from(document.querySelectorAll(".project-card"));
        return all.length > 0 && all.every(card => {
          const entrance = card.parentElement;
          const layout = entrance.parentElement;
          return Number(getComputedStyle(entrance).opacity) > .95 &&
            Number(getComputedStyle(layout).opacity) > .95;
        });
      });
      const total = await cards.count();
      assert.ok(total > 1);
      assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
      assert.equal(await page.locator("h1").count(), 1);

      // Move multiple screens per frame, reversing through the entire archive.
      await page.evaluate(async () => {
        const bottom = document.documentElement.scrollHeight - innerHeight;
        for (let pass = 0; pass < 3; pass++) {
          for (const fraction of [0, .2, .4, .65, .9, 1, .7, .5, .25, 0]) {
            scrollTo({ top: fraction * bottom, behavior: "instant" });
            await new Promise(requestAnimationFrame);
          }
        }
      });
      await cards.first().scrollIntoViewIfNeeded();
      await cardsVisible();
      // The bottom row must already be readable on a reversal from Contact.
      // Waiting for the entire stagger here would conceal the regression.
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
      await page.waitForSelector('.home-projects-chapter [data-section-reveal-active="false"]');
      const returningOpacity = await cards.last().evaluate(async card => {
        card.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise(requestAnimationFrame);
        return Number(getComputedStyle(card.parentElement).opacity);
      });
      assert.ok(returningOpacity > .95, "last project is visible on return from Contact");
      // A direct return should not spend several seconds replaying the
      // earlier roles before revealing the one in the viewport.
      const roleVisible = await page.locator(".resume-entry").last().evaluate(async entry => {
        entry.scrollIntoView({ block: "center", behavior: "instant" });
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        const body = getComputedStyle(entry.querySelector(".resume-entry-body"));
        const skill = entry.querySelector(".resume-entry-skills li");
        return Number(body.opacity) > .95 &&
          (!skill || Number(getComputedStyle(skill).opacity) > .95);
      });
      assert.ok(roleVisible, "last role and skills are visible on return from Projects");
      await cards.first().scrollIntoViewIfNeeded();
      const search = page.getByRole("textbox", { name: "Search projects" });
      await search.fill("HackUTA");
      await page.waitForFunction(() => document.querySelectorAll(".project-card").length === 1);
      await cards.first().scrollIntoViewIfNeeded();
      await cardsVisible();
      const toggle = cards.getByRole("button", { name: /expand/i });
      await toggle.tap();
      assert.equal(await cards.locator("button").getAttribute("aria-expanded"), "true");
      assert.match(await cards.locator("a").getAttribute("href"), /github\.com/i);
      // Leave Projects with a filter, then return with the search field in
      // view and the first row still below the midpoint. Clearing should
      // restore all rows together, even when the stagger has been rearmed.
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForSelector('.home-projects-chapter [data-section-reveal-active="false"]');
      await page.locator(".project-grid").evaluate(grid => {
        const top = scrollY + grid.getBoundingClientRect().top - innerHeight * .74;
        scrollTo({ top, behavior: "instant" });
      });
      await page.waitForSelector('.home-projects-chapter [data-section-reveal-active="true"]');
      await page.getByRole("button", { name: "Clear search" }).tap();
      await page.waitForFunction(n => document.querySelectorAll(".project-card").length === n, total);
      assert.ok(await search.evaluate(input => document.activeElement === input));
      assert.ok(await cards.last().evaluate(card =>
        getComputedStyle(card.parentElement).animationDelay.split(",").every(delay => parseFloat(delay) === 0)
      ), "clearing after a return restores cards without a stagger");
      await cardsVisible();
      assert.equal(await page.locator(".warp-transit").evaluate(el => el.width * el.height), 1);
      if (motion === "no-preference") {
        // A stale set of CSS keyframes can detach the traveler from the
        // viewport center when filtering or crossing the wide breakpoint.
        for (const width of [1440, 899, 900, 1024, 1280]) {
          await page.setViewportSize({ width, height: 844 });
          if (width < 900) {
            await page.locator(".scroll-path-traveler").waitFor({ state: "detached" });
            continue;
          }
          await page.evaluate(() => {
            const chapter = document.getElementById("home-experience-preview");
            scrollTo({ top: chapter.getBoundingClientRect().top + scrollY, behavior: "instant" });
          });
          await page.waitForFunction(() => {
            const traveler = document.querySelector(".scroll-path-traveler");
            const trail = document.querySelector(".scroll-path-lit");
            if (!traveler || !trail) return false;
            const rect = traveler.getBoundingClientRect();
            const middle = document.documentElement.clientHeight / 2;
            return Math.abs(rect.top + rect.height / 2 - middle) < 2 &&
              Math.abs(trail.getBoundingClientRect().bottom - middle) < 2;
          });
          // The rail receives CSS offsets based on the ledger, whose height
          // changes as role descriptions wrap at different widths.
          await page.waitForFunction(() => {
            const active = document.querySelector('.nav-capsule [aria-current="page"]');
            if (active?.hash !== "#home-experience-preview") return false;
            if (!CSS.supports("animation-timeline: view()")) return true;
            const ledger = document.querySelector(".resume-ledger").getBoundingClientRect();
            const rail = document.querySelector(".resume-rail");
            const style = getComputedStyle(rail);
            const from = parseFloat(style.getPropertyValue("--scroll-from"));
            const to = parseFloat(style.getPropertyValue("--scroll-to"));
            const height = document.documentElement.clientHeight;
            return Math.abs(from - (ledger.top + scrollY - height * .85)) < 1 &&
              Math.abs(to - (ledger.bottom + scrollY - height * .6)) < 1;
          });
        }
        await page.setViewportSize({ width: 390, height: 844 });
      }
      assert.deepEqual(errors, []);
      console.log(`${engine} ${theme} ${motion}: ${total} cards, scroll and disclosure passed`);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
