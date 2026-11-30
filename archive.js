/* Search and sort the archive without a runtime dependency. */
(() => {
  'use strict';

  const query = document.querySelector('#q');
  const searchForm = document.querySelector('.search');
  const navigation = document.querySelector('.tabs');
  const status = document.querySelector('#search-status');
  const panels = Array.from(document.querySelectorAll('.panel'));
  const buttons = Array.from(navigation.querySelectorAll('button[data-filter]'));
  const collator = new Intl.Collator('it', { numeric: true, sensitivity: 'base' });
  const months = [
    'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
    'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'
  ];

  const state = { year: 'all', column: -1, direction: 0 };
  const normalize = value => value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  const archive = panels.map(panel => ({
    panel,
    body: panel.querySelector('tbody'),
    rows: Array.from(panel.querySelectorAll('tbody tr')).map((element, index) => ({
      element,
      index,
      text: normalize(element.textContent)
    }))
  }));

  function selectYear(year) {
    state.year = year;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === year));
    }
  }

  function filterArchive() {
    const words = normalize(query.value).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const { panel, rows } of archive) {
      const inYear = state.year === 'all' || panel.dataset.year === state.year;
      let visible = 0;
      for (const row of rows) {
        const match = words.every(word => row.text.includes(word));
        row.element.hidden = !match;
        if (match) visible++;
      }
      panel.hidden = !inYear || visible === 0;
      if (inYear) count += visible;
    }
    status.textContent = count + (count === 1 ? ' risultato' : ' risultati');
  }

  function cellKey(cell, column) {
    if (column === 0) return normalize(cell.textContent);
    const date = cell.querySelector('time');
    if (date) return date.dateTime;
    const text = normalize(cell.textContent);
    const year = text.match(/\b20\d{2}\b/);
    if (!year || text.startsWith('non accertata')) return null;
    const month = months.findIndex(name => text.includes(name)) + 1;
    const day = text.match(/\b(\d{1,2})[ -]/);
    return year[0] + '-' + String(month || 1).padStart(2, '0')
      + '-' + String(day ? day[1] : 1).padStart(2, '0');
  }

  function compareRows(a, b) {
    if (!state.direction) return a.index - b.index;
    const left = cellKey(a.element.cells[state.column], state.column);
    const right = cellKey(b.element.cells[state.column], state.column);
    if (left === null && right === null) return a.index - b.index;
    if (left === null) return 1;
    if (right === null) return -1;
    return state.direction * collator.compare(left, right) || a.index - b.index;
  }

  function sortArchive() {
    for (const { panel, body, rows } of archive) {
      const fragment = document.createDocumentFragment();
      for (const row of [...rows].sort(compareRows)) fragment.append(row.element);
      body.append(fragment);

      for (const heading of panel.querySelectorAll('th[data-col]')) {
        const active = Number(heading.dataset.col) === state.column && state.direction;
        heading.setAttribute('aria-sort', active
          ? (state.direction === 1 ? 'ascending' : 'descending') : 'none');
        const arrow = heading.querySelector('.arrow');
        arrow.className = 'arrow' + (active ? (state.direction === 1 ? ' up' : ' down') : '');
      }
    }
    filterArchive();
  }

  query.addEventListener('input', () => {
    if (query.value.trim() && state.year !== 'all') selectYear('all');
    filterArchive();
  });
  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    filterArchive();
  });
  navigation.addEventListener('click', event => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    selectYear(button.dataset.filter);
    filterArchive();
  });
  document.querySelector('#results').addEventListener('click', event => {
    const button = event.target.closest('button.sort');
    if (!button) return;
    const column = Number(button.dataset.col);
    if (column !== state.column) {
      state.column = column;
      state.direction = 1;
    } else {
      state.direction = state.direction === 1 ? -1 : state.direction === -1 ? 0 : 1;
    }
    sortArchive();
  });
  filterArchive();
})();
