// Icone dei tratti dei sospettati, usate su PC e telefono.
const SEGNI = {
  scarpe: ['M8 3h7v10l6 3v5H8zM8 17h13M8 7h7', 'M3 12c4 0 6-3 7-5l3 2c1 4 8 3 9 9H3zM3 18v2h5v-2'],
  fumo: ['M3 9h8v6a4 4 0 0 1-8 0zM11 13c4 0 5-6 10-6M7 6c-2-2 2-2 0-4', 'M2 13h16v4H2zM6 13v4M18 13h4v4h-4M20 10c-2-2 2-3 0-6'],
  mano: ['M7 21v-6l-3-4 2-1 3 3V4h2v7V3h2v8V4h2v8V6h2v9l-2 6z', 'M17 21v-6l3-4-2-1-3 3V4h-2v7V3h-2v8V4H9v8V6H7v9l2 6z'],
  tazza: ['M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 11h2a2 2 0 0 1 0 5h-2M8 6c-2-2 2-2 0-4M13 6c-2-2 2-2 0-4', 'M5 10h12c1 6-1 10-6 10S4 16 5 10zM17 12l5-3M5 12c-4 0-3 5 0 5M8 10c0-4 6-4 6 0M11 7V4'],
  oggetto: ['M12 3v16a2 2 0 0 1-4 0M2 12a10 9 0 0 1 20 0zM7 12c0-5 3-8 5-9 2 1 5 4 5 9', 'M9 22V7a4 4 0 0 1 8 0v1'],
  profumo: ['M12 22V9M12 9c-3-2-3-5 0-7 3 2 3 5 0 7zM12 14c-4 0-5-2-5-4M12 14c4 0 5-2 5-4M12 19c-4 0-5-2-5-4M12 19c4 0 5-2 5-4', 'M6 10h12v11H6zM10 10V6h4v4M9 6h6V3H9zM6 14h12']
};
const segno = (cat, val, testo) => `<span class="tratto v${val}" title="${CATEGORIE[cat].nome}: ${CATEGORIE[cat].val[val]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="${CATEGORIE[cat].val[val]}"><path d="${SEGNI[cat][val]}"/></svg>${testo ? `<b>${CATEGORIE[cat].val[val]}</b>` : ''}</span>`;
