// Testi dell'indagine: vittime, armi, moventi e indizi. Tutto è di fantasia.
const VITTIME = [
  ['Il barone Cialda de\' Miscela', 'trovato riverso accanto a una tazzina ancora tiepida'],
  ['La contessa Scadenza', 'attesa per venerdì, ritrovata soltanto lunedì'],
  ['Il conte Bozzetti', 'schiacciato da un logo «un pochino più grande»'],
  ['L\'onorevole Comic Sans', 'ridotto a un carattere illeggibile'],
  ['Il duca Preventivo', 'dissanguato voce per voce'],
  ['La vedova Clorofilla', 'scomparsa dietro un ficus sospettosamente rigoglioso'],
  ['Il cavalier Allegato', 'svanito nel nulla: «vedi allegato», ma l\'allegato non c\'era'],
  ['Madama Password', 'zittita prima di poter dire il nome del gatto']
];
const ARMI = ['Il candelabro del Teatro', 'La torta al testo avvelenata', 'Il fermacarte di marmo', 'La sciarpa di lana', 'Il cioccolatino corretto', 'L\'ombrello appuntito', 'La spranga del Minimetrò', 'Il pennino intinto nel veleno'];
const MOVENTI = ['voleva l\'ultima fetta di torta al testo', 'non sopportava più le riunioni del lunedì', 'aveva perso una scommessa sul Minimetrò', 'la sua scrivania era stata spostata', 'custodiva la ricetta segreta del cioccolato', 'la vittima rispondeva sempre «a tutti»', 'doveva sempre aggiustare la stampante di tutti', 'voleva il posto vicino alla finestra'];
// Ogni tratto ha due valori. Gli indizi dicono quale dei due appartiene al colpevole.
const CATEGORIE = {
  scarpe: { nome: 'Scarpe', val: ['Stivali', 'Scarpe lucide'], indizi: [['Nel fango c\'è l\'impronta di uno stivale.', 'Un tacco da stivale ha graffiato il gradino.', 'Il lustrascarpe ricorda due stivali che correvano.'], ['Sul marmo c\'è l\'impronta di una scarpa elegante.', 'A terra è rimasto del lucido da scarpe.', 'Il lustrascarpe ricorda un paio di scarpe lucidissime.']] },
  fumo: { nome: 'Tabacco', val: ['Pipa', 'Sigaro'], indizi: [['Nel posacenere c\'è tabacco da pipa.', 'Qualcuno ha svuotato una pipa sul davanzale.', 'Il tabaccaio parla di un cliente con la pipa.'], ['Dietro la porta c\'è un mozzicone di sigaro.', 'L\'aria sa ancora di sigaro.', 'Il tabaccaio ha venduto un sigaro pochi minuti prima.']] },
  mano: { nome: 'Mano', val: ['Destra', 'Sinistra'], indizi: [['Il nodo è stato fatto con la mano destra.', 'La firma sul registro è di un destrorso.', 'Il colpo è arrivato da destra.'], ['Il nodo è stato fatto con la mano sinistra.', 'L\'inchiostro è sbavato, come succede ai mancini.', 'Il colpo è arrivato da sinistra.']] },
  tazza: { nome: 'Bevanda', val: ['Caffè', 'Tè'], indizi: [['Sul tavolo c\'è una macchia di caffè.', 'Il barista ricorda un caffè bevuto in fretta.', 'Sul guanto perduto c\'è odore di caffè.'], ['In fondo alla tazza ci sono foglie di tè.', 'Il barista ricorda un tè lasciato a metà.', 'Sul guanto perduto c\'è odore di tè.']] },
  oggetto: { nome: 'Con sé', val: ['Ombrello', 'Bastone'], indizi: [['C\'è una pozza d\'acqua: qui è stato appoggiato un ombrello.', 'Una stecca d\'ombrello è rimasta nella grata.', 'Un passante ha visto un\'ombra con l\'ombrello.'], ['Nella ghiaia ci sono i segni di un bastone.', 'Sul portone c\'è il colpo di un bastone.', 'Un passante ha sentito il ticchettio di un bastone.']] },
  profumo: { nome: 'Profumo', val: ['Lavanda', 'Colonia'], indizi: [['Il fazzoletto profuma di lavanda.', 'Nella carrozza c\'è odore di lavanda.', 'Il cane della Questura segue una traccia di lavanda.'], ['Il fazzoletto profuma di colonia.', 'Nella carrozza c\'è odore di colonia.', 'Il cane della Questura segue una traccia di colonia.']] }
};
const testoIndizio = i => i.tipo === 'arma' ? `Non è stata usata quest'arma: ${ARMI[i.arma]}.` : CATEGORIE[i.cat].indizi[i.val][i.casella % 3];
if (typeof module !== 'undefined') module.exports = { VITTIME, ARMI, MOVENTI, CATEGORIE, testoIndizio };
