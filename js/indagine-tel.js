// Comandi dell'indagine sul telefono: ruolo segreto, luoghi, taccuino, sospettati e voto.
let segreto = false, scheda = 'indizi', accusa = null, armaScelta = null;
const appunti = {}; // segni personali sui sospettati: restano solo su questo telefono
const strada_ = {}, passiFino = (a, b) => (strada_[a] ??= distanze(a, ['piedi', 'omnibus', 'vapore']))[b];
const fraseVal = i => i.tipo === 'arma' ? `Arma esclusa: ${ARMI[i.arma]}` : `${CATEGORIE[i.cat].nome}: ${CATEGORIE[i.cat].val[i.val]}`;
const nuovaPartitaTel = () => { segreto = false; scheda = 'indizi'; accusa = armaScelta = null; for (const k in appunti) delete appunti[k]; };
function disegnaIndagineTel(v) {
  const g = pers(M.tu), io = v.io; if (!io) return; const p = v.pedine.find(x => x.id === M.tu), tocca = !M.pausa && (v.fase === 'indagine' && !p.fatto || v.fase === 'voto' && !io.arrestato && !io.voto || ['ruoli', 'riunione', 'caso'].includes(v.fase) && !v.pronti.includes(M.tu));
  document.body.classList.remove('coperto'); $('pedineTab').innerHTML = '';
  $('testa').innerHTML = `${ritratto(g, 66)}<div><h1>${g.nome}</h1><p>${p.pos + 1}, ${CASELLE[p.pos].nome}</p></div><div class="big">${v.giorno}/${v.giorni}<p>giorno</p></div><button class="sec ferma" data-pausa aria-label="${M.pausa ? 'Riprendi la partita' : 'Metti in pausa'}">${M.pausa ? '▶\uFE0E' : 'II'}</button>`;
  const avv = { ruoli: v.pronti.includes(M.tu) ? 'Aspetta che tutti leggano il proprio ruolo.' : 'Leggi il tuo ruolo, senza farti vedere.', indagine: p.fatto ? 'Mossa fatta. Aspetta i colleghi.' : `Giro ${v.giro} di ${v.giri}. Scegli dove indagare.`, riunione: 'Riunione: raccontate che cosa avete trovato.', voto: io.arrestato ? 'Dalla cella non si vota.' : io.voto ? 'Voto consegnato.' : 'Chi è stato? Vota in segreto.', esito: 'Guardate il PC per il verdetto.', caso: 'Caso chiuso. Preparatevi alla caccia.' }[v.fase];
  $('avviso').textContent = M.pausa ? 'Partita in pausa.' : avv; $('avviso').className = tocca ? 'tocca' : '';
  $('gioco').querySelector('.cornice').hidden = v.fase !== 'indagine'; if (v.fase === 'indagine') mappaIndagine(v, p, tocca);
  let o = '';
  if (M.pausa) o += '<button data-pausa>Riprendi la partita</button>';
  const fascicolo = `<section class="fasc"><button class="${v.fase === 'ruoli' && !segreto ? '' : 'sec'}" data-segreto>${segreto ? 'Nascondi il ruolo segreto' : v.fase === 'ruoli' ? 'Tocca per leggere il ruolo' : 'Ruolo segreto'}</button>${segreto ? carta(v, io) : ''}</section>`;
  if (v.fase === 'ruoli') o += fascicolo + `<button data-pronto ${v.pronti.includes(M.tu) || !letto ? 'disabled' : ''}>Ho letto, sono pronto</button><p class="nota">L'assassino è uno di voi. Trovatelo in ${v.giorni} giorni, confrontando gli indizi con i tratti dei sospettati.</p>`;
  if (v.fase === 'indagine' && tocca) o += (sel ? `<button class="conferma" data-ok>Vai: ${CASELLE[sel.a].nome}</button>` : '') + '<h2>Dove vuoi andare?</h2>' + io.mete.map(x => { const d = passiFino(p.pos, x); return `<button class="mossa meta ${x === UFFICIO ? 'uff' : ''} ${sel?.a === x ? 'scelta' : ''}" data-meta="${x}"><i>${x + 1}</i>${CASELLE[x].nome}<small>${x === UFFICIO ? 'Fai analizzare un indizio' : d === 1 ? 'a un passo' : `a ${d} passi`}</small></button>`; }).join('');
  if (v.fase === 'riunione') o += `<button data-pronto ${v.pronti.includes(M.tu) ? 'disabled' : ''}>Pronto a votare</button>`;
  if (v.fase === 'voto' && !io.arrestato && !io.voto) o += `<h2>Chi accusi?</h2><div class="lista-s">${v.pedine.filter(x => !x.arrestato && x.id !== M.tu).map(x => `<button class="sosp ${accusa === x.id ? 'scelta' : ''}" data-accusa="${x.id}">${ritratto(pers(x.id), 46)}<b>${x.nome}</b>${segnoMio(x.id)}</button>`).join('')}<button class="sosp ${accusa === 'nessuno' ? 'scelta' : ''}" data-accusa="nessuno"><b>Nessuno, non siamo sicuri</b></button></div>`
    + (accusa && accusa !== 'nessuno' ? `<h2>Con quale arma?</h2><div class="due">${v.armi.map(a => `<button class="${armaScelta === a ? 'arma-si' : 'sec'}" data-arma="${a}">${ARMI[a]}</button>`).join('')}</div>` : '') + `<button class="conferma rosso" data-vota ${accusa && (accusa === 'nessuno' || armaScelta != null) ? '' : 'disabled'}>Consegna il voto</button>`;
  if (v.fase === 'caso') o += `<button data-pronto ${v.pronti.includes(M.tu) ? 'disabled' : ''}>Sono pronto per la caccia</button><p class="nota">${v.finale.vantaggi.join('<br>')}</p><p class="nota">${v.finale.colpevole === M.tu ? 'Sei tu il Fantasma: ora fuggi.' : `Il Fantasma è ${pers(v.finale.colpevole).nome}. Ora va preso.`}</p>`;
  if (['indagine', 'riunione', 'voto'].includes(v.fase)) o += `<div class="schede"><button class="${scheda === 'indizi' ? '' : 'sec'}" data-scheda="indizi">I miei indizi (${io.taccuino.length})</button><button class="${scheda === 'sosp' ? '' : 'sec'}" data-scheda="sosp">Sospettati</button></div>` + (scheda === 'indizi' ? taccuino(v, io) : sospettatiTel(v)) + fascicolo;
  $('comandi').innerHTML = o;
  $('istruzioni').innerHTML = `<h3>Obiettivo</h3><p>Uno di voi è l'assassino. Scoprite chi è e con quale arma ha colpito. Poi inizia la caccia.</p><h3>Indagine</h3><p>In ogni giro scegli un luogo con la lente. L'indizio dice un tratto dell'assassino oppure esclude un'arma, e lo leggi solo tu. Puoi scriverlo in bacheca com'è o raccontare il contrario.</p><p>In ufficio, casella ${UFFICIO + 1}, puoi scoprire se un indizio è autentico o inquinato.</p><h3>Voto</h3><p>Vince chi ha più voti. Con un pareggio nessuno viene arrestato. Chi è accusato per errore continua a indagare senza votare, e nella caccia guida un gendarme.</p><h3>Caccia</h3><p>Prima chiudete il caso, meno risorse ha il Fantasma. Indovinare l'arma gli toglie un biglietto nero.</p>`;
}
let letto = false;
function carta(v, io) {
  letto = true; if (!io.fantasma) return '<div class="carta-r"><h3>Sei innocente</h3><p>Trova chi mente. Confronta gli indizi con i tratti dei sospettati e controlla che le versioni coincidano.</p></div>';
  const inq = v.fase === 'indagine' ? `<p>Prove da inquinare oggi: ${io.inquinamenti}. Chi leggerà l'indizio dopo di te vedrà il contrario.</p>${v.punti.map(x => `<button class="sec" data-inq="${x}" ${io.inquinamenti && !io.inquinati.includes(x) ? '' : 'disabled'}>${x + 1}, ${CASELLE[x].nome}${io.inquinati.includes(x) ? ' (inquinato)' : ''}</button>`).join('')}` : '';
  return `<div class="carta-r fant">${FANTASMA_SVG(84)}<h3>Il Fantasma sei tu</h3><p>Fai finta di niente. Menti in bacheca, inquina le prove e fai accusare qualcun altro. Se resisti, la caccia inizia a tuo favore.</p>${inq}</div>`;
}
function taccuino(v, io) {
  if (!io.taccuino.length) return '<p class="nota">Qui compariranno gli indizi che trovi. Li vedi solo tu.</p>';
  const parla = ['indagine', 'riunione'].includes(v.fase);
  return io.taccuino.slice().reverse().map(i => `<article class="indizio ${i.n === io.taccuino.length ? 'nuovo' : ''}"><p class="dove">Giorno ${i.giorno}, casella ${i.casella + 1}, ${CASELLE[i.casella].nome}</p><p class="frase">${testoIndizio(i)}</p><div class="riga-i">${i.tipo === 'arma' ? '' : segno(i.cat, i.val, true)}${i.analisi ? `<b class="esame ${i.analisi}">${i.analisi === 'falso' ? 'Inquinato: è vero il contrario' : 'Autentico'}</b>` : ''}</div>${i.detto ? `<p class="detto">${i.detto === 'vero' ? 'Scritto in bacheca.' : 'In bacheca hai raccontato altro.'}</p>` : parla ? `<p class="detto">Che cosa scrivi in bacheca?</p><div class="due"><button data-dici="vero" data-n="${i.n}">${i.tipo === 'arma' ? 'Scrivi la verità' : `Scrivi «${CATEGORIE[i.cat].val[i.val]}»`}</button><button class="sec" data-dici="opposto" data-n="${i.n}">${i.tipo === 'arma' ? 'Scrivi un\'altra arma' : `Scrivi «${CATEGORIE[i.cat].val[1 - i.val]}»`}</button></div>` : ''}${io.verifiche && !i.analisi ? `<button class="sec" data-esame="${i.n}">Fai analizzare questo indizio</button>` : ''}</article>`).join('');
}
const segnoMio = id => ({ no: '<i class="mio-s no">Escluso</i>', si: '<i class="mio-s si">Sospetto</i>' })[appunti[id]] || '';
const sospettatiTel = v => `<p class="nota">Tocca un nome per segnarlo come sospetto o escluso. Lo vedi solo tu.</p><div class="lista-s">${v.pedine.map(x => `<button class="sosp ${appunti[x.id] || ''}" data-segna="${x.id}" ${x.arrestato || x.id === M.tu ? 'disabled' : ''}>${ritratto(pers(x.id), 46)}<b>${x.nome}${x.arrestato ? '<small>innocente</small>' : x.id === M.tu ? '<small>tu</small>' : ''}</b>${segnoMio(x.id)}<span class="tt">${v.categorie.map(k => segno(k, v.tratti[x.id][k])).join('')}</span></button>`).join('')}</div><h2>La bacheca dice</h2><div class="nota bil-t">${v.categorie.map(k => [0, 1].map(y => `<span>${segno(k, y, true)} ${v.bacheca.filter(b => b.cat === k && b.val === y).length}</span>`).join('')).join('')}</div>`;
function mappaIndagine(v, p, tocca) {
  preparaMini(); $('zone').innerHTML = '';
  const m = tocca ? v.io.mete : []; inquadra([p.pos, ...m]);
  $('strade').innerHTML = sel ? stradeAperte(p.pos, []) + percorso(p.pos, sel.a) : '';
  $('sopra').innerHTML = v.delitti.map(sigillo).join('') + v.punti.map(lente).join('') + v.pedine.map(pedinaSVG).join('') + m.map(x => `<circle class="bersaglio" data-meta="${x}" cx="${CASELLE[x].x}" cy="${CASELLE[x].y}" r="27" fill="${sel?.a === x ? '#ffd96a' : '#fff'}" fill-opacity="${sel?.a === x ? .5 : .1}" stroke="${sel?.a === x ? '#7a1f24' : '#e0a526'}" stroke-width="8"/>`).join('');
}
const percorso = (da, a) => tragitto(da, a).map(x => stradeAperte(x.da, [{ a: x.a, mezzo: x.mezzo }]).replace(/^<rect[^>]*>/, '')).join('');
function tastoIndagine(d) {
  if (d.meta) sel = { a: +d.meta }; else if ('ok' in d) agisci({ t: 'muovi', a: sel.a }); else if ('segreto' in d) segreto = !segreto; else if ('pronto' in d) { segreto = false; manda({ t: 'azione', a: { t: 'pronto' } }); }
  else if (d.scheda) scheda = d.scheda; else if (d.dici) manda({ t: 'azione', a: { t: 'condividi', n: +d.n, v: d.dici } }); else if (d.esame) manda({ t: 'azione', a: { t: 'verifica', n: +d.esame } }); else if (d.inq) manda({ t: 'azione', a: { t: 'inquina', a: +d.inq } });
  else if (d.segna) appunti[d.segna] = { undefined: 'si', si: 'no', no: undefined }[appunti[d.segna]]; else if (d.accusa) accusa = d.accusa; else if (d.arma) armaScelta = +d.arma; else if ('vota' in d) { manda({ t: 'azione', a: { t: 'voto', v: accusa, arma: armaScelta } }); } else return false;
  return true;
}
