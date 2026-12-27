# Motion System

## 1. Purpose

The motion system defines the first controlled animation layer for Yuvraj Kashyap's personal website. It gives future UI work reusable motion primitives, keeps the hero interactions consistent, and protects accessibility and performance.

This is not the final cinematic motion system. It is the foundation for premium coded UI motion.

## 2. Motion philosophy

Motion should feel gravitational, slow, controlled, premium, cinematic, precise, intentional, and subtle.

Motion should not feel bouncy, chaotic, game-like, flashy, distracting, random, laggy, or inaccessible.

The core metaphor is gravity, orbit, signal, slow reveal, focus, drift, and controlled pull.

## 3. Library choice

The project uses Motion for React for UI animation.

Motion is enough for this phase because the current needs are entrance reveals, small interactions, subtle orbital affordances, and reduced-motion-safe coded UI.

## 4. Installed package

Installed package:

```bash
motion
```

Do not install `framer-motion`, GSAP, Three.js, React Three Fiber, Drei, Lenis, Theatre.js, Supabase, or analytics packages unless a later assigned step explicitly asks for them.

## 5. Import pattern

Use:

```tsx
import { motion, MotionConfig, useReducedMotion } from "motion/react";
```

Do not import directly from `framer-motion`.

## 6. Motion provider

Provider location:

```text
src/components/motion/MotionSystemProvider.tsx
```

The provider wraps the app inside `src/app/layout.tsx`, inside the existing `ThemeProvider`.

It uses:

```tsx
<MotionConfig reducedMotion="user" />
```

The root layout remains a server component. The motion provider is the small client boundary for Motion configuration.

## 7. Reduced-motion strategy

Reduced motion is handled in three layers:

- `MotionConfig reducedMotion="user"` respects the user preference.
- `Reveal` uses `useReducedMotion()` to skip entrance motion.
- `MotionScrollCue` disables the repeating scroll cue pulse when reduced motion is requested.

The dark hero video fallback still lives in `HeroVideoBackground`. It should not autoplay video for reduced-motion users.

## 8. Presets

Preset file:

```text
src/lib/motion/presets.ts
```

Key exports:

- `gravitationalEase`
- `orbitalEase`
- `signalEase`
- `softSpring`
- `slowRevealTransition`
- `fastInteractionTransition`
- `staggerContainer`
- `fadeUp`
- `fadeIn`
- `scaleSoft`
- `blurIn`
- `orbitalNodeReveal`
- `orbitalLineReveal`
- `chipReveal`
- `ctaReveal`
- `scrollCueMotion`
- `reducedMotionReveal`
- `getRevealTransition`

Presets should prefer opacity and transform. Avoid layout-affecting properties.

## 9. Reveal components

Primary component:

```text
src/components/motion/Reveal.tsx
```

Supported variants:

- `fade-up`
- `fade-in`
- `scale-soft`
- `chip`
- `cta`
- `blur-in`

Use `Reveal` for above-the-fold coded UI such as hero text, chips, CTAs, and panels.

Step 18 also uses `Reveal` for the lower Home gateway sections. Section headers, preview cards, tracker panels, opportunity cards, and final CTA may reveal with existing presets. Do not add scroll-timeline effects, GSAP, or continuous lower-page motion in this phase.

Scroll cue component:

```text
src/components/motion/MotionScrollCue.tsx
```

It adds a slow cue pulse only when reduced motion is not requested.

## 10. Hero entrance strategy

Dark hero:

- Telemetry chips reveal first with a tight stagger.
- Kicker, headline, body, and CTAs reveal with short delays.
- Orbital navigation reveals after text is readable.
- The video background is not animated by Motion.

Light hero:

- Metadata chips reveal softly.
- Copy enters with simpler editorial timing.
- The observatory panel and destination instrument come online after the core text.
- No dark hero media is imported or rendered in light mode.

Hero text should become readable quickly. Do not hide core copy behind long delays.

## 11. Orbital interaction strategy

Orbital navigation keeps real links and visible focus states.

Current Motion behavior:

- Header and SVG orbit map reveal subtly on mount.
- Nodes reveal with a small stagger.
- Links get small tap feedback.
- CSS focus and hover styles remain the primary accessibility surface.

Do not add constant orbit spinning yet. Do not make navigation hover-only.

## 12. Performance rules

