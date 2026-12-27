# Step 34 QA Report

## 1. Purpose

Step 34 verifies performance, accessibility, responsive behavior, theme behavior, media loading, SEO boundaries, submissions behavior, admin boundaries, and security posture before the next implementation phase.

This pass does not add new features. It records evidence, documents known caveats, and keeps the current production app stable.

## 2. Scope

Checked areas:

- Public route loading.
- Admin route boundary.
- Desktop and mobile responsive behavior.
- Keyboard and focus affordances.
- Mobile navigation semantics.
- Dark and light theme behavior.
- Reduced-motion hero behavior.
- Dark-only media loading boundary.
- SEO, metadata, Open Graph, robots, and sitemap boundaries.
- Submissions API no-env and validation behavior.
- Admin setup-required state.
- Secret and tracking scans.
- npm audit advisory status.

Not changed:

- No redesign.
- No new routes.
- No new packages.
- No DNS, Vercel, or environment changes.
- No Supabase CRUD.
- No analytics events or providers.
- No package audit fixes.

## 3. Local Verification Commands

Baseline and final gates:

```bash
npm run lint
npm run typecheck
npm run build
git diff --check
```

Additional QA commands used:

```bash
npm start
npm audit --audit-level=moderate
rg -i "localhost|vercel.app" src/app src/components src/config src/lib docs README.md AGENTS.md
rg -i "google-analytics|gtag|G-|UA-|facebook|meta pixel|hotjar|fullstory|posthog|segment|mixpanel|clarity|amplitude" src package.json docs README.md AGENTS.md
rg -i "review|rating|award|customers|users|revenue|mrr|client logos|testimonial|founder of|CEO of|company founder" src/app src/components src/config src/features src/lib docs README.md AGENTS.md
rg -i "SUPABASE_SERVICE_ROLE|SUPABASE_SECRET|service_role|sb_secret|postgres://|postgresql://|eyJ" src .env.example docs README.md AGENTS.md supabase --glob "!node_modules" --glob "!package-lock.json"
git ls-files .env.local
```

Headless Chrome DevTools Protocol was used for browser checks because the `agent-browser` CLI was unavailable in this environment.

## 4. Route Coverage

Local built server route checks returned expected statuses:

- `/`: 200
- `/about`: 200
- `/experience`: 200
- `/tracker`: 200
- `/services`: 200
- `/collaborate`: 200
- `/contact`: 200
- `/projects`: 200
- `/projects/aletheia`: 200
- `/projects/atlas`: 200
- `/projects/personal-website`: 200
- `/projects/not-real-slug`: 200 safe content boundary
- `/admin`: 200
- `/admin/login`: 200
- `/admin/auth/callback`: 307 safe redirect without a code
- `/api/submissions`: 405 for GET
- `/robots.txt`: 200
- `/sitemap.xml`: 200
- `/opengraph-image`: 200
- `/twitter-image`: 200

## 5. Responsive QA

Headless Chrome checks covered key routes at 320, 390, 768, 1280, and 1920 pixel widths.

Checked routes:

- `/`
- `/projects`
- `/projects/aletheia`
- `/contact`
- `/admin/login`

Observed results:

- No horizontal overflow detected on checked routes and widths.
- Each checked route rendered one `h1`.
- Public routes rendered the public header and footer.
- Admin login rendered the admin shell and did not render the public site shell.
- No unnamed active buttons or links were found on checked routes.

## 6. Keyboard And Accessibility QA

Observed results:

- Skip link exists and targets `#main-content`.
- Skip link can receive focus in the browser check.
- Header navigation uses real links.
- Mobile menu uses a real button with `aria-expanded` and `aria-controls`.
- Mobile menu opens, exposes the locked nav links, and closes after link click.
- Submission fields use labels.
- Honeypot fields stay hidden and are not keyboard targets.
- Theme toggle is a real button with an accessible label.
- Orbital navigation uses real links and includes a mobile fallback list.

Manual screen-reader testing was not performed in this environment.

## 7. Theme QA

Theme browser checks confirmed:

- No cookie defaults to `data-theme="dark"`.
- Clicking the theme toggle switches to light.
- `yk-theme=light` is written.
- Refresh preserves light mode.
- Clicking again switches to dark.
- `yk-theme=dark` is written.
- Refresh preserves dark mode.

## 8. Media And Performance QA

Dark mode media checks with `prefers-reduced-motion: no-preference` confirmed:

- One decorative hero video mounts.
- WebM sources are before MP4 fallbacks.
- Mobile WebM and MP4 sources are present.
- Poster sources are present.

Observed dark video sources:

- `/media/hero/singularity-loop-mobile.webm`
- `/media/hero/singularity-loop-mobile.mp4`
- `/media/hero/singularity-loop.webm`
- `/media/hero/singularity-loop.mp4`

Reduced-motion checks confirmed:

- `prefers-reduced-motion: reduce` removes the video element.
- Static poster sources remain available.

Light mode checks confirmed:

- `data-theme="light"` renders the light home experience.
- The light DOM does not contain `singularity-loop` or `singularity-poster`.
- No dark hero video or picture element is rendered in light mode.

## 9. SEO And Metadata QA

Verified by SSR and route checks:

- Home metadata uses the canonical apex domain.
- Open Graph metadata is present.
- Twitter metadata is present.
- Site JSON-LD is present.
- `/robots.txt` is available.
- `/sitemap.xml` is available.
- Robots disallow admin and API paths.
- Sitemap uses canonical apex URLs.
- Sitemap excludes admin and API routes.
- Admin pages use noindex metadata.

Scans did not find runtime canonical URLs pointing to localhost or Vercel preview URLs. Documentation mentions localhost and preview URLs only as guardrails or local test examples.

## 10. Analytics QA

Vercel Analytics and Speed Insights remain mounted through the privacy-aware wrapper.

Observed boundaries:

- No Google Analytics, Meta Pixel, session replay, heatmap, PostHog, Segment, Mixpanel, Clarity, or Amplitude runtime integration was found.
- Search results for `clarity` were documentation and content words, not Microsoft Clarity.
- Analytics wrapper excludes admin rendering and drops admin or API telemetry when URL data is available.
- No custom form field tracking was added.

## 11. Submissions QA

Local API checks confirmed:

- `GET /api/submissions` returns 405.
- Valid submission payload with missing server-side Supabase values returns 503.
- Invalid payload returns 400.
- Honeypot payload returns 400.

Public form checks confirmed:

- Contact, Services, and Collaborate render no-env setup copy when backend values are missing.
- Forms do not show fake success states.
- Browser code does not write directly to Supabase.
- Supabase browser client usage is limited to admin login Auth.

## 12. Admin Boundary QA

Observed results:

- `/admin/login` renders the admin shell.
- `/admin/login` does not render `.site-header`.
- `/admin/login` does not render the public footer.
- `/admin/login` does not render public primary or mobile navigation.
- `/admin` returns setup-required or guarded admin state, not a fake public page.
- Admin routes stay outside the public site route group.

## 13. Security And Secrets QA

Observed results:

- `.env.local` is not tracked.
- No local `.env.local` file was present during this pass.
- Secret scans found only safe placeholders, documentation references, SQL role names, and server-only code paths.
- `SUPABASE_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` remain server-only placeholders.
- No JWT-like `eyJ` token was found in scanned source and docs paths.

## 14. npm Audit Notes

`npm audit --audit-level=moderate` reported 5 vulnerabilities:

- 1 low
- 3 moderate
- 1 high

Packages/advisory groups reported:

- `@babel/core`
- `brace-expansion`
- `js-yaml`
- `next`
- `postcss`

The Next.js and PostCSS advisory remediation suggests `npm audit fix --force`, which would install `next@16.2.9` outside the current stated dependency range. Step 34 explicitly does not force-fix audit output, downgrade packages, or change dependency strategy.

## 15. Issues Found

No required runtime code fixes were found.

Documented caveats:

- `agent-browser` CLI was not installed in the environment.
- Full normal-browser manual assistive technology testing was not performed.
- npm audit advisories remain pending for a later dependency/security decision.

## 16. Deferred To Step 35 Or Later

Recommended deferred items:

- Decide dependency security response for the npm audit advisories.
- Run manual browser QA with a real browser session for keyboard order, screen reader behavior, and tactile mobile menu feel.
- Review production Vercel observability dashboard after real traffic exists.
- Run Lighthouse or equivalent lab testing if Step 35 assigns performance measurement.
- Review bundle and route performance after any future homepage or media changes.

## 17. Final Local QA Status

Local QA status is passing with documented caveats.

The current implementation preserves:

- one app and one route structure
- cookie-backed theme persistence
- dark-only hero media boundary
- light mode media isolation
- reduced-motion video fallback
- public route shell
- admin boundary
- submissions server route boundary
- SEO and analytics boundaries
- no-secret policy

## Step 35 Follow-up

Step 35 extends this QA with the final taste, founder/builder, content, route, responsive, keyboard, theme/media, SEO, submissions, admin, performance, security, and npm audit pass.

Follow-up evidence lives in `docs/final-launch-audit.md`.

Step 35 also fixed a 1024px public-header overflow by moving the desktop navigation breakpoint from `lg` to `xl`.

## November 2026 follow-up

Compared both Home themes and all 24 bundled project detail pages against their pre-change production HTML. Visible text, headings, links, images, classes and media elements matched on all 26 pages. This comparison covers rendered markup. It does not measure pixels on physical devices.

In a mounted Home hero test, changing the reduced-motion preference disposed the lens, cleared the scroll effect and removed the video while preserving the poster. Switching back restored the effects. Local production HTTP checks covered both theme cookies, every bundled project route, an unknown slug, sitemap, robots and the logout origin check.

## Public visitor fixes

The local production build served all 26 sitemap pages. Checks covered every project description, the Beyond Chat repository link, both AI profile files, both Home themes, and one accessible link per hero or contact shortcut.

Codex's in-app browser verified project cards fit at widths of 320, 390, 768, 1024 and 1440 pixels. Clearing search with Enter returned focus to the search field. A test response that denied clipboard writes produced visible recovery instructions. With scripts blocked by a test response header, the hero name, résumé link and desktop navigation were visible, and the native mobile menu navigated to Projects. Build, typecheck, lint and all 34 Node tests passed.

## Script-disabled public pages, November 29, 2026

Codex's in-app browser loaded the local production build in a same-origin sandbox with scripts disabled. Both saved themes passed on Home, all 24 published project pages, the general 404 and a missing local project (54 page loads). Checks covered heading visibility, recovery links, dark and ivory backgrounds, all Home project cards, the native email link and the absence of inactive search and copy controls. Both missing URLs returned HTTP 404. With scripting enabled, the theme switched in both directions, search narrowed the grid to Eon and the copy button replaced the fallback link. No production deployment or remote project database was tested.

## Phone homepage startup

The local production build ran in a 390 × 844 viewport for three visits (dark, light, dark). Before the change, all 48 project image elements were eager and all seven decorative worlds initialized before scrolling. Afterward, all 48 remained browser-lazy, zero worlds initialized above the fold, and the dark theme had no mask on the 13,355 CSS-pixel chapter container. Project covers and a nearby landmark loaded after scrolling to Projects on all three visits. This measures page behavior in the in-app browser; the affected iPhone's process termination was not reproduced.

## Fast scrolling on phones, December 4, 2026

Compared production builds against `c10f813`. At 390 × 844 and DPR 3, reduced-motion loads on the baseline raised React hydration error 418 in WebKit and Chromium in both themes. A development build traced the first mismatch to the scroll progress bar. Other Home components also chose different markup based on the browser motion preference during hydration.

Three Chromium runs per build traversed the full page four times with motion enabled. The peak payload of registered planet tables in the pixel worker fell from 9,474,080 to 4,318,112 bytes. Returning to the hero left zero bytes of registered planet tables, down from 9,474,080. These counts exclude canvas and browser-managed memory. Median frame interval stayed at 16.7 ms. The 95th percentile varied between 33.4 and 50 ms on the baseline and was 33.4 ms on the candidate.

The idle transition canvas fell from 740,610 pixels to one. The three cloud generation jobs disappeared from the device, along with 4,816,896 bytes of cached two-theme RGBA arrays. Generating those clouds took 275–284 ms across three local Node runs. Cold loads now fetch 148,026 bytes of dark or 112,128 bytes of light lossless artwork. Regenerate with `node scripts/assets/prepare-nebula.mjs`; the generator compares decoded pixels including alpha. All ten planet and theme combinations produced byte-identical surface and lighting tables to the baseline.

Mobile-sized Chromium and WebKit exercised fast reversals through all 24 cards, fresh navigation, search, touch disclosure, both themes, and both motion preferences. Run `node scripts/qa/verify-home-scroll.mjs webkit` or substitute `chromium` against a production server using `HOME_QA_BASE_URL`. Supply `PLAYWRIGHT_MODULE_URL` when the browser runner is installed outside this repo. Hero and Projects screenshots were compared in both themes. Layout checks also covered 768, 1024 and 1440 px, with script-disabled checks from 320 to 1440 px.

Build, lint, typecheck, 34 Node tests and the mail copy check passed. The separate mail viewport script failed its desktop composition assertion on both the baseline and candidate. A physical iPhone, its crash log, and its memory limit were unavailable. This establishes a hydration fix and lower graphics memory pressure. It does not establish the precise cause of the reported Safari process termination.

## Mail hydration and sky memory, December 5, 2026

Production builds compared against `ac1034b`. With reduced motion, `/mail` and `/mail/confirm` raised React hydration error 418 on phone and desktop in both themes, because the mail components read the motion preference during hydration. They now use the same hydration-safe hook as Home. The envelope settles at rest once a reduced-motion preference is read, and the route canvas gets a fresh element when the motion mode changes, because a canvas handed to the worker cannot draw on the main thread again. `node scripts/qa/verify-load-errors.mjs chromium` loads Home, both mail pages and the not-found page in both themes, both motion preferences, at 390 × 844 and 1440 × 900. It passes on this branch and reports error 418 on `ac1034b`.

The three sky clouds became 130vmax CSS background images in `ac1034b`, with `will-change: transform, opacity`. Each such layer is rasterized at device resolution. In a Chromium memory dump at 390 × 844 and DPR 3, compositor memory was 88.9 MB with them and 68.6 MB with their backgrounds removed; tile memory was 43.6 and 28.1 MB. The same lossless images are now drawn into 448 × 448 canvases, which the compositor scales as textures, as before `ac1034b`. Compositor memory fell to 72.4 MB and tile memory to 24.5 MB, against 70.0 and 24.4 MB with the clouds hidden. Composited over the page background at display scale, the canvas output differs from the original baked pixels by at most 2/255 per channel. Theme changes repaint the clouds to match a fresh load of either theme.

Screenshots of Home (five scroll depths) and both mail pages were identical to `ac1034b` on phone and desktop in both themes with canvas animation hidden. The home scroll script, a ten-pass random fling test and 34 Node tests passed. WebKit was unavailable in this environment, so Safari's exact layer memory was not measured.

Review follow-up. Because the hydration-safe hook reports "motion allowed" until hydration finishes, components that start an entrance at mount played it for reduced-motion visitors: on `/mail` the open hint faded out and the postmark faded in; on Home the hero lines, scroll cue, chapter markers, portrait, credentials and project grid revealed with the normal timing. Reveal, the scroll cue, the ledger, the project grid and the delivered stamp now remount at rest when the preference is read, and the envelope pieces switch with no transition. The experience roles' clip wipe, which `MotionConfig reducedMotion="user"` does not skip, also ran for reduced-motion visitors before `ac1034b`; the ledger no longer drives it when motion is reduced. A frame-by-frame probe of opacity, transform and clip-path over the first four seconds found no element animating for reduced-motion visitors at the hero, Experience, Projects or either mail page. The mail route worker no longer starts for them. Screenshots with motion enabled stayed identical to `ac1034b` at five Home scroll depths and on both mail pages, on phone and desktop in both themes.

## Footer well catch, December 5, 2026

Arriving at the bottom of the page fast now drops the footer well deeper for a moment and springs it back. The extra depth is a damped spring (9 rad/s, damping 0.42) on the star's mass, kicked by the arrival speed in well-heights per second, eased between 1.5 and 12. It runs inside the scene, so the worker and the main-thread fallback behave the same, and only for the footer well. A step from the capped progress of 1 never kicks it, so a jump by link or a restored scroll position leaves the well still. Reduced motion stays a still frame.

Driving the scene in Node with a stub canvas at 390 × 320, the star's floor moved 0.0 px for arrivals at 120 and 480 px/s, then 6, 15, 21 and 25 px at 1,800, 3,600, 8,400 and 15,000 px/s. The rebound was at most 6 px, and it settled within about a second. 120 Hz frames gave the same curve. A jump, a frozen frame after a kick, and a first visit while the well is still forming all ended on the same resting floor. In production Chromium at 390 × 844 and DPR 3, screenshots of the dip in both themes showed no folding. The load-error script and the ten-pass fling test passed, with no page errors and no change in memory.

Follow-up: the catch now moves with the scroll. The first version kicked the spring on landing, so the fabric bottomed out about 0.14 s after the page had stopped. Now the stretch is held to the scroll over the last 0.6 of the well. It deepens with arrival speed and nearness to the bottom, and is deepest (up to 48% extra) on the frame the page stops. The spring then releases it. The stretch only holds while the page is still coming down, so it lets go cleanly when the page stops or turns back. A frame without a scroll step mid-fling, as at 120 Hz, still counts. On the landing frame, a gravitational ripple scaled to the impact spreads out from the star through the existing wave path.

In the Node harness at 390 × 320, the floor peaked on the stop frame at both 60 and 120 Hz. It went down 14, 38, 36 and 41 px at 1,800, 3,600, 8,400 and 15,000 px/s, rebounded at most 10 px, and settled in about 0.8 s. It stayed at 0.0 px for 120 and 480 px/s, for jumps, and after reduced motion. Production filmstrips on phone and desktop in both themes showed no folding. With animation frozen, page height, scale and the positions of the headline, role words, footer and well matched `69e97d9` exactly on phone and desktop in both themes. The load-error script, the ten-pass fling test, lint, typecheck and 34 Node tests passed.

Tuning: the spring is snappier and the catch deeper (depth 0.58, 12 rad/s, damping 0.36). In the Node harness the floor still peaks on the stop frame at 60 and 120 Hz. Peaks are 17, 45, 42 and 48 px at 1,800, 3,600, 8,400 and 15,000 px/s. It returns to rest in about 0.13 s, rebounds up to 16 px, and settles in about 0.9 s. Slow scrolling, normal scrolling and jumps stay at 0.0 px. Phone filmstrips in both themes showed no folding at the new depth. The load-error script, the fling stress test, lint, typecheck and 34 Node tests passed.

## About reveal lines on iPhone, December 5, 2026

On an iPhone in light theme, slow scrolling through the About paragraph showed a dark vertical line about 1 pt wide and 145 pt tall. It sat at the edge of the word being revealed and was centred on that word's row. Its pixels are the text colour `#241915`, not the glow. Each revealing word carries a blur filter, with a glow copy whose text-shadow reaches 42 px. Safari draws the filter from an image of the word's own box and repeats that image's edge pixels across the larger glow area. A letter touching the box edge, such as "w" or ".", then stretched into a line. This is the same clipping that boxed in the role-word glow.

Each word now has 2.75 rem of empty room around its letters, cancelled by an equal negative margin. The glow copy is inset by the same amount, and only the letters take pointer input. Fully read words set the filter to `none` instead of `blur(0px)`, so Safari no longer draws each of them offscreen.

Against `main` at three reading positions, on phone and desktop in both themes, Chromium showed identical results. Letter boxes matched to 0.01 px, blur, opacity and offsets matched, hit tests over and around the paragraph matched, and paragraph screenshots were pixel-identical. Frame timing for a slow scroll through About at 4× CPU throttle was within noise. The load-error script, the fling stress test, lint, typecheck and 34 Node tests passed. WebKit was not available here, so the fix is reasoned from the screenshots and Safari's filter behaviour, not reproduced in Safari.

Follow-up: the padding did not remove the lines. A later screenshot showed the line crossing the middle of words, and a dark-mode phone showed purple lines in the same place. Neither colour is the text or the glow, so Safari was sampling stray pixels while drawing the words' blur filter, not repeating edge pixels. The reveal no longer uses CSS `filter`. Each word hides its fill and draws a blurred copy of its letters as a text shadow, with a shadow blur of 2r standing in for `blur(r)`. The glow copy adds its 18 and 42 px halo in quadrature. Fully read words go back to solid text. The padding was removed.

Against `main` at two reading positions on a phone in both themes, the mean pixel difference was under 1/255 and the screenshots matched by eye. Fully read text was pixel-identical, letter boxes and hit tests matched, and no element in the paragraph had a filter. Over six throttled slow-scroll rounds, the median frame interval was about 44 ms, against 47 ms on `main`. The load-error script, the fling stress test, lint, typecheck and 34 Node tests passed. WebKit was not available here.

Review follow-up: base and glow share one fill value per word, so the reveal no longer builds and discards shadow strings to decide the fill. Forced-colours mode strips text shadows. With Chromium emulating it, the 11 still-blurred words would have been invisible. A `forced-colors` rule now keeps their letters filled, and all 11 showed. The rendered output was unchanged from the previous commit: mid-reveal differences from `main` matched it, and fully read text was pixel-identical.

## Slow scrolling through the hero and About, December 5, 2026

Slow scrolling from the hero into About was the roughest stretch of the site on a phone. On a production build at 390 × 844, DPR 3 and 4× CPU throttle, a finger drag at about 250 px/s left most hero frames and about a third of About frames over 50 ms. Fast scrolling was fine. Switching suspects off one at a time showed the About reveal was most of it. Removing only its glow copy's shadows cut frames over 50 ms from 358 to 183; hiding the paragraph cut them to 108. PostHog's scroll listener and the cosmos backdrop made no difference. The hero video and the typing line each made a small one.

The reveal re-blurred each word on every frame. A word mid-read changed its text shadow every frame, and its glow copy's 18 and 42 px halos widened with the blur. On a slow scroll, six to nine words are mid-read at once, so each frame re-rastered large blurred areas. A fast scroll passes them in a few frames, which is why only slow scrolling stuttered.

Each word is now painted once in three focus stages (7 px blur, 3 px blur and sharp) plus a glow fixed at the height of the sweep. Scrolling only crossfades them and lifts the word. The blur between stages is a crossfade (`focusStage` in `src/lib/motion/focus-stage.ts`). Each stage stacks over the blurrier one, with its opacity solved so the pair keeps the old strength of 10% to 100%. Only words mid-read, plus one step either side, get their own layers, so their fades and lift are composited and repaint nothing. Words that have not started or have finished are plain painted text again. The blur is still drawn with text shadows, so Safari's filter lines cannot come back, and forced-colours mode still fills every stage's letters.

The hero had three smaller costs:
- The role words' pulse animated colour, brightness and text shadow, which repainted the words on every frame. It now fades a painted copy (`::after`, with the word's padding so Safari has room for the glow) over the resting word, with the same 9 s cycle, the same stagger and the lift unchanged.
- The typing line went through React state on every keystroke, which re-rendered the page from the root down to the line about 25 times a second. Characters are now written straight into the line's text node, and React renders only when the whole line changes, for the screen-reader copy.
- The hero copy's lift and fade repainted the whole page on every frame of the dive. It now has its own layer only while mid-dive, so the hero at rest renders as before. The dive also lands exactly on 0 and 1 now, instead of stopping up to 0.002 short.

