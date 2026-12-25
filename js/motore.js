// Regole di "Caccia". Nessuna dipendenza dal browser: gira sul PC che ospita la partita.
const D_ = typeof module !== 'undefined' ? require('./dati.js') : { CASELLE, LINEE, MEZZI, TIPI, NASCONDIGLI, SCENE, UFFICIO, quartiere, QUARTIERI, VICINI };
const REGOLE = { turni: 12, apparizioni: [3, 6, 9, 12, 15], piedi: 9, omnibus: 6, vapore: 3, neri: 3, doppie: 2, scene: 3, crimini: 2, quartieriIniziali: 2, minPedine: 5, secondi: 60 };
// Equilibrio in base a quanti giocano, tarato con partite simulate: in pochi il Fantasma ha una doppia mossa in meno, in otto si mostra più di rado.
const regolePer = n => n <= 6 ? { doppie: 1 } : n >= 8 ? { apparizioni: [4, 8, 12, 16] } : {};
const ABILITA = {
  quartiere: { nome: 'Analisi dei dati', testo: 'Scopri in quale dei quattro quartieri si trova il Fantasma.' },
  tipo: { nome: 'Intervista', testo: 'Scopri se il Fantasma è in un parco, in un luogo noto o in strada.' },
  cronologia: { nome: 'Cronologia', testo: 'Scopri dov\'era il Fantasma due mosse fa.' },
  divieto: { nome: 'Trattativa', testo: 'Vieta al Fantasma omnibus o Minimetrò nella prossima mossa.' },
  blocco: { nome: 'Lavori in corso', testo: 'Chiudi al Fantasma la casella in cui ti trovi, fino a fine partita.' },
  scatto: { nome: 'Scadenza imminente', testo: 'In questo turno ti muovi due volte.' },
  fiuto: { nome: 'Passaparola', testo: 'Scopri se il Fantasma è a due passi o meno da te.' },
  salto: { nome: 'Corsa speciale', testo: 'Raggiungi subito una stazione libera del Minimetrò.' }
};
const rnd = n => Math.floor(Math.random() * n);
const mescola = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function distanze(da, mezzi) {
  const d = Array(D_.CASELLE.length).fill(99), q = [da]; d[da] = 0;
  for (const n of q) for (const v of D_.VICINI[n]) if ((!mezzi || mezzi.includes(v.mezzo)) && d[v.a] === 99) { d[v.a] = d[n] + 1; q.push(v.a); }
  return d;
}
const TERRA = ['piedi', 'omnibus', 'vapore'];