- Animate opacity and transform first.
- Avoid animating layout dimensions.
- Avoid continuous shadow, filter, blur, or color animation.
- Avoid long page-wide animation chains.
- Keep above-the-fold text readable quickly.
- Do not animate the hero video layer destructively.
- Do not create layout shift with motion wrappers.
- Avoid new client boundaries unless interaction requires them.

## 13. Accessibility rules

- Respect reduced motion.
- Preserve keyboard navigation.
- Preserve visible focus states.
- Keep links and buttons as real semantic controls.
- Do not rely only on hover.
- Do not use motion to hide essential content for long periods.
- Mobile interactions must remain usable.

## 14. What not to animate

- Do not animate page layout dimensions when opacity or transform works.
- Do not animate important text as an image or video.
- Do not animate the dark hero video into light mode.
- Do not animate global route transitions across the whole app yet.
- Do not add constant orbital spinning.
- Do not animate every element just because Motion exists.

## 15. Future GSAP, Three, and Lenis boundary

GSAP, Three.js, React Three Fiber, Drei, and Lenis are not installed.

They may be considered only in later assigned steps when there is a clear need:

- GSAP for cinematic timelines or scroll sequences.
- Three.js or React Three Fiber for justified 3D or WebGL.
- Lenis for premium scroll behavior if native scroll is not enough.

Best stack does not mean install everything immediately.

## 16. Anti-patterns

- Random animation timings.
- Bouncy default spring behavior.
- Long delays before readable text appears.
- Hover-only interactions.
- Hidden dark media in the light DOM.
- Animating box shadows continuously.
- Using filter blur heavily across large surfaces.
- Making the site feel like a game trailer.
- Installing animation packages outside the assigned step.

## 17. Step 19 internal page template motion

Internal page templates use the existing `Reveal` component for PageHero, SectionShell headings, and page content.

- Motion stays restrained and readable.
- No new motion package was added.
- No GSAP, scroll timeline, or constant internal page animation was added.
- Reduced-motion behavior continues through `MotionSystemProvider` and `MotionConfig`.

## 18. Step 21 Projects archive motion

The Projects archive uses the existing `Reveal` component and motion presets only.

- PageHero, featured rows, archive cards, filters, and discovery panels may reveal with restrained opacity and transform.
- Filters and random project routing should stay responsive without timeline effects.
- Do not add new animation packages for the Projects archive.
- Do not add constant orbital spinning, card chaos, or motion that delays project readability.
- Reduced-motion behavior continues through the shared motion foundation.

## 19. Step 22 project detail motion

Project detail pages use the existing internal page motion foundation.

- PageHero and SectionShell already use `Reveal`.
- Detail media placeholders, sections, and related cards may reveal with existing presets.
- Motion should support reading the case-study content rather than distract from it.
- No GSAP, Three.js, scroll timeline, or new animation package was added.
- Reduced-motion behavior continues through `MotionSystemProvider`.

## 20. Step 25 Tracker page motion

The Tracker page uses the existing internal page motion foundation only.

- PageHero, status cards, focus cards, surface links, roadmap items, source note, and CTA may reveal with existing `Reveal` presets.
- Motion should support scanability and trust, not make the page feel like a fake control room.
- No GSAP, Three.js, scroll timeline, constant loops, or new animation package was added.
- Reduced-motion behavior continues through `MotionSystemProvider`.

## 21. Step 26 Services page motion

The Services page uses the existing internal page motion foundation only.

- PageHero, service lanes, fit panels, request process steps, proof cards, comparison cards, and CTA may reveal with existing `Reveal` presets.
- Motion should support clarity, selectivity, and scanability rather than sales-page theatrics.
- No GSAP, Three.js, scroll timeline, constant loops, or new animation package was added.
- Reduced-motion behavior continues through `MotionSystemProvider`.

## 22. Step 27 Collaborate page motion

The Collaborate page uses the existing internal page motion foundation only.

- PageHero, collaboration lanes, fit panels, alignment principles, reach-out steps, proof cards, comparison cards, and CTA may reveal with existing `Reveal` presets.
- Motion should support clarity, seriousness, and scanability rather than networking-page theatrics.
- No GSAP, Three.js, scroll timeline, constant loops, or new animation package was added.
- Reduced-motion behavior continues through `MotionSystemProvider`.

## 23. Step 28 Contact page motion

The Contact page uses the existing internal page motion foundation only.

