// GRA: zasady, sterowanie, ekrany.
(() => {
  const $ = i => document.getElementById(i), kc = 'zakupy-na-pamiec', zap = { tryb: 0, dl: 0, rek: {}, cisza: false, q: null, st: null };
  try { Object.assign(zap, JSON.parse(localStorage.getItem(kc) || '{}')) } catch (e) { } const zapisz = () => { try { localStorage.setItem(kc, JSON.stringify(zap)) } catch (e) { } };
  zap.tryb = zap.tryb == 1 ? 1 : 0; zap.dl = USTAW.listy[zap.dl] ? zap.dl : 0; if (!zap.rek || typeof zap.rek != 'object') zap.rek = {};
  const spokoj = matchMedia('(prefers-reduced-motion:reduce)').matches, mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), forma = (i, n) => { const f = PRODUKTY[i].formy; return n == 1 ? f[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? f[1] : f[2] };
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e };
  let rend; try { rend = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch (e) { $('msg').textContent = 'Ta przeglądarka nie uruchomiła grafiki 3D (WebGL). Odśwież stronę lub spróbuj w innej przeglądarce.'; $('graj').textContent = 'Brak grafiki 3D'; return }
  rend.outputEncoding = THREE.sRGBEncoding; rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap;
  const dz = new Dzwiek(); dz.cisza = zap.cisza;
  const czcionki = ['800 40px', '700 40px', '500 40px'].map(s => document.fonts.load(s + ' "Barlow Semi Condensed"', 'AĄżź')).concat(document.fonts.load('30px "Patrick Hand"', 'AĄ'));
  Promise.race([Promise.allSettled(czcionki), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(start, 30));

  function start() {
    const S = zbudujSklep(rend), { scene, cam } = S, M = materialyPostaci(S), INF = 1e9;
    // ---------- gracz ----------
    const gracz = new THREE.Group(); scene.add(gracz); const woz = new Wozek(S); gracz.add(woz.g);
    const kolory = ['#c42a35', '#2466b0'], rece = [0, 1].map(s => { const r = zrobReke(M, s, kolory[0]); gracz.add(r.g, r.rek); return Object.assign(r, { s, t: -1, cel: null }) });
    const kasjer = zrobCzlowieka(M, { bluza: '#f4f4f1', wlosy: '#5a2f1c', spodnie: '#2b3036', fartuch: '#2f8f3e', kok: 1, dlugie: 0 }); kasjer.position.set(1.98, 0, -2.45); kasjer.rotation.y = PI / 2 - .25; S.kasa.add(kasjer);
    let ryw = null;
    const G = { faza: 'menu', z: 0, v: 0, tor: 0, plan: null, koniec: INF, lista: [], budzet: 0, czas: USTAW.czas, tryb: 0, dl: 0, bieg: 0 }, we = { f: 0, r: [false, false] };
    let N = null; // stan gry we dwoje
    const zrobPlan = ziarno => { const c = new Map(); return (s, k) => { const n = Math.floor(k / 10); if (!c.has(n)) { const R = losowy(ziarno + n * 6151), tas = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }, l = tas(Object.keys(DZIALY)).flatMap(d => tas(PRODUKTY.map((p, i) => i).filter(i => PRODUKTY[i].dzial == d))), o = [[], []]; for (let i = 0; i < 20; i += 2) { const q = R() < .5 ? 1 : 0; o[q].push(l[i]); o[1 - q].push(l[i + 1]) } c.set(n, o.map(a => a.map(i => { const r = R(); return { i, t: r < .34 ? 0 : r < .74 ? 1 : 2 } }))) } return c.get(n)[s][k - n * 10] } };
    const losujListe = (ziarno, dl) => { const R = losowy(ziarno ^ 0x5bd1e995), w = PRODUKTY.map((p, i) => i), o = []; while (o.length < USTAW.listy[dl].ile) { const i = w.splice(Math.floor(R() * w.length), 1)[0], p = PRODUKTY[i], mx = dl == 0 ? Math.min(p.max, p.max > 5 ? 5 : 3) : dl == 1 ? Math.min(p.max, 8) : p.max, mn = Math.min(mx, p.max > 5 ? 3 : 1); o.push({ i, n: mn + Math.floor(R() * (mx - mn + 1)) }) } return o };
    const budzetDla = (l, dl) => { const zw = l.reduce((a, q) => a + q.n * PRODUKTY[q.i].cena, 0), tn = l.reduce((a, q) => a + q.n * cenaPoziom(q.i, 0), 0); return Math.ceil(Math.max(zw * USTAW.budzet[dl], tn * 1.06)) };

    // ---------- ekrany ----------
    const EKR = ['menu', 'okno', 'lista', 'paragon', 'hud'], ekran = (...k) => EKR.forEach(i => $(i).hidden = !k.includes(i));
    let tt; const dymek = (s, duzy, ms = 1700) => { const d = $('dymek'); d.textContent = s; d.classList.toggle('duzy', !!duzy); d.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => d.classList.remove('on'), ms) };
    let gt; const napisGl = (s, ms) => { $('glosnik').lastElementChild.textContent = s; $('glosnik').classList.add('on'); clearTimeout(gt); gt = setTimeout(() => $('glosnik').classList.remove('on'), ms) };
    const wybor = (box, akt, cb, l) => { box.replaceChildren(); l.forEach((q, i) => { const b = el('button'); if (q[1]) { b.append(q[0], el('span', '', q[1])) } else b.textContent = q[0]; b.setAttribute('aria-pressed', i == akt); b.onclick = () => { cb(i);[...box.children].forEach((x, k) => x.setAttribute('aria-pressed', k == i)) }; box.append(b) }) };
    const opisDl = t => USTAW.listy.map((l, i) => [l.nazwa, zap.rek[t + '-' + i] ? 'rekord ' + mmss(zap.rek[t + '-' + i]) : l.ile + ' ' + (l.ile < 5 ? 'produkty' : 'produktów')]);
    function odswiezMenu() { [0, 1].forEach(i => { $('t' + i).setAttribute('aria-pressed', zap.tryb == i); $('t' + i).onclick = () => { zap.tryb = i; zapisz(); odswiezMenu() } }); wybor(document.querySelector('.dlug'), zap.dl, i => { zap.dl = i; zapisz() }, opisDl(zap.tryb)) }
    function doMenu() { N?.siec.zamknij(); N = null; usunRywala(); G.faza = 'menu'; G.tor = 0; kolorRekawow(0); nowySwiat(20261 + Math.floor(Math.random() * 1e6)); [0, 6, 0, 15, 4, 16, 11, 2, 17, 7, 19, 14, 1, 18, 3].forEach(i => woz.dodaj(i, 1)); odswiezMenu(); ekran('menu'); rozmiar() }
    function nowySwiat(ziarno) { G.ziarno = ziarno; G.plan = zrobPlan(ziarno); S.gen++; G.z = 0; G.v = 0; G.koniec = INF; S.kasa.visible = false; S.smugi.visible = false; if (G.tasma) G.tasma.forEach(q => S.kasa.remove(q.m)); G.tasma = []; woz.czysc(); G.niose = 0; rece.forEach(r => { if (r.m) gracz.remove(r.m); r.m = null; r.t = -1; r.cel = null }); G.karty = ['', '']; G.kam = 0; G.boost = 0 }

    // ---------- lista do zapamiętania ----------
    function pokazListe(ziarno, tryb, dl) {
      Object.assign(G, { tryb, dl, faza: 'lista', czas: USTAW.czas, czasMinal: false }); nowySwiat(ziarno); G.lista = losujListe(ziarno, dl); G.budzet = budzetDla(G.lista, dl); G.nauka = G.naukaMax = USTAW.listy[dl].nauka; G.gotowy = false;
      const k = $('lista').querySelector('.kartka'), u = k.querySelector('ul'); k.classList.toggle('gesta', G.lista.length > 6); u.replaceChildren(...G.lista.map(q => { const li = el('li'), im = el('img'); im.src = S.miniUrl[q.i]; im.alt = ''; li.append(el('b', '', q.n), forma(q.i, q.n), im); return li })); const b = k.querySelector('.bud'); b.hidden = !tryb; b.textContent = 'Budżet: do ' + zl(G.budzet); const bt = k.querySelector('.glowny'); bt.disabled = false; bt.textContent = 'Pamiętam, jadę!'; bt.onclick = pamietam; ekran('lista'); rozmiar(); bt.focus({ preventScroll: true })
    }
    function pamietam() { if (G.faza != 'lista' || G.gotowy) return; G.gotowy = true; if (N) { N.siec.slij({ t: 'gotowy' }); const b = $('lista').querySelector('.glowny'); b.disabled = true; b.textContent = 'Czekam na rywala…'; if (!N.gotowy && G.nauka > 0) return } odliczaj() }
    function odliczaj() { if (G.faza != 'lista') return; G.faza = 'odlicz'; G.odl = 3.2; G.cyfra = 4; ekran('hud'); hud(); document.activeElement?.blur() }

    // ---------- jazda ----------
    const ile = i => woz.rz.reduce((a, r) => a + (r.i == i), 0);
    function hud() { $('budzet').hidden = !G.tryb; $('budzet').innerHTML = '<small>Budżet</small>'; $('budzet').append(zl(G.budzet)); $('rywal').hidden = !N; if (N) $('rywal').textContent = 'Rywal: ' + (N.r?.woz.rz.length || 0) + ' szt.'; $('pauza').hidden = !!N; zegar() }
    function zegar() { const s = mmss(Math.ceil(G.czas)); if (s != G.zt) { G.zt = s; $('zegar').textContent = s; $('zegar').classList.toggle('malo', G.czas <= 30); if (G.faza == 'jazda') { if (G.czas <= 10) dz.graj('tyk', Math.ceil(G.czas) % 2); if (Math.ceil(G.czas) == 60) dymek('Została minuta!') } } }
    const zasieg = () => Math.floor((G.z + 1.95) / BW);
    function karty() { const k = zasieg();[0, 1].forEach(s => { const p = G.plan(s, k), n = ile(p.i), key = k + '|' + p.i + '|' + n; if (G.karty[s] == key) return; G.karty[s] = key; const b = s ? $('kr') : $('kl'), im = el('img'); im.src = S.miniUrl[p.i]; im.alt = ''; b.replaceChildren(im, el('b', '', PRODUKTY[p.i].nazwa), el('span', 'c p' + p.t, zl(cenaPoziom(p.i, p.t))), el('span', 'm', n ? 'Masz: ' + n : '')); b.setAttribute('aria-label', `Weź ${s ? 'z prawej' : 'z lewej'}: ${PRODUKTY[p.i].nazwa}, ${zl(cenaPoziom(p.i, p.t))}`) }); S.ramki.forEach(m => m.position.z = -(k + .5) * BW) }
    function siegnij(s) { const r = rece[s]; if (G.faza != 'jazda' || r.t >= 0 && r.t < .8) return; if (woz.pelny || woz.rz.length + G.niose >= 80) { if (!(G.pelnyT > 0)) { dymek('Wózek jest pełny'); dz.graj('blad'); G.pelnyT = 2 } return } const c = S.wez(s, zasieg(), -(G.z + 1.9 + G.v * .2)); if (!c) return; r.t = 0; r.cel = c; r.od = r.g.position.clone(); r.oq = r.g.quaternion.clone(); r.wziete = false; dz.graj('siegam') }
    function odloz() { if (G.faza != 'jazda') return; const r = woz.zdejmij(); if (!r) { dymek('Koszyk jest pusty'); return } G.leci = G.leci || []; G.leci.push({ m: r.m, a: 0, od: r.m.position.clone(), s: G.leci.length % 2 ? 1 : -1 }); dz.graj('oddaje'); dymek('Odłożone: ' + forma(r.i, 1)); N?.siec.slij({ t: 'odl' }); hudR() }
    const hudR = () => { G.karty = ['', ''] };
    function doKasy() {
      if (G.faza != 'jazda') return; rece.forEach(r => { if (r.m) { woz.dodaj(r.cel.i, r.cel.t); N?.siec.slij({ t: 'plus', i: r.cel.i }); gracz.remove(r.m); r.m = null; G.niose-- } r.t = -1 }); G.faza = 'kasa'; G.boost = 0; G.z0 = G.z; const D = 66; G.koniec = Math.ceil((G.z + D) / BW) * BW; G.z1 = G.koniec + 3.2; S.kasa.position.z = -(G.z1 + .15); S.kasa.visible = true; G.wynik = ocen(); ekran(); dz.graj('kasa'); if (!spokoj) { $('blysk').classList.remove('on'); void $('blysk').offsetWidth; $('blysk').classList.add('on') } dymek(G.czasMinal ? 'Czas minął! Do kasy!' : 'Do kasy!', 0, 1400); $('glosnik').classList.remove('on');
      if (N) { N.ja = G.wynik; N.siec.slij({ t: 'wynik', p: G.wynik.pkt, c: G.wynik.zuzyte, ok: G.wynik.ok ? 1 : 0 }) }
    }
    function ocen() {
      const m = new Map(), ceny = new Map(); for (const r of woz.rz) { m.set(r.i, (m.get(r.i) || 0) + 1); ceny.set(r.i, (ceny.get(r.i) || 0) + cenaPoziom(r.i, r.t)) } const w = G.lista.map(q => ({ i: q.i, mial: q.n, jest: m.get(q.i) || 0, kwota: ceny.get(q.i) || 0 })); for (const [i, n] of m) if (!G.lista.some(q => q.i == i)) w.push({ i, mial: 0, jest: n, kwota: ceny.get(i) });
      const suma = w.reduce((a, q) => a + q.kwota, 0), lista = w.every(q => q.mial == q.jest), bud = !G.tryb || suma <= G.budzet, czas = !G.czasMinal, tr = w.reduce((a, q) => a + Math.min(q.mial, q.jest), 0), nad = w.reduce((a, q) => a + Math.max(0, q.jest - q.mial), 0), raz = G.lista.reduce((a, q) => a + q.n, 0); return { w, suma, lista, bud, czas, ok: lista && bud && czas, zuzyte: Math.round(USTAW.czas - Math.max(0, G.czas)), pkt: Math.max(0, Math.round(100 * tr / raz) - nad * 5 - (bud ? 0 : 25) - (czas ? 0 : 25)) }
    }
    const IK = { t: '<svg viewBox="0 0 24 24"><path d="M4 12.5l5.5 5.5L20 6.500" fill="none" stroke="currentColor" stroke-width="4"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="4"/></svg>' };
    function paragon() {
      G.faza = 'wynik'; const W = G.wynik, r = el('div', 'rachunek'), brak = W.w.reduce((a, q) => a + Math.max(0, q.mial - q.jest), 0), nad = W.w.reduce((a, q) => a + Math.max(0, q.jest - q.mial), 0), szt = n => n + ' szt.';
      let rek = false; if (W.ok && !N) { const k = G.tryb + '-' + G.dl; if (!zap.rek[k] || W.zuzyte < zap.rek[k]) { rek = !!zap.rek[k]; zap.rek[k] = W.zuzyte; zapisz(); try { localStorage.setItem('rec_zakupy', Math.min(...Object.values(zap.rek))) } catch (e) { } } }
      r.append(el('div', 'sklep', 'Sklep Półka · kasa 1'), el('h2', W.ok ? 'tak' : 'nie', W.ok ? 'Udało się!' : W.lista && W.bud ? 'Po czasie' : W.lista ? 'Za drogo' : W.pkt >= 80 ? 'Prawie!' : 'Nie tym razem')); if (rek) r.append(el('p', 'op', 'Nowy rekord: ' + mmss(W.zuzyte)));
      if (N) { G.mecz = el('div', 'mecz'); r.append(G.mecz) }
      const t = el('table'), h = el('tr');['Produkt', 'Lista', 'Wózek'].concat(G.tryb ? ['Kwota'] : []).forEach(x => h.append(el('th', '', x))); t.append(h); for (const q of W.w) { const tr = el('tr'), a = el('td'), p = el('div', 'p'), im = el('img'), n = el('div', '', PRODUKTY[q.i].nazwa), d = q.jest - q.mial; im.src = S.miniUrl[q.i]; im.alt = ''; if (d) n.append(el('em', '', !q.mial ? 'nie było na liście' : d < 0 ? 'brakuje ' + -d : 'za dużo o ' + d)); p.append(im, n); a.append(p); tr.append(a, el('td', '', q.mial || '–'), el('td', d ? '' : 'ok', q.jest)); if (G.tryb) tr.append(el('td', '', q.jest ? zl(q.kwota) : '–')); t.append(tr) } r.append(t);
      if (G.tryb) { const s = el('div', 'suma'); s.append(el('span', '', 'Razem'), el('span', '', zl(W.suma))); r.append(s) }
      const u = el('ul', 'spr'), li = (ok, x) => { const l = el('li', ok ? '' : 'x'); l.innerHTML = ok ? IK.t : IK.x; l.append(el('span', '', x)); u.append(l) }; li(W.lista, W.lista ? 'Wszystko zgodne z listą' : [brak ? 'Brakuje: ' + szt(brak) : '', nad ? 'Za dużo: ' + szt(nad) : ''].filter(Boolean).join(', ')); if (G.tryb) li(W.bud, W.bud ? `Budżet ${zl(G.budzet)}, zostało ${zl(G.budzet - W.suma)}` : `Budżet ${zl(G.budzet)} przekroczony o ${zl(W.suma - G.budzet)}`); li(W.czas, W.czas ? 'Czas zakupów: ' + mmss(W.zuzyte) : 'Czas minął przed kasą'); r.append(u);
      const p = el('div', 'prz'), bt = (x, c, f) => { const b = el('button', c, x); b.onclick = f; p.append(b); return b }; if (N) { if (N.siec.gosp) G.rew = bt('Rewanż', 'glowny', poczekalnia); bt('Zakończ', 'drugi', doMenu) } else { bt(W.ok ? 'Nowa lista' : 'Spróbuj jeszcze raz', 'glowny', graj); bt('Wróć do menu', 'drugi', doMenu) } r.append(p); $('paragon').replaceChildren(r); ekran('paragon'); $('paragon').scrollTop = 0; rozmiar(); dz.graj('drukuj'); setTimeout(() => dz.graj(W.ok ? 'brawo' : 'szkoda'), 500); mecz()
    }
    function mecz() { if (!N || !G.mecz || G.faza != 'wynik') return; const a = N.ja, b = N.on; if (!b) { G.mecz.innerHTML = '<b>Czekamy na rywala</b>'; G.mecz.append(`Twój wynik: ${a.pkt} pkt`); if (G.rew) G.rew.disabled = true; return } if (G.rew) G.rew.disabled = false; const w = a.pkt - b.p || b.c - a.zuzyte; G.mecz.replaceChildren(el('b', '', w > 0 ? 'Wygrywasz!' : w < 0 ? 'Rywal wygrywa' : 'Remis!'), `Ty: ${a.pkt} pkt w ${mmss(a.zuzyte)}. Rywal: ${b.p} pkt w ${mmss(b.c)}.` + (N.siec.gosp ? '' : ' Rewanż może zacząć druga osoba.')) }
    function graj() { dz.obudz(); dz.graj('klik'); pokazListe(Math.floor(Math.random() * 1e9), zap.tryb, zap.dl) }

    function okno(tyt, txt, guz, dod) { const o = $('okno'), h = el('header'), w = el('div', 'wn'); h.append(el('h1', '', tyt)); w.append(el('p', '', txt)); dod?.(w); for (const [x, f, c] of guz) { const b = el('button', c || 'glowny', x); b.onclick = f; w.append(b) } o.replaceChildren(h, w); ekran('okno'); rozmiar() }
    function pauza() { if (G.faza != 'jazda' || N) return; G.faza = 'pauza'; puszczaj(); okno('Pauza', 'Zegar stoi. Lista pozostaje tajemnicą.', [['Jadę dalej', () => { G.faza = 'jazda'; ekran('hud'); rozmiar(); document.activeElement?.blur() }], ['Zakończ i wróć do menu', doMenu, 'drugi'], ['Wróć do Rynku Graczy', () => location.href = '../index.html', 'drugi']]) }

    // ---------- we dwoje ----------
    const wstecz = ['Wróć do menu', doMenu, 'drugi'], num = (v, a, b) => typeof v == 'number' && Number.isFinite(v) ? kl(v, a, b) : 0;
    function kolorRekawow(i) { rece.forEach(r => r.rek.material.color.set(kolory[i])) }
    function usunRywala() { if (ryw) { scene.remove(ryw.g); ryw = null } }
    function dodajRywala(i) { usunRywala(); const g = new THREE.Group(), w = new Wozek(S), c = zrobCzlowieka(M, { bluza: kolory[i], wlosy: i ? '#2b1c14' : '#b9793a', spodnie: '#33415c', dlugie: !i }); c.position.z = -.36; g.add(w.g, c); scene.add(g); return ryw = { g, woz: w, c, buf: [], z: 0, v: 0, f: 0 } }
    function nowaSiec() { N?.siec.zamknij(); usunRywala(); dz.obudz(); const n = { siec: null, on: null, ja: null, r: null, gotowy: false, tryb: zap.tryb, dl: zap.dl }; n.siec = new Siec({ kod: pokazKod, polaczono: poczekalnia, dane: odbierz, blad: (a, b) => { if (N == n) { N = null; usunRywala(); G.faza = 'menu'; G.tor = 0; G.z = 0; G.koniec = INF; S.kasa.visible = false; S.gen++; $('dymek').classList.remove('on'); okno(a, b, [['Spróbuj jeszcze raz', () => menuDuo()], wstecz]) } }, tik: () => { if (N == n) n.siec.slij(G.faza == 'jazda' || G.faza == 'kasa' || G.faza == 'odlicz' ? { t: 's', z: Math.round(G.z * 100) / 100, v: Math.round(G.v * 10) / 10 } : { t: 'hej' }) } }); return N = n }
    function menuDuo(kod) {
      const zap_ = typeof kod == 'string' && kod; okno('Gra we dwoje', 'Dostajecie tę samą listę i jedziecie tą samą alejką. Wygrywa dokładniejszy wózek, a przy remisie szybsza osoba.', zap_ ? [['Dołącz do gry', () => dolacz(kod)], ['Utwórz własny pokój', gospodarz, 'drugi'], wstecz] : [['Utwórz pokój', gospodarz], wstecz], zap_ ? null : w => { const l = el('label', '', 'Masz kod od drugiej osoby?'), r = el('div', 'wiersz'), i = el('input'), b = el('button', '', 'Dołącz'); l.htmlFor = i.id = 'kod'; i.maxLength = 6; i.autocomplete = 'off'; i.spellcheck = false; i.placeholder = 'np. K7CHL8'; const go = () => { const c = i.value.trim().toUpperCase(); Siec.WZOR.test(c) ? dolacz(c) : (i.setAttribute('aria-invalid', 'true'), i.focus()) }; b.onclick = go; i.onkeydown = e => { e.stopPropagation(); if (e.key == 'Enter') go() }; r.append(i, b); w.append(l, r) })
    }
    function gospodarz() { nowaSiec(); okno('Tworzę pokój…', 'To potrwa chwilę.', [wstecz]); N.siec.utworz() }
    function dolacz(k) { nowaSiec(); okno('Łączę…', 'Szukam pokoju ' + k + '.', [wstecz]); N.siec.dolacz(k) }
    function pokazKod(k) { const u = new URL(location.href); u.hash = 'pokoj-' + k; okno('Zaproś drugą osobę', 'Wyślij link albo podyktuj kod. Nie zamykaj tej strony.', [wstecz], w => { const r = el('div', 'wiersz'), i = el('input'), b = el('button', '', navigator.share ? 'Wyślij' : 'Kopiuj'); i.readOnly = true; i.value = u.href; i.id = 'link'; i.setAttribute('aria-label', 'Link do pokoju'); b.onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Zakupy na pamięć', url: u.href }); else { await navigator.clipboard.writeText(u.href); b.textContent = 'Skopiowano' } } catch (e) { if (e.name == 'AbortError') return; i.focus(); i.select(); b.textContent = 'Skopiuj ręcznie' } }; r.append(i, b); w.append(el('div', 'kod', k), r, el('p', '', 'Czekam na drugą osobę…')) }) }
    function poczekalnia() { const g = N.siec.gosp; G.faza = 'menu'; kolorRekawow(g ? 0 : 1); if (g) okno('Połączono!', 'Wybierz rodzaj gry i zacznijcie. Masz czerwone rękawy.', [['Start', () => { const z = crypto.getRandomValues(new Uint32Array(1))[0] % 1e9; N.siec.slij({ t: 'start', z, tryb: N.tryb, dl: N.dl }); startDuo(z, N.tryb, N.dl) }], ['Zakończ', doMenu, 'drugi']], w => { const a = el('div', 'dlug'), b = el('div', 'dlug'); a.style.gridTemplateColumns = '1fr 1fr'; wybor(a, N.tryb, i => N.tryb = i, [['Liczymy sztuki'], ['Liczymy pieniądze']]); wybor(b, N.dl, i => N.dl = i, USTAW.listy.map(l => [l.nazwa, l.ile + (l.ile < 5 ? ' produkty' : ' produktów')])); w.append(a, b) }); else okno('Połączono!', 'Druga osoba wybiera rodzaj gry i zaraz zaczynacie. Masz niebieskie rękawy.', [['Zakończ', doMenu, 'drugi']]) }
    function startDuo(z, tryb, dl) { N.on = N.ja = null; N.gotowy = false; G.mecz = G.rew = null; G.tor = N.siec.gosp ? -.46 : .46; kolorRekawow(N.siec.gosp ? 0 : 1); N.r = dodajRywala(N.siec.gosp ? 1 : 0); pokazListe(z, tryb, dl) }
    function odbierz(m) {
      if (!N) return; const r = N.r; switch (m.t) {
        case 'start': if (!N.siec.gosp) startDuo(num(m.z, 0, 1e9) | 0, m.tryb ? 1 : 0, num(m.dl, 0, USTAW.listy.length - 1) | 0); break;
        case 'gotowy': N.gotowy = true; if (G.gotowy) odliczaj(); break;
        case 's': if (r) { r.buf.push({ t: performance.now(), z: num(m.z, 0, 3000), v: num(m.v, 0, 99) }); if (r.buf.length > 30) r.buf.shift() } break;
        case 'plus': { const i = num(m.i, 0, PRODUKTY.length - 1) | 0; if (r && r.woz.rz.length < 85) { r.woz.dodaj(i, 1); hud() } break }
        case 'odl': if (r) { const q = r.woz.zdejmij(); if (q) r.g.children[0].remove(q.m); hud() } break;
        case 'wynik': N.on = { p: num(m.p, 0, 100) | 0, c: num(m.c, 0, 9999) | 0, ok: !!m.ok }; if (G.faza == 'jazda') dymek('Rywal już przy kasie!'); mecz()
      }
    }

    // ---------- ruch rąk ----------
    const v1 = new V3(), v2 = new V3(), v3 = new V3(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), GORA = new V3(0, 1, 0), ease = t => t * t * (3 - 2 * t);
    const SPO = [0, 1].map(s => ({ p: new V3((s ? 1 : -1) * .175, 1.043, -.822), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-.16, (s ? 1 : -1) * .17, 0)) }));
    function reka(r, dt) {
      const s = r.s ? 1 : -1, sp = SPO[r.s]; let sieg = 0;
      if (r.t >= 0) {
        const c = r.cel, w = S.wym[c.i], polw = Math.max(w[0], w[2]) * .5; r.t += dt / .6; const cp = v1.set(c.p.x - G.tor, c.p.y + w[1] * .5, c.p.z + G.z); cp.z = Math.min(cp.z, -.55);
        // ustawienie dłoni przy półce: palce w stronę towaru
        const bark = v2.set(s * .26, 1.32, -.3), kier = v3.copy(cp).sub(bark).normalize(); m1.lookAt(new V3(), kier, GORA); const qc = new THREE.Quaternion().setFromRotationMatrix(m1), chw = new V3(0, -.02, -.085 - polw * .62), pc = cp.clone().sub(chw.clone().applyQuaternion(qc));
        const szcz = woz.H.reduce((a, b) => Math.max(a, b), 0), dr = new V3(s * .1, Math.max(1.2, DNO + szcz + .26), -1.34), qd = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.5, s * .5, 0));
        if (r.t < .4) { const e = ease(r.t / .4); r.g.position.lerpVectors(r.od, pc, e); r.g.position.y += Math.sin(e * PI) * .1; r.g.quaternion.slerpQuaternions(r.oq, qc, Math.min(1, e * 1.3)); sieg = e }
        else {
          if (!r.wziete) { r.wziete = true; r.m = S.towar(c.i); gracz.add(r.m); G.niose++; S.zdejmij(c); r.q0 = c.q.clone(); r.wys = w[1]; dz.graj('biore') }
          if (r.t < .74) { const e = ease((r.t - .4) / .34); r.g.position.lerpVectors(pc, dr, e); r.g.position.y += Math.sin(e * PI) * .12; r.g.quaternion.slerpQuaternions(qc, qd, e); sieg = 1 }
          else { if (r.m) { const sk = { p: r.m.position.clone(), q: r.m.quaternion.clone() }, i = c.i; gracz.remove(r.m); r.m = null; G.niose--; const o = woz.dodaj(i, c.t, sk); o.upadl = () => dz.graj('wpada', i); hudR(); N?.siec.slij({ t: 'plus', i }); r.puls = 1; const b = r.s ? $('kr') : $('kl'); b.classList.add('w'); setTimeout(() => b.classList.remove('w'), 160) } const e = ease(kl((r.t - .74) / .26, 0, 1)); r.g.position.lerpVectors(dr, sp.p, e); r.g.quaternion.slerpQuaternions(qd, sp.q, e); sieg = 1 - e; if (r.t >= 1) { r.t = -1 } }
          if (r.m) { r.m.quaternion.slerpQuaternions(r.q0, SPO[0].q, .0).slerp(new THREE.Quaternion(), kl((r.t - .4) / .34, 0, 1) * .6); r.m.position.copy(r.g.position).add(chw.clone().applyQuaternion(r.g.quaternion)).sub(v1.set(0, r.wys / 2, 0).applyQuaternion(r.m.quaternion)) }
        }
      } else { r.g.position.lerp(sp.p, .4); r.g.quaternion.slerp(sp.q, .4) }
      r.chwyt(r.t < 0 || r.t > .93 || r.t < .05);
      // rękaw od nadgarstka do łokcia lub barku
      const nad = v1.set(0, .014, .15).multiplyScalar(1.14).applyQuaternion(r.g.quaternion).add(r.g.position), lok = v2.set(s * miks(.42, .3, sieg), miks(1.13, 1.27, sieg), miks(-.2, -.02, sieg)); r.rek.position.copy(nad).add(lok).multiplyScalar(.5); r.rek.scale.set(1, 1, nad.distanceTo(lok)); r.rek.quaternion.setFromUnitVectors(v3.set(0, 0, 1), lok.sub(nad).normalize())
    }

    // ---------- pętla ----------
    let kz = 0;
    function krok(dt, czas) {
      G.pelnyT = (G.pelnyT || 0) - dt; const f = G.faza;
      if (f == 'menu') { G.v = .55; G.z += G.v * dt }
      else if (f == 'lista') { G.nauka -= dt; $('lista').querySelector('.pasek i').style.transform = `scaleX(${kl(G.nauka / G.naukaMax, 0, 1)})`; if (G.nauka <= 0) { if (!G.gotowy) pamietam(); else odliczaj() } }
      else if (f == 'odlicz') { G.odl -= dt; const c = Math.ceil(G.odl); if (c != G.cyfra) { G.cyfra = c; if (c > 0) { dymek(String(c), 1, 850); dz.graj('tyk', 0) } } if (G.odl <= 0) { G.faza = 'jazda'; dymek('Na zakupy!', 0, 1100); dz.graj('start') } }
      else if (f == 'jazda') { const c = we.f > 0 ? USTAW.szybko : we.f < 0 ? 0 : USTAW.spacer; G.v += (c - G.v) * (1 - Math.exp(-dt * (c < G.v ? 4.5 : 2))); if (c == 0 && G.v < .03) G.v = 0; G.z += G.v * dt; G.czas -= dt; if (G.czas <= 0) { G.czas = 0; G.czasMinal = true; zegar(); doKasy() } else { zegar(); for (const s of [0, 1]) if (we.r[s]) siegnij(s) } }
      else if (f == 'kasa') {
        G.boost += dt; const T = 3.5, t = Math.min(1, G.boost / T), e = t * t * t * (t * (t * 6 - 15) + 10), z = miks(G.z0, G.z1, e); G.v = (z - G.z) / Math.max(dt, .001); G.z = z; G.kam = gladko(.86, 1, t);
        if (t == 1) { if (G.wyk == null) { G.wyk = 0; G.nast = .45; G.odst = Math.min(.17, 2.8 / Math.max(1, woz.rz.length)); $('dymek').classList.remove('on') } G.wyk += dt; while (G.nast <= G.wyk && woz.rz.length) { const r = woz.zdejmij(); r.m.position.set(r.m.position.x, r.m.position.y, r.m.position.z + S.kasa.position.z * -1 - G.z); S.kasa.add(r.m); const lez = S.mod[r.i].lezy, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(lez ? -PI / 2 : 0, r.s.b.x * .13, 0, 'YXZ')); G.tasma.push({ m: r.m, i: r.i, a: 0, od: r.m.position.clone(), oq: r.m.quaternion.clone(), q, x: 1.18 + (r.s.b.x % 7 - 3) * .045, y: .866 + (lez ? S.wym[r.i][2] / 2 : 0) }); G.nast += G.odst } if (!woz.rz.length && G.wyk > G.nast + .5 && G.tasma.every(q => q.pik)) { G.wyk = null; paragon() } }
      }
      for (const q of G.tasma || []) { q.a += dt; const t = Math.min(1, q.a / .42); if (t < 1) { q.m.position.lerpVectors(q.od, v1.set(q.x, q.y, -.75), t); q.m.position.y += Math.sin(t * PI) * .35; q.m.quaternion.slerpQuaternions(q.oq, q.q, t) } else { q.m.position.set(q.x, q.y, q.m.position.z - dt * 1.5); if (!q.pik && q.m.position.z < -2.62) { q.pik = 1; dz.graj('pik') } if (q.m.position.z < -3.3) q.m.visible = false } }
      woz.ruch(dt); rece.forEach(r => { reka(r, dt); r.g.visible = r.rek.visible = G.kam < .3 }); if (G.leci) G.leci = G.leci.filter(q => { q.a += dt / .5; if (q.a >= 1) { woz.g.remove(q.m); return false } q.m.position.set(miks(q.od.x, q.s * 1.75, q.a), q.od.y + Math.sin(q.a * PI * .6) * .55, q.od.z); q.m.rotation.y += dt * 5; return true });
      if (ryw) { const T = performance.now() - 120, b = ryw.buf; let i = b.length - 1; while (i > 0 && b[i - 1].t > T) i--; if (b.length) { const q = b[i], p = b[Math.max(0, i - 1)]; ryw.z = q.t > p.t ? miks(p.z, q.z, kl((T - p.t) / (q.t - p.t), 0, 1.4)) : q.z; ryw.v = q.v } ryw.g.position.set(-G.tor, 0, -ryw.z); const wid = ['jazda', 'odlicz', 'lista', 'kasa'].includes(f) && ryw.z - G.z > -1.2 && ryw.z - G.z < 42 && ryw.z < G.koniec; ryw.g.visible = wid; ryw.f += dt * (1.5 + ryw.v * 2.6) * (ryw.v > .05); const am = Math.min(.55, ryw.v * .3); ryw.c.nogi.forEach((n, i) => n.rotation.x = Math.sin(ryw.f + i * PI) * am); ryw.c.position.y = Math.abs(Math.cos(ryw.f)) * .015 * Math.min(1, ryw.v) }
      if (S.kasa.visible) { kasjer.glowa.rotation.set(.12 + Math.sin(czas * 1.7) * .04, Math.sin(czas * .9) * .25, 0) }
      // wózek lekko drży na płytkach
      const dr = Math.min(1, G.v / 3); woz.g.position.y = Math.sin(G.z * 21) * .0012 * dr; woz.g.rotation.y = Math.sin(czas * 1.3) * .004 * dr;
      gracz.position.set(G.tor, 0, -G.z); kz += dt * G.v * 5;
      const bo = f == 'kasa' ? Math.sin(Math.min(1, G.boost / 3.5) * PI) : 0, por = innerHeight > innerWidth, sp = spokoj ? .25 : 1; S.smugi.visible = bo > .05 && !spokoj; S.smugi.material.opacity = bo * .55; S.smugi.position.set(G.tor, 0, -G.z - (G.boost * 55 % 6) + 3);
      const nf = (por ? 76 : 61) + bo * 26 * sp; if (Math.abs(nf - cam.fov) > .05) { cam.fov = nf; cam.updateProjectionMatrix() }
      const K = G.kam; cam.position.set(G.tor * (1 - K) + Math.sin(kz * .5) * .006 * dr - K * .32, 1.7 + Math.sin(kz) * .005 * dr + K * .06, -G.z + K * .55); v1.set(G.tor * (1 - K) + K * (por ? .95 : 1.0), miks(1.7 - (por ? 1.42 : 1.3), .98, K), -G.z - miks(5, 2.2, K)); cam.lookAt(v1);
      S.ustaw(G.z, G.plan, G.koniec, S.Q); S.otoczenie(G.z, G.koniec); const jz = f == 'jazda'; S.ramki.forEach(m => m.visible = jz || f == 'odlicz'); if (jz || f == 'odlicz') karty(); dz.kola(f == 'pauza' || f == 'lista' || f == 'wynik' ? 0 : f == 'menu' ? .3 : G.v); dz.tik(jz, napisGl)
    }

    // ---------- jakość obrazu ----------
    const STOP = [[2, 1], [1, 1], [1, .8], [0, .85], [0, .65]], progr = (() => { try { const g = rend.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)) } catch (e) { return false } })();
    let st = progr ? 4 : Number.isInteger(zap.st) ? kl(zap.st, 0, 4) : (navigator.hardwareConcurrency || 4) <= 4 || matchMedia('(pointer:coarse)').matches ? 1 : 0, tT = 0, tN = 0, tC = 1.2, tP = 0, tK = false;
    function rozmiar() { const [q, r] = zap.q != null ? [zap.q, 1] : STOP[st], w = innerWidth, h = innerHeight, pan = w >= 900 && ['menu', 'okno', 'paragon'].some(i => !$(i).hidden); S.rozmiar(w, h, q, r); if (pan) cam.setViewOffset(w, h, -w * .17, 0, w, h); else if (!$('menu').hidden || !$('okno').hidden) cam.setViewOffset(w, h, 0, h * .24, w, h); else cam.clearViewOffset(); S.gen += S.pq !== q; S.pq = q; cam.updateProjectionMatrix() }
    function dobierz(dt) { if (zap.q != null || tK || dt <= 0 || dt > 2 || document.hidden) return; if (tC > 0) { tC -= Math.min(dt, .3); return } tT += dt; tN++; if (tN < 8 || tT < 1) return; const a = tT / tN; tT = tN = 0; if (a < .024) { tP = 0; return } if (tP && a > tP * .93 && a < .036 || st >= STOP.length - 1) { tK = true; return } st = Math.min(STOP.length - 1, st + (a > .09 ? 2 : 1)); tP = a; tC = .8; zap.st = st; zapisz(); rozmiar() }
    const gn = () => $('grafika').textContent = 'Grafika: ' + (zap.q == null ? 'automatyczna' : ['oszczędna', 'średnia', 'wysoka'][zap.q]); gn(); $('grafika').onclick = () => { zap.q = zap.q == null ? 2 : zap.q > 0 ? zap.q - 1 : null; if (zap.q == null && !progr) st = 0; tT = tN = tP = 0; tC = 1; tK = false; zapisz(); gn(); rozmiar() };
    addEventListener('resize', rozmiar); if (progr) $('msg').textContent += ' Uwaga: przeglądarka nie używa karty graficznej, więc obraz będzie uproszczony i wolniejszy. Włącz akcelerację sprzętową w ustawieniach przeglądarki.';

    // ---------- sterowanie ----------
    const KL = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'p', KeyD: 'p', ArrowUp: 'g', KeyW: 'g', ArrowDown: 'd', KeyS: 'd', Space: 'd' }, trz = new Set(), syn = () => { we.r[0] = trz.has('l'); we.r[1] = trz.has('p'); we.f = trz.has('d') ? -1 : trz.has('g') ? 1 : 0; $('stoj').classList.toggle('w', we.f < 0); $('szybciej').classList.toggle('w', we.f > 0) }, puszczaj = () => { trz.clear(); syn() };
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || window.paused) return; if (e.code == 'Escape' || e.code == 'KeyP') { if (e.repeat) return; if (G.faza == 'jazda') pauza(); else if (G.faza == 'pauza') { G.faza = 'jazda'; ekran('hud'); rozmiar() } return } if (e.code == 'KeyM' && G.faza == 'jazda') return $('cisza').click(); if (G.faza != 'jazda' && G.faza != 'odlicz') return; const k = KL[e.code]; if (k) { e.preventDefault(); trz.add(k); syn() } else if (!e.repeat && (e.code == 'Enter' || e.code == 'NumpadEnter')) { e.preventDefault(); doKasy() } else if (e.code == 'Backspace' && !e.repeat) { e.preventDefault(); odloz() } });
    addEventListener('keyup', e => { const k = KL[e.code]; if (k && trz.delete(k)) syn() }); const uciekl = () => { puszczaj(); pauza() }; addEventListener('blur', uciekl); document.addEventListener('visibilitychange', () => { if (document.hidden) { uciekl(); dz.ac?.suspend?.() } else if (dz.ac) dz.ac.resume() });
    const trzym = (e, k) => { e.addEventListener('pointerdown', v => { v.preventDefault(); try { e.setPointerCapture(v.pointerId) } catch (x) { } trz.add(k); syn() }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, () => { trz.delete(k); syn() }); e.addEventListener('contextmenu', v => v.preventDefault()) }; trzym($('kl'), 'l'); trzym($('kr'), 'p'); trzym($('stoj'), 'd'); trzym($('szybciej'), 'g');
    { let k = null; const c = $('c'); c.addEventListener('pointerdown', e => { if (G.faza != 'jazda') return; k = e.clientX < innerWidth / 2 ? 'l' : 'p'; c.setPointerCapture(e.pointerId); trz.add(k); syn() }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { if (k) { trz.delete(k); k = null; syn() } }) }
    const dotyk = () => document.body.classList.add('t'); if (matchMedia('(pointer:coarse)').matches) dotyk(); addEventListener('touchstart', dotyk, { passive: true, once: true });
    for (const [i, f] of [['graj', graj], ['duo', () => { dz.obudz(); menuDuo() }], ['pauza', pauza], ['dokasy', doKasy], ['odloz', odloz]]) $(i).onclick = e => { f(); if (['dokasy', 'odloz'].includes(i)) e.currentTarget?.blur?.() };
    const ci = () => { $('cisza').innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l7 5V4L7 9z"/><path d="' + (zap.cisza ? 'M17 9l5 6M22 9l-5 6' : 'M17 8.5q2.4 3.5 0 7M19.6 6q4.4 6 0 12') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'; $('cisza').setAttribute('aria-label', zap.cisza ? 'Włącz dźwięk' : 'Wyłącz dźwięk') }; ci(); $('cisza').onclick = () => { zap.cisza = !zap.cisza; dz.wycisz(zap.cisza); zapisz(); ci(); $('cisza').blur() };
    addEventListener('pagehide', () => N?.siec.zamknij());

    // ---------- pad (jak w innych grach platformy) ----------
    let padB = null; function pad() {
      const p = [...(navigator.getGamepads?.() || [])].find(p => p); if (!p) { if (padB) { padB = null; puszczaj() } return } const b = i => !!p.buttons[i]?.pressed, n = { l: b(14) || p.axes[0] < -.5, p: b(15) || p.axes[0] > .5, g: b(12) || p.axes[1] < -.5, d: b(13) || p.axes[1] > .5, A: b(0), X: b(2), Y: b(3), W: b(8) }, o = padB || n; padB = n; if (window.paused) return;
      for (const k of 'lpgd') if (n[k] != o[k]) { n[k] ? trz.add(k) : trz.delete(k); syn() } const hit = k => n[k] && !o[k];
      if (hit('W')) location.href = '../index.html'; if (hit('X')) odloz(); if (hit('Y')) doKasy(); if (hit('A')) document.querySelector('main:not([hidden]) .glowny:enabled')?.click()
    }

    // ---------- start ----------
    let ost = 0; function petla(ms) { requestAnimationFrame(petla); const s = (ms - ost) / 1000 || 0, dt = Math.min(.1, s); ost = ms; pad(); if (G.faza != 'pauza' && !(window.paused && !N && G.faza != 'lista')) krok(dt, ms / 1000); else dz.kola(0); S.rysuj(); dobierz(s) }
    G.wyk = null; doMenu(); $('graj').disabled = false; $('graj').textContent = 'Zaczynam'; const zapr = /^#pokoj-(.{6})$/.exec(location.hash); if (zapr && Siec.WZOR.test(zapr[1])) menuDuo(zapr[1]);
    requestAnimationFrame(petla)
  }
})();
