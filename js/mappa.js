// Disegna la mappa d'epoca. Usata sia dal PC sia dal telefono.
const linea = s => s.split(';').map(l => 'M' + l.split(' ').join('L')).join('');
function curva(a, b, piega) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, mx = (a.x + b.x) / 2 - dy / L * piega, my = (a.y + b.y) / 2 + dx / L * piega;
  return `M${a.x} ${a.y}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x} ${b.y}`;
}
// Pieghe, macchie di tè e bordi bruniti. Stanno sotto le caselle, così i numeri restano leggibili.
function usura(dettagli) {
  const pieghe = 'M430 -600V1540M805 -600V1540M1180 -600V1540M-600 320H2200M-600 630H2200';
  let o = `<path d="${pieghe}" stroke="#5a3a14" stroke-width="9" opacity=".16"/><path d="${pieghe}" transform="translate(3 2)" stroke="#fff" stroke-width="2.5" opacity=".35"/>`;
  if (dettagli) o += [[250, 760, 62], [1010, 590, 70], [1330, 190, 54], [690, 160, 40]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#7a4a14" opacity=".1"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#5a3208" stroke-width="5" opacity=".28"/><circle cx="${x + 3}" cy="${y - 2}" r="${r - 6}" fill="none" stroke="#5a3208" stroke-width="1.5" opacity=".22"/>`).join('');
  return o + `<defs><radialGradient id="brunitura" gradientUnits="userSpaceOnUse" cx="800" cy="466" r="1150"><stop offset=".55" stop-color="#3a2008" stop-opacity="0"/><stop offset="1" stop-color="#3a2008" stop-opacity=".62"/></radialGradient></defs><rect x="-600" y="-600" width="2800" height="2140" fill="#8a5a1c" opacity=".1"/><rect x="-600" y="-600" width="2800" height="2140" fill="url(#brunitura)"/>`;
}
function sfondoMappa(dettagli = true) {
  const G = GEO, dd = (s, st) => `<path d="${linea(s)}" ${st}/>`, C = CASELLE;
  let o = `<rect x="-600" y="-600" width="2800" height="2140" fill="#e4d2a4"/>`;
  if (dettagli) for (let i = 0; i < 90; i++) { const x = (i * 379) % 1600, y = (i * 211) % 940; o += `<ellipse cx="${x}" cy="${y}" rx="${18 + i * 7 % 60}" ry="${10 + i * 5 % 30}" fill="#b98f4c" opacity=".05"/>`; }
  o += dd(G.verde, 'fill="#a9b67a" stroke="#76854a" stroke-width="1.5" fill-rule="evenodd" opacity=".85"');
  if (dettagli) o += dd(G.case, 'fill="#c9a970" stroke="#7d5f35" stroke-width="1.2"') + dd(G.case, 'fill="none" stroke="#7d5f35" stroke-width=".6" transform="translate(-2 -3)"');
  o += dd(G.M, 'fill="none" stroke="#a78a58" stroke-width="7"') + dd(G.M, 'fill="none" stroke="#d9c391" stroke-width="4"');
  const strada = (s, w) => dd(s, `fill="none" stroke="#9b7d4a" stroke-width="${w + 2}" stroke-linejoin="round" stroke-linecap="round"`) ;
  const dentro = (s, w) => dd(s, `fill="none" stroke="#f3e7c6" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`);
  o += strada(G.C, 3) + strada(G.B, 5) + strada(G.A, 8) + dentro(G.C, 3) + dentro(G.B, 5) + dentro(G.A, 8);
  o += dd(G.rail, 'fill="none" stroke="#5b4a33" stroke-width="4"') + dd(G.rail, 'fill="none" stroke="#e4d2a4" stroke-width="2" stroke-dasharray="9 9"');
  const coppia = new Set(LINEE.piedi.map(p => p.slice().sort().join()));
  o += LINEE.cunicolo.map(([a, b]) => `<path d="${curva(C[a], C[b], 40)}" fill="none" stroke="#1c1a17" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>`).join('');
  o += LINEE.piedi.map(([a, b]) => `<path d="${curva(C[a], C[b], 5)}" fill="none" stroke="#fff6da" stroke-width="6" opacity=".7"/><path d="${curva(C[a], C[b], 5)}" fill="none" stroke="#b8741a" stroke-width="3"/>`).join('');
  o += LINEE.omnibus.map(([a, b]) => { const d = curva(C[a], C[b], coppia.has([a, b].sort().join()) ? 26 : 16); return `<path d="${d}" fill="none" stroke="#f3e7c6" stroke-width="8" opacity=".75"/><path d="${d}" fill="none" stroke="#1d6f62" stroke-width="4.5"/>`; }).join('');
  const m = linea(G.mini); o += `<path d="${m}" fill="none" stroke="#4a1016" stroke-width="10"/><path d="${m}" fill="none" stroke="#c23a45" stroke-width="6"/><path d="${m}" fill="none" stroke="#f6dcae" stroke-width="2" stroke-dasharray="3 10"/>`;
  if (dettagli) o += VIE.map(([n, x, y, x2, y2], i) => `<path id="via${i}" d="M${x} ${y - 9}L${x2} ${y2 - 9}" fill="none"/><text class="via"><textPath href="#via${i}">${n}</textPath></text>`).join('');
  return o + usura(dettagli);
}
function caselleMappa() {
  const omn = new Set(LINEE.omnibus.flat()), vap = new Set(LINEE.vapore.flat()), cun = new Set(LINEE.cunicolo.flat());
  return CASELLE.map(c => {
    let s = `<g class="casella" data-c="${c.id}" transform="translate(${c.x} ${c.y})">`;
    if (vap.has(c.id)) s += `<rect x="-19" y="-19" width="38" height="38" rx="4" transform="rotate(45)" fill="#c23a45" stroke="#4a1016" stroke-width="2"/>`;
    s += `<circle r="16" fill="#fbf3dc" stroke="#6b3f0c" stroke-width="2.5"/>`;
    if (omn.has(c.id)) s += `<path d="M-14.6 6.5a16 16 0 0 0 29.2 0z" fill="#1d6f62" stroke="#0d3f37" stroke-width="1"/>`;
    s += `<text class="num" y="4.5">${c.id + 1}</text>`;
    if (c.tipo === 'P') s += `<path d="M-13 -25c-7 0-7-9 0-9 0-8 11-8 11 0 7 0 7 9 0 9h-4v5h-3v-5z" fill="#4c6b2c" stroke="#26380f"/>`;
    if (c.id === UFFICIO) s += `<circle r="21" fill="none" stroke="#d8a83c" stroke-width="5"/><circle r="24" fill="none" stroke="#4a2f08" stroke-width="1.5"/><g transform="translate(-32 -14)"><circle r="14" fill="#1c1a17" stroke="#d8a83c" stroke-width="2"/><image href="logo-e.png" x="-12" y="-12" width="24" height="24"/></g>`;
    if (NASCONDIGLI.includes(c.id)) s += `<path d="M6 -21h20M10 -22v-13h12v13z" fill="#1c1a17" stroke="#1c1a17" stroke-width="3"/>`;
    if (cun.has(c.id)) s += `<path d="M-26 8v-8a6 6 0 0 1 12 0v8z" fill="#1c1a17" stroke="#e4d2a4"/>`;
    return s + '</g>';
  }).join('') + CASELLE.filter(c => c.tipo !== 'S').map(c => `<text class="luogo" x="${c.x}" y="${c.y + (c.id === UFFICIO ? -31 : LINEE.vapore.flat().includes(c.id) ? 42 : 32)}">${c.nome}</text>`).join('');
}
const cornice = `<g transform="translate(1478 842)"><circle r="44" fill="#efe0b6" stroke="#6b4a1c" stroke-width="2"/><circle r="37" fill="none" stroke="#6b4a1c"/><path d="M0-34L7 0 0 34-7 0z" fill="#7a1f24" stroke="#3c2a10"/><path d="M-34 0L0-7 34 0 0 7z" fill="#cdb173" stroke="#3c2a10"/><text class="num" y="-48">N</text></g>
<defs><linearGradient id="ottone" x1="0" y1="0" x2="1" y2=".6"><stop stop-color="#f0d385"/><stop offset=".55" stop-color="#b8842c"/><stop offset="1" stop-color="#e3bd62"/></linearGradient></defs>
<g transform="translate(190 878) rotate(-4)"><rect x="-116" y="-32" width="236" height="68" rx="6" fill="#000" opacity=".35"/><rect x="-118" y="-36" width="236" height="68" rx="6" fill="url(#ottone)" stroke="#5b3d10" stroke-width="2.5"/><rect x="-112" y="-30" width="224" height="56" rx="4" fill="none" stroke="#5b3d10" opacity=".6"/><g fill="#5b3d10"><circle cx="-105" cy="-2" r="3"/><circle cx="105" cy="-2" r="3"/></g><image href="logo-inciso.png" x="-92" y="-25" width="184" height="26"/><text y="18" class="sotto">Agenzia investigativa, Perugia</text></g>`;
const ELMETTO = '<path d="M-13 -36c0-12 5-18 13-18s13 6 13 18z" fill="#26344a" stroke="#0e1520" stroke-width="1.5"/><path d="M-3 -54h6v-5h-6zM-18 -36c8 5 28 5 36 0z" fill="#d8a83c" stroke="#0e1520"/>';
const pedinaSVG = p => {
  const c = CASELLE[p.pos], q = PERSONAGGI.find(x => x.id === p.id);
  return `<g class="pedina" data-p="${p.id}" style="transform:translate(${c.x}px,${c.y}px)"><ellipse cy="1" rx="13" ry="5" fill="#000" opacity=".4"/><path d="M-13 -20L0 1 13 -20z" fill="${p.colore}" stroke="#1a120a" stroke-width="2"/>${q
    ? ritratto(q, 66).replace('<svg ', '<svg x="-33" y="-78" ')
    : `<circle cy="-42" r="26" fill="#d9c79c" stroke="${p.colore}" stroke-width="4"/>${ELMETTO}<text y="-22">${p.nome.split(' ')[1]}</text>`}</g>`;
};
const mascheraSVG = (id, extra = '') => `<g transform="translate(${CASELLE[id].x} ${CASELLE[id].y - 40})"><path d="M-14 22L0 40 14 22z" fill="#0d1512" stroke="#f2d98a" stroke-width="2"/><circle r="27" fill="#20362d" stroke="#f2d98a" stroke-width="3"/><g transform="translate(0 -2) scale(.46)">${MASCHERA}</g>${extra}</g>`;