- PageHero, verified channel cards, route cards, message brief items, proof cards, and CTA may reveal with existing `Reveal` presets.
- Motion should support clarity, routing, and trust rather than fake form drama.
- No GSAP, Three.js, scroll timeline, constant loops, or new animation package was added.
- Reduced-motion behavior continues through `MotionSystemProvider`.

## 24. Immersion pass: spacetime, warp, and physical surfaces

This pass adds scene-level motion without adding any package. Everything is canvas 2D, CSS, or Motion for React.

- `src/components/effects/spacetime-scene.ts` and `SpacetimeField.tsx`: a live spacetime fabric. A primary body sits in a gravity well, small bodies orbit it under softened gravity, the cursor carries mass (it dents the sheet and perturbs the orbits), and a press sends a gravitational wave across it. Variants: `hero` (interior `PageBackdrop`), `well` (site footer), `abyss` (404). Colors come from the `--spacetime-*` tokens in `globals.css`, so both themes share one scene.
- `src/components/effects/WarpTransit.tsx`: route changes inside the public shell spool into star streaks behind a veil and drop out of warp on the new page. It doubles as the loading state for slow routes. Admin, mail, API, and file links are skipped.
- `src/features/home/HeroDive.tsx` publishes `--dive` on engines without CSS exit-crossing timelines. Scrolling away pushes the camera toward the singularity while the copy lifts off.
- On devices with a fine pointer, keep the top 1 CSS px of the hero clipped to the page background. At exactly zero scroll, covering that row caused repeated Chrome stalls in both themes. The clip leaves the media, lens, hero box, exit timeline and anchor positions at their original dimensions. Check both a stationary start and a full return to the top. A test that starts one pixel down can miss the problem entirely.
- `src/components/motion/WordReveal.tsx`: masked word-by-word rise for page and section titles. Words stay whole, so wrapping and balance are unchanged.
- `useSpotlight` now also writes `--tilt-x` and `--tilt-y`; cards lean toward the cursor through CSS only.
- `LinkButton` accepts `magnetic` for standalone CTAs.
- `src/app/global-not-found.tsx`: the 404 is a full-viewport gravity well.

Rules that still hold: every loop pauses off screen and when the tab is hidden, reduced-motion users get a single still frame of the fabric and no warp, dive, tilt, or word motion, and none of the canvases take pointer events or carry content.

## 25. Home cosmos pass (Nov 2026)

The standalone interior pages were removed. Home is the public site, so the immersion work now lives there.

- `ScrollPath.tsx` shares the cubic controls in `scroll-curve.ts` between the SVG and the traveler. Keep chapter points ordered vertically. Each layout gets one table of horizontal positions and cumulative lengths. Both CSS keyframe generation and the fallback use the table, so neither needs to measure the SVG during motion.
- `src/components/effects/cosmos-scene.ts` and `CosmosBackdrop.tsx`: deep space behind every Home chapter. Three domain-warped nebula clouds are baked once into small canvases and moved by CSS transforms only; a separate canvas draws a three-depth starfield that twinkles, parallaxes with the scroll, stretches into streaks on fast scrolls, bends around the cursor, and drops an occasional meteor (dark theme only). Mounted once inside `.home-sections`; the stage is `position: fixed` and clipped to that container with `clip-path`.
- Dark theme effects use nebula violet, indigo and orchid. Gold stays for UI accents. The spacetime fabric takes two line colors (`--spacetime-line`, `--spacetime-line-deep`) and shifts hue as lines sink into a well. Light theme keeps its ivory and oxblood palette.
- `.home-chapter-ghost`: each chapter name set huge and hollow behind its content, drifting with a CSS scroll timeline where supported.
- `ResumeLedger` marks roles inside the middle band of the viewport with `data-focus`; the rest dim, like depth of field.
- Keep the original role cascade when entering Experience from above. After the rail reaches its first quarter, finish the wipe and skills together so jumping into a later role or returning from Projects never waits for the earlier roles. Rearm once the page is back above the chapter. The reading focus, nodes and rail continue to track the viewport independently.
- Do not add `mix-blend-mode` or `filter` to the nebula canvases. Both were tried and cut the frame rate badly.

### Landmarks and handoff (added in the same pass)

