import "server-only";

import { connection } from "next/server";

import { projectRandomizerSettings } from "@/data/project-randomizer";
import {
  getAllProjects,
  getFeaturedProjects,
  getPublishedProjects,
  getRandomizerPool,
  getProjectBySlug,
  sortProjects,
} from "@/lib/projects/projects";
import {
  mapSupabaseProjectRow,
  type SupabaseProjectWithRelations,
} from "@/lib/projects/project-mappers";
import {
  getSupabaseDataLayerConfig,
  type SiteDataSourceMode,
} from "@/lib/supabase/config";
import { createSupabasePublicClient } from "@/lib/supabase/public-client";
import type { Project, ProjectRandomizerSettings } from "@/types/project";

export type ProjectDataSourceName = "local" | "supabase" | "local_fallback";

export type ProjectsDataSourceStatus = Readonly<{
  mode: SiteDataSourceMode;
  source: ProjectDataSourceName;
  supabaseConfigured: boolean;
  reason?: string;
}>;

type PublicClient = NonNullable<ReturnType<typeof createSupabasePublicClient>>;

const SUPABASE_PROJECTS_SELECT = `
  *,
  project_links(*),
  project_media(*),
  project_detail_sections(*)
`;

function publishedQuery(client: PublicClient) {
  return client
    .from("projects")
    .select(SUPABASE_PROJECTS_SELECT)
    .eq("visibility", "published")
    .not("published_at", "is", null);
}

async function readRows(query: ReturnType<typeof publishedQuery>) {
  const { data, error } = await query;
  if (error) {
    throw new Error(`Supabase project read failed: ${error.message}`);
  }
  return ((data ?? []) as unknown as SupabaseProjectWithRelations[]).map(mapSupabaseProjectRow);
}

async function getSupabaseProjects(client: PublicClient): Promise<Project[]> {
  const projects: Project[] = [];
  let lastId: string | undefined;

  // Read until an empty page: the server may cap each page below our limit.
  while (true) {
    const query = publishedQuery(client).order("id").limit(100);
    if (lastId) query.gt("id", lastId);
    const page = await readRows(query);
    if (!page.length) return sortProjects(projects);
    projects.push(...page);
    lastId = page[page.length - 1].id;
  }
}

async function readProjects<T>(
  localRead: () => T,
  remoteRead: (client: PublicClient) => Promise<T>,
  unavailable: T,
): Promise<T> {
  const config = getSupabaseDataLayerConfig();
  if (config.mode === "local" || (config.mode === "auto" && !config.isConfigured)) {
    return localRead();
  }

  // Publication can change between requests. Let Next opt out of prerendering
  // before the SDK or the automatic-mode fallback can catch its render signal.
  await connection();

  try {
    const client = createSupabasePublicClient();
    if (!client) {
      throw new Error(config.reason ?? "Supabase public reads are not configured.");
    }
    return await remoteRead(client);
  } catch (error) {
    if (config.mode === "supabase") throw error;
    // The configured provider owns publication status. Bundled rows may have
    // been withdrawn, even on this instance's very first request.
    return unavailable;
  }
}

export function getAllProjectsData(): Promise<Project[]> {
  return readProjects(getAllProjects, getSupabaseProjects, []);
}

export function getPublishedProjectsData(): Promise<Project[]> {
  return readProjects(getPublishedProjects, getSupabaseProjects, []);
}

export function getFeaturedProjectsData(): Promise<Project[]> {
  return readProjects(
    getFeaturedProjects,
    async (client) => (await getSupabaseProjects(client)).filter((project) => project.featured),
    [],
  );
}

export function getPublishedProjectBySlugData(slug: string): Promise<Project | undefined> {
  return readProjects(
    () => {
      const project = getProjectBySlug(slug);
      return project?.visibility === "published" ? project : undefined;
    },
    async (client) => (await readRows(publishedQuery(client).eq("slug", slug).limit(1)))[0],
    undefined,
  );
}

export function getRandomizerPoolData(): Promise<Project[]> {
  return readProjects(getRandomizerPool, async (client) => {
    const settings: ProjectRandomizerSettings = projectRandomizerSettings;
    return (await getSupabaseProjects(client)).filter((project) =>
      project.randomizerEligible &&
      project.visibility === settings.defaultEligibleVisibility &&
      (settings.mode !== "curated_bucket" || settings.curatedBucketSlugs.includes(project.slug)),
    );
  }, []);
}

export function getRelatedProjectsData(project: Project): Promise<Project[]> {
  const relatedCount = 3;
  return readProjects(
    () => {
      const candidates = getPublishedProjects().filter((item) => item.slug !== project.slug);
      return [
        ...candidates.filter((item) => item.category === project.category),
        ...candidates.filter((item) => item.category !== project.category && item.priority === project.priority),
        ...candidates.filter((item) => item.category !== project.category && item.priority !== project.priority),
      ].slice(0, relatedCount);
    },
    async (client) => {
      const candidates = () => publishedQuery(client)
        .neq("slug", project.slug)
        .order("order_index")
        .order("featured_rank", { nullsFirst: false })
        .order("title")
        .order("id");
      const groups = [
        candidates().eq("category", project.category),
        candidates().eq("priority", project.priority),
        candidates(),
      ];

      const related = new Map<string, Project>();
      for (const group of groups) {
        // At most three candidates per group can contribute to the top three.
        // An unrestricted final group also includes null category/priority.
        let offset = 0;
        while (offset < relatedCount) {
          const page = await readRows(group.range(offset, relatedCount - 1));
          if (!page.length) break;
          for (const candidate of page) {
            related.set(candidate.slug, candidate);
            if (related.size === relatedCount) return [...related.values()];
          }
          offset += page.length;
        }
      }
      return [...related.values()];
    },
    [],
  );
}

export function getProjectsDataSourceStatus(): ProjectsDataSourceStatus {
  const config = getSupabaseDataLayerConfig();

  if (config.mode === "local") {
    return {
      mode: config.mode,
      source: "local",
      supabaseConfigured: config.isConfigured,
    };
  }

  if (!config.isConfigured) {
    return {
      mode: config.mode,
      source: config.mode === "auto" ? "local_fallback" : "supabase",
      supabaseConfigured: false,
      reason: config.reason,
    };
  }

  return {
    mode: config.mode,
    source: "supabase",
    supabaseConfigured: true,
  };
}
