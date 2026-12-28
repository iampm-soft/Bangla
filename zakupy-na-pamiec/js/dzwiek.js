// DŹWIĘK: muzyka sklepowa, niewyraźne komunikaty z głośnika i odgłosy. Wszystko z kodu, bez plików.
class Dzwiek {
  constructor() { this.cisza = false; this.ac = null }
  obudz() { if (this.ac) { this.ac.resume?.(); return } try { this.start(new (window.AudioContext || window.webkitAudioContext)()) } catch (e) { } }
  start(ac) {
    this.ac = ac; const n = (t, o = {}) => { const x = ac['create' + t](); for (const k in o) x[k] && typeof x[k] == 'object' && 'value' in x[k] ? x[k].value = o[k] : x[k] = o[k]; return x }; this.n = n;
    this.gl = n('Gain', { gain: this.cisza ? 0 : 1 }); const km = n('DynamicsCompressor', { threshold: -14, ratio: 5 }); this.gl.connect(km).connect(ac.destination);
    const ir = ac.createBuffer(2, ac.sampleRate * 1.7, ac.sampleRate), R = losowy(3); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++)d[i] = (R() * 2 - 1) * Math.pow(1 - i / d.length, 3.2) * (i < 900 ? i / 900 : 1) } const rv = n('Convolver'); rv.buffer = ir; const rg = n('Gain', { gain: .5 }); rv.connect(rg).connect(this.gl); this.poglos = rv;
    this.muz = n('Gain', { gain: .95 }); const hp = n('BiquadFilter', { type: 'highpass', frequency: 170 }), lp = n('BiquadFilter', { type: 'lowpass', frequency: 4300 }); this.muz.connect(hp).connect(lp).connect(this.gl); lp.connect(rv);
    this.szum = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = this.szum.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = R() * 2 - 1 }
    const kz = n('BufferSource', { buffer: this.szum, loop: true }), kf = this.kf = n('BiquadFilter', { type: 'bandpass', frequency: 340, Q: .8 }); this.kg = n('Gain', { gain: 0 }); kz.connect(kf).connect(this.kg).connect(this.gl); kz.start();
    // głośnik sufitowy dla komunikatów
    const a = this.glosnik = n('Gain', { gain: 1 }), g1 = n('BiquadFilter', { type: 'highpass', frequency: 430 }), g2 = n('BiquadFilter', { type: 'lowpass', frequency: 2700 }), ws = n('WaveShaper'), kr = new Float32Array(257); for (let i = 0; i < 257; i++)kr[i] = Math.tanh((i / 128 - 1) * 2.4) * .8; ws.curve = kr; const gg = n('Gain', { gain: .3 }); a.connect(g1).connect(ws).connect(g2).connect(gg).connect(this.gl); const wet = n('Gain', { gain: 1.3 }); gg.connect(wet).connect(rv);
    this.t0 = ac.currentTime + .15; this.takt = 0; this.kom = ac.currentTime + 24; this.nr = Math.floor(Math.random() * 9)
  }
  wycisz(v) { this.cisza = v; if (this.ac) this.gl.gain.setTargetAtTime(v ? 0 : 1, this.ac.currentTime, .03) }
  ton(f, t, d, v, o = {}) { const { ac, n } = this, os = n('Oscillator', { type: o.typ || 'sine', frequency: f }), g = n('Gain', { gain: 0 }); if (o.do) os.frequency.exponentialRampToValueAtTime(o.do, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.atak || .006)); g.gain.exponentialRampToValueAtTime(.0004, t + d); os.connect(g).connect(o.bus || this.gl); os.start(t); os.stop(t + d + .05) }
  szur(t, d, v, f, q = 1, f2, bus) { const { n } = this, s = n('BufferSource', { buffer: this.szum, loop: true }), b = n('BiquadFilter', { type: 'bandpass', frequency: f, Q: q }), g = n('Gain', { gain: 0 }); b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, d / 3)); g.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(b).connect(g).connect(bus || this.gl); s.start(t, Math.random()); s.stop(t + d + .02) }
  // ---------- odgłosy ----------
  graj(co, x) {
    if (!this.ac || this.cisza) return; const t = this.ac.currentTime, T = (...a) => this.ton(...a), S = (...a) => this.szur(...a);
    ({
      siegam: () => S(t, .16, .1, 900, .7, 2400), biore: () => { S(t, .07, .16, 2600, 1.2); T(520, t, .07, .06, { typ: 'triangle', do: 700 }) },
      wpada: () => { const p = PRODUKTY[x]?.id; if (['woda', 'cola', 'sok'].includes(p)) { T(150, t, .13, .3, { do: 80 }); S(t, .1, .1, 700, 2) } else if (p == 'dzem') { T(1900, t, .1, .06); T(210, t, .1, .22, { do: 110 }) } else if (['maka', 'cukier', 'chleb', 'kwiaty'].includes(p)) S(t, .15, .3, 420, .8, 200); else T(190, t, .09, .26, { do: 95 }); for (const f of [2310, 3170]) T(f, t + .012, .13, .018) },
      oddaje: () => T(500, t, .2, .1, { typ: 'triangle', do: 240 }), blad: () => T(180, t, .22, .12, { typ: 'triangle', do: 130 }), klik: () => T(720, t, .06, .08, { typ: 'triangle' }),
      kasa: () => { S(t, 1.9, .5, 260, .7, 3400); T(110, t, 1.4, .16, { typ: 'sawtooth', do: 520 }); [880, 1320, 1760].forEach((f, i) => T(f, t + i * .06, .35, .1)) },
      pik: () => T(1240, t, .085, .13, { typ: 'square', atak: .002 }), tyk: () => T(x ? 1100 : 820, t, .05, .09, { typ: 'triangle' }), start: () => [523, 659, 784].forEach((f, i) => T(f, t + i * .1, .3, .14, { typ: 'triangle' })),
      brawo: () => [523, 659, 784, 1047, 1319].forEach((f, i) => { T(f, t + i * .11, .5, .13, { typ: 'triangle' }); T(f * 2, t + i * .11, .3, .03) }), szkoda: () => [392, 370, 330].forEach((f, i) => T(f, t + i * .2, .42, .12, { typ: 'triangle' })), drukuj: () => { for (let i = 0; i < 9; i++)S(t + i * .06, .045, .07, 3200, 3) }
    })[co]?.()
  }
  kola(v) { if (this.ac) { this.kg.gain.setTargetAtTime(Math.min(.09, v * .02), this.ac.currentTime, .1); this.kf.frequency.setTargetAtTime(230 + v * 70, this.ac.currentTime, .1) } }
  // ---------- muzyka: spokojna bossa ----------
  tik(czyKomunikaty, napis) {
    if (!this.ac) return; const now = this.ac.currentTime; if (this.t0 < now - 1) this.t0 = now + .1; while (this.t0 < now + .6) { this.taktMuzyki(this.t0, this.takt++); this.t0 += 2.4 }
    if (czyKomunikaty && now > this.kom) { const d = this.komunikat(now + .1, napis); this.kom = now + d + 32 + Math.random() * 16 } else if (!czyKomunikaty) this.kom = Math.max(this.kom, now + 12)
  }
  taktMuzyki(t, n) {
    const hz = m => 440 * 2 ** ((m - 69) / 12), b = this.muz, A = [[48, [64, 67, 71, 74]], [45, [64, 67, 72, 76]], [50, [65, 69, 72, 76]], [43, [65, 69, 71, 76]], [52, [62, 67, 71, 74]], [45, [61, 67, 71, 76]], [50, [65, 69, 72, 77]], [43, [62, 65, 71, 76]]], B = [[53, [64, 69, 72, 76]], [55, [62, 65, 71, 76]], [52, [62, 67, 71, 74]], [45, [64, 67, 72, 74]], [50, [65, 69, 72, 76]], [43, [65, 69, 71, 74]], [48, [64, 67, 71, 74]], [48, [64, 67, 69, 74]]], cz = (n >> 3) % 3 == 2 ? B : A, [bas, ak] = cz[n % 8], e = .3, R = losowy(n % 24 * 53 + 7);
    const pi = (m, t, d, v) => { this.ton(hz(m), t, d, v, { bus: b }); this.ton(hz(m) * 2, t, d * .5, v * .28, { bus: b }); this.ton(hz(m) * 4.01, t, .09, v * .12, { bus: b }) };
    for (const [k, d, v] of [[0, 1.1, 1], [3, .5, .7], [5, 1, .8]]) ak.forEach((m, i) => pi(m, t + k * e + i * .012, d, .05 * v)); for (const [k, m] of [[0, bas], [3, bas + 7], [4, bas + 7], [7, bas]]) this.ton(hz(m), t + k * e, .42, .2, { typ: 'triangle', bus: b, atak: .015 });
    for (let k = 0; k < 8; k++)this.szur(t + k * e + (k % 2 ? .02 : 0), .05, k % 2 ? .022 : .034, 7000, .6, 0, b); for (const k of [0, 3, 6]) this.ton(1750, t + k * e, .035, .03, { typ: 'triangle', bus: b });
    if (n % 8 != 7 && n > 1) { let m = pickM(R, ak); const w = [[0, 2, 3, 5], [1, 3, 4, 7], [0, 3, 5, 6], [2, 4, 5]][Math.floor(R() * 4)]; for (const k of w) { const sk = [60, 62, 64, 67, 69, 71, 72, 74, 76, 79, 81, 84].map(x => x), tg = k == w[0] ? m : m + [-3, -2, 2, 3, 5, -5][Math.floor(R() * 6)]; m = sk.reduce((a, c) => Math.abs(c - tg) < Math.abs(a - tg) ? c : a, 72); this.ton(hz(m), t + k * e, .75, .075, { bus: b, atak: .02 }); this.ton(hz(m) * 3, t + k * e, .2, .012, { bus: b }) } }
  }
  // ---------- komunikaty: prosty syntezator mowy, celowo bełkotliwy jak w prawdziwym sklepie ----------
  komunikat(t, napis) {
    const K = KOMUNIKATY[this.nr++ % KOMUNIKATY.length]; for (const [i, m] of [[0, 76], [1, 72], [2, 67]]) { this.ton(440 * 2 ** ((m - 69) / 12), t + i * .34, 1, .2, { bus: this.glosnik }); } this.muz.gain.setTargetAtTime(.28, t, .2); const k = this.mow(K[0], t + 1.45); this.muz.gain.setTargetAtTime(.95, k + .3, .5); napis?.(K[1], (k - t) * 1000 + 600); return k - t + 1
  }
  mow(txt, t) {
    const { n } = this, os = n('Oscillator', { type: 'sawtooth', frequency: 195 }), gv = n('Gain', { gain: 0 }), sz = n('BufferSource', { buffer: this.szum, loop: true }), fn = n('BiquadFilter', { type: 'bandpass', frequency: 4000, Q: 1.2 }), gn = n('Gain', { gain: 0 }), F = [[8, 1.6], [11, 1.1], [13, .5]].map(([Q, g]) => { const f = n('BiquadFilter', { type: 'bandpass', frequency: 500, Q }), a = n('Gain', { gain: g }); os.connect(f).connect(a).connect(gv); return f }); gv.connect(this.glosnik); sz.connect(fn).connect(gn).connect(this.glosnik);
    const S = { a: [800, 1300, 2600], ą: [560, 900, 2400], e: [590, 1900, 2600], ę: [560, 1800, 2500], i: [300, 2300, 3000], o: [540, 900, 2400], ó: [330, 780, 2300], u: [330, 780, 2300], y: [420, 1750, 2500] }, dz = { m: [260, 1050, 2200], n: [260, 1500, 2500], ń: [260, 2000, 2700], l: [360, 1300, 2600], r: [430, 1350, 1750], j: [290, 2200, 2950], ł: [330, 720, 2300], w: [300, 1000, 2200], b: [220, 800, 2200], d: [220, 1700, 2600], g: [230, 1500, 2300], z: [280, 1600, 2500], ż: [280, 1500, 2300] }, tr = { s: 5200, ś: 3600, š: 2700, f: 4200, c: 5000, č: 2800, ć: 3700, h: 1600 }, t0 = t;
    const zd = txt.toLowerCase().replace(/sz|rz/g, 'š').replace(/cz/g, 'č').replace(/ch/g, 'h').replace(/dż|dź/g, 'ż').replace(/ź/g, 'z').replace(/ci(?=[aeou])/g, 'ć').replace(/si(?=[aeou])/g, 'ś').replace(/ni(?=[aeou])/g, 'ń'); let sl = 0; const form = (f, t, k = .022) => F.forEach((q, i) => q.frequency.setTargetAtTime(f[i], t, k));
    for (const c of zd) {
      if (c == ' ') { t += .035; continue } if (c == ',' || c == '.' || c == '!') { gv.gain.setTargetAtTime(0, t, .02); t += c == ',' ? .2 : .42; sl = 0; continue }
      if (S[c]) { const d = .085 + (sl++ % 2 ? .035 : 0), p = 205 + 34 * Math.sin(sl * 1.25) - Math.min(sl, 14) * 2.2; os.frequency.setTargetAtTime(p, t, .04); form(S[c], t); gv.gain.setTargetAtTime(.9, t, .012); gn.gain.setTargetAtTime(0, t, .01); t += d }
      else if (dz[c]) { form(dz[c], t, .015); gv.gain.setTargetAtTime('bdg'.includes(c) ? .22 : .5, t, .012); if ('zż'.includes(c)) { fn.frequency.setValueAtTime(c == 'z' ? 5000 : 2700, t); gn.gain.setTargetAtTime(.2, t, .01) } else gn.gain.setTargetAtTime(0, t, .01); t += .055 }
      else if (tr[c]) { gv.gain.setTargetAtTime(0, t, .01); fn.frequency.setValueAtTime(tr[c], t); gn.gain.setTargetAtTime(c == 'h' ? .22 : .5, t + ('cčć'.includes(c) ? .03 : 0), .012); t += .085; gn.gain.setTargetAtTime(0, t - .01, .01) }
      else if ('ptk'.includes(c)) { gv.gain.setTargetAtTime(0, t, .006); gn.gain.setTargetAtTime(0, t, .006); t += .045; fn.frequency.setValueAtTime({ p: 900, t: 4000, k: 1900 }[c], t); gn.gain.setValueAtTime(.55, t); gn.gain.setTargetAtTime(0, t + .004, .012); t += .022 }
    } gv.gain.setTargetAtTime(0, t, .02); gn.gain.setTargetAtTime(0, t, .02); os.start(t0); sz.start(t0); os.stop(t + .3); sz.stop(t + .3); return t
  }
}
const pickM = (R, a) => a[Math.floor(R() * a.length)] + (R() < .4 ? 0 : 7);
// [co mówi głośnik, co widać na ekranie]
const KOMUNIKATY = [
  ['Szanowni klienci, dzisiaj w promocji świeże ogórki, drugi ogórek za pół ceny.', 'Szanowni kli…ci, dzisiaj w pro…cji świe… ogó…, drugi ogó… za pół…'],
  ['Uwaga, kierownik zmiany proszony do działu z nabiałem.', 'Uwaga, kie…nik zmiany pro…ny do dzia… z na…ałem'],
  ['Tylko u nas mąka, z której ciasto rośnie samo. Mąka, mąka, mąka!', 'Tylko u nas mą… z której cia… rośnie sa… Mą…, mą…, mą…!'],
  ['Znaleziono jedną rękawiczkę, do odebrania przy kasie numer jeden.', 'Znale…no jedną rę…czkę, do ode…nia przy ka…'],
  ['Drodzy państwo, chleb prosto z pieca, pachnie w całej alejce.', 'Drodzy pań…, chle… prosto z pie…, pach… w całej ale…'],
  ['Pani Krysia proszona na kasę, pani Krysia na kasę.', 'Pani Kry… pro…na na ka…, pani Kry… na ka…'],
  ['Dżem truskawkowy, smak wakacji, nawet zimą. Zapraszamy na środek alejki.', 'Dże… truska…, smak wa…cji, nawet zi… Zapra… na śro…'],
  ['Przypominamy, wózki parkujemy prosto, a uśmiech zabieramy do domu.', 'Przypo…my, wóz… parku… prosto, a uś…ch zabie… do do…'],
  ['Cola, woda i soki, dziś taniej o całe pół złotego!', 'Co…, wo… i so…, dziś ta…ej o całe pół zło…!']
];