- `src/components/effects/celestial-scene.ts` and `CelestialBody.tsx`: a moon in About, a ringed gas giant beside Experience, and a tilted spiral galaxy behind Contact. Each is painted once per theme into a canvas; the drift uses a CSS view timeline and the galaxy spin is a keyframe, so there is no per-frame script. Passed to `ChapterShell` through its `landmark` prop and layered at `z-index: -1` inside the chapter, behind content.
- The starfield also draws nine small constellations and, for the first screen after the hero, short radial streaks that settle into points.
- Hero handoff: `.cosmos` starts at `--home-transition-depth`, below the hero overlap, and `.home-sections::before` is one long eased fade. Keep the sky out of the overlap zone or a hard-edged band appears under the hero.

### Live worlds and the orrery

- Worlds are now real spheres. `createWorld` in `celestial-scene.ts` builds an equirectangular surface map once (cloud bands with a storm for the gas giant, blotchy terrain with polar caps for the moon and ice world), precomputes latitude, longitude, lighting and rim per pixel, then redraws the sphere at a new rotation at 30 fps while on screen. The giant's rings are two static canvases, far half behind the world and near half in front.
- `src/components/effects/Orrery.tsx`: five worlds on inclined orbits around a star beside the Projects title, projected in 3D and depth-sorted, tipping toward the cursor.
- An ice world hangs beside the signal globe above the footer.
- Yuvraj approved this direction on 2026-11-25 ("love the 3D planets"). New landmarks should follow the same recipe: paint or precompute once, keep the per-frame work to table lookups or transforms, pause off screen.

### Footer star, cursor planet, and more worlds

- The spacetime primary is now a small living star (`drawPrimary` in `spacetime-scene.ts`): a 64px plasma surface repainted every other frame from two drifting noise layers with limb darkening, an additive corona, breathing streamers, and prominences that lift off the limb and fall back. Colors come from `--spacetime-star-core`, `-mid` and `-edge`. Lines deep in the well warm toward the star through `--spacetime-line-deep`.
- Keep `PULL` low. At 0.4 the sheet folded over itself at the bottom of the well and the lines collapsed into a spike; wells are also shallower and wider than before, on a finer mesh.
- Orbiting bodies are small lit spheres whose bright limb faces the star.
- Footer only (`variant="well"`): while the pointer is over the fabric, `SpacetimeField` sets `html[data-cursor-mode="blackhole"]`, which hides `.site-cursor`, and the scene draws the pointer as a tiny black hole (horizon, photon ring, lensed accretion disc) with more mass than elsewhere. The attribute is cleared when the pointer leaves, the footer scrolls away, or the component unmounts. Touch and reduced-motion users never enter this mode.
- New landmarks: an ember world at the end of Experience, a jade gas giant at the left edge of Projects, and a comet crossing above Contact. All follow the paint-once or precompute-once recipe.

- The footer star was later doubled in size and mass (well depth roughly 1.2 world units) and given a rotating spotted surface at 128px, a chromosphere rim, spicules, tapered equatorial streamers, braided prominences and periodic mass ejections.

- The star was then reworked from a clean-edged ball to an ultraviolet-observatory look: the surface canvas now extends past the disc and paints plasma wisps streaming off a limb that boils in and out, with ridged-noise lanes between convection cells and bright plage around the sunspots. The stroked chromosphere outline was removed because a hard rim is what made it read as a smooth ball.

- Flares are no longer stroked curves. `paintStarSurface` paints them per pixel in the star's own canvas: three loop prominences (a knotted outer arch, a braided inner strand and a faint curtain hanging inside, with texture sliding along the arch) and one eruption that fans out and shreds into clumps. Each lives one cycle at a fresh limb position.

- The coronal mass ejection is a 420-particle cloud drawn in the main canvas (`EJECTA` in `spacetime-scene.ts`): a ragged leading front, a hollow, a dense trailing core and two legs back to the surface, launched on the same clock and bearing as the in-surface eruption flare. It widens, slows and cools from white to red over about nine seconds. An earlier version stroked a single arc for this and read as a stray line; do not go back to strokes for plasma.
- The footer system carries five planets.

### Lens sky (ported from the books repo's gravity scene)

