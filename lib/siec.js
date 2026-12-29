// Ustawienia gry we dwoje. Puste = darmowy publiczny serwer PeerJS, nic nie trzeba zmieniać.
//
// Jeśli niektórzy gracze nie mogą się połączyć (często w internecie komórkowym),
// dopisz tu serwer pośredniczący TURN z wybranej usługi:
//
// window.SIEC = {
//   config: { iceServers: [
//     { urls: 'stun:stun.l.google.com:19302' },
//     { urls: 'turn:adres-serwera:3478', username: 'nazwa', credential: 'haslo' }
//   ] }
// };
//
// Uwaga: ten plik widzi każdy, kto wejdzie na stronę.
window.SIEC = {};
