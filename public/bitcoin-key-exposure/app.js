'use strict';

const latest = window.BITCOIN_EXPOSURE_DATA;
const appUrl = document.currentScript.src;
const node = (id) => document.getElementById(id);
const fullNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
const displayDate = new Intl.DateTimeFormat('en-GB', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
});

if (latest?.annual?.length) {
  resolveSnapshot(latest).then(startDashboard);
} else {
  node('data-error').hidden = false;
}

async function resolveSnapshot(current) {
  const requested = new URLSearchParams(window.location.search).get('asOf');
  if (requested === current.asOf || !/^\d{4}-\d{2}-\d{2}$/.test(requested ?? '')) return current;
  try {
    const result = await fetch(new URL(`snapshots/${requested}.json`, appUrl), { signal: AbortSignal.timeout(4000) });
    if (!result.ok) return current;
    const archived = await result.json();
    return archived.asOf === requested && archived.annual?.length ? archived : current;
  } catch {
    return current;
  }
}

function startDashboard(snapshot) {
  const snapshotDate = new Date(snapshot.asOf);
  const snapshotYear = snapshotDate.getUTCFullYear();
  const sorted = [...snapshot.annual].sort((left, right) => left.year - right.year);
  const annualTotal = sorted.reduce((sum, row) => sum + row.btc, 0);
  let cumulative = 0;
  const annual = [...sorted].reverse().map((row) => {
    cumulative += row.btc;
    const sharePct = row.sharePct ?? (annualTotal ? 100 * cumulative / annualTotal : null);
    const yearSharePct = annualTotal ? 100 * row.btc / annualTotal : null;
    return { ...row, sharePct, yearSharePct };
  }).reverse();

  const formatBtc = (btc) => btc == null ? '—' : fullNumber.format(btc);
  const formatShare = (value) => value == null ? '—' : percent.format(value / 100);
  const formatEstimate = (value, approximate) => approximate && value !== '—' ? `≈${value}` : value;
  const getRowApproximate = (row) => row.approximate ?? snapshot.approximate;
  const formatRowBtc = (row) => formatEstimate(formatBtc(row.btc), getRowApproximate(row));
  const formatRowShare = (row) => formatEstimate(formatShare(row.sharePct), snapshot.approximate);
  const defaultYear = (rows) => rows.reduce((peak, row) => row.btc > peak.btc ? row : peak).year;

  const bars = node('bar-canvas');
  const line = node('line-canvas');
  const yearButtons = node('year-controls');
  const yearSelect = node('year-select');
  const yearAxes = [node('bar-years'), node('line-years')];
  const palette = getComputedStyle(document.documentElement);
  const colors = Object.fromEntries(['grid', 'rule', 'ink', 'accent', 'bar', 'selection'].map(
    (token) => [token, palette.getPropertyValue(`--${token}`).trim()],
  ));
  const peak = Math.max(...annual.map((row) => row.btc));
  const axisMagnitude = 10 ** Math.floor(Math.log10(peak || 1));
  const axisStep = [1, 2, 2.5, 5, 10].map((step) => axisMagnitude * step / 10)
    .find((step) => peak / step <= 4) ?? axisMagnitude;
  const axisMax = Math.max(axisStep, Math.ceil(peak / axisStep) * axisStep);
  const tickCount = Math.round(axisMax / axisStep);

  const rowsInRange = (range) => {
    if (range === 'all') return annual;
    return annual.filter((row) => row.year > snapshotYear - Number(range) && row.year <= snapshotYear);
  };
  const params = new URLSearchParams(window.location.search);
  const requestedRange = params.get('range');
  const requestedSnapshot = params.get('asOf');
  const requestedYear = Number(params.get('year'));
  let range = ['1', '5'].includes(requestedRange) && rowsInRange(requestedRange).length ? requestedRange : 'all';
  let view = params.get('view') === 'table' ? 'table' : 'chart';
  let rows = rowsInRange(range);
  let selectedYear = rows.some((row) => row.year === requestedYear) ? requestedYear : defaultYear(rows);
  let shareLabelTimer;

  const dateNode = node('snapshot-date');
  dateNode.dateTime = snapshot.asOf;
  dateNode.textContent = `Data through ${displayDate.format(snapshotDate)}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(requestedSnapshot ?? '') && requestedSnapshot !== snapshot.asOf) {
    const notice = node('snapshot-notice');
    notice.textContent = `The ${requestedSnapshot} snapshot is unavailable here. Showing data through ${displayDate.format(snapshotDate)}.`;
    notice.hidden = false;
  }
  node('recent-label').textContent = `First revealed ${snapshotYear - 1}–${String(snapshotYear).slice(-2)}`;
  node('provenance').textContent = snapshot.provenance;
  if (snapshot.methodology) node('method-note').textContent = snapshot.methodology;
  const sourceLink = node('source-link');
  sourceLink.href = snapshot.sourceUrl;
  sourceLink.firstChild.textContent = `View source at ${snapshot.sourceLabel} `;
  if (snapshot.methodologyUrl) {
    node('method-link').href = snapshot.methodologyUrl;
    node('method-link').hidden = false;
  }
  if (snapshot.sourceDataUrl) {
    node('data-link').href = snapshot.sourceDataUrl;
    node('data-link').hidden = false;
  }
  if (snapshot.approximate) {
    node('annual-caption').append(' Values marked ≈ are approximate.');
  }

  function showMetric(id, value) {
    const target = node(id);
    if (value == null) {
      target.parentElement.hidden = true;
      return;
    }
    const unit = document.createElement('span');
    unit.textContent = 'BTC';
    target.replaceChildren(formatEstimate(compactNumber.format(value), snapshot.approximate), unit);
    target.title = `${formatEstimate(formatBtc(value), snapshot.approximate)} BTC`;
  }

  showMetric('total-btc', snapshot.metrics?.exposedBtc);
  showMetric('early-btc', snapshot.metrics?.pre2015Btc);
  showMetric('recent-btc', snapshot.metrics?.recentBtc);
  if (snapshot.metrics?.sharePct != null && snapshot.metrics?.totalBtc != null) {
    const share = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    node('total-share').textContent = `${share.format(snapshot.metrics.sharePct)}% of ${compactNumber.format(snapshot.metrics.totalBtc)} BTC measured`;
    node('total-share').title = `Measured supply totals ${formatBtc(snapshot.metrics.totalBtc)} BTC`;
    node('total-share').hidden = false;
  }

  for (let tick = tickCount; tick >= 0; tick -= 1) {
    const label = document.createElement('span');
    label.textContent = compactNumber.format(tick * axisStep);
    node('bar-scale').append(label);
  }

  function setPressed(selector, key, value) {
    document.querySelectorAll(selector).forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset[key] === value));
    });
  }

  function makeRow(values) {
    const tr = document.createElement('tr');
    values.forEach((value, index) => {
      const cell = document.createElement(index === 0 ? 'th' : 'td');
      if (index === 0) cell.scope = 'row';
      cell.textContent = value;
      tr.append(cell);
    });
    return tr;
  }

  function makeLabels() {
    const slotWidth = bars.clientWidth / rows.length;
    const skip = Math.max(1, Math.ceil(32 / slotWidth));
    const selectedIndex = rows.findIndex((row) => row.year === selectedYear);
    for (const axis of yearAxes) {
      axis.style.setProperty('--years', rows.length);
      const final = rows.length - 1;
      const staggerEnd = final !== selectedIndex && (final - selectedIndex) * slotWidth < 32;
      axis.classList.toggle('stagger-end', staggerEnd);
      const labels = rows.map((row, index) => {
        const label = document.createElement('span');
        const atInterval = index % skip === 0 && final - index >= skip;
        const awayFromSelection = Math.abs(index - selectedIndex) * slotWidth >= 32;
        if (index === selectedIndex || index === final || (awayFromSelection && atInterval)) {
          label.textContent = row.year;
        }
        if (staggerEnd && index === final) label.classList.add('end-label');
        if (row.year === selectedYear) label.classList.add('current-label');
        return label;
      });
      axis.replaceChildren(...labels);
    }
  }

  function drawGrid(ctx, width, height, count) {
    for (let index = 0; index <= count; index += 1) {
      const y = Math.min(height - 0.5, Math.floor(height * index / count) + 0.5);
      ctx.strokeStyle = index === count ? colors.rule : colors.grid;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function draw(canvas, cumulativeChart) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(ratio, ratio);

    const gap = width / rows.length;
    const selectedIndex = rows.findIndex((row) => row.year === selectedYear);
    ctx.fillStyle = colors.selection;
    ctx.fillRect(selectedIndex * gap, 0, gap, height);
    drawGrid(ctx, width, height, cumulativeChart ? 2 : tickCount);

    if (!cumulativeChart) {
      const barWidth = Math.min(gap - 2, gap * 0.76, 94);
      rows.forEach((row, index) => {
        const barHeight = row.btc / axisMax * height;
        ctx.fillStyle = index === selectedIndex ? colors.accent : colors.bar;
        ctx.fillRect(index * gap + (gap - barWidth) / 2, height - barHeight, barWidth, barHeight);
      });
      return;
    }

    const x = (index) => (index + 0.5) * gap;
    const y = (row) => Math.max(2, Math.min(height - 2, height * (1 - row.sharePct / 100)));
    if (rows[0].sharePct == null) return;
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    rows.forEach((row, index) => {
      if (index === 0) ctx.moveTo(x(index), y(row));
      else ctx.lineTo(x(index), y(row));
    });
    ctx.stroke();

    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(x(selectedIndex), y(rows[selectedIndex]), 4, 0, 2 * Math.PI);
    ctx.fill();
  }

  function renderPlots() {
    if (view !== 'chart') return;
    makeLabels();
    draw(bars, false);
    draw(line, true);
  }

  function selectYear(year) {
    selectedYear = year;
    const row = rows.find((entry) => entry.year === year);
    node('selected-year').textContent = row.year;
    yearSelect.value = row.year;
    node('selected-btc').textContent = `${formatRowBtc(row)} BTC`;
    node('selected-year-share').textContent = formatEstimate(formatShare(row.yearSharePct), snapshot.approximate);
    node('selected-share').textContent = formatRowShare(row);
    for (const tableRow of node('annual-rows').rows) {
      tableRow.toggleAttribute('data-selected', Number(tableRow.dataset.year) === year);
    }
    node('share-fallback').hidden = true;
    node('share-status').textContent = '';
    Array.from(yearButtons.children).forEach((button) => {
      const selected = Number(button.dataset.year) === year;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute('aria-pressed', String(selected));
    });
    renderPlots();
  }

  function renderRows() {
    yearButtons.style.setProperty('--years', rows.length);
    const buttons = rows.map((row) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.year = row.year;
      button.setAttribute('aria-label', `${row.year}: ${formatRowBtc(row)} BTC first revealed, ${formatRowShare(row)} revealed that year or later`);
      button.addEventListener('click', () => selectYear(row.year));
      button.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') selectYear(row.year);
      });
      return button;
    });
    yearButtons.replaceChildren(...buttons);
    yearSelect.replaceChildren(...rows.map((row) => new Option(row.year, row.year)));
    node('annual-rows').replaceChildren(...rows.map((row) => {
      const tableRow = makeRow([row.year, formatRowBtc(row), formatShare(row.yearSharePct), formatRowShare(row)]);
      tableRow.dataset.year = row.year;
      return tableRow;
    }));
    selectYear(selectedYear);
  }

  yearSelect.addEventListener('change', () => selectYear(Number(yearSelect.value)));

  document.querySelectorAll('[data-range]').forEach((button) => {
    button.addEventListener('click', () => {
      range = button.dataset.range;
      rows = rowsInRange(range);
      if (!rows.length) {
        range = 'all';
        rows = annual;
      }
      if (!rows.some((row) => row.year === selectedYear)) selectedYear = defaultYear(rows);
      setPressed('[data-range]', 'range', range);
      renderRows();
    });
  });

  function renderView() {
    node('chart-view').hidden = view !== 'chart';
    node('table-view').hidden = view !== 'table';
    node('share-fallback').hidden = true;
    node('share-status').textContent = '';
    setPressed('[data-view]', 'view', view);
    renderPlots();
  }

  document.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      view = button.dataset.view;
      renderView();
    });
  });

  node('share-view').addEventListener('click', async () => {
    const url = new URL(window.location.protocol === 'file:'
      ? 'https://www.rahilbhavan.com/bitcoin-key-exposure.html'
      : window.location.href);
    url.search = new URLSearchParams({ asOf: snapshot.asOf, range, year: selectedYear, view });
    url.hash = '';
    try {
      await navigator.clipboard.writeText(url.href);
      const status = node('share-status');
      status.textContent = 'View link copied.';
      const button = node('share-view');
      button.textContent = 'Link copied';
      window.clearTimeout(shareLabelTimer);
      shareLabelTimer = window.setTimeout(() => { button.textContent = 'Copy view link'; }, 1800);
    } catch {
      const urlInput = node('share-url');
      urlInput.value = url.href;
      node('share-fallback').hidden = false;
      urlInput.focus();
      urlInput.select();
    }
  });

  yearButtons.addEventListener('keydown', (event) => {
    const focusedYear = Number(event.target.dataset.year);
    const index = rows.findIndex((row) => row.year === focusedYear);
    const offsets = { ArrowLeft: -1, ArrowRight: 1, Home: -index, End: rows.length - 1 - index };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    const next = Math.min(rows.length - 1, Math.max(0, index + offsets[event.key]));
    selectYear(rows[next].year);
    yearButtons.children[next].focus();
  });

  node('download').addEventListener('click', () => {
    const columns = ['year', 'first_revealed_btc', 'revealed_that_year_or_later_percent', 'approximate', 'snapshot_date', 'revealed_that_year_percent'];
    const csv = [columns, ...rows.map((row) => [
      row.year, row.btc, row.sharePct?.toFixed(6) ?? '', Boolean(getRowApproximate(row)), snapshot.asOf, row.yearSharePct?.toFixed(6) ?? '',
    ])].map((values) => values.join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv, '\r\n'], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `bitcoin-key-exposure-${snapshot.asOf}-${range === 'all' ? 'all' : range + 'y'}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  if (snapshot.walletSizes?.length) {
    const split = snapshot.walletSizes.every((row) => row.structuralBtc != null && row.operationalBtc != null);
    const shares = snapshot.walletSizes.every((row) => row.sharePct != null);
    const headings = ['Balance band (BTC)', 'Exposed BTC'];
    if (split) headings.push('Structure', 'Reuse');
    if (shares) headings.push('Share');

    const headerRow = document.createElement('tr');
    for (const heading of headings) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = heading;
      headerRow.append(th);
    }

    node('wallet-description').textContent = 'Wallets are grouped by total balance. Share is the percentage of each band’s balance that is exposed.';
    node('wallet-head').append(headerRow);
    const maxWalletExposure = Math.max(...snapshot.walletSizes.map((row) => row.btc));
    node('wallet-rows').replaceChildren(...snapshot.walletSizes.map((row) => {
      const values = [row.label, formatRowBtc(row)];
      if (split) values.push(formatBtc(row.structuralBtc), formatBtc(row.operationalBtc));
      if (shares) values.push(formatShare(row.sharePct));
      const walletRow = makeRow(values);
      const amount = walletRow.children[1];
      amount.className = 'wallet-exposure';
      const bar = document.createElement('span');
      bar.className = 'wallet-bar';
      bar.setAttribute('aria-hidden', 'true');
      bar.style.setProperty('--wallet-share', `${maxWalletExposure ? row.btc / maxWalletExposure * 100 : 0}%`);
      amount.append(bar);
      return walletRow;
    }));
    node('wallet-sizes').hidden = false;
  }

  node('dashboard-content').hidden = false;
  setPressed('[data-range]', 'range', range);
  renderView();
  renderRows();
  new ResizeObserver(renderPlots).observe(bars.parentElement);
}
