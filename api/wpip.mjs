// Serwer gry „W pustyni i w puszczy” na Vercel (Node.js). Bez dodatkowych bibliotek.
// Losuje pytania, sprawdza odpowiedzi i zapisuje wyniki w bazie Redis (Upstash).
// UWAGA: na dole pliku są odpowiedzi. Trzymaj ten kod w PRYWATNYM repozytorium.
import { randomBytes, randomInt, timingSafeEqual, createHash } from 'node:crypto';
const NA_ETAP = 8, ZALICZA = 6, DNI = 90; // pytań w scenie, dobrych do przejścia, ile dni trzymać rozpoczęte gry

const env = k => Object.keys(process.env).filter(n => n.endsWith(k)).map(n => process.env[n]).find(Boolean);
class Blad extends Error { constructor(t, kod = 400) { super(t); this.kod = kod; } }
async function redis(...polecenia) {
  const url = env('KV_REST_API_URL') || env('REDIS_REST_URL'), tok = env('KV_REST_API_TOKEN') || env('REDIS_REST_TOKEN');
  if (!url || !tok) throw new Blad('Gra jest wgrana, ale nie ma jeszcze bazy. Podłącz Upstash Redis do projektu w Vercel i wdróż projekt ponownie.', 500);
  const r = await fetch(url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(polecenia) });
  const o = await r.json().catch(() => null);
  if (!r.ok || !Array.isArray(o) || o.some(x => x.error)) { console.error('Redis', r.status, o); throw new Blad('Baza wyników nie odpowiada. Spróbuj za chwilę.', 503); }
  return o.map(x => x.result);
}
const tasuj = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LITERY = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z', 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', v: 'w', q: 'k' };
function sprawdzNick(n) {
  if (!/^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż]{2,10}$/.test(n)) throw new Blad('Nick może mieć od 2 do 10 znaków: tylko litery i cyfry, bez spacji.', 422);
  const s = [...n.toLowerCase()].map(c => LITERY[c] || c).join('').replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
  if (T.zakazane.some(z => s.includes(z))) throw new Blad('Ten nick zawiera niedozwolone słowo. Wybierz inny.', 422);
}
function etap(g, e) { // najpierw pytania ostatnio błędne, potem najrzadziej oglądane
  const h = g.hist[e] || {}, w = i => h[i] ? (h[i][1] ? -1 : h[i][0]) : 0;
  Object.assign(g, { etap: e, faza: 'punkt', res: [], uklad: null, los: tasuj(T.pytania[e].map((_, i) => i)).sort((a, b) => w(a) - w(b)).slice(0, NA_ETAP).sort((a, b) => a - b) });
}
const widziane = g => Object.values(g.widz).reduce((a, l) => a + l.length, 0);
const zdobyte = g => g.etap + (['rozmowa', 'zdobyty', 'koniec'].includes(g.faza) ? 1 : 0);
const stan = g => ({ nick: g.nick, tryb: g.tryb, etap: g.etap, faza: g.faza, res: g.res, widziane: widziane(g), proby: g.proby, dobre: g.dobre, bledne: g.bledne });
const klucz = id => { if (!/^[a-f0-9]{32}$/.test(id || '')) throw new Blad('Nie ma takiej gry.', 404); return 'wpip:gra:' + id; };
const wynik = g => ['HSET', 'wpip:wyniki', g.id.slice(0, 12), JSON.stringify({ nick: g.nick, tryb: g.tryb, start: g.start, ost: Date.now(), punkty: Math.max(g.naj, zdobyte(g)), koniec: g.faza === 'koniec', dobre: g.dobre, bledne: g.bledne, proby: g.proby, poznane: widziane(g) })];
const zapis = g => ['SET', klucz(g.id), JSON.stringify(g), 'EX', DNI * 86400];