- `src/components/effects/lens-sky.ts`: the Home starfield as a raw WebGL 1 fragment shader (no three.js) in which the cursor is a point-mass gravitational lens. Light seen at r from the lens is sampled from r - theta^2 / r, which smears stars into arcs, opens a dark patch at the centre, and draws a faint Einstein ring. Until the pointer moves, a mass wanders the sky on its own.
- Only a box around the lens (`NEAR`) runs the full per-pixel shader. Everywhere else each star, title and constellation is its own small quad, evaluated with the same formulas. Running the full shader over the whole screen kept an integrated GPU pinned on a large 240 Hz display. A change to how a star looks has to be made in both `FRAGMENT` and `STAR_VERTEX`/`STAR_FRAGMENT`, or a seam shows around the cursor. The star hash uses whole-number steps so the vertex and fragment shaders always agree on which star is where.
- The giant chapter names are part of that sky. `CosmosBackdrop` draws each `.home-chapter-ghost` to a canvas in its own computed font, uploads it as a texture, and passes its live box to the shader each frame; three slightly different bend strengths per colour channel fringe the letters. `html[data-sky-titles="on"]` hides the text copies while this is active.
- The names are centred and sized (`11.2vw`, capped) so the longest one always fits the viewport, and their drift is a couple of percent. Do not go back to oversized names that run off the edge.
- Fallback: touch devices, reduced motion, missing WebGL or a lost context keep the 2D starfield and the names as plain text. In lens mode the 2D canvas is hidden and one pixel big; the scene hands its constellations and meteors to the sky as marks (`SkyPen`), bending constellation points with the lens's outer-image formula.
- The ring is deliberately faint (`ring` eases to 0.3). Yuvraj has rejected visible rings around the cursor before.

### What keeps scrolling light

- Keep the fixed `.site-cursor` wrapper at zero width and height. Its fixed children have their own viewport coordinates. A transparent wrapper that filled the screen repeatedly stalled Chrome while scrolling. The optional full-resolution trail uses `clip-path: inset(0 round 1px)`. On the affected setup the rounded clip cleared the same stall during pointer motion. A plain zero inset did not. The dot, halo, pressed state, text-field behavior and footer handoff are independent of the clip.
- Crossing 24 px of scroll changes only the navigation's glass treatment. Set the attribute on its root so Motion measures the shared pill for link changes only. On Home, use the first resize observation for initial section positions and keep listening for viewport changes. Initial magnetic centers come from the first resize observation unless the pointer arrives earlier. A theme notification for the current sky palette must not force layout again.
- Below 1,280 CSS px, keep the current section and `aria-current` in sync. Mount the desktop highlight and hover animation only while the desktop links are visible. Keep the breakpoint in `SiteNavigation.tsx` aligned with `.site-navigation-primary`.
- At rest the dark hero is a solid video under a 6% poster (`-settled`), not a 94% video over a solid poster. The pixels are the same; the blend was about half of each hero frame.
- World glows are painted once by `CelestialBody` (`paintGlow`), sized and coloured by `--glow-size` and `--glow-color` in `globals.css`. The CSS `drop-shadow` is only the fallback, because it was blurred again every time a world turned.
- Planet textures share the same longitude samples across all latitudes. `createNoiseRow` reuses the horizontal weights and the corner values within each cell. Keep the arithmetic identical to `createNoise`, including the seam at the wrap. The bake worker fills the existing RGBA buffer at the initial rotation. A brief visit needs no pixel worker registration until the planet turns. On a theme switch preserve the actual rotation.
- For a given world, size and radius, both palettes reuse four read-only tables in the page cache. They hold pixel offsets, texture rows, longitudes and rim weights. Keep the texture map, lighting and output buffer separate for each theme. Only transfer private copies of these arrays to the pixel worker.
- When a world leaves the observation area, stop requesting frames immediately. On small or touch screens keep its worker data for three seconds to cover a quick change of direction, releasing it sooner on tab hide, theme replacement or unmount. The worker receives private copies of the typed arrays as transferable buffers. The page keeps the original arrays for remounts and fallback drawing.
- On high-density displays with a fine pointer, the animated Contact globe draws its 660 mesh edges onto a cropped canvas at full resolution, then copies the layer once. Consecutive edges at the same brightness share a round join. The reticle, labels, drag, pulses, outer bezel and static fallback still draw directly.
- The globe skips fully transparent layers during its entrance. Orbit letters use one canvas transform per visible glyph. Keep the shared scene in `src/features/home/contact-scene.ts` synchronized to the page clock for the scan, blink and pulse timing.
- `ContactSignal` owns the canvas size, pointer capture, theme, copy and visibility events. A worker loads the existing Space Mono and Geist Mono subsets before taking over the canvas. It draws directly into the transferred surface and stops requesting frames offscreen. If Contact comes within 120 px before the worker is ready, the page runs the same scene locally. Failed transfer or worker loss uses a fresh canvas. Reduced motion draws the complete still locally.
- Never put a mask, filter or opacity on `.home-sections` itself: the whole page then goes through an extra full-screen pass on every frame. The hero-to-page fade lives on the three things that reach into the overlap (see `--home-enter` in `globals.css`). Do not switch such a fade on and off from script either; a fast scroll back up reaches the hero before the script runs and shows a hard line.
- No `backdrop-filter` on anything at rest and invisible. At `opacity: 0` it is still a full pass per element, per frame.
- Measure at a real size (about 1707x840 at 1.5x) on an integrated GPU. A 1440x900 window at 1x hides most of the cost.

