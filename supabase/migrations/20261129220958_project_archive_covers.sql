alter table public.project_media
  add column show_on_archive_card boolean not null default false;

-- Preserve the explicit selections already published by the local catalog.
update public.project_media as media
set show_on_archive_card = true
from public.projects as project
where media.project_id = project.id
  and media.status = 'ready'
  and (project.slug, media.src) in (
    ('legacydiff', '/media/projects/legacydiff/orchestration.webp'),
    ('aws-hack26', '/media/projects/aws-hack26/technician-console.webp')
  );
