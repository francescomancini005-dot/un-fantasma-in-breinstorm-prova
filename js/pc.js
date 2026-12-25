const $ = i => document.getElementById(i), CHIAVE = 'breinstorm-partita-3';
const pers = id => PERSONAGGI.find(p => p.id === id);
const nuovoCodice = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 24]).join('');
let salvata = null; try { salvata = JSON.parse(localStorage.getItem(CHIAVE)); } catch {}
let codice = salvata?.codice || nuovoCodice(), posti = salvata?.posti || {}, modo = salvata?.modo || 'indagine', S = null, resto = 60, pausa = false, chiPausa = '', chiaveFase = '', ultimoEv = 0;
const linee = new Map(); // connessione -> id personaggio
const collegati = () => new Set(linee.values());
const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify({ codice, posti, modo, S: S && S.fase !== 'fine' ? S : null, resto })); } catch {} };

// ---- rete
let peer, tentativi = 0;
function apri() {
  peer = new Peer(idStanza(codice), opzioniPeer());
  peer.on('open', () => { tentativi = 0; mostraQR(); });
  peer.on('connection', c => {
    c.on('data', d => { try { ricevi(c, d); } catch (e) { console.error(e); } });
    c.on('close', () => stacca(c)); c.on('error', () => stacca(c));
    c.on('iceStateChanged', st => { if (/failed|closed/.test(st)) stacca(c); });
  });
  peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch {} }, 2000); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id' && tentativi++ < 8) { $('codice').textContent = 'Riapro la stanza'; peer.destroy(); setTimeout(apri, 4000); }
    else if (e.type === 'unavailable-id') { codice = nuovoCodice(); posti = {}; tentativi = 0; peer.destroy(); apri(); }
    else if (/network|server|socket/.test(e.type)) { $('codice').textContent = 'Connessione assente, riprovo'; if (!peer.open) { peer.destroy(); setTimeout(apri, 5000); } }
  });
}
const indirizzo = () => { const u = new URL('telefono.html', location.href); u.search = ''; u.searchParams.set('s', codice); if (qs.get('peer')) u.searchParams.set('peer', qs.get('peer')); return u.href; };
const qrSVG = () => { const q = qrcode(0, 'M'); q.addData(indirizzo()); q.make(); return q.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); };
function mostraQR() { $('qr').innerHTML = qrSVG(); $('codice').textContent = 'Stanza ' + codice; $('codice').dataset.url = indirizzo(); }
const manda = (c, m) => { try { if (c.open) c.send(m); } catch {} };
function stacca(c) { if (linee.has(c)) { linee.delete(c); aggiorna(); } }
// I telefoni si fanno vivi ogni 3 secondi: un calo breve della rete non li fa uscire, un silenzio lungo sì.
setInterval(() => { for (const c of linee.keys()) if (Date.now() - c.vivo > 25000) stacca(c); }, 2000);
function ricevi(c, d) {
  if (!d || typeof d !== 'object') return; c.vivo = Date.now();
  if (d.t === 'vivo') { if (linee.has(c) || c.scartata) return; d = { t: 'ciao', token: d.token }; }
  if (d.t === 'ciao' || d.t === 'prendi') {
    const token = String(d.token || '').slice(0, 40); if (!token) return; c.token = token;
    let id = Object.keys(posti).find(k => posti[k] === token);
    if (d.t === 'prendi' && pers(d.id)) {
      const libero = !posti[d.id] || posti[d.id] === token || !collegati().has(d.id);
      if (S && S.fase !== 'fine' && !partecipa(S, d.id)) return manda(c, { t: 'errore', m: 'La partita è già iniziata: potrai entrare nella prossima.' });
      if (!libero) return manda(c, { t: 'errore', m: 'Personaggio già preso da un altro telefono.' });
      if (S && S.fase !== 'fine' && id && id !== d.id) return manda(c, { t: 'errore', m: 'Non puoi cambiare personaggio durante la partita.' });
      if (id) delete posti[id]; posti[d.id] = token; id = d.id;
    }
    for (const [k, v] of linee) if (k !== c && v === id && id) { linee.delete(k); k.scartata = true; manda(k, { t: 'errore', m: 'Hai aperto il gioco su un\'altra pagina.' }); }
    c.scartata = false; linee.set(c, id || null); salva(); return aggiorna();
  }
  const id = linee.get(c); if (!id) return;
  if (d.t === 'lascia' && !S) { delete posti[id]; linee.set(c, null); return aggiorna(); }
  if (d.t === 'inizia' && !S) return pronti().length < minimo() ? manda(c, { t: 'errore', m: `Per iniziare servono almeno ${minimo()} giocatori con il personaggio scelto.` }) : inizia();
  if (d.t === 'pausa' && S && S.fase !== 'fine') return mettiPausa(!!d.v, pers(id).nome);
  if (d.t === 'azione' && S) {
    if (pausa) return manda(c, { t: 'errore', m: 'La partita è in pausa.' });
    if (inIndagine()) { const e = azioneIndagine(S, id, d.a || {}); return e ? manda(c, { t: 'errore', m: e }) : aggiorna(); }
    const prima = S.registro.length, e = azione(S, id, d.a || {});
    if (e) return manda(c, { t: 'errore', m: e });
    if (S.registro.length > prima) { const m = S.registro.at(-1).mezzo; Suoni.fai(m === 'omnibus' || m === 'vapore' ? m : 'passo'); } aggiorna();
  }
}
// ---- partita
const pronti = () => Object.keys(posti).filter(id => collegati().has(id));
const minimo = () => modo === 'indagine' ? MINIMO_INDAGINE : 2;
function inizia() {
  const chi = pronti().map(id => { const p = pers(id); return { id, nome: p.nome, abilita: p.abilita, colore: p.colore }; });
  if (chi.length < minimo()) return; S = modo === 'indagine' ? nuovaIndagine(chi) : nuovaPartita(chi); chiaveFase = ''; ultimoEv = 0; pausa = false; chiusura = null; rivelato = false; fermaReplay(); Suoni.avvia(); primaVolta = true; aggiorna();
}
function aggiorna() {
  if (S) {
    passaAllaCaccia(); const k = chiaveDi(S); if (k !== chiaveFase) { if (inIndagine() || !(S.fase === 'fantasma' && chiaveFase.startsWith('fantasma,' + S.turno) && S.f.rimaste === +chiaveFase.split(',')[2])) resto = durataDi(S); chiaveFase = k; }
  }
  for (const [c, id] of linee) manda(c, S ? { t: 'gioco', tu: id, v: id ? vedi(S, id) : null, pausa, resto } : { t: 'sala', modo, tu: id, presi: pronti() });
  salva(); disegna();
}
setInterval(() => {
  if (!S || S.fase === 'fine' || pausa) return;
  if (!inIndagine() && !collegati().has(S.fantasmaId)) { mettiPausa(true); return; }
  resto--; if (resto <= 10 && resto > 0) Suoni.fai('tic'); if (resto <= 0) { inIndagine() ? avanti(S) : tempoScaduto(S); chiaveFase = ''; aggiorna(); } else tempo();
}, 1000);
function mettiPausa(v, chi = '') { if (!S || S.fase === 'fine') return; pausa = v; chiPausa = v ? chi : ''; if (!v) chiusura = null; Suoni.ferma(v); aggiorna(); }
// Pannello a tutto schermo: pausa, oppure richiesta di conferma per chiudere la partita.
let chiusura = null; // null, oppure { ripresa: true se prima della richiesta si stava giocando }
function pannelloPausa() {
  const q = $('fermo'), su = !!S && pausa && S.fase !== 'fine'; q.hidden = !su; $('pausa').textContent = pausa ? 'Riprendi' : 'Pausa'; if (!su) { q.dataset.k = ''; return; }
  const via = !inIndagine() && !collegati().has(S.fantasmaId), k = [!!chiusura, via, chiPausa].join(); if (q.dataset.k === k) return; q.dataset.k = k;
  q.innerHTML = chiusura ? '<div><h2>Terminare la partita?</h2><p>La partita in corso andrà persa e tornerete alla schermata iniziale.</p><button id="fNo">Continua a giocare</button><button id="fSi" class="rosso">Termina la partita</button></div>'
    : `<div><h2>Partita in pausa</h2><p>${via ? 'Il Fantasma è scollegato. Quando rientra dal telefono potete riprendere.' : chiPausa ? `L'ha chiesta ${chiPausa}. Il tempo è fermo.` : 'Il tempo è fermo e nessuno può muoversi.'}</p><button id="fRiprendi" ${via ? 'disabled' : ''}>Riprendi la partita</button><button id="fQr" class="sec">Mostra il QR code</button><button id="fTermina" class="sec">Termina la partita</button></div>`;
  if (chiusura) { $('fSi').onclick = torna; $('fNo').onclick = () => { if (chiusura.ripresa) mettiPausa(false); else { chiusura = null; pannelloPausa(); } }; $('fNo').focus(); }
  else { $('fRiprendi').onclick = () => mettiPausa(false); $('fQr').onclick = () => $('entra').click(); $('fTermina').onclick = chiediFine; $('fRiprendi').focus(); }
}
function chiediFine() { if (!S) return; if (S.fase === 'fine') return torna(); chiusura = { ripresa: !pausa }; $('giornale').hidden = true; if (pausa) pannelloPausa(); else mettiPausa(true); }
addEventListener('keydown', e => { if (e.key === 'Escape' && S && S.fase !== 'fine' && !e.repeat) { if (chiusura) $('fNo').click(); else mettiPausa(!pausa); } });
const tempo = () => { $('tempo').textContent = pausa ? 'II' : resto; $('tempo').classList.toggle('poco', resto <= 10); };

