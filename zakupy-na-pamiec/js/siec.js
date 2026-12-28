// GRA WE DWOJE: połączenie bezpośrednie przeglądarka-przeglądarka (WebRTC przez PeerJS).
class Siec {
  constructor(zd) { this.zd = zd; this.otw = false } // zd: {kod, polaczono, dane, blad, koniec}
  static ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; static WZOR = /^[A-HJ-NP-Z2-9]{6}$/; static PFX = 'zakupy-na-pamiec-1-';
  _peer(id) {
    if (!window.Peer || !window.RTCPeerConnection) { setTimeout(() => this._blad('Brak połączenia', 'Ta przeglądarka nie obsługuje gry we dwoje.')); return false }
    const p = this.p = id ? new Peer(id, window.SIEC || {}) : new Peer(window.SIEC || {});
    p.on('error', e => { if (this.zam || this.otw) return; if (e.type == 'unavailable-id') { p.destroy(); return this.utworz() } if (e.type == 'peer-unavailable') return this._blad('Nie ma takiego pokoju', 'Sprawdź kod. Pokój działa tylko wtedy, gdy druga osoba ma otwartą stronę z czekającą grą.'); this._blad('Nie udało się połączyć', 'Serwer, który łączy graczy, nie odpowiada albo sieć go blokuje. Spróbuj ponownie za chwilę.') });
    p.on('disconnected', () => { if (!this.zam && !this.otw) setTimeout(() => { if (!this.zam && p.disconnected && !p.destroyed) p.reconnect() }, 1500) }); return true
  }
  utworz() { this.gosp = true; const kod = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => Siec.ABC[b % 32]).join(''); if (!this._peer(Siec.PFX + kod)) return; this.p.on('open', () => { if (!this.zam && !this.c) this.zd.kod(kod) }); this.p.on('connection', c => { if (this.c) { c.on('open', () => { c.send({ t: 'pelny' }); setTimeout(() => c.close(), 500) }); return } this._spnij(c) }) }
  dolacz(kod) { this.gosp = false; if (!this._peer()) return; this.to = setTimeout(() => { if (!this.zam && !this.otw) this._blad('Nie udało się połączyć', 'Wasze sieci nie pozwalają na bezpośrednie połączenie. Najczęściej pomaga zmiana sieci, np. domowe Wi-Fi zamiast internetu komórkowego.') }, 20000); this.p.on('open', () => { if (!this.zam && !this.c) this._spnij(this.p.connect(Siec.PFX + kod, { reliable: true, serialization: 'json' })) }) }
  _spnij(c) {
    this.c = c; c.on('open', () => { if (this.zam) return; clearTimeout(this.to); this.otw = true; this.wid = performance.now(); this.iv = setInterval(() => { if (performance.now() - this.wid > 12000) return this._koniec(); this.zd.tik() }, 50); this.zd.polaczono() });
    c.on('data', m => { if (this.zam || !m || typeof m != 'object') return; this.wid = performance.now(); if (m.t == 'pelny') return this._blad('Pokój jest zajęty', 'W tym pokoju grają już dwie osoby. Utwórz własny.'); this.zd.dane(m) });
    const k = () => { if (this.zam) return; if (this.gosp && !this.otw) { this.c = null; return } this._koniec() }; c.on('close', k); c.on('error', k)
  }
  slij(m) { if (this.c?.open) this.c.send(m) }
  _blad(a, b) { this.zamknij(); this.zd.blad(a, b) }
  _koniec() { this._blad('Rywal się rozłączył', 'Druga osoba zamknęła grę albo straciła internet.') }
  zamknij() { this.zam = true; clearInterval(this.iv); clearTimeout(this.to); try { this.c?.close() } catch (e) { } try { this.p?.destroy() } catch (e) { } }
}
