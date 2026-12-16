import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse } from 'parse5';

const entry = '/textbooks/recruiting-ib';
const base = '/textbooks/library-editions/recruiting-ib/v2/';
const origin = 'https://www.rahilbhavan.com';
const files = readdirSync('public' + base, { recursive: true });
const pages = new Map();

function readPage(path) {
  const file = path === entry ? 'src/textbook-editions/recruiting-ib.html' : 'public' + path;
  const html = readFileSync(file, 'utf8');
  const ids = new Set();
  const links = [];
  function walk(node) {
    for (const { name, value } of node.attrs ?? []) {
      if (name === 'id') {
        assert.ok(!ids.has(value), path + ' duplicate id ' + value);
        ids.add(value);
      }
      if (name === 'href' || name === 'src') links.push(value);
    }
    node.childNodes?.forEach(walk);
  }
  walk(parse(html));
  pages.set(path, { html, ids, links });
}
readPage(entry);
for (const file of files.filter(f => f.endsWith('.html'))) readPage(base + file);

function checkTarget(from, href) {
  const url = new URL(href, origin + from);
  assert.equal(url.protocol, 'https:', href);
  if (url.origin !== origin || url.pathname === '/textbooks') return;
  const path = decodeURIComponent(url.pathname);
  assert.ok(pages.has(path) || existsSync('public' + path), from + ' → ' + href);
  if (url.hash && pages.has(path)) {
    assert.ok(pages.get(path).ids.has(decodeURIComponent(url.hash.slice(1))), from + ' → ' + href);
  }
}

function rows(prefix) {
  return files.filter(file => file.startsWith('assets/' + prefix + '-')).flatMap(file => {
    const data = readFileSync('public' + base + file, 'utf8');
    return JSON.parse(data.split('.push(...')[1].trim().slice(0, -2));
  });
}

test('every second-edition IB page resolves its relative links and fragments', () => {
  assert.equal(pages.size, 112);
  for (const [path, { html, links }] of pages) {
    assert.doesNotMatch(html, /file:\/\/|\/(?:Users|home)\/|\.md["#]|edgar-originals\.zip|private study copy/i);
    for (const href of links) checkTarget(path, href);
  }
  for (let n = 1; n <= 20; n++) {
    const number = String(n).padStart(2, '0');
    const chapter = pages.get(base + 'read/book-' + number + '.html');
    assert.ok(chapter.html.includes('data-lab="' + n + '"'));
    assert.ok(chapter.links.includes('review-' + number + '.html'));
    assert.ok(!chapter.links.includes('keys-' + number + '.html'));
  }
});

test('IB search excludes solutions and the library points to publishers', () => {
  const catalogue = rows('catalog');
  assert.equal(new Set(catalogue.map(row => row[0])).size, 96);
  for (const [id, , , href] of catalogue) {
    assert.ok(pages.get(base + 'library/catalogue.html').ids.has(id), id);
    const url = new URL(href);
    assert.equal(url.protocol, 'https:');
    assert.notEqual(url.origin, origin);
  }
  const search = rows('search');
  assert.equal(search.filter(r => r[4] === 'source').length, 96);
  assert.ok(search.some(r => r[4] === 'lesson'));
  for (const [, , , href] of search) {
    assert.doesNotMatch(href, /\/(keys|cases|exams|review)-|#(practice|recall)$/);
    checkTarget(base + 'search.html', href);
  }
  assert.deepEqual(files.filter(f => /\.(pdf|xlsx|zip|jsonl|psv|md)$/i.test(f)).sort(), [
    'cases/northline-starter.xlsx', 'keys/northline-solved.xlsx',
    'output/pdf/investment-banking.pdf', 'output/pdf/practice.pdf', 'output/pdf/worked-answers.pdf',
  ]);
  assert.ok(files.filter(f => f.startsWith('library/')).every(f => /^library\/(?:catalogue|[a-z]\d)\.html$/.test(f)));
});