### Hero lens and two seam fixes

- The sky and video batch their shaders. Where parallel shader compilation is available, check for completion once per animation frame before requesting status and uniforms. Cancel on unmount or context loss. Keep the ordinary video and 2D sky available during startup. Upload chapter titles after both layout and shader setup are ready.
- Prepare the video shader at startup, but only size the full lens surfaces when drawing. In the narrow ivory layout copy only fresh video draws into the second canvas. Cancel video frame callbacks when the effect goes to sleep.

- `HeroLens.tsx` and `video-lens.ts` bend the black hole around the cursor. Both themes use a WebGL copy of the footage with the same point-mass lens as the sky. Keep the lens asleep until a fine pointer moves over the hero with motion enabled. The first upload of a poster can use a temporary 2D offscreen canvas at native image size to reduce conversion time. Fall back to the original image if that copy fails. Upload video frames directly and keep the existing frame cache.
- Star cells in `lens-sky.ts` fade to nothing before their edge and keep their halo round. Stretching the halo on fast scrolls drew tall glowing boxes clipped at cell edges.
- `.cosmos` starts 1.25rem below the top of the fade that covers it, and the fade is fully opaque for its first 2.5rem. With both starting on the same line a one pixel sliver of sky showed under the hero. `.home-hero::after` also melts the footage's bottom edge into the page colour.

### Light-mode parity and the phone pass

- Both themes get every effect. The hero lens canvas is rendered by `HeroVideoBackground` inside the media stack (above the video, under the theme washes); in the ivory hero it takes the footage's own filter, multiply blend and opacity and swaps with the video instantly, so nothing changes away from the cursor. Dust is gold light on dark and oxblood ink on ivory. Meteors run in both themes. Yuvraj's rule (2026-11-25): light mode is the same site in a light palette, never a reduced one.
- `HoverWaveText` and `SplitTextReveal` group letters by word (`.hover-wave-word`, `.split-text-word`) so narrow screens never break a line mid-word.
- `SplitTextReveal` samples the two Motion spring curves once, then uses CSS keyframes to stagger letters from 60 ms in 38 ms steps. The separate hover wave remains interactive. Start on the section reveal margin, rearm only below the viewport and keep a heading readable when returning from a later chapter. Reduced motion and pages without JavaScript keep the text visible.
- Below 1280px the header gains a soft veil once the page has scrolled, so page text no longer tangles with the floating controls.
- Phones: worlds drop their glow filter and redraw at 20 fps, the footer star's plasma repaints every third frame, contact icons sit in two rows of three, and touch tiles get a deeper scrim.

### Project cards and the solar system (2026-11-29)