// giocatori: [{id, nome, abilita, colore}]; idFantasma facoltativo
// arrestati: chi è stato accusato per errore nell'indagine; insegue con un gendarme.
function nuovaPartita(giocatori, idFantasma, regole, arrestati = []) {
  const R = { ...REGOLE, ...regolePer(giocatori.length), ...regole };
  const f = idFantasma || giocatori[rnd(giocatori.length)].id;
  const cacciatori = giocatori.filter(g => g.id !== f), det = cacciatori.filter(g => !arrestati.includes(g.id));
  const pedine = det.map(g => ({ ...g, tipo: 'det', piedi: R.piedi, omnibus: R.omnibus, vapore: R.vapore, gettoni: det.length <= 3 ? 2 : 1, mosse: 1, fatto: false }));
  cacciatori.filter(g => arrestati.includes(g.id)).forEach(g => pedine.push({ id: 'a-' + g.id, nome: 'Gendarme di ' + g.nome, sigla: g.nome[0], tipo: 'gendarme', lento: true, guida: g.id, colore: g.colore, mosse: 1, fatto: false }));
  for (let i = 1; pedine.length < R.minPedine; i++) pedine.push({ id: 'g' + i, nome: 'Gendarme ' + i, tipo: 'gendarme', sigla: String(i), guida: cacciatori[(i - 1) % cacciatori.length].id, colore: '#4a5568', mosse: 1, fatto: false });
  const posti = mescola(D_.CASELLE.map(c => c.id)), prese = [];
  for (const p of pedine) { const s = posti.find(x => prese.every(y => distanze(x, ['piedi'])[y] >= 2)) ?? posti.find(x => !prese.includes(x)); p.pos = s; prese.push(s); }
  const lontane = posti.filter(x => pedine.every(p => distanze(p.pos, TERRA)[x] >= 3));
  const pos = (lontane.length ? lontane : posti.filter(x => !prese.includes(x)))[0];
  const dp = distanze(pos, TERRA);
  const scene = mescola(D_.SCENE.filter(s => dp[s] >= 2)).slice(0, R.scene);
  const q = D_.quartiere(pos), visto = [q, ...mescola([0, 1, 2, 3].filter(x => x !== q))].slice(0, R.quartieriIniziali).sort();
  const s = { R, fase: 'fantasma', turno: 1, fantasmaId: f, fantasmaNome: giocatori.find(g => g.id === f).nome, pedine,
    f: { pos, storia: [pos], neri: R.neri, doppie: R.doppie, scene, fatte: [], mongolfiera: true, rimaste: 1, scelta: null, carte: null, inTurno: false, daScoprire: null },
    luoghi: [], visto, tracce: [], registro: [], blocchi: [], divieto: null, abilitaUsata: false, vista: null, eventi: [], esito: null };
  ev(s, 'segnalazione', visto.length > 3 ? 'Nessun testimone: il Fantasma può essere ovunque.' : `Un testimone giura: il Fantasma si nasconde nel quartiere ${visto.map(x => D_.QUARTIERI[x]).join(' o nel ')}.`);
  traccia(s); return s;
}
// Fotografia della partita dopo ogni mossa del Fantasma e a fine turno, per il replay.
const traccia = s => s.tracce.push({ turno: s.turno, f: s.f.pos, mezzo: s.registro.at(-1)?.mezzo || null, n: s.registro.length, crimini: s.f.fatte.slice(), p: s.pedine.map(p => p.pos) });
const ev = (s, tipo, testo, extra) => s.eventi.push({ n: (s.eventi.at(-1)?.n || 0) + 1, tipo, testo, ...extra });
// L'ufficio è la base: ogni investigatore, una volta per partita, vi recupera un biglietto a scelta.
function passaInUfficio(s, p) {
  if (p.tipo !== 'det' || p.pos !== D_.UFFICIO || p.ufficio) return;
  p.ufficio = 'premio'; ev(s, 'ufficio', `${p.nome} passa in ufficio e recupera un biglietto.`, { chi: p.id });
}
const occupate = s => s.pedine.map(p => p.pos);

function mosseFantasma(s) {
  if (s.fase !== 'fantasma' || s.f.scelta || s.f.carte) return [];
  const no = new Set([...occupate(s), ...s.blocchi]);
  return D_.VICINI[s.f.pos].filter(v => !no.has(v.a) && v.mezzo !== s.divieto && (v.mezzo !== 'cunicolo' || s.f.neri > 0));
}
function mossePedina(s, p) {
  if (s.fase !== 'investigatori' || p.fatto) return [];
  const no = new Set(occupate(s));
  return D_.VICINI[p.pos].filter(v => v.mezzo !== 'cunicolo' && !no.has(v.a) && (p.tipo === 'gendarme' ? !(p.lento && v.mezzo === 'vapore') : p[v.mezzo] > 0));
}
function fine(s, chi, testo) { traccia(s); s.fase = 'fine'; s.esito = { chi, testo }; ev(s, 'fine', testo); }

