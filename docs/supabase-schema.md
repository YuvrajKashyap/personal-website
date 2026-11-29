# Supabase Schema

## 1. Purpose

Step 29 creates the Supabase schema foundation for the personal website without connecting the frontend to Supabase yet.

The schema prepares for:

- Public reads of approved published content.
- Future admin editing.
- Future Contact, Services, and Collaborate submissions.
- Future audit/history tracking.
- Migration from local typed content into database-backed content.

## 2. What Step 29 Created

- A local Supabase migration file.
- A Supabase runbook in `supabase/README.md`.
- Environment variable placeholders in `.env.example`.
- Documentation for table groups, RLS, public/admin boundaries, and future setup.

The app still reads local content from `src/data` and `src/features`.

## 3. Local Migration Location

Migration:

```text
supabase/migrations/20260620165000_initial_schema.sql
```

The migration is intended to be applied to a real Supabase project later through the SQL Editor or a linked Supabase CLI.

## 4. Table Groups

The schema includes:

- Admin, settings, and social link tables.
- Project tables.
- Page content tables.
- Tracker tables.
- Future submissions table.
- Audit/history table.

## 5. Projects Tables

Project content is split across:

- `projects`
- `project_links`
- `project_media`
- `project_detail_sections`
- `project_randomizer_settings`
- `project_randomizer_items`

This mirrors the local project model while keeping links, media, detail sections, and randomizer behavior separate enough for future admin editing.

Public reads are limited to published projects and verified/ready related records.

## 6. Page Content Tables

Page content uses:

- `content_pages`
- `content_blocks`

These tables can support About, Experience, Tracker, Services, Collaborate, Contact, and future flexible content blocks without creating a separate table for every visual component.

Public reads require published pages, published blocks, and `is_public = true`.

## 7. Tracker Tables

Tracker-specific public signal tables include:

- `tracker_status_cards`
- `tracker_focus_areas`
- `tracker_operating_pillars`
- `tracker_roadmap_items`

Every public tracker-style value should keep a source label when it could be mistaken for live or connected data.

## 8. Submissions Table

`submissions` exists for Contact, Services, Collaborate, and general submissions.

Public direct inserts are intentionally disabled.

Step 32 adds validated insert behavior through `/api/submissions` without adding browser Supabase writes.

## 9. Admin Users Table

`admin_users` maps future admin access to Supabase Auth:

- `user_id` references `auth.users(id)`.
- `role` supports `owner`, `admin`, and `editor`.
- `status` supports `active`, `invited`, and `disabled`.

The migration does not seed an admin user. The first admin should be inserted manually only after the correct Auth user id is known.

## 10. Site Settings And Social Links

`site_settings` stores global settings with an `is_public` boundary.

`social_links` stores verified public links and future contact channels with:

- `verified`
- `needs_review`
- `unavailable`

Only verified public social links are publicly readable.

## 11. Audit Log

`content_audit_log` prepares for future admin history.

After the permissions migration, active owners and admins can read audit history. Database triggers record each tracked row mutation and flag the entry with `database_recorded`. Older entries retain a false flag. Trigger entries contain the operation, table, row ID, database timestamp and authenticated actor when present. Private message bodies stay out of these entries.

## 12. RLS Strategy

Every table has RLS enabled.

The migration defines:

- `public.is_site_admin()`
- `public.is_site_owner_or_admin()`
- Public read policies for safe published/public records.
- Admin management policies for authenticated active admin users.
- No public write policies.

The helper functions use locked `search_path` and restricted execute grants.

## 13. Public Read Boundaries

Public users can read:

- `site_settings` where `is_public = true`
- `social_links` where `is_public = true` and `status = verified`
- `projects` where `visibility = published` and `published_at` is set
- verified project links for published projects
- ready project media for published projects
- public project detail sections for published projects
- active randomizer settings and enabled randomizer items tied to published eligible projects
- published public content pages and blocks
- public tracker rows

Public users cannot read:

- `admin_users`
- `submissions`
- `content_audit_log`

## 14. Admin Write Boundaries

Authenticated active site admins can manage:

- site settings
- social links
- projects
- project links
- project media
- project detail sections
- randomizer settings and items
- content pages and blocks
- tracker rows

Active owners and admins can read submissions and update their processing status. Only owners can delete submissions. Owners and admins can manage non-owner memberships. Changes to owner memberships require an owner or a privileged database operator. Once the first active owner exists, membership changes must preserve at least one active owner.

