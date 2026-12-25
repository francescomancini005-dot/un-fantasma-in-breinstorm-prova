// Collegamento diretto PC-telefoni. Il PC tiene la partita; il server PeerJS serve solo a farli incontrare.
const qs = new URLSearchParams(location.search);
const opzioniPeer = () => { const l = qs.get('peer'); if (!l) return {}; const [host, port] = l.split(':'); return { host, port: +port, path: '/', secure: false }; };
const idStanza = c => 'breinstorm-studio-' + c.toLowerCase();
