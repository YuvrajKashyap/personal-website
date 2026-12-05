import assert from "node:assert/strict";

// Loads every public page in both themes, both motion preferences, on a phone
// and a desktop, and fails on any uncaught page error. React reports a
// hydration mismatch (error 418) this way, which is what Safari showed when a
// visitor with Reduce Motion turned on opened Home or /mail.
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE_URL || "playwright");
const base = process.env.HOME_QA_BASE_URL || "http://localhost:3000";
const engine = process.argv[2] || "chromium";
const browser = await { chromium, webkit }[engine].launch();
const paths = ["/", "/mail", "/mail/confirm", "/missing-page"];
const devices = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 } },
};
const failures = [];

try {
  for (const [device, options] of Object.entries(devices)) {
    for (const theme of ["dark", "light"]) {
      for (const motion of ["no-preference", "reduce"]) {
        const context = await browser.newContext({ ...options, reducedMotion: motion });
        await context.addCookies([{ name: "yk-theme", value: theme, url: base }]);
        const page = await context.newPage();
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("crash", () => errors.push("renderer crashed"));
        for (const path of paths) {
          errors.length = 0;
          await page.goto(base + path, { waitUntil: "load" });
          await page.waitForSelector("html[data-motion-ready]", { state: "attached" });
          await page.evaluate(async () => {
            const bottom = document.documentElement.scrollHeight - innerHeight;
            for (const fraction of [0.5, 1, 0]) {
              scrollTo({ top: fraction * bottom, behavior: "instant" });
              await new Promise(requestAnimationFrame);
            }
          });
          await page.waitForTimeout(500);
          const label = `${engine} ${device} ${theme} ${motion} ${path}`;
          if (errors.length) failures.push(`${label}: ${errors.join(" | ")}`);
          else console.log(`${label}: clean`);
        }
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}

assert.deepEqual(failures, []);
