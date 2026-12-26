# Project preview assets

These images are the covers on the Home project cards, at rest and on hover. New ones are 16:10 WebP. The rendered set is 1280 by 800.

The card shows the whole cover across its top and fades the lowest third into the copy panel, so keep the subject in the upper two thirds. Every card reads `/media/project-previews/<slug>.webp` unless its data marks another media item with `showOnArchiveCard`. Browsers cache these files for a day, so bump `PREVIEW_VERSION` in `ProjectGrid.tsx` when you replace one.

| Project | Asset | Source treatment |
| --- | --- | --- |
| Aletheia | `/media/project-previews/aletheia.webp` | 3D render: exact keywords and a cloud of meanings feeding one ranked list |
| Arcade | `/media/project-previews/arcade.webp` | Game library hero |
| Beyond Chat | `/media/project-previews/beyond-chat.webp` | 3D render: a chat turning into documents you keep |
| Axis | `/media/project-previews/axis.webp` | Orrery workspace |
| Dallas 3D City Model | `/media/project-previews/dallas-3d-city-model.webp` | Model overview |
| Lucca's Hair | `/media/project-previews/luccas-hair.webp` | Live public landing page |
| Chronos | `/media/project-previews/chronos.webp` | Public dashboard |
| Northstar | `/media/project-previews/northstar.webp` | Product landing page |
| Capital | `/media/project-previews/capital.webp` | Synthetic read-only demo data only |
| Register2Park Automation | `/media/project-previews/register2park-automation.webp` | 3D render: a filled form waiting for review beside the parked car |
| Personal Website | `/media/project-previews/personal-website.webp` | Live homepage |
| Atlas | `/media/project-previews/atlas.webp` | 3D render: a globe of crawled pages, lit where a page changed |
| Sticky | `/media/project-previews/sticky.webp` | Current app UI with the built-in fictional local demo fixture |
| Vision Lock | `/media/project-previews/vision-lock.webp` | 3D render: a moving ball locked while other objects are only detected |
| LegacyDiff | `/media/project-previews/legacydiff.webp` | 3D render of the app's team map: orchestrator, three specialists, human approval |
| JARVIS | `/media/project-previews/jarvis.webp` | 3D render: one assistant shared by a desktop and a phone |
| WorldState | `/media/project-previews/worldstate.webp` | 3D render: objects on a desk, with outlines where each was last seen |
| AWS Hack26 | `/media/project-previews/aws-hack26.webp` | Render of the project's own `machining-cell.blend`, centered |
| Studio | `/media/project-previews/frontend-lab.webp` | 3D render showing captures of the two published designs |
| Consult Your Community | `/media/project-previews/cyc-website.webp` | Live utdcyc.com homepage, captured 2026-12-25 |

`contact-sheet.webp` is a review artifact for comparing the full set. It should not be used as an individual project preview.

The renders are illustrations. They carry no metrics, and any words in them name real parts of the project. Their Blender scenes are in `assets/source/project-covers/`.