- In reduced motion, draw the complete orrery once, then redraw only after a size, pixel density, theme or motion setting change. Skip the normal offscreen warmup since each partial draw would clear the still frame. Keep the backing store when a resize notification repeats its current dimensions.
- Cards at rest show their own cover at full strength (`.project-tile-cover`, 16:10 across the top), which melts into a solid panel behind the title and copy. Until 2026-12-25 the cover was a 26% wash under a dark gradient, and Yuvraj read it as cards that had not loaded. Stack labels always glow (gold in dark, laal in light); he asked for them to be lit without hover.
- Phone cards stay folded while the page loads. They open by themselves only when scripts are off, or after 5 seconds without them (`project-card-open-fallback`).
- Touch shows that same card. The full-card preview exists only for a mouse, so there is no in-view switching while scrolling.
- On pointer entry, keep the page coordinates for the circular reveal. Scrolling before the next frame changes the viewport coordinates of the card. The latest viewport coordinates drive the tilt and glare separately. Motion batches the bounds reads before it writes styles. Cancel pending samples when the pointer leaves or the card unmounts.
- The project glare fades completely at 204 px. Move its 410 px gradient within the clipped thumbnail using the full thumbnail as the percentage reference. The Experience spotlight also samples the last pointer position once per frame for each role.
- The entrance deals cards 50 ms apart with no blur. At 110 ms the last cards arrived almost three seconds late, and each blurred card was its own graphics pass.
- With a fine pointer and hover, the detail panel sits outside the grid flow. Animate an inset clip from the top edge and keep the text and hit area inside it. On touch keep the grid row expansion so the cards below make room. Preserve keyboard focus and the no-script fallback.
- The chapter starts the CSS animation on the inner wrapper. Once the first row reaches the middle of the viewport, keep the cards visible through Contact and on return. Rearm only after scrolling entirely above the chapter. A focused card must be readable immediately. Filtered results enter together. Motion still controls the outer wrappers during search.
- The hover detail panel is `.project-tile-extension-body`: a near-solid surface (anything more translucent lets the card beneath read through the text) that shares the card's lit border, with a hairline of light at the join, a brighter opening line, and a footer naming where the link goes. The surface lives on the body, not the collapsing wrapper, so a closed panel leaves no border behind. Its text fades in through `--description-in`, set in the same three places as `--description-row`.
- `Orrery.tsx` was rebuilt as a low-angle 3D system: perspective projection, depth-sorted star, worlds and comet, three-pass orbits that fall back on the far side, an asteroid belt, motion trails, a banded ringed giant, and a comet on a Kepler ellipse with its tail blown away from the star. `.orrery` is wide and low with a radial mask, so nothing is cut off. The earlier version drew near-circular orbits clipped by the canvas edge. Right after load, while still off screen, it draws each kind of mark once (`PIECES`, one per frame): the GPU builds a program for each on first use, and building all of them in the first visible frame froze a fast first scroll for about 300 ms. A new kind of mark needs its own entry there.

### Experience and navigation prompts (December 26, 2026)

- `ResumeLedger` starts the node, date and role at 140, 300 and 460 ms. Each role starts 280 ms after the previous one. Skills begin 700 ms into the wipe at 80 ms intervals. CSS uses the sampled Motion springs. A quarter of the way through the rail, finish all entrances together and keep them visible until the reader goes back above the chapter. The comet and node fills still follow scrolling in both directions. One resize observer measures the rail and all node centers. Measure the scroll range on the full ledger but write the two CSS offsets only to the rail so that role descriptions, skills and letters skip unnecessary style updates.
- The first-load hints wait 1.5 seconds longer before mounting. The stroke, text and bob delays decrease by the same amount. Scrolling past 60 px retires the hints and removes their timers and scroll listeners. Keep the desktop and compact versions on their existing breakpoints.

### Which rows animate on entry

- Both cascades finish at a scroll threshold. Keep the original clocks for every row that can appear before that threshold. `armEntranceRows` checks sibling offsets before entry, with 48 px of extra space for margins and glow. It skips only the entrance animation. Every item stays mounted, including its link, text, focus, hover effects and timeline node.
- In Experience, the last visible position is the viewport height plus the scroll offset a quarter of the way through the ledger range, measured relative to its top. Recalculate outside the chapter so an active animation never restarts during resize. Only `LedgerReveal` subscribes to the section context. Keep the inherited wipe delay stable through hidden, enter and shown. The spotlight is a clipped 368 px layer with the original gradient, which is transparent past 182 px. Move that layer without changing properties inherited by the text.
- In Projects the threshold is half the viewport height. Refresh the row selection when the grid is back below the viewport, including after a search. Motion keeps exiting wrappers in the DOM during their exit. Exclude them from row measurements. A filtered result still enters immediately without stagger, including cards previously below the cutoff.

### About text while offscreen

Keep the reading spring on the same scroll range even when the paragraph is outside the viewport. `ScrollReadText` tracks the last painted position separately. It resumes within 128 CSS px of the viewport and catches up before paint on return, even if the spring settled offscreen. A resize also checks visibility.

Only the words crossing the six-word sweep need intermediate inline values. `data-read` supplies the resting pose when a jump crosses a word in one frame. `data-moving` selects the word and its four layers for the existing one-word buffer. Keep the base copy readable until `data-motion-ready` is present, and retain the plain paragraph for reduced motion.

### Chrome, the compact header and reveal transforms

