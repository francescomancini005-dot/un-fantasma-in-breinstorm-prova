// Pedine animate e replay finale. Solo per lo schermo del PC.
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, attendi = ms => new Promise(r => setTimeout(r, ms));
const nodo = (d, extra = '') => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = `<path d="${d}" fill="none" ${extra}/>`; return g.firstChild; };
const ruota = (x, y, r) => `<g transform="translate(${x} ${y})"><g class="ruota"><circle r="${r}" fill="#e9d3a0" stroke="#1c120a" stroke-width="2.5"/><path d="M${-r} 0H${r}M0 ${-r}V${r}" stroke="#1c120a" stroke-width="1.6"/></g></g>`;
// Disegnati rivolti a destra, con il centro della strada nell'origine.
const VEICOLI = {
  omnibus: `<g stroke="#1c120a" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2H32" fill="none"/><path d="M26 -3c3-6 10-6 15-4l5-8 6 3-1 5-5 1-2 7v10M42 2v8M29 1v10M34 1l-2 9M26 -3c-3 2-3 6-3 9" fill="#5b3414" stroke-width="2.2"/><path d="M-32 -18h42v19h-42z" fill="#1d6f62"/><path d="M-35 -22h48v4h-48z" fill="#d8a83c"/><path d="M-28 -14h9v8h-9zM-15 -14h9v8h-9zM-2 -14h9v8h-9z" fill="#f6e8bd"/></g>${ruota(-22, 5, 7)}${ruota(2, 5, 7)}`,
  vapore: `<g stroke="#1c120a" stroke-width="1.6" stroke-linejoin="round"><path d="M-46 -16h28v17h-28z" fill="#a82d38"/><path d="M-41 -12h7v7h-7zM-30 -12h7v7h-7z" fill="#f6e8bd"/><path d="M-18 -1h6" /><path d="M-12 -21h14v22h-14z" fill="#a82d38"/><path d="M-9 -17h8v7h-8z" fill="#f6e8bd"/><path d="M2 -12h24v13h-24z" fill="#33302c"/><path d="M15 -12v-10h-3v-4h11v4h-3v10z" fill="#33302c"/><path d="M26 1l9 5h-9z" fill="#d8a83c"/></g>${[-39, -25, -6, 8, 20].map(x => ruota(x, 4, 5)).join('')}`,
  mongolfiera: '<g stroke="#1c120a" stroke-width="1.6"><path d="M-8 6L-14 -22M8 6L14 -22" fill="none"/><path d="M-20 -40a20 20 0 0 1 40 0c0 10-10 14-12 20h-16c-2-6-12-10-12-20z" fill="#6b5aa8"/><path d="M-8 4h16v9h-16z" fill="#8a5a1c"/></g>'
};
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
// Fa scorrere t da 0 a 1; si basa sull'orologio, quindi finisce puntuale anche se la pagina rallenta.
function scorri(ms, passo, valida = () => true) {
  return new Promise(fatto => { const t0 = performance.now(), f = () => { if (!valida()) return fatto(false); const t = Math.min(1, (performance.now() - t0) / ms), e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2; passo(e); if (t < 1) requestAnimationFrame(f); else fatto(true); }; f(); });
}
const durate = { piedi: 1300, omnibus: 1400, vapore: 1600, mongolfiera: 1500 }, dove = new Map(), inMoto = new Map();
const pedina = id => $('mappa').querySelector(`[data-p="${id}"]`);
function orma(p, q, n) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
  g.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${ang}) translate(0 ${n % 2 ? 5 : -5})`); g.innerHTML = '<g class="orma"><ellipse rx="5" ry="2.8"/><circle cx="-6" r="2.2"/></g>'; $('orme').append(g); setTimeout(() => g.remove(), 1700);
}
function sbuffo(p) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('transform', `translate(${p.x} ${p.y - 26})`); g.innerHTML = '<circle class="sbuffo" r="7"/>'; $('orme').append(g); setTimeout(() => g.remove(), 1300); }
async function muoviPedina(id, da, a, mezzo, ms, muta) {
  const g = pedina(id), segno = {}, r = rotta(da, a, mezzo); inMoto.set(id, segno); dove.set(id, a); if (!muta) Suoni.fai(mezzo === 'omnibus' || mezzo === 'vapore' ? mezzo : 'passo');
  const v = g.querySelector('.veicolo'); v.innerHTML = VEICOLI[mezzo] || ''; g.parentNode.append(g); posa(g, 0, -56);
  let prec = r.punto(0), n = 0;
  await scorri(ms || durate[mezzo] || 900, t => {
    const p = r.punto(t); g.style.transform = `translate(${p.x}px,${p.y}px)`; const passo = Math.hypot(p.x - prec.x, p.y - prec.y);
    if (passo > 13 || (passo > 0 && t === 1)) { if (Math.abs(p.x - prec.x) > 1) v.setAttribute('transform', `scale(${p.x < prec.x ? -1 : 1} 1)`); if (mezzo === 'piedi') orma(p, { x: 2 * p.x - prec.x, y: 2 * p.y - prec.y }, n++); if (mezzo === 'vapore' && n++ % 2) sbuffo(p); prec = p; }
  }, () => inMoto.get(id) === segno && g.isConnected);
  if (inMoto.get(id) !== segno) return; inMoto.delete(id); v.innerHTML = ''; g.style.transform = `translate(${CASELLE[a].x}px,${CASELLE[a].y}px)`; riordina();
}
const posa = (g, x, y) => { g.querySelector('.gettone').style.transform = `translate(${x}px,${y}px)`; const p = g.querySelector('.punta'); p.style.transform = `rotate(${Math.atan2(y, x)}rad)`; };
// Rimette i medaglioni accanto alle caselle, dove non coprono numeri e nomi.
let ultime = [];
function riordina() { const o = disponi(ultime.map(p => ({ id: p.id, pos: dove.get(p.id) ?? p.pos }))); for (const p of ultime) if (!inMoto.has(p.id)) { const g = pedina(p.id); if (g) posa(g, o[p.id].x, o[p.id].y); } }
function sistemaPedine(pedine, ms, muta) {
  ultime = pedine; const mosse = [];
  for (const p of pedine) {
    const prima = dove.get(p.id); if (prima === p.pos) continue;
    if (prima === undefined || calmo) { dove.set(p.id, p.pos); pedina(p.id).style.transform = `translate(${CASELLE[p.pos].x}px,${CASELLE[p.pos].y}px)`; continue; }
    mosse.push(muoviPedina(p.id, prima, p.pos, p.ultima?.a === p.pos && p.ultima.da === prima ? p.ultima.mezzo : null, ms, muta));
  }
  riordina(); return Promise.all(mosse);
}
function azzeraPedine() { dove.clear(); inMoto.clear(); }

// ---- replay: il percorso segreto si rivela turno per turno
let replay = 0, rivelato = false;
const fermaReplay = () => { replay++; $('moviola').hidden = true; };
const FRASI = { piedi: 'fugge a piedi', omnibus: 'sale sull\'omnibus', vapore: 'prende il Minimetrò', nero: 'usa un biglietto nero', mongolfiera: 'vola via in mongolfiera' };
async function rivedi(v, poi) {
  const io = ++replay, vivo = () => io === replay && S, T = S.tracce, strato = $('replay'), nomi = v.pedine, didascalia = t => { $('mtesto').textContent = t; };
  $('giornale').hidden = $('scena').hidden = true; $('moviola').hidden = false; $('segni').innerHTML = ''; azzeraPedine();
  const fine = () => { if (io !== replay) return; fermaReplay(); rivelato = true; $('scia').innerHTML = strato.innerHTML = ''; azzeraPedine(); disegna(); poi(); };
  $('msalta').onclick = () => { if (vivo()) fine(); };
  $('scia').innerHTML = ''; strato.innerHTML = `<g id="colpi"></g><g id="spettro">${mascheraSVG(T[0].f, '', { x: 0, y: 0 }).replace('translate(-56 0)', 'translate(0 -56)').replace('transform="rotate(-90)"', '')}</g>`;
  const sp = $('spettro'), metti = p => { sp.style.transform = `translate(${p.x}px,${p.y}px)`; }; metti(CASELLE[T[0].f]);
  sistemaPedine(nomi.map((p, i) => ({ id: p.id, pos: T[0].p[i] }))); didascalia(`Il Fantasma era nascosto qui: ${CASELLE[T[0].f].nome}.`); await attendi(1700);
  for (let i = 1; i < T.length && vivo(); i++) {
    const a = T[i - 1], b = T[i];
    if (b.n > a.n) {
      didascalia(`Turno ${b.turno}: il Fantasma ${FRASI[b.mezzo] || 'si muove'}, ${CASELLE[b.f].nome}.`);
      const r = rotta(a.f, b.f, b.mezzo), scia = nodo(r.d, 'stroke="#7a1f24" stroke-width="7" stroke-linecap="round" opacity=".85"');
      if (!await scorri(calmo ? 1 : 700, t => metti(r.punto(t)), vivo)) return; metti(CASELLE[b.f]);
      $('scia').append(scia); $('colpi').insertAdjacentHTML('beforeend', `<g transform="translate(${CASELLE[b.f].x + 17} ${CASELLE[b.f].y + 17})"><circle r="11" fill="#7a1f24" stroke="#f3e7c6" stroke-width="2"/><text class="num tappa" y="5">${b.n}</text></g>`);
    }
    if (b.crimini.length > a.crimini.length) { didascalia(`Turno ${b.turno}: il Fantasma colpisce, ${CASELLE[b.f].nome}!`); $('colpi').insertAdjacentHTML('beforeend', sigillo(b.f)); Suoni.fai('beffa'); await attendi(1100); }
    if (!vivo()) return;
    if (b.p.some((x, k) => x !== a.p[k])) await sistemaPedine(nomi.map((p, k) => ({ id: p.id, pos: b.p[k], ultima: { da: a.p[k], a: b.p[k], mezzo: null } })), 520, true); else await attendi(250);
  }
  if (!vivo()) return; didascalia(v.esito.testo); await attendi(2200); if (vivo()) fine();
}