Results against live `main` (`8bc14a6`), interleaved, two rounds each, at the same throttle:

| Scroll | Section | `main`, frames over 50 ms | This change |
| --- | --- | --- | --- |
| Phone, slow | Hero | 86%, 62% | 33%, 34% |
| Phone, slow | About | 47%, 27% | 14%, 17% |
| Phone, slow | Whole page | 726, 459 | 338, 327 |
| Phone, fast | All sections | Unchanged within noise | Unchanged within noise |

On desktop, unthrottled, a slow wheel scroll through the hero and About had 52 and 56 frames over 34 ms on `main`, and 15 and 11 with this change. The 95th percentile frame went from 50 ms to 33 ms, and About went from 15% of frames over 34 ms to about 1%.

Pixel checks against `main` on a phone:
- About paragraph: untouched words differed by at most 20/255, and read words by at most 4/255. Mid-read frames differed by at most 2/255 on average, and side by side they show the same blur, rise and gold sweep.
- Role words: freezing the pulse at ten moments, the rest pose was identical (at most 1/255). The peak differed by at most 40/255 on about 2% of the row, at the glow's anti-aliased edges, and the in-between moments by at most 30/255.

WebKit was available this time. Mid-read About screenshots in both themes showed no stray lines, and the home scroll script passed in WebKit. The load-error script, the home scroll script in Chromium, lint, typecheck and 31 Node tests (including four new ones for `focusStage`) passed. The machine had 60–70% background CPU load during timing, so single runs were noisy. Every comparison above was interleaved.

## December 26, 2026 | Home rendering and scroll pacing

The goal for `perf/smooth-rendering` is continuous movement on a slow wheel, fast fling, jump, and immediate reversal, with the same imagery, typography, hover, reveals, particle field, video and accessible alternatives. The name should have one visible copy, including when styling is delayed. Keep production at its existing revision until explicitly approved.

### Baseline and method

I compared production builds of Home against a clean checkout of `b10b2f9`. An earlier local Turbopack cache had CSS for a different heading structure and produced a doubled name. That stale build is excluded from timing measurements. Both sites ran in the Codex in-app browser using the generated HTML, CSS and JS, with the same local media and unoptimized source images for Next image requests. Timing instrumentation lived in a separate local fixture, outside the shipped app. No custom analytics events were added.

The first desktop series used a 1440 by 900 frame at 1x. Four runs per theme alternated dark and light. After fonts and a 2.8 s warmup, each run swept the pointer for 3.2 s, scrolled through the first 1.75 viewports over 6.4 s, moved to the end in 3.2 s, went back in 1.6 s, reversed across the whole page twice over 4.8 s, then moved around six fixed positions for 3.2 s each. The fixture drove instant scroll positions from elapsed time. A frame below means a requestAnimationFrame interval, which measures browser scheduling and can differ from frames presented by the display. The tail column is the average of per-run p95 intervals. Counts are totals for that row, including all 24 windows per theme in the local sweeps.

| Baseline | Phase | Callbacks/s | Tail ms | Longest ms | Over 34 ms | Over 50 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Dark | Hero pointer | 37.3 | 38.6 | 62.5 | 51 | 3 |
| Dark | Slow | 43.8 | 36.5 | 70.9 | 91 | 6 |
| Dark | Down | 43.3 | 40.7 | 95.8 | 61 | 8 |
| Dark | Up | 46.3 | 41.7 | 70.8 | 25 | 6 |
| Dark | Reversals | 39.7 | 44.8 | 208.1 | 125 | 21 |
| Dark | Local sweeps | 56.0 | 29.7 | 104.2 | 89 | 13 |
| Light | Hero pointer | 36.9 | 37.6 | 62.8 | 50 | 7 |
| Light | Slow | 44.6 | 35.5 | 75.0 | 85 | 10 |
| Light | Down | 45.2 | 39.6 | 66.7 | 51 | 8 |
| Light | Up | 46.3 | 37.5 | 58.4 | 27 | 4 |
| Light | Reversals | 39.6 | 44.8 | 87.5 | 116 | 25 |
| Light | Local sweeps | 53.5 | 30.4 | 83.3 | 124 | 17 |

### Preview commit `abc945d`

I ran a fresh, interleaved series against the clean baseline with the method above. Each cycle used main dark, branch dark, branch light, main light. The paired results below use this series only. The earlier baseline had a materially different load on the host. Combining the two would overstate the gain.

| Phase across both themes | Callbacks/s main to branch | Mean p95 ms | Over 34 ms | Over 50 ms | Longest gap ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hero pointer | 45.1 to 56.3 | 29.8 to 29.1 | 24 to 14 | 4 to 0 | 58.3 to 41.7 |
| Slow | 55.5 to 64.9 | 26.7 to 24.5 | 26 to 15 | 0 to 3 | 41.7 to 54.1 |
| Down | 56.9 to 62.2 | 28.7 to 25.1 | 9 to 2 | 0 to 0 | 45.9 to 45.7 |
| Up | 57.8 to 61.6 | 29.2 to 27.1 | 8 to 4 | 0 to 0 | 45.8 to 41.7 |
| Reversals | 53.0 to 58.3 | 33.3 to 28.7 | 59 to 25 | 3 to 5 | 54.3 to 83.3 |
| Local sweeps | 67.2 to 70.8 | 23.8 to 21.8 | 43 to 33 | 3 to 3 | 75.2 to 70.7 |

Scroll-only intervals over 34 ms fell from 145 to 79 over equal timed paths. The rarer intervals over 50 ms increased from 6 to 11. The runs showed no page errors or height drift. Timings include other work the browser and OS were doing. They do not support a claim of zero missed frames.

### What changed and what I checked

- The hero now has a single text node per name line. The glow sits on transparent shadows with prepainted blur sizes and the original breath and pointer timings. This approximates the old nested filters. I checked dim and bright states side by side in both themes. A candidate that animated the shadow radius was rejected after the return-to-top stress test.
- A separate getter probe during 4.8 seconds of steady scrolling around About counted 44,232 reads of offset parents, horizontal and vertical offsets, client dimensions and scroll dimensions on main, and zero for those properties on the branch. The probe wraps DOM getters and adds overhead, so these runs were excluded from the timing table. Resize observers still measure the page. Scrolling still reads the scroll position.
- At 13 stops from 0 to 4,500 px and back, the portrait offsets, navigation selection and ledger fill matched the original. The portrait now follows a native scroll timeline where available. Its zero-radius blur is released after the reveal. The animated trail occupied a 167 px lane instead of 1,425 px at desktop width. Six traveler positions matched. Search and contact placeholders held the initial page height steady at 9,657 px in dark mode, eliminating 645 px of growth during startup.
- Across 68 paired WebGL frames at five sizes and both themes, one of 81,038,716 pixels differed, by at most one level out of 255. All 1,252,815 procedural star samples matched. A separate simulated 60 Hz jump away from the hero went from 60 offscreen lens draws to zero. The orrery warm-up replay went from 25,508 to 2,052 canvas operations in dark mode and 24,993 to 2,017 in light mode. These are counts of work, not FPS multipliers.
- Project hover springs are created on first pointer entry. A test caught that restored cards could stay transparent in an intermediate build. Clearing a one-result search and a zero-result search now restores all 24 cards at full opacity. The preview still opens at the pointer entry point and matches the original tilt, glare and zoom at the test point. The existing home QA script now checks both layers of all cards after restoration.
- The Vercel preview came from a tracked source archive of the app, its required assets and build inputs. No local environment file, performance probes or source footage were included. Vercel-authenticated HTTP checks verified both theme cookies, a single name in the heading, 24 cards, the new stylesheet, HTTP 200 on /mail, HTTP 308 on /projects and HTTP 206 on the three WebM sources. Anonymous requests still go to Vercel sign-in. The frame timing data comes from the local production builds.

### Continuous sessions and narrow viewports

The 390 by 844 series used the same timed paths, three runs per theme per build and a simulated coarse pointer in the local fixture. The desktop browser still ran at 1x. Mean callbacks per second went from 136.0 to 167.2 during slow scrolling, 143.3 to 153.0 downward, 133.0 to 141.4 upward and 105.7 to 120.4 on reversals. Total scroll gaps over 34 ms increased from 10 to 14, and those over 50 ms went from 1 to 2. This is a mixed result. It does not establish frame delivery or memory use on a physical phone.

For the continuous test I kept each desktop build open in dark mode for 12 rounds with no reload between rounds, first the branch and then main. Each round included 10.2 s of slow movement through the first 1.75 screens, 6.15 s to the bottom, 5.8 s of reversals, a 1.35 s return fling and 4.8 s moving repeatedly across the first screen. I excluded a preliminary run that accidentally took the short path. Both full sessions stayed at 9,657 px tall without page errors.

| Continuous phase | Callbacks/s main to branch | p95 ms main to branch | Over 34 ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Slow | 58.1 to 66.0 | 25.1 to 21.0 | 33 to 25 | 2 to 2 |
| Cruise | 66.2 to 69.8 | 24.9 to 20.9 | 4 to 2 | 0 to 1 |
| Reverse | 55.5 to 60.4 | 29.3 to 29.1 | 63 to 45 | 0 to 1 |
| Fling | 59.5 to 63.0 | 29.2 to 29.0 | 11 to 9 | 1 to 0 |
| First screen | 52.6 to 59.6 | 29.3 to 25.1 | 29 to 11 | 2 to 0 |

Totals were 140 gaps over 34 ms in 19,887 intervals on main and 92 in 21,928 intervals on the branch. The longest gap rose from 62.5 to 70.7 ms. Browser long animation frame reporting did not attribute that spike to a specific script. The host was not isolated. There were no sustained stalls in either continuous session.

### Files and commands for this pass

- Shared styles in `src/app/globals.css`. Motion helpers in `src/lib/motion/` include `presets.ts` and `use-scroll-range.ts`.
- In `src/components/`, the changes cover `brand/OrbitalMark.tsx`, `layout/SiteNavigation.tsx`, `effects/CosmosBackdrop.tsx`, `effects/Orrery.tsx`, `effects/lens-sky.ts`, `motion/Magnetic.tsx`, `motion/ScrollPath.tsx`, `motion/ScrollReadText.tsx` and `motion/SplitTextReveal.tsx`.
- In `src/features/home/`, the changes cover `AboutPortrait.tsx`, `ContactSection.tsx`, `ContactSignalLazy.tsx`, `HeroDive.tsx`, `HeroLens.tsx`, `HeroNameHeadline.tsx`, `HeroVideoBackground.tsx`, `HomeSections.tsx`, `ProjectGrid.tsx`, `ResumeLedger.tsx` and `project-preview-motion.ts`.
- QA changes are in `scripts/qa/verify-home-scroll.mjs` and this record. The standalone Playwright script was updated. Browser checks in this pass ran in the Codex in-app browser using separate fixtures.
- I used `git switch -c perf/smooth-rendering`, `git archive`, `npm ci --offline --ignore-scripts --no-fund --no-audit` in the separate baseline workspace, `npm run build`, `npm run lint`, `npm run typecheck`, `node --test (Get-ChildItem src -Recurse -Filter *.test.mts).FullName`, `git diff --check` and local commits. The production build, lint, types and all 31 Node tests passed. Node warned about module type detection. No dependency versions changed.
- For the preview I used `vercel project inspect`, `git archive`, `vercel deploy . --target preview --force --non-interactive --meta perfCommit=abc945d`, authenticated Vercel fetches and `vercel.cmd curl` with an explicit preview deployment. No Git push, production deployment or merge was performed.

### Wide view and resize follow-up

At 1,920 by 1,080, with the fixture scaled to fit the in-app browser, the 12 paired passes on `abc945d` showed 67 scroll intervals over 34 ms on main and 46 on the branch. Three intervals exceeded 50 ms on each. The slow pass rose from 59.2 to 66.2 callbacks per second, downward from 59.8 to 67.0, upward from 60.4 to 64.0 and reversals from 53.3 to 59.9. Pointer sweeps on the wide hero averaged 55.6 to 60.5 callbacks per second but increased from 5 to 14 intervals over 34 ms.

A separate resize sequence caught a regression in the first preview. Native scroll animations could hold old keyframes even after the path geometry changed. `0ff7960` recreates the moving DOM layers when the keyframes change, retaining the scroll subscription and spring. The timing tables above predate this follow-up. The 1,440 to 320 to 390 to 768 to 899 to 900 to 1,024 to 1,280 to 1,920 to 1,440 px test then measured zero vertical error to one decimal place at every visible traveler position in each theme, with no horizontal overflow or missing cards. With scripting disabled, the dark desktop and light phone checks found one heading, two single name lines, the email link, all 24 project links and no active search.

I repeated the production build, lint, typecheck, 31 Node tests and `node --check scripts/qa/verify-home-scroll.mjs`. The replacement preview used the same tracked inputs with `--meta perfCommit=0ff7960`. Both theme requests and the mail, redirect and video range checks passed again. These were authenticated web requests, with interactive QA performed against the corresponding local build. Physical devices, manual screen reader use and a separate WebKit run were outside the in-app checks.

### Resize preview at `50027ba`

Loading at 390 px and expanding to 1,440 px for the first time exposed another issue that also occurred on main. The moving dot could start its animation before the page had set its scroll range. The final change publishes that range as part of the path measurement, before the animation mounts. At 844 px tall the first expansion went from a 301 px vertical error to zero in both themes. Measurements at 900, 1,024 and 1,280 px stayed within 0.1 px of center. At 390 px in light mode I also checked 30 scroll jumps, restoring all 24 cards after filtering and expanding and collapsing a card.

The final 1,440 by 900 check repeated the paired sequence once, with one run per theme per build. The small sample is a check after the resize fixes. I kept it separate from the longer series.

| Phase | Callbacks/s main to preview | Mean p95 ms | Over 34 ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Hero pointer | 45.0 to 56.1 | 31.3 to 25.2 | 3 to 5 | 0 to 0 |
| Slow | 55.5 to 65.4 | 27.2 to 23.0 | 9 to 6 | 1 to 2 |
| Down | 55.4 to 63.1 | 29.3 to 25.0 | 5 to 0 | 0 to 0 |
| Up | 57.7 to 59.4 | 29.2 to 27.2 | 3 to 2 | 0 to 1 |
| Reversals | 50.5 to 57.8 | 33.5 to 29.2 | 20 to 12 | 0 to 1 |
| Local sweeps | 66.7 to 70.5 | 24.0 to 21.9 | 21 to 7 | 2 to 1 |

There were 58 scroll intervals over 34 ms on main and 27 on the preview. The count over 50 ms went from three to five and the maximum rose from 66.7 to 96 ms during local sweeps. Both runs completed without reported page errors. The branch improved typical pacing while occasional long stalls remain.

The production build, lint, typecheck and 31 Node tests passed again. Vercel reported the deployment with `--meta perfCommit=50027ba` ready. Authenticated requests confirmed both theme cookies worked on Home with HTTP 200, one heading containing the name once, 24 project cards and the updated stylesheet. The mail page returned 200, the old projects route returned 308 and the desktop dark, desktop light and mobile WebM range requests returned 206. The preview remains sign-in protected. The live checks cover HTTP responses. The timing checks used the local production fixtures described above.

### High-density scrolling at `30bc01c`

The gravity well at the bottom of Home was still a bottleneck when the browser rendered more than one device pixel per CSS pixel. In an isolated test, a worker that returned empty frames made the page faster even with the same main-thread scroll code. Hiding the canvas or avoiding its final copy alone did little. I kept the animation, resolution, particles, shading, pointer and pulse. The worker groups the lines by shade in one traversal and requests a reusable CPU-backed surface just for the high-density grid. The browser chooses the backing implementation. At 1x it still draws the lines directly.

Transferring a frame clears the worker's canvas. Only the fractional edges can carry pixels into the next frame. For a 1,425 by 576 CSS px canvas at 1.5x, the old restore copied 1,847,232 pixels per frame. The new one copies 3,001, about 615 times fewer. At an integral backing size it skips the restore entirely. This is one operation within a frame.

The in-app comparison used local production builds at 1,440 by 900 with 1.5x pixel density. The order was baseline dark, branch dark, branch light, baseline light. Each run swept the entire page down and back twice in 4.5 s. After moving to the end for 660 ms, it covered the last 460 px twice in 4.5 s, the last 270 px once in 3 s, then the last 2,100 px twice in 3 s. Curves eased at each reversal. The first paired comparison against the preceding preview at `50027ba` had 118 gaps over 50 ms across the two shorter footer paths and four on the candidate. That trial preceded the 1x rounding guard. Its longest candidate gap was 308.3 ms.

The table compares the rebuilt commit to `main` at `b10b2f9`. The counts include both themes. Intervals, callback rates and p95 use the same definitions as the earlier tables.

| Phase | Callbacks/s main to branch | Mean p95 ms | Over 34 ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Full reversals | 37.3 to 45.5 | 50.0 to 37.6 | 57 to 31 | 15 to 6 |
| Footer | 29.0 to 46.0 | 62.4 to 29.2 | 106 to 9 | 62 to 5 |
| Slow footer | 30.7 to 48.8 | 56.4 to 27.3 | 77 to 3 | 44 to 0 |
| Enter and leave footer | 45.9 to 54.2 | 52.1 to 29.2 | 35 to 4 | 16 to 0 |

Across those paths, 275 intervals over 34 ms fell to 47 and 137 over 50 ms fell to 11. The single longest gap increased from 116.7 to 149.7 ms. Actual gravity well frames copied onto the page during the two shorter paths increased from 451 to 563. Both runs reported zero page errors. Host load varied, and during earlier experiments under heavy memory pressure a light-mode reversal paused for about 4.7 seconds. I could not attribute that pause to a particular script. These small paired samples establish neither a hardware-independent rate nor a guarantee against stalls.

### Visual checks and fallback paths

- I compared 60 worker frames in both themes with six canvas sizes, including fractional dimensions and scales from 1x to 2x. The series included a still, scrolling, pointer motion and a pulse. Changing the frame restore alone left all 80,678,870 composited pixels identical. Compared with the previous preview, the new grid changed 93 pixels by more than 10 out of 255 in any RGB channel. The mean maximum channel difference was 0.059. Small antialiasing differences remain.
- With native scroll timelines unavailable, a separate 4.8 s About sweep went from 15,504 selected layout getter calls on the previous preview to zero. The portrait, progress bar and path matched at 11 stops. Starting narrow and expanding, the traveler stayed centered at 900, 1,024, 1,280 and 1,440 px. A different probe during whole-page jumps traced a burst of document height reads to the existing PostHog client. The analytics configuration is unchanged.
- All five planet glows reused painted surfaces at wide touch widths. The globe keeps its drag surface with animation enabled. A reduced-motion phone can scroll over the static globe. The light touch and dark reduced-motion fixtures at 390 by 844 each covered 30 jumps, search, restoring all 24 cards, and the touch disclosure.

### First scroll and shader setup at `188ced8`

The sky and video used ten synchronous shader status checks and five program link checks during desktop startup. The shared setup now submits all the programs for each context before reading link status. Failed compilation causes a failed link. The page keeps its existing poster, video and 2D sky fallbacks when setup fails. Partial resources are released on shader, program, texture or buffer allocation failure. Shader source and resolution are unchanged.

I compared four local loads per build against `30bc01c` at 1,440 by 900 and 1.5x. The first group ran previous dark, revised dark, revised light, previous light. The second reversed the build order. Instrumentation wrapped WebGL calls and recorded long animation frames. Mean time in the status queries fell from 55.25 to 30.65 ms. Context creation still took 63.8 and 63.25 ms respectively. The longest attributed script in each startup averaged 210.5 ms before and 189 ms after. This small series includes instrumentation overhead. Individual loads varied, and setup can still block early interaction.

The in-app WebGL comparison matched all 51,998,560 pixels of 24 sky and 24 hero lens frames against the previous preview, across both themes, three sizes and four pointer states. The lens comparison sampled the approved poster sources. A separate temporary mock covered 35 sky and nine video setup failures, context loss, drawing and cleanup. Two new repository tests check submission order, uniform lookup and the fallback on failed allocation or link.

For the repeat against `main` I used the same four high-density scroll paths as above. Deployment was running concurrently with part of this test. No page errors were reported.

| Phase | Callbacks/s main to branch | Mean p95 ms | Over 34 ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Full reversals | 39.5 to 47.7 | 45.9 to 33.5 | 54 to 16 | 11 to 1 |
| Footer | 29.8 to 49.9 | 58.4 to 29.1 | 94 to 6 | 61 to 1 |
| Slow footer | 27.1 to 44.2 | 58.3 to 25.0 | 58 to 4 | 37 to 3 |
| Enter and leave footer | 39.2 to 55.8 | 54.3 to 29.1 | 37 to 2 | 22 to 1 |

In this run, 243 gaps over 34 ms fell to 28 and 131 over 50 ms fell to six. The longest gaps were 783 ms on main and 583.3 ms on the branch, both in light mode. This variability matters even though most callbacks arrived sooner.

After the builds, deployments and HTTP checks finished, I repeated the same sequence. The long outliers did not repeat. The longest callback gap in this pass was 80.9 ms on main and 87.5 ms on the branch. The test does not establish the cause of the earlier pauses.

| Phase | Callbacks/s main to branch | Mean p95 ms | Over 34 ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Full reversals | 39.2 to 47.3 | 50.1 to 33.4 | 62 to 18 | 18 to 3 |
| Footer | 30.3 to 49.5 | 58.3 to 25.2 | 103 to 6 | 57 to 1 |
| Slow footer | 31.0 to 51.5 | 56.3 to 25.1 | 73 to 3 | 51 to 0 |
| Enter and leave footer | 46.9 to 56.9 | 50.1 to 27.1 | 30 to 3 | 15 to 1 |

This repeat had 268 gaps over 34 ms on main and 30 on the branch. Gaps over 50 ms went from 141 to five. Pooling both runs of the final code gives 272 to 11 over 50 ms, a 96% reduction across these particular paths. No page errors surfaced. In a separate dark desktop and light touch-width check the page height held across 30 jumps each. Each had a single name, no horizontal overflow, a playing hero after return to the top, working search, a working disclosure, restored focus and all 24 cards after clearing.

### Follow-up files, checks and release boundary