## 15. Step 32 Submissions Boundary

`submissions` remains locked from public direct writes:

- no anon `insert` grant
- no public insert policy
- no email or CRM integration

Step 32 adds:

- `/api/submissions` as the public POST endpoint
- server-side validation
- honeypot spam friction
- server-only Supabase insert helper
- Contact, Services, and Collaborate forms
- disabled no-env behavior when server keys are missing

The server route uses a server-only key if configured. The browser never imports the Supabase write client.

## 16. Environment Variables

`.env.example` includes placeholders only:

```text
SITE_DATA_SOURCE=local
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SECRET_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_PROJECT_REF=
```

Real values belong in `.env.local` and Vercel environment variables later. `.env.local` must stay untracked.

The service role key is server-only and must never be exposed to browser code.

Step 32 uses `NEXT_PUBLIC_SUPABASE_URL` plus `SUPABASE_SECRET_KEY` or the legacy `SUPABASE_SERVICE_ROLE_KEY` only inside server-only submission code.

## 16.1 Step 30 App Data Layer

Step 30 connects the public app to a data-source abstraction for project reads.

- `src/lib/supabase/config.ts` reads safe public env values and `SITE_DATA_SOURCE`.
- `src/lib/supabase/public-client.ts` creates a public read client only when configured.
- `src/lib/supabase/database.types.ts` contains minimal project-table types until generated types are available.
- `src/lib/projects/project-data-source.ts` reads project data through local fallback or Supabase.
- `/projects` and `/projects/[slug]` now consume the data-source helpers.
- Public Supabase reads target `projects`, `project_links`, `project_media`, and `project_detail_sections`.
- Public reads rely on RLS and select published project records only.
- No public writes, submissions inserts, admin auth, or service-role client were added.

Schema application is still pending unless a real Supabase project is manually created and migrated later.

## 16.2 Step 31 Admin Auth Foundation

Step 31 adds Supabase Auth and admin dashboard code on top of the existing schema.

- Admin authorization uses `admin_users`.
- The authenticated user must have a matching `admin_users.user_id`.
- The matching row must have `status = active`.
- Server authorization uses Supabase Auth `getClaims()` and then checks `admin_users`.
- No hardcoded admin email bypass exists.
- No admin user is seeded by code or migration.
- No service-role runtime client was created.

No new RLS migration was required in Step 31 because the Step 29 migration already allows:

- active admins to read admin user rows through `public.is_site_admin()`
- authenticated users to read their own `admin_users` row through `user_id = auth.uid()`

First admin setup is still manual:

1. Create the Supabase Auth user.
2. Get the Auth user id.
3. Insert a matching `admin_users` row manually.
4. Set the row status to `active`.
5. Use `/admin/login` to request the magic link.

Remote schema application remains pending unless the real Supabase project has been created and migrated outside this repository.

## 17. Manual Setup Instructions

If project access is not available to Codex:

1. Create a Supabase project named `personal-website` or `yuvraj-personal-website`.
2. Open SQL Editor.
3. Paste and run `supabase/migrations/20260620165000_initial_schema.sql`.
4. Confirm all required tables exist.
5. Confirm RLS is enabled on every table.
6. Confirm `submissions` has no public insert policy.
7. Put real env values in `.env.local` and Vercel only when the assigned connection step begins.
8. Keep the service role key server-only.
9. Create the first admin manually only after the correct Supabase Auth user id is known.

## 18. Deferred Work

Step 30 can connect the app data layer and decide local fallback behavior.

Step 31 can build admin auth and protected server boundaries if assigned.

Step 32 adds server-routed form submission behavior.

This step does not add admin submissions review, email delivery, CRM routing, storage upload UI, analytics, cron jobs, or integrations.

## 19. Anti-patterns

- Committing Supabase secrets.
- Exposing service role keys to browser code.
- Disabling RLS to make reads easier.
- Adding public write policies without a specific assigned security decision.
- Marking `needs_review` links or media as verified.
- Moving public pages from local content to Supabase without an assigned data-layer step.
- Creating fake submissions or fake admin behavior.
- Building admin UI before auth and server boundaries exist.
- Writing to `submissions` directly from browser components.
- Adding a public insert policy without a specific assigned security decision.