// ---- schermo
const ICONE = { piedi: 'M8 20l3-7 3 3v5M11 13l1-5 4 3 3 0M12 8l-4 2-1 4', omnibus: 'M3 6h18v10H3zM3 11h18M9 6v5M15 6v5M7 16v3M17 16v3', vapore: 'M4 9h10v8H4zM14 6h5v11h-5zM6 9V5h3v4M3 20h18', nero: 'M9 9a3 3 0 1 1 4 3l-1 2M12 18v1', mongolfiera: 'M12 3a6 6 0 0 1 6 6c0 4-4 6-4 8h-4c0-2-4-4-4-8a6 6 0 0 1 6-6zM10 19h4v2h-4z' };
const icona = m => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="${MEZZI[m]}"><path d="${ICONE[m]}"/></svg>`;
let primaVolta = true;
function disegna() {
  const c = collegati(); $('ingresso').hidden = !!S; $('partita').hidden = !S; pannelloPausa();
  if (!S) {
    $('posti').innerHTML = PERSONAGGI.map(p => `<div class="posto ${posti[p.id] && c.has(p.id) ? 'si' : ''}">${ritratto(p, 118)}<div><b>${p.nome}</b><small>${posti[p.id] && c.has(p.id) ? 'Presente' : p.ruolo}</small><em>${p.motto}</em></div></div>`).join('');
    const n = pronti().length, m = minimo(), tel = linee.size, senza = tel - n; $('inizia').disabled = n < m; $('inizia').textContent = modo === 'indagine' ? 'Inizia l\'indagine' : 'Inizia la caccia';
    for (const b of document.querySelectorAll('.modo')) { b.classList.toggle('sec', b.dataset.modo !== modo); b.setAttribute('aria-pressed', b.dataset.modo === modo); }
    $('attesa').textContent = (n >= m ? `${n} pronti. ${modo === 'indagine' ? 'L\'assassino' : 'Il Fantasma'} sarà estratto a sorte.` : tel < m ? `Telefoni collegati: ${tel}. Ne servono almeno ${m}.` : `Telefoni collegati: ${tel}. Per iniziare, almeno ${m} devono toccare il proprio personaggio.`) + (senza > 0 && tel > 1 ? ` ${senza === 1 ? 'Un telefono deve' : senza + ' telefoni devono'} ancora scegliere il personaggio.` : ''); $('riprendi').hidden = !salvata?.S; return;
  }
  const ind = inIndagine(), v = vedi(S, null), m = $('mappa'); $('partita').dataset.modo = ind ? 'indagine' : 'caccia'; if (!ind) $('riunione').hidden = true;
  if (primaVolta || !m.firstChild) { m.innerHTML = sfondoMappa() + cornice + '<g id="zone"></g><g id="scia"></g>' + caselleMappa() + '<g id="segni"></g><g id="replay"></g><g id="orme"></g><g id="pedine"></g>'; $('pedine').innerHTML = v.pedine.map(pedinaSVG).join(''); azzeraPedine(); $('fgra').innerHTML = FANTASMA_SVG(64); primaVolta = false; }
  const moviola = !$('moviola').hidden; if (!moviola) sistemaPedine(v.pedine);
  for (const p of v.pedine) m.querySelector(`[data-p="${p.id}"]`).classList.toggle('manca', !p.fatto && ['investigatori', 'indagine'].includes(v.fase));
  if (ind) { tempo(); return disegnaIndagine(v); }
  $('zone').innerHTML = v.fase !== 'fine' && v.registro.every(r => r.vista == null) && v.registro.length < v.apparizioni[0] ? quartieriSVG(v.visto) : '';
  const ulti = v.registro.map((r, i) => r.vista != null ? [r.vista, i + 1] : 0).filter(Boolean).pop();
  if (!moviola) $('segni').innerHTML = v.blocchi.map(b => `<path d="M-20-20L20 20M20-20L-20 20" transform="translate(${CASELLE[b].x} ${CASELLE[b].y})" stroke="#a02a2f" stroke-width="7" stroke-linecap="round"/>`).join('')
    + v.luoghi.map(sigillo).join('')
    + (v.vista != null ? `<circle class="apparso" cx="${CASELLE[v.vista].x}" cy="${CASELLE[v.vista].y}" r="34" fill="none" stroke="#a02a2f" stroke-width="7"/>` : '')
    + (ulti ? mascheraSVG(ulti[0], `<circle cx="22" cy="-18" r="11" fill="#7a1f24" stroke="#f3e7c6" stroke-width="2"/><text class="num" x="22" y="-13" style="fill:#fff">${ulti[1]}</text>`) : '')
    + (v.carte || []).map(x => `<circle cx="${CASELLE[x].x}" cy="${CASELLE[x].y}" r="30" fill="none" stroke="#6b5aa8" stroke-width="7"/>`).join('')
    + (v.fase === 'fine' && rivelato ? v.f.fatte.map(sigillo).join('') : '');
  if (!moviola) $('scia').innerHTML = v.fase === 'fine' && rivelato ? v.f.storia.slice(1).map((x, i) => `<path d="${rotta(v.f.storia[i], x, v.registro[i].mezzo).d}" fill="none" stroke="#7a1f24" stroke-width="8" stroke-dasharray="14 8"/>`).join('') : '';
  $('turno').textContent = `Turno ${v.turno} di ${v.turni}`;
  const manca = v.pedine.filter(p => !p.fatto).length;
  $('fase').textContent = pausa ? (c.has(S.fantasmaId) ? 'Partita in pausa' : 'In pausa: il Fantasma è scollegato') : v.fase === 'fantasma' ? 'Il Fantasma si muove nell\'ombra' : v.fase === 'fine' ? 'Partita finita' : `Tocca agli investigatori: ne ${manca === 1 ? 'manca 1' : 'mancano ' + manca}`;
  tempo(); $('fnome').textContent = `Interpretato da ${v.fantasmaNome}`; $('fris').textContent = `${v.neri} ${v.neri === 1 ? 'biglietto nero' : 'biglietti neri'}, ${v.doppie} ${v.doppie === 1 ? 'doppia mossa' : 'doppie mosse'}` + (v.divieto ? `. Vietato: ${MEZZI[v.divieto]}` : '');
  $('crimini').innerHTML = Array.from({ length: v.scene }, (_, i) => `<i class="${i < v.crimini ? 'si' : ''}"></i>`).join('');
  const posti_ = Math.max(16, v.registro.length);
  $('diario').innerHTML = Array.from({ length: posti_ }, (_, i) => { const r = v.registro[i]; return `<li class="${v.apparizioni.includes(i + 1) ? 'occhio ' : ''}${r ? r.mezzo : ''}">${r ? icona(r.mezzo) + (r.vista != null ? `<b>${r.vista + 1}</b>` : '') : i + 1}</li>`; }).join('');
  $('squadra').innerHTML = v.pedine.map(p => { const q = pers(p.id); return `<div class="inv ${p.fatto && v.fase === 'investigatori' ? 'fatto' : ''} ${q && !c.has(p.id) ? 'via' : ''}">${q ? ritratto(q, 46) : '<span></span>'}<div><b>${p.nome}</b><small>${CASELLE[p.pos].id + 1}, ${CASELLE[p.pos].nome}</small></div>${q ? `<div class="big"><span class="p" title="A piedi">${p.piedi}</span><span class="o" title="Omnibus">${p.omnibus}</span><span class="v" title="Minimetrò">${p.vapore}</span></div>` : ''}</div>`; }).join('');
  $('cronaca').innerHTML = v.eventi.slice(-3).reverse().map(e => `<li>${e.testo}</li>`).join('') || '<li>Tutto tranquillo, per ora.</li>';
  for (const e of v.eventi) if (e.n > ultimoEv) { ultimoEv = e.n; if (e.tipo === 'crimine') prima(e); else if (e.tipo === 'apparizione') { Suoni.fai('campana'); scena('Il Fantasma si mostra', CASELLE[e.casella].nome, 3200); } else if (e.tipo === 'fine') { const preso = v.esito.chi === 'investigatori', mia = S; setTimeout(() => { if (S !== mia) return; $('giornale').hidden = true; scena(preso ? 'Preso!' : 'Svanito nella nebbia', v.esito.testo, 3600, preso); setTimeout(() => { if (S === mia) rivedi(v, () => finale(v)); }, 3400); }, inMoto.size ? 1700 : 0); } else if (e.tipo === 'mongolfiera' || e.tipo === 'doppia') Suoni.fai('beffa'); }
}
let chiudiS;
// Scena a tutto schermo per i soli momenti chiave; sbarre = cattura.
function scena(titolo, testo, durata, sbarre) {
  const q = $('scena'); clearTimeout(chiudiS); q.hidden = true; void q.offsetWidth;
  q.className = sbarre ? 'cattura' : ''; q.innerHTML = `<i class="nebbia"></i><i class="nebbia due"></i><div class="volto">${FANTASMA_SVG(260)}${sbarre ? '<div class="sbarre"></div>' : ''}</div><h2>${titolo}</h2><p>${testo}</p>`;
  q.hidden = false; chiudiS = setTimeout(() => { q.hidden = true; }, durata);
}
let chiudiG;
function giornale(html, durata) { clearTimeout(chiudiG); $('giornale').firstElementChild.innerHTML = html; $('giornale').hidden = false; if (durata) chiudiG = setTimeout(() => { $('giornale').hidden = true; }, durata); }
const usate = [];
function notizia() { let l = NOTIZIE.map((_, i) => i).filter(i => !usate.includes(i)); if (!l.length) { usate.length = 0; l = [0]; } const i = l[rnd(l.length)]; usate.push(i); return i; }
function prima(e) { const i = notizia(); Suoni.fai('crimine'); giornale(`<p class="testata">La Gazzetta di Perugia</p><h2>${NOTIZIE[i][0]}</h2><p>${NOTIZIE[i][1]}</p><p><b>Crimine ${e.numero} di ${S.R.crimini}.</b> ${e.numero < S.R.crimini ? 'Il luogo si scoprirà dopo la prossima mossa del Fantasma.' : ''}</p>`, 8000); }
function finale(v) {
  const vinto = v.esito.chi === 'investigatori'; Suoni.fai(vinto ? 'vittoria' : 'beffa');
  giornale(`<p class="testata">La Gazzetta di Perugia</p><h2>${vinto ? 'Fantasma in manette!' : 'Il Fantasma la fa franca!'}</h2>${vinto ? FANTASMA_SVG(120) : ritratto(pers(v.fantasmaId), 120)}<p>${v.esito.testo}</p><p>Sotto il cappello c'era ${v.fantasmaNome}.${S.caso ? ` ${S.caso.risolto ? `Il caso era stato risolto il giorno ${S.caso.risolto.giorno}.` : 'Il caso era rimasto irrisolto.'}` : ''}</p><button id="g1">Nuova partita</button><button id="g2" class="sec">Rivedi il percorso</button>`);
  $('g1').onclick = torna; $('g2').onclick = () => rivedi(v, () => finale(v)); $('esci').textContent = 'Nuova partita';
}
function torna() { fermaReplay(); S = null; salvata = null; pausa = false; chiusura = null; chiPausa = ''; Suoni.ferma(false); $('esci').textContent = 'Termina'; $('giornale').hidden = $('scena').hidden  = true; primaVolta = true; aggiorna(); }
$('inizia').onclick = inizia;
for (const b of document.querySelectorAll('.modo')) b.onclick = () => { modo = b.dataset.modo; aggiorna(); };
$('riprendi').onclick = () => { S = salvata.S; resto = salvata.resto; ultimoEv = S.eventi.at(-1)?.n || 0; chiaveFase = chiaveDi(S); salvata = null; primaVolta = true; Suoni.avvia(); mettiPausa(true); };
$('pausa').onclick = () => mettiPausa(!pausa);
$('audio').onclick = () => { Suoni.avvia(); $('audio').textContent = Suoni.alterna() ? 'Musica attiva' : 'Musica spenta'; };
$('entra').onclick = () => { giornale(`<p class="testata">Rientra nella partita</p><div style="width:280px;margin:16px auto">${qrSVG()}</div><p>Stanza ${codice}</p><button id="g1">Chiudi</button>`); $('g1').onclick = () => { $('giornale').hidden = true; }; };
$('esci').onclick = chiediFine;
$('fondale').innerHTML = sfondoMappa() + caselleMappa();
disegna(); apri();