function avviaFantasma(s) {
  s.fase = 'fantasma'; s.f.rimaste = 1; s.f.inTurno = false; s.vista = null;
  if (!mosseFantasma(s).length && !(s.f.mongolfiera && D_.NASCONDIGLI.includes(s.f.pos))) fine(s, 'investigatori', 'Il Fantasma è circondato e non ha più vie di fuga.');
}
function avviaInvestigatori(s) {
  s.fase = 'investigatori'; s.divieto = null; s.abilitaUsata = false;
  for (const p of s.pedine) { p.fatto = false; p.mosse = 1; }
  if (s.pedine.every(p => !mossePedina(s, p).length)) return fine(s, 'fantasma', 'Nessun investigatore può più muoversi. Il Fantasma svanisce.');
  for (const p of s.pedine) if (!mossePedina(s, p).length) p.fatto = true;
}
// chiude una mossa del Fantasma; immersione = salta l'apparizione
function chiudiMossa(s, immersione) {
  const n = s.registro.length, sc = s.f.daScoprire; s.f.scelta = null; s.vista = null; traccia(s);
  // Il luogo di un crimine si scopre solo dopo la mossa successiva del Fantasma.
  if (sc && sc.mossa < n) { s.luoghi.push(sc.casella); s.f.daScoprire = null; ev(s, 'scoperta', `Scoperto il luogo del crimine: ${D_.CASELLE[sc.casella].nome}.`, { casella: sc.casella, mossa: sc.mossa }); }
  if (s.R.apparizioni.includes(n)) {
    if (immersione) ev(s, 'immersione', 'Il Fantasma doveva mostrarsi, ma è sparito in un nascondiglio segreto.');
    else { s.vista = s.f.pos; s.registro[n - 1].vista = s.f.pos; ev(s, 'apparizione', `Il Fantasma è apparso: ${D_.CASELLE[s.f.pos].nome}.`, { casella: s.f.pos }); }
  }
  if (--s.f.rimaste > 0) {
    s.divieto = null;
    if (mosseFantasma(s).length) return;
  }
  avviaInvestigatori(s);
}
function dopoMossa(s) {
  const scelte = [], pos = s.f.pos;
  if (s.f.scene.includes(pos) && !s.f.fatte.includes(pos)) scelte.push('crimine');
  if (D_.NASCONDIGLI.includes(pos)) { scelte.push('nero', 'doppia'); if (s.R.apparizioni.includes(s.registro.length)) scelte.push('immersione'); }
  if (scelte.length) s.f.scelta = scelte; else chiudiMossa(s);
}