async function wykonaj(d) {
  const N = T.pytania.length, P = T.pytania;
  if (d.co === 'wyniki') { // tylko dla nauczyciela
    const h = process.env.WYNIKI_HASLO || ''; if (h.length < 10) throw new Blad('Ustaw w Vercel zmienną WYNIKI_HASLO (co najmniej 10 znaków) i wdróż projekt ponownie.', 500);
    const [zle] = await redis(['GET', 'wpip:zlehaslo']); if (+zle >= 15) throw new Blad('Za dużo błędnych prób. Odczekaj 15 minut.', 429);
    const sk = x => createHash('sha256').update(String(x)).digest(); if (!timingSafeEqual(sk(d.haslo), sk(h))) { await redis(['INCR', 'wpip:zlehaslo'], ['EXPIRE', 'wpip:zlehaslo', 900]); throw new Blad('Złe hasło.', 403); }
    const [w] = await redis(['HVALS', 'wpip:wyniki']); return { wyniki: (w || []).map(x => JSON.parse(x)).sort((a, b) => b.ost - a.ost), punkty: N };
  }
  if (d.co === 'nowa') {
    const nick = String(d.nick || '').trim(); sprawdzNick(nick); let hist = {};
    if (/^[a-f0-9]{32}$/.test(d.stara || '')) { const [s] = await redis(['GET', klucz(d.stara)]); const x = s && JSON.parse(s); if (x && x.nick === nick) hist = x.hist; }
    const g = { id: randomBytes(16).toString('hex'), nick, tryb: d.tryb === 'trudny' ? 'trudny' : 'latwy', start: Date.now(), widz: {}, hist, proby: 0, dobre: 0, bledne: 0, naj: 0 };
    etap(g, 0); await redis(zapis(g), wynik(g)); return { id: g.id, stan: stan(g), nazwy: [] };
  }
  const [s] = await redis(['GET', klucz(d.id)]); if (!s) throw new Blad('Nie ma takiej gry.', 404);
  const g = JSON.parse(s), o = {}, e = g.etap; let zmiana = false, doWynikow = false;
  if (d.co === 'pytanie') {
    if (g.faza !== 'punkt') throw new Blad('Ta scena nie czeka na odpowiedź.', 409);
    const q = P[e][g.los[g.res.length]]; if (!g.uklad) { g.uklad = tasuj([1, 2, 3]); zmiana = true; }
    o.pytanie = { tresc: q[0], odp: g.uklad.map(i => q[i]) };
  } else if (d.co === 'odp') {
    if (g.faza !== 'punkt' || !g.uklad) throw new Blad('Ta scena nie czeka na odpowiedź.', 409);
    if (d.nr !== g.res.length) throw new Blad('To pytanie ma już odpowiedź.', 409);
    if (![0, 1, 2].includes(d.wybor)) throw new Blad('Nie ma takiej odpowiedzi.');
    // jedna odpowiedź na pytanie, nawet gdy ktoś wyśle kilka naraz
    const [pierwszy] = await redis(['SET', `wpip:odp:${g.id}:${g.dobre + g.bledne}`, 1, 'NX', 'EX', 120]); if (!pierwszy) throw new Blad('To pytanie ma już odpowiedź.', 409);
    const id = g.los[g.res.length], ok = g.uklad[d.wybor] === 1; o.dobrze = ok; o.poprawna = g.uklad.indexOf(1);
    g.res.push(ok ? 1 : 0); g.uklad = null; g[ok ? 'dobre' : 'bledne']++; const w = g.widz[e] ||= []; if (!w.includes(id)) w.push(id); const h = g.hist[e] ||= {}; h[id] = [(h[id]?.[0] || 0) + 1, ok ? 0 : 1];
    const zle = g.res.filter(x => !x).length; if (zle > NA_ETAP - ZALICZA) { g.faza = 'porazka'; g.naj = Math.max(g.naj, e); doWynikow = true; } else if (g.res.length >= NA_ETAP) { g.faza = 'rozmowa'; g.naj = Math.max(g.naj, e + 1); doWynikow = true; }
    zmiana = true;
  } else if (d.co === 'scena') {
    const i = d.ktora; if (!Number.isInteger(i) || i < 0 || i > N) throw new Blad('Nie ma takiej sceny.');
    if (i === N ? g.faza !== 'koniec' : i >= zdobyte(g)) throw new Blad('Ten punkt nie jest jeszcze zdobyty.', 403);
    const { porazka, ...r } = i === N ? T.final : T.sceny[i]; o.scena = r;
  } else if (d.co === 'porazka') { if (g.faza !== 'porazka') throw new Blad('Ta opowieść trwa dalej.', 409); o.tekst = T.sceny[e].porazka; }
  else if (d.co === 'dalej') {
    if (g.faza === 'porazka') { g.proby++; doWynikow = true; if (g.tryb === 'trudny') { g.widz = {}; etap(g, 0); } else etap(g, e); zmiana = true; }
    else if (g.faza === 'rozmowa') { g.faza = 'zdobyty'; zmiana = true; }
    else if (g.faza === 'zdobyty') { if (e < N - 1) etap(g, e + 1); else { g.faza = 'koniec'; doWynikow = true; } zmiana = true; }
  } else if (d.co !== 'stan') throw new Blad('Nieznane polecenie.');
  const p = []; if (zmiana) p.push(zapis(g)); if (doWynikow) p.push(wynik(g)); if (p.length) await redis(...p);
  o.stan = stan(g); o.nazwy = T.sceny.slice(0, zdobyte(g)).map(x => x.nazwa); return o;
}
export default async function handler(req, res) {
  const daj = (kod, o) => { res.statusCode = kod; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.end(JSON.stringify(o)); };
  try {
    if (req.method !== 'POST') throw new Blad('Tylko zapytania z gry.', 405);
    let d; try { d = req.body; } catch { d = null; } if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = null; } }
    if (!d || typeof d !== 'object' || Array.isArray(d) || JSON.stringify(d).length > 4000) throw new Blad('Niepoprawne zapytanie.');
    daj(200, await wykonaj(d));
  } catch (e) { if (!(e instanceof Blad)) console.error(e); daj(e.kod || 500, { blad: e instanceof Blad ? e.message : 'Coś poszło nie tak. Spróbuj jeszcze raz.' }); }
}
const T = {
 "pytania": [
  [
   [
    "Kto napisał „W pustyni i w puszczy”?",
    "Henryk Sienkiewicz",
    "Bolesław Prus",
    "Adam Mickiewicz"
   ],
   [
    "Jak nazywa się główny bohater?",
    "Staś Tarkowski",
    "Staś Wokulski",
    "Janek Tarkowski"
   ],
   [
    "Ile lat ma Staś na początku powieści?",
    "14",
    "10",
    "12"
   ],
   [
    "Ile lat ma Nel?",
    "8",
    "11",
    "13"
   ],
   [
    "Jak nazywa się Nel?",
    "Rawlison",
    "Linde",
    "Glen"
   ],
   [
    "W jakim mieście mieszkały dzieci na początku książki?",
    "Port Said",
    "Kair",
    "Chartum"
   ],
   [
    "Przy czym pracowali ojcowie dzieci?",
    "Przy Kanale Sueskim",
    "Przy piramidach",
    "Przy kolei w Indiach"
   ],
   [
    "Skąd pochodził ojciec Nel?",
    "Z Anglii",
    "Z Francji",
    "Ze Szwajcarii"
   ],
   [
    "Dokąd dzieci pojechały na święta Bożego Narodzenia?",
    "Do Medinet",
    "Do Aleksandrii",
    "Do Faszody"
   ],
   [
    "Kto stał na czele powstania w Sudanie?",
    "Mahdi",
    "Kali",
    "Fumba"
   ]
  ],
  [
   [
    "Kto pomógł w porwaniu, zwodząc dzieci?",
    "Chamis",
    "Kali",
    "Nasibu"
   ],
   [
    "Jak nazywali się dwaj Sudańczycy, którzy porwali dzieci?",
    "Idrys i Gebhr",
    "Kali i Mea",
    "Glen i Clary"
   ],
   [
    "Jak miała na imię żona Smaina?",
    "Fatma",
    "Mea",
    "Dinah"
   ],
   [
    "Po co porwano dzieci?",
    "Aby wymienić je na rodzinę Smaina",
    "Dla okupu w złocie",
    "Aby były przewodnikami"
   ],
   [
    "Jakimi zwierzętami uciekali porywacze?",
    "Wielbłądami",
    "Słoniami",
    "Mułami"
   ],
   [
    "Czym porywacze zwabili dzieci?",
    "Obietnicą spotkania z ojcami",
    "Obietnicą polowania",
    "Prezentami od Mahdiego"
   ],
   [
    "Jak miała na imię czarnoskóra niania Nel?",
    "Dinah",
    "Fatma",
    "Olivier"
   ],
   [
    "W którą stronę podążała karawana?",
    "Na południe",
    "Na północ",
    "Na wschód"
   ],
   [
    "Gdzie czekali wspólnicy Chamisa z wielbłądami?",
    "W El-Gharak",
    "W Port Said",
    "W Faszodzie"
   ],
   [
    "O kogo Staś przede wszystkim troszczył się w niewoli?",
    "O Nel",
    "O Chamisa",
    "O Gebhra"
   ]
  ],
  [
   [
    "Jak miał na imię pies, który towarzyszył dzieciom?",
    "Saba",
    "King",
    "Burek"
   ],
   [
    "Jakiej rasy był Saba?",
    "Mastif",
    "Owczarek",
    "Chart"
   ],
   [
    "Do kogo Saba był szczególnie przywiązany?",
    "Do Nel",
    "Do Gebhra",
    "Do Chamisa"
   ],
   [
    "Co najbardziej groziło podróżnym na pustyni?",
    "Brak wody",
    "Mróz",
    "Powódź"
   ],
   [
    "Jak Saba znalazł się przy karawanie?",
    "Pobiegł za nią i ją dogonił",
    "Kupił go Idrys",
    "Przysłał go Smain"
   ],
   [
    "Co Nel upuściła za namową Stasia, żeby pościg znalazł ślad?",
    "Rękawiczki",
    "Monetę",
    "Chusteczkę"
   ],
   [
    "Jakie zjawisko utrudniło pościg i podróż?",
    "Burza piaskowa",
    "Trzęsienie ziemi",
    "Śnieżyca"
   ],
   [
    "Jak nazywa się miejsce na pustyni, gdzie jest woda i rosną rośliny?",
    "Oaza",
    "Sawanna",
    "Delta"
   ],
   [
    "Wzdłuż jakiej wielkiej rzeki prowadziła droga na południe?",
    "Nil",
    "Kongo",
    "Niger"
   ],
   [
    "Jak zachowywał się Staś wobec porywaczy?",
    "Odważnie bronił Nel",
    "Ze strachu milczał",
    "Chętnie im pomagał"
   ]
  ],
  [
   [
    "Gdzie dzieci spotkały Mahdiego?",
    "W Omdurmanie",
    "W Medinet",
    "W Mombasie"
   ],
   [
    "Czego Mahdi oczekiwał od Stasia?",
    "Przyjęcia islamu",
    "Naprawy broni",
    "Nauki angielskiego"
   ],
   [
    "Jak postąpił Staś?",
    "Odmówił",
    "Zgodził się od razu",
    "Udawał, że nie rozumie"
   ],
   [
    "Jaką postawą wykazał się Staś, odmawiając?",
    "Odwagą i wiernością swojej wierze",
    "Chciwością",
    "Lenistwem"
   ],
   [
    "Kto radził Stasiowi, by dla bezpieczeństwa ustąpił Mahdiemu?",
    "Grek Kaliopuli",
    "Linde",
    "Kapitan Glen"
   ],
   [
    "Jakie miasto zdobyli wcześniej mahdyści?",
    "Chartum",
    "Port Said",
    "Kair"
   ],
   [
    "Co panowało w obozie mahdystów?",
    "Głód i choroby",
    "Dostatek",
    "Spokój"
   ],
   [
    "Dokąd potem wysłano dzieci?",
    "Do Faszody",
    "Do domu",
    "Do Londynu"
   ],
   [
    "Kogo porywacze mieli odszukać w Faszodzie?",
    "Smaina",
    "Lindego",
    "Fumbę"
   ],
   [
    "Czy w Omdurmanie dzieci odzyskały wolność?",
    "Nie, nadal były w niewoli",
    "Tak, od razu",
    "Tak, po zapłaceniu okupu"
   ]
  ],
  [
   [
    "Jakie zwierzę zagroziło karawanie?",
    "Lew",
    "Nosorożec",
    "Krokodyl"
   ],
   [
    "Kto zastrzelił to zwierzę?",
    "Staś",
    "Gebhr",
    "Kali"
   ],
   [
    "Kogo Staś zastrzelił zaraz potem?",
    "Gebhra, Chamisa i dwóch Beduinów",
    "Kalego i Meę",
    "Lindego"
   ],
   [
    "Dlaczego to zrobił?",
    "By ratować Nel i uwolnić się z niewoli",
    "Dla zabawy",
    "Na rozkaz Mahdiego"
   ],
   [
    "Jak Staś przeżywał ten czyn?",
    "Był wstrząśnięty",
    "Chwalił się nim",
    "Od razu o nim zapomniał"
   ],
   [
    "Jak nazywał się chłopiec uwolniony dzięki temu z niewoli Gebhra?",
    "Kali",
    "Nasibu",
    "Fumba"
   ],
   [
    "Jak miała na imię czarnoskóra dziewczyna, która poszła dalej z dziećmi?",
    "Mea",
    "Dinah",
    "Fatma"
   ],
   [
    "Kto od tej chwili dowodził małą wyprawą?",
    "Staś",
    "Saba",
    "Chamis"
   ],
   [
    "Czego Staś nauczył się wcześniej, co mu teraz pomogło?",
    "Strzelania",
    "Gry na flecie",
    "Gotowania"
   ],
   [
    "Dokąd Staś postanowił iść po uwolnieniu?",
    "Do Abisynii",
    "Do Omdurmanu",
    "Z powrotem do Medinet"
   ]
  ],
  [
   [
    "W jakim drzewie zamieszkały dzieci?",
    "W baobabie",
    "W dębie",
    "W palmie"
   ],
   [
    "Jak Staś nazwał to drzewo?",
    "Kraków",
    "Warszawa",
    "Londyn"
   ],
   [
    "Dlaczego można było w nim mieszkać?",
    "Miało ogromne wypróchniałe wnętrze",
    "Stał w nim dom",
    "Miało szerokie liście"
   ],
   [
    "Jaka choroba zagroziła Nel?",
    "Febra",
    "Ospa",
    "Odra"
   ],
   [
    "Jak inaczej nazywamy febrę w tej opowieści?",
    "Malaria",
    "Grypa",
    "Angina"
   ],
   [
    "Jaki lek mógł uratować Nel?",
    "Chinina",
    "Aspiryna",
    "Miód"
   ],
   [
    "Co przenosi malarię?",
    "Komary",
    "Muchy domowe",
    "Mrówki"
   ],
   [
    "Skąd Staś i towarzysze brali mięso?",
    "Z polowania",
    "Ze sklepu",
    "Od Mahdiego"
   ],
   [
    "Co Staś postanowił zrobić, widząc dym w oddali lub ślad obozu?",
    "Pójść tam i szukać pomocy",
    "Uciec jak najdalej",
    "Nic nie robić"
   ],
   [
    "Jaką cechę Stasia widać w opiece nad Nel?",
    "Odpowiedzialność",
    "Obojętność",
    "Zazdrość"
   ]
  ],
  [
   [
    "Jak nazywał się umierający podróżnik?",
    "Linde",
    "Glen",
    "Clary"
   ],
   [
    "Jakiej był narodowości?",
    "Był Szwajcarem",
    "Był Polakiem",
    "Był Egipcjaninem"
   ],
   [
    "Co Staś od niego dostał dla Nel?",
    "Chininę",
    "Mapę skarbów",
    "Złoto"
   ],
   [
    "Dlaczego Linde był umierający?",
    "Zranił go dziki zwierz",
    "Zabrakło mu wody",
    "Ukąsił go wąż"
   ],
   [
    "Co oprócz leku przejął Staś po Lindem?",
    "Broń, amunicję i zapasy",
    "Statek",
    "Dom w Kairze"
   ],
   [
    "Jak miał na imię chłopiec z obozu, który dołączył do wyprawy?",
    "Nasibu",
    "Kali",
    "Fumba"
   ],
   [
    "Jaka choroba dziesiątkowała ludzi Lindego?",
    "Śpiączka",
    "Ospa wietrzna",
    "Grypa"
   ],
   [
    "Jak Staś uczcił pamięć Lindego?",
    "Nazwał jego imieniem górę",
    "Nazwał tak słonia",
    "Postawił mu pomnik w Kairze"
   ],
   [
    "Jaki skutek miało podanie chininy Nel?",
    "Wyzdrowiała",
    "Nie pomogło",
    "Zasnęła na rok"
   ],
   [
    "Dlaczego Staś zdecydował się ruszyć dalej?",
    "By dotrzeć do ludzi i ocalenia",
    "Znudził mu się krajobraz",
    "By wrócić do Omdurmanu"
   ]
  ],
  [
   [
    "Jak dzieci nazwały słonia?",
    "King",
    "Saba",
    "Simba"
   ],
   [
    "Dlaczego słoń nie mógł odejść?",
    "Był uwięziony w wąwozie",
    "Był uwiązany",
    "Spał"
   ],
   [
    "Kto go karmił i się z nim zaprzyjaźnił?",
    "Nel",
    "Gebhr",
    "Linde"
   ],
   [
    "Kto uwolnił słonia?",
    "Staś",
    "Smain",
    "Kapitan Glen"
   ],
   [
    "Jak Staś usunął przeszkodę?",
    "Rozsadził skałę prochem",
    "Rozkopał ją łopatą",
    "Przeciągnął ją wielbłądem"
   ],
   [
    "Skąd Staś wziął proch?",
    "Z nabojów, także tych od Lindego",
    "Od Mahdiego",
    "Sam go wyprodukował"
   ],
   [
    "Jak słoń odwdzięczył się dzieciom?",
    "Służył im i ich bronił",
    "Uciekł bez śladu",
    "Zniszczył obóz"
   ],
   [
    "Czym słoń chwytał owoce?",
    "Trąbą",
    "Kłami",
    "Uchem"
   ],
   [
    "Jaka cecha Nel pomogła oswoić słonia?",
    "Łagodność i dobroć",
    "Siła",
    "Spryt w handlu"
   ],
   [
    "Kto podróżował na grzbiecie Kinga?",
    "Nel",
    "Tylko Saba",
    "Smain"
   ]
  ],
  [
   [
    "Po co dzieci puszczały latawce?",
    "By przekazać wiadomość o sobie",
    "Dla rozrywki",
    "By płoszyć lwy"
   ],
   [
    "Co było na latawcach?",
    "Informacje, kim są i dokąd idą",
    "Rysunki słonia",
    "Przepisy na lekarstwa"
   ],
   [
    "Kto miał znaleźć wiadomości?",
    "Ludzie, którzy mogliby je uratować",
    "Mahdyści",
    "Kupcy z Indii"
   ],
   [
    "Co unosi latawiec?",
    "Wiatr",
    "Dym",
    "Woda"
   ],
   [
    "Czy wiadomości okazały się potrzebne?",
    "Tak, pomogły w ratunku",
    "Nie, wszystkie spłonęły",
    "Trafiły do Mahdiego"
   ],
   [
    "Jaką cechę Stasia widać w tym pomyśle?",
    "Pomysłowość",
    "Lenistwo",
    "Chciwość"
   ],
   [
    "Czego dzieci najbardziej pragnęły?",
    "Wrócić do ojców",
    "Zostać w Afryce",
    "Zdobyć kość słoniową"
   ],
   [
    "W jakiej części świata toczy się akcja?",
    "W Afryce",
    "W Azji",
    "W Australii"
   ],
   [
    "W jakim stuleciu rozgrywają się wydarzenia?",
    "W XIX",
    "W XVII",
    "W XXI"
   ],
   [
    "Który język był ojczystym językiem Stasia?",
    "Polski",
    "Arabski",
    "Francuski"
   ]
  ],
  [
   [
    "Z jakiego plemienia pochodził Kali?",
    "Wa-hima",
    "Dinka",
    "Zulusi"
   ],
   [
    "Kim był ojciec Kalego?",
    "Królem (wodzem) Fumbą",
    "Czarownikiem",
    "Kupcem"
   ],
   [
    "Z jakiego ludu pochodziła Mea?",
    "Dinka",
    "Samburu",
    "Masajów"
   ],
   [
    "Z jakim plemieniem walczyli Wa-hima?",
    "Z Samburu",
    "Z Beduinami",
    "Z Anglikami"
   ],
   [
    "Kim został Kali?",
    "Królem swojego ludu",
    "Czarownikiem",
    "Oficerem"
   ],
   [
    "Jak Kali nazywał Stasia?",
    "Pan wielki (bwana kubwa)",
    "Effendi",
    "Sahib"
   ],
   [
    "Jak Kali mówił o sobie?",
    "W trzeciej osobie: „Kali zrobić”",
    "Wierszem",
    "Tylko szeptem"
   ],
   [
    "Które słowa najlepiej opisują Kalego?",
    "Wierny i oddany",
    "Zdradliwy i leniwy",
    "Zarozumiały i cichy"
   ],
   [
    "Jak miejscowi patrzyli na Nel?",
    "Z podziwem i czcią",
    "Jak na wroga",
    "Wcale jej nie zauważali"
   ],
   [
    "Co dzięki Kalemu zyskała wyprawa?",
    "Ludzi do pomocy w dalszej drodze",
    "Statek parowy",
    "Pociąg"
   ]
  ],
  [
   [
    "Kto odnalazł dzieci?",
    "Kapitan Glen i doktor Clary",
    "Idrys i Gebhr",
    "Linde i Nasibu"
   ],
   [
    "Co było największym zagrożeniem tuż przed ratunkiem?",
    "Brak wody",
    "Śnieg",
    "Lawina"
   ],
   [
    "Czym Staś dawał znaki?",
    "Strzałami i racami",
    "Dzwonem",
    "Lusterkiem z latarni morskiej"
   ],
   [
    "Co wcześniej naprowadziło ratowników na ślad dzieci?",
    "Latawiec z wiadomością",
    "List od Mahdiego",
    "Telegram od Smaina"
   ],
   [
    "Kto z bliskich czekał na dzieci?",
    "Ojcowie",
    "Ciocie z Polski",
    "Madame Fatma"
   ],
   [
    "Jak kończy się podróż dzieci?",
    "Wracają do rodzin",
    "Zostają w puszczy",
    "Wracają do Omdurmanu"
   ],
   [
    "Czemu dzieci zawdzięczały przede wszystkim swoje ocalenie?",
    "Odwadze, zaradności i przyjaciołom",
    "Szczęściu w kartach",
    "Pieniądzom"
   ],
   [
    "Czy Saba przetrwał wyprawę?",
    "Tak",
    "Nie, zginął na pustyni",
    "Został u Mahdiego"
   ],
   [
    "Kim dla siebie zostali Staś i Nel po latach?",
    "Małżeństwem",
    "Wrogami",
    "Obcymi ludźmi"
   ],
   [
    "Jakim gatunkiem literackim jest ta książka?",
    "Powieścią przygodową",
    "Baśnią",
    "Komedią"
   ]
  ]
 ],
 "sceny": [
  {
   "nazwa": "Port Said i Medinet",
   "miejsce": "Port Said",
   "porazka": "Kolejarz zatrzaskuje bramę, a pociąg odjeżdża bez Stasia i Nel. Wielka podróż nigdy się nie zaczyna.",
   "rozmowa": [
    [
     "",
     "Port Said, rok 1884. W Sudanie trwa powstanie Mahdiego, ale nad Kanałem Sueskim jest spokojnie. Dwaj inżynierowie mają dla swoich dzieci niespodziankę."
    ],
    [
     "tarkowski",
     "Święta spędzimy w Medinet. Będą namioty, wielbłądy i polowania."
    ],
    [
     "nel",
     "Prawdziwe wielbłądy? Stasiu, słyszałeś?"
    ],
    [
     "stas",
     "Na wielbłądzie jeździłem już nieraz. Nauczę cię, to nic trudnego."
    ],
    [
     "rawlison",
     "A powstanie? Czy tam na pewno jest bezpiecznie?"
    ],
    [
     "tarkowski",
     "Mahdi jest daleko, za pustynią."
    ],
    [
     "",
     "Brama na dworzec się otwiera, lokomotywa gwiżdże. Podróż się zaczyna.",
     [
      "rusza"
     ]
    ]
   ]
  },
  {
   "nazwa": "Porwanie",
   "miejsce": "El-Gharak",
   "porazka": "Karawana znika w ciemności razem z Nel. Staś zostaje sam na skraju pustyni i nie ma jej kto bronić.",
   "rozmowa": [
    [
     "",
     "Chamis przywiózł wiadomość: ojcowie wzywają dzieci do siebie. Pociąg dowiózł je do El-Gharak. Dalej trzeba jechać na wielbłądach."
    ],
    [
     "chamis",
     "Panowie czekają w Wadi Rajan. To niedaleko."
    ],
    [
     "nel",
     "Tatuś naprawdę tam jest?"
    ],
    [
     "chamis",
     "Tak, panienko."
    ],
    [
     "dinah",
     "Trzymaj się mnie, dziecino. Nie podoba mi się ta noc."
    ],
    [
     "stas",
     "Stójcie! Obóz powinien być już dawno. Dokąd nas wieziecie?",
     [
      "jada"
     ]
    ],
    [
     "gebhr",
     "Siedź cicho!"
    ],
    [
     "",
     "Światła wioski znikają za plecami. Staś rozumie, że zostali porwani."
    ]
   ]
  },
  {
   "nazwa": "Przez pustynię",
   "miejsce": "Pustynia Libijska",
   "porazka": "Wicher nie słabnie ani na chwilę. Piasek zasypuje wielbłądy, jeźdźców i wszystkie ślady.",
   "rozmowa": [
    [
     "",
     "Karawana pędzi na południe. Nagle za wielbłądami pojawia się ciemny punkt, który rośnie z każdą chwilą.",
     0
    ],
    [
     "nel",
     "Stasiu, to Saba! Znalazł nas!",
     1
    ],
    [
     "gebhr",
     "Zabiję tego psa!",
     2
    ],
    [
     "idrys",
     "Zostaw. Nikogo tu nie przyprowadzi.",
     3
    ],
    [
     "beduin",
     "Patrzcie na niebo. Idzie wiatr!",
     4
    ],
    [
     "stas",
     "Nel, zakryj twarz i trzymaj się mocno!",
     5
    ],
    [
     "",
     "Uderza wicher. Wielbłądy zbijają się w krąg, głowami do środka, a słońce staje się miedzianą tarczą.",
     6
    ],
    [
     "beduin",
     "Chor! Chor! Wąwóz! Tam się schronimy!",
     8
    ],
    [
     "",
     "Spada deszcz, tak rzadki na pustyni. Karawana jest ocalona, ale dzieci wciąż są w niewoli.",
     9
    ]
   ]
  },
  {
   "nazwa": "Omdurman i Chartum",
   "miejsce": "Omdurman",
   "porazka": "Straże otaczają dzieci ze wszystkich stron. Brama obozu zamyka się i nikt już stąd nie wyjdzie.",
   "rozmowa": [
    [
     "",
     "Chartum padł. Porywacze wiodą dzieci przed oblicze Mahdiego. W mieście panują głód i choroby."
    ],
    [
     "kaliopuli",
     "Chłopcze, zgódź się na wszystko. Tu chodzi o życie. Pomyśl o małej."
    ],
    [
     "mahdi",
     "Cieszysz się, że do mnie przybyłeś?",
     [
      "mahdi"
     ]
    ],
    [
     "stas",
     "Nie, proroku. Porwano nas wbrew naszej woli."
    ],
    [
     "mahdi",
     "A przyjmiesz moją naukę?"
    ],
    [
     "stas",
     "Jestem chrześcijaninem, jak mój ojciec."
    ],
    [
     "",
     "W namiocie zapada cisza. Mahdi odsyła dzieci do Smaina, do dalekiej Faszody."
    ]
   ]
  },
  {
   "nazwa": "Lew w wąwozie",
   "miejsce": "Wąwóz za Faszodą",
   "porazka": "Ręka drży, strzał chybia. Lew skacze na ścieżkę, a wszyscy uciekają w popłochu i gubią się w wąwozach.",
   "rozmowa": [
    [
     "",
     "Drogę zagrodził lew. Gebhr sięga po nóż. Chce rzucić zwierzęciu na pożarcie swojego niewolnika, Kalego.",
     [
      "lew"
     ]
    ],
    [
     "stas",
     "Co robisz, nędzniku?!"
    ],
    [
     "chamis",
     "Dajcie mu strzelbę! Widziałem, jak strzela. On zabije lwa!"
    ],
    [
     "gebhr",
     "Bierz. I nie chyb.",
     [
      "bron"
     ]
    ],
    [
     "nel",
     "Stasiu…"
    ],
    [
     "stas",
     "Zamknij oczy, Nel."
    ],
    [
     "*",
     "Pada strzał. Echo długo niesie się po wąwozie.",
     [
      "strzal"
     ]
    ],
    [
     "",
     "Staś skierował broń także przeciw porywaczom, aby ocalić Nel i Kalego. Nie czuje triumfu, tylko ciężar. Ale dzieci są wolne.",
     [
      "po"
     ]
    ]
   ]
  },
  {
   "nazwa": "Baobab „Kraków”",
   "miejsce": "Baobab nad wąwozem",
   "porazka": "Ulewa nie ustaje. Bez dachu nad głową ogień gaśnie i cała wyprawa musi zawrócić.",
   "rozmowa": [
    [
     "",
     "Zbliża się pora deszczowa. Staś szuka dachu nad głową i znajduje drzewo z wnętrzem wielkim jak pokój."
    ],
    [
     "kali",
     "Pan wielki patrzeć! W drzewie dziura. Kali się bać, w dziurze ktoś mieszkać."
    ],
    [
     "stas",
     "Zapalimy ogień. Dym wypędzi każdego lokatora.",
     [
      "dym"
     ]
    ],
    [
     "nel",
     "Będziemy mieć dom? Taki prawdziwy?"
    ],
    [
     "stas",
     "Prawdziwy. Nazwiemy go Kraków."
    ],
    [
     "mea",
     "Mea przynieść ciernie. Zamknąć wejście na noc."
    ],
    [
     "",
     "Wieczorem w oknie płonie lampa z blaszanki. Ale Nel drży i ma rozpalone czoło.",
     [
      "lampa"
     ]
    ]
   ]
  },
  {
   "nazwa": "Obóz Lindego",
   "miejsce": "Obóz w dżungli",
   "porazka": "Ognisko gaśnie. Staś błądzi w ciemności, a lekarstwo dla Nel zostaje nieodnalezione.",
   "rozmowa": [
    [
     "",
     "Nel miała już dwa ataki febry. Trzeciego może nie przeżyć, a chininy zabrakło. Staś dostrzega w ciemności blask ognia i rusza ku niemu sam."
    ],
    [
     "stas",
     "Jest tu kto? Potrzebuję pomocy!"
    ],
    [
     "linde",
     "Dziecko? Tutaj? Nazywam się Linde. Jestem Szwajcarem, z Zurychu."
    ],
    [
     "stas",
     "Moja mała towarzyszka umiera na febrę. Czy ma pan chininę?"
    ],
    [
     "linde",
     "Mam dużo. Mnie już nie pomoże, zranił mnie dzik."
    ],
    [
     "nasibu",
     "Nasibu poświecić. Skrzynia z lekarstwem tutaj."
    ],
    [
     "stas",
     "A ci ludzie?"
    ],
    [
     "linde",
     "Śpią. Nie obudzą się więcej. To śpiączka."
    ],
    [
     "",
     "O świcie Nel otwiera oczy. Po śmierci Lindego Staś nazwie jego imieniem górę.",
     [
      "swit"
     ]
    ]
   ]
  },
  {
   "nazwa": "Słoń King",
   "miejsce": "Wąwóz z wodospadem",
   "porazka": "Skała ani drgnie. King zostaje w wąwozie, a dzieci muszą odejść bez przyjaciela.",
   "rozmowa": [
    [
     "",
     "King od dawna jest więźniem wąwozu. Przeżył dzięki Nel, która codziennie rzuca mu melony i strąki akacji. Teraz Staś ma dość nabojów, by zdobyć proch."
    ],
    [
     "nel",
     "Nie zostawimy go tutaj, prawda?"
    ],
    [
     "stas",
     "Nie zostawimy. Założę minę w szczelinie skały."
    ],
    [
     "kali",
     "Pan wielki zrobić grzmot?"
    ],
    [
     "stas",
     "Większy niż w burzę. Nel, do Krakowa i zatkaj uszy!",
     [
      "mina"
     ]
    ],
    [
     "*",
     "Huk! Skała pęka, z drzewa sypie się próchno.",
     [
      "huk"
     ]
    ],
    [
     "nel",
     "King! King! Chodź do mnie!"
    ],
    [
     "",
     "Z chmury pyłu wychodzi olbrzymi słoń i delikatnie dotyka Nel trąbą."
    ]
   ]
  },
  {
   "nazwa": "Latawce z wiadomością",
   "miejsce": "Góra Lindego",
   "porazka": "Wiatr się odwraca. Latawce spadają w dżunglę i nikt nigdy nie przeczyta wiadomości.",
   "rozmowa": [
    [
     "",
     "Do morza jest bardzo daleko. Staś wpada na pomysł: tam, gdzie nie dojdzie człowiek, może dolecieć latawiec."
    ],
    [
     "nel",
     "I ktoś go znajdzie?"
    ],
    [
     "stas",
     "Wystarczy, że jeden trafi w ręce Europejczyków. Wtedy jesteśmy ocaleni."
    ],
    [
     "nel",
     "A co napiszesz?",
     [
      "lat"
     ]
    ],
    [
     "stas",
     "Kim jesteśmy, jak uciekliśmy, gdzie jesteśmy i dokąd idziemy."
    ],
    [
     "kali",
     "Kali przynieść pęcherze z ryb. Lekkie jak wiatr!"
    ],
    [
     "",
     "Staś przecina sznurek. Latawiec leci nad dżunglą na wschód, aż staje się białym punktem.",
     [
      "leci"
     ]
    ]
   ]
  },
  {
   "nazwa": "Kraj Wa-hima",
   "miejsce": "Nad wielkim jeziorem",
   "porazka": "Wojownicy nie wierzą przybyszom. Przepędzają ich ze swojej ziemi, zanim ktokolwiek zdąży coś wyjaśnić.",
   "rozmowa": [
    [
     "",
     "Kali wraca do swego ludu. Jego ojciec, król Fumba, jest oblężony przez Samburu. Wojownicy pierwszy raz widzą kogoś, kto przybywa ze słoniem."
    ],
    [
     "kali",
     "To Kali, syn Fumby! Z nim pan wielki, który zabić lwa! I Dobre Mzimu!"
    ],
    [
     "wojownik",
     "Aka! Aka!",
     [
      "aka"
     ]
    ],
    [
     "nel",
     "Stasiu, oni się nas boją?"
    ],
    [
     "stas",
     "Podnieś rękę i pozdrów ich.",
     [
      "reka"
     ]
    ],
    [
     "kali",
     "Pan wielki uwolnić Fumbę. Kali to obiecać!"
    ],
    [
     "",
     "Nocą race Stasia płoszą Samburu. Fumba umiera od rany i Kali zostaje królem.",
     [
      "noc"
     ]
    ],
    [
     "stas",
     "Kali, król nie zabija jeńców.",
     [
      "krol"
     ]
    ],
    [
     "kali",
     "Kali jest król Wa-hima, a pan wielki jest król Kalego!"
    ]
   ]
  },
  {
   "nazwa": "Ocalenie",
   "miejsce": "Bezwodna kraina",
   "porazka": "Race gasną jedna po drugiej i nikt ich nie widzi. Nad bezwodną krainą zostają tylko gwiazdy.",
   "rozmowa": [
    [
     "",
     "Ktoś przeciął worki z wodą. Staś od trzech dni nie pije i oddaje swoją część Nel. Kali leży bez sił."
    ],
    [
     "nel",
     "Stasiu, ty tylko udawałeś, że pijesz…"
    ],
    [
     "kali",
     "Kali umierać…"
    ],
    [
     "stas",
     "Cicho. Saba coś słyszy. Jeśli ktoś tam jest, zobaczy racę.",
     [
      "saba",
      "raca"
     ]
    ],
    [
     "",
     "Minuta. Dwie. Trzy. Nic. I nagle daleko na wschodzie wzbija się inna raca.",
     [
      "druga"
     ]
    ],
    [
     "stas",
     "Ratunek! Wody! Wody!",
     [
      "woda"
     ]
    ],
    [
     "glen",
     "Nie widziałem jeszcze takiego chłopca."
    ],
    [
     "clary",
     "To on wyprowadził tę małą z niewoli. Przez pół Afryki!"
    ],
    [
     "",
     "Dzieci wracają w ramiona ojców. Po latach Staś i Nel zostają małżeństwem i odwiedzają Kinga w Mombasie.",
     [
      "dom"
     ]
    ]
   ]
  }
 ],
 "final": {
  "nazwa": "Wspólna podróż",
  "miejsce": "Brzeg oceanu w Mombasie",
  "barwa": "#2a160c",
  "rozmowa": [
   [
    "",
    "Podróż dobiegła końca. Na brzegu oceanu czekają wszyscy, których spotkałeś po drodze."
   ],
   [
    "kali",
    "Kali dziękować! Ty mieć mądrą głowę. Kali nigdy nie zapomnieć."
   ],
   [
    "mea",
    "Mea też dziękować. Z tobą droga nie była straszna."
   ],
   [
    "nasibu",
    "A Nasibu się nauczyć tyle nowych rzeczy!"
   ],
   [
    "glen",
    "Bez twoich odpowiedzi nigdy byśmy ich nie odnaleźli. Moje uznanie!"
   ],
   [
    "clary",
    "Pamięć jak u słonia. Mówię to jako lekarz."
   ],
   [
    "tarkowski",
    "Dziękuję, że czuwałeś nad moim synem."
   ],
   [
    "rawlison",
    "I nad moją małą Nel. Nie wiem, jak ci się odwdzięczyć."
   ],
   [
    "nel",
    "King i Saba też dziękują! Słyszysz, jak trąbi?",
    [
     "kingo"
    ]
   ],
   [
    "stas",
    "Byłeś najlepszym towarzyszem podróży. Do zobaczenia na kartach książki!"
   ],
   [
    "*",
    "Dziękujemy za wspólną podróż!",
    [
     "wiwat"
    ]
   ]
  ]
 },
 "zakazane": [
  "kurw",
  "kurew",
  "chuj",
  "huj",
  "pizd",
  "pizg",
  "jeb",
  "pierd",
  "pierdol",
  "kutas",
  "fiut",
  "dziwk",
  "skurw",
  "sukins",
  "dupa",
  "dupe",
  "dupk",
  "dupc",
  "dupy",
  "cipk",
  "cipa",
  "cipe",
  "cipsk",
  "gowno",
  "gown",
  "sraj",
  "srac",
  "sral",
  "srak",
  "szmata",
  "cwel",
  "pedal",
  "ciota",
  "cioto",
  "ruchac",
  "rucham",
  "ruchan",
  "rucha",
  "zdzir",
  "burdel",
  "fuck",
  "fuk",
  "shit",
  "bitch",
  "cunt",
  "dick",
  "nig",
  "porn",
  "seks",
  "sex",
  "penis",
  "wagina",
  "waginy",
  "cycki",
  "cyce",
  "cyck",
  "sperm",
  "hitler",
  "nazi",
  "debil",
  "idiot",
  "kretyn",
  "murzyn",
  "krw",
  "walsie",
  "twat",
  "whore",
  "slut",
  "faget",
  "fagot",
  "kupsko",
  "sikac"
 ]
};
