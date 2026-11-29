# Website audit

November 29, 2026 • personal-website • main at `efc22c4`

## Local remediation

All 22 numbered findings were addressed in the working tree. The original findings below record the pre-fix state.

| Findings | Result and verification |
| --- | --- |
| 01 | Updated Next.js and its ESLint config to 16.4.6, Sharp to 0.35.6, the PostCSS override to 8.5.34 and both lockfiles. Root, production-only and video npm audits returned zero. The production app, Sharp image resize and Remotion bundle succeeded. |
| 02, 04–08 | The built manifest registers the admin proxy. Isolated Supabase SDK tests exercised token renewal, active and disabled admins, private redirect headers, same-origin current-session logout and provider failure. Request tests cover the 32 KiB JSON limit, media type, encoding size and URL minimization. |
| 03 | Tested a private page load, a queued initialization interrupted by a private route, public pageviews across navigation and private page-leave suppression with a local analytics sink. Analytics strips query strings and fragments. |
| 09–12 | All 26 sitemap URLs loaded. All 24 project social-image URLs resolved to PNGs. The unavailable project view returned HTTP 404. Local draft, remote-only and withdrawn project fixtures checked the boundaries across Home, metadata, project detail and sitemap. |
| 13, 19 | In Codex's browser the first Home click from Projects produced `/#top` and reached zero scroll. Reload and Back preserved the intended fragments. Mobile Escape closed the menu and restored keyboard focus. |
| 14–18, 21–22 | Tested newsletter tab focus, the signup shortcut, opening the seal with Enter, clipboard failures and cleanup, unwritable storage and WebGL failure. The newsletter return now requires a browser receipt matched to signed Kit activation and newsletter-form events. Verified returns use the original confirmation screen. Provider setup is documented in docs/mail-confirmation.md. |
| 20 | Reconciled the project guidance with the existing visible ivory-graded video. Both dark and light retained their hero assets and appearance. |

Final local checks passed for `npm run build`, `npm run typecheck`, `npm run lint` and 25 repository tests. Compared the original and updated builds in Codex's browser at 390, 768, 1280 and 1920 pixels. Checked Home in both themes plus project and mail layouts. The measured views had no horizontal overflow. Measurements of total document height during initial rendering varied between samples. These checks were not a pixel-by-pixel comparison of animated frames.

Supabase and analytics tests used fixtures. Live account sessions, real newsletter delivery and campus-network access were outside the local verification. No commit, push or deployment was made.

## Fix first

| ID | Priority | Finding and evidence | Recommended repair and acceptance check |
| --- | --- | --- | --- |
| 01 | High | The app pins Next.js 16.2.10 in `package.json`. npm reports a critical rating for this package. The production dependency tree has seven flagged packages in total. | Test the registry's suggested 16.4.6 update in isolation, align eslint-config-next, refresh the lock, rerun the audit and exercise cookie rewrites, image handling, admin redirects and project pages. Review remaining transitive findings separately. |
| 02 | High for configured admin sessions | The admin refresh proxy in `proxy.ts:24` sits outside the `src` tree containing the app. The production build emitted a bundle but listed no Proxy route and registered no middleware in its routing manifests. Server-component auth relies on the proxy to persist refreshed cookies. The page still performs its own claims and active-admin checks. | Place the proxy alongside `src/app` at `src/proxy.ts`. Check registration after build, then verify that an expiring test session survives refresh and an inactive user is denied. |
| 03 | Medium | The root layout mounts PostHog on admin pages. With a configured key, `src/components/analytics/PostHogAnalytics.tsx:125` loads the SDK before applying route exclusions. Automatic page-leave capture is enabled at line 68. Public pageviews explicitly include the entire URL at line 133. Query parameters and fragments can enter analytics. | Limit initialization and outgoing events to public routes. Strip parameters and fragments from URL properties before transmission. Check a direct admin load and a public-to-admin transition with a test analytics sink. Actual production payloads were not inspected. |
| 04 | Medium | `src/app/api/submissions/route.ts:64` buffers and parses the request before enforcing field sizes or checking backend availability. Its media-type check at line 49 accepts substring matches. Oversized email and website fields still reach secondary validators in `src/lib/submissions/validation.ts:120`. | Enforce a small total byte budget while reading, reject excess with 413, parse the media type exactly, and skip further checks on oversized fields. Test normal submissions and boundary-sized fixtures locally. Deployment-side limits remain unverified. |
| 05 | Medium | `src/app/admin/logout/route.ts:5` changes session state on GET. The link in `src/features/admin/AdminSignOutButton.tsx:3` invokes default global sign-out and the route redirects as though logout succeeded even on SDK failure. | Use a same-origin POST form and a 303 redirect. Explicitly choose current-session scope for ordinary sign-out and handle provider failures. Check GET is inert and a second signed-in device stays signed in. |
| 06 | Medium | The cookie adapter in `proxy.ts:47` ignores the cache headers supplied by the installed Supabase SSR SDK during refresh. The callback and logout paths also lack an explicit private/no-store policy on their own redirects. | Forward SDK response headers and explicitly mark session-changing redirects private and non-cacheable. Verify response headers with a disposable authenticated session. Shared-cache exposure was not observed. |