// Ritorna null se va bene, altrimenti il messaggio di errore da mostrare.
function azione(s, chi, a) {
  if (s.fase === 'fine') return 'La partita è finita.';
  if (chi === s.fantasmaId) {
    if (s.fase !== 'fantasma') return 'Aspetta che si muovano gli investigatori.';
    const f = s.f;
    if (a.t === 'doppia') { if (f.inTurno || f.scelta || f.carte || f.rimaste > 1 || f.doppie < 1) return 'Doppia mossa non disponibile adesso.'; f.doppie--; f.rimaste = 2; ev(s, 'doppia', 'Il Fantasma si muove due volte di fila!'); return null; }
    if (a.t === 'mongolfiera') {
      if (f.scelta || f.carte || !f.mongolfiera || !D_.NASCONDIGLI.includes(f.pos)) return 'La mongolfiera non è disponibile qui.';
      const no = new Set([...occupate(s), ...s.blocchi, f.pos]);
      f.carte = mescola(D_.CASELLE.map(c => c.id).filter(x => !no.has(x))).slice(0, 2); f.mongolfiera = false; f.inTurno = true;
      ev(s, 'mongolfiera', `Una mongolfiera si alza in volo! Atterrerà qui: ${f.carte.map(c => D_.CASELLE[c].nome).join(' oppure ')}.`, { caselle: f.carte }); return null;
    }
    if (a.t === 'atterra') { if (!f.carte?.includes(a.a)) return 'Scegli una delle due destinazioni.'; f.carte = null; f.pos = a.a; f.storia.push(a.a); s.registro.push({ mezzo: 'mongolfiera' }); dopoMossa(s); return null; }
    if (a.t === 'muovi') {
      if (!mosseFantasma(s).some(m => m.a === a.a && m.mezzo === a.mezzo)) return 'Questa mossa non è possibile.';
      const nero = a.nero || a.mezzo === 'cunicolo';
      if (nero && f.neri < 1) return 'Non hai più biglietti neri.';
      if (nero) f.neri--;
      f.inTurno = true; f.pos = a.a; f.storia.push(a.a); s.registro.push({ mezzo: nero ? 'nero' : a.mezzo }); dopoMossa(s); return null;
    }
    if (a.t === 'scelta') {
      if (!f.scelta?.includes(a.v) && !(a.v === 'niente' && f.scelta)) return 'Scelta non disponibile.';
      if (a.v === 'crimine') {
        f.fatte.push(f.pos); f.daScoprire = { casella: f.pos, mossa: s.registro.length }; ev(s, 'crimine', 'Il Fantasma ha colpito in un luogo noto o in un parco!', { numero: f.fatte.length, mossa: s.registro.length });
        if (f.fatte.length >= s.R.crimini) { fine(s, 'fantasma', 'Il Fantasma ha compiuto i suoi crimini ed è svanito.'); return null; }
        f.scelta = f.scelta.filter(x => x !== 'crimine'); if (!f.scelta.length) chiudiMossa(s); return null;
      }
      if (a.v === 'nero') f.neri++;
      if (a.v === 'doppia') f.doppie++;
      chiudiMossa(s, a.v === 'immersione'); return null;
    }
    return 'Azione sconosciuta.';
  }
  if (a.t === 'ufficio') {
    const p = s.pedine.find(x => x.id === chi);
    if (p?.ufficio !== 'premio' || !TERRA.includes(a.v)) return 'Non hai biglietti da ritirare in ufficio.';
    p[a.v]++; p.ufficio = 'preso'; return null;
  }
  if (s.fase !== 'investigatori') return 'Il Fantasma si sta muovendo.';
  if (a.t === 'muovi') {
    const p = s.pedine.find(x => x.id === (a.pedina || chi));
    if (!p || (p.id !== chi && p.guida !== chi)) return 'Questa pedina non è tua.';
    if (!mossePedina(s, p).some(m => m.a === a.a && m.mezzo === a.mezzo)) return 'Questa mossa non è possibile.';
    if (p.tipo === 'det') p[a.mezzo]--;
    p.ultima = { da: p.pos, a: a.a, mezzo: a.mezzo }; p.pos = a.a; passaInUfficio(s, p); if (--p.mosse <= 0) p.fatto = true;
    if (p.pos === s.f.pos) { fine(s, 'investigatori', `${p.nome} ha catturato il Fantasma: ${D_.CASELLE[p.pos].nome}.`); return null; }
    if (!p.fatto && !mossePedina(s, p).length) p.fatto = true;
    controllaTurno(s); return null;
  }
  if (a.t === 'abilita') {
    const p = s.pedine.find(x => x.id === chi);
    if (!p || p.gettoni < 1) return 'Hai già usato la tua abilità.';
    if (s.abilitaUsata) return 'In questo turno la squadra ha già usato un\'abilità.';
    const C = D_.CASELLE[s.f.pos]; let t, x = {};
    switch (p.abilita) {
      case 'quartiere': t = `il Fantasma è nel quartiere ${D_.QUARTIERI[D_.quartiere(s.f.pos)]}.`; break;
      case 'tipo': t = `il Fantasma si trova in ${D_.TIPI[C.tipo]}.`; break;
      case 'cronologia': { if (s.f.storia.length < 3) return 'È troppo presto: il Fantasma ha fatto meno di due mosse.'; const c = s.f.storia.at(-3); t = `due mosse fa il Fantasma era qui: ${D_.CASELLE[c].nome}.`; x.casella = c; break; }
      case 'divieto': if (!['omnibus', 'vapore'].includes(a.v)) return 'Scegli quale mezzo vietare.'; s.prossimoDivieto = a.v; t = `nella prossima mossa il Fantasma non può usare: ${D_.MEZZI[a.v]}.`; break;
      case 'blocco': if (s.blocchi.includes(p.pos)) return 'Questa casella è già chiusa.'; s.blocchi.push(p.pos); t = `lavori in corso, casella chiusa al Fantasma: ${D_.CASELLE[p.pos].nome}.`; break;
      case 'scatto': if (p.fatto) return 'Usala prima di muoverti.'; p.mosse++; t = 'si muove due volte in questo turno.'; break;
      case 'fiuto': t = distanze(p.pos)[s.f.pos] <= 2 ? 'il Fantasma è vicinissimo, a due passi o meno!' : 'nessuna traccia del Fantasma nei dintorni.'; break;
      case 'salto': { if (p.fatto) return 'Usala prima di muoverti.'; const st = [0, 1, 2, 3, 4, 24]; if (!st.includes(a.v) || occupate(s).includes(a.v)) return 'Scegli una stazione libera.'; p.ultima = { da: p.pos, a: a.v, mezzo: null }; p.pos = a.v; p.fatto = true; passaInUfficio(s, p); t = `arriva di corsa qui: ${D_.CASELLE[a.v].nome}.`; break; }
    }
    p.gettoni--; s.abilitaUsata = true; ev(s, 'abilita', `${p.nome}: ${t}`, { chi, ...x });
    if (p.pos === s.f.pos) { fine(s, 'investigatori', `${p.nome} ha catturato il Fantasma: ${C.nome}.`); return null; }
    controllaTurno(s); return null;
  }
  return 'Azione sconosciuta.';
}
function controllaTurno(s) {
  for (const p of s.pedine) if (!p.fatto && !mossePedina(s, p).length) p.fatto = true;
  if (s.pedine.every(p => p.fatto)) chiudiTurno(s);
}
function chiudiTurno(s) {
  if (s.turno >= s.R.turni) return fine(s, 'fantasma', `Il Fantasma è sfuggito alla cattura per ${s.R.turni} turni.`);
  traccia(s); s.turno++; s.divieto = s.prossimoDivieto || null; s.prossimoDivieto = null; avviaFantasma(s);
}
function tempoScaduto(s) {
  if (s.fase === 'investigatori') { ev(s, 'tempo', 'Tempo scaduto: chi non si è mosso resta fermo.'); return chiudiTurno(s); }
  if (s.fase === 'fantasma') {
    ev(s, 'tempo', 'Tempo scaduto: il Fantasma si muove a caso.');
    for (let i = 0; i < 6 && s.fase === 'fantasma'; i++) {
      if (s.f.scelta) azione(s, s.fantasmaId, { t: 'scelta', v: 'niente' });
      else if (s.f.carte) azione(s, s.fantasmaId, { t: 'atterra', a: s.f.carte[0] });
      else { const m = mosseFantasma(s); if (!m.length) return fine(s, 'investigatori', 'Il Fantasma è circondato e non ha più vie di fuga.'); azione(s, s.fantasmaId, { t: 'muovi', ...m[rnd(m.length)] }); }
    }
  }
}
// Ciò che può vedere un certo giocatore (null = schermo del PC). La posizione segreta esce solo per il Fantasma o a fine partita.
function veduta(s, chi) {
  const io = chi && chi === s.fantasmaId, v = { fase: s.fase, turno: s.turno, turni: s.R.turni, apparizioni: s.R.apparizioni, fantasmaId: s.fantasmaId, fantasmaNome: s.fantasmaNome,
    pedine: s.pedine, registro: s.registro, blocchi: s.blocchi, divieto: s.divieto, abilitaUsata: s.abilitaUsata, vista: s.vista, eventi: s.eventi.slice(-12), esito: s.esito,
    crimini: s.f.fatte.length, scene: s.R.crimini, luoghi: s.luoghi, visto: s.visto, neri: s.f.neri, doppie: s.f.doppie, mongolfiera: s.f.mongolfiera, carte: s.f.carte };
  if (io || s.fase === 'fine') v.f = s.f;
  if (io) v.mosse = mosseFantasma(s);
  else if (chi) v.mosse = Object.fromEntries(s.pedine.filter(p => p.id === chi || p.guida === chi).map(p => [p.id, mossePedina(s, p)]));
  return v;
}
if (typeof module !== 'undefined') module.exports = { REGOLE, regolePer, ABILITA, nuovaPartita, azione, tempoScaduto, veduta, mosseFantasma, mossePedina, distanze };
