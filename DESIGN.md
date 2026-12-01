# Proofline on Rahil Bhavan's website

design-owner: Proofline 1.0.0 because Rahil selected it for his portfolio and research on November 16, 2026.

The governing kit is `brand-systems-lab/output/rahil-proofline/SYSTEM.md` on the processing host. This replaces the retired yellow/charcoal identity. The kit's acceptance does not approve this website revision; this exact implementation remains design review pending until Rahil reviews it.

## Site rules

Reading stays on paper `#F4F5EF` with green ink `#142E28`, secondary text `#466357` and citrus `#DFFF5E` for filled actions and the masthead mark. The paper reading surface stays the same regardless of operating-system theme. Archivo variable 850–900 owns display headings; IBM Plex Sans 400/600 owns reading. Plex Mono remains for code and tabular values.

The green masthead uses the original rb. mark on a citrus surface and the full name. Research is an editorial category, not a separate identity or slogan. The home page uses the kit's test-bench illustration as a decorative metaphor, never as measured data. Production PNGs preserve the kit's licensed typography without embedded base64 font files. No motion is required for reading or navigation; the 3D bench below is an enhancement.

Home: a large name and introduction, then **Receipts**: every project written as the question it tried to answer, with its status, result and a closed "How it was checked and what is still open" disclosure. Questions and probe numbers live in `src/data/receipts.json`; every value is copied from the project's own `result`/`verification` frontmatter, and questions reuse the linked post title where one exists. The build fails if a project has no entry. Topic chips and search filter the list; without JavaScript every receipt shows and the controls stay hidden. A Workbench band on ink holds the rack-current tool (a slice of Datacenter Math, with its assumption and check stated beside the result), followed by writing, textbooks and contact. Mobile stacks the same content and shows each receipt's numbers inline instead of the readout.

## 3D test bench

The right column of the hero and receipts is a sticky stage holding a three.js version of the kit's test bench (`src/scripts/bench3d.ts`). It has one specimen card per receipt, numbered as in the list, and a gantry probe that lifts, travels to the selected card and drops onto it. Cards hidden by a filter sink into the bench. Pointing at or focusing a receipt selects it; pointing at a card previews it and clicking scrolls to its receipt. A mouse drag turns the bench up to about 30°. Below it, an ink readout shows the selected receipt's numbers in citrus.

The scene uses flat Proofline colours (no lighting) with ink edges, so it reads as the illustration rather than a render. It renders only while something moves: no idle motion. With reduced motion every move is instant. The cards and probe are a navigation metaphor, never data encoding: card size and position carry no value. three.js loads lazily (about 130 kB gzipped) only when WebGL exists and the stage scrolls into view. "Flat view" swaps the canvas for the static illustration and is remembered. Without WebGL (including CI's headless Firefox) the static illustration stays, and the readout and list still work.

Shared textbook reading chrome uses the same reading typography and palette. Imported source fragments, original screenshots, embedded project demos and standalone tools retain their own models and semantic figure colours; this revision does not imply those source artifacts were redesigned or revalidated factually. No financial data or numerical encoding changed.

## Share cards

`bun run og` regenerates home, finance, project and writing images from the existing source metadata. They use green surfaces, paper type and citrus emphasis, with Archivo titles and Plex Sans summaries. Cards supplied by projects through explicit `ogImage` remain source artifacts. The renderer retains the title/body/footer overflow check.

## Verification

Run `bun run check`, `bun run og`, and `bun run test:e2e`. The built-site smoke suite checks desktop and phone layouts, failures and navigation. For the extra 320px, reduced-motion, dark-OS and font checks, serve the build on 4396 with `node scripts/serve-dist.mjs 4396`, then run `node scripts/proofline-review.mjs`. Its diagnostics and screenshots are generated under `.generated/proofline/`.

Inspect the exact screenshots and representative share cards at full size and phone scale. Check contrast, visible keyboard focus, search/filter interactions and long titles. Neither CI nor these checks authorizes publication. Historical review documents describe older revisions only.
