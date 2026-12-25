const $ = i => document.getElementById(i), pers = id => PERSONAGGI.find(p => p.id === id), stanza = (qs.get('s') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8);
let token; try { token = localStorage.getItem('breinstorm-token'); } catch {} if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem('breinstorm-token', token); } catch {} }
let peer, con, M = null, sel = null, attiva = null, nero = false, zoom = 330, centro = null, coperto = false, chiave = '', ritentare;
const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { $('toast').hidden = true; }, 3800); };
const manda = m => { if (con?.open) con.send(m); else toast('Non sei collegato al PC. Riprovo.'); };
const agisci = a => { manda({ t: 'azione', a }); sel = null; nero = false; };

function collega() {
  clearTimeout(ritentare); if (!stanza) { $('rete').textContent = 'Inquadra il QR code sullo schermo del PC per entrare.'; return; }
  try { peer?.destroy(); } catch {}
  const p = peer = new Peer(opzioniPeer()); const riprova = t => { if (p !== peer) return; $('rete').hidden = false; $('rete').textContent = t; clearTimeout(ritentare); ritentare = setTimeout(collega, 3000); };
  p.on('open', () => { const c = con = p.connect(idStanza(stanza), { reliable: true }); c.on('open', () => { clearTimeout(ritentare); $('rete').hidden = true; c.send({ t: 'ciao', token }); }); c.on('data', ricevi); c.on('close', () => riprova('Collegamento perso, riprovo')); });
  p.on('error', e => riprova(e.type === 'peer-unavailable' ? 'Non trovo il PC. Controlla che il gioco sia aperto.' : 'Collegamento difficile, riprovo'));
  ritentare = setTimeout(() => { if (!con?.open) riprova('Collegamento lento, riprovo'); }, 12000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sveglio(); if (stanza && !con?.open) collega(); } });
