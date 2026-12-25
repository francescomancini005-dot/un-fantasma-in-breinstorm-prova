// Regole di "Indagine e caccia": prima il caso, poi la caccia. Come motore.js, non dipende dal browser.
const I_ = typeof module !== 'undefined' ? { ...require('./dati.js'), ...require('./motore.js'), ...require('./casi.js') } : { CASELLE, SCENE, UFFICIO, VICINI, distanze, nuovaPartita, regolePer, REGOLE, VITTIME, ARMI, MOVENTI, CATEGORIE };
const DURATE = { ruoli: 60, indagine: 60, riunione: 150, voto: 60, esito: 14, caso: 60 };
const MINIMO_INDAGINE = 3, GIORNI = 3;
const caso_ = n => Math.floor(Math.random() * n), mischia = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = caso_(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DIST = I_.CASELLE.map(c => I_.distanze(c.id, ['piedi', 'omnibus', 'vapore']));
const nota_ = (s, tipo, testo, extra) => s.eventi.push({ n: (s.eventi.at(-1)?.n || 0) + 1, tipo, testo, ...extra });

// Tratti dei sospettati: ogni giorno i nuovi indizi restringono il cerchio, il terzo giorno resta solo il colpevole.
function assegnaTratti(ids, colpevole) {
  const nomi = mischia(Object.keys(I_.CATEGORIE)).slice(0, 5), cat = [nomi.slice(0, 2), nomi.slice(2, 4), nomi.slice(4)], n = ids.length, tratti = {};
  const soglie = [n >= 7 ? 4 : n >= 4 ? 3 : 2, n >= 4 ? 2 : 1, 1], vero = Object.fromEntries(nomi.map(c => [c, caso_(2)]));
  for (const id of ids) tratti[id] = Object.fromEntries(nomi.map(c => [c, caso_(2)])); tratti[colpevole] = { ...vero };
  let dentro = mischia(ids.filter(i => i !== colpevole));
  cat.forEach((cc, g) => {
    const tiene = dentro.slice(0, soglie[g] - 1), esce = dentro.slice(soglie[g] - 1);
    for (const id of tiene) for (const c of cc) tratti[id][c] = vero[c];
    esce.forEach((id, k) => { cc.forEach(c => { tratti[id][c] = caso_(2); }); const c = cc[k % cc.length]; tratti[id][c] = 1 - vero[c]; });
    dentro = tiene;
  });
  return { cat, tratti, vero };
}
function nuovaIndagine(giocatori, idColpevole) {
  const ids = giocatori.map(g => g.id), colpevole = idColpevole || ids[caso_(ids.length)], n = ids.length, armi = mischia(I_.ARMI.map((_, i) => i)).slice(0, 4);
  const pos = mischia(I_.CASELLE.filter(c => c.id !== I_.UFFICIO).map(c => c.id)), prese = [];
  for (const _ of ids) prese.push(pos.find(x => prese.every(y => DIST[x][y] >= 2) && !prese.includes(x)) ?? pos.find(x => !prese.includes(x)));
  const luogo = mischia(I_.SCENE.filter(x => !prese.includes(x)))[0];
  const s = { modo: 'indagine', fase: 'ruoli', giorno: 1, giro: 1, giri: n <= 4 ? 3 : 2, giocatori, colpevole, ...assegnaTratti(ids, colpevole),
    pedine: giocatori.map((g, i) => ({ ...g, tipo: 'det', pos: prese[i], fatto: false, arrestato: false, verifiche: 0 })),
    caso: { vittima: caso_(I_.VITTIME.length), movente: caso_(I_.MOVENTI.length), arma: armi[caso_(4)], armi: armi.slice().sort((a, b) => a - b) }, innocue: null,
    delitti: [luogo], punti: [], visitati: {}, taccuini: Object.fromEntries(ids.map(i => [i, []])), bacheca: [], inquinamenti: 0, pronti: [], voti: {}, votoArma: {}, esitoVoto: null, risolto: null, eventi: [] };
  s.innocue = mischia(armi.filter(a => a !== s.caso.arma)); preparaGiorno(s);
  nota_(s, 'delitto', `${I_.VITTIME[s.caso.vittima][0]}: delitto in questo luogo, ${I_.CASELLE[luogo].nome}. L'assassino è uno di voi.`, { casella: luogo });
  return s;
}
function preparaGiorno(s) {
  const n = s.giocatori.length, quanti = Math.min(9, Math.max(6, n + 2)), nArma = quanti > 6 ? 2 : 1, cc = s.cat[s.giorno - 1];
  const no = new Set([...s.pedine.map(p => p.pos), ...s.delitti]), liberi = mischia(I_.SCENE.filter(x => !no.has(x))), scelti = [];
  while (scelti.length < quanti) scelti.push(liberi.find(x => !scelti.includes(x) && scelti.every(y => DIST[x][y] >= 2)) ?? liberi.find(x => !scelti.includes(x)));
  s.punti = scelti.map((casella, i) => i < nArma ? { casella, tipo: 'arma', arma: s.innocue[s.giorno - 1], falso: false } : { casella, tipo: 'tratto', cat: cc[(i - nArma) % cc.length], val: s.vero[cc[(i - nArma) % cc.length]], falso: false });
  s.visitati = Object.fromEntries(s.giocatori.map(g => [g.id, []])); s.inquinamenti = n >= 6 ? 2 : 1; s.giro = 1; s.voti = {}; s.votoArma = {}; s.esitoVoto = null; s.pronti = []; for (const p of s.pedine) p.fatto = false;
}
const liberi_ = s => s.pedine.filter(p => !p.arrestato);
// Dove si può andare in questo giro: i luoghi vicini ancora da vedere (almeno tre) e l'ufficio per far analizzare un indizio.
function mete(s, p) {
  if (s.fase !== 'indagine' || p.fatto) return [];
  const l = s.punti.map(x => x.casella).filter(x => !s.visitati[p.id].includes(x)).sort((a, b) => DIST[p.pos][a] - DIST[p.pos][b]).filter((x, i) => i < 3 || DIST[p.pos][x] <= 4);
  if (s.taccuini[p.id].some(i => !i.analisi) && p.pos !== I_.UFFICIO) l.push(I_.UFFICIO);
  return l;
}
// Strada più breve, casella per casella, per mostrare lo spostamento sulla mappa.
function tragitto(da, a) {
  const passi = []; let x = da;
  while (x !== a && passi.length < 20) { const v = I_.VICINI[x].filter(v => v.mezzo !== 'cunicolo').sort((p, q) => DIST[p.a][a] - DIST[q.a][a])[0]; passi.push({ da: x, a: v.a, mezzo: v.mezzo }); x = v.a; }
  return passi;
}
const opposto = (s, i) => i.tipo === 'arma' ? { ...i, arma: s.caso.armi.find((a, k) => a !== i.arma && k >= (i.casella % 4)) ?? s.caso.armi.find(a => a !== i.arma) } : { ...i, val: 1 - i.val };

function azioneIndagine(s, chi, a) {
  const p = s.pedine.find(x => x.id === chi); if (!p) return 'Non partecipi a questa partita.';
  if (a.t === 'pronto') { if (!['ruoli', 'riunione', 'esito', 'caso'].includes(s.fase)) return 'Non adesso.'; if (!s.pronti.includes(chi)) s.pronti.push(chi); if (s.pedine.every(x => s.pronti.includes(x.id))) avanti(s); return null; }
  if (a.t === 'muovi') {
    if (s.fase !== 'indagine') return 'Adesso non ci si sposta.'; if (!mete(s, p).includes(a.a)) return 'Non puoi andare lì in questo giro.';
    p.tragitto = tragitto(p.pos, a.a); p.pos = a.a; p.fatto = true;
    if (a.a === I_.UFFICIO) p.verifiche++;
    else {
      const x = s.punti.find(q => q.casella === a.a); s.visitati[chi].push(a.a);
      const i = { n: s.taccuini[chi].length + 1, giorno: s.giorno, casella: x.casella, tipo: x.tipo, cat: x.cat, val: x.val, arma: x.arma };
      if (x.falso) { if (i.tipo === 'arma') i.arma = s.caso.arma; else i.val = 1 - i.val; } i.falso = x.falso; s.taccuini[chi].push(i);
    }
    if (s.pedine.every(q => q.fatto)) fineGiro(s); return null;
  }
  if (a.t === 'condividi') {
    if (!['indagine', 'riunione'].includes(s.fase)) return 'Adesso non puoi scrivere in bacheca.';
    const i = s.taccuini[chi].find(x => x.n === a.n); if (!i) return 'Indizio non trovato.'; if (i.detto) return 'Lo hai già scritto in bacheca.';
    const d = a.v === 'opposto' ? opposto(s, i) : i; i.detto = a.v === 'opposto' ? 'opposto' : 'vero';
    s.bacheca.push({ chi, giorno: i.giorno, casella: i.casella, tipo: d.tipo, cat: d.cat, val: d.val, arma: d.arma }); return null;
  }
  if (a.t === 'verifica') {
    if (p.verifiche < 1) return 'Per far analizzare un indizio devi passare dall\'ufficio.'; const i = s.taccuini[chi].find(x => x.n === a.n); if (!i || i.analisi) return 'Scegli un indizio non ancora analizzato.';
    p.verifiche--; i.analisi = i.falso ? 'falso' : 'autentico'; return null;
  }
  if (a.t === 'inquina') {
    if (chi !== s.colpevole || s.fase !== 'indagine') return 'Azione non disponibile.'; if (s.inquinamenti < 1) return 'Per oggi hai già inquinato abbastanza prove.';
    const x = s.punti.find(q => q.casella === a.a); if (!x || x.falso) return 'Scegli un altro luogo.'; x.falso = true; s.inquinamenti--; return null;
  }
  if (a.t === 'voto') {
    if (s.fase !== 'voto') return 'Non è il momento di votare.'; if (p.arrestato) return 'Dalla cella non si vota.'; if (a.v !== 'nessuno' && (a.v === chi || !liberi_(s).some(q => q.id === a.v))) return 'Non puoi accusare questa persona.';
    if (a.v !== 'nessuno' && !s.caso.armi.includes(a.arma)) return 'Scegli anche l\'arma.';
    s.voti[chi] = a.v; if (a.v !== 'nessuno') s.votoArma[chi] = a.arma; if (liberi_(s).every(q => s.voti[q.id])) conta(s); return null;
  }
  return 'Azione sconosciuta.';
}
function fineGiro(s) { if (s.giro >= s.giri) { s.fase = 'riunione'; s.pronti = []; nota_(s, 'riunione', 'Riunione in ufficio: confrontate gli indizi.'); } else { s.giro++; for (const p of s.pedine) p.fatto = false; } }
const primo = o => { const v = Object.entries(o).sort((a, b) => b[1] - a[1]); return v.length && (v.length < 2 || v[0][1] > v[1][1]) ? v[0][0] : null; };
function conta(s) {
  const c = {}, w = {}; for (const p of liberi_(s)) { const v = s.voti[p.id] || 'nessuno'; c[v] = (c[v] || 0) + 1; }
  const x = primo(c), accusato = x && x !== 'nessuno' ? x : null; for (const id in s.votoArma) if (s.voti[id] === accusato) w[s.votoArma[id]] = (w[s.votoArma[id]] || 0) + 1;
  const k = primo(w), arma = accusato ? +(k ?? Object.keys(w)[0]) : null;
  s.esitoVoto = { conteggio: c, voti: { ...s.voti }, accusato, giusto: accusato === s.colpevole, arma, armaGiusta: arma === s.caso.arma }; s.fase = 'esito'; s.pronti = [];
  if (accusato && !s.esitoVoto.giusto) s.pedine.find(p => p.id === accusato).arrestato = true;
  const nome = accusato && s.giocatori.find(g => g.id === accusato).nome;
  nota_(s, 'voto', !accusato ? 'Nessun arresto: la squadra non è d\'accordo.' : s.esitoVoto.giusto ? `${nome} è il Fantasma!` : `${nome} era innocente. Il Fantasma è ancora libero.`);
}
function dopoVoto(s) {
  const innocenti = liberi_(s).filter(p => p.id !== s.colpevole).length;
  if (s.esitoVoto.giusto) { s.risolto = { giorno: s.giorno, arma: s.esitoVoto.armaGiusta }; }
  if (s.esitoVoto.giusto || s.giorno >= GIORNI || innocenti < 2) { s.fase = 'caso'; s.pronti = []; nota_(s, 'caso', s.risolto ? 'Caso risolto: ora bisogna prenderlo.' : 'Il Fantasma getta la maschera e fugge.'); return; }
  s.giorno++; const l = mischia(I_.SCENE.filter(x => !s.delitti.includes(x) && !s.pedine.some(p => p.pos === x)))[0]; s.delitti.push(l); preparaGiorno(s); s.fase = 'indagine';
  nota_(s, 'notte', `Nella notte il Fantasma ha colpito ancora: ${I_.CASELLE[l].nome}.`, { casella: l });
}
// Passa alla fase successiva, quando tutti sono pronti o il tempo è scaduto.
function avanti(s) {
  if (s.fase === 'ruoli') { s.fase = 'indagine'; s.pronti = []; } else if (s.fase === 'indagine') fineGiro(s); else if (s.fase === 'riunione') { s.fase = 'voto'; s.voti = {}; s.votoArma = {}; } else if (s.fase === 'voto') conta(s); else if (s.fase === 'esito') dopoVoto(s); else if (s.fase === 'caso') s.fase = 'caccia';
}
// Quanto è andata bene l'indagine decide le condizioni della caccia.
function vantaggi(s) {
  const n = s.giocatori.length, b = { ...I_.REGOLE, ...I_.regolePer(n) }, g = s.risolto?.giorno, r = {}, testi = [];
  if (g === 1) { r.quartieriIniziali = 1; r.doppie = Math.max(0, b.doppie - 1); r.neri = b.neri - 1; testi.push('Caso risolto il primo giorno: si sa da quale quartiere parte il Fantasma, che perde una doppia mossa e un biglietto nero.'); }
  else if (g === 2) { r.quartieriIniziali = 1; r.doppie = Math.max(0, b.doppie - 1); testi.push('Caso risolto il secondo giorno: si sa da quale quartiere parte il Fantasma, che perde una doppia mossa.'); }
  else if (g === 3) testi.push('Caso risolto il terzo giorno: un testimone indica due quartieri.');
  else { r.quartieriIniziali = 4; r.neri = b.neri + 1; r.doppie = b.doppie + 1; testi.push('Caso irrisolto: nessun testimone, e il Fantasma ha un biglietto nero e una doppia mossa in più.'); }
  if (s.risolto?.arma) { r.neri = (r.neri ?? b.neri) - 1; testi.push('Avete indovinato anche l\'arma: il Fantasma ha un biglietto nero in meno.'); }
  const a = s.pedine.filter(p => p.arrestato).map(p => p.nome); if (a.length) testi.push(`${a.join(' e ')} ${a.length > 1 ? 'guidano' : 'guida'} un gendarme: niente abilità e niente Minimetrò.`);
  return { regole: r, testi };
}
function creaCaccia(s) {
  const v = vantaggi(s), c = I_.nuovaPartita(s.giocatori, s.colpevole, v.regole, s.pedine.filter(p => p.arrestato).map(p => p.id));
  c.modo = 'caccia'; c.caso = { risolto: s.risolto, arma: s.caso.arma, movente: s.caso.movente, vittima: s.caso.vittima }; return c;
}
// Ciò che può vedere un giocatore (null = schermo del PC). Il colpevole compare solo a caso chiuso.
function vedutaIndagine(s, chi) {
  const chiuso = s.fase === 'caso', v = { modo: 'indagine', fase: s.fase, giorno: s.giorno, giorni: GIORNI, giro: s.giro, giri: s.giri, vittima: s.caso.vittima, armi: s.caso.armi, categorie: s.cat.slice(0, s.giorno).flat(), oggi: s.cat[s.giorno - 1],
    tratti: Object.fromEntries(Object.entries(s.tratti).map(([id, t]) => [id, Object.fromEntries(s.cat.slice(0, s.giorno).flat().map(c => [c, t[c]]))])),
    pedine: s.pedine.map(({ id, nome, colore, tipo, pos, fatto, arrestato, tragitto }) => ({ id, nome, colore, tipo, pos, fatto, arrestato, tragitto })), delitti: s.delitti, punti: ['indagine', 'riunione'].includes(s.fase) ? s.punti.map(p => p.casella) : [],
    bacheca: s.bacheca, pronti: s.pronti, votato: Object.keys(s.voti), esitoVoto: s.fase === 'esito' || chiuso ? s.esitoVoto : null, eventi: s.eventi.slice(-8) };
  if (chiuso) v.finale = { colpevole: s.colpevole, arma: s.caso.arma, movente: s.caso.movente, risolto: s.risolto, vantaggi: vantaggi(s).testi };
  const p = s.pedine.find(x => x.id === chi);
  if (p) { const F = chi === s.colpevole; v.io = { fantasma: F, arrestato: p.arrestato, verifiche: p.verifiche, mete: mete(s, p), voto: s.voti[chi], taccuino: s.taccuini[chi].map(({ falso, ...i }) => i), ...(F ? { inquinamenti: s.inquinamenti, inquinati: s.punti.filter(x => x.falso).map(x => x.casella) } : {}) }; }
  return v;
}
if (typeof module !== 'undefined') module.exports = { DURATE, MINIMO_INDAGINE, nuovaIndagine, azioneIndagine, avanti, creaCaccia, vedutaIndagine, vantaggi, mete, liberi_ };
