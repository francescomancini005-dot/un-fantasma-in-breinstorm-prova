// Disegna la mappa d'epoca. Usata sia dal PC sia dal telefono.
const linea = s => s.split(';').map(l => 'M' + l.split(' ').join('L')).join('');
function curva(a, b, piega) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, mx = (a.x + b.x) / 2 - dy / L * piega, my = (a.y + b.y) / 2 + dx / L * piega;
  return `M${a.x} ${a.y}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x} ${b.y}`;
}
// Pieghe leggere e bordi bruniti. Stanno sotto le caselle, così i numeri restano leggibili.
function usura() {
  const pieghe = 'M430 -600V1540M805 -600V1540M1180 -600V1540M-600 320H2200M-600 630H2200';
  const o = `<path d="${pieghe}" stroke="#5a3a14" stroke-width="7" opacity=".09"/><path d="${pieghe}" transform="translate(3 2)" stroke="#fff" stroke-width="2.5" opacity=".35"/>`;
  return o + `<defs><radialGradient id="brunitura" gradientUnits="userSpaceOnUse" cx="800" cy="466" r="1150"><stop offset=".55" stop-color="#3a2008" stop-opacity="0"/><stop offset="1" stop-color="#3a2008" stop-opacity=".45"/></radialGradient></defs><rect x="-600" y="-600" width="2800" height="2140" fill="#8a5a1c" opacity=".1"/><rect x="-600" y="-600" width="2800" height="2140" fill="url(#brunitura)"/>`;
}
// Linee uguali per la mappa e per le mosse animate.
const coppiePiedi = new Set(LINEE.piedi.map(p => p.slice().sort().join()));
const curvaLinea = (m, a, b) => curva(CASELLE[a], CASELLE[b], m === 'piedi' ? 5 : m === 'cunicolo' ? 40 : coppiePiedi.has([a, b].sort().join()) ? 26 : 16);
const nodo = (d, extra = '') => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = `<path d="${d}" fill="none" ${extra}/>`; return g.firstChild; };
// La strada tra due caselle, uguale alla linea disegnata sulla mappa. Restituisce il punto a una frazione t da 0 a 1.
let mini = null;
function rotta(da, a, mezzo) {
  const A = CASELLE[da], B = CASELLE[a], retta = t => ({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t });
  const lega = m => LINEE[m]?.find(([x, y]) => (x === da && y === a) || (x === a && y === da)), m = lega(mezzo) ? mezzo : mezzo === 'nero' ? Object.keys(LINEE).find(lega) : null;
  if (!m) return { d: `M${A.x} ${A.y}L${B.x} ${B.y}`, punto: retta };
  if (m === 'vapore') {
    if (!mini) { const p = nodo(linea(GEO.mini)), L = p.getTotalLength(); mini = Array.from({ length: 601 }, (_, i) => p.getPointAtLength(L * i / 600)); }
    const vicino = c => mini.reduce((m, p, i) => { const d = Math.hypot(p.x - c.x, p.y - c.y); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1], i = vicino(A), j = vicino(B);
    const tratto = i < j ? mini.slice(i, j + 1) : mini.slice(j, i + 1).reverse();
    return { d: 'M' + tratto.map(p => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L'), punto: t => tratto[Math.round(t * (tratto.length - 1))] };
  }
  const [x, y] = lega(m), d = curvaLinea(m, x, y), p = nodo(d), L = p.getTotalLength();
  return { d, punto: t => p.getPointAtLength(L * (x === da ? t : 1 - t)) };
}
function sfondoMappa(dettagli = true) {
  const G = GEO, dd = (s, st) => `<path d="${linea(s)}" ${st}/>`;
  let o = `<rect x="-600" y="-600" width="2800" height="2140" fill="#e4d2a4"/>`;
  if (dettagli) for (let i = 0; i < 90; i++) { const x = (i * 379) % 1600, y = (i * 211) % 940; o += `<ellipse cx="${x}" cy="${y}" rx="${18 + i * 7 % 60}" ry="${10 + i * 5 % 30}" fill="#b98f4c" opacity=".05"/>`; }
  o += dd(G.verde, 'fill="#a9b67a" stroke="#76854a" stroke-width="1.5" fill-rule="evenodd" opacity=".85"');
  if (dettagli) o += dd(G.case, 'fill="#c9a970" stroke="#7d5f35" stroke-width="1.2"') + dd(G.case, 'fill="none" stroke="#7d5f35" stroke-width=".6" transform="translate(-2 -3)"');
  o += dd(G.M, 'fill="none" stroke="#a78a58" stroke-width="7"') + dd(G.M, 'fill="none" stroke="#d9c391" stroke-width="4"');
  const strada = (s, w) => dd(s, `fill="none" stroke="#9b7d4a" stroke-width="${w + 2}" stroke-linejoin="round" stroke-linecap="round"`) ;
  const dentro = (s, w) => dd(s, `fill="none" stroke="#f3e7c6" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`);
  o += strada(G.C, 3) + strada(G.B, 5) + strada(G.A, 8) + dentro(G.C, 3) + dentro(G.B, 5) + dentro(G.A, 8);
  o += dd(G.rail, 'fill="none" stroke="#5b4a33" stroke-width="4"') + dd(G.rail, 'fill="none" stroke="#e4d2a4" stroke-width="2" stroke-dasharray="9 9"');
  // Un velo chiaro spinge indietro strade ed edifici: in primo piano restano solo i percorsi del gioco.
  o += '<rect x="-600" y="-600" width="2800" height="2140" fill="#efe2bd" opacity=".5"/>';
  o += LINEE.cunicolo.map(([a, b]) => `<path d="${curvaLinea('cunicolo', a, b)}" fill="none" stroke="#1c1a17" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>`).join('');
  o += LINEE.piedi.map(([a, b]) => `<path d="${curvaLinea('piedi', a, b)}" fill="none" stroke="#fffaf0" stroke-width="9" opacity=".85"/><path d="${curvaLinea('piedi', a, b)}" fill="none" stroke="#9a4e05" stroke-width="4.4" stroke-dasharray="9 6"/>`).join('');
  o += LINEE.omnibus.map(([a, b]) => { const d = curvaLinea('omnibus', a, b); return `<path d="${d}" fill="none" stroke="#fffaf0" stroke-width="11" opacity=".85"/><path d="${d}" fill="none" stroke="#0f7a69" stroke-width="6.5"/>`; }).join('');
  const m = linea(G.mini); o += `<path d="${m}" fill="none" stroke="#4a1016" stroke-width="14"/><path d="${m}" fill="none" stroke="#d0303d" stroke-width="9"/><path d="${m}" fill="none" stroke="#f6dcae" stroke-width="2" stroke-dasharray="3 10"/>`;
  o += '<path d="M790 -600V1540M-600 440H2200" stroke="#7a1f24" stroke-width="2.5" stroke-dasharray="16 7 3 7" opacity=".55"/>' + [[100, 72], [1345, 66], [100, 905], [1500, 905]].map(([x, y], i) => `<text class="rione" x="${x}" y="${y}">${QUARTIERI[i]}</text>`).join('');
  return o + usura();
}
// Nomi dei luoghi: per ciascuno si prova sotto, sopra e di lato, e si tiene il posto più libero.
const ETICHETTE = (() => {
  const messe = [], tocca = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const vap = new Set(LINEE.vapore.flat()), cun = new Set(LINEE.cunicolo.flat()), ostacoli = CASELLE.map(c => { const r = vap.has(c.id) ? 30 : 21; return [c.x - r, c.y - r, 2 * r, 2 * r]; });
  for (const c of CASELLE) { if (c.tipo === 'P') ostacoli.push([c.x - 22, c.y - 38, 24, 20]); if (NASCONDIGLI.includes(c.id)) ostacoli.push([c.x + 6, c.y - 37, 22, 18]); if (cun.has(c.id)) ostacoli.push([c.x - 34, c.y - 8, 14, 18]); if (c.id === UFFICIO) ostacoli.push([c.x - 50, c.y - 31, 32, 32]); }
  for (const c of CASELLE.filter(c => c.tipo !== 'S')) {
    const parole = c.nome.split(' '), righe = [c.nome]; if (c.nome.length > 13 && parole.length > 1) { let k = 1, m = 99; for (let i = 1; i < parole.length; i++) { const l = Math.max(parole.slice(0, i).join(' ').length, parole.slice(i).join(' ').length); if (l < m) { m = l; k = i; } } righe.splice(0, 1, parole.slice(0, k).join(' '), parole.slice(k).join(' ')); }
    const w = Math.max(...righe.map(r => r.length)) * 9.4 + 4, h = righe.length * 19 + 3, r = vap.has(c.id) ? 31 : 22; let meglio = null;
    [[0, r, 0], [0, -r - h, 3], [w / 2 + r + 2, -h / 2, 5], [-w / 2 - r - 2, -h / 2, 5], [w / 2, r - 6, 6], [-w / 2, r - 6, 6], [w / 2, -r - h + 6, 7], [-w / 2, -r - h + 6, 7]].forEach(([dx, dy, base]) => {
      const q = [c.x + dx - w / 2, c.y + dy, w, h]; let v = base * 6; for (const o of ostacoli) v += tocca(q, o); for (const m of messe) v += tocca(q, m.r) * 1.5; if (q[0] < 62 || q[0] + w > 1548 || q[1] < 20 || q[1] + h > 930) v += 2000;
      if (!meglio || v < meglio.v) meglio = { v, r: q, x: c.x + dx, righe };
    });
    messe.push(meglio);
  }
  return messe;
})();
function caselleMappa() {
  const omn = new Set(LINEE.omnibus.flat()), vap = new Set(LINEE.vapore.flat()), cun = new Set(LINEE.cunicolo.flat());
  return CASELLE.map(c => {
    let s = `<g class="casella" data-c="${c.id}" transform="translate(${c.x} ${c.y})">`;
    if (vap.has(c.id)) s += `<rect x="-21" y="-21" width="42" height="42" rx="4" transform="rotate(45)" fill="#c23a45" stroke="#4a1016" stroke-width="2"/>`;
    s += `<circle r="19" fill="#fbf3dc" stroke="#6b3f0c" stroke-width="2.5"/>`;
    if (omn.has(c.id)) s += `<path d="M-17 8.5a19 19 0 0 0 34 0z" fill="#1d6f62" stroke="#0d3f37" stroke-width="1"/>`;
    s += `<text class="num casa" y="5.5">${c.id + 1}</text>`;
    if (c.tipo === 'P') s += `<path d="M-15 -27c-7 0-7-9 0-9 0-8 11-8 11 0 7 0 7 9 0 9h-4v5h-3v-5z" fill="#4c6b2c" stroke="#26380f"/>`;
    if (c.id === UFFICIO) s += `<circle r="23" fill="none" stroke="#d8a83c" stroke-width="5"/><circle r="26" fill="none" stroke="#4a2f08" stroke-width="1.5"/><g transform="translate(-34 -15)"><circle r="14" fill="#1c1a17" stroke="#d8a83c" stroke-width="2"/><image href="logo-e.png" x="-12" y="-12" width="24" height="24"/></g>`;
    if (NASCONDIGLI.includes(c.id)) s += `<path d="M6 -21h20M10 -22v-13h12v13z" fill="#1c1a17" stroke="#1c1a17" stroke-width="3"/>`;
    if (cun.has(c.id)) s += `<path d="M-32 8v-8a6 6 0 0 1 12 0v8z" fill="#1c1a17" stroke="#e4d2a4"/>`;
    return s + '</g>';
  }).join('') + ETICHETTE.map(e => `<text class="luogo">${e.righe.map((r, i) => `<tspan x="${e.x}" y="${e.r[1] + 17 + i * 19}">${r}</tspan>`).join('')}</text>`).join('');
}
const cornice = `<g transform="translate(1290 868)"><circle r="44" fill="#efe0b6" stroke="#6b4a1c" stroke-width="2"/><circle r="37" fill="none" stroke="#6b4a1c"/><path d="M0-34L7 0 0 34-7 0z" fill="#7a1f24" stroke="#3c2a10"/><path d="M-34 0L0-7 34 0 0 7z" fill="#cdb173" stroke="#3c2a10"/><text class="num" y="-48">N</text></g>
<defs><linearGradient id="ottone" x1="0" y1="0" x2="1" y2=".6"><stop stop-color="#f0d385"/><stop offset=".55" stop-color="#b8842c"/><stop offset="1" stop-color="#e3bd62"/></linearGradient></defs>
<g transform="translate(190 878) rotate(-4)"><rect x="-116" y="-32" width="236" height="68" rx="6" fill="#000" opacity=".35"/><rect x="-118" y="-36" width="236" height="68" rx="6" fill="url(#ottone)" stroke="#5b3d10" stroke-width="2.5"/><rect x="-112" y="-30" width="224" height="56" rx="4" fill="none" stroke="#5b3d10" opacity=".6"/><g fill="#5b3d10"><circle cx="-105" cy="-2" r="3"/><circle cx="105" cy="-2" r="3"/></g><image href="logo-inciso.png" x="-92" y="-25" width="184" height="26"/><text y="18" class="sotto">Agenzia investigativa, Perugia</text></g>`;
const ELMETTO = '<path d="M-13 -36c0-12 5-18 13-18s13 6 13 18z" fill="#26344a" stroke="#0e1520" stroke-width="1.5"/><path d="M-3 -54h6v-5h-6zM-18 -36c8 5 28 5 36 0z" fill="#d8a83c" stroke="#0e1520"/>';
// Sceglie da che lato mettere ogni medaglione, così non copre numeri, nomi e altre pedine.
const LATI = Array.from({ length: 16 }, (_, i) => { const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8; return { x: Math.cos(a) * 52, y: Math.sin(a) * 52 }; });
const fuoriDa = (x, y, r) => Math.hypot(Math.max(r[0] - x, 0, x - r[0] - r[2]), Math.max(r[1] - y, 0, y - r[1] - r[3]));
function disponi(pedine) {
  const messe = [], esito = {};
  for (const p of pedine) {
    const c = CASELLE[p.pos]; let meglio = null;
    LATI.forEach((l, i) => {
      const x = c.x + l.x, y = c.y + l.y; let v = i * .15;
      for (const k of CASELLE) { const d = Math.hypot(k.x - x, k.y - y); if (d < 48) v += (pedine.some(q => q.pos === k.id) ? 60 : 40) * (48 - d) / 20 + 8; }
      for (const e of ETICHETTE) { const d = fuoriDa(x, y, e.r); if (d < 27) v += (27 - d) * .9; }
      for (const m of messe) { const d = Math.hypot(m.x - x, m.y - y); if (d < 58) v += (58 - d) * 3; }
      if (x < 88 || x > 1522 || y < 48 || y > 902) v += 90;
      if (!meglio || v < meglio.v) meglio = { v, x, y, l };
    });
    messe.push(meglio); esito[p.id] = meglio.l;
  }
  return esito;
}
const pedinaSVG = (p, _, tutte) => {
  const c = CASELLE[p.pos], q = PERSONAGGI.find(x => x.id === p.id), l = disponi(tutte)[p.id];
  return `<g class="pedina" data-p="${p.id}" style="transform:translate(${c.x}px,${c.y}px)"><g class="veicolo"></g><g class="punta" style="transform:rotate(${Math.atan2(l.y, l.x)}rad)"><path d="M21 0L44 -13V13z" fill="${p.colore}" stroke="#1a120a" stroke-width="2"/></g><g class="gettone" style="transform:translate(${l.x}px,${l.y}px)">${q
    ? ritratto(q, 60).replace('<svg ', '<svg x="-30" y="-30" ')
    : `<circle r="24" fill="#d9c79c" stroke="${p.colore}" stroke-width="4"/><g transform="translate(0 40)">${ELMETTO}</g><text y="19">${p.sigla}</text>`}</g></g>`;
};
// Luogo di un crimine scoperto, e quartieri della segnalazione iniziale.
const sigillo = id => `<g transform="translate(${CASELLE[id].x} ${CASELLE[id].y})"><circle r="28" fill="#a02a2f" fill-opacity=".22" stroke="#a02a2f" stroke-width="5"/><g transform="translate(-24 -24)"><circle r="13" fill="#a02a2f" stroke="#f3e7c6" stroke-width="2"/><path d="M-5-5L5 5M5-5L-5 5" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g></g>`;
const quartieriSVG = visto => visto.length > 3 ? '' : visto.map(i => {
  const x = i % 2 ? 799 : 64, y = i < 2 ? 24 : 449, w = i % 2 ? 747 : 717, h = i < 2 ? 407 : 477, tx = [250, 1408, 432, 1060][i], ty = [40, 429, 914, 914][i];
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="#7a1f24" stroke-width="4" opacity=".6"/><g transform="translate(${tx} ${ty})"><rect x="-136" y="-16" width="272" height="32" rx="16" fill="#7a1f24" stroke="#f3e7c6" stroke-width="2"/><text class="avviso-q" y="6">Il Fantasma è partito da qui?</text></g>`;
}).join('');
// Il Fantasma sta sopra la casella, oppure di lato se la casella è vicina al bordo alto.
const mascheraSVG = (id, extra = '', suolo = CASELLE[id]) => `<g transform="translate(${suolo.y < 90 ? suolo.x - 56 : suolo.x} ${suolo.y < 90 ? suolo.y : suolo.y - 56})"><path ${suolo.y < 90 ? 'transform="rotate(-90)"' : ''} d="M-14 22L0 38 14 22z" fill="#0d1512" stroke="#f2d98a" stroke-width="2"/><circle r="27" fill="#20362d" stroke="#f2d98a" stroke-width="3"/><g transform="translate(0 -2) scale(.46)">${MASCHERA}</g>${extra}</g>`;
// Lente: qui c'è un indizio da raccogliere.
const lente = id => `<g transform="translate(${CASELLE[id].x} ${CASELLE[id].y})"><circle class="lente" r="27" fill="none" stroke="#e0a526" stroke-width="7"/><circle r="31" fill="none" stroke="#5b3d10" stroke-width="1.5"/><g transform="translate(23 -23)"><circle r="15" fill="#12352b" stroke="#e0a526" stroke-width="2.5"/><circle cx="-2" cy="-2" r="5.5" fill="#fff6da" stroke="#e0a526" stroke-width="2.5"/><path d="M2.5 2.5L8 8" stroke="#e0a526" stroke-width="3.5" stroke-linecap="round"/></g></g>`;
const COLORI = { piedi: '#a4560a', omnibus: '#12806f', vapore: '#d0303d', cunicolo: '#1c1a17' };
// Strade che si possono prendere in questo turno, in evidenza sopra una mappa attenuata.
const stradeAperte = (da, mosse) => '<rect x="-600" y="-600" width="2800" height="2140" fill="#eadcb4" opacity=".68"/>' + mosse.map(x => { const d = rotta(da, x.a, x.mezzo).d; return `<path d="${d}" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${COLORI[x.mezzo]}" stroke-width="8" stroke-linecap="round" ${x.mezzo === 'piedi' ? 'stroke-dasharray="12 11"' : x.mezzo === 'cunicolo' ? 'stroke-dasharray="1 13"' : ''}/>`; }).join('');
