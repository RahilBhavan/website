// Build the owner's file-based reading room outside the website's deployable tree.
import { createHash } from 'node:crypto';
import { lstatSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse, parseFragment, serialize } from 'parse5';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { publicBooks, featuredShelf, catalogueBooks, subjectOptions } from '../../src/lib/textbook-library.mjs';

const home = homedir();
const collection = join(home, '.local/share/rahil-textbook-library');
const dist = resolve('dist/client');
const live = 'https://www.rahilbhavan.com';
const output = join(collection, 'site');
const supported = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif',
  '.woff', '.woff2', '.ttf', '.pdf', '.zip', '.csv', '.txt', '.md', '.cpp', '.hpp', '.py', '.ipynb', '.v', '.sv', '.xdc', '.wasm']);
const unescapePath = (value) => {
  try { return decodeURIComponent(value); } catch { return value; }
};
const onlyEntries = JSON.parse(readFileSync(join(collection, 'books.json'), 'utf8'));
const markdown = await createMarkdownProcessor({ syntaxHighlight: false });
mkdirSync(output, { recursive: true, mode: 0o700 });

function walk(node, visitor) {
  visitor(node);
  for (const child of node.childNodes ?? []) walk(child, visitor);
}

function attribute(node, name) {
  return node.attrs?.find(attr => attr.name === name)?.value;
}

function set(node, name, value) {
  const attr = node.attrs.find(attr => attr.name === name);
  if (attr) attr.value = value;
  else node.attrs.push({ name, value });
}

function contents(node, html) {
  node.childNodes = parseFragment(node, html).childNodes;
  for (const child of node.childNodes) child.parentNode = node;
}

function write(file, value) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  writeFileSync(file, value, { mode: 0o600 });
}

function copy(source, destination) {
  mkdirSync(dirname(destination), { recursive: true, mode: 0o700 });
  copyFileSync(source, destination);
}

function inTree(root, path) {
  const suffix = relative(root, path);
  return !isAbsolute(suffix) && suffix !== '..' && !suffix.startsWith('../');
}

function files(root, folder = root) {
  return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) return [];
    const absolute = join(folder, entry.name);
    if (entry.isDirectory()) return files(root, absolute);
    return entry.isFile() && supported.has(extname(absolute).toLowerCase()) ? [relative(root, absolute)] : [];
  });
}

function fileLink(file) {
  return pathToFileURL(file).href;
}

function localHref(from, to) {
  return relative(dirname(from), to).split('/').map(encodeURIComponent).join('/');
}

