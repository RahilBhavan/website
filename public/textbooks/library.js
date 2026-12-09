(() => {
  const form = document.getElementById('library-filters');
  const query = document.getElementById('book-query');
  const subject = document.getElementById('book-subject');
  const edition = document.getElementById('book-edition');
  const count = document.getElementById('result-count');
  const empty = document.getElementById('no-books');
  if (!form || !query || !subject || !edition || !count || !empty) return;
  const books = [...document.querySelectorAll('[data-book]')];

  function update() {
    const words = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const book of books) {
      const matches = (!subject.value || book.dataset.subject === subject.value)
        && (!edition.value || book.dataset.edition === edition.value)
        && words.every(word => book.dataset.search.includes(word));
      book.hidden = !matches;
      shown += Number(matches);
    }
    count.textContent = shown + (shown === 1 ? ' book' : ' books');
    empty.hidden = shown !== 0;
  }

  form.hidden = false;
  document.getElementById('edition-filter').hidden = !books.some(book => book.dataset.edition === 'Local edition');
  form.addEventListener('submit', event => { event.preventDefault(); update(); });
  form.addEventListener('input', update);
  form.addEventListener('reset', () => requestAnimationFrame(update));
  document.getElementById('empty-reset').addEventListener('click', () => {
    form.reset();
    query.focus();
  });
  addEventListener('pageshow', update);
  update();
})();