The full root audit reported 18 flagged packages including development dependencies (1 critical, 7 high, 9 moderate, 1 low). Its production subset reported 1 critical, 3 high, 2 moderate and 1 low. The independent video-tooling lockfile reported 9 high and 1 moderate. These counts include transitive packages and overlap. They do not establish that an advisory is reachable through the deployed site. For example, the reviewed ImageResponse advisory requires attacker-controlled SVG input on the Node implementation. The project image route uses Edge and the root image uses fixed content. [Maintainer advisory](https://github.com/vercel/next.js/security/advisories/GHSA-vcvr-r3jv-pc5j)

## Other findings

| ID | Impact | Evidence and repair |
| --- | --- | --- |
| 07 | Submission privacy | `src/app/api/submissions/route.ts:119` persists the raw referrer up to a length limit. Source paths may also carry queries or fragments. Keep the minimum routing information needed, normalize first-party paths and drop credentials, query and fragment before storage. |
| 08 | Admin navigation | `src/lib/supabase/auth.ts:78` accepts same-origin paths beginning with the letters `/admin`, including the login page and unrelated paths. Allowlist the actual dashboard destination. No cross-origin redirect was established. |
| 09 | Broken project links appear healthy | A nonexistent slug returned HTTP 200 from the local production server. `src/app/(site)/projects/[slug]/page.tsx:71` renders the unavailable view normally. Preserve the view in a route-level not-found component and verify the actual response is 404. |
| 10 | Future draft visibility | The detail guard in the same page at lines 58 and 71 excludes hidden records but also needs to require published visibility. No draft-visibility rows were present locally. Test a private fixture against both the page and its metadata. |
| 11 | Inconsistent project catalog | `src/features/home/HomeSections.tsx:173`, `src/lib/seo/routes.ts:13`, project static params and the project OG route at line 32 read local data while detail pages use the configured source. A changed remote catalog can produce stale cards, sitemap entries or previews. Use the same published-data boundary and test remote-only and withdrawn project fixtures. |
| 12 | Sitemap omission | `src/config/seo.ts:38` omits the canonical indexable mail route. Confirmed in the generated sitemap. Include `/mail` and verify it appears once. |
| 13 | Home URL after a first click | In the in-app browser, opening `/projects` landed at its Home section. One Home click scrolled from roughly 3,753 px to zero, but the resulting URL was `/#home-projects-preview#top`. The rendered Home link itself was `/#top`. Trace fragment handling across the redirect and client navigation. Test the final URL, reload, and Back in both themes. |
| 14 | Screen-reader access to newsletter signup | `src/features/mail/EnvelopeCenterpiece.tsx:434` places the desktop open button inside an aria-hidden ancestor. The form can receive focus behind the sealed envelope. Hide only decoration, make the unopened form inert, then move focus into the opened letter. |
| 15 | Keyboard selection on Mail | `src/features/mail/MailPage.tsx:114` changes the selected tab on arrow keys without moving keyboard focus. Move focus with selection and check arrows, Space, Enter and Tab. |
| 16 | Mail signup shortcut | `src/features/mail/MailPage.tsx:269` links to the letter panel without selecting it. At widths with tabbed panels the destination stays hidden. Activate the panel before scrolling or focusing it. |
| 17 | Clipboard feedback | `src/features/home/ContactSection.tsx:119` ignores a false return from the fallback copy command, then announces success. An exception can leave the temporary textarea behind. Check the boolean, remove the node in a finally block, and emit success only after a successful copy. |
| 18 | Cursor preference | `src/components/theme/CursorTrailToggle.tsx:13` rereads persistent storage after a failed write. In read-only storage environments this overwrites the new in-memory setting. Keep the session preference authoritative after storage failure and exercise that case. |
| 19 | Mobile navigation keyboard dismissal | `src/components/layout/SiteNavigation.tsx:311` has no Escape dismissal and focus return for the open panel. Close on Escape and return focus to the menu button. |
| 20 | Light-mode media requirement | `src/features/home/HomeLight.tsx:18` mounts the Singularity video via `HeroVideoBackground`. The light-cookie production response contained the dark poster and video sources. This conflicts with the written light-mode media rule, while current implementation comments describe the effect as deliberate. Reconcile the intended appearance before changing rendering. |
| 21 | Newsletter confirmation accuracy | `src/app/mail/page.tsx:16` derives the “you're in” screen solely from a query flag. A bookmark or manually opened URL can show confirmation regardless of subscription state. Treat it as an informational return screen or verify confirmation with the provider before asserting membership. This flag does not grant subscriber access. |

| 22 | Hero performance fallback | `src/features/home/HeroLens.tsx:29` allows initialization to continue when WebGL is unavailable. While the pointer is over the hero, line 121 keeps scheduling animation frames even when the renderer cannot draw. Exit early if initialization fails and stop scheduling when the renderer is permanently unusable. |

## Browser hardening

A HEAD request to the public homepage returned HTTP 200 with HSTS. That response omitted Content-Security-Policy, X-Frame-Options and X-Content-Type-Options. Choose an appropriate framing policy and enable nosniff. Inventory the Kit signup embed, PostHog, Vercel scripts and inline theme bootstrap before testing a report-only CSP. Check the admin responses independently. This observation alone does not establish script injection.

## Verification and scope

- Passed `npm run build`, `npm run typecheck`, `npm run lint`, and all 19 discovered Node tests using `node --experimental-strip-types --test`.
- Ran `npm audit --json`, `npm audit --omit=dev --json` and `npm --prefix video audit --json`. Dependency remediation is pending.
- Started the production build with `next start` on loopback. Home, Mail, and all 24 project URLs returned HTTP 200. The legacy Projects redirect returned 308. Theme-cookie requests selected the expected dark and light page markup. Verified the first Projects-to-Home click in Codex's in-app browser.
- All 24 local slugs were unique. Checked literal local media, image, AI brief and font references against files. Reviewed auth guards, server-only service access and checked-in RLS migration. The migration enables RLS on its tables.
- Production Supabase policies, authenticated token renewal, newsletter delivery, traffic logs, provider-side request limits, real devices and campus-specific reachability remain unverified. This audit did not submit data, alter provider settings, update dependencies or exercise exploits.
