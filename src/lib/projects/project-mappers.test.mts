import assert from "node:assert/strict";
import test from "node:test";

import type {
  Json,
  SupabaseProjectMediaRow,
} from "../supabase/database.types";
import type { Project } from "../../types/project";

const { mapSupabaseProjectDetailSectionRow, mapSupabaseProjectMediaRow } =
  await import(new URL("./project-mappers.ts", import.meta.url).href) as typeof import("./project-mappers");
const { toProjectTileData } = await import(
  new URL("../../features/home/project-tile-data.ts", import.meta.url).href
) as typeof import("../../features/home/project-tile-data");
const { projects } = await import(new URL("../../data/projects.ts", import.meta.url).href) as {
  projects: Project[];
};

function section(body: string | null, items: Json) {
  return mapSupabaseProjectDetailSectionRow({
    id: "section",
    project_id: "project",
    title: "Design",
    section_key: "design",
    sort_order: 0,
    created_at: "",
    updated_at: "",
    is_public: true,
    body,
    items,
  });
}

test("item-only and mixed detail sections retain ordered plain text", () => {
  const items = ["First", 4, {}, null, " ", "Second", "First"];
  assert.deepEqual(section(null, items).items, ["First", "Second", "First"]);
  assert.equal(section("Summary", items).body, "Summary");
  assert.deepEqual(section("Summary", items).items, ["First", "Second", "First"]);
  for (const empty of [null, [], {}, "invalid"]) {
    assert.equal(section("Summary", empty).items, undefined);
  }
});

test("local and database archive covers agree for selected and unselected media", () => {
  for (const project of projects) {
    const media = project.media.map((asset) => {
      const row: SupabaseProjectMediaRow = {
        id: "media",
        project_id: project.id,
        type: asset.type,
        src: asset.src ?? null,
        alt: asset.alt,
        theme: asset.theme ?? "both",
        status: asset.status,
        note: null,
        sort_order: 0,
        created_at: "",
        updated_at: "",
        show_on_archive_card: asset.showOnArchiveCard ?? false,
      };
      return mapSupabaseProjectMediaRow(row);
    });
    assert.equal(
      toProjectTileData({ ...project, media }).archiveCover,
      toProjectTileData(project).archiveCover,
      project.slug,
    );
  }
});
