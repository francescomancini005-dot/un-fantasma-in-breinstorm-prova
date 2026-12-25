// Personaggi di fantasia. Qui si cambiano nomi, ruoli e motti.
const PERSONAGGI = [
  { id: 'ada', nome: 'Ada', ruolo: 'Ispettrice in incognito', motto: '«La polvere racconta sempre qualcosa.»', abilita: 'quartiere', colore: '#2f6fb0' },
  { id: 'bastiano', nome: 'Bastiano', ruolo: 'Orologiaio in pensione', motto: '«Ogni alibi ha un ingranaggio rotto.»', abilita: 'cronologia', colore: '#e0a526' },
  { id: 'clotilde', nome: 'Clotilde', ruolo: 'Attrice di teatro', motto: '«Conosco una maschera quando la vedo.»', abilita: 'divieto', colore: '#c2502a' },
  { id: 'donato', nome: 'Donato', ruolo: 'Postino del quartiere', motto: '«Suono sempre due volte.»', abilita: 'scatto', colore: '#5c6670' },
  { id: 'elvira', nome: 'Elvira', ruolo: 'Fotografa ambulante', motto: '«Fermo così. Colpevole, sorrida.»', abilita: 'tipo', colore: '#2e8b57' },
  { id: 'fausto', nome: 'Fausto', ruolo: 'Farmacista curioso', motto: '«Due gocce di sospetto, tre volte al giorno.»', abilita: 'fiuto', colore: '#2aa5a0' },
  { id: 'ginevra', nome: 'Ginevra', ruolo: 'Macchinista del Minimetrò', motto: '«Io arrivo in orario. Il Fantasma no.»', abilita: 'salto', colore: '#7a4fa3' },
  { id: 'oreste', nome: 'Oreste', ruolo: 'Pittore senza un soldo', motto: '«Il Fantasma? Gli farei subito un ritratto.»', abilita: 'blocco', colore: '#c81e2b' }
];
const NOMI_ABILITA = { quartiere: 'Analisi dei dati', cronologia: 'Cronologia delle versioni', scatto: 'Scadenza imminente', divieto: 'Trattativa', salto: 'Corsa speciale', fiuto: 'Passaparola social', tipo: 'Colpo d\'occhio', blocco: 'Bozza da rifare' };

// I ritratti stanno in volti/ (quadrati, 400×400).
let nRitratti = 0;
function ritratto(p, dim = 96) {
  const clip = 'rit' + (++nRitratti), [x, y, l] = dim < 80 ? [-16, -20, 152] : [4, 4, 112]; // nei tondi piccoli il volto è più vicino
  return `<svg class="ritratto" width="${dim}" height="${dim}" viewBox="0 0 120 120" role="img" aria-label="${p.nome}"><defs><clipPath id="${clip}"><circle cx="60" cy="60" r="55"/></clipPath></defs><circle cx="60" cy="60" r="59" fill="${p.colore}"/><image href="volti/${p.id}.webp" x="${x}" y="${y}" width="${l}" height="${l}" clip-path="url(#${clip})"/><circle cx="60" cy="60" r="55" fill="none" stroke="#e6c67d" stroke-width="1.5"/></svg>`;
}
// Maschera da medico della peste con cilindro, centrata sull'origine (circa 60×90).
const MASCHERA = `<g stroke-linejoin="round"><path d="M-22 -8h44c3 14-1 22-8 28 0 10-7 26-22 38 2-14 0-24-3-34-8-8-14-18-11-32z" fill="#eadfc4" stroke="#3a2a14" stroke-width="1.5"/><circle cx="-10" cy="4" r="6" fill="#0a0f0d" stroke="#b08d4a" stroke-width="2.5"/><circle cx="11" cy="4" r="6" fill="#0a0f0d" stroke="#b08d4a" stroke-width="2.5"/><path d="M1 14c2 14-2 26-7 36M-5 22l-2 1M-4 30l-3 1M-3 38l-3 1" fill="none" stroke="#3a2a14"/><path d="M-22 -14v-32h44v32z" fill="#1b2521" stroke="#b08d4a" stroke-width="1.5"/><path d="M-22 -23h44v9h-44z" fill="#8a1f1f"/><path d="M-37 -14h74l-7 7h-60z" fill="#1b2521" stroke="#b08d4a" stroke-width="1.5"/></g>`;
const FANTASMA_SVG = (d = 96) => `<svg class="ritratto" width="${d}" height="${d}" viewBox="0 0 120 120" role="img" aria-label="Il Fantasma"><circle cx="60" cy="60" r="57" fill="#20362d" stroke="#b08d4a" stroke-width="5"/><path d="M17 96c6-16 22-24 43-24s37 8 43 24c-10 12-25 19-43 19s-33-7-43-19z" fill="#060a09"/><g transform="translate(60 58)">${MASCHERA}</g></svg>`;
const NOTIZIE = [
  ['Svanita la macchinetta del caffè', 'Il barone Cialda de\' Miscela trovato in lacrime accanto a una tazzina vuota. Movente: decaffeinato servito a tradimento.'],
  ['Rubato il file definitivo', 'Al suo posto, sulla scrivania, solo «definitivo_v2_ultimo_davvero». Gli inquirenti parlano di mente diabolica.'],
  ['Il conte Bozzetti perde la testa', 'Era una testa di gesso, ma ci teneva moltissimo. Voleva il logo «un pochino più grande».'],
  ['Avvelenato il ficus dell\'ingresso', 'Innaffiato con caffè americano per mesi. La vedova Clorofilla chiede giustizia.'],
  ['Sparita la contessa Scadenza', 'Doveva arrivare venerdì. Nessuno l\'ha più vista. Il maggiordomo dice: «Consegna lunedì».'],
  ['Colpo grosso alla torta al testo', 'Rimaste solo briciole e un biglietto: «Era ottima. Il Fantasma».'],
  ['Assassinato il carattere di stampa', 'L\'onorevole Comic Sans riverso sul pavimento. Molti i sospettati, nessuno in lutto.'],
  ['Il duca Preventivo dissanguato', 'Gli hanno tolto tutto, voce per voce. Ultime parole: «IVA esclusa».']
];
if (typeof module !== 'undefined') module.exports = { PERSONAGGI };
