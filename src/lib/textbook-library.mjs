import textbooks from '../data/textbooks.json' with { type: 'json' };
import editions from '../data/textbook-editions.json' with { type: 'json' };

const subjects = new Map([
  ['Engineering', 'engineering'], ['Finance', 'finance'], ['Crypto', 'crypto'],
  ['Recruiting', 'recruiting'], ['Coursework', 'coursework'], ['Design', 'design'],
]);

const coverNames = new Map([
  ['boat', 'Boat'], ['system-design', 'System Design'], ['riscv', 'RISC-V Core'],
  ['strategy', 'Strategy'], ['tokenization', 'Tokens & RWAs'], ['cuda', 'GPU Kernels'],
  ['cortex-m', 'Cortex-M Replay'], ['stablecoins', 'USD Flows'], ['ib27', 'Deal Analysis'],
]);

export const publicBooks = [
  ...editions.filter(book => book.slug === 'boat'),
  ...textbooks,
  {
    slug: 'strategy-bitcoin', title: 'Understanding Strategy', subject: 'Finance',
    description: 'Bitcoin foundations, treasury financing, measurement and risk, with a reading path and review questions.',
    basis: 'Companion study guide.',
  },
  ...editions.filter(book => book.slug !== 'boat'),
].map(book => ({ ...book, href: '/textbooks/' + book.slug, edition: 'Website' }));

const escape = (value) => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function object(book, number, variant) {
  return `<span class="book-object ${subjects.get(book.subject) ?? 'engineering'} ${variant}" aria-hidden="true">
    <span class="book-back"></span><span class="book-pages"></span><span class="book-spine"></span>
    <span class="book-front">
      <span class="cover-kicker">${escape(book.subject)}</span>
      <span class="cover-title">${escape(coverNames.get(book.slug) ?? book.cover ?? book.title)}</span>
      <span class="cover-rule"></span><span class="cover-number">${String(number).padStart(2, '0')}</span>
    </span>
  </span>`;
}

export function featuredShelf(books) {
  const featured = ['boat', 'riscv', 'strategy', 'system-design', 'tokenization', 'cuda',
    'cortex-m', 'stablecoins', 'ib27'].flatMap(slug => {
    const index = books.findIndex(book => book.slug === slug);
    return index < 0 ? [] : [{ book: books[index], index }];
  }).slice(0, 6);
  return [featured.slice(0, 3), featured.slice(3)].map(row =>
    `<ul class="shelf-row">${row.map(({ book, index }) => `
      <li><a href="${escape(book.href)}" aria-label="Read ${escape(book.title)}">${object(book, index + 1, 'featured')}</a></li>`
    ).join('')}</ul>`
  ).join('');
}

export function catalogueBooks(books) {
  return books.map((book, index) => {
    const { subject, title, description, basis, edition, href } = book;
    const search = [title, description, basis, subject, edition, book.cover, book.slug].filter(Boolean).join(' ').toLowerCase();
    return `<li class="catalogue-book" data-book data-subject="${escape(subject)}" data-edition="${escape(edition)}" data-search="${escape(search)}">
      <a class="catalogue-link" href="${escape(href)}">
        ${object(book, index + 1, 'miniature')}
        <span class="book-details">
          <span class="book-label">${escape(subject)}${edition === 'Website' ? '' : ' · ' + escape(edition)}</span>
          <strong>${escape(title)}</strong>
          <span class="book-description">${escape(description)}</span>
        </span>
        <span class="book-arrow" aria-hidden="true">↗</span>
      </a>
      ${basis ? `<p class="book-basis">${escape(basis)}</p>` : ''}
    </li>`;
  }).join('');
}

export function subjectOptions(books) {
  return '<option value="">All subjects</option>' + [...new Set(books.map(book => book.subject))].sort()
    .map(subject => `<option>${escape(subject)}</option>`).join('');
}