async function sveglio() { try { await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('click', sveglio, { once: true });

function ricevi(m) {
  if (m.t === 'errore') return toast(m.m);
  const prima = M; M = m;
  if (m.t === 'gioco' && m.v) { const ind = m.v.modo === 'indagine', k = ind ? 'i' + m.v.fase + m.v.giorno + m.v.giro : m.v.fase + m.v.turno + m.v.registro.length; if (ind && m.v.fase === 'ruoli' && !chiave.startsWith('iruoli')) { nuovaPartitaTel(); letto = false; } if (ind && m.v.fase === 'voto' && k !== chiave) accusa = armaScelta = null; if (k !== chiave) { chiave = k; sel = null; nero = false; centro = null; if (prima && (ind ? ['indagine', 'riunione', 'voto'].includes(m.v.fase) : toccaMe())) try { navigator.vibrate?.(120); } catch {} } }
  disegna();
}
const mie = () => M.v.pedine.filter(p => p.id === M.tu || p.guida === M.tu);
const fant = () => M.v.fantasmaId === M.tu;
const toccaMe = () => !M.pausa && (fant() ? M.v.fase === 'fantasma' : M.v.fase === 'investigatori' && mie().some(p => !p.fatto));

$('avvia').onclick = () => manda({ t: 'inizia' });
function disegna() {
  const g = M.t === 'gioco' && M.v; $('sala').hidden = !!g; $('gioco').hidden = !g;
  if (!g) {
    const presi = M.presi || []; $('salat').textContent = M.t === 'gioco' ? 'Partita in corso. Se ne facevi parte, scegli il tuo personaggio per rientrare.' : M.tu ? (presi.length < 2 ? 'Sei dentro. Aspetta che almeno un altro giocatore scelga il personaggio.' : `Siete pronti in ${presi.length}. Quando ci siete tutti, iniziate da qui o dal PC. Gioco scelto: ${M.modo === 'indagine' ? 'Indagine e caccia, da 3 giocatori' : 'Caccia'}.`) : 'Sei collegato. Ora tocca il tuo personaggio per entrare in partita.';
    const minimo = M.modo === 'indagine' ? 3 : 2; $('avvia').hidden = !(M.t === 'sala' && M.tu && presi.length >= minimo); $('avvia').textContent = M.modo === 'indagine' ? 'Inizia l\'indagine' : 'Inizia la caccia';
    $('scelta').innerHTML = PERSONAGGI.map(p => `<button data-id="${p.id}" class="${M.tu === p.id ? 'mio' : ''}" ${presi.includes(p.id) && M.tu !== p.id ? 'disabled' : ''}><img src="volti/${p.id}.webp" alt="" style="border-color:${p.colore}"><b>${p.nome}</b><small>${p.ruolo}</small><em>${p.motto}</em></button>`).join('');
    $('scelta').onclick = e => { const b = e.target.closest('button'); if (b) manda({ t: 'prendi', token, id: b.dataset.id }); }; return;
  }
  if (M.v.modo === 'indagine') return disegnaIndagineTel(M.v);
  $('gioco').querySelector('.cornice').hidden = false;
  const v = M.v, io = pers(M.tu), F = fant(); document.body.classList.toggle('coperto', F && coperto);
  if (!F) { const m = mie(); if (!m.some(p => p.id === attiva) || (m.find(p => p.id === attiva).fatto && m.some(p => !p.fatto))) attiva = (m.find(p => !p.fatto) || m[0]).id; }
  const p = F ? null : v.pedine.find(x => x.id === attiva), pos = F ? v.f.pos : p.pos;
  $('testa').innerHTML = `${F ? FANTASMA_SVG(66) : ritratto(io, 66)}<div><h1>${F ? 'Il Fantasma' : io.nome}</h1><p class="segreto">${pos + 1}, ${CASELLE[pos].nome}</p></div><div class="big">${v.turno}/${v.turni}<p>turno</p></div>${v.fase === 'fine' ? '' : `<button class="sec ferma" data-pausa aria-label="${M.pausa ? 'Riprendi la partita' : 'Metti in pausa'}">${M.pausa ? '▶\uFE0E' : 'II'}</button>`}`;
  const avv = v.fase === 'fine' ? v.esito.testo : M.pausa ? 'Partita in pausa.' : F ? (v.f.scelta ? 'Cosa fai in questa casella?' : v.fase === 'fantasma' ? 'Tocca a te. Scegli dove fuggire.' : 'Gli investigatori ti cercano.') : v.fase === 'fantasma' ? 'Il Fantasma si muove nell\'ombra.' : toccaMe() ? 'Tocca a te. Scegli dove andare.' : 'Mossa fatta. Aspetta i colleghi.';
  $('avviso').textContent = avv; $('avviso').className = toccaMe() ? 'tocca' : '';
  $('pedineTab').innerHTML = !F && mie().length > 1 ? mie().map(q => `<button class="${q.id === attiva ? '' : 'sec'}" data-ped="${q.id}">${q.nome}${q.fatto ? ' ✓' : ''}</button>`).join('') : '';
  const mosse = F ? v.mosse : v.mosse[attiva] || []; mappaMini(v, F, pos, mosse); comandi(v, F, p, mosse);
}
const preparaMini = () => { const s = $('mini'); if (!s.firstChild) s.innerHTML = sfondoMappa(false) + '<g id="strade"></g><g id="zone"></g>' + caselleMappa() + '<g id="sopra"></g>'; };
function mappaMini(v, F, pos, mosse) {
  preparaMini();
  inquadra([pos, ...(toccaMe() ? mosse.map(m => m.a) : [])]);
  $('zone').innerHTML = v.fase !== 'fine' && v.registro.length < v.apparizioni[0] ? quartieriSVG(v.visto) : '';
  $('strade').innerHTML = toccaMe() && mosse.length ? stradeAperte(pos, sel ? mosse.filter(m => m.a === sel.a && m.mezzo === sel.mezzo) : mosse) : '';
  let o = v.luoghi.map(sigillo).join('') + v.blocchi.map(b => `<path d="M-20-20L20 20M20-20L-20 20" transform="translate(${CASELLE[b].x} ${CASELLE[b].y})" stroke="#a02a2f" stroke-width="7"/>`).join('') + v.pedine.map(pedinaSVG).join('');
  if (v.vista != null) o += `<circle class="apparso" cx="${CASELLE[v.vista].x}" cy="${CASELLE[v.vista].y}" r="32" fill="none" stroke="#a02a2f" stroke-width="6"/>`;
  if (v.f) o += v.f.scene.map(x => `<g transform="translate(${CASELLE[x].x} ${CASELLE[x].y})"><circle r="27" fill="none" stroke="${v.f.fatte.includes(x) ? '#777' : '#a02a2f'}" stroke-width="6" stroke-dasharray="10 5"/></g>`).join('');
  if (F) o += mascheraSVG(pos);
  if (toccaMe()) for (const x of new Set(mosse.map(m => m.a))) o += `<circle class="bersaglio" data-a="${x}" cx="${CASELLE[x].x}" cy="${CASELLE[x].y}" r="25" fill="${sel?.a === x ? '#ffd96a' : '#fff'}" fill-opacity="${sel?.a === x ? .55 : .15}" stroke="${sel?.a === x ? '#7a1f24' : '#d2a955'}" stroke-width="7"/>`;
  $('sopra').innerHTML = o;
}
// Alla nuova mossa la mappa si centra da sola su dove siete e su dove potete andare.
function inquadra(caselle) {
  if (!centro) {
    const l = caselle.map(i => CASELLE[i]), x = l.map(c => c.x), y = l.map(c => c.y), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y), s = $('mini'), r = s.clientHeight / (s.clientWidth || 1) || .8;
    centro = { x: (a + b) / 2, y: (c + d) / 2 - 12 }; zoom = Math.min(1500, Math.max(290, b - a + 120, (d - c + 150) / r));
  }
  vista();
}
const vista = () => { const s = $('mini'), r = s.clientHeight / (s.clientWidth || 1) || .8, h = zoom * r; s.setAttribute('viewBox', `${centro.x - zoom / 2} ${centro.y - h / 2} ${zoom} ${h}`); };
const lista = mosse => mosse.map((m, i) => `<button class="mossa ${m.mezzo} ${sel && sel.a === m.a && sel.mezzo === m.mezzo ? 'scelta' : ''}" data-i="${i}"><i>${m.a + 1}</i>${CASELLE[m.a].nome}<small>${MEZZI[m.mezzo]}</small></button>`).join('');
function comandi(v, F, p, mosse) {
  let o = ''; const tocca = toccaMe();
  if (F) {
    const f = v.f;
    if (tocca && f.scelta) o += f.scelta.map(x => ({ crimine: '<button class="rosso" data-s="crimine">Compi il crimine qui</button>', nero: '<button data-s="nero">Nascondiglio: prendi un biglietto nero</button>', doppia: '<button data-s="doppia">Nascondiglio: prendi una doppia mossa</button>', immersione: '<button data-s="immersione">Nascondiglio: salta l\'apparizione</button>' })[x]).join('') + '<button class="sec" data-s="niente">Prosegui senza fare nulla</button>';
    else if (tocca && f.carte) o += '<h2>Dove atterra la mongolfiera?</h2>' + f.carte.map(x => `<button data-at="${x}">${x + 1}, ${CASELLE[x].nome}</button>`).join('');
    else if (tocca) {
      if (sel) o += `${sel.mezzo !== 'cunicolo' ? `<label class="nero"><input type="checkbox" id="nero" ${nero ? 'checked' : ''} ${f.neri ? '' : 'disabled'}>Nascondi il mezzo con un biglietto nero (${f.neri})</label>` : ''}<button class="conferma" data-ok>Vai a ${CASELLE[sel.a].nome}</button>`;
      if (f.rimaste > 1) o += '<p class="nota">Doppia mossa attiva: ti muovi due volte.</p>';
      o += '<h2>Mosse possibili</h2>' + lista(mosse) + '<div class="due">' + `<button class="sec" data-doppia ${f.doppie && !f.inTurno && f.rimaste === 1 ? '' : 'disabled'}>Doppia mossa (${f.doppie})</button><button class="sec" data-mongo ${f.mongolfiera && NASCONDIGLI.includes(f.pos) ? '' : 'disabled'}>Mongolfiera (${f.mongolfiera ? 1 : 0})</button></div>`;
    }
    const n = v.registro.length, pros = v.apparizioni.find(x => x > n);
    o += `<h2>I tuoi crimini</h2><p class="nota segreto">${f.scene.map(x => `${x + 1}, ${CASELLE[x].nome}${f.fatte.includes(x) ? ' (compiuto)' : ''}`).join('<br>')}</p>${pros ? `<p class="nota">Dovrai mostrarti ${pros - n === 1 ? 'alla prossima mossa' : `fra ${pros - n} mosse`}. Biglietti neri: ${f.neri}.</p>` : ''}<button class="sec" data-copri>${coperto ? 'Mostra di nuovo lo schermo' : 'Nascondi lo schermo ai curiosi'}</button>`;
  } else {
    if (p.tipo === 'det') o += `<div class="big2"><span class="p">A piedi: ${p.piedi}</span><span class="o">Omnibus: ${p.omnibus}</span><span class="v">Minimetrò: ${p.vapore}</span></div>`;
    if (v.pedine.find(x => x.id === M.tu)?.ufficio === 'premio') o += '<h2>Biglietto dall\'ufficio</h2><p class="nota">Sei passato in ufficio: scegli quale biglietto recuperare.</p><div class="due">' + ['piedi', 'omnibus', 'vapore'].map(m => `<button data-uff="${m}">${MEZZI[m]}</button>`).join('') + '</div>';
    if (tocca && sel) o += `<button class="conferma" data-ok>Vai a ${CASELLE[sel.a].nome}</button>`;
    if (tocca && mosse.length) o += '<h2>Mosse possibili</h2>' + lista(mosse);
    const io = v.pedine.find(x => x.id === M.tu);
    if (!io) o += '<p class="nota">Sei stato accusato per errore: insegui il Fantasma guidando un gendarme, senza biglietti da contare e senza Minimetrò.</p>';
    else { const ab = ABILITA[io.abilita], ok = v.fase === 'investigatori' && !M.pausa && io.gettoni > 0 && !v.abilitaUsata;
    o += `<h2>${NOMI_ABILITA[io.abilita]}</h2><p class="nota">${ab.testo} ${io.gettoni ? `Ti ${io.gettoni === 1 ? 'resta 1 uso' : `restano ${io.gettoni} usi`}, e la squadra può usare un'abilità per turno.` : 'Già usata.'}</p>`;
    if (io.abilita === 'divieto') o += `<div class="due"><button data-ab="omnibus" ${ok ? '' : 'disabled'}>Vieta l'omnibus</button><button data-ab="vapore" ${ok ? '' : 'disabled'}>Vieta il Minimetrò</button></div>`;
    else if (io.abilita === 'salto') o += '<div class="due">' + [0, 1, 2, 3, 4, 24].map(x => `<button data-ab="${x}" ${ok && !io.fatto && !v.pedine.some(q => q.pos === x) ? '' : 'disabled'}>${CASELLE[x].nome}</button>`).join('') + '</div>';
    else o += `<button data-ab ${ok && !(io.abilita === 'scatto' && io.fatto) ? '' : 'disabled'}>Usa l'abilità</button>`; }
    const ind = v.eventi.filter(e => ['abilita', 'apparizione', 'segnalazione', 'scoperta'].includes(e.tipo)).slice(-3).reverse(); if (ind.length) o += '<h2>Ultimi indizi</h2><p class="nota">' + ind.map(e => e.testo).join('<br>') + '</p>';
  }
  if (M.pausa && v.fase !== 'fine') o = '<button data-pausa>Riprendi la partita</button><p class="nota">Il tempo è fermo e nessuno può muoversi. Per chiudere la partita usate il PC.</p>' + o;
  $('comandi').innerHTML = v.fase === 'fine' ? '<p class="nota">Guardate il PC per il percorso completo del Fantasma e per iniziare una nuova partita.</p>' : o;
  $('istruzioni').innerHTML = F ? `<h3>Obiettivo</h3><p>Resisti ${v.turni} turni oppure compi ${v.scene} crimini. Hai ${M.v.f?.scene.length || 3} luoghi possibili, cerchiati di rosso.</p><p>Ogni crimine lascia una traccia: il luogo compare sulla mappa dopo la tua mossa successiva.</p><h3>Le tue mosse</h3><p>Gli altri vedono solo il mezzo che usi. Dopo le mosse ${v.apparizioni.join(', ')} devi mostrarti.</p><p>Il biglietto nero nasconde il mezzo e apre i cunicoli etruschi. La doppia mossa ti fa muovere due volte.</p><h3>Nascondigli</h3><p>Nelle caselle con il cilindro puoi prendere un biglietto, saltare un'apparizione o fuggire in mongolfiera, una volta sola.</p><p>Se un investigatore arriva sulla tua casella, sei catturato.</p>`
    : `<h3>Obiettivo</h3><p>Raggiungi la casella del Fantasma entro ${v.turni} turni. Vincete e perdete tutti insieme.</p><h3>Le tue mosse</h3><p>Ogni spostamento consuma un biglietto. Due investigatori non possono stare sulla stessa casella.</p><p>Se passi dall'ufficio Breinstorm, casella ${UFFICIO + 1}, recuperi un biglietto a scelta. Vale una volta per partita.</p><h3>Come trovarlo</h3><p>Sul PC vedete i mezzi usati dal Fantasma. Dopo le mosse ${v.apparizioni.join(', ')} deve mostrarsi: da lì ragionate su dove può essere arrivato.</p><p>All'inizio un testimone indica due quartieri: il Fantasma parte da uno di quelli. Sulla mappa sono contornati di rosso fino alla prima apparizione.</p><p>Se compie ${v.scene} crimini, vince lui. Il luogo di un crimine si scopre dopo la sua mossa successiva.</p>`;
  $('istruzioni').innerHTML += '<h3>Pausa</h3><p>Chiunque può fermare e riprendere la partita con il tasto in alto a destra. Per terminarla si usa il PC.</p><h3>Mappa</h3><p>Linea marrone tratteggiata: a piedi. Linea verde: omnibus. Linea rossa: Minimetrò a vapore. Puntini neri: cunicoli, solo per il Fantasma.</p>';
}
$('gioco').addEventListener('click', e => {
  const b = e.target.closest('button,.bersaglio'); if (!b || !M?.v) return; const d = b.dataset; if ('pausa' in d) return manda({ t: 'pausa', v: !M.pausa });
  if (M.v.modo === 'indagine' && b.id !== 'piu' && b.id !== 'meno') { if (tastoIndagine(d)) disegna(); return; }
  const F = fant(), mosse = F ? M.v.mosse : M.v.mosse[attiva] || [];
  if (d.i) sel = mosse[+d.i]; else if (b.classList.contains('bersaglio')) { const l = mosse.filter(m => m.a === +d.a), k = l.findIndex(m => m === sel || (sel?.a === m.a && sel?.mezzo === m.mezzo)); sel = l[(k + 1) % l.length]; }
  else if ('ok' in d) agisci({ t: 'muovi', a: sel.a, mezzo: sel.mezzo, nero, pedina: F ? undefined : attiva });
  else if (d.uff) agisci({ t: 'ufficio', v: d.uff }); else if (d.s) agisci({ t: 'scelta', v: d.s }); else if (d.at) agisci({ t: 'atterra', a: +d.at }); else if ('doppia' in d) agisci({ t: 'doppia' }); else if ('mongo' in d) agisci({ t: 'mongolfiera' });
  else if ('ab' in d) agisci({ t: 'abilita', v: /^\d+$/.test(d.ab) ? +d.ab : d.ab }); else if ('copri' in d) coperto = !coperto; else if (d.ped) { attiva = d.ped; sel = null; centro = null; }
  else if (b.id === 'piu' || b.id === 'meno') { zoom = Math.min(1500, Math.max(200, zoom * (b.id === 'piu' ? .72 : 1.4))); return vista(); } else return; disegna();
});
$('gioco').addEventListener('change', e => { if (e.target.id === 'nero') nero = e.target.checked; });
{ let t = null; const s = $('mini'); s.addEventListener('pointerdown', e => { t = { x: e.clientX, y: e.clientY }; }); addEventListener('pointerup', () => { t = null; });
  s.addEventListener('pointermove', e => { if (!t || !centro) return; const k = zoom / s.clientWidth; centro.x = Math.min(1550, Math.max(50, centro.x - (e.clientX - t.x) * k)); centro.y = Math.min(920, Math.max(20, centro.y - (e.clientY - t.y) * k)); t = { x: e.clientX, y: e.clientY }; vista(); }); }
setInterval(() => { try { if (con?.open) con.send({ t: 'vivo', token }); } catch {} }, 3000);
collega();
