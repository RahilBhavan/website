# Textbook library

Design owner is Proofline 1.0.0, the system selected for Rahil Bhavan's portfolio and research. The shelves use physical depth to distinguish covers from the catalogue. Each cover is a link and its book number matches the catalogue. Cover colors identify subjects and carry no numerical meaning.

## Website collection

`/textbooks` reads the legacy catalogue, the Strategy companion, and the separately curated public editions in `src/data/textbook-editions.json`. The public edition has 41 titles. The urlscan-related reader is retired from the catalogue, generated routes and published textbook assets. The catalogue shows every book when JavaScript is disabled. Search and subject filtering run locally when JavaScript is available. Hover and keyboard focus lift the cover, with instant feedback when reduced motion is enabled.

## Local collection

The local edition adds selected HTML books, PDFs and Markdown courses to the same catalogue. It preserves the HTML book bundles and builds linked reading pages for the selected Markdown chapters. Its website entries open their existing public reader URLs. Local records, source receipts and imported files live under the owner's private data directory outside this repo and the website build.

To add a local book, edit `~/.local/share/rahil-textbook-library/books.json`. Give it a unique `slug`, `title`, `subject`, `description`, source directory in `source`, entry path relative to that directory in `entry`, and `format` of `html`, `pdf`, or `markdown`. Set `bundle` to include the source's reader assets, or list the selected files in `files`. `rebase` updates HTML links to nearby source files when the archived path differs.

From the website repo, run:

```sh
bun run build
node scripts/textbooks/export-local-library.mjs
```

Open `~/.local/share/rahil-textbook-library/site/index.html`. Keep the adjacent book folders with it. A few source editions use browser features that need HTTP. To open the local edition through loopback, run this from the same computer:

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory ~/.local/share/rahil-textbook-library/site
```

Use `receipt.json` beside the local site to locate originals and compare their entry-file hashes. The build uses curated snapshots in `src/textbook-editions/` and `public/textbooks/library-editions/`. It has no dependency on the local archive. [Source entry checksums and page counts](textbook-edition-sources.json) identify the imported reading editions. They omit authoring records, personal attempt logs, internal reviews and local machine references. MECG uses the editable teaching chapters as a public HTML edition. The Boat, System Design and Investment Banking Recruiting readers keep their interactive exercises.

## Investment Banking Recruiting

The [current reader](https://www.rahilbhavan.com/textbooks/recruiting-ib) uses the original catalogue entry. Its landing page lives in `src/textbook-editions/recruiting-ib.html`. The remaining pages, search data and exercises live under `public/textbooks/library-editions/recruiting-ib/v2/`. The previous landing page is now `first-edition.html` one level up. Existing first-edition chapter and exam URLs still work.

The public edition links to 96 readings on their publishers’ websites, using PDF page numbers and web passage locators where available. Keep downloaded source copies out of this directory. The book’s own downloads are the three study volumes, the blank and solved Northline spreadsheets, and an optional Python checker served as plain text. The checker runs on the reader’s computer. No workbook upload is required.

After updating this snapshot, run `bun run check` and `bun run test:e2e`. The IB tests check links between chapters, the reading catalogue, search boundaries, the diagnostic feedback step and the DCF example.

## Verification

The website build passed its 14 unit tests and internal-link scan. Chromium opened all 12 website reader routes and resolved each of the 30 local reader entry files. The browser checks exercised combined filters, reset, keyboard opening, reduced motion, a no-JavaScript catalogue, the Boat reader and its labs, one recruiting reader and one rendered Markdown course. The exact desktop and phone renders were inspected. Viewports covered 320, 390, 768, 1024 and 1440 pixels.

Minimum calculated contrast across the sampled cover and interface text roles was 6.02:1. The exact website catalogue HTML SHA-256 was `7fac81f3e399ad80ae03d4d28e71c534dc0935989838264ba2b38a84705e798b`. The 41-book release uses the same Proofline library and preserves the local archive separately. Browser checks cover the 41 catalogue destinations, book navigation, the retired route and its old assets, search and filters, and phone-width reading.
