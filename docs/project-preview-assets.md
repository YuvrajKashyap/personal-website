# Project preview assets

These images are the covers on the Home project cards, at rest and on hover. New ones are 16:10 WebP. Show a recognizable task in the product and its outcome at card size. Prefer a real screenshot. When the interface is too dense, a compact rendering can use the project's real inputs and outputs. Record the source and any layout changes below.

When proposing multiple directions, render each option at card size so Yuvraj can compare them before choosing. Keep the focus on a product demo. Skip presentation slides, promotional artwork and neon effects.

Future idea, pending a separate request after the static covers are chosen. Each project could have a 20–30 second demo in the style of the Eon walkthrough. About 1.5 seconds of continuous hover would start playback inside the card. Leaving would restore the cover.

The card shows the cover across its top and fades the bottom into the copy panel. For demos with important details near the edges, `FULL_FRAME_PREVIEWS` in `ProjectGrid.tsx` keeps the full 16:10 frame on hover and keyboard focus. Every card reads `/media/project-previews/<slug>.webp` unless its data marks another media item with `showOnArchiveCard`. Browsers cache these files for a day, so bump `PREVIEW_VERSION` when you replace one.

| Project | Asset | Source treatment |
| --- | --- | --- |
| Aletheia | `/media/project-previews/aletheia.webp` | Deep green Search Lab preview with the first paper selected in mint. The query, top three papers, elapsed time and selected document's BM25, dense, RRF and reranker scores come from the same public `hybrid_rerank` run in `apps/web/public/demo-data/search-scenarios.json`. The compact score panel is specific to the thumbnail. |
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
| Atlas | `/media/project-previews/atlas.webp` | Custom crawl explorer demo. Atlas extracted 22 links and 17 headings from a local HTML rendering of the Next.js Fetching Data guide. Four links are shown, with Streaming selected. The local demo served 82 docs and used SQLite for indexing. |
| Sticky | `/media/project-previews/sticky.webp` | Current app UI with the built-in fictional local demo fixture |
| Vision Lock | `/media/project-previews/vision-lock.webp` | Custom overlay on a generated tennis still processed by the local Vision Lock engine. YOLO-World detected the player, cap, racket, ball, two shoes and two wristbands. The inset shows the selected ball (BoT-SORT #4), detector confidence and SigLIP 2 crop score. These scores are for that frame only. Keep the full image on hover so the ball stays visible. |
| LegacyDiff | `/media/project-previews/legacydiff.webp` | Compact rendering of the Lab's light team map using the app's logo, theme and tool connections. Agent timings and findings come from the recorded Nemotron run `4eadfb7c` in `docs/evidence/live-nvidia-2026-11-08.json` in LegacyDiff. The synthetic day-30 case shows the refund change from $100 to $0. Human review remains pending. |
| JARVIS | `/media/project-previews/jarvis.webp` | Coded desktop and phone mockup on a generated hardware background. The question leaves the numbers on screen. The scripted reply uses the highlighted burn, current altitude and target to diagnose the shortfall. For a circular 400 km orbit and an instantaneous prograde burn, the two-body calculation gives a 765 km apogee at +100 m/s and an 800 km apogee at approximately +109.3 m/s. The diagram is schematic. Physical iPhone testing is pending. Keep both devices visible on hover. |
| WorldState | `/media/project-previews/worldstate.webp` | The split shows the same desk from one camera position. The left half shows a subsampled point cloud from sensor measurements. The right half shows relative depth estimated by Depth Anything V2 Small from the color frame alone. The divider is part of the static thumbnail. |
| AWS Hack26 | `/media/project-previews/aws-hack26.webp` | Render of the project's own `machining-cell.blend`, centered |
| Studio | `/media/project-previews/frontend-lab.webp` | 3D render showing captures of the two published designs |
| Consult Your Community | `/media/project-previews/cyc-website.webp` | Live utdcyc.com homepage, captured 2026-12-25 |

`contact-sheet.webp` is a review artifact for comparing the full set. It should not be used as an individual project preview.

WorldState uses the [TUM RGB-D SLAM Dataset and Benchmark](https://cvg.cit.tum.de/data/datasets/rgbd-dataset) by J. Sturm, N. Engelhard, F. Endres, W. Burgard and D. Cremers (2012), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), via Open3D. The demo uses a cropped, reprojected scan and a color map of the model prediction. Retain the credit and license in the WebP metadata when replacing this export.

The older 3D illustrations have Blender scenes in `assets/source/project-covers/`. The demo covers above use the inputs, results and layouts described in the table.