The fixed gradient belongs to the compact navigation below 1,280 CSS px. The exact complement of the desktop breakpoint matters at fractional widths. Keep the gradient at full width and 6.75rem tall with the original stops, pointer behavior and 320 ms fade. The 1 px rounded clip on `.site-navigation::before` prevented repeated long pauses on a high-density Chrome display. Moving the gradient into an absolutely positioned layer or trimming its bottom did not work. Check the menu and the gradient at the same time after resizing.

Use complete `translateY(...)` transforms for the eased fade-up, CTA, blur and Contact text reveals. Motion can hand these to the browser along with opacity. Release the transform with `transitionEnd` so the settled text has no extra stacking context. Keep the original numerical position and scale on the social springs. A spring can reverse mid-flight, and treating its compound transform as a single string changes how Motion interprets a resting scale. Keep the explicit reduced-motion path.

### Phone appearance and the boundary for repeat entrances

Keep the existing phone visuals unchanged in both themes. Match the CSS media queries to `PHONE_VISUALS_QUERY` so touch phones in landscape keep the original camera sampling, paired name shadows and 4.8 s blend, globe lettering and projected well grid. The bright ink uses an aria-hidden generated layer. The heading contains each line of the name once. Keep the desktop hero clip off phones and extend the compact navigation gradient 1 px past each phone edge so both clipped corners fall outside the visible area.

Use the last delivered intersection for each single-target observer. A downward jump and immediate reversal can deliver both entry and exit in the same batch. Suspend the offscreen and hidden-tab loops, cancel delayed work and discard stale worker output. Preserve the one-time orrery warm-up for first entry.

For both desktop and phones the desired behavior is to replay the existing entrances at either viewport edge, including the section titles, Experience and Projects. Preserve keyboard access, reduced motion, timing and the final readable state after a jump. Only enable additional replay when an alternating comparison in both themes shows no performance regression. The two trial versions failed that check. The performance branch keeps the established entrance timing and cutoffs. Titles can rearm when their chapter moves below the viewport, and jumping back into the middle of the list leaves the items readable. Full per-item replay in both directions remains an open request.

### Desktop Experience markers

Keep the reading band separate from the proximity check. The band controls opacity in either scroll direction. A second observer watches the stationary role boxes with a 56 px vertical margin for the glow and the body's negative margins. Outside it, `data-away` pauses the pulse and orbit and lets the row reach its final opacity without finishing an unseen transition. A quick reversal after a row crosses that margin can therefore return to a settled fade. Inside the margin, keep the existing 520 ms curve. The rail, comet, text, skills and row entrances use their existing timing.

Clear the observer queue and every `data-away` attribute when switching to `PHONE_VISUALS_QUERY`, reducing motion or cleaning up. Never apply the desktop rule to phones in either orientation. Check this by resizing an already scrolled page as well as loading each viewport directly.

A third replay trial applied the original keyframes at both edges within 88 px and let large jumps land directly on readable content. Keep that trial out of the app. All four paired desktop comparisons lost animation callbacks in both directions. The timings and per-animation counts are recorded in the Experience section of `docs/qa-step-34.md` and the local recording archive.

### Footer canvas and viewport replays

Keep the phone well's original ungrouped paths, 2D presentation on phone mounts, star resolution, update cadence, colors and motion. The shared texture math must return the same RGBA bytes for the same time and palette. A desktop well may take the finished worker bitmap directly. Test stale bitmap disposal, local recovery, reduced motion and browser pixel parity before changing its delivery path.

A fourth desktop replay trial used a rounded clipping window and opposing translations for the role wipe. It reduced some of the cost but still slowed card and role passes. Retain the existing entrances on phones and desktop. Keep full bidirectional replay pending a comparison that meets the performance requirement. See the footer frame delivery section in `docs/qa-step-34.md`.

### First pointer and the desktop scroll path

Start the hero WebGL lens at its measured size on the first resize notification. Preserve the existing fine-pointer, hover and motion gates and the full video or poster resolution. Avoid resetting either backing store when its pixel dimensions match. Keep the SVG strip cache conditional on a fine pointer with hover, normal motion and at least 900 px. In particular, a touch phone in landscape keeps the original rendering behavior.

In the fifth replay trial, native animation triggers replayed the headings, roles and cards at both edges but reduced Chrome throughput and left content temporarily invisible on direct jumps. The sixth trial saved some work on idle previews with an observer limited to 88 px around the viewport. It still reduced callback throughput in both directions. Neither met the no-regression requirement. Keep the original entrance timing and immediate readable jump behavior. See the desktop hero and scroll path measurements in `docs/qa-step-34.md`.
