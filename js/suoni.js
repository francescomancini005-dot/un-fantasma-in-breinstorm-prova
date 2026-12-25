// Musica ed effetti generati dal browser: nessun file audio.
const Suoni = (() => {
  let ctx, uscita, musica, attivo = true, passo = 0, orologio;
  const nota = (f, t, d, v, tipo = 'triangle', dove = uscita) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(dove); o.start(t); o.stop(t + d + 0.05); };
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const giro = [[45, 60, 64], [41, 60, 65], [38, 57, 65], [40, 56, 64]], canto = [76, 0, 72, 71, 0, 0, 77, 76, 0, 74, 0, 0, 74, 0, 69, 72, 71, 0, 71, 0, 68, 64, 0, 0];
  function battuta() {
    if (!attivo || ctx.state !== 'running') return; const t = ctx.currentTime + 0.05, a = giro[Math.floor(passo / 6) % 4], b = passo % 3;
    if (b === 0) nota(hz(a[0]), t, 1.4, 0.16, 'triangle', musica); else { nota(hz(a[1]), t, 0.35, 0.045, 'sine', musica); nota(hz(a[2]), t, 0.35, 0.045, 'sine', musica); }
    const c = canto[passo % 24]; if (c && Math.floor(passo / 24) % 2) nota(hz(c), t, 0.9, 0.06, 'sine', musica); passo++;
  }
  const effetti = {
    passo: t => { nota(150, t, 0.09, 0.3, 'sine'); nota(120, t + 0.16, 0.09, 0.25, 'sine'); },
    omnibus: t => { for (let i = 0; i < 8; i++) nota(i % 2 ? 620 : 780, t + i * 0.15 + (i % 2 ? 0.02 : 0), 0.06, 0.13, 'square'); },
    vapore: t => { [740, 932].forEach(f => nota(f, t, 0.6, 0.07, 'sine')); for (let i = 0; i < 7; i++) nota(70 + i * 3, t + 0.5 + i * 0.15, 0.1, 0.3, 'sawtooth'); },
    campana: t => [0, 0.45, 0.9].forEach(k => { nota(880, t + k, 1.2, 0.16, 'sine'); nota(1318, t + k, 0.8, 0.07, 'sine'); }),
    crimine: t => { nota(55, t, 2.6, 0.45, 'sawtooth'); nota(58, t, 2.6, 0.3, 'triangle'); [71, 70, 65, 64].forEach((n, i) => nota(hz(n), t + 0.3 + i * 0.22, 1.1, 0.13)); },
    vittoria: t => [60, 64, 67, 72, 76, 79].forEach((n, i) => nota(hz(n), t + i * 0.13, 1.4, 0.18)),
    beffa: t => [67, 66, 63, 60, 51].forEach((n, i) => nota(hz(n), t + i * 0.24, 1.3, 0.2)),
    tic: t => nota(1500, t, 0.04, 0.07, 'square')
  };
  return {
    avvia() { if (!ctx) { ctx = new (window.AudioContext || webkitAudioContext)(); uscita = ctx.createGain(); uscita.gain.value = attivo ? 0.8 : 0; uscita.connect(ctx.destination); musica = ctx.createGain(); musica.gain.value = 0.7; musica.connect(uscita); orologio = setInterval(battuta, 430); } ctx.resume(); },
    fai(n) { if (ctx && attivo && ctx.state === 'running') effetti[n]?.(ctx.currentTime + 0.02); },
    ferma(v) { if (ctx) v ? ctx.suspend() : ctx.resume(); },
    alterna() { attivo = !attivo; if (uscita) uscita.gain.value = attivo ? 0.8 : 0; return attivo; }
  };
})();
