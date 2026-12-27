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
      assert.equal(await page.locator(".resume-entry[data-away]").count(), 0);

      // The deal finishes at half a viewport, the role cascade at a
      // quarter of the rail. No skipped row may reach the viewport first.
      const entrancesArmed = () => {
        const ledger = document.querySelector(".resume-ledger");
        const viewport = document.documentElement.clientHeight;
        const check = (selector, depth) => {
          const rows = Array.from(document.querySelectorAll(selector));
          return rows.length > 0 && rows.some(row => row.hasAttribute("data-skip-entrance")) &&
            rows.every(row => !row.hasAttribute("data-skip-entrance") ||
              row.offsetTop - rows[0].offsetTop > depth);
        };
        return check(".resume-entry", ledger.clientHeight * .25 + viewport * .2125) &&
          check(".project-grid > div", viewport / 2);
      };
      if (motion === "no-preference") await page.waitForFunction(entrancesArmed);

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
      // Reverse as soon as the chapter reacts. Even a cancelled reveal
      // must release its transform once the text comes back into view.
      const contact = page.locator(".home-contact-copy");
      const showContact = () => contact.evaluate(copy =>
        copy.scrollIntoView({ block: "center", behavior: "instant" }));
      const settled = selectors => page.waitForFunction(list => list.every(selector => {
        const el = document.querySelector(selector);
        if (!el) return false;
        const style = getComputedStyle(el);
        return Number(style.opacity) === 1 && style.transform === "none";
      }), selectors);
      await showContact();
      if (motion === "no-preference") {
        const chapter = ".home-contact-chapter";
        await page.waitForSelector(`${chapter} [data-section-reveal-active="true"]`);
        await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
        await page.waitForSelector(`${chapter} [data-section-reveal-active="false"]`);
        await showContact();
      }
      await settled([".home-contact-copy h2", ".contact-email-slot", ".contact-mail-links"]);
      // The compact header spans the viewport. A square, unclipped fade
      // repeatedly stalled Chrome while the rest of the page scrolled.
      await page.waitForFunction(() => {
        const nav = document.querySelector(".site-navigation[data-scrolled]");
        if (!nav) return false;
        const veil = getComputedStyle(nav, "::before");
        return veil.clipPath !== "none" && veil.pointerEvents === "none" &&
          veil.left === "-1px" && veil.right === "-1px" &&
          Math.abs(parseFloat(veil.width) - document.documentElement.clientWidth - 2) < 1 &&
          Number(veil.opacity) === 1;
      });
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await settled([".home-hero-role-reveal", ".home-hero-name-reveal", ".home-hero-typing-reveal"]);
      assert.equal(await page.locator("h1").count(), 1);
      // The two ink layers share one text node. A phone keeps the original
      // paired drop shadows and 4.8s crossfade, including after rotation.
      assert.equal(await page.locator("h1").evaluate(el =>
        el.textContent.replace(/\s/g, "") === "YUVRAJKASHYAP" &&
        [...el.querySelectorAll(".hero-name-line")].every(line => {
          const low = line.querySelector(".hero-name-face");
          const high = line.querySelector(".hero-name-face-bright");
          if (!low || !high) return false;
          const a = getComputedStyle(low);
          const b = getComputedStyle(high);
          return a.filter.includes("drop-shadow") && b.filter.includes("drop-shadow") &&
            b.position === "absolute" && b.mixBlendMode === "plus-lighter" &&
            high.dataset.text === low.textContent &&
            getComputedStyle(line.querySelector(".hero-name-glow")).display === "none" &&
            (matchMedia("(prefers-reduced-motion: reduce)").matches ||
              (a.animationDuration === "4.8s" && b.animationDuration === "4.8s"));
        })), true);
      // Return to the middle of the About sweep after crossing both ends.
      // The beginning must be sharp, the end dim and the active words lit.
      if (motion === "no-preference") {
        await page.locator(".scroll-read-text").evaluate(text => {
          const top = text.getBoundingClientRect().top + scrollY;
          scrollTo({ top: top - document.documentElement.clientHeight * .625, behavior: "instant" });
        });
        await page.waitForFunction(() => {
          const words = document.querySelectorAll(".scroll-read-word");
          const opacity = (word, layer) =>
            Number(getComputedStyle(word.querySelector(`.scroll-read-word-${layer}`)).opacity);
          const middle = words[Math.floor(words.length / 2)];
          return opacity(words[0], "base") === 1 && opacity(words[0], "soft") === 0 &&
            opacity(middle, "glow") > .5 &&
            opacity(words[words.length - 1], "base") === 0 &&
            opacity(words[words.length - 1], "soft") > 0;
        });
        // Finish the spring out of view. The target is still 1 on return,
        // so no new spring update can rescue stale styles on the last word.
        const caughtUp = await page.locator(".scroll-read-text").evaluate(async text => {
          const top = text.getBoundingClientRect().top + scrollY;
          scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
          await new Promise(resolve => setTimeout(resolve, 4000));
          scrollTo({ top: top - document.documentElement.clientHeight * .15, behavior: "instant" });
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
          const bases = text.querySelectorAll(".scroll-read-word-base");
          return Array.from(bases).every(base => Number(getComputedStyle(base).opacity) > .99);
        });
        assert.ok(caughtUp, "About is sharp when returning after the spring has settled");
      }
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
      // The one remaining tile may have occupied a later row before
      // filtering. It now leads the grid, including during exit cleanup.
      await page.waitForFunction(() => {
        const grid = document.querySelector(".project-grid");
        const tile = grid.querySelector(":scope > div:not([data-exiting])");
        return tile && !grid.hasAttribute("data-filtered") && !tile.hasAttribute("data-skip-entrance");
      });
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
          // The track and its glow need the same continuous curve. Check
          // every clip after resizing so a seam or a gap cannot slip by.
          await page.waitForFunction(() => {
            const layer = document.querySelector(".scroll-path-layer");
            const curve = layer?.querySelector(".scroll-path-track")?.getAttribute("d");
            if (!curve) return false;
            const height = layer.clientHeight;
            for (const selector of [".scroll-path-track", ".scroll-path-progress"]) {
              let end = 0;
              for (const path of layer.querySelectorAll(selector)) {
                const svg = path.ownerSVGElement;
                const clip = svg.querySelector("clipPath");
                const rect = clip.querySelector("rect");
                if (path.getAttribute("d") !== curve || rect.y.baseVal.value !== end ||
                    svg.hasAttribute("data-first") !== (end === 0) ||
                    path.parentElement.getAttribute("clip-path") !== `url(#${clip.id})`) return false;
                end += rect.height.baseVal.value;
              }
              if (end !== height) return false;
            }
            return true;
          });
          // The rail receives CSS offsets based on the ledger, whose height
          // changes as role descriptions wrap at different widths.
          await page.waitForFunction(() => {
            const active = document.querySelector('.nav-capsule [aria-current="page"]');
            if (active?.hash !== "#home-experience-preview") return false;
            const desktop = matchMedia("(min-width: 1280px)").matches;
            if (Boolean(active.querySelector(".nav-item-pill")) !== desktop) return false;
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
        await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
        await page.waitForSelector('.resume-ledger[data-unseal="hidden"]', { state: "attached" });
        await page.waitForFunction(entrancesArmed);
      }
      assert.deepEqual(errors, []);
      console.log(`${engine} ${theme} ${motion}: ${total} cards, scroll and disclosure passed`);
    }
    await context.close();

    const desktop = await browser.newContext({
      viewport: { width: 1009, height: 576 },
      reducedMotion: "no-preference",
    });
    await desktop.addCookies([{ name: "yk-theme", value: theme, url: base }]);
    const pointer = await desktop.newPage();
    pointer.on("pageerror", error => errors.push(error.message));
    await pointer.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === "webgl" && this.matches(".home-hero-lens")) {
          const rect = this.closest("section").getBoundingClientRect();
          const dpr = Math.min(devicePixelRatio, 1.5);
          window.initialLens = {
            size: [this.width, this.height],
            expected: [rect.width, rect.height].map(value => Math.round(Math.round(value) * dpr)),
          };
        }
        return original.call(this, type, ...args);
      };
    });
    await pointer.goto(base, { waitUntil: "domcontentloaded" });
    await pointer.waitForSelector(".project-tile-preview", { state: "attached" });
    await pointer.waitForFunction(() => window.initialLens);
    const lens = await pointer.evaluate(() => window.initialLens);
    assert.deepEqual(lens.size, lens.expected, "size the lens before creating its WebGL buffer");
    // A <source> can change while the browser keeps playing the old file.
    // Start with decoded footage and check both switches without a reload.
    const checkHero = expected => pointer.waitForFunction(mode => {
      const video = document.querySelector(`.home-hero-media-${mode} video`);
      if (!video || video.readyState < 2 || !video.currentSrc) return false;
      const file = mode === "light" ? "singularity-loop-light" : "singularity-loop";
      const path = new URL(video.currentSrc).pathname;
      return document.documentElement.dataset.theme === mode &&
        document.querySelector(".home-sections")?.dataset.homeVariant === mode &&
        document.querySelectorAll("h1").length === 1 &&
        ["webm", "mp4"].some(ext => path === `/media/hero/${file}.${ext}`);
    }, expected);
    await checkHero(theme);
    for (const next of [theme === "dark" ? "light" : "dark", theme]) {
      await pointer.getByRole("button", { name: `Switch to ${next} mode` }).click();
      await checkHero(next);
    }
    // Jump into a settled role and reverse. Its 520 ms focus fade and
    // timeline pulse should resume while distant rows stay quiet.
    const roles = pointer.locator(".resume-entry");
    const count = await roles.count();
    assert.ok(count > 4);
    for (const index of [count - 1, 2, 4, count - 1]) {
      await roles.nth(index).evaluate(role =>
        role.scrollIntoView({ block: "center", behavior: "instant" }));
      await pointer.waitForFunction(index => {
        const rows = document.querySelectorAll(".resume-entry");
        const current = rows[index];
        const first = rows[0];
        const pulse = row => getComputedStyle(row.querySelector(".resume-node-pulse")).animationPlayState;
        const away = first.getBoundingClientRect().bottom < -56;
        return current.dataset.focus === "true" && !current.hasAttribute("data-away") &&
          Number(getComputedStyle(current).opacity) === 1 && pulse(current) === "running" &&
          getComputedStyle(current).transitionDuration === "0.52s" &&
          first.hasAttribute("data-away") === away && pulse(first) === (away ? "paused" : "running") &&
          getComputedStyle(first).transitionDuration === (away ? "0s" : "0.52s");
      }, index);
    }
    // Crossing the phone breakpoint must also clear queued desktop exits.
    await pointer.setViewportSize({ width: 390, height: 844 });
    await pointer.waitForFunction(() => matchMedia("(max-width: 767px)").matches &&
      !document.querySelector(".resume-entry[data-away], [data-replay]"));
    await pointer.setViewportSize({ width: 1009, height: 576 });
    await pointer.waitForSelector(".resume-entry[data-away]", { state: "attached" });

    // Approach a stationary row from both sides. The transform belongs
    // to its children, so it can't move the trigger out of the viewport.
    for (const selector of [
      ".home-experience-title .split-text",
      ".resume-entry:nth-of-type(4)",
      ".home-projects-chapter .split-text",
      ".project-grid > div:nth-child(9)",
    ]) {
      const item = pointer.locator(selector);
      for (const down of [true, false]) {
        const move = distance => item.evaluate((el, { down, distance }) => {
          const box = el.getBoundingClientRect();
          const top = down ? box.top - innerHeight - distance : box.bottom + distance;
          scrollBy({ top, behavior: "instant" });
        }, { down, distance });
        await move(150);
        await pointer.waitForSelector(`${selector}[data-reveal="away"]`, { state: "attached" });
        await move(40);
        await pointer.waitForSelector(`${selector}[data-reveal="enter"]`, { state: "attached" });
      }
    }

    // Enter a card and scroll before Motion's read phase. The iris must
    // open where the pointer first touched the card, even after it moves.
    const card = pointer.locator(".project-card").first();
    await card.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
    await pointer.waitForSelector('.project-grid[data-replay] > [data-reveal="shown"]:first-child');
    const origin = await card.evaluate(element => {
      const { left, top, width, height } = element.getBoundingClientRect();
      const x = Math.round(left + width * .28);
      const y = Math.round(top + height * .36);
      element.addEventListener("pointerenter", () => {
        scrollBy({ top: 40, behavior: "instant" });
      }, { once: true });
      return { x, y, scroll: scrollY, u: (x - left) / width, v: (y - top) / height };
    });
    await pointer.mouse.move(origin.x, origin.y);
    await pointer.waitForFunction(({ scroll, u, v }) => {
      const preview = document.querySelector(".project-tile-preview");
      const match = preview.style.clipPath.match(/circle\(([\d.]+)% at ([\d.]+)% ([\d.]+)%\)/);
      return Math.abs(scrollY - scroll - 40) < 1 && match && Number(match[1]) > 174 &&
        Math.abs(Number(match[2]) / 100 - u) < .005 && Math.abs(Number(match[3]) / 100 - v) < .005;
    }, origin);
    await pointer.mouse.move(1, 1);
    await pointer.waitForFunction(() =>
      document.querySelector(".project-tile-preview").style.clipPath.startsWith("circle(0%") &&
      !document.querySelector(".project-tile-glare").style.transform
    );
    assert.deepEqual(errors, []);
    await desktop.close();
  }
} finally {
  await browser.close();
}