- In `src/components/effects/`, I changed `CelestialBody.tsx`, `SpacetimeField.tsx`, `spacetime-scene.ts`, `spacetime.worker.ts`, `lens-sky.ts` and `video-lens.ts`. I added `webgl-programs.ts` and `webgl-programs.test.mts`.
- In `src/components/motion/`, I changed `ParallaxDrift.tsx`, `ScrollPath.tsx`, `ScrollProgressBar.tsx`, `SiteCursor.tsx`, `cursor-trail-worker-protocol.ts` and `cursor-trail.worker.ts`. The other changes are in `src/lib/motion/use-scroll-range.ts`, `src/features/home/ContactSignal.tsx`, `src/app/globals.css` and this record.
- I ran `npm run build`, `npm run lint`, `npm run typecheck`, `node --check scripts/qa/verify-home-scroll.mjs`, `node --test (Get-ChildItem src -Recurse -Filter *.test.mts).FullName` and `git diff --check`. The build, lint, types, script syntax, all 33 tests and whitespace checks passed. The in-app fixtures and mock experiments ran separately from the repository tests. I stopped the temporary servers and reset the browser viewport.
- I used `git archive` with tracked build inputs and `vercel deploy . --target preview --force --non-interactive --meta perfCommit=188ced8` after the earlier preview at `30bc01c`. Vercel reported both deployments ready. Authenticated `vercel.cmd curl` checks returned HTTP 200 on Home in both themes, a single name in the heading and 24 cards. The stylesheet contained the name glow and touch changes. Mail returned 200, the legacy projects index returned 308 and desktop dark, desktop light and mobile WebM byte ranges returned 206.
- The [sign-in protected preview](https://personal-website-m8luicpzu-yuvraj-kashyaps-projects.vercel.app) uses `188ced8`. The live verification covers HTTP responses. The timing and visual comparisons used the local builds, without physical device testing. There was no Git push, merge or production release. Switching back to `main` at `b10b2f9` restores the original local version.

### Project visibility on reversal at `f9304bd`

The previous checks waited for every entrance to settle before inspecting the cards. A new check instead jumps to the end, waits for Projects to leave view, then returns to the last row. It records the first animation callback at which the card's entrance wrapper exceeds 95% opacity. A separate pass focuses its link from below. Later cards used to wait for the whole grid to deal from the top, even on a return from Contact or when the link already had keyboard focus.

| Target | Dark 1,440 by 900, ms before to after | Light 390 by 844, ms before to after |
| --- | ---: | ---: |
| Last row from Contact | 1,433.3 to 16.6 | 1,424.8 to 16.6 |
| Jump straight to middle | 874.9 to 16.6 | 887.2 to 8.4 |
| Focus the last link | 1,720.6 to 25.1 | 1,687.3 to 16.8 |

These are single paired in-app samples at 1.5x against `188ced8`. The phone-width fixture simulated coarse pointer input. Each result on the new build was already visible in the first callback sampled. Focus reached the intended link and the height stayed stable in both sizes. Timing measures visibility in computed styles and cannot establish when the panel displayed those pixels.

The normal top-down entrance still tips each card upright over 850 ms with a 500 ms fade, a 40 ms start and 50 ms spacing. CSS owns the entrance on the inner wrapper while Motion handles filtering and layout on the outer wrapper. The new grid drops the stagger when its first row reaches the viewport midpoint. It stays visible on return, then resets when the whole chapter goes below the viewport. Focus makes an individual link visible immediately. I checked the normal deal twice, including reentry after scrolling above Projects.

An intermediate version applied that stagger after clearing search. I corrected it so returning results enter together. On the rebuilt candidate, clearing a one-result filter and a zero-result filter restored all 24 cards and search focus. The sampled first, fourth and last cards read 1.0 opacity to one decimal place by 333 and 338 ms respectively. The mobile and tablet checks also covered 30 jumps, stable height, filtering, touch disclosure, the project link, clearing and playback on returning to the hero. Without scripting, dark desktop and light phone-width checks each had the two visible name lines once, the email link and 24 project links.

In a reduced-motion fixture at 390 by 844, I counted clears of the contact globe canvas. The initial render went from three to one. Scrolling to it triggered zero additional clears and changing theme produced one fresh draw on both builds.

### Startup experiments excluded from the preview

The 2.8 s warmup used in the earlier tests omits the first interaction. I also started a 2.25 s scroll immediately on iframe load, through 1.85 viewports. Desktop setup still has expensive WebGL context and shader work. I compared delaying either effect, delaying both, and starting the sky programs early while postponing their status queries. Each alternative cut some large stalls but increased other delays in at least one measured path. For example, early sky submission with deferred hero setup dropped the average maximum interval from 267.8 to 188.5 ms in four matched runs, but increased mean p95 from 80.2 to 95.8 ms and gaps over 50 ms from 25 to 32. None of those scheduling changes shipped. The preview retains the previous batched shader setup. Stalls during immediate interaction remain an open issue.

### Full-page comparison and preview at `f9304bd`

This separate run used a 1,440 by 900 frame at 1.5x, one run per build per theme. After fonts loaded and a 2.4 s warmup, the fixture scrolled through 1.65 viewports in 2.88 s, then to the end in 1.8 s, up in 1.26 s, and down and back twice in 2.7 s. It crossed the project grid twice each way in 3.15 s, repeated inside the settled grid over 2.25 s and swept the last 360 px twice each way over 2.7 s. The runs alternated main dark, branch dark, branch light and main light. Each rate below is the average of both theme rates. Threshold counts are totals across themes.

| Phase | Callbacks/s main to branch | Over 34 ms | Over 50 ms |
| --- | ---: | ---: | ---: |
| Slow start | 42.5 to 50.9 | 22 to 10 | 4 to 1 |
| Down | 50.9 to 54.4 | 4 to 4 | 1 to 1 |
| Up | 43.7 to 51.0 | 11 to 8 | 2 to 0 |
| Full reversals | 37.4 to 45.3 | 40 to 16 | 6 to 2 |
| Across Projects | 51.8 to 53.0 | 8 to 9 | 1 to 2 |
| Inside settled grid | 59.6 to 61.3 | 0 to 1 | 0 to 0 |
| Footer | 32.0 to 51.7 | 49 to 3 | 27 to 0 |

Total intervals over 34 ms went from 134 to 51, and those over 50 ms from 41 to six. The maximum was 87.5 ms on main and 74.8 ms on the branch. Across Projects the main improvement is how soon the cards are readable. The counts of long frames there did not improve. No page errors were reported. A single minimal control page of the same height with just text and repeating gradients measured 86.8 to 99.2 callbacks per second and no gaps over 34 ms. There is room to improve the website further. These paths include more of the upper page than the prior footer stress test, so the percentages should be reported separately.

The changes for this pass are in `src/features/home/ProjectGrid.tsx`, `src/features/home/ContactSignal.tsx`, `src/app/globals.css`, `scripts/qa/verify-home-scroll.mjs`, `docs/motion-system.md` and this record. The script now checks the last card on the first callback after a reversal. I used the in-app browser for interactive checks and `node --check scripts/qa/verify-home-scroll.mjs` for the standalone script. `npm run build`, `npm run lint`, `npm run typecheck`, `node --test (Get-ChildItem src -Recurse -Filter *.test.mts).FullName` and `git diff --check` passed, with 33 Node tests. Temporary browser overrides and the local comparison server were cleared.

The [updated protected Vercel preview](https://personal-website-8ogaj8gd9-yuvraj-kashyaps-projects.vercel.app) was built from tracked inputs using `git archive` and `vercel deploy . --target preview --force --non-interactive --meta perfCommit=f9304bd`. Vercel reported it ready. Authenticated `vercel.cmd curl` probes confirmed HTTP 200 with the requested theme, the name once in the heading and 24 cards on both versions of Home. I verified the gallery CSS and 24 entrance wrappers in the served light page. Mail returned 200, the projects redirect 308 and three WebM range checks 206. The interactive results above are from local production builds. No Git push, merge or production deployment was made.

### Browser-driven scrolls and interruptions at `03179d1`

A separate in-app fixture at 1,440 by 900 and 1.5x gave the browser a destination with `behavior: "smooth"`. The fixture never set intermediate positions. Each cycle traveled from 0 to 360 px, went to the footer, went up 420 px, returned to the top, then started another trip down and reversed after 330 ms. Two cycles in each theme gave 20 motions per build. It waited 2.4 s after the fonts loaded, then 260 ms before each motion. It sampled animation callbacks until the destination and a scroll end event. It saw exactly one scroll end per motion and exactly one change of direction per deliberate reversal. There were no extra direction changes or reported page errors.

Each series ran main dark, candidate dark, candidate light, main light. On the first series, comparing `b10b2f9` with `f9304bd`, intervals over 34 ms fell from 132 to 41 and over 50 ms from 55 to 11. The longest interval fell from 170.7 to 137.4 ms. On the minimal control page described above the same two cycles gave zero intervals over 34 ms. A separate wheel input check showed that the in-app control sent isolated events and could scroll the target element into view between gestures. Those timings are excluded. Physical trackpad momentum and displayed frames remain unverified.

The next series compared `b10b2f9` with `03179d1`, after the Experience and search fixes. The original build itself recorded fewer callbacks and more delays here than in the first series. Host conditions varied, so compare the candidates to their respective controls within each series.

| Phase over both themes | Intervals main to branch | Over 34 ms | Over 50 ms | Longest gap in ms |
| --- | ---: | ---: | ---: | ---: |
| Short downward scroll | 69 to 75 | 7 to 0 | 0 to 0 | 50.0 to 33.5 |
| Down to the footer | 201 to 224 | 57 to 29 | 16 to 8 | 70.9 to 83.4 |
| Back 420 px | 47 to 63 | 31 to 10 | 18 to 3 | 71.0 to 58.3 |
| Return to the top | 192 to 229 | 42 to 42 | 30 to 9 | 120.7 to 70.6 |
| Mid-scroll reversal | 190 to 193 | 15 to 17 | 6 to 6 | 141.5 to 108.3 |
| Total | 699 to 784 | 152 to 98 | 70 to 26 | 141.5 to 108.3 |

The 63% reduction in intervals over 50 ms includes the whole sequence. Reversals alone did not improve on this threshold. The longest gap on the way down increased. These are measured callback intervals. The remaining long intervals and the lack of a physical display trace prevent verifying zero missed refreshes.

### Returning to Experience and clearing search

In `src/features/home/ResumeLedger.tsx` the initial cascade keeps its original delays. When the rail reaches 25%, Motion finishes the role entrances, including a wipe or spring already running. The roles remain available on the way up from Projects. Scrolling back above the chapter rearms the entrance. The rail, nodes, reading focus and hover still respond independently.

A separate paired test jumped to the last entry from Contact and then directly from the top to the middle role. It measured time until the role body and first skill reached 1.0 opacity rounded to one decimal place and the wipe was fully open. The normal reading-focus dimming of the outer entry is independent of these values.

| Target | Dark 1,440 by 900, main to branch in ms | Light 390 by 844, main to branch in ms |
| --- | ---: | ---: |
| Last role from Contact | 3,820.3 to 24.9 | 3,632.9 to 20.9 |
| Middle role from top | 2,803.8 to 37.5 | 2,783.0 to 12.5 |

All four branch cases had finished by the first sampled callback. These are single pairs at 1.5x. They measure entrance delays, not a multiplier on overall frame rate. The ordinary first role wipe still completed at about 1.65 s on dark desktop, including after rearming. Four rapid interruptions left all eight bodies and their sampled skills visible. The dark 390 px simulated reduced-motion and coarse-pointer check showed no clip on either entry.

In `src/features/home/ProjectGrid.tsx` the clear button now follows the same path as typing. After leaving a one-result or empty search, scrolling above Projects, then returning with the search field low in view, the old clear button still left the last card at opacity zero with a 1.19 s delay. At 400 ms after clearing, the updated page had all 24 cards back, zero delay, the final card above 0.97 opacity and focus in search on dark desktop and light phone width. The light 768 px simulated coarse-pointer check also passed.

`docs/motion-system.md` records the entrance behavior. `scripts/qa/verify-home-scroll.mjs` now checks both cases. I ran the browser scenarios with temporary fixtures in Codex's in-app browser and syntax-checked the standalone script with `node --check scripts/qa/verify-home-scroll.mjs`. The external Playwright suite was not run. `npm run build`, `npm run lint`, `npm run typecheck`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` and `git diff --check` passed. All 33 Node tests passed.

At 1,707 by 840 I checked the dark hero and followed the header links to Contact, Projects, Experience, About and Home. The active link changed with the destination. A separate 1,024 by 844 light check showed the name once, no horizontal overflow and return of focus to the menu button on Escape. The local server was stopped and the viewport override reset.

The [latest protected Vercel preview](https://personal-website-8drtbl9pm-yuvraj-kashyaps-projects.vercel.app) uses tracked inputs from `git archive` and `vercel deploy . --target preview --force --non-interactive --meta perfCommit=03179d1`. Vercel reported it ready as a preview. Authenticated `vercel.cmd curl` checks returned 200 on both Home themes with one name in the heading, eight roles and 24 projects. The style checks found the glow, contact and gallery rules. Mail returned 200, the legacy projects route 308 and byte ranges on all three WebM files 206. Only the HTTP checks ran against Vercel. No Git push, merge or production deployment was made. `main` remains at `b10b2f9`.

### Shader startup, hero copies and heading motion at `50bf01d`

I used the in-app browser with local production builds. These tests at 1,440 by 900 and 1.5x start scrolling at iframe load, through 2.35 screens in 2.6 s. In the pointer cases the fixture also sent mouse moves over the hero from 6% to 32% of the run. New and previous refer to `50bf01d` and `03179d1`. Pairs alternate which build runs first. The test instruments the WebGL calls. This measures a fresh document with a potentially warm browser cache.

| Theme and input | Longest interval in ms, previous to new | Over 34 ms | Over 50 ms | Link status time in ms | Uniform lookup time in ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dark, moving | 275 to 220.8 | 14 to 15 | 6 to 8 | 35.2 to 0 | 0 to 6.3 |
| Ivory, moving | 325 to 279.4 | 12 to 12 | 8 to 7 | 44.2 to 0 | 0 to 23.3 |
| Dark, still | 283.3 to 179 | 12 to 13 | 7 to 9 | 15.6 to 0 | 0.1 to 2.2 |
| Ivory, still | 349.9 to 241.7 | 15 to 13 | 6 to 8 | 35.1 to 0.1 | 0 to 1.2 |

Times round to tenths. Each pair had eight title uploads on the previous build and four on the new one. The largest gap declined in all four pairs. Total gaps over 50 ms increased from 27 to 32. Uniform lookups still take time and creating two WebGL contexts can block. An experiment with first-hover initialization added a larger delay at interaction time. In four tests with or without concurrent scrolling, the lens appeared after 227.5–234.3 ms instead of 55.6–63.3 ms. I discarded that version.

I exercised the nonparallel path and forced context loss during linking. The latter left the ordinary video and a 2,160 by 1,350 fallback canvas with no shader title override or reported errors. The new unit test for loss during startup initially reproduced an outstanding frame request. The fix ends polling and releases the programs. Earlier checks covered loss after setup, no WebGL, reduced motion with a simulated coarse pointer and Mail theme changes.

On an intermediate build at 620 by 844, ivory with a fine pointer, I held the cursor still for 2.6 s after the lens settled. The mirror went from 228 copies for 59 fresh video uploads to 62 copies for 62 uploads. That is 262,506,432 to 71,383,328 copied pixels. During two reversals across the hero there were no intervals over 50 ms in either version. A coarse pointer normally skips this effect.

The new split-text headings still use Motion's sampled spring curves. At 67, 95, 136, 210, 300 and 430 ms the first letters of Experience, the university line and Projects matched the previous build in opacity, translation, the vertical rotation matrix coefficient and blur at the precision sampled. An earlier timed run across Experience and Projects eliminated 788 per-letter JavaScript animation starts on three round trips and 328 on one slower trip. Callback rates varied by about one per second in those runs. The browser still animates each letter. Reversals inside the trigger margin kept the same animation on dark desktop and ivory at 390 by 844. Both rearmed only after leaving below the viewport.

### Mobile world textures at `44eabc9`

At 390 by 844 with a simulated coarse pointer, the fixture made three round trips in 8.6 s and waited at the top for 3.7 s. Compared to `50bf01d`, dark went from 25 world registrations and 47,651,440 bytes to five and 9,474,080 bytes. Light went from 26 and 48,929,616 bytes to five and 9,474,080 bytes. Registrations still cost a private copy of the tables. Reversals can reuse all five for up to three seconds after exit, temporarily retaining about 9.5 MB of tables plus spare pixels. All five handles had been released at the end of each test. These are message and ownership counts, not a heap profile.

Dark callbacks/s went from 120.7 to 119.1 and light from 123 to 126.2. Each run had one interval over 34 ms. Only the previous dark build had an interval over 50 ms. At a controlled 0.125 rotation, weighted pixel sums matched for all five canvases in each theme at both sample times. A forced postMessage failure left all five canvases drawn locally without page errors.

The [protected preview at this point](https://personal-website-aztw71wfn-yuvraj-kashyaps-projects.vercel.app) passed authenticated HTTP checks for Home in both themes, a single name in the heading, eight entries, 24 cards, the updated CSS, Mail, the old Projects redirect and all three WebM ranges. The 20 browser-driven motions described above, on local builds of `b10b2f9` and `44eabc9`, recorded 832 and 1,087 intervals respectively. Those over 34 ms fell from 130 to 30 and over 50 ms fell from 51 to eight. The maximum declined from 204.1 to 162.4 ms. Reversals alone went from two to four intervals over 50 ms, which led to the globe tests below.

### Contact globe and final comparison at `7b6b413`

Six interrupted scrolls in a row per theme produced just one gap over 50 ms on `44eabc9`. An interruption after going to the footer and back was different. In one paired local run the largest gaps were 129 and 138 ms. Disabling the globe in the fixture reduced the largest gaps on those trips to 71 ms in each theme. Disabling the footer animation or video did not consistently eliminate the long pauses. Requesting a CPU-backed surface for the whole globe slowed pointer tracking from 52–54 to 46–49 callbacks per second. I left it on the default surface and put only the moving wireframe on a separate canvas on high-density, fine-pointer displays.

The mesh still projects 660 edges per frame. Connecting consecutive edges in the same depth bucket with round joins took 120–128 subpaths in the 12 sampled frames. At 672 by 672, the temporary local comparator replayed the same coordinates as individual strokes and on the new layer, composited against the dark or ivory background. 444 of 5,419,008 pixels differed by more than 10 in any RGB channel. The mean largest channel difference was 0.038 out of 255. The single largest difference was 49. This covered the mesh in isolation, six samples per theme. Ordinary density, coarse pointers and reduced motion retain the separate strokes on the main surface.

In the in-app browser I confirmed the globe in both themes. A cropped screenshot sometimes caught it blank. A temporary resize and visibility log showed the crop first shrinking the viewport to 1 by 1, moving the canvas out of view and rearming its entrance. At a stable 1,280 by 720 on `next start` it displayed normally. A drag from (534, 424) to (743, 255) tilted it, activated the targeting ring and switched the readout to manual override while scrollY stayed at 7,958. No special canvas synchronization setting shipped. The simulated reduced-motion test drew one static frame. I also confirmed Mail's 2D-to-WebGL transition, both themes and no horizontal overflow at widths of 1,280 and 390. I restored the initial light cookie and cleared the viewport override.

#### 20 native smooth scrolls on local production builds

Same protocol as the earlier browser-driven test, 1,440 by 900 at 1.5x. The order was main dark, branch dark, branch light, main light. The fixture waited for fonts and 2.4 seconds before testing. Each pair of counts is `b10b2f9` to `7b6b413`.

| Motion | Callback intervals | Over 34 ms | Over 50 ms | Maximum ms |
| --- | ---: | ---: | ---: | ---: |
| Short | 91 to 102 | 2 to 0 | 0 to 0 | 37.6 to 29 |
| Down to footer | 258 to 309 | 36 to 14 | 12 to 1 | 75 to 87.5 |
| Up 420 px | 60 to 96 | 22 to 4 | 13 to 0 | 66.7 to 49.9 |
| Return to top | 265 to 307 | 25 to 9 | 6 to 1 | 62.5 to 62.5 |
| Interrupt and reverse | 196 to 286 | 17 to 9 | 2 to 2 | 178.9 to 78.9 |
| Total | 870 to 1,100 | 102 to 36 | 33 to 4 | 178.9 to 87.5 |

This sample saw 88% fewer intervals over 50 ms. There were 20 scroll end events, four deliberate direction changes, no extra direction changes and no page errors on each build. The count over 50 ms on reversals stayed level. The single longest downward gap increased.

#### Slow and fast movement with the pointer active

At each location the test moved 280 CSS pixels in 3.5 s, or 80 px/s, with the pointer at 56% of the frame width and 22% of the height. The motion was driven by elapsed time at animation callbacks. Same viewport, build order and themes as above.

| Section | Dark callbacks/s | Ivory callbacks/s | Both over 34 ms | Both over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Hero | 44.8 to 51.8 | 44.0 to 46.2 | 14 to 7 | 0 to 1 |
| About | 47.7 to 59.9 | 48.9 to 60.5 | 15 to 1 | 0 to 1 |
| Projects | 56.3 to 58.2 | 56.8 to 57.2 | 4 to 1 | 0 to 0 |
| Globe | 33.2 to 52.0 | 33.8 to 50.1 | 72 to 7 | 21 to 2 |
| Total | | | 105 to 16 | 21 to 4 |

Another fixture started the pointer lens and swept the first 3.9 screens twice in 3.65 s, the full page twice in 4.4 s and the first 1.15 screens once in 3.6 s. Pooled over both themes, gaps over 34 ms went from 43 to 22, 50 to 17, and 19 to 12 respectively. Gaps over 50 ms went from two to four, 12 to two, and five to five. At the end of all four runs the lens was active, the video was playing and all seven landmarks were ready. Neither these callback measurements nor the browser-driven ones measure physical presentation or real trackpad momentum. No uniform FPS multiplier or zero-skip guarantee is established.

### Files, checks and live preview

- The shader and video changes cover `src/components/effects/{CosmosBackdrop.tsx,lens-sky.ts,video-lens.ts,webgl-programs.ts,webgl-programs.test.mts}`, `src/features/home/HeroLens.tsx` and `src/features/mail/MailSky.tsx`. The headings use `src/components/motion/{SectionReveal.tsx,SectionRevealContext.ts,SplitTextReveal.tsx}` and `src/app/globals.css`. World reuse and the globe involve `src/components/effects/{CelestialBody.tsx,pixel-worker-client.ts,pixel-worker-client.test.mts}` and `src/features/home/ContactSignal.tsx`. Updated `docs/motion-system.md` and this record.
- `npm run build`, `npm run lint`, `npm run typecheck`, `node --check scripts/qa/verify-home-scroll.mjs`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` and `git diff --check` passed. All 38 Node tests passed. Interactive QA used the in-app browser, including temporary production-build comparison fixtures and `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 4182`. I stopped all three temporary local servers. The standalone external browser script was syntax-checked only.
- The [protected Vercel preview for 7b6b413](https://personal-website-1c3eauzet-yuvraj-kashyaps-projects.vercel.app) was built from tracked inputs via `git archive` and `vercel deploy . --target preview --force --non-interactive --meta perfCommit=7b6b413`. Vercel marked it ready. Authenticated `vercel.cmd curl` requests confirmed HTTP 200 for both Home themes with one heading name, eight roles and 24 project cards, the updated heading, glow and gallery CSS, HTTP 200 for Mail, 308 for the former Projects index and 206 on all three WebM range requests. Live tests covered HTTP responses. All timing measurements were made locally. No Git push, merge or production deployment. The original branch is `main` at `b10b2f9`.

### Planet texture preparation and fast passes at `6c61748`

I compared the revised planet renderer with the previous preview (`7b6b413`). Each planet has a 512 by 256 texture with two samples per layer to make the seam wrap. The three terrain maps add a second detail layer. The row sampler keeps the same lattice, interpolation order and double precision. All five maps together use 40,960 horizontal interpolation weights per theme instead of 10,485,760, and 10,240 vertical weights instead of 10,485,760. These are reductions of 256× and 1,024× for two specific calculations.

- A temporary Node comparator loaded both versions with `git show` and ran the five real sizes in both themes. All 1,310,720 surface texels and the sphere tables matched. Seven draws per planet per theme, including repeated and noninitial turns, produced identical RGBA values for all 5,756,800 pixels. The existing seven buffers still total 9,474,080 bytes per theme. The bake now includes the first turn so the page no longer calculates its 293,160 face pixels when the worker is available.
- After two warmups per build, eight more sets alternating which build went first averaged 225.1 ms down to 89.9 ms per five-planet set in Node. This isolates preparation time. Browsers normally do that work in a worker.
- In the in-app browser, I jumped to each planet for two animation callbacks, returning to the top for 310 ms between jumps. Desktop registrations and bytes sent to the pixel worker fell from five and 9,474,080 to zero and zero in each theme. On stopping for 350 ms at each location, all five registered and rotated. The transfer happens on the first actual change in rotation.
- I checked palette changes and fallback drawing at 390, 768, 1,440 and 1,920 CSS px, including a simulated coarse pointer, unavailable workers, a failed pixel worker registration and reduced motion. The 390 by 844 reduced-motion moon checksums matched the previous build through dark, light and dark. The first phone probe stopped above the moon's observation area and was corrected to target its measured position. In the light desktop jump to Projects I started typing when search first became visible. Clearing an empty result restored 24 cards, focus and the original 9,609 px height.

#### Startup on local production builds

Four immediate scrolls per build, alternating order by pair, two per theme, started on iframe load at 1,440 by 900 and 1.5x. The pointer was active from 6% to 32% of the 2.6 second trip through the first 2.35 screens. Each trial used a fresh document with a potentially warm browser cache. Against `7b6b413`, the last planet was ready at an average of 1,098 ms down to 928 ms from navigation. Gaps over 34 ms fell from 53 to 48 and gaps over 50 ms from 32 to 28. The largest individual gap was 316.5 ms before and 312.4 ms after. Early interaction during graphics initialization can still stall.

I did not ship a separate sky worker. It delayed the WebGL chapter titles and failed to consistently improve the scroll tests. In a light-mode run without worker timing probes, it raised the number of gaps over 34 ms from 22 to 32 across three sweeps. Hiding the layers behind the video lens also hurt light-mode performance. Reducing the lens resolution changed the image for little timing gain. The shader, graphics preferences, resolution, React hydration boundaries and visual layers remain as in the previous preview.

#### Slow reading and native scrolling against `main`

Both comparisons used local production builds of `b10b2f9` and `6c61748`, dark main, dark branch, light branch, light main. The viewport was 1,440 by 900 and 1.5x. In the reading pass I moved 280 CSS px over 3.5 seconds at each location with the pointer at 56% across and 22% down the viewport.

| Section | Dark callbacks/s | Ivory callbacks/s | Both over 34 ms | Both over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Hero | 46.7 to 50.5 | 45.0 to 46.7 | 10 to 7 | 0 to 1 |
| About | 48.8 to 59.6 | 47.8 to 59.7 | 10 to 0 | 1 to 0 |
| Projects | 56.6 to 57.7 | 56.0 to 58.6 | 3 to 1 | 1 to 0 |
| Globe | 31.4 to 49.7 | 33.7 to 50.5 | 84 to 10 | 43 to 0 |
| Total | | | 107 to 18 | 45 to 1 |

The second comparison repeated the 20 browser-driven smooth movements per build after fonts loaded and 2.4 seconds of warmup. Both builds recorded 20 scroll ends, four deliberate direction changes, no extra reversals and no page errors.

| Motion | Callback intervals | Over 34 ms | Over 50 ms | Maximum ms |
| --- | ---: | ---: | ---: | ---: |
| Short | 90 to 96 | 5 to 1 | 2 to 0 | 66.8 to 37.6 |
| Down to footer | 265 to 307 | 39 to 15 | 10 to 5 | 70.8 to 66.6 |
| Up 420 px | 61 to 101 | 19 to 2 | 13 to 0 | 66.7 to 41.4 |
| Return to top | 243 to 305 | 30 to 8 | 9 to 1 | 112.5 to 54.3 |
| Interrupt and reverse | 215 to 291 | 20 to 11 | 5 to 3 | 199.8 to 95.7 |
| Total | 874 to 1,100 | 113 to 37 | 39 to 9 | 199.8 to 95.7 |

The counts vary between runs. These are animation callback intervals measured locally. They cannot establish physical frame delivery, real trackpad behavior or a site-wide 100× speedup. The light hero still had one gap above 50 ms in the slow pass. Reversals and initial page startup remain the longest pauses.

#### Files and verification

- Changed `src/components/effects/CelestialBody.tsx`, `celestial-scene.ts`, `cosmos-scene.ts`, added `celestial-scene.test.mts` in the same directory and updated `docs/motion-system.md` and this record.
- `npm run build`, `npm run lint`, `npm run typecheck`, `node --check scripts/qa/verify-home-scroll.mjs`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` and `git diff main...HEAD --check` passed. All 41 Node tests passed, including 21,504 row samples compared with the scalar implementation. The two temporary local fixture servers were stopped and the viewport override reset.
- Deployed only the tracked build inputs from `git archive` with `vercel deploy . --target preview --force --non-interactive --meta perfCommit=6c61748`. Vercel confirmed the [protected preview](https://personal-website-3rzxs4gmq-yuvraj-kashyaps-projects.vercel.app) was ready and separate from production. Authenticated `vercel.cmd curl` checks returned 200 for both Home themes, Mail and the CSS, 308 for the old Projects index and 206 for all three WebM requests. Both Home responses had one name in the heading, eight roles and 24 cards. There was no Git push, merge or production release.

### Scroll path, hero posters and reduced motion at `0244e0d`

I compared the next revision of `perf/smooth-rendering` against `6c61748` with isolated local production builds in the Codex in-app browser. The comparison above against `main` is for `6c61748`. The new measurements here use different conditions and should stay separate.

#### Scroll path and coverage

The old traveler asked an SVG path for positions while measuring the layout, generating keyframes and following a scroll in browsers without scroll timelines. The new lookup samples each rounded cubic in 256 steps per distinct layout. The lookup and SVG use the same controls. Measurements below include instrumentation overhead.

| Check | Earlier SVG position calls | New calls |
| --- | ---: | ---: |
| Desktop startup and observation, normal motion | 1,479 (81.7 ms) | 0 |
| Desktop, reduced motion | 962 | 0 |
| JS fallback with 16 scroll stops | 496 (73.9 ms) | 0 |

- Across 11 captured paths and 2,742 generated positions, the SVG path strings and vertical coordinates matched. Maximum horizontal change was 0.05 CSS px. The clipping lane at 1,920 px grew one pixel. At the 16 fallback stops horizontal differences were at most 0.01 CSS px.
- I resized from 1,440 to 900, 1,024, 899, 390, 1,280, 1,920 and back to 1,440 CSS px at a height of 900 and pixel ratio of 1.5. The path disappeared below 900 and returned at desktop widths. Searching for HackUTA, then a query with no matches and then clearing search gave one, zero and 24 cards. Clearing restored the original height of 9,657 px in the dark run.
- At 1,124 by 591 with reduced motion, the orrery now clears once and sets its two dimensions once. It used to clear 20 times, set dimensions four times and leave a partial or empty frame until Projects came into view. The sum of alpha values on first entry matched in each theme (9,541,117 dark, 5,804,199 light). Changing theme off screen triggered one repaint. With motion enabled the 17 warmup pieces remain.
- The responsive picture still loads before hydration. The earlier video requested the full dark poster in addition to the picture in light desktop and dark tablet runs (111,086 bytes for the asset). The new version removed the extra video-initiated transfer in those checks. Some traces still contained a second image entry, including a zero-byte entry under load. There is no claim of a fixed byte saving on every request.
- Verified the mobile WebM at 390 by 844 in light mode and the desktop source at 810 by 1,024 in dark mode and 1,440 by 900 in both themes. The video stopped outside the hero and resumed on return. One heading, no horizontal overflow and the light reduced-motion poster without video were checked.

#### Stress test under high graphics load

I began moving 2.35 screens over 2.6 seconds immediately on the test frame's load event. The pointer, rendering probes and startup work were active at the same time. The order was old dark, new dark, new light, old light.

| Build and theme | Callbacks/s | Longest interval, ms | Over 50 ms |
| --- | ---: | ---: | ---: |
| Earlier dark | 3.3 | 1,095.6 | 9 |
| New dark | 3.9 | 1,062.5 | 10 |
| New light | 4.2 | 1,041.7 | 11 |
| Earlier light | 3.3 | 1,333.2 | 9 |

The severe startup pauses remain reproducible under load. Two WebGL context creations in the new light run alone took about 347 and 341 ms. A diagnostic without both shaders still reached a 291.7 ms gap. No visual layers were removed in the preview.

With the site tabs closed, a Windows GPU engine counter still showed 90% utilization on a 3D engine. Ten browser-driven movements on the minimal same-height gradient control without site scripts gave 26 intervals over 50 ms and a 112.5 ms maximum. An earlier control run had no gaps over 34 ms. These observations do not identify the cause on a visitor's machine. They also prevent attributing the entire slowdown to the site. No other programs or system settings were changed. A physical wheel or trackpad recording with frame presentation and a performance trace from the affected browser are still needed to isolate the remaining stalls.

#### Files, checks and preview

- Updated `src/components/motion/ScrollPath.tsx`, added `scroll-curve.ts` and `scroll-curve.test.mts` alongside it, and updated `src/components/effects/Orrery.tsx`, `src/features/home/HeroVideoBackground.tsx`, `src/app/globals.css`, `docs/motion-system.md`, `docs/hero-assets.md` and this record.
- Ran `npm run build`, `npm run lint`, `npm run typecheck`, `node --check scripts/qa/verify-home-scroll.mjs`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` and `git diff main...HEAD --check`. All passed, including 43 tests. The browser viewport was reset and the test server stopped.
- Published tracked build inputs from `git archive` with `vercel deploy . --target preview --force --non-interactive --meta perfCommit=0244e0d`. Vercel reported the [preview](https://personal-website-gsbvw8xt7-yuvraj-kashyaps-projects.vercel.app) ready and separate from production. Anonymous `curl.exe` received 302. Authenticated `vercel.cmd curl` requests returned 200 for both Home themes, Mail and stylesheets, 308 for the old Projects index and 206 for all three WebM ranges.
- Each deployed Home response had the requested cookie theme, one H1 reading YUVRAJ KASHYAP, 24 project cards, eight experience entries, the responsive picture and the phone CSS fallback without an early video poster attribute. I did not push Git changes, merge the branch or deploy to production. `main` remains at `b10b2f9`.

### Experience reversals and project panels at `4b589ca`

I repeated the browser-driven test with the earlier preview `0244e0d` once the Windows 3D counter had dropped. The plain control recorded one gap over 50 ms in ten movements. The preview still had seven in dark and 47 in light at 1.5x. Its longest gap, 447.4 ms, came during an interrupted light scroll. In a separate immediate-start series it had 362.5 to 729.2 ms gaps and 9.8 to 13.8 callbacks/s. The responsive control and slower site on the same machine motivated another pass at main-thread animation work. The specific cause of the 447.4 ms delay was not isolated.

#### Matched tests against `main`

The two comparisons below use local production builds of `b10b2f9` and `4b589ca` in the Codex in-app browser. Each used 1,440 by 900 at 1x. The change in device pixel ratio makes these runs unsuitable for comparison with the earlier 1.5x results. The slow test moved 280 CSS px over 3.5 s at each of four stops with the pointer over the page. The fast test used two loops of short scroll, down, up from the footer, back to top and a deliberate interruption. There were 20 scroll ends and four deliberate reversals per build with no extra reversals or page errors.

| Test | Gaps >34 ms, main to preview | Gaps >50 ms, main to preview | Longest gap in ms, main to preview |
| --- | ---: | ---: | ---: |
| Browser-driven, light | 145 to 68 | 68 to 25 | 283.1 to 158.3 |
| Browser-driven, dark | 146 to 32 | 46 to 9 | 170.8 to 87.5 |
| Slow reading, light | 51 to 25 | 14 to 3 | 141.6 to 100.1 |
| Slow reading, dark | 79 to 23 | 16 to 2 | 154.1 to 67.6 |

Browser-driven order was main light, preview light, preview dark, main dark. Recorded intervals increased from 522 to 900 over the same set of interactions. Reading order was preview light, main light, main dark, preview dark. At Projects both themes had zero gaps above 50 ms in the new run. The dark globe regressed slightly, from 38.2 to 37.9 callbacks/s and a 54.1 to 67.6 ms maximum. The new light hero had two gaps over 50 ms. These callback counts fluctuate with load. They cannot establish physical frame delivery or the behavior of hardware wheel and trackpad momentum.

#### Interaction comparisons with `0244e0d`

- I compared the sampled animations for nodes, dates, body wipes and the first and last skills across eight roles. All 84 property, duration, delay and easing records matched in the 1,440 px dark check with full easing curves. At 900 px in light mode the same test compared easing prefixes, durations and delays. Rail fills at four desktop positions matched. At 390 by 844 with the reduced preference simulated all nodes were filled and all eight roles readable.
- In the isolated Experience test I ran three 2.1 s reversals and three direct jumps per theme. JavaScript calls to `Element.animate` within the ledger fell from 324 to zero in each theme. CSS runs the entrance sequence. Peak batched style and phase mutations fell from 126 to 18, initial rail and node rectangle reads from 34 to 11. Each direct jump had all eight bodies visible after two animation frames. The longest dark callback gap fell from 95.8 to 66.6 ms, the light one from 62.6 to 54.1 ms. Total gaps above 50 ms across both themes fell from six to five. These isolated runs preceded the navigation timer change.
- At desktop width a project panel reached the same 336.1 px extent on keyboard focus. Hit tests 6 px and 98 px into the description missed when closed, hit when open and missed after blur. Six rapid focus reversals gave 36 size notifications before and zero after. Total page height stayed at 9,657 px. A simulated 390 px coarse-pointer light layout still expanded in flow from 15,880 to 16,216 px and returned to the original height and collapsed button state.
- Early scrolling avoided mounting both navigation hint wrappers. Staying at the top drew the trail hint on desktop, with the first recorded stroke 294 ms after mount in that run. The compact layout hid the trail hint and both layouts retired the prompts after scrolling. Neither build displayed the separate theme hint in this fixture. Reduced motion mounted neither hint.

#### Files and release checks

- Changed `src/app/globals.css`, `src/features/home/ResumeLedger.tsx`, `src/components/layout/NavCallouts.tsx`, `docs/motion-system.md` and this record.
- Passed `npm run build`, `npm run lint`, `npm run typecheck`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` (43 tests), `node --check scripts/qa/verify-home-scroll.mjs` and `git diff main...HEAD --check`. Browser tests used the in-app browser with temporary fixtures. I reset its viewport and stopped the local comparison server. No physical phone or trackpad capture was available.
- Staged the same 470 tracked archive entries using `git archive`, then ran `vercel deploy . --target preview --force --non-interactive --meta perfCommit=4b589ca`. Vercel marked the [protected preview](https://personal-website-1canc48fs-yuvraj-kashyaps-projects.vercel.app) ready outside production. Anonymous `curl.exe` returned 302. Authenticated `vercel.cmd curl` returned 200 for each theme, Mail and the updated styles, 308 for Projects and 206 for the three video ranges. Each theme included one H1 reading YUVRAJ KASHYAP, 24 projects, eight experience entries and their eight stagger delays. No Git push, merge or production deploy.

### Contact worker and full-page comparison at `2be7827`

I tested local production builds of `main` at `b10b2f9` and the preview source at 1,440 by 900, approximately 1x, in the Codex in-app browser. As above, browser animation callback intervals measure scheduling. They do not count physical frames displayed or reproduce actual wheel or trackpad momentum. The timing fixtures, probes and failure simulations were confined to a separate temporary directory.

| Test | Gaps over 34 ms, main to preview | Gaps over 50 ms, main to preview | Longest gap in ms, main to preview |
| --- | ---: | ---: | ---: |
| Browser-driven scroll, light | 129 to 93 | 55 to 42 | 212.6 to 195.8 |
| Browser-driven scroll, dark | 128 to 99 | 55 to 32 | 178.7 to 179.0 |
| Slow reading, light | 53 to 14 | 8 to 3 | 129.0 to 87.5 |
| Slow reading, dark | 46 to 12 | 9 to 1 | 154.3 to 62.4 |

- I used two cycles of short, down, footer, up and interrupted movement per theme. Order was main light, preview light, preview dark, main dark. There were 20 scroll ends with four intentional reversals, no extra reversals and no page errors per build. The count of intervals rose from 486 to 657. Longest gaps within the interrupted movements rose from 79.1 to 112.6 ms in light and 79.3 to 112.7 ms in dark.
- Reading used 280 px over 3.5 seconds each around the hero, About, Projects and Contact with the pointer over the page. Order was main dark, preview dark, preview light, main light. All eight sections improved their measured callback rate. At the globe it went from 38.0 to 48.1/s in dark and 37.5 to 47.6/s in light. On this pass neither theme had a gap over 50 ms at Projects or Contact. Other sections still had four such gaps.
- For the immediate-start check I compared `4b589ca` and `2be7827` over 2.35 screens in the first 2.6 s after load with pointer and instrumentation active. Dark dropped from 15.5 to 13.3 callbacks/s with a 483.2 to 600.0 ms maximum. Light rose from 14.9 to 18.4 with a 412.6 to 366.5 ms maximum. In the dark preview run the two WebGL contexts took 202 and 79 ms. There was a 452 ms long task. Startup and interrupted scrolls remain unresolved. The measurements vary with machine load and do not demonstrate a site-wide speed multiplier or a guarantee of zero stalls.

#### Isolated globe tests

- `38eed1c` skips invisible portions of the entrance and uses a direct transform for each visible letter. In the first 225 ms at 60 Hz the previous 1,148 paint calls and 4,522 projections became 117 calls and zero projections. At 600 ms the paint count went from 3,128 to 1,745. A temporary Node harness compared 670,762 ordered visible drawing and clear records at 60 and 120 Hz with a maximum text transform difference of about 1.03e-15. The isolated orbit text check found no composited RGB differences across 17,461,248 pixels, six frames per theme at 1x, 1.5x and 2x.
- The shared renderer matched `38eed1c` for 1,341,524 drawing and clear records in 72 scripted cases at 60 and 120 Hz including a worker clock offset. This compares draw commands. It does not establish a pixel match on all browsers, fonts or graphics drivers.
- Before the final early-entry fallback, I compared the worker version with `4b589ca` over six crossings in 4.8 s. Pauses over 50 ms fell from 18 to 4 in dark and 10 to 5 in light. The 3.15 s pointer pass went from 40.5 to 46.8 and 42.8 to 49.8 callbacks/s. There were no main-thread globe clears with the worker. On three later crossings the light run slipped from 45.5 to 42.4 callbacks/s. These timings apply only to the globe area.
- A drag from (538, 458) to (755, 323) captured and released the pointer and did not move the page. I checked dark desktop and simulated light phone width, the copy pulse, theme change, resize, offscreen pause and return. Simulated reduced motion kept a still. Missing worker font, absent transfer support and an exception after transfer each left a working page-rendered globe. The fallback clears when resized offscreen and paints on return.
- With the worker's ready message deliberately held, jumping to Contact left the first version empty after 3.1 s. With the new guard the first nonempty samples came at 560 ms on dark desktop and 450 ms at 390 by 844 in light mode. An ordinary later entry still used the worker. I checked the missing-font fallback again after this change.

#### Code and verification

- Changed `src/features/home/ContactSignal.tsx`, added `contact-scene.ts`, `contact-signal.worker.ts` and `contact-scene.test.mts` in that folder and updated `docs/motion-system.md` and this record. The animation remains on the page for a very early jump, unsupported browsers, reduced motion or worker failure. The same renderer serves both paths.
- Ran `npm run build`, `npm run lint`, `npm run typecheck`, `node --check scripts/qa/verify-home-scroll.mjs`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` (45 passed), `git diff --cached --check` and `git diff main...HEAD --check`. The temporary Node comparison scripts were `contact-compare29.cjs` and `contact-worker-compare29.cjs`, each with and without `--120`. I reset the browser viewport, closed the test tab and stopped the three fixture servers.
- Used `git archive` for 473 tracked build entries, then `vercel deploy . --target preview --force --non-interactive --meta perfCommit=2be7827`. Vercel reported the [protected preview](https://personal-website-hetxrfywk-yuvraj-kashyaps-projects.vercel.app) ready outside production. Anonymous `curl.exe` returned 302. Authenticated `vercel.cmd curl` returned 200 for each theme, Mail, the styles, the lazy contact component, the worker bootstrap, the worker code and both worker fonts, 308 for Projects and 206 for all three WebM ranges. Each theme returned one H1 reading YUVRAJ KASHYAP, 24 cards and eight experience entries. No Git push, merge or production deploy. `main` remains at `b10b2f9`.

### Chrome recording and cursor overlay fix at `fcffeb5`

Yuvraj authorized a separate Chrome test tab in the profile with the public homepage. The public site reported a 1,513 by 824 layout in dark mode. The protected Vercel preview requested sign-in in Chrome. I used local production build files for both timing measurements and interactions. Only network and release checks below used the deployment. No site changes were made to production or to the existing user tabs.

#### How I measured it

- A temporary loopback fixture outside the repository served each build at the top level. It recorded animation callbacks, scroll positions, long tasks, long animation frames, their available presentation times, video playback quality and optional JS stack samples. Data stayed local. There is no recorder in the deployed code. The fixture served the original portrait for Next image requests.
- I fixed the test layout at the observed desktop size, approximately 1x. Runs with a visibility or size change were discarded. The dark pair enabled JS sampling and the light pair left sampling off. Each pair compares the preceding preview `2be7827` to `fcffeb5`. The previous build ran first in dark and second in light. There was one accepted full run per theme and build. The page heights matched at 9,564 px dark and 9,515 px light.
- Each run used two cycles of a short, full downward, footer, upward and deliberately interrupted smooth browser scroll. For the slower passes I moved 280 px in 3.5 s at each of four sections with the pointer active. Rates use the count of intervals divided by the elapsed callback time within each phase. Fast scroll duration and travel varied as reversals began after a timer. No callback intervals spanning two phases were counted.

| Section | Dark callbacks/s, earlier to new | Light callbacks/s, earlier to new | Longest dark interval in ms | Longest light interval in ms |
| --- | ---: | ---: | ---: | ---: |
| Seven endpoint-matched fast movements | 9.3 to 40.8 | 14.5 to 33.8 | 408 to 134 | 412 to 350 |
| Hero | 12.0 to 50.7 | 5.9 to 54.8 | 171 to 54 | 333 to 75 |
| About | 73.9 to 71.5 | 70.7 to 70.7 | 79 to 75 | 83 to 88 |
| Projects | 8.2 to 83.5 | 47.6 to 90.5 | 296 to 25 | 79 to 96 |
| Contact globe | 7.3 to 49.4 | 25.1 to 100.8 | 771 to 50 | 113 to 33 |

Correction after checking the scroll positions in the saved recordings. At `fcffeb5` both light reversals missed the return. The 330 ms timer fired before Chrome delivered the first scroll event. The page stopped at 3,033 and 5,056 px, so the previously reported 58.3 callbacks/s included stationary time and the second short movement started from the wrong position. The fast row now includes the first short movement and both descents, footer movements and ascents across all four recordings. Both missed returns count as failures.

Across both themes, gaps over 50 ms fell from 125 to 8 during slow reading and from 102 to 52 in the comparable fast movements. Those fast windows lasted 17.0 s before and 15.1 s after. An older dark `main` recording had only 7.0 callbacks/s on the sweeps. Its page grew during startup so the results above use the previous preview for a closer comparison. These are browser callback timings. I could not capture a full DevTools timeline from the extension or verify physical frame delivery, wheel momentum or the absence of all stalls.

#### What isolated the problem

- The slow Projects pass produced repeated 200 ms or longer tasks, often without an attributed application script. In temporary diagnostic passes, individually hiding the sky, canvases, video, decoration or path, disabling CSS filters, or pausing application animation callbacks did not clear the stall. Hiding the fixed controls and cursor together reached 109 callbacks/s. No such visibility changes shipped.
- At the same scroll position in one recording I alternated seven normal passes with specific cursor changes. The normal passes ran at 8 to 9 callbacks/s. Giving just the transparent fixed wrapper zero width and height kept the cursor visible at 103 callbacks/s with a 25 ms maximum. Changing only its inner anchor to absolute positioning gave 8 callbacks/s. Reinstating the full-size wrapper reproduced the stalls.
- With the optional trail on, the fixed canvas could reproduce the slowdown even after its pixels had cleared. I compared the original surface and an explicit clip with a 1 px radius on the four corners during continuous pointer motion. That pass reached 76 callbacks/s in dark between passes at 10 and 9, and 71 in light between passes at 42 and 47. The canvas keeps its full backing size and the same particle renderer. The tiny corner treatment is the only intended clipping difference.
- Startup probes also saw repeated layout reads for a same-value theme mutation, magnetic targets and the navigation indicators. The new code skips the redundant sky work, gets magnetic centers from the initial resize notification and toggles the glass directly without rendering the links. In two immediate-scroll runs the longest callback gaps were 1,104 and 579 ms before and 479 and 500 ms after. A scroll position read in the fixture itself took up to 203 ms. The runs do not isolate the contribution of each startup edit.

#### Interaction and release checks

- In both themes I checked cursor placement, 10 px idle dot, 14 px hover dot, pressed state, logo magnet, text-field hiding, footer handoff, return to Home, toggling trail, and theme switches. The trail was nonempty while drawing and cleared to zero after the motion stopped. The nav glass switched above 24 px and returned to the initial state at 24 px. The theme cookie followed both switches.
- At 390, 810, 1,024, 1,280 and 1,920 px there was no horizontal overflow. The active link went from Home to Projects and back. The first two checks simulated coarse pointer queries in JS. The 1,280 px check simulated reduced motion in JS and showed no custom cursor or video. These are desktop simulations, not device tests. Each layout retained one name, 24 cards and eight experience entries. I restored the viewport, closed the test tab and stopped the local server.
- Changed `src/app/globals.css`, `src/components/effects/CosmosBackdrop.tsx`, `src/components/layout/SiteNavigation.tsx`, `src/components/motion/Magnetic.tsx`, `docs/motion-system.md` and this record. Checks passed with `npm run build`, `npm run lint`, `npm run typecheck`, `node --check scripts/qa/verify-home-scroll.mjs`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` (45 tests), `git diff --cached --check` and `git diff main...HEAD --check`. Used the temporary Node fixture `trace30/serve.cjs` and a Chrome test tab. Neither the fixture nor the profiles were added to Git.
- Staged the same 473 tracked entries via `git archive` and ran `vercel deploy . --target preview --force --non-interactive --meta perfCommit=fcffeb5`. Vercel marked the [preview](https://personal-website-mirmcxaou-yuvraj-kashyaps-projects.vercel.app) ready outside production. Anonymous `curl.exe` received 302. Authenticated `vercel.cmd curl` returned 200 for Home in both themes, Mail and the CSS, 308 for Projects, and 206 for three WebM ranges. Both responses had one H1 reading YUVRAJ KASHYAP, eight roles and 24 project cards. Verified both cursor rules in the deployed CSS. No Git push, merge or production deployment. The rollback point on `main` remains `b10b2f9`.

### Chrome at the top of Home, build `7ec45ba`

After finding the two missed reversals in the earlier capture, I measured the idle hero in the authorized Chrome test tab. At zero scroll the light page had 6.9 callbacks/s, at 1.33 CSS px it had 114.8, and back at zero it had 7.2. The effect preceded pointer movement and the 24 px navigation glass threshold. With no change to video, dimensions or content, a 1 px clip at the very top of the hero restored 92 and 109 callbacks/s in two trials separated by a return to 8.3. The same change gave 87 and 96 in dark between control runs at 21 to 36. Rounding the corners, clipping the bottom and changing hero height did not consistently help.

Only devices with a fine pointer get the new rule. It exposes one CSS pixel of the underlying page background, with the original hero size, lens, media and scroll timeline. I saw one visible name in both themes and no conspicuous line at the top. These results show how to reproduce the stall in this Chrome profile. They do not establish which part of Chrome or the computer caused it.

#### Paired local production builds

Same 1,513 by 824 desktop setup as above. Both builds were served by a temporary loopback fixture. Chrome loaded `fcffeb5` then `7ec45ba` for light and the opposite order for dark. The six retained recordings had no page errors, hidden intervals or size changes. In this comparison, each reversal waited for an actual scroll position of at least 1,500 px. Both builds reached all ten destinations per theme. Reversal distances varied. The first event delay runs from the short scroll request until the page received the first scroll event.

| Measurement | Dark before | Dark after | Light before | Light after |
| --- | ---: | ---: | ---: | ---: |
| First scroll event, ms | 146.9 | 28.4 | 340.9 | 25.8 |
| Longest interval at the top before scrolling, ms | 220.7 | 45.9 | 537.6 | 45.8 |
| Fast movement duration, s | 10.82 | 10.62 | 11.08 | 10.06 |
| Fast movement callbacks/s | 42.0 | 44.2 | 34.9 | 84.9 |
| Fast movement gaps over 50 ms | 36 | 32 | 40 | 1 |
| Longest fast interval, ms | 158.3 | 316.4 | 320.9 | 54.3 |
| Gaps over 50 ms at rest after returning to the top | 20 | 5 | 26 | 0 |

The worst dark gap grew during the first short movement. Chrome recorded a 339 ms long animation frame with a late render start and only about 16 ms in attributed scripts. The cause is unresolved. The combined count across the 20 fast movements fell from 76 to 33.

I also repeated the original 330 ms timer on the new build. Both themes reached zero on both reversals, verified from the position events. On those ten fast movements per theme I measured 18 gaps over 50 ms in dark and 23 in light. The longest intervals were 112.5 and 137.3 ms. The eight separate slow passes moved 280 px in 3.5 s each. The longest intervals for Hero, About, Projects and Contact were 37.6, 41.7, 29.2 and 29.2 ms in dark and 50.0, 41.6, 41.6 and 45.8 ms in light. None exceeded 50 ms. Intervals between phases are excluded. These are page animation callbacks under scripted input. They cannot verify physical frame delivery, a real trackpad or zero skipped frames.

#### Remaining startup work and checks

- An immediate 2.35-screen scroll over 2.6 s at window load with layout-read tracing saw a maximum gap of 429 ms before and 662 ms after in dark and 367 ms before and 604 ms after in light. The new runs included 124 and 145 ms in forced layout from the fixture's first position write or read. These samples varied widely. Three further dark runs on this build had gaps of 350 to 371 ms. In the same series, pre-setting both the motion and custom cursor flags before parsing the page lowered two maxima to 254 and 267 ms. This would hide fallback content or the native pointer before the app was ready. I kept the working fallback and the existing cursor lifecycle. Removing the navigation pill's layout transition in a test copy gave mixed results across four section boundaries. That experiment stayed outside the repository too.
- Checked the active link, 24 px glass threshold, visible name, cursor states, trail drawing and clearing, contact handoff and theme switch in both directions. At widths 390, 810, 1,024, 1,280 and 1,920 there was no overflow. There was one H1, 24 cards and eight roles at each width. The first two widths simulated coarse pointer queries in JS, and the 1,280 px JS reduced-motion check had no video. CSS still matched the desktop fine pointer. Physical phones were not tested. Restored the viewport, closed the temporary tab and stopped both test servers.
- Changed `src/app/globals.css`, `docs/motion-system.md` and this record. Ran `npm run build`, `npm run lint`, `npm run typecheck`, `node --check scripts/qa/verify-home-scroll.mjs`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` (45 passed), `git diff --cached --check` and `git diff main...HEAD --check`. Ran temporary Node fixtures `trace31/serve.cjs`, `serveNav.cjs` and `pack.cjs` outside the repository. The pack script checked the scroll events against all 60 movement targets, visibility, viewport, content and CSS before creating the local six-recording bundle. No recording code shipped.
- Exported the same 473 entries with `git archive` and ran `vercel deploy . --target preview --force --non-interactive --meta perfCommit=7ec45ba`. Vercel marked the [preview](https://personal-website-7vjj7f68f-yuvraj-kashyaps-projects.vercel.app) ready outside production. Anonymous `curl.exe` received 302. Authenticated `vercel.cmd curl` returned 200 for both Home themes, Mail and CSS, 308 for Projects and 206 for three video ranges. Verified the deployed hero and cursor CSS, theme markers, one name heading, 24 cards and eight roles. No push, merge or production release. The earlier preview remains available and `main` is still at `b10b2f9`.

The downloadable archive `chrome-scroll-performance-7ec45ba.zip` includes the six settled runs and four immediate startup runs, a combined CSV and a guide. I checked the ten recordings for a stable visible tab, the expected CSS and no recorded page errors, then verified all 12 ZIP entries against the local files.

### Startup layout and hero upload at `65c33d5`

This pass used a separate Chrome tab with the same 1,513 by 824 desktop viewport as the previous test. I served the production builds directly from temporary loopback fixtures, outside the repository. This isolates the app from Vercel's sign-in page. I measured animation callback intervals, short and long layout reads, section positions, poster upload calls and scroll events. These tools cannot measure physical frame delivery or reproduce the inertia of a real trackpad.

#### Which work changed

- The first read of a magnetic link after the Experience measurement took 20 to 44 ms in prior traces. Forcing layout directly after each resize callback moved that cost to the ledger's CSS writes. They made every role inherit the scroll offsets. Three checks after writing them on the ledger took 57.9, 18.2 and 18.2 ms. Publishing them only to the rail took 1.0, 1.5 and 2.8 ms at exactly the same offsets. Navigation also gets section positions from its first resize notification, avoiding a redundant frame on mount.
- I compared direct WebP uploads to copying the full-size poster through a temporary canvas. When the video was held back, a warm offscreen path took under a millisecond in several samples. Immediate scrolling was more expensive. Compared with the original image upload, reading back both 1,920 by 1,080 textures in Chrome showed a maximum channel difference of 2 out of 255. Mean absolute differences across all four channels were 0.112 in dark and 0.089 in light. Rounding can differ, so this is not pixel-identical. No source media or video effect changed. The temporary canvas is only used for uploading an uncached still. Video continues to upload directly.
- Changing the universal cursor selector to explicit targets did not reliably reduce the root style cost. The cursor activation and fallback behavior are unchanged.

#### Twelve immediate starts

Each run started scrolling at window load, moving 2.35 screens in 2.6 s with the pointer entering the hero. The fixture timed layout reads over 0.6 ms and the graphics calls. The old and new builds alternated within pairs with the order reversed in the middle. There were three runs in each theme for each build. All twelve stayed visible with a fixed viewport and no recorded page errors.

| Metric | Previous preview `7ec45ba` | New preview `65c33d5` |
| --- | ---: | ---: |
| Median first poster upload including measured staging calls, ms | 86.8 | 41.2 |
| Median initial magnetic wrapper reads in the resize observer, ms | 46.3 | 1.4 |
| Median longest callback interval per run, ms | 470.9 | 433.2 |
| Mean total time beyond 34 ms per interval, summed per run, ms | 1,099 | 1,002 |
| Total intervals over 50 ms | 68 | 70 |

The two targeted costs fell. The aggregate startup threshold count rose slightly. Recalculation during hydration, graphics startup and early input can still coincide.

#### Original site against this branch

The loopback fixture served the retained production output of `main` at `b10b2f9` and the new build. The order was main dark, new dark, new light and main light. Each run had one visible tab and no viewport change. On main the document grew between load and readiness. Once the fonts and layout settled, both builds had the same page height in each theme. The original heading included multiple copies of the name. Both new themes showed one copy and retained all 24 cards and eight roles.

Each theme had ten fast movements with native smooth scrolling, including two reversals after at least 1,500 px of actual travel. All 40 destinations across the two builds were reached. Reversal distance depends on how far Chrome travels between events. Each slow reading test moved 280 px in 3.5 s at Hero, About, Projects and Contact. Timings count successive callbacks within a phase. There was one full comparison per theme and build.

| Movement | Callbacks/s on main | Callbacks/s on branch | Gaps over 50 ms on main | Gaps over 50 ms on branch | Worst gap in ms on main | Worst gap in ms on branch |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Dark fast | 9.3 | 47.8 | 68 | 17 | 320.9 | 116.6 |
| Dark slow | 20.5 | 80.0 | 52 | 2 | 395.8 | 121.0 |
| Light fast | 8.0 | 42.1 | 64 | 25 | 583.3 | 187.4 |
| Light slow | 21.6 | 80.1 | 56 | 3 | 599.7 | 87.6 |

Across themes the fast windows totaled 25.8 s on main and 20.9 s on the branch. Slow windows totaled 28.8 and 28.1 s. Counts over 50 ms fell by 68% on fast movements and 95% on slow ones. For slow movement the total time in excess of 34 ms per callback interval decreased from 15.60 s to 0.22 s. The biggest individual rate change in dark was at Contact, from 6.5 to 109.2 callbacks/s.

#### Repeatability and limits

I also ran 60 fast movements per build against the previous `7ec45ba` preview, with alternating order and both themes. Every target was reached. In 62.8 s before and 63.9 s after, over-50 ms intervals went from 157 to 153. Callback rates went from 43.7 to 42.1/s. The maximum gap grew from 325 to 488 ms. The 488 ms gap on the way back to the hero coincided with a 472 ms long task that had no clear attribution. In this pair's separate slow tests, over-50 ms gaps went from three to five. The clear gains in the main comparison reflect the full branch. The latest edits specifically address startup costs. These tests do not establish a further settled-scroll improvement over `7ec45ba`, a site-wide speed multiplier or a zero-skip guarantee.

#### Correctness and preview

- In both themes I crossed each navigation threshold from 5 px before to 5 px after. Every active link matched. The animated rail and comet matched the expected scroll percentage at eight stops per theme. The new navigation and CSS range check also passed at widths 390, 899, 900, 1,024, 1,280, 1,440, 1,513 and 1,920. There was one H1 and no horizontal overflow. At widths with the path visible, the traveler's midpoint stayed within 0.1 CSS px of the viewport center. In JS simulations of reduced motion and coarse pointer input, the custom cursor and WebGL lens stayed off. This was desktop Chrome, without a physical phone or screen reader.
- In normal and simulated failure tests the lens followed the poster and then the video. With no 2D offscreen context and separately with a thrown upload exception, Chrome used the direct image path. I restored the viewport, closed my test tab and stopped the two loopback servers.
- Changed `src/components/effects/video-lens.ts`, `src/components/layout/SiteNavigation.tsx`, `src/features/home/ResumeLedger.tsx`, `src/lib/motion/use-scroll-range.ts`, `scripts/qa/verify-home-scroll.mjs`, `docs/motion-system.md` and this document. Ran `npm run build`, `npm run lint`, `npm run typecheck`, `node --test (Get-ChildItem src -Filter *.test.mts -Recurse).FullName` (45 passed), `node --check scripts/qa/verify-home-scroll.mjs`, `git diff --cached --check` and `git diff main...HEAD --check`. I exercised the new browser assertions through the temporary Chrome fixture. I did not run the standalone Playwright launcher.
- Temporary scripts in `trace32` served the builds, measured scroll timings and assembled the local archive. `chrome-65c33d5.zip` includes 28 custom JSON recordings, a 36-row CSV and a guide. I checked every file against its source after compression. No fixture, recording code or private data was added to the deployment.
- Used `git archive` with the same 473 tracked entries and `vercel deploy . --target preview --force --non-interactive --meta perfCommit=65c33d5`. Vercel marked the [preview](https://personal-website-mq3nhc88g-yuvraj-kashyaps-projects.vercel.app) ready outside production. Anonymous `curl.exe` got 302. Authenticated `vercel.cmd curl` got 200 for both themes, Mail and CSS, 308 for Projects and 206 for all three WebM range checks. Both Home responses included one correctly named H1, 24 cards and eight roles. Verified the deployed cursor and hero rules. No Git push, production deployment or merge. The prior preview is still available and `main` remains at `b10b2f9`.

### Experience, Projects and pointer tracking at `923e7b8`

The previous Chrome recordings showed forced layout near the Experience entrance and its first-quarter cutoff. I repeated those changes in isolation, then repeated page movements in a separate Chrome tab. The temporary measurement script and all raw recordings stayed outside the website and repository.

- `src/app/globals.css` keeps the inherited role delay stable. On the first two sets of nine forced measurements the median expense of entering fell from 10.6 to 6.3 ms and settling fell from 6 to 2.8 ms. The same control reached a 56.9 ms entry median later under load. These isolated tests include an intentional layout read and do not establish a speed multiplier for the page.
- `src/features/home/ResumeLedger.tsx` separates the section listener from all eight roles. The gradient moves independently of the text. In 64 synthetic pointer moves per build and theme, the median forced read immediately following each move fell from 2.3 to 0.3 ms in dark and 1.8 to 0.3 ms in light. The measured center of the new gradient stayed within 0.01 CSS px of the requested coordinates on both axes. The pointer handler itself took roughly 2 ms in all four cases.
- `src/lib/motion/entrance-rows.ts` and `src/features/home/ProjectGrid.tsx` limit simultaneous starts using layout positions and the existing scroll completion points. At 1,513 by 824 the candidate launched entrances for three of eight roles and six of 24 cards, with all other items past the visible area at the respective cutoffs. The role delay sequence and card timings stayed intact. I discarded a test that postponed the phase changes until an animation callback. It reduced forced reads but did not consistently improve frame times and could show stale content on resize.
- An intermediate test of 40 fast movements per build had 149 gaps over 50 ms on `65c33d5` and 162 on the candidate. Two of the latter were 875 and 837 ms. Chrome reported about 835 and 830 ms respectively before rendering started, with no overlapping long task identified at those times. A later Windows sample showed 339 MiB available on a 16 GiB system and 431 page reads per second. That sample alone cannot explain either pause. I left the system and other tabs alone.

#### Fresh comparison in the same Chrome profile

The tab stayed visible at 1,513 by 824. I ran a plain page, main dark, new dark, new light, main light and the plain page again. The control contains a repeating background and the same recorder. No application code runs there. The site files were local production builds. This comparison measures these builds on this machine, using scripted movement. It excludes Vercel network timing and physical trackpad input. I left browser extensions unchanged. These are animation callback gaps, not measured monitor frame drops.

| Build and movement | Active seconds | Callbacks/s | Gaps over 50 ms | Largest gap in ms |
| --- | ---: | ---: | ---: | ---: |
| Plain page, fast | 19.88 | 217.0 | 6 | 395.8 |
| Main, fast | 24.90 | 8.6 | 138 | 509.0 |
| New, fast | 20.59 | 47.7 | 38 | 79.2 |
| Plain page, slow | 28.03 | 233.2 | 1 | 133.4 |
| Main, slow | 28.57 | 23.3 | 121 | 375.0 |
| New, slow | 28.08 | 78.4 | 6 | 112.6 |

Each pair completed 20 fast movements, including four interruptions after crossing 1,500 px. All reached the requested point to within one CSS pixel. The destination used the measured height at the ready marker. In main dark the page continued growing, so its full descent targeted 8,292 px compared with 8,740 px on the branch. Light targeted 8,691 px on both. Slow passes covered 280 px in 3.5 seconds at each of four sections in each theme. Gaps between phases are excluded. The second plain page run had a 395.8 ms gap, so even an empty website did not guarantee uninterrupted callbacks. The branch substantially improved this comparison with main. The results do not demonstrate zero frame loss or a hundredfold improvement in overall speed.

#### Final comparison with the previous preview

I ran another 40 fast movements per build in the order new dark, previous dark, previous light, new light, then reversed the build order within each theme. Both versions reached all 40 targets in about 42.4 s. The total forced style and layout time attributed to scripts in long animation frames fell from 789 to 285 ms. This metric only covers the scripts that the browser reports. It excludes many rendering costs. Long tasks beginning within the same movements totaled 5,754 ms before and 8,528 ms after.

Three of the four pairs had fewer gaps above 50 ms, but the first dark run was worse. In total there were 127 such gaps on `65c33d5` and 131 on `923e7b8`. Callback rate went from 34.6 to 33.2/s. The longest interval went from 229 to 208 ms. The new edits reduce invisible work and make the spotlight cheaper. They do not show a consistent additional improvement in fast scrolling over the preceding preview.

#### Verification and release

- In Chrome the same page resized through 390 by 844, 810 by 1,024, 1,024 by 768, 1,280 by 800 and 1,920 by 1,080 in each theme. The number of cards with the stagger was 2, 4, 4, 6 and 6 respectively. No skipped role or card was inside its cutoff plus the allowance. All ten layouts had one H1, eight roles, 24 projects, no horizontal overflow, readable content on return and working re-entry.
- I searched for the last project, cleared it, tried a query with no results, restored the grid, then repeated the single result with an 80 ms reversal before its neighbors finished exiting. Both themes correctly rearmed the surviving card as the first card. On clearing, all 24 cards were present and fully opaque after the threshold. A separate desktop check found no failures across 18 navigation and rail positions per theme. With the JavaScript reduced-motion media query simulated, there was no video in either theme. Actual mobile hardware and a system-level motion preference change were not tested. In a final 64-point spotlight check per theme the maximum coordinate error stayed at 0.01 CSS px and the median forced read was 0.2 ms.
- `npm run build`, `npm run lint`, `npm run typecheck`, `node --check scripts/qa/verify-home-scroll.mjs`, `node --test` across all 45 source tests and `git diff --check` passed. I extended the scroll QA script with row eligibility, filter and re-entry checks. I checked its syntax and exercised the behavior through the Chrome fixture. I did not run the standalone Playwright launcher. I restored the viewport, closed the separate test tab and stopped the loopback server.
- `chrome-923e7b8.zip` contains 14 custom JSON recordings, two CSV files and a guide. I verified every ZIP entry against the original file. These files cannot be imported into the Chrome DevTools Performance panel. No recorder ships in the build.
- `git archive` included only the tracked app, build configuration and assets. The only new path compared with the previous release archive was the entrance helper. `vercel deploy --target preview` created [the protected preview](https://personal-website-9xd9mwtj8-yuvraj-kashyaps-projects.vercel.app). Vercel reported READY and non-production. The anonymous request redirected for sign-in. Authenticated `vercel curl` returned 200 for both themes with one name, 24 cards and eight roles, 200 for mail and styles, 308 for the old Projects route and 206 for all three WebM ranges. The live CSS includes the spotlight and row rules. No Git push, merge or production promotion.

### About text during fast scrolling at `453e669`

I used a separate test tab in the same Chrome profile, with production builds served by the temporary loopback fixture. The recorder ran only inside that temporary fixture. The first diagnostic excluded different graphics passes in turn. During the overlap with the hero, cropping the sky lens to the visible area showed little change in animation callbacks. Restricting the underlying sky could leave a missing strip during a fast compositor scroll. No sky or hero changes from that experiment shipped.

In a separate diagnostic a mutation observer counted the About text changes during ten full-page movements per theme. At 1,513 by 824 it recorded 12,366 changes in dark and 12,323 in light on `923e7b8`. Of those, 7,170 and 7,675 respectively were more than 128 CSS px outside the viewport. The paragraph has 71 words and the spring can lag behind a large scroll.

#### Isolated return test

Each theme ran five rounds of four rapid jumps across the paragraph and out of view. The same positions and holds applied to both builds. These attribute counts include changes on the word wrappers and their four painted layers.

| About changes | Dark, previous | Dark, new | Light, previous | Light, new |
| --- | ---: | ---: | ---: | ---: |
| Total | 20,398 | 4,523 | 20,193 | 4,588 |
| Beyond the margin | 16,370 | 0 | 16,199 | 0 |
| Largest callback batch | 146 | 133 | 147 | 131 |

The first implementation caught up during the scroll handler. The largest traced layout read during the five returns from below was 11 ms in dark and 10 ms in light. Running the catch-up after the remaining scroll listeners, before paint, cut those maxima to 2 and 1 ms respectively. The higher 95th percentile size of a mutation batch on return is why I also checked the full scroll times. Hidden work disappearing does not imply a proportional change in rendering speed.

#### Full-page measurements

Both comparisons used a 1,513 by 824 CSS px viewport with no tab visibility or dimension changes. Each build ran two cycles of five fast moves in each theme, including a deliberate reversal after crossing 1,500 px. The slower passes moved 280 px over 3.5 seconds at Hero, About, Projects and Contact. I counted only intervals between successive animation timestamps within a movement. These are scripted movement tests, with no measurements of physical wheel input or frames displayed by a monitor.

| Pair and movement | Elapsed s before / after | Callbacks/s before / after | Gaps above 50 ms before / after | Maximum ms before / after |
| --- | ---: | ---: | ---: | ---: |
| Previous preview, fast | 21.25 / 20.95 | 31.7 / 34.8 | 76 / 67 | 133.5 / 138.8 |
| Previous preview, slow | 28.10 / 28.12 | 65.3 / 66.4 | 4 / 3 | 78.9 / 62.6 |
| Main, fast | 25.55 / 20.86 | 7.9 / 34.3 | 135 / 68 | 483.5 / 125.1 |
| Main, slow | 28.64 / 28.08 | 21.2 / 67.0 | 112 / 4 | 408.2 / 122.3 |

Order in each group was baseline dark, new dark, new light, baseline light. All 80 fast movements reached their requested position within one CSS pixel. The fixture set the target after fonts and a settling period. Main dark continued growing after that, so its descent target was 8,292 px compared with 8,740 on the branch. The previous preview matched the new targets in both themes. Each group used one run per build per theme. The previous preview comparison improved the counts modestly with a slightly worse maximum fast gap. Normal variability, the remaining stalls and the plain-page results in the preceding section rule out claiming flawless performance or a reliable site-wide multiplier.

#### Visual checks, release and files

- `src/components/motion/ScrollReadText.tsx` and `src/app/globals.css` keep the previous sweep timing, color, blur layers, spring and reduced-motion copy. At 390 by 844 and 1,513 by 824 in both themes I sampled 21 positions per run. The opacity of all four layers was within 0.00001 of the original formula at each measured word displacement, and the focus order was monotone. These are computed styles, not a pixel comparison.
- At widths 390, 810, 1,024, 1,280 and 1,920 in each theme, the beginning was sharp, the middle glowing and the end dim at mid-sweep. After four seconds offscreen, the fixture returned with the spring target unchanged and checked after two animation callbacks. All 71 base copies were sharp in each layout. There was no horizontal overflow, with one H1, 24 cards and eight roles. With the application scripts blocked after the fixture started, all 71 base copies were readable. Simulating the JavaScript reduced-motion query kept plain paragraphs, no word layers, no video and the correct accessible name. Physical phones and OS-level reduced motion remain unverified in this pass.
- The production build, lint, type checking and all 45 Node tests passed. The added midpoint and settled-return checks in `scripts/qa/verify-home-scroll.mjs` passed syntax and ESLint checks. I ran the corresponding browser checks in the Chrome fixture. I did not run the standalone Playwright launcher. The ZIP `chrome-453e669.zip` contains eight scroll runs recorded without the mutation observer, three CSV files and a guide. I verified all 12 entries against the local originals. The JSON files are custom recordings and cannot be loaded as full DevTools traces.
- Commands included `npm run build`, `npm run lint`, `npm run typecheck`, `node --test` with the source test files, `node --check scripts/qa/verify-home-scroll.mjs`, `git diff --check`, `git archive`, `vercel deploy --target preview` and `vercel curl`. The [preview](https://personal-website-3nhj9ahau-yuvraj-kashyaps-projects.vercel.app) used the same 474 archive paths as the prior build. Vercel reported READY outside production. Sign-in protection returned 302 anonymously. Authorized requests returned 200 on both themes and mail, 308 for the legacy Projects route, 206 for all three WebM ranges and 200 for CSS containing the new word states. Both themes returned one name, all projects and all roles. I reset the viewport, closed the recording tab and stopped the loopback server. No Git push, merge or production promotion.

### Compact header stalls and reveal timing at `1540116` and `c78ddf1`

#### Which change made the difference

I recorded the original site and the branch in a separate Chrome tab. With the temporary viewport override removed, Chrome reported **1,009 by 576 CSS px at 1.5×** on navigation. The compact controls were visible. The same test with a 1,513 by 824 override at approximately 1× uses the wide navigation. These are two different layouts. The results cannot isolate pixel density alone.

The intermediate build already had the new reveal transforms. At the smaller size it still spent 250 to 300 ms on repeated tasks through dark Projects. Many of those pauses had no attributed script in the Long Animation Frames API. Hiding the sky, video, canvases, project grid or chapter text individually, or temporarily pausing application animation callbacks, left it at about seven callbacks per second. Hiding the navigation in the test fixture restored 62. Removing its background blur did not help.

I then changed just the gradient behind the compact controls. The following trials used the same document and scroll region, returning to the original rule between variants. The controls and artwork remain in the release.

| Chrome diagnostic | Animation callbacks/s | Maximum interval, ms |
| --- | ---: | ---: |
| Dark Projects, original full-width rectangle on three passes | 7 to 8 | 283 to 307 |
| Same, anchored to the navigation with absolute positioning | 8 | 267 to 271 |
| Same, one pixel off the bottom | 8 | 263 |
| Same, 1 px rounded clip | 68 | 25 |
| Light Hero, original on three passes | 4 to 5 | 434 to 546 |
| Same, 1 px rounded clip on two passes | 43 to 52 | 42 to 46 |

The rounded clip on `.site-navigation::before` keeps the same position, height, stops, colors, pointer behavior and fade. The results reproduce the trigger without identifying a browser-internal cause. I also found that a nominal 1,279 px window could have a width of 1,279.33 px. The old 1,279 px maximum dropped the gradient before the menu switched. `c78ddf1` applies it at all widths below 1,280 px.

#### Reveal checks

I changed the eased translations to complete transforms that Motion can run with the browser's Web Animations API. The first trial left identity transforms on settled elements. The final variants explicitly release those transforms at the end. Existing spring-driven positions and scales, timing, reduced motion, the poster and the lettering remain intact.

In a separate repeated interruption test at 1,513 by 824, attribute changes on the selected hero, chapter and Contact wrappers fell from 1,190 to 125 in dark and 1,243 to 131 in light compared with `453e669`. The probe saw the native 720 and 750 ms text transforms. All 200 endpoint samples per theme matched on opacity, vertical position, scale and filter. All 110 visible resting samples per theme had no transform left. These are style comparisons, not pixel comparisons. Compared with the previous preview, before the compact header edit, the fast callback rate was 36.2 then 37.7/s and the slow rate was 67.2 then 69.0/s. The wrapper savings alone had a small effect on whole-page timing.

#### Whole-page recordings

The temporary fixture served local production build files, using one authorized Chrome tab. The protected preview was verified separately. Each run includes ten fast movements with two deliberate reversals after reaching 1,500 px and four 3.5 s passes covering 280 px each at Hero, About, Projects and Contact. Rates count successive animation callback intervals within the same movement. Gaps exclude time between movements. Browser and machine activity varied during testing, including a preview upload during the desktop group.

The first high-density comparison used the header change at `1540116`. The final two groups used `c78ddf1`. The order for the first group and the desktop group was original dark, branch dark, branch light, original light. For the final high-density group I reversed the order within each theme.

| Comparison and motion | Elapsed s, main / branch | Callbacks/s, main / branch | Gaps over 50 ms, main / branch | Maximum ms, main / branch |
| --- | ---: | ---: | ---: | ---: |
| First 1.5×, fast | 25.46 / 21.16 | 8.0 / 36.8 | 130 / 60 | 566.1 / 133.4 |
| First 1.5×, slow | 28.65 / 28.07 | 17.2 / 70.9 | 131 / 1 | 516.4 / 92.0 |
| Desktop 1×, fast | 26.87 / 21.27 | 7.9 / 34.5 | 146 / 59 | 529.0 / 150.0 |
| Desktop 1×, slow | 28.69 / 28.09 | 20.8 / 66.6 | 110 / 6 | 391.4 / 116.5 |
| Final 1.5×, fast | 24.94 / 20.68 | 8.0 / 38.7 | 131 / 51 | 608.2 / 128.4 |
| Final 1.5×, slow | 28.74 / 28.06 | 17.8 / 70.8 | 136 / 3 | 448.6 / 66.7 |

All 120 fast movements reached the requested position within one CSS pixel. Main dark grew after the target was set in the desktop and first high-density runs. It traveled 448 px less in those full descents. The final high-density group matched both targets. Reversal distances varied with the first observed position at or above 1,500 px. In that final high-density group, gaps above 200 ms fell from 74 to zero. The 95th percentile gap during fast motion was still 54.1 ms, down from 379.2 ms. Long tasks beginning during the measured movements totaled 47,498 ms before and 638 ms after. The elapsed time in those tasks is a separate metric from callback frequency.

#### Automated wheel input

I then used the browser's scroll action in the same separate Chrome tab at 1,009 by 576. It generated wheel events that the browser reported as trusted. Both versions reached the same 58 positions including the bottom in each theme and a return to the top. The smaller steps sent nine movements of 57.6 px in each direction. The large inputs used 11 movements from one to eight screens. Each sample starts at the first wheel event and ends at the last scroll event. Input cadence and elapsed time varied with browser responsiveness. These measurements include automation overhead.

| Wheel steps, theme | Median wheel to scroll listener, ms, main / branch | Longest callback gap, ms, main / branch | Gaps over 200 ms, main / branch |
| --- | ---: | ---: | ---: |
| Large, dark | 233.4 / 70.9 | 487.3 / 213.0 | 19 / 2 |
| Large, light | 81.8 / 24.9 | 625.0 / 212.3 | 7 / 1 |
| Small, dark | 62.0 / 30.8 | 654.1 / 145.9 | 10 / 0 |
| Small, light | 30.9 / 10.8 | 544.5 / 158.2 | 34 / 0 |

The longest gaps are still visible risks. These are page measurements. A physical trackpad, the monitor's actual frame presentation and a full DevTools trace were unavailable. The results do not establish zero skipped frames or a 100× overall gain.

The dark hero showed one name in the test tab. At this particularly short window height the existing Scroll cue overlaps the first AI link. I confirmed the overlapping bounding boxes on main and kept that layout unchanged in this performance pass. A separate layout pass could reposition the cue at short heights.

#### Validation and preview

- At 390, 810, 1,024, 1,279, 1,280 and 1,920 CSS px in both themes, the compact gradient was present only with the compact controls and covered the viewport when scrolled. It stayed transparent to pointer events. All 12 layouts were free of horizontal overflow with one heading, eight roles and 24 projects. The two wider layouts showed five navigation links. Repeated phone and native-size reversals left the hero, portrait, credentials, project title and contact lines fully visible with no transform at rest. The compact menu opened with five links and closed, updating `aria-expanded`. Simulating the reduced-motion JavaScript query left the text visible and removed the video in both themes. This pass did not include a physical phone or OS-level setting change.
- I updated `src/lib/motion/presets.ts`, `src/features/home/ContactSection.tsx`, `src/app/globals.css`, `scripts/qa/verify-home-scroll.mjs`, `docs/motion-system.md` and this file. The scroll script adds assertions after abrupt returns to the hero and Contact, and verifies that the gradient is clipped, non-interactive and full width. I ran the equivalent checks in the Chrome fixture. I did not launch the standalone Playwright browsers.
- `npm run build`, `npm run lint`, `npm run typecheck`, `node --test` across all 45 source tests, `node --check scripts/qa/verify-home-scroll.mjs` and `git diff --check` passed. I checked the 474 paths from `git archive` against the previous release and used `vercel deploy --target preview` for [the protected preview](https://personal-website-qrtipcdn4-yuvraj-kashyaps-projects.vercel.app). Vercel reported READY outside production. Anonymous requests redirected to sign-in. Authenticated `vercel curl` returned 200 for both themes, the CSS and mail, 206 for all three WebM ranges and 308 for the legacy Projects route. Both Home responses contained one name, eight entries, 24 cards and the updated transform styles. I verified the final breakpoint and clip on the live navigation pseudo-element rule. No Git push, merge or production promotion.
- `chrome-c78ddf1.zip` contains 12 smooth scroll recordings, two gradient diagnostics, eight wheel recordings, five CSV tables, a guide and a standalone HTML viewer. I checked all 84 combinations of movement, theme and test group, changed the filters in the in-app browser and verified all 29 ZIP entries against their originals. These are custom JSON recordings. No recording code ships on Vercel. I reset the viewport override, closed only the test tabs and stopped both temporary loopback servers.

### Chrome pointer work and wheel comparisons at `bc24b2f`

I recorded both production builds in one separate Chrome tab at its normal 1,009 × 576 CSS px and 1.5× scale. The temporary server and timing script ran outside the repository. The deployment contains no recording code. The original `main` is `b10b2f9` and the preceding preview is `c78ddf1`.

#### Wheel and pointer diagnostics

- Eleven large wheel steps on a plain page of matching height produced a longest callback gap of 16.8 ms. On the preceding preview the peak was 200.7 ms, and the rendered page with its application scripts blocked still had a 124.8 ms peak. Changing the amount of visible artwork and the scroll animations changed the results. No one control explained all of the remaining pauses.
- I moved the wheel and scroll timestamps ahead of the recorder's own position read. Some input events arrived at the page long after their Chrome timestamps. The median for the large inputs on the new preview ranged from 170 to 174 ms from event timestamp to wheel listener. Automated input spacing varies with load. This does not measure a physical mouse or trackpad.
- A diagnostic run caught synchronous card and role bounds reads taking up to 17.2 and 22.6 ms under the stationary pointer. The new version holds the entry point in document coordinates and uses the latest viewport position for tilt. Motion reads the bounds before writing styles. A moving gradient preserves the same 340 px circle and 60% falloff. The role spotlight samples its last position independently.
- I sent eight bursts of 64 synthetic moves to each effect in each theme. Each effect went from 512 bounds reads to eight, with no synchronous bounds reads in the two move handlers. The spotlight went from 512 style changes to eight. The project glare stayed at eight. Across those bursts the pointer dispatch time for the card was 59.9 → 39.6 ms in dark and 79.8 → 42.7 ms in light. The role body took 158.8 → 62.5 ms and 188.6 → 51.8 ms respectively. These are synthetic event timings for a stress case.
- Synthetic pointer entry needs document coordinates to reproduce native events after scrolling. I confirmed this separately with Chrome mouse input. A 40 px scroll immediately upon entry produced the same circle origin (27.9988%, 36.1344%), image transform and glare opacity on both dark builds. Both themes settled to the expected tilt and reverted to a closed circle after a quick pass. The largest measured glare center difference was below 0.05% of the box size using rounded dimensions.
- Five additional wheel runs tested skipping offscreen content or isolating card painting. None offered a consistent improvement across large movements. The clip, sky, navigation, text and layer experiments stayed in the temporary fixture. A 609 ms gap with an extra layer and an 838 ms gap on the next unmodified control both included long delays before rendering. These were separate from the final matched series.

I repeated 11 large and 18 small wheel inputs per theme on each preview. All 116 inputs produced corresponding scroll events and all eight runs returned to the top.

| Input | Median time from wheel listener to scroll listener, ms, preceding / new | Longest callback gap, ms, preceding / new |
| --- | ---: | ---: |
| Large, dark | 34.7 / 28.1 | 220.8 / 153.9 |
| Large, light | 26.7 / 43.9 | 159.1 / 137.6 |
| Small, dark | 22.1 / 5.0 | 116.8 / 158.3 |
| Small, light | 9.1 / 6.0 | 162.4 / 137.3 |

The wheel results were mixed. The change removes avoidable synchronous work while pointing at a project or role. It did not consistently improve whole-page wheel timing relative to the preceding preview.

#### Original build and preview on the same machine

The final matched sequence ran preview dark, original dark, original light and preview light. Each received ten browser smooth movements and four slower 280 px passes at about 80 px/s. All 40 fast movements reached their requested positions within one CSS pixel. The original's page height grew by 448 px after computing the two initial destinations, so its descent targets were shorter. The tab stayed visible at the same size and reported no page errors.

| Movement across both themes | Callbacks/s, original / preview | Gaps >50 ms | Gaps >100 ms | Gaps >200 ms | Peak interval, ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fast and reversals | 7.4 / 41.9 | 139 / 40 | 100 / 9 | 52 / 2 | 783.3 / 249.3 |
| Slow | 16.7 / 72.7 | 141 / 11 | 89 / 0 | 39 / 0 | 437.5 / 91.7 |

Each rate divides all intervals within the named movements by their combined duration. The two remaining gaps over 200 ms on the preview happened during the second dark reversal and the first short light scroll. The dark slow run peaked at 37.3 ms. All 11 gaps over 50 ms on the slow preview occurred in light mode. Chrome animation callback timing cannot establish the actual frame rate on the monitor.

Windows reported only 6 MiB of available memory in one sample during the original light run. System paging peaked above 3,700 page reads/s on that run. The preview light run had at least 631 MiB available in the samples. The 221 ms dark reversal on the preview coincided with a sample of 662 MiB available and 39 page reads/s. These machine-wide measures capture different system loads and cannot assign a pause to any one process. The measurements do not establish a universal speed multiplier, a 100× overall improvement or zero frame skips.

#### Validation and release

- Changed `src/features/home/ProjectGrid.tsx`, `src/features/home/project-preview-motion.ts`, `src/features/home/ResumeLedger.tsx`, `src/app/globals.css`, `scripts/qa/verify-home-scroll.mjs`, `docs/motion-system.md` and this record. The desktop regression case covers pointer entry during scroll and resetting the reveal on leave.
- `npm run build`, `npm run lint`, `npm run typecheck`, `node --test` across all 45 source tests, `node --check scripts/qa/verify-home-scroll.mjs` and `git diff --check` passed. I ran the pointer scenarios through the approved Chrome tab. I did not run the standalone Playwright suite, a physical trackpad or a full DevTools trace.
- I used `git archive` and compared the 474 entries to the previous preview. `vercel deploy . --target preview --force --non-interactive --meta perfCommit=bc24b2f` created [the protected preview](https://personal-website-1k20k88si-yuvraj-kashyaps-projects.vercel.app). Vercel reported ready with no production target. Authenticated `vercel curl` returned 200 for both themes, one heading containing the name once, 24 cards, eight roles and the new gradient CSS. Mail returned 200, Projects 308 and all three WebM range requests 206. Anonymous access redirected with 302. I did not push, merge or promote.
- The local archive `chrome-bc24b2f.zip` includes 22 Chrome measurements, five CSVs, the guide and the interactive viewer. I verified all 29 archived files against their originals, exercised all 28 combinations of theme and movement, and checked the viewer controls in the in-app browser. I closed the separate test tabs and stopped the temporary servers.

### Planet buffers and compact navigation at `6dfcdf7` and `f796b9a`

#### Selected changes

- `src/components/effects/bake-client.ts` shares the read-only pixel offset, texture row, longitude and rim tables when two completed bakes have identical world, size and radius. Each theme keeps its own color map, output pixels and lighting. This reuses the existing cache. The worker receives private copies as before.
- The five production world sizes and both themes retained 18,948,160 bytes in distinct planet buffers before sharing and 14,257,600 afterward. That saves 4,690,560 bytes (4.47 MiB, 24.75%) when both themes are cached. This counts the buffers for these five worlds alone. It does not measure total browser memory, initial work or peak allocation.
- `src/components/effects/celestial-scene.test.mts` checks each palette against an independent bake, identity of the four shared arrays, isolation when the size, radius or world changes, main-thread fallback, and a synchronous result arriving during an asynchronous request. A separate worker simulation compared 4,112,000 RGBA pixels across both palettes and five turns per world. In Chrome at 1,009 × 550, each starting palette switched twice. All five canvases returned to their original solid pixel counts and mean RGB values. The heading stayed singular.
- `src/components/layout/SiteNavigation.tsx` mounts the two shared indicators only with the visible desktop navigation once hydrated. Links, active section state and menu controls remain intact. At 1,009 px Chrome measured the hidden active pill 54 times in each complete scroll run of `bc24b2f` and zero times after the change. One initial measurement during hydration was outside the movement window. The hidden bounds reads themselves took about 1 ms per run, insufficient to explain the long stalls.
- I updated `docs/motion-system.md` and `scripts/qa/verify-home-scroll.mjs`. The regression checks cover continuous clipping and the identical curve for the dashed and illuminated paths, plus the desktop indicator when the links are visible. I tested widths 390, 810, 899, 900, 1,024, 1,279, 1,280, 1,440 and 1,920 CSS px in both themes. The active link followed Experience at every width. The path appeared at 900 and the active highlight at 1,280. The heading appeared once with no horizontal overflow in all 18 checks. The simulated reduced-motion path had no traveler or illuminated segments. With native scroll timelines disabled for the fixture, the horizontal error at three sampled positions was at most 0.02 CSS px, and the traveler and light edge both met the center vertically.

#### Experiments left out

- Hiding the complete path improved a short trial. Keeping it visible while replacing the 26 dashed sections with two yielded 49.4 callbacks/s vs 49.3 in the comparison and 42 gaps over 50 ms vs 34. Grouping the illuminated strips as well yielded 50.4 vs 49.9 and 47 such gaps vs 40. The larger groups also changed the glow around some joins in an isolated SVG raster test. I restored the original SVG and CSS. No animation, line, artwork or navigation control was removed.
- Later passes isolating the sky and grouping the About text stayed around 50–51 callbacks/s against a 50 baseline. I excluded these changes too. A resize interrupted a temporary test that replaced SVG nodes directly, and a separate temporary script ran into an absent clip rectangle. Both trials were discarded and rerun with a corrected fixture. The final build passed the resize checks without modifying live SVG markup.

#### Repeats against the preceding preview

I ran both `bc24b2f` and `f796b9a` twice per theme in the separate Chrome tab at 1,009 × 550 CSS px and 1.5× display scaling. All 80 fast movements reached their destinations within one CSS px. Each run also covered the hero, About, Projects and Contact slowly. A pilot loaded dark mode with a light label. I excluded it and recorded the intended light pass.

| Movement across both themes | Callbacks/s, preceding / new | Gaps >50 ms | Gaps >200 ms | Peak interval, ms |
| --- | ---: | ---: | ---: | ---: |
| Fast and reversals | 71.3 / 62.9 | 20 / 37 | 0 / 0 | 99.9 / 91.6 |
| Slow | 100.4 / 97.3 | 5 / 6 | 1 / 0 | 341.7 / 112.5 |

The new build had lower average callback rates and fewer extreme pauses in this sample. Both builds went from around 50 callbacks/s to over 100 in the repeated fast dark runs. In the first set across both themes the rates were 50.0 / 50.8 fast and 86.6 / 80.1 slow. The change eliminates 216 hidden measurements across four runs and saves memory after theme switches. I could not establish a whole-page speedup over [the preceding preview](https://personal-website-1k20k88si-yuvraj-kashyaps-projects.vercel.app).

#### Original build and latest preview

I served the production builds with a temporary local page recorder in the approved Chrome tab. I excluded an interrupted comparison when the window changed size, then repeated the four runs at the original dimensions and scale. The order was preview dark, original dark, original light and preview light. Each run used two cycles of five fast movements including early reversals and four slower passages of 280 px at 80 px/s. The rate counts the intervals within each movement divided by their combined duration. Browser callbacks measure the page's opportunity to animate. They cannot establish the number of frames actually presented by the monitor.

| Movement across both themes | Callbacks/s, original / preview | Gaps >50 ms | Gaps >100 ms | Gaps >200 ms | Peak interval, ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fast and reversals | 6.7 / 49.8 | 127 / 37 | 91 / 4 | 46 / 0 | 587.5 / 154.1 |
| Slow | 18.9 / 80.2 | 125 / 7 | 90 / 2 | 32 / 2 | 495.8 / 570.8 |

All 40 fast movements reached their requested positions within one CSS px, with no tab visibility changes, resizes or page errors. The original measured 448 px less scroll range when it selected its descent targets in each theme. Including intervals between movements and during settling after load, the original had 124 gaps over 200 ms and the preview had two. The table excludes those boundaries for both builds.

Both preview gaps over 200 ms occurred during the slow light hero pass. The intervals were 354.2 and 570.8 ms. The corresponding long animation frames reported no blocking time and at most 7.6 ms in an individual script. Windows reported only 4 MiB available and 6,106 page reads/s just before the hero pass, with 172 and 205 MiB available in the next two samples. This is machine-wide context. It does not establish the cause of either pause. In the dark preview all three fast gaps over 100 ms occurred during reversals. Chrome attributed 104.6 ms of script time to the existing PostHog bundle in one nearby frame and 23.1 ms of forced layout to its listener in another. The test recorder's own scroll-position read also forced layout in one frame. I preserved the site's analytics behavior.

I kept two follow-up light runs separate from the comparison. The hero peaks were 83.3 and 54.1 ms, each with two intervals over 50 ms. Fast scrolling peaked at 158.3 and 125.0 ms. Neither repeat had a gap over 200 ms during the measured movements. This does not establish a 100× overall speedup or guarantee zero skipped frames.

#### Checks, files and preview

- The file list for this pass is `src/components/effects/bake-client.ts`, `src/components/effects/celestial-scene.test.mts`, `src/components/layout/SiteNavigation.tsx`, `scripts/qa/verify-home-scroll.mjs`, `docs/motion-system.md` and this record.
- `npm run build`, `npm run lint`, `npm run typecheck`, `node --test` across all 48 source tests, `node --check scripts/qa/verify-home-scroll.mjs` and `git diff --check` passed. I exercised the browser cases through Chrome. I did not launch the separate Playwright suite, test a physical trackpad or capture a full DevTools trace.
- I used `git archive`, `vercel deploy` with the preview target and `vercel curl`. Vercel reported [the f796b9a preview](https://personal-website-gnb8egbr6-yuvraj-kashyaps-projects.vercel.app) ready with no production target. The protected preview returned 302 anonymously. Authorized checks returned 200 in both themes with one name in the heading, 24 projects and eight roles, 200 for Mail and both CSS files, 308 for Projects and 206 for each of the three WebM ranges. No Git push, merge or production deployment occurred.
- The local archive `chrome-f796b9a-with-repeats.zip` contains 22 Chrome recordings, six CSVs, a guide and an interactive viewer. I verified all 30 entries by SHA-256 after compression, checked all 28 combinations of theme and movement and used the light hero controls in the in-app browser. I closed the temporary Chrome and viewer tabs, reset responsive overrides and stopped the test servers.

### Phone rendering and two trials of bidirectional entrances

Yuvraj asked to preserve phone appearance exactly, keep desktop visual changes negligible and reject any new replay behavior that worsens performance. The branch retains the earlier entrance logic for headings, project cards and roles. The experimental local branch `perf/viewport-replay-trial` saves the second attempt and its tests, including a subsequent phone header adjustment. It is separate from the preview.

#### Replay measurements

Each fresh page recorded eight timed passes, up and down past the Experience heading, fourth role, Projects heading and ninth card. The local instrumented production builds used both themes and alternating order. All 16 runs stayed visible at a constant viewport size with no page errors. Pooled callback intervals exclude setup, settling and transitions between movements. The samples describe opportunities to draw in the page. They cannot count displayed frames.

| Test and total runs | Callbacks/s before → trial | p95 interval in ms | Gaps over 50 ms | Gaps over 200 ms |
| --- | ---: | ---: | ---: | ---: |
| Chrome 1009 × 576 at 1.5×, four runs, first trial | 72.4 → 54.6 | 29.1 → 41.5 | 17 → 63 | 0 → 6 |
| In-app desktop 1440 × 900, eight runs, revised trial | 68.0 → 57.8 | 29.2 → 37.3 | 56 → 86 | 4 → 3 |
| In-app simulated phone 390 × 844, four runs, revised trial | 84.7 → 28.7 | 25.1 → 112.6 | 67 → 224 | 9 → 13 |

The control for each trial was `f796b9a`. The revised version observed stationary boxes within 12 px of the viewport, canceled offscreen starts, deferred skill animations until the wipe and caught up on jumps. In a dark desktop run, the two directions triggered 35 and 35 letter flips, four and four role wipes, eight and eight Projects title letters, and 12 and nine card deals. This confirmed the desired replays. Both versions increased typical and high-percentile intervals. The desktop control also had the single worst interval at 1970.6 ms. Windows was paging heavily. The phone experiment included restored artwork and a square unclipped header, so the phone loss cannot be assigned solely to the animations. An interrupted header test was excluded. The local `chrome-replays-38.zip` has 16 raw recordings, two CSVs and a guide. All 19 entries passed SHA-256 verification.

#### Checks for the retained changes

The phone comparison against `main` covered 13 geometry checks, media selection, name glow filters and timing, and camera position, scale and opacity at three scroll offsets in both themes at 390 × 844 and reduced motion at 360 × 800 in dark mode. The geometry matched. A separate drawing comparison matched 476,204 well drawing commands and 10,408 visible globe commands. Browser screenshots were not byte-identical. These checks cannot establish pixel identity on physical phones.

The final build at `6f4ada9` showed one name, 24 cards, eight roles and no horizontal overflow or page exceptions at 390 × 844 in both themes, 360 × 800 with reduced motion, 844 × 390 with coarse input, and 1440 × 900 with fine input. The two 390 px journeys returned to a fully opaque last card. The phone header extended by 1 px on both sides without widening the document. The original paired drop shadows and 4.8 s crossfade were active in portrait and landscape, with no animation under reduced motion. The dark mobile video source was still pending on one early sample and was present on repeat. Desktop retained its own scroll timeline.

#### Timings for the retained build

I compared `6f4ada9` against `f796b9a` using the same two-direction section test as above, then compared the original site against `6f4ada9` across the full page. Each line includes both themes, four runs and a stable viewport. The full-page sequence included two cycles of five fast movements with early reversals, then the hero, About, Projects and globe at 80 px/s. These were in-app browser runs at 1× display scale. Keep them separate from the earlier 1.5× Chrome results.

| Control and test | Callbacks/s before → retained | p95 interval in ms | Gaps over 50 ms | Gaps over 200 ms | Peak interval in ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous preview, both directions, 1440 × 900 | 67.8 → 68.5 | 29.0 → 25.2 | 6 → 1 | 0 → 0 | 75.0 → 62.5 |
| Previous preview, both directions, simulated 390 × 844 | 112.9 → 121.8 | 17.1 → 16.7 | 7 → 2 | 0 → 0 | 133.5 → 87.5 |
| Original site, fast and reversals, 1009 × 576 | 34.5 → 38.5 | 54.0 → 50.1 | 45 → 43 | 0 → 2 | 149.8 → 441.4 |
| Original site, slow, 1009 × 576 | 66.5 → 88.0 | 25.0 → 24.7 | 4 → 2 | 2 → 0 | 274.9 → 200.0 |

The two fast gaps over 200 ms on the new build were 216.8 ms going down and 441.4 ms returning in dark mode. The corresponding long animation frames reported zero blocking time. That leaves the cause unresolved.

#### Reversals and the Chrome check

Because the retained version still had long gaps, I repeated fast dark scrolling 16 times in the in-app browser at 1009 × 576 and 1×, switching the order of the two builds between batches. The final 12 runs included Windows memory and processor sampling every half second. Both versions averaged 39.3 callbacks/s in those 12 runs, with 125 and 147 gaps over 50 ms on the earlier and retained build respectively. Minimum available memory in any one sampled movement series ranged from 183 to 353 MiB. The table below includes the first four repeats as well.

I also repeated the whole-page sequence on the same two builds in a separate, approved Chrome tab at 1009 × 550 and 1.5×. Both themes had one fresh run per build. I used the new build first in dark mode and the previous preview first in light mode.

| Against f796b9a | Callbacks/s before → retained | p95 interval in ms | Gaps over 50 ms | Gaps over 200 ms | Peak interval in ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| In-app browser, 16 fast dark runs | 43.7 → 41.1 | 45.9 → 58.3 | 147 → 226 | 1 → 1 | 204.0 → 224.9 |
| Chrome, fast and reversals | 36.3 → 53.1 | 62.5 → 41.6 | 68 → 32 | 8 → 5 | 1103.8 → 829.0 |
| Chrome, slow | 82.9 → 87.0 | 24.9 → 24.9 | 29 → 16 | 6 → 2 | 758.1 → 370.8 |

All 240 fast movements in the full-page comparisons and repeats reached the requested positions within one CSS px. The retained version had worse in-app dark repeat results, particularly during upward movement and reversals. The Chrome improvements were strongest for fast dark scrolling. Fast light scrolling in Chrome dropped from 53.3 to 47.8 callbacks/s, with pauses of 829.0 and 595.7 ms during one early reversal. In dark mode the longest pause was 720.8 ms going up. These mixed results do not establish uniform improvement, zero skipped frames or a 100× gain. The preview remains isolated for evaluation. The rejected replay code is absent.

The local `scroll-6f4ada9.zip` contains 48 recordings with 464 measured movements, four CSVs and an offline HTML report. All 53 entries passed SHA-256 verification. I checked the 28 available combinations of theme and test and exercised the report filters in the in-app browser. I closed the test tabs, reset the viewport and stopped the temporary servers.

#### Files and checks

- The current app changes are in `globals.css`, `HeroNameHeadline`, `HeroDive`, `phone-visuals.ts`, `HeroVideoBackground`, `useHeroActivity`, `CelestialBody`, `CosmosBackdrop`, `Orrery`, `SpacetimeField`, the spacetime scene, worker and protocol, `ContactSignal`, and the contact scene. The scene tests, `scripts/qa/verify-home-scroll.mjs`, `docs/motion-system.md` and this record cover the checks and constraints.
- `npm run build`, `npm run typecheck`, `npm run lint`, `node --test` over all 50 source tests, `node --check scripts/qa/verify-home-scroll.mjs` and `git diff --check` passed. The observer simulation found 18 failures before the fixes and none after them. The browser tests used the local production builds with a temporary page recorder. The standalone Playwright suite, physical phone and trackpad testing and a DevTools trace remain unverified.
- I used `git archive` to export the committed build inputs, then `vercel deploy --target preview` and `vercel curl`. Vercel confirmed [preview 6f4ada9](https://personal-website-l18d0l4sh-yuvraj-kashyaps-projects.vercel.app) ready without a production target. The existing uncommitted Aletheia files were excluded. No Git push, merge or production change occurred. The protected URL returned 302 anonymously. Authenticated checks returned 200 in both themes with one heading containing the name once, 24 projects and eight roles, 200 on Mail and both stylesheets, 308 on Projects and 206 on all three WebM ranges. I confirmed the phone glow, header and entrance rules in the deployed CSS.

### Experience markers at the viewport edges

The `perf/smooth-rendering` branch uses the existing 520 ms focus fade while a desktop role is within 56 px of either viewport edge. Beyond that margin it settles the opacity immediately and pauses the node pulse and satellite. It clears the flags on a switch to narrow or coarse touch layouts and leaves reduced motion alone. The application change is in `src/features/home/ResumeLedger.tsx` and `src/app/globals.css`. The added checks are in `scripts/qa/verify-home-scroll.mjs`.

Before the change, a pulse kept running on the first role 1,447 CSS px above the screen. The baseline failed three jumps in a temporary browser test. The candidate passed those jumps. In a 1,440 × 900 light run, the first role still had 9 px on screen during the middle jump. I corrected the test to check actual position. The role kept its full 520 ms transition there. It paused beyond the margin. Other checks covered dark mode at 1,009 × 576 and 1,024 × 768, simulated coarse input at 390 × 844 in both themes and 844 × 390 in light, and reduced motion. One page resized from desktop to 390 × 844 and back had six, zero and six distant rows flagged. These were browser simulations. No physical phone or trackpad was tested.

#### Isolating the work

In a local production build, disabling the 42 px chapter glow blur yielded 56.7 callbacks/s compared with 57.2 with the original blur. Temporarily hiding the entire chapter content yielded 97.3. In another pass, disabling just the reading-focus transitions changed 54.8 to 64.0. The visible transitions, chapter blur and artwork remain intact. Two tests of the star shader matched all sampled pixels but did not consistently reduce draw time. Neither shader change shipped.

The following comparisons use local production builds and a temporary page recorder. The control is `6f4ada9` and the candidate is `392f490`. Each Experience recording has three fast out-and-back passes and one slower pass in each direction over the first three roles. Each full journey includes ten native scrolls and four slower passes at 80 px/s. The rate is the number of successive callback intervals divided by their total duration within each movement. It cannot establish the number of displayed frames.

| Measurement across both themes | Callbacks/s control → candidate | p95 ms | Gaps over 50 ms | Gaps over 200 ms | Peak ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chrome, Experience fast, 6 runs | 43.1 → 46.0 | 41.7 → 37.5 | 33 → 20 | 1 → 0 | 200.1 → 104.2 |
| Chrome, Experience slow, 6 runs | 77.2 → 77.4 | 25.0 → 24.9 | 12 → 4 | 0 → 0 | 104.4 → 83.2 |
| In-app, Experience fast, 8 runs | 48.2 → 54.6 | 37.6 → 33.4 | 44 → 26 | 9 → 0 | 462.4 → 129.1 |
| In-app, Experience slow, 8 runs | 74.2 → 88.6 | 29.2 → 20.8 | 38 → 3 | 2 → 0 | 221.3 → 70.9 |
| Chrome, whole page fast, 8 runs | 39.2 → 38.6 | 53.9 → 54.3 | 99 → 102 | 2 → 4 | 225.0 → 399.9 |
| Chrome, whole page slow, 8 runs | 79.0 → 81.0 | 25.0 → 25.0 | 5 → 16 | 1 → 0 | 829.0 → 154.3 |
| In-app, whole page fast, 4 runs | 78.4 → 82.2 | 20.9 → 20.8 | 4 → 3 | 1 → 0 | 216.7 → 104.2 |
| In-app, whole page slow, 4 runs | 105.7 → 107.9 | 16.7 → 16.6 | 1 → 1 | 1 → 0 | 266.6 → 87.4 |

Chrome ran at 1,009 × 550 and 1.5× and the in-app browser at 1,009 × 576 and 1×. The Chrome Experience set contains one dark and two light pairs. Chrome backgrounded the fourth pair's control for 43 seconds and resized. I excluded the entire pair. The repeat ran at 673 × 367. Both versions had zero rows flagged there because that width uses phone behavior. The narrow control and candidate recorded 34.5 and 23.9 callbacks/s for fast movement respectively. That repeat is separate from the desktop comparisons.

An independent observer in each build recorded 85 offscreen opacity finishes in the Chrome control and 118 in the in-app control. The candidate had zero in both. Chrome observed 221 versus 222 transition starts and the in-app browser observed 299 versus 304. All 120 full-page fast movements across both browsers reached their targets within one CSS px. One unusually slow control influenced the in-app results. The whole-page Chrome comparison favored different versions in different runs. The candidate improved the targeted measurements while the whole-page fast rate was slightly lower and brief gaps increased on slow passes. Its worst fast gap was between scroll positions 8,827 and 9,837 near the globe. Chrome reported zero script blocking time for that interval. No evidence here establishes 100× site speed or consistently smooth presentation.

The first full-page batch went control first in dark and candidate first in light. The second batch reversed both orders. The first favored the candidate for fast scrolling, 36.0 → 38.9 callbacks/s. The second favored the control, 42.5 → 38.2 callbacks/s. The section measurements are the reason to keep this change confined to a preview.

#### Third attempt at repeating the entrances

A temporary stylesheet and observer on the same candidate build tested the original keyframes at both edges. An 88 px buffer limited the active headings, roles and cards. A jump that had already crossed 40 px of an item used its settled state. The skills waited for the body wipe. The first pilot missed the body wipe because a CSS reset overrode it. I excluded both pilot recordings, corrected the selector and verified the actual animation events in the fresh runs.

In each of four experimental desktop runs, the Experience title pass triggered 35 downward letter flips including the nearby education text and ten upward flips. The role pass triggered four wipes each way. The Projects heading triggered eight letter rises in each direction and the card pass triggered six deals each way. The control and experiment ran on fresh pages in alternating order in dark and light. Each run included eight 2 s passes. Neither the application nor the Vercel preview contains the recorder or this experiment.

| In-app browser, eight runs per viewport | Callbacks/s without → with replay | p95 ms | Peak ms | Gaps over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Desktop at 1,009 × 576 | 141.0 → 133.7 | 12.5 → 12.5 | 20.9 → 29.4 | 0 → 0 |
| Simulated coarse phone at 390 × 844 | 197.1 → 222.0 | 12.3 → 8.3 | 66.7 → 20.9 | 4 → 0 |

On the simulated phone, one dark control pass fell to 98 callbacks/s down and 107 up. It accounts for the apparent aggregate gain. In the other three pairs, scrolling back up with replay gave 222.7 to 225.7 callbacks/s, compared with 236.8 to 239.2 without it. Those rates describe callbacks on this computer with a simulated viewport. They cannot predict physical phone performance.

The replay version recorded a lower rate in all four pairs on desktop, in both directions. Slower role passes accounted for the largest difference, 131.7 → 117.4 callbacks/s. I rejected the experiment under the no-regression requirement. Existing downward entrances and the transitions that already respond in either direction remain. New full per-item replays are still an open request.

#### Checks and preview

- `npm run build`, `npm run typecheck`, `npm run lint`, `node --test` over all 50 source tests, `node --check scripts/qa/verify-home-scroll.mjs` and `git diff --check` passed. The new browser cases ran through a temporary recorder against the production build. I did not launch the standalone Playwright suite or record a DevTools trace.
- The local `scroll-392f490.zip` contains 62 JSON files, four CSVs, an offline HTML viewer and a guide. I verified all 68 entries after compression, including SHA-256 comparisons, and checked all 36 combinations of movement, browser and theme. The raw data includes the interrupted pair and its narrow repeat. I closed the temporary tabs, reset the in-app viewport and stopped the local servers.
- I exported just the committed app inputs with `git archive` and ran `vercel deploy --target preview` and `vercel curl`. Vercel reported [preview 392f490](https://personal-website-8xjkkuluh-yuvraj-kashyaps-projects.vercel.app) ready without a production target. The unrelated preview asset edits and their version change were excluded. Anonymous access returned 302. Authorized checks returned 200 for both themes with one name heading, 24 projects and eight roles, 200 on Mail and both stylesheets, 308 on Projects and 206 for the three WebM ranges. The deployed stylesheet includes the offscreen rule and the existing phone styling. No Git push, merge or production deployment occurred.

### Footer frame delivery and a fourth replay test at `46b7149`

#### What changed

The star still repaints every other frame on wide canvases and every third on narrow ones. The worker and fallback use the same math. The scene keeps its original grid, spring response, trails, colors, resolution and phone rendering rules.

- `src/components/effects/star-surface.ts` fills typed arrays directly. The largest possible ripple bounds where the photosphere can contribute. Initial sphere projection went from 53,224 to 18,920 inverse trigonometric calls. Solid pixels skip the plasma blend. Wisps beyond their falloff skip the two unused samples. Flares still extend above the surface.
- `src/components/effects/cosmos-scene.ts` applies the second noise permutation to 512 values once per sampler. At t = 0 the old painter called the noise sampler 98,938 times. Each call took five octaves of four corner permutations, or 1,978,760 repeated second lookups. The new painter still interpolates the same way and takes 88,688 samples at that instant. The lookup reduction is one part of the work.
- `src/components/effects/SpacetimeField.tsx` lets a desktop footer canvas take the worker bitmap directly when supported. Other variants, phone mounts and unsupported browsers keep the 2D copy. The canvas retains its presentation type across resize while the scene continues to respond to the phone media query. A worker failure switches to a fresh canvas for local painting. A retained bitmap canvas that cannot supply a 2D context gets one fresh local attempt.
- `src/components/effects/celestial-scene.test.mts` checks original RGBA samples at the center, edge, flare and transparent areas across turns and themes. The row comparison still covers negative positions and wrap boundaries.

#### Numerical and browser parity

In Node 24.12.0 I alternated which painter ran first against the source at `392f490`. All 46,044,160 bytes in 340 frame pairs matched, including flare boundaries, palette changes and long runtimes. The 500,000 scalar noise comparisons and 3,538,944 bytes from six nebula outputs matched. Median geometry time after five warmups was 5.024 → 1.050 ms over 70 pairs. After the first ten paints, median texture time over 330 pairs was 10.280 → 6.496 ms and p95 was 11.585 → 8.126 ms. These are isolated CPU measurements.

Both desktop browsers drew the same worker bitmap through the old and new presentation paths in a separate comparison. All 52,531,200 bytes in 16 frames at 1,425 × 576 and 32,266,368 bytes in eight Chrome frames at 1,514 × 666 matched. A forced worker failure after four frames replaced the canvas and produced visible pixels locally. With bitmap support disabled the worker continued through a 2D canvas. Reduced motion presented one still frame. In separate lifecycle tests, stale and offscreen bitmaps closed, late local scenes were disposed, and an unavailable retained context retried only once.

#### Browser comparisons

The temporary recorder served local production builds with the same public assets on both ports. The local candidate included an unrelated thumbnail cache key edit. Its images were identical to the control. The deployable archive excludes that edit. Rates use successive animation callback timestamps or successive bitmap submissions within the same movement. Neither measures frames actually shown by the panel. The comparison below uses `392f490` as control.

The short footer tests covered 460 px twice in 4.5 s and 270 px once in 3 s. Then the page reversed over the last 2,100 px twice in 3.6 s. Each viewport used eight fresh pages in opposite orders for both themes. For the phone bitmap comparison I use the 270 px movement only because the longer pass deliberately takes the animation offscreen. The wide in-app tests preceded the extra retained-canvas retry. Other integrated timing runs followed it.

| Browser and movement | Rate/s before → trial | p95 gap ms | Peak ms | Over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| In-app 1440 × 900, footer bitmaps | 60.9 → 62.3 | 28.0 → 25.2 | 94.2 → 65.5 | 2 → 3 |
| Same, page callbacks near footer | 60.9 → 62.4 | 25.1 → 21.0 | 104.1 → 66.7 | 3 → 3 |
| Same, fast reversals | 63.5 → 64.6 | 25.0 → 24.8 | 91.6 → 108.3 | 1 → 3 |
| Chrome 1009 × 576 at 1.5×, footer bitmaps | 19.1 → 20.0 | 74.6 → 70.5 | 130.9 → 204.0 | 304 → 280 |
| Same, page callbacks near footer | 30.2 → 30.3 | 41.7 → 41.7 | 87.6 → 120.8 | 4 → 8 |
| Same, fast reversals | 38.3 → 39.9 | 41.7 → 41.4 | 74.8 → 70.8 | 5 → 6 |
| Simulated coarse 390 × 844, footer bitmaps | 110.7 → 112.1 | 17.4 → 16.0 | 70.9 → 29.0 | 1 → 0 |
| Same, page callbacks near footer | 114.0 → 116.7 | 16.7 → 16.5 | 70.6 → 25.0 | 1 → 0 |
| Same, fast reversals | 145.7 → 143.3 | 12.6 → 12.6 | 45.5 → 41.5 | 0 → 0 |

All eight simulated phone loads used the original 2D presenter. The phone result is a desktop simulation. No physical phone, physical wheel, touch screen or monitor capture was used in this round.

Two earlier pilots at 1009 × 576 and 1.5× in the in-app browser informed the presentation change. The math alone improved well submission from 51.8 to 57.2/s but page callbacks fell from 76.4 to 72.5/s. Direct presentation in the test fixture gave 52.1 → 57.0 bitmaps/s and 77.2 → 76.3 page callbacks/s. Short passages in the integrated builds improved on both metrics, though the Chrome peak and number of long page gaps increased. The gains in pixel computation are more consistent than whole-page timings. Keep this on the preview branch.

#### Full-page tests

In each recording the page made ten fast movements including early reversals, then four 280 px reading passes at 80 px/s. Timing excludes gaps between movements and setup. I verified the original build's tracked source against `b10b2f9` apart from empty .gitkeep placeholders, and the common media directory against its public files. The original used the same instrumented fixture with the same images. In each browser the alternate theme reversed the pair order. The Chrome comparison against main ran separately from the comparison against the last preview.

| Paired runs, both themes | Callbacks/s | p95 gap ms | Peak ms | Over 50 ms | Over 200 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| In-app 1440 × 900, previous → trial fast | 54.4 → 53.9 | 29.3 → 33.3 | 79.3 → 87.6 | 5 → 5 | 0 → 0 |
| Same, slow | 62.5 → 63.0 | 25.1 → 25.0 | 53.9 → 62.5 | 1 → 3 | 0 → 0 |
| Chrome 1009 × 576, previous → trial fast | 23.8 → 24.5 | 83.3 → 83.3 | 212.3 → 208.4 | 110 → 98 | 1 → 1 |
| Same, slow | 39.5 → 38.9 | 41.9 → 41.8 | 167.2 → 254.0 | 19 → 21 | 0 → 1 |
| Chrome, original main → trial fast | 8.0 → 25.5 | 358.3 → 74.7 | 687.4 → 183.2 | 154 → 98 | 42 → 0 |
| Same, slow | 16.2 → 39.5 | 221.0 → 41.7 | 408.3 → 75.1 | 142 → 14 | 32 → 0 |

All 120 targets across the three full-page comparisons were reached to within one CSS px. Main measured the dark scroll limit 448 px shorter when choosing its initial targets. The page heights matched by the end. In the direct comparison, gaps over 100 ms went from 89 to 11 on fast movements and from 82 to zero on slow ones. The original heading contained the accessible name and two text layers per word. The current heading contains one copy. Both had 24 project cards and eight roles.

The 254 ms Chrome gap occurred on the light hero with the footer offscreen. The browser reported zero blocking time there. The differences between the last preview and this one were small and mixed at page level. The results do not establish zero dropped frames, a 100× site-wide speedup or consistently smooth scrolling on this machine.

#### Experiments excluded from the app

Two experiments in Chrome instrumented the worker between operations. Drawing the high-density grid directly on the same CPU surface as the star left the worker waiting about 83 to 88 ms at image transfer. Keeping the separate surface took about 2 ms there. Joining adjacent segments with round joins took 25.4 ms for the grid stage instead of 32.5 ms in a separate paired comparison. Well bitmaps rose from 19.7 to 22.7/s, but page callbacks over the footer fell from 30.2 to 29.2/s. In 16 follow-up frames the joined version changed 170,374 of 16,133,184 grid pixels when composited over black or white. I kept the original strokes.

I retested replaying the existing letter, role and card entrances at both edges. A temporary observer operated within 88 px. Twelve in-app runs at 1009 × 576 used both themes with reversed order, eight 2 s movements each. The baseline included a 324.8 ms pause during the dark title pass. With the two-layer version the Experience rows triggered four wipes each way. The Projects heading triggered eight rises each way, and the card passes triggered six deals in each direction. The Experience title pass triggered 35 letter flips going down including nearby text, and ten on the return.

| Temporary replay variant | All callbacks/s | Role passes | Card passes |
| --- | ---: | ---: | ---: |
| Established entrances | 108.3 | 102.9 | 123.9 |
| Replay at both edges | 102.5 | 93.6 | 110.5 |
| Omit the animated clip | 106.0 | 100.8 | 113.4 |
| Omit the skill animation | 104.2 | 96.4 | 115.7 |
| Omit both | 106.0 | 101.5 | 113.8 |
| Opposing translations behind rounded edges | 107.0 | 100.0 | 117.5 |

The two-layer version recovered much of the lost time while keeping the reveal. It still reduced card throughput in both pairs. None of the replay variants met the no-regression requirement. I kept the existing entrances, retained the phone styling and left full bidirectional replay open.

#### Verification and rollback

- Ran `npm run build`, `npm run lint`, `npm run typecheck`, `node --test` over all 51 source tests, `node --check scripts/qa/verify-home-scroll.mjs` and `git diff --check`. All passed. Temporary Node harnesses tested the renderer, lifecycle and byte comparisons. The browser recordings used instrumented local production builds. No recorder went into the app. I did not capture a DevTools trace or run the standalone Playwright suite.
- The local `scroll-46b7149.zip` includes 81 stable page recordings with no reported page errors, an offline interactive report, timing tables, a file list and test notes. I checked 180 report selections against the stored data and exercised the filters in the in-app browser, including a 390 px viewport. SHA-256 verification passed for all 91 entries. I closed the test tabs, reset the in-app viewport and stopped the temporary servers.
- I compared the 476 paths in the `git archive` input against the preceding deployment and verified that the tracked ProjectGrid file and two thumbnails matched it. `vercel deploy --target preview` created [the protected preview for 46b7149](https://personal-website-73u0yztmg-yuvraj-kashyaps-projects.vercel.app). Vercel reported READY without a production target. Anonymous access returned 302. Authenticated `vercel curl` checks returned 200 in both themes with one name heading, 24 project cards and eight roles, 200 on Mail and both tested stylesheets, 308 for Projects and 206 for all three WebM ranges.
- [The previous preview](https://personal-website-8xjkkuluh-yuvraj-kashyaps-projects.vercel.app) remains available. The app commit is on `perf/smooth-rendering`. No Git push, merge or production change occurred. `main` remains at `b10b2f9`.

### Desktop hero startup and the scroll path at `41296c0`

This pass compared the previous preview (`46b7149`) with the next desktop changes. Chrome ran at 1009 × 576 CSS px with a 1.5 device scale factor. I used an isolated test tab and production builds with a temporary page recorder. These are requestAnimationFrame callback gaps. They do not establish how many frames the monitor displayed or how a physical trackpad felt.

- In `src/features/home/HeroLens.tsx` the first resize notification sizes the backing store before creating the WebGL context. The cursor can arrive before the notification. The callback checks its position again, and a cancelled startup cannot install a stale renderer. The regular draw still picks the live video or poster, sets the same uniforms and uses the original resolution. `src/components/effects/video-lens.ts` shares a guarded size setter with the ivory mirror. The existing hover, fine-pointer and reduced-motion guards still apply.
- In `src/app/globals.css` the narrow SVG strips can be cached separately at 900 px and wider with hover, a fine pointer and motion allowed. The dashed path, glow, clips, fade, traveler and timing are unchanged. This can use more graphics memory. The tested layout had 26 strips for each stroke. The desktop canvas now starts at its intended resolution even for visitors who never move the pointer. Its 1514 × 867 RGBA image is about 5 MiB before any extra buffers. I did not measure total GPU allocations.
- In two short diagnostic sweeps through the chapters, hiding the entire path moved 33.1 to 44.7 callbacks/s. In the follow-up comparisons caching the existing SVG strips reached 37.8 versus 34.3 and 39.1 versus 33.4. Animating a single clip fell to 24.6 versus 33.4. None of the temporary visibility or geometry changes are in the app.

#### Entry and full-page measurements

In eight alternating runs covering both themes the first draw command followed a synthetic pointer movement by about 341 ms on average before and 36 ms after. Resizing in that first interaction cost 294 ms on average before and zero after. The context itself became available later, around 1,121 ms after navigation versus 708 ms. Three of the four new runs still recorded a gap of 300 to 321 ms after the first draw. Timing the command cannot tell us when those pixels appeared.

| Chrome window, previous → trial | Callbacks/s | p95 ms | Worst ms | Over 50 ms | Over 100 ms | Over 200 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| First 930 ms with the pointer | 27.0 → 33.8 | 51.7 → 46.4 | 441.6 → 321.0 | 5 → 5 | 4 → 3 | 3 → 3 |
| Next 2.35 screens down and back | 34.1 → 34.1 | 50.5 → 54.2 | 262.5 → 212.5 | 23 → 29 | 1 → 2 | 1 → 1 |
| Scroll immediately on load | 11.8 → 13.2 | 254.2 → 279.2 | 837.3 → 779.3 | 49 → 48 | 23 → 21 | 9 → 9 |
| Fast, including reversals | 24.1 → 25.5 | 79.2 → 74.9 | 212.4 → 212.5 | 225 → 206 | 33 → 17 | 1 → 1 |
| Slow reading | 39.0 → 39.6 | 41.7 → 41.6 | 149.9 → 325.1 | 33 → 32 | 2 → 1 | 0 → 1 |

The full-page tests covered eight page loads, both themes and both orders. All 80 fast movements reached the requested offset. The full-length passes went from 23.4 to 26.4 callbacks/s. Reversals alone were essentially flat at 23.0 versus 22.9, with p95 rising from 74.9 to 79.4 ms. The worst slow gap after the change occurred over the globe. The long animation frame reported zero blocking time and no attributed scripts. It did not repeat in the second light run. Startup and slow scrolling still have outliers. The desktop timing runs used the same CSS behavior before the final hover and pointer conditions were added to protect landscape phones.

A separate experiment preallocated the sky canvas as well. Resize writes fell from 78 ms to less than 1 ms on average but the immediate scroll went from 11.6 to 9.9 callbacks/s with a 1,217 ms outlier. That change was rejected.

#### Comparison with the original main build

The original commit was `b10b2f9`. I checked the original source inputs, shared public assets and compiled resume icon against Git. I discarded a mislabeled batch that started on the previous preview and recorded the serving port in each fresh `exact44` result. All four files identified the intended builds. The dark pair ran original first and the light pair ran preview first. Each build attempted 20 fast movements and eight 3.5 s reading passes. Both reached every fast target, including the reversals. The dark original selected its first targets before 448 px of additional content settled. Final document heights matched for each theme.

| Chrome window, main → 41296c0 | Callbacks/s | p95 ms | Worst ms | Over 50 ms | Over 100 ms | Over 200 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Fast | 7.9 → 25.8 | 341.8 → 74.6 | 475.0 → 220.8 | 155 → 95 | 85 → 7 | 39 → 1 |
| Slow | 15.4 → 39.7 | 241.4 → 41.6 | 437.6 → 68.8 | 144 → 11 | 82 → 0 | 32 → 0 |

The fast samples totaled 25.1 s before and 22.5 s after, and the slow samples 28.6 and 28.1 s. Gaps over 200 ms fell from 71 to one in this comparison. The original name heading had a readable name and repeated text layers. The preview contained one copy. Both builds had 24 cards and eight roles. These measurements show a large reduction in long pauses, with no evidence of a 100× site-wide speedup or guaranteed frame delivery.

#### Bidirectional replay

I rejected both additional desktop replay experiments. Each test moved past the Experience title, a middle role, the Projects title and a middle group of cards, then returned. Dark and light used the same sample windows. Temporary code in the fixture controlled the triggers. The app keeps its existing timed entrances, with full per-item replay still pending.

- Eight Chrome runs compared the current CSS with native `scroll(root)` animation triggers using the measured positions of each item and an 88 px margin. Both directions played the original keyframes. Mean throughput across the movements fell from 44.4 to 26.0 callbacks/s and gaps above 50 ms increased from 35 to 165. The worst case was 529 ms. A separate direct jump check found the sampled letters, role and card at zero opacity 70 ms after the jump. The resets can also fire start events. Event counts alone do not prove visible playback.
- Four more runs used an observer with the same margin, a rounded reveal window for roles and a temporary test that hid the idle card preview and glare during the pass. Each replay run triggered four wipes and six card deals per direction. Downward throughput went from 42.9 to 40.6 callbacks/s and upward from 45.8 to 43.4. The number of gaps over 50 ms dropped from 20 to 13 but the p95 gap rose from 37.5 to 41.5 ms. Role throughput fell from 44.9 to 41.8 and card throughput from 56.5 to 50.3. No hidden previews, hover changes, trigger code or new motion rules for phones were included.

#### Verification and rollback

- In the in-app browser, 37 elements per theme and size had matching layout boxes, font families and text colors at 390 × 844 and 932 × 430 with coarse input simulated, and at 1440 × 900 with a fine pointer. No overflow. Both coarse cases kept the small dormant lens. At 390 px all four pointer simulations stayed inactive with no WebGL lens calls. At 932 px the 50 original path strips per page retained automatic layer selection. These are comparisons against the preceding preview. No physical phone, screen reader, pixel-by-pixel video comparison or physical display trace was used.
- At 1440 px both themes had the same SVG geometry, clipping, strokes and glow as before, with 44 strips per page. The traveler and clipping edge stayed within 0.1 CSS px at the three sampled positions per theme. With scroll timelines disabled, the script kept the traveler within 0.01 CSS px. The reduced-motion fixture had 22 static strips, no lit trail or traveler and no lens startup.
- Updated `scripts/qa/verify-home-scroll.mjs` to check the buffer dimensions at context creation on desktop. Ran `npm run build`, `npm run lint`, `npm run typecheck`, `node --test` across the 51 source tests, `node --check scripts/qa/verify-home-scroll.mjs` and `git diff --check`. All passed. The temporary browser fixture independently recorded the creation dimensions. I did not launch the standalone Playwright suite.
- The staged `git archive` matched all 476 paths from the previous release. Only `globals.css`, `HeroLens.tsx` and `video-lens.ts` changed in the extracted deployment input. The local ProjectGrid edit and two edited thumbnails stayed out of the deployment. The local speed tests used the shared reference assets and the same uncommitted thumbnail version string on both preview builds.
- `vercel deploy --target preview` produced [the protected preview for 41296c0](https://personal-website-nl9cmkp71-yuvraj-kashyaps-projects.vercel.app). Vercel reported READY with no production target. Anonymous access returned 302. Authenticated `vercel curl` returned 200 in each theme, with one name in the H1, 24 project cards and eight Experience entries. Mail and both stylesheets returned 200, Projects returned 308, and all three WebM range checks returned 206. I verified the fine-pointer media condition in the deployed CSS.
- [The preceding preview](https://personal-website-73u0yztmg-yuvraj-kashyaps-projects.vercel.app) remains available for comparison. The app and QA commits are local to `perf/smooth-rendering`. No Git push, merge or production release occurred. `main` remains at `b10b2f9`.
- The local `scroll-41296c0.zip` includes 75 stable recordings, CSV tables, an offline interactive report and the branch file list. I compared all 444 selectable timing series to their recorded timestamps and checked the controls at a 390 px viewport. All 83 archive entries matched their source files by SHA-256. I closed the test tabs, reset the viewport and stopped the temporary servers.

### Desktop replays and final scroll check at `0da3d55`

Yuvraj accepted a small replay cost if motion stayed smooth and asked to wrap up. Phones must retain their existing appearance. This build keeps the original timing path on phones, including coarse landscape input, and respects reduced motion. On desktop, one IntersectionObserver watches stationary headings, Experience entries and project tiles within 88 px of either edge. Leaving that margin cancels pending starts. Direct jumps into view show the content immediately. The desktop heading releases the letter perspective after its flip.

#### Chrome results

I ran the local production builds in a separate Chrome tab, 1009 × 576 at 1.5×. Numbers below are animation frame callback intervals. They cannot measure physical frame delivery. The original and prior-preview full-page samples come from the earlier `exact44` session. The new build ran later on the same machine with variable memory pressure. Each full-page row pools one dark and one light run, with unequal fast-pass durations. The separate replay comparison alternated build order by theme.

| Build and movement | Seconds | Callbacks/s | p95 ms | Peak ms | Over 50 ms | Over 200 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Main fast | 25.07 | 7.9 | 341.8 | 475.0 | 155 | 39 |
| Previous preview fast | 22.46 | 25.8 | 74.6 | 220.8 | 95 | 1 |
| With replay fast | 21.85 | 26.9 | 68.5 | 187.5 | 85 | 0 |
| Main slow | 28.63 | 15.4 | 241.4 | 437.6 | 144 | 32 |
| Previous preview slow | 28.11 | 39.7 | 41.6 | 68.8 | 11 | 0 |
| With replay slow | 28.13 | 40.2 | 37.6 | 61.2 | 9 | 0 |
| Previous preview, repeated entrances | 32.18 | 44.6 | 37.6 | 458.2 | 22 | 1 |
| With replay, repeated entrances | 32.26 | 42.3 | 41.5 | 104.4 | 23 | 0 |

The targeted runs went down and back over Experience, a middle role, Projects and a middle row of cards. In each theme the role passes started four wipes per direction and the card passes started six deals per direction. The letter flips and rises played both ways. The targeted cost was about 5% in callback rate, including about 10% for cards alone (58.6 to 52.7/s, no gaps over 50 ms on those passes). The full-page windows were marginally faster than the previous preview. This remains a preview tradeoff. No guarantee of zero skips or 100× performance.

#### Checks and caveats

- Both themes passed six center jumps each with opacity 1 and no pending transform or animation on the sampled child. Filtering by Atlas, a nonexistent term and an empty term returned 1, 0 and 24 cards. All 35 watched items rearmed at the top with no active entrance animations.
- At 390 × 844 and 932 × 430 with coarse input simulated in the in-app browser, the 37 sampled elements per theme and size matched the previous build in position, dimensions, font family and color. Both desktop replay markers and row observers stayed off. No physical phone or pixel-for-pixel video test was performed.
- A separate diagnostic reproduced a desktop hero video stall in the preceding preview in both themes. Buffered video stopped near 0.6 s in Chrome. Pausing CSS animations restored playback in that test. The isolated video played, and the full static page could still stall with application JavaScript removed. The cause is unresolved. No hero changes or global animation caps were shipped in this pass. The scroll measurements may include stalled footage.
- Ran `npm run build`, `npm run lint`, `npm run typecheck`, `node --test` across the 52 source tests, `git diff --check` and `node --check scripts/qa/verify-home-scroll.mjs`. The standalone Playwright suite was updated but not launched. The Chrome and in-app measurements used a separate local recording fixture.
- The release archive added two replay module and test paths. I checked the two original thumbnails and original ProjectGrid version marker against the reference. Local measurements used the working copy version marker on both builds. The unrelated thumbnail and documentation edits stayed out of the release.
- Vercel reported READY for the [protected preview](https://personal-website-ajb0ld4se-yuvraj-kashyaps-projects.vercel.app) with no production target. Anonymous access returned 302. Authenticated requests returned 200 for both themes, all three stylesheets and Mail. The video range request returned 206. The styles included the replay rules. Each theme had one copy of the name in the H1, 24 projects and eight roles.
- [Previous preview without these replays](https://personal-website-nl9cmkp71-yuvraj-kashyaps-projects.vercel.app) at `41296c0`. The app commit can be undone on the branch with `git revert 0da3d55` after protecting unrelated work. Production and `main` at `b10b2f9` were untouched. No Git push. Temporary tabs and servers were closed and viewport overrides reset.

### Live test of `0da3d55` on December 27, 2026

Yuvraj requested a public test before deciding on a merge or cleanup. No Git push, merge or branch deletion was part of the test. The production source remains on `perf/smooth-rendering`. A future deployment from `main` could replace it.

- Before the switch, Vercel reported [the previous production deployment](https://vercel.com/yuvraj-kashyaps-projects/personal-website/EVPeqPa8QR5HXdbLWoERDcXGQtDU) as `dpl_EVPeqPa8QR5HXdbLWoERDcXGQtDU`, commit `b10b2f9`. Keep this deployment available as the rollback target pending Yuvraj's decision.
- Confirmed the linked project with `vercel project inspect`. All 393 preview source files matched a fresh `git archive` of `0da3d55`. Staged with `vercel deploy --prod --skip-domain`, checked both themes, CSS and Mail using `vercel curl`, and promoted [the staged build](https://vercel.com/yuvraj-kashyaps-projects/personal-website/8z4TASP18e8YWMCNXbb5bhjPCpyM) through Vercel. The production deployment is `dpl_8z4TASP18e8YWMCNXbb5bhjPCpyM`.
- Vercel resolved the apex and www to the new deployment. Public HTTP checks returned 200 for both themes, three stylesheets and Mail, and 206 for all three hero WebM byte ranges. The stylesheets matched staging by SHA-256. Both themes contained one name in the H1, eight roles and 24 project cards. The in-app browser loaded the homepage with five desktop replay markers, no console errors in the sample and an advancing hero video. The prior Chrome stall remains unverified on production.

### Home theme switching on December 27, 2026

- On production `edf72e6`, the theme button, page colors and video sources changed in both directions while `video.currentSrc` kept the previous theme's desktop footage until reload.
- Keyed the hero by theme so the video, lens and scroll targets start together. The shared sections stay mounted. The existing mobile footage, theme styles and cookie handling are unchanged.
- Tested an isolated production build in the in-app browser at widths of 390, 1009, 1280 and 1440 pixels. Checked both directions, five quick switches at 1280, reloads in both modes and Home to Mail to Home. Each desktop theme selected its own video and poster. The page had one H1 and one video. No console errors were observed.
- At 390 pixels, both modes selected the shared mobile video. Switching 160 pixels down the page kept the media and text at the same scroll progress. At 1440 pixels, switching with Projects filtered to Atlas kept one result and the same scroll position. These checks used resized browser windows. Physical phone behavior was not tested.
- Build, type checking, lint and all 52 Node tests passed. Added a decoded video check to `scripts/qa/verify-home-scroll.mjs` and checked its syntax. The browser checks above ran in the in-app browser, independently of the standalone Playwright suite.