function renderArchiveLinks(document, entry, root, paths, rename) {
  walk(document, node => {
    for (const key of ['href', 'src', 'poster']) {
      const url = attribute(node, key);
      if (!url || /^(#|\/\/|[a-z][a-z0-9+.-]*:)/i.test(url)) continue;
      const [, path, suffix] = url.match(/^([^?#]+)(.*)$/) ?? [];
      if (!path) continue;
      const absolute = path.startsWith('/') ? resolve(root, '.' + unescapePath(path))
        : resolve(root, dirname(entry), unescapePath(path));
      let target = relative(root, absolute);
      if (!paths.has(target) && paths.has(join(target, 'index.html'))) target = join(target, 'index.html');
      if (paths.has(target)) {
        set(node, key, localHref(rename(entry), rename(target)) + suffix);
      } else if (!path.startsWith('/') && existsSync(absolute)) {
        set(node, key, fileLink(absolute) + suffix);
      }
    }
  });
}

function markdownPage(title, heading, html, file) {
  const back = localHref(file, 'index.html');
  const esc = str => str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex,nofollow"><title>${esc(heading)} · ${esc(title)}</title>
    <style>html{color-scheme:light;background:#f4f5ef;color:#142e28;font:17px/1.65 system-ui,sans-serif}body{margin:auto;max-width:72ch;padding:1.4rem}a{color:#245743;text-underline-offset:.18em}main{overflow-wrap:anywhere}pre{overflow:auto;background:#e0eadb;padding:1em}table{display:block;overflow:auto;border-collapse:collapse}td,th{padding:.5em;border:1px solid #a5b7a9}img,svg{max-width:100%;height:auto}</style></head>
    <body><nav aria-label="Library"><a href="${back}">← Textbook library</a></nav><main>${html}</main></body></html>`;
}

function validate(entry, used) {
  if (!entry || typeof entry !== 'object') throw new Error('Expected a book record');
  if (typeof entry.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug) || used.has(entry.slug)) {
    throw new Error('Invalid or duplicate book slug: ' + entry.slug);
  }
  for (const key of ['source', 'entry', 'title', 'subject', 'description']) {
    if (typeof entry[key] !== 'string' || !entry[key].trim()) throw new Error(entry.slug + ' is missing ' + key);
  }
  if (!['html', 'pdf', 'markdown'].includes(entry.format)) throw new Error('Unknown edition format: ' + entry.format);
  used.add(entry.slug);
  const root = resolve(home, entry.source);
  let selected = entry.files ?? (entry.bundle ? files(root) : [entry.entry]);
  if (!Array.isArray(selected)) throw new Error('Invalid edition file list: ' + entry.slug);
  selected = new Set([...selected, entry.entry]);
  for (const file of selected) {
    const source = resolve(root, file);
    if (typeof file !== 'string' || isAbsolute(file) || !inTree(root, source) || !lstatSync(source).isFile()) {
      throw new Error('Invalid edition asset: ' + entry.slug + '/' + file);
    }
  }
  return { root, selected };
}

async function archiveBook(book, used) {
  const { root, selected } = validate(book, used);
  const prefix = join('books', book.slug);
  const rename = file => book.format === 'markdown' && file.endsWith('.md') ? file.replace(/\.md$/, '.html') : file;
  for (const file of selected) {
    const source = join(root, file);
    const target = join(output, prefix, rename(file));
    if (book.format === 'markdown' && extname(file) === '.md') {
      const body = await markdown.render(readFileSync(source, 'utf8'));
      const fragment = parseFragment(body.code);
      renderArchiveLinks(fragment, file, root, selected, rename);
      const page = markdownPage(book.title, basename(file, '.md'), serialize(fragment), join(prefix, rename(file)));
      write(target, page);
    } else if (book.rebase && extname(file) === '.html') {
      const document = parse(readFileSync(source, 'utf8'));
      renderArchiveLinks(document, file, root, selected, rename);
      write(target, serialize(document));
    } else {
      copy(source, target);
    }
  }
  return {
    ...book, edition: 'Local edition', href: join(prefix, rename(book.entry)),
    sourceHash: createHash('sha256').update(readFileSync(join(root, book.entry))).digest('hex'), fileCount: selected.size,
  };
}

const used = new Set();
const localBooks = [];
for (const book of onlyEntries) localBooks.push(await archiveBook(book, used));
const websiteOnly = publicBooks.filter(book => !used.has(book.slug));
const books = [
  ...localBooks.filter(book => book.slug === 'boat'),
  ...websiteOnly.map(book => ({ ...book, href: live + book.href })),
  ...localBooks.filter(book => book.slug !== 'boat'),
];
const page = parse(readFileSync(join(dist, 'textbooks/index.html'), 'utf8'));
const replacements = new Map([
  ['featured-shelf', featuredShelf(books)],
  ['catalogue-books', catalogueBooks(books)],
  ['book-subject', subjectOptions(books)],
  ['result-count', books.length + ' books'],
  ['library-edition', 'Rahil Bhavan / Local collection'],
  ['library-lead', 'The website collection and your local textbooks, in one reading room. Choose a cover or search the full catalogue.'],
]);
let replaced = 0;
walk(page, node => {
  const id = attribute(node, 'id');
  if (replacements.has(id)) {
    contents(node, replacements.get(id));
    replaced++;
  }
  if (node.tagName === 'head') {
    const policy = parseFragment('<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">');
    for (const element of policy.childNodes) {
      node.childNodes.push(element);
      element.parentNode = node;
    }
  }
  for (const key of ['href', 'src']) {
    const url = attribute(node, key);
    if (!url?.startsWith('/') || url.startsWith('//')) continue;
    if (url === '/textbooks') {
      set(node, key, 'index.html');
      continue;
    }
    if (/^\/(?:_astro|fonts|proofline)\//.test(url) || ['/favicon.png', '/textbooks/library.js'].includes(url)) {
      const source = join(dist, url);
      const destination = join(output, url);
      if (extname(url) === '.css') {
        const css = readFileSync(source, 'utf8').replace(/url\((["']?)\/(fonts\/[^)"']+)\1\)/g, (_, quote, file) => {
          copy(join(dist, file), join(output, file));
          return 'url(' + quote + '../' + file + quote + ')';
        });
        write(destination, css);
      } else {
        copy(source, destination);
      }
      set(node, key, url.slice(1));
    } else {
      set(node, key, live + url);
    }
  }
});
if (replaced !== replacements.size) throw new Error('Local edition template no longer matches the website catalogue.');
const receipt = localBooks.map(({ slug, source, entry, sourceHash, href, fileCount }) =>
  ({ slug, source, entry, source_sha256: sourceHash, href, files: fileCount }));
write(join(collection, 'receipt.json'), JSON.stringify({ website: websiteOnly.length, local: localBooks.length, editions: receipt }, null, 2) + '\n');
write(join(output, 'index.html'), serialize(page));
console.log(`${books.length} books (${localBooks.length} local) · ${join(output, 'index.html')}`);
