# Rybobranie w Szamotułach: instrukcja odtworzenia gry

Ten plik jest dla agenta programującego. Zawiera pełny opis gry i cały jej kod źródłowy.

## 1. Zadanie

Odtwórz **dokładnie tę samą** grę 3D w przeglądarce. Kod w załączniku A jest wzorcem.

1. **Nie pisz gry od nowa na podstawie opisu.** Wypakuj pliki skryptem z rozdziału 2, bajt w bajt.
2. Nie minifikuj, nie formatuj i nie „ulepszaj” kodu, nie zmieniaj wersji bibliotek.
3. Gdy opis i kod mówią co innego, rację ma **kod**.
4. Opis (rozdziały 3–12) służy do zrozumienia gry, sprawdzenia wyniku i późniejszych zmian.
5. Na końcu przejdź listę kontrolną z rozdziału 13 i napisz, czego nie udało się sprawdzić.

Jeśli użytkownik prosi o wersję w innej technologii, zachowaj wszystkie liczby, teksty i zasady z tego pliku.

## 2. Odtworzenie krok po kroku

Potrzebne: Python 3.8+, `npm` i dostęp do rejestru npm. Zapisz ten plik jako `rybobranie-szamotuly.md`,
a poniższy skrypt jako `odtworz.py` obok niego. Uruchom `python3 odtworz.py`.

```python
import hashlib, pathlib, re, subprocess, sys, tarfile, tempfile

md = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'rybobranie-szamotuly.md').read_text(encoding='utf-8')
cel = pathlib.Path('rybobranie-szamotuly')
(cel / 'lib').mkdir(parents=True, exist_ok=True)
bledy = 0

def zapisz(nazwa, dane, suma):
    global bledy
    (cel / nazwa).write_bytes(dane)
    ok = hashlib.sha256(dane).hexdigest() == suma
    bledy += not ok
    print('OK  ' if ok else 'BŁĄD', nazwa)

# 1. Pliki z załącznika A
for nazwa, suma, tresc in re.findall(r'^<!-- PLIK (\S+) (\w{64}) -->\n~~~~~\w*\n(.*?)^~~~~~$', md, re.S | re.M):
    zapisz(nazwa, tresc.encode('utf-8'), suma)

# 2. Biblioteki z npm: paczka, ścieżka w paczce, nazwa docelowa, suma (tabela w załączniku B)
paczki = {}
with tempfile.TemporaryDirectory() as tmp:
    for paczka, zrodlo, nazwa, suma in re.findall(r'^\| `([^`]+)` \| `([^`]+)` \| `([^`]+)` \| `(\w{64})` \|$', md, re.M):
        if paczka not in paczki:
            wynik = subprocess.run(f'npm pack {paczka} --silent', shell=True, cwd=tmp, check=True, capture_output=True, text=True)
            paczki[paczka] = tarfile.open(pathlib.Path(tmp) / wynik.stdout.split()[-1])
        dane = paczki[paczka].extractfile('package/' + zrodlo).read()
        if nazwa == 'peerjs.min.js':   # bez odwołania do mapy źródeł
            dane = b''.join(l for l in dane.splitlines(True) if b'sourceMappingURL' not in l)
        zapisz('lib/' + nazwa, dane, suma)
    for t in paczki.values():
        t.close()

print('Gotowe.' if not bledy else f'Liczba niezgodnych plików: {bledy}')
sys.exit(bool(bledy))
```

Skrypt tworzy folder `rybobranie-szamotuly/` i porównuje sumy SHA-256. Powstaje:

```text
rybobranie-szamotuly/
  index.html          cała gra: HTML, CSS i JavaScript
  lib/
    siec.js           ustawienia gry przez internet
    czcionka.css      deklaracje czcionki Baloo 2
    three.min.js, CopyShader.js, LuminosityHighPassShader.js, Pass.js,
    EffectComposer.js, ShaderPass.js, RenderPass.js, UnrealBloomPass.js
    peerjs.min.js
    baloo-2-*.woff2   6 plików czcionki
    LICENCJA-*.txt    licencje bibliotek, muszą zostać
```

Uruchomienie: `python3 -m http.server 8000 -d rybobranie-szamotuly`, potem http://localhost:8000

Publikacja: pliki statyczne, bez budowania (Vercel z ustawieniem „Other”, Apache, dowolny hosting).
Gra we dwoje poza `localhost` powinna działać przez HTTPS.

## 3. Czym jest gra

- Pingwin na łyżwach robi **3 okrążenia** zaśnieżonego rynku w Szamotułach, łapie ryby i omija przeszkody.
- Widok 3D zza pleców. Język interfejsu: polski. Bez instalacji i bez konta.
- Tryb solo (3 trasy odblokowywane po kolei) i tryb we dwoje przez internet.
- Cała grafika i dźwięki powstają w kodzie. Nie ma plików z obrazami, modelami ani dźwiękiem.

## 4. Technologia

| Element | Wersja | Uwagi |
|---|---|---|
| three.js | **0.147.0** | wersja UMD (`build/three.min.js`) i skrypty z `examples/js`, których nie ma w nowszych wydaniach |
| PeerJS | **1.5.4** | globalne `Peer` |
| Baloo 2 | @fontsource/baloo-2 **6.0.0** | grubości 500, 700, 800; zestawy latin i latin-ext |

- Zwykłe skrypty, bez modułów, bez bundlera. Kolejność ładowania: three.min, CopyShader, LuminosityHighPassShader, Pass, EffectComposer, ShaderPass, RenderPass, UnrealBloomPass, peerjs.min, siec, potem skrypt gry.
- Fizyka ma stały krok **1/120 s**, rysowanie idzie przez `requestAnimationFrame` (najwyżej 0,05 s na klatkę).
- Zapis w `localStorage`, klucz `rybobranie-szamotuly`: `open` (najwyższa odblokowana trasa 0–2), `best` (rekordy ryb), `mute`, `q` (jakość: brak = automatyczna, 0–2). Odczyt i zapis są w `try/catch`.
- `window.claude?.hot` to opcjonalny dodatek innej platformy. Poza nią nic nie robi, można go zostawić.

## 5. Trasa i układ rynku

Układ współrzędnych: +x wschód, −z północ, y w górę. 1 jednostka = 1 metr gry.

- Oś trasy to zaokrąglony prostokąt: połowa szerokości `A=44`, połowa wysokości `BZ=40`, promień narożnika `RR=13`. Długość `LEN` ≈ 313,7.
- Lód sięga `WID=6,5` na każdą stronę od osi. Pingwin może odjechać od osi najwyżej o 5,95.
- Pozycję opisują `s` (metry od startu) i `d` (przesunięcie w bok: minus do środka rynku, plus do kamienic).
- Start jest na środku południowej strony, jazda **przeciwnie do ruchu wskazówek zegara**, najpierw na wschód. Gracz zaczyna w `s=−4`.
- Kierunek: `yaw=0` to południe, rosnący `yaw` to skręt w lewo.

Co gdzie stoi, wzorowane na prawdziwym rynku:

| Miejsce | Zawartość |
|---|---|
| Środek | blok kamienic przecięty uliczkami, od wschodu otwarty plac z choinką i ośmioma straganami |
| Południe | brama „RYNEK SZAMOTUŁY” i linia startu, fontanna, Para Szamotulska |
| Wschód | niebieska kamienica, secesyjna kamienica z wieżyczką na narożniku południowo-wschodnim |
| Północ | słup ogłoszeniowy z zegarem, św. Jan Nepomucen, neobarokowa kamienica |
| Zachód | wczesna moderna z wykuszami, 7 bezlistnych drzew z lampkami |
| Tło | bazylika ze schodkowymi szczytami (północny zachód), Baszta Halszki (północ), dalsze domy |

Poza lodem stoi 18 par latarń, co druga para ma girlandę w poprzek trasy, a na chodnikach stoją pingwiny-mieszkańcy. Układ jest przybliżony, a większość fasad jest umowna.

## 6. Trasy (poziomy)

| Trasa | Pora | Cel ryb | Inni łyżwiarze | Mgła (od–do) | Śnieg |
|---|---|---|---|---|---|
| Popołudnie | zachód słońca | 26 | 1 | 45–230 | lekki |
| Wieczór | granatowe niebo, gwiazdy, świecące okna | 28 | 2 | 35–210 | lekki |
| Śnieżyca | zamieć, bardzo ograniczona widoczność | 28 | 3 | 12–88 | gęsty, z wiatrem |

Kolory nieba, światła, ekspozycja i poświata są w tablicy `LEVELS`.

## 7. Przeszkody

„Od trasy”: 0 = zawsze, 1 = od Wieczoru, 2 = tylko w Śnieżycy.

| s | d | Rodzaj | Od trasy |
|---|---|---|---|
| 15 | 4,7 | zaparkowane auto (`car`) | 0 |
| 26 | 4,7 | zaparkowane auto (`car`) | 0 |
| 35 | −2 | ławka (`bench`) | 0 |
| 45 | 2,6 | donica (`pot`) | 0 |
| 55 | −3,2 | donica (`pot`) | 1 |
| 65 | −4,8 | stragan (`stall`) | 0 |
| 74 | 1,2 | bałwan (`snowman`) | 0 |
| 83 | 4,8 | stragan (`stall`) | 1 |
| 91 | −3,4 | donica (`pot`) | 2 |
| 100 | 0,3 | ławka (`bench`) | 0 |
| 111 | −3,6 | stojak rowerowy (`rack`) | 1 |
| 119 | 3 | donica (`pot`) | 0 |
| 132 | −4,6 | ogródek kawiarni (`cafe`) | 0 |
| 143 | 4,7 | zaparkowane auto (`car`) | 0 |
| 155 | −2,6 | bałwan (`snowman`) | 2 |
| 167 | 1,4 | słup z zegarem (`clock`) | 0 |
| 181 | −2 | św. Jan Nepomucen (`nepomuk`) | 0 |
| 194 | 3,4 | ławka (`bench`) | 1 |
| 205 | −0,8 | donica (`pot`) | 0 |
| 216 | 3,2 | bałwan (`snowman`) | 1 |
| 230 | 4,6 | zaparkowane auto (`car`) | 0 |
| 240 | −2,6 | stojak rowerowy (`rack`) | 0 |
| 251 | 1,6 | ławka (`bench`) | 2 |
| 261 | −2,4 | donica (`pot`) | 0 |
| 271 | −4,6 | zaparkowane auto (`car`) | 2 |
| 287 | −1,6 | zamarznięta fontanna (`fountain`) | 0 |
| 303 | 2,4 | Para Szamotulska (`couple`) | 0 |

| Rodzaj | Promień kolizji | Wysokość | Do przeskoczenia |
|---|---|---|---|
| `car` | 1,15 | 1,9 | nie |
| `bench` | 0,65 | 0,95 | tak |
| `pot` | 0,95 | 1,1 | tak |
| `rack` | 0,7 | 1,05 | tak |
| `snowman` | 0,95 | 2,3 | nie |
| `stall` | 1,55 | 3 | nie |
| `cafe` | 1,6 | 2,8 | nie |
| `clock` | 1,15 | 5 | nie |
| `nepomuk` | 1,05 | 5 | nie |
| `fountain` | 2,05 | 2,6 | nie |
| `couple` | 1,25 | 2,9 | nie |

- Auto, ławka i stojak mają po dwa koła kolizji ustawione wzdłuż przedmiotu (`off` w `KIND`).
- Przeszkoda nie działa, gdy pingwin jest wyżej niż jej wysokość minus 0,12.
- Zderzenie zabiera serce, gdy prędkość w stronę przeszkody przekracza 3,2. Wolniejsze tylko odpycha.
- Śnieżna banda spowalnia i lekko naprowadza na trasę, ale nie zabiera serca.
- Zegar, Nepomucen, fontanna i para mają podpis, który pojawia się raz, gdy gracz jest blisko.

**Inni łyżwiarze:** prędkość 3,2 lub 4,5, na zmianę pod prąd i z prądem. Kołyszą się na boki do 3,6, omijają przeszkody, a w trybie solo także gracza. Zderzenie zabiera serce.

## 8. Ruch pingwina

| Parametr | Wartość |
|---|---|
| Skręt | 2,35 rad/s, w powietrzu 1,5 |
| Prędkość docelowa | 14 przy pełnym odpychaniu |
| Przyspieszanie | zbliżanie do celu 0,95 na sekundę (0,3 przy zwalnianiu do niższego celu) |
| Hamowanie | współczynnik 2,6; po zatrzymaniu cofanie do −2,5 |
| Swobodny ślizg | zanik 0,28 na sekundę |
| Poślizg boczny | zanik 2,6 na sekundę, stąd wrażenie lodu |
| Skok | prędkość 9,6, grawitacja 24 (ok. 1,9 m wysokości i 0,8 s) |
| Tolerancja skoku | 0,15 s przed lądowaniem i 0,12 s po oderwaniu |
| Nietykalność po zderzeniu | 1,8 s, pingwin miga |

Kamera: ok. 7 m za pingwinem (dalej przy większej prędkości) i 3,3 m nad nim, płynnie dogania kierunek jazdy. Kąt widzenia 62°, w pionie 74°.

## 9. Ryby, serca i wynik (solo)

- Na okrążenie: 6 grup po 4 ryby w losowych liniach oraz **1 złota ryba** nad ławką, donicą lub stojakiem, na wysokości 2,1. Złotą łapie się skokiem.
- Zwykła ryba = 1, złota = 5. Każde okrążenie rozkłada nowe ryby, a niezłapane znikają.
- 3 serca. Nowe okrążenie oddaje jedno, jeśli jakiegoś brakuje. Zero serc kończy jazdę.
- Zaliczenie trasy odblokowuje następną. Rekord ryb zapisuje się także bez zaliczenia.
- Gwiazdki po zaliczeniu: 1 za cel, 1 za co najmniej cel + 14 ryb, 1 za jazdę bez zderzenia.
- Jazda pod prąd dłużej niż 1,4 s pokazuje „Zawróć, jedziesz pod prąd”.

## 10. Sterowanie i interfejs

| Działanie | Klawiatura | Telefon |
|---|---|---|
| Skręt | A / D lub ← / → | gałka w bok |
| Odpychanie | W lub ↑ | gałka w górę (w położeniu środkowym lekki napęd 0,55) |
| Hamowanie | S lub ↓ | gałka mocno w dół |
| Skok | Spacja | przycisk „Skok” |
| Pauza | P lub Esc | przycisk pauzy |

- Gra solo pauzuje się sama, gdy okno traci fokus.
- Kolory interfejsu: granat `#1c2350`, koral `#ff5a4e`, żółty `#ffd35c`, krem `#fff8f0`. Czcionka Baloo 2.
- Panel menu: na szerokim ekranie (od 860 px) po lewej, na wąskim u dołu. Za nim widać żywą scenę z pingwinem.
- W grze: licznik ryb, serca, okrążenie, dźwięk, pauza, minimapa po prawej i krótkie komunikaty u góry.
- Elementy dotykowe mają co najmniej 44 px, przyciski mają etykiety, a `prefers-reduced-motion` wyłącza przejścia CSS.

## 11. Grafika i dźwięk

- **Materiały:** PBR (`MeshStandardMaterial`), tekstury i mapy normalnych rysowane na canvasie: tynk, cegła, dachówka ze śniegiem, bruk, drewno, śnieg, lód, wnętrza okien, szyldy, plakaty, tarcza zegara.
- **Kamienice:** funkcja `house()` składa je z brył 3D: witryny, drzwi z wieńcem, szyld, markizy, okna z ramami, gzyms, balkon, wykusz, szczyt, lukarny, kominy, sople. Style: `plain`, `neo`, `sec`, `bar`, `mod`.
- **Lód:** prawdziwe odbicie sceny, renderowane lustrzaną kamerą i mieszane w shaderze zależnie od kąta patrzenia.
- **Niebo:** shader z gradientem, chmurami, słońcem lub księżycem i gwiazdami. Z niego powstaje też mapa otoczenia.
- **Obraz końcowy:** poświata (`UnrealBloomPass`), winieta, ACES, sRGB.
- **Wydajność:** `bake()` skleja bryły w jedną siatkę na materiał i sektor. To konieczne, bez tego gra zwolni.
- **Jakość:** 2 = wszystko, 1 = niższa rozdzielczość, 0 = bez odbić i poświaty. W trybie automatycznym gra sama schodzi niżej, gdy klatki trwają ponad 26 ms.
- **Powtarzalność:** miasto powstaje z generatora o stałym ziarnie (`sd=11`). Zmiana liczby lub kolejności wywołań `R()` zmieni jego wygląd.
- **Pingwin gracza:** granatowy, biały brzuch, pomarańczowy dziób, czerwony szalik w paski, białe łyżwy.
- **Dźwięki:** krótkie tony Web Audio w obiekcie `snd`. Uruchamiają się dopiero po kliknięciu.

## 12. Gra we dwoje przez internet

Przeglądarki łączą się bezpośrednio (WebRTC przez PeerJS). Publiczny serwer PeerJS tylko pomaga się odnaleźć.

**Przebieg:** „Graj we dwoje przez internet” → „Utwórz pokój” → link lub 6-znakowy kod → druga osoba dołącza → gospodarz wybiera trasę i klika „Start” → odliczanie 3, 2, 1.

**Zasady:**
- 3 okrążenia, wspólne ryby, kto pierwszy, ten łapie. Wszystkie trasy są dostępne.
- Zderzenie zabiera 2 ryby zamiast serca. Nikt nie odpada i nie ma pauzy.
- Nowe ryby pojawiają się, gdy pierwsza osoba zaczyna okrążenie.
- Pierwsza osoba na mecie dostaje 5 ryb, druga ma jeszcze 20 s. Wygrywa większa liczba ryb.
- Gospodarz ma czerwony szalik, gość niebieski. Nad drugim pingwinem jest napis „Rywal”.
- Pingwiny odpychają się bez kary. Rewanż uruchamia gospodarz.

**Protokół** (JSON, kanał niezawodny). Identyfikator gospodarza: `rybobranie-szamotuly-1-` + kod. Kod używa znaków `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.

| `t` | Kierunek | Pola | Znaczenie |
|---|---|---|---|
| `hi` | oba | – | podtrzymanie połączenia w poczekalni |
| `start` | G→g | `L`, `seed` | trasa i ziarno układu ryb |
| `s` | oba, 20 razy/s | `p`=[x,y,z,yaw,prędkość,przechył], `a`, `n`, `l`, `k` | stan gracza; `k` (tylko gospodarz) = pozycje łyżwiarzy |
| `claim` | g→G | `w`, `i` | gość zgłasza złapanie ryby `i` z fali `w` |
| `take` | G→g | `w`, `i`, `by` | gospodarz przyznaje rybę (0 = gospodarz, 1 = gość) |
| `lap` | g→G | `l` | gość zaczął okrążenie |
| `wave` | G→g | `w` | nowa fala ryb |
| `fin` | g→G | – | gość na mecie |
| `first` | G→g | `by` | kto był pierwszy |
| `end` | G→g | `h`, `g` | wynik końcowy gospodarza i gościa |
| `full` | G→g | – | pokój zajęty |

(G = gospodarz, g = gość)

- Gospodarz rozstrzyga o rybach, falach, pierwszeństwie i końcu. Układ ryb liczą obie strony z tego samego ziarna: `seed + fala * 7919`.
- Ruch rywala jest wygładzany z opóźnieniem 120 ms. Brak danych przez 12 s oznacza rozłączenie.
- Dane od drugiej strony są sprawdzane i przycinane do dozwolonych zakresów. Nie usuwaj tego.
- Zaproszenie: `index.html#pokoj-KOD`. Jeśli gra działa w ramce na stronie z tego samego adresu, która ma w adresie parametr `gra`, link dostaje `&pokoj=KOD`. Strona z ramką musi wtedy przekazać kod dalej jako `#pokoj-KOD` i nadać ramce `allow="fullscreen; autoplay; clipboard-write; web-share"`.
- **Ograniczenie:** część sieci, zwłaszcza komórkowych i firmowych, blokuje bezpośrednie połączenia. Wtedy potrzebny jest serwer TURN wpisany w `lib/siec.js`. Nie obiecuj, że połączenie zadziała wszędzie.

## 13. Lista kontrolna

Pliki
- [ ] Skrypt wypisał „OK” przy każdym pliku.
- [ ] Konsola przeglądarki nie pokazuje błędów, a gra solo nie pobiera nic z obcych serwerów.

Solo
- [ ] Menu pokazuje pingwina na rynku i trzy trasy, z których za pierwszym razem dostępna jest tylko pierwsza.
- [ ] A skręca w lewo, D w prawo, W napędza, S hamuje, spacja skacze, P pauzuje.
- [ ] Widać kamienice ze wszystkich stron, blok w środku i odbicia w lodzie.
- [ ] Skok nad ławką łapie złotą rybę i nie kończy się zderzeniem.
- [ ] Uderzenie w słup z zegarem zabiera serce i pokazuje „Uwaga na słup z zegarem!”.
- [ ] Po 3 okrążeniach pojawia się wynik, a zaliczenie odblokowuje Wieczór.
- [ ] Na ekranie 390 × 760 działa gałka i przycisk „Skok”, nic nie wychodzi poza ekran.

We dwoje (dwie osobne przeglądarki)
- [ ] Drugi gracz dołącza z linku i z kodu, obaj widzą te same ryby i siebie nawzajem.
- [ ] Rybę złapaną równocześnie dostaje tylko jedna osoba.
- [ ] Wynik u obu graczy się zgadza, rewanż działa.
- [ ] Trzecia osoba widzi „Pokój jest zajęty”, a zamknięcie karty daje „Rywal się rozłączył”.

Wskazówki do testów automatycznych
- W kodzie jest znacznik `/*TEST*/`. W kopii testowej można go zamienić na np. `window.G={P,inp,step,build,draw};`, żeby sterować grą ze skryptu. Nie zostawiaj tego w wersji publicznej.
- W Chromium bez karty graficznej użyj `--use-gl=swiftshader --enable-unsafe-swiftshader`. Gra działa wtedy wolno.
- Do prób bez internetu uruchom lokalny serwer z paczki npm `peer` i wpisz go w testowej kopii `siec.js`.

## 14. Stan znany w chwili zapisu

- Sprawdzono automatycznie tryb solo na wszystkich trasach oraz pełny mecz dwóch przeglądarek na jednym komputerze.
- Nie sprawdzono: płynności na prawdziwym telefonie, meczu między dwiema różnymi sieciami, publicznego serwera PeerJS.

## 15. Mapa kodu w `index.html`

| Szukaj | Co tam jest |
|---|---|
| `const LEVELS`, `const PROPS` | trasy i przeszkody |
| `function at`, `function near` | przeliczanie `s`, `d` na pozycję i z powrotem |
| `TEKSTURY RYSOWANE W KODZIE`, `MATERIAŁY` | wygląd powierzchni |
| `function bake` | sklejanie siatek |
| `function penguin`, `function skate` | postać i animacja jazdy |
| `function house`, `function row` | kamienice |
| `const KIND` | modele i rozmiary przeszkód |
| `function applySky`, `function render3d` | światło, odbicia, obraz końcowy |
| `function step` | fizyka, kolizje, okrążenia |
| `function draw` | kamera i animacje |
| `GRA WE DWOJE PRZEZ INTERNET` | cała sieć |

## Załącznik A: kod źródłowy

Każdy plik zaczyna się znacznikiem `PLIK`. Treść to dokładnie to, co leży między liniami z pięcioma tyldami.

<!-- PLIK index.html e1680164594da7f9882b5577a798df63e10f9ba72f229673e3f531c21013eb66 -->
~~~~~html
<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8">
<title>Rybobranie w Szamotułach</title>
<meta name="claude:search" content="Gra 3D w przeglądarce: pingwin na łyżwach okrąża zimowy rynek w Szamotułach, skręca w lewo i w prawo, łapie ryby i omija słup z zegarem, pomniki, fontannę, ławki, auta i innych łyżwiarzy. Trzy trasy: popołudnie, wieczór i śnieżyca. Można grać samemu albo we dwoje przez internet. Penguin ice skating game, winter market square.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="lib/czcionka.css">
<style>
:root{color-scheme:light;--ink:#1c2350;--coral:#ff5a4e;--sun:#ffd35c;--foam:#fff8f0}
*{box-sizing:border-box;min-width:0}
html,body{height:100%}
body{margin:0;background:#e98f7c;color:var(--ink);font:500 17px/1.4 "Baloo 2","Trebuchet MS",sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none}
canvas#c{position:fixed;inset:0;width:100%;height:100%;display:block}
button{font:inherit;font-weight:700;color:var(--ink);border:0;cursor:pointer;touch-action:manipulation}
button:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
[hidden]{display:none!important}
#hud{position:fixed;inset:12px 14px auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#hud>*{background:var(--foam);border-radius:14px;height:44px;padding:0 14px;display:flex;align-items:center;gap:8px;font-weight:700}
#hud svg{height:22px;display:block}
#fish{font-size:21px}#hud .gap{flex:1;background:none;padding:0}
#toast{position:fixed;top:76px;left:50%;transform:translateX(-50%);background:var(--ink);color:#fff;padding:8px 18px;border-radius:14px;font-weight:700;text-align:center;max-width:90vw;opacity:0;transition:opacity .2s;pointer-events:none}
#toast.on{opacity:1}
#panel,#duo{position:fixed;left:50%;bottom:max(20px,4vh);transform:translateX(-50%);width:min(560px,calc(100vw - 32px));max-height:calc(100% - 40px);overflow:auto;background:var(--foam);border-radius:26px;padding:20px 24px 22px;touch-action:pan-y}
h1{margin:0;font-size:clamp(36px,7vw,50px);line-height:1.05;font-weight:800}
#panel p,#duo p{margin:6px 0 14px}
#levels,.trasy{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}
#levels button,.trasy button{background:#ffe3cf;border-radius:14px;padding:9px 6px;line-height:1.2;min-height:62px;font-size:16px}
#levels button small{display:block;font-size:14px;font-weight:500}
#levels button[aria-pressed=true],.trasy button[aria-pressed=true]{background:var(--sun)}
#levels button:disabled{opacity:.5;cursor:default}
#go,.big{width:100%;background:var(--coral);color:#fff;color:#2a0b10;font-size:21px;min-height:54px;border-radius:16px}
#keys{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:12px;font-size:15px}
#keys b{background:#ffe3cf;border-radius:7px;padding:1px 8px}
#touch{display:none}
.t #touch{display:block}.t .kb{display:none!important}
#stick{position:fixed;left:20px;bottom:24px;width:132px;height:132px;border-radius:50%;background:#1c235073;touch-action:none}
#nub{position:absolute;left:36px;top:36px;width:60px;height:60px;border-radius:50%;background:var(--foam)}
#jump{position:fixed;right:22px;bottom:34px;width:108px;height:108px;border-radius:50%;background:var(--coral);color:#2a0b10;font-size:20px;touch-action:none}
@media(max-width:480px){#lvl{display:none!important}#hud{gap:6px}#hud>*{padding:0 9px}#hearts svg{height:17px}#hearts{gap:4px!important}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
#map{position:fixed;top:66px;right:14px;width:116px;height:92px;background:#fff8f0d9;border-radius:14px;pointer-events:none}
#q{background:none;font-size:15px;font-weight:500;text-decoration:underline;text-underline-offset:3px;min-height:44px;margin-top:4px;padding:0}
@media(min-width:860px){#panel,#duo{left:clamp(24px,4vw,64px);bottom:auto;top:50%;transform:translateY(-50%);width:430px}}
h1{font-size:clamp(27px,5.4vw,38px)!important}
@media(max-width:480px){#hud{flex-wrap:nowrap!important}#hud>*{padding:0 8px!important;flex:none}#hud .gap{flex:1!important;padding:0!important}#fish{font-size:18px}#lap{font-size:15px}#map{width:92px;height:73px}#toast{top:150px}}
#panel .soft,#duo .soft{width:100%;margin-top:10px;background:#ffe3cf;min-height:48px;border-radius:14px;padding:6px 12px}
#duo .big+.soft{margin-top:10px}#duo label{display:block;font-weight:700;margin-bottom:6px}#duo .czeka{font-weight:700}
.wiersz{display:flex;gap:8px;margin-bottom:14px}.wiersz input{flex:1;font:inherit;color:var(--ink);background:#fff;border:2px solid #d9c3b3;border-radius:14px;padding:0 14px;min-height:48px;user-select:text;-webkit-user-select:text}.wiersz input:focus-visible{outline:3px solid var(--ink)}.wiersz input[aria-invalid]{border-color:#c4262e}#kod{text-transform:uppercase}#kod::placeholder{text-transform:none}
.wiersz button{background:var(--sun);border-radius:14px;padding:0 18px;min-height:48px;flex:none}.kod{font-size:44px;line-height:1.1;font-weight:800;letter-spacing:.1em;margin:0 0 12px;user-select:text;-webkit-user-select:text}
</style></head><body>
<canvas id="c" aria-label="Plansza gry"></canvas>
<div id="hud" hidden>
 <div id="fish"><svg viewBox="0 0 34 22"><path d="M2 3l9 6c4-6 14-8 21 2-7 10-17 8-21 2l-9 6c2-5 2-11 0-16z" fill="#ff5a4e"/><circle cx="25" cy="9" r="2" fill="#1c2350"/></svg><span id="fc"></span></div>
 <div id="hearts"></div><div id="lap"></div><i class="gap"></i>
 <button id="mute" aria-label="Wyłącz dźwięk"></button>
 <button id="pause" aria-label="Pauza"><svg viewBox="0 0 20 22" fill="#1c2350"><rect x="2" y="2" width="6" height="18" rx="2"/><rect x="12" y="2" width="6" height="18" rx="2"/></svg></button>
</div>
<canvas id="map" width="232" height="184" hidden aria-hidden="true"></canvas>
<div id="toast" role="status"></div>
<div id="touch" hidden><div id="stick"><div id="nub"></div></div><button id="jump">Skok</button></div>
<div id="panel"><h1 id="ttl">Rybobranie w Szamotułach</h1><p id="msg">Trzy okrążenia rynku na łyżwach. Łap ryby i omijaj wszystko, co stoi na lodzie. Ławki, donice i stojaki da się przeskoczyć.</p>
<div id="levels"></div><button id="go" disabled>Wczytuję…</button><button id="we2" class="soft">Graj we dwoje przez internet</button>
<div id="keys" class="kb"><span><b>A</b> <b>D</b> lub <b>←</b> <b>→</b> skręt</span><span><b>W</b> lub <b>↑</b> odpychanie</span><span><b>S</b> hamowanie</span><span><b>Spacja</b> skok</span></div><button id="q"></button></div>
<div id="duo" hidden></div>
<script src="lib/three.min.js"></script>
<script src="lib/CopyShader.js"></script>
<script src="lib/LuminosityHighPassShader.js"></script>
<script src="lib/Pass.js"></script>
<script src="lib/EffectComposer.js"></script>
<script src="lib/ShaderPass.js"></script>
<script src="lib/RenderPass.js"></script>
<script src="lib/UnrealBloomPass.js"></script>
<script src="lib/peerjs.min.js"></script>
<script src="lib/siec.js"></script>
<script>
{
const $=i=>document.getElementById(i);
// ---------- TRASY ----------
const LEVELS=[
 {name:'Popołudnie',sky:['#4f74b4','#d9a9a0','#ffc48a'],sc:'#ffb46a',sk2:1,cl:.45,st:0,disc:1,dir:[-.72,.3,.6],fogC:'#f0bd98',fog:[45,230],hc:'#cfdcff',gnd:'#b7a9b8',hemi:.35,sun:3.1,sunC:'#ffc48c',lit:.5,halo:.3,pt:0,exp:1,bloom:.28,sk:1,need:26,snow:1},
 {name:'Wieczór',sky:['#0b1638','#27376e','#8a5f86'],sc:'#c9d6ff',sk2:.5,cl:.35,st:1,disc:1.4,dir:[-.5,.55,-.66],fogC:'#4a4672',fog:[35,210],hc:'#7f98e0',gnd:'#4a4a70',hemi:.5,sun:.75,sunC:'#a9c0ff',lit:.95,halo:.85,pt:1.1,exp:1.15,bloom:.55,sk:2,need:28,snow:1},
 {name:'Śnieżyca',sky:['#2c3a5e','#46557e','#7683a8'],sc:'#aab8e0',sk2:.15,cl:1,st:0,disc:0,dir:[-.4,.7,-.5],fogC:'#69769c',fog:[12,88],hc:'#a9b8e6',gnd:'#66708f',hemi:.6,sun:.55,sunC:'#bccaf5',lit:.95,halo:.9,pt:.9,exp:1.05,bloom:.6,sk:3,need:28,snow:3}];
// Co stoi na lodzie: [metry od startu, przesunięcie w bok (- do środka rynku, + do kamienic), rodzaj, od której trasy]
const PROPS=[[15,4.7,'car',0],[26,4.7,'car',0],[35,-2,'bench',0],[45,2.6,'pot',0],[55,-3.2,'pot',1],[65,-4.8,'stall',0],[74,1.2,'snowman',0],[83,4.8,'stall',1],
 [91,-3.4,'pot',2],[100,.3,'bench',0],[111,-3.6,'rack',1],[119,3,'pot',0],[132,-4.6,'cafe',0],[143,4.7,'car',0],[155,-2.6,'snowman',2],[167,1.4,'clock',0],[181,-2,'nepomuk',0],[194,3.4,'bench',1],
 [205,-.8,'pot',0],[216,3.2,'snowman',1],[230,4.6,'car',0],[240,-2.6,'rack',0],[251,1.6,'bench',2],[261,-2.4,'pot',0],[271,-4.6,'car',2],[287,-1.6,'fountain',0],[303,2.4,'couple',0]];
const LAPS=3,WID=6.5,A=44,BZ=40,RR=13;
let save={open:0,best:[],mute:false};
try{Object.assign(save,JSON.parse(localStorage.getItem('rybobranie-szamotuly')||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem('rybobranie-szamotuly',JSON.stringify(save))}catch(e){}};
// ---------- DŹWIĘK ----------
let ac;
const beep=(f,t=.1,type='triangle',to=f,d=0,v=.14)=>{if(save.mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+d;
 o.type=type;o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(to,s+t);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+t);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+t)};
const snd={jump:()=>beep(300,.16,'triangle',620),fish:n=>{beep(620+n%8*50,.08);beep(930+n%8*70,.13,'triangle',undefined,.06)},gold:()=>[660,880,1100,1320].forEach((f,i)=>beep(f,.16,'triangle',f,i*.08)),
 hurt:()=>beep(260,.3,'sawtooth',90,0,.08),stomp:()=>beep(180,.14,'square',420,0,.07),spring:()=>beep(220,.3,'sine',900),win:()=>[523,659,784,1047].forEach((f,i)=>beep(f,.25,'triangle',f,i*.12)),flag:()=>{beep(520,.1);beep(780,.18,'triangle',780,.1)}};


// ---------- LINIA TRASY (przeciwnie do zegara, start na południu) ----------
const LEN=4*(A-RR)+4*(BZ-RR)+2*Math.PI*RR;
function at(s,d=0){s=((s%LEN)+LEN)%LEN;const q=Math.PI/2*RR;let x=0,z=BZ,a=Math.PI/2;
 const line=[[A-RR],[q],[2*(BZ-RR)],[q],[2*(A-RR)],[q],[2*(BZ-RR)],[q],[A-RR]];
 for(const[i,[l]]of line.entries()){const u=Math.min(s,l);if(i%2){const cx=x+Math.cos(a)*RR,cz=z-Math.sin(a)*RR,b=a+u/RR;x=cx-Math.cos(b)*RR;z=cz+Math.sin(b)*RR;a=b}else{x+=Math.sin(a)*u;z+=Math.cos(a)*u}s-=u;if(s<=0)break}
 return{x:x-Math.cos(a)*d,z:z+Math.sin(a)*d,a}}
const SMP=540,SP=Array.from({length:SMP},(_,i)=>at(i/SMP*LEN));
function near(x,z,i0){let b=1e9,k=0;const all=i0==null;for(let j=all?0:-12;j<(all?SMP:13);j++){const i=((all?j:i0+j)+SMP)%SMP,q=(SP[i].x-x)**2+(SP[i].z-z)**2;if(q<b){b=q;k=i}}const p=SP[k],dx=x-p.x,dz=z-p.z;return{i:k,s:k/SMP*LEN+dx*Math.sin(p.a)+dz*Math.cos(p.a),d:-dx*Math.cos(p.a)+dz*Math.sin(p.a),a:p.a}}

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){$('msg').textContent='Ta przeglądarka nie uruchomiła grafiki 3D (WebGL) albo biblioteka się nie wczytała. Odśwież stronę lub spróbuj w innej przeglądarce.';$('go').textContent='Brak grafiki 3D'}
if(renderer){
THREE.ColorManagement.legacyMode=false;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const V3=THREE.Vector3,DS=THREE.DoubleSide,PI=Math.PI,scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.2,520);
const hemi=new THREE.HemisphereLight(0xffffff,0x8896c8,.4),sun=new THREE.DirectionalLight(0xffffff,3),lamp2=new THREE.PointLight(0xffb468,0,22,1.6),tree2=new THREE.PointLight(0xffc27a,0,34,1.6);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:150});sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;
scene.add(hemi,sun,sun.target,lamp2,tree2);scene.fog=new THREE.Fog(0xffffff,45,180);
let sd=11;const R=()=>(sd=sd*16807%2147483647)/2147483647;for(let i=0;i<5;i++)R();
const pick=a=>a[Math.floor(R()*a.length)];
// ---------- TEKSTURY RYSOWANE W KODZIE ----------
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tx=(c,srgb=true,rep=true)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
const speck=(g,w,h,n,a,lo=0,hi=255,s=2)=>{for(let i=0;i<n;i++){const v=lo+R()*(hi-lo)|0;g.fillStyle=`rgba(${v},${v},${v},${a})`;const q=.5+R()*s;g.fillRect(R()*w,R()*h,q,q)}};
const blobs=(g,w,h,n,r0,r1,col)=>{for(let i=0;i<n;i++){const x=R()*w,y=R()*h,r=r0+R()*(r1-r0);for(const ox of[-w,0,w])for(const oy of[-h,0,h]){if(x+ox<-r||x+ox>w+r||y+oy<-r||y+oy>h+r)continue;const k=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);k.addColorStop(0,col);k.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));g.fillStyle=k;g.fillRect(x+ox-r,y+oy-r,2*r,2*r)}}};
function nmap(c,k){const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data;return tx(cv(w,h,g=>{const o=g.createImageData(w,h),H=(x,y)=>s[(((y+h)%h)*w+(x+w)%w)*4]/255;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(H(x-1,y)-H(x+1,y))*k,dy=(H(x,y+1)-H(x,y-1))*k,l=1/Math.hypot(dx,dy,1),i=(y*w+x)*4;o.data[i]=(dx*l*.5+.5)*255;o.data[i+1]=(dy*l*.5+.5)*255;o.data[i+2]=(l*.5+.5)*255;o.data[i+3]=255}g.putImageData(o,0,0)}),false)}
const plC=cv(256,256,(g,w,h)=>{g.fillStyle='#ececec';g.fillRect(0,0,w,h);blobs(g,w,h,40,20,70,'rgba(150,140,130,.10)');blobs(g,w,h,30,10,50,'rgba(255,255,255,.18)');speck(g,w,h,5000,.05)}),plH=cv(256,256,(g,w,h)=>{g.fillStyle='#888';g.fillRect(0,0,w,h);blobs(g,w,h,60,6,26,'rgba(255,255,255,.14)');speck(g,w,h,9000,.16)});
const brick=(col)=>cv(256,256,(g,w,h)=>{g.fillStyle=col?'#cdbfb2':'#444';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=0;x<8;x++){const v=col?.78+R()*.3:.75+R()*.25;g.fillStyle=col?`rgb(${230*v|0},${216*v|0},${208*v|0})`:`rgb(${210*v|0},${210*v|0},${210*v|0})`;g.fillRect(x*32+(y%2)*16+1.5,y*16+1.5,29,13);if(y%2&&x==7)g.fillRect(-16+1.5,y*16+1.5,29,13)}speck(g,w,h,4000,.08)});
const snH=cv(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);blobs(g,w,h,70,10,60,'rgba(255,255,255,.16)');blobs(g,w,h,70,8,44,'rgba(0,0,0,.13)');speck(g,w,h,8000,.1)});
const paveD=[];for(let y=0;y<16;y++)for(let x=0;x<8;x++)paveD.push(R());
const pave=h0=>cv(512,512,(g,w,h)=>{g.fillStyle=h0?'#333':'#3f424c';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=0;x<8;x++){const v=paveD[y*8+x],c=h0?170+v*50:84+v*46;g.fillStyle=`rgb(${c|0},${c+(h0?0:3)|0},${c+(h0?0:11)|0})`;for(const o of[0,-512])g.fillRect(x*64+(y%2)*32+2+o,y*32+2,60,28)}speck(g,w,h,9000,.07)});
const snowOver=(c,n,a)=>{const g=c.getContext('2d');blobs(g,c.width,c.height,n,30,95,`rgba(238,243,253,${a})`);return c};
const sdSave=sd,pvC=snowOver(pave(0),34,.75);sd=sdSave;const pvH=snowOver(pave(1),34,.5);
const wood=cv(256,256,(g,w,h)=>{for(let i=0;i<8;i++){const v=200+R()*50;g.fillStyle=`rgb(${v},${v*.95|0},${v*.9|0})`;g.fillRect(0,i*32,w,32);g.fillStyle='rgba(30,20,10,.65)';g.fillRect(0,i*32,w,2.5);for(let k=0;k<16;k++){g.strokeStyle=`rgba(60,40,20,${.06+R()*.14})`;g.lineWidth=.6+R();const y=i*32+3+R()*27;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(80,y+R()*5-2,170,y+R()*5-2,w,y);g.stroke()}}});
// dachówka: śnieg gęstszy przy kalenicy, przy okapie prześwitują rzędy karpiówki
const tile=nm=>cv(512,512,(g,w,h)=>{g.fillStyle=nm?'#555':'#6e2f22';g.fillRect(0,0,w,h);for(let y=0;y<26;y++)for(let x=-1;x<26;x++){const v=.75+R()*.4,X=x*20+(y%2)*10,Y=h-y*20-10;g.fillStyle=nm?`rgb(${150*v|0},${150*v|0},${150*v|0})`:`rgb(${186*v|0},${82*v|0},${56*v|0})`;g.beginPath();g.moveTo(X,Y-20);g.lineTo(X+19,Y-20);g.lineTo(X+19,Y);g.arc(X+9.5,Y,9.5,0,PI);g.fill()}
 const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,nm?'rgba(235,235,235,1)':'rgba(240,245,254,1)');s.addColorStop(.62,nm?'rgba(235,235,235,1)':'rgba(238,243,253,1)');s.addColorStop(.8,nm?'rgba(235,235,235,.0)':'rgba(238,243,253,.0)');g.fillStyle=s;g.fillRect(0,0,w,h);for(let i=0;i<60;i++){const x=R()*w,y=h*(.6+R()*.36),r=14+R()*42;for(const o of[-w,0,w]){g.fillStyle=nm?'#ebebeb':'#edf2fd';g.beginPath();g.ellipse(x+o,y,r*1.2,r*.55*(1.5-y/h),0,0,7);g.fill()}}});
const sdT=sd,tlC=tile(0);sd=sdT;const tlH=tile(1);
// okna: 8 wnętrz (4 zapalone), dolny rząd to witryny
const inter=em=>cv(1024,512,(g)=>{for(let i=0;i<8;i++){const x=i*128,lit=i%2==0;g.save();g.beginPath();g.rect(x,0,128,256);g.clip();const k=g.createLinearGradient(0,0,0,256);if(lit){k.addColorStop(0,'#ffd58a');k.addColorStop(1,'#c9742c')}else{k.addColorStop(0,em?'#000':'#54658a');k.addColorStop(1,em?'#000':'#1f2940')}g.fillStyle=k;g.fillRect(x,0,128,256);
  if(lit){g.fillStyle='rgba(120,50,20,.55)';if(i==0){g.fillRect(x+70,120,34,136);g.beginPath();g.arc(x+87,106,16,0,7);g.fill()}if(i==2){g.beginPath();g.moveTo(x+64,70);g.lineTo(x+104,256);g.lineTo(x+24,256);g.fill();g.fillStyle='#fff2b8';for(let q=0;q<12;q++)g.fillRect(x+40+R()*48,130+R()*120,4,4)}if(i==4){g.fillRect(x+14,150,100,12);g.fillRect(x+20,90,8,60);g.fillRect(x+34,100,14,50);g.fillRect(x+56,84,9,66)}g.fillStyle='rgba(255,245,215,.8)';g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+46,110,x+8,256);g.lineTo(x,256);g.moveTo(x+128,0);g.quadraticCurveTo(x+82,110,x+120,256);g.lineTo(x+128,256);g.fill()}
  else if(!em){g.fillStyle='rgba(230,235,250,.33)';g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+40,120,x+12,256);g.lineTo(x,256);g.moveTo(x+128,0);g.quadraticCurveTo(x+88,120,x+116,256);g.lineTo(x+128,256);g.fill();g.fillStyle='rgba(255,255,255,.10)';g.beginPath();g.moveTo(x+20,0);g.lineTo(x+70,0);g.lineTo(x+20,256);g.lineTo(x-30,256);g.fill()}g.restore()}
 for(let i=0;i<4;i++){const x=i*256;g.save();g.beginPath();g.rect(x,256,256,256);g.clip();const k=g.createLinearGradient(0,256,0,512);k.addColorStop(0,'#fff0c4');k.addColorStop(1,'#d98a3c');g.fillStyle=k;g.fillRect(x,256,256,256);g.fillStyle='#7a4322';for(const y of[348,424])g.fillRect(x+10,y,236,7);
  for(let n=0;n<16;n++){const X=x+16+(n%8)*29,Y=n<8?348:424;g.fillStyle=[['#a65a2a','#d9a05b','#8c4a20'],['#d2333f','#2f6bb5','#f6e3c0'],['#e2557a','#f3c43c','#2c8258'],['#f3f0ea','#7db0d9','#c94f4f']][i][n%3];if(i==0){g.beginPath();g.ellipse(X+11,Y-9,13,9,0,0,7);g.fill()}else if(i==2){g.fillStyle='#2c8258';g.fillRect(X+9,Y-26,3,26);g.fillStyle=['#e2557a','#f3c43c','#fff'][n%3];g.beginPath();g.arc(X+10,Y-32,9,0,7);g.fill()}else g.fillRect(X,Y-14-R()*30,20,46)}g.fillStyle='#5b3018';g.fillRect(x,470,256,42);g.fillStyle='rgba(255,255,240,.9)';for(const q of[50,128,206]){g.beginPath();g.arc(x+q,276,9,0,7);g.fill()}g.restore()}});
const sdI=sd,inC=inter(0);sd=sdI;const inE=inter(1);
const SIGNS=['PIEKARNIA','KAWIARNIA','KWIATY','APTEKA','KSIĘGARNIA','CUKIERNIA','OPTYK','RYBY','ZEGARMISTRZ','LODY','GALANTERIA','HERBATY'];
const sgC=cv(1024,768,(g,w)=>SIGNS.forEach((t,i)=>{const y=i*64;g.fillStyle=['#1f2a4d','#5a1f26','#1f4a38','#3a2a20'][i%4];g.fillRect(0,y,w,64);g.strokeStyle='#d8b36a';g.lineWidth=3;g.strokeRect(8,y+7,w-16,50);g.fillStyle='#f4dfae';g.font='700 38px Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='middle';if('letterSpacing'in g)g.letterSpacing='10px';g.fillText(t,w/2,y+34)}));
const soft=(c0,p=.5)=>tx(cv(128,128,g=>{const k=g.createRadialGradient(64,64,0,64,64,64);k.addColorStop(0,`rgba(${c0},1)`);k.addColorStop(p*.5,`rgba(${c0},.45)`);k.addColorStop(1,`rgba(${c0},0)`);g.fillStyle=k;g.fillRect(0,0,128,128)}),true,false);
// ---------- MATERIAŁY ----------
const std=o=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,...o}),NS=v=>new THREE.Vector2(v,v);
const PL=std({map:tx(plC),normalMap:nmap(plH,1.6),normalScale:NS(.6),roughness:.92}),BR=std({map:tx(brick(1)),normalMap:nmap(brick(0),2.2),roughness:.9}),SN=std({normalMap:nmap(snH,3),normalScale:NS(.8),roughness:.78}),WD=std({map:tx(wood),normalMap:nmap(wood,1.4),roughness:.78}),
 MT=std({}),GO=std({roughness:.28}),ME=std({metalness:.62,roughness:.4}),RF=std({map:tx(tlC),normalMap:nmap(tlH,2.4),roughness:.85,side:DS}),PV=std({map:tx(pvC),normalMap:nmap(pvH,2),roughness:.72}),
 GL=std({map:tx(inC,true,false),emissive:0xffd6a0,emissiveMap:tx(inE,true,false),emissiveIntensity:1,roughness:.12,metalness:.25}),SG=std({map:tx(sgC,true,false),roughness:.5}),
 IC=std({roughness:.08,transparent:true,opacity:.72}),GW=new THREE.MeshBasicMaterial({vertexColors:true}),FU=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.62,sheen:.7,sheenRoughness:.5,sheenColor:0x9aa6cc}),KN=std({normalMap:nmap(cv(64,64,(g)=>{g.fillStyle='#555';g.fillRect(0,0,64,64);g.strokeStyle='#eee';g.lineWidth=5;for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.beginPath();g.moveTo(i*16+1,j*16+2);g.lineTo(i*16+8,j*16+12);g.lineTo(i*16+15,j*16+2);g.stroke()}}),2),roughness:.95});
WD.color.setRGB(1.35,1.4,1.45);for(const[m,s]of[[PL,.33],[BR,.5],[SN,.3],[WD,.6],[PV,.16],[KN,5]])m.userData.box=s;
GW.userData.hdr=1.9;
const cc=new Map(),col=c=>{if(!cc.has(c))cc.set(c,new THREE.Color(c));return cc.get(c)};
const SNW='#e9effb',IRON='#23283a',CONC='#8f8f95',STONE='#a8a49c',BRZ='#a87a48';
// ---------- BRYŁY ----------
const box=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(1,1,1,18),cyl6=new THREE.CylinderGeometry(1,1,1,7),cone=new THREE.ConeGeometry(1,1,18),con5=new THREE.ConeGeometry(1,1,5),sph=new THREE.SphereGeometry(1,20,14),sph6=new THREE.SphereGeometry(1,9,7),pln=new THREE.PlaneGeometry(1,1);
const torus=(r,t,a=2*PI,s=28)=>new THREE.TorusGeometry(r,t,8,s,a);
const lathe=(pts,seg=28,amp=0,n=9,q=4)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new V3(p[0],p[1],0))).getPoints(pts.length*q).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y)),g=new THREE.LatheGeometry(c,seg);if(amp){const P=g.attributes.position;for(let i=0;i<P.count;i++){const a=Math.atan2(P.getX(i),P.getZ(i)),k=1+amp*Math.sin(a*n)*(1-P.getY(i)/pts[pts.length-1][1]*.6);P.setX(i,P.getX(i)*k);P.setZ(i,P.getZ(i)*k)}g.computeVertexNormals()}return g};
const paint=(g,f)=>{const P=g.attributes.position,a=new Float32Array(P.count*3),c=new THREE.Color();for(let i=0;i<P.count;i++){f(c,P.getX(i),P.getY(i),P.getZ(i));a.set([c.r,c.g,c.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const ico=new THREE.IcosahedronGeometry(1,0);ico.computeVertexNormals();
const B=(p,g,m,c,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(m==GW&&g==sph6?ico:g,m);o.userData.c=col(c);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);p.add(o);return o};
const bar=(p,m,c,a,b,r,r2=r)=>{const A=new V3(...a),D=new V3(...b),o=B(p,r2==r?cyl6:new THREE.CylinderGeometry(r2/r,1,1,6),m,c,0,0,0,r,A.distanceTo(D),r);o.position.copy(A).lerp(D,.5);o.quaternion.setFromUnitVectors(new V3(0,1,0),D.sub(A).normalize());return o};
// Skleja bryły w jedną siatkę na materiał, żeby gra działała płynnie
function bake(src,shadow=true){src.updateMatrixWorld(true);const inv=src.matrixWorld.clone().invert(),by=new Map(),out=new THREE.Group(),n3=new THREE.Matrix3(),mx=new THREE.Matrix4(),v=new V3(),n=new V3();
 src.traverse(o=>{if(o.isMesh){const l=by.get(o.material)||[];l.push(o);by.set(o.material,l)}});
 by.forEach((list,m)=>{let N=0;for(const o of list)N+=o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count;
  const P=new Float32Array(N*3),Q=new Float32Array(N*3),U=new Float32Array(N*2),C=new Float32Array(N*3);let k=0;const h=m.userData.hdr||1;
  for(const o of list){const g=o.geometry,a=g.attributes,ix=g.index,cnt=ix?ix.count:a.position.count;mx.multiplyMatrices(inv,o.matrixWorld);n3.getNormalMatrix(mx);const s=o.scale,bs=m.userData.box,c=o.userData.c,flip=mx.determinant()<0,keep=o.userData.keep,off=o.userData.uv;
   for(let j=0;j<cnt;j++){const jj=flip?j-j%3+2-j%3:j,i=ix?ix.getX(jj):jj,x=a.position.getX(i),y=a.position.getY(i),z=a.position.getZ(i),nx=a.normal.getX(i),ny=a.normal.getY(i),nz=a.normal.getZ(i);v.set(x,y,z).applyMatrix4(mx);n.set(nx,ny,nz).applyMatrix3(n3).normalize();P[k*3]=v.x;P[k*3+1]=v.y;P[k*3+2]=v.z;Q[k*3]=n.x;Q[k*3+1]=n.y;Q[k*3+2]=n.z;
    if(bs&&!keep){const X=Math.abs(nx),Y=Math.abs(ny),Z=Math.abs(nz);U[k*2]=(X>Y&&X>Z?z*s.z:x*s.x)*bs;U[k*2+1]=(Y>=X&&Y>=Z?z*s.z:y*s.y)*bs}else if(a.uv){const u=a.uv.getX(i),w=a.uv.getY(i);U[k*2]=off?off[0]+u*off[2]:u;U[k*2+1]=off?off[1]+w*off[3]:w}
    const q=a.color;C[k*3]=(q?q.getX(i):1)*(c?c.r*(keep?1:h):1);C[k*3+1]=(q?q.getY(i):1)*(c?c.g*(keep?1:h):1);C[k*3+2]=(q?q.getZ(i):1)*(c?c.b*(keep?1:h):1);k++}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('color',new THREE.BufferAttribute(C,3));const o=new THREE.Mesh(g,m);o.userData.keep=true;o.castShadow=shadow&&m!=GW&&m!=IC;o.receiveShadow=m!=GW;out.add(o)});return out}
// ---------- NIEBO ----------
const skyU={a:{value:new THREE.Color()},b:{value:new THREE.Color()},m:{value:new THREE.Color()},s:{value:new V3(0,.2,1)},sc:{value:new THREE.Color()},cl:{value:.5},st:{value:0},disc:{value:1}};
const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false,uniforms:skyU,vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 a,b,m,s,sc;uniform float cl,st,disc;varying vec3 v;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(b,m,smoothstep(0.,.22,y));c=mix(c,a,smoothstep(.15,.75,y));float k=max(dot(d,s),0.);c+=sc*(pow(k,6.)*.25+pow(k,60.)*.6);
 vec2 q=d.xz/(y+.22)*1.5;float f=n(q)*.5+n(q*2.1+3.)*.27+n(q*4.3+7.)*.15+n(q*8.7)*.08;float g=smoothstep(.62-cl*.4,.95-cl*.25,f)*smoothstep(.0,.12,y);vec3 cc=mix(m*1.05,b+sc*.35*pow(k,3.),.55);c=mix(c,cc,g*.75);
 vec2 e=vec2(atan(d.x,d.z)*60.,d.y*90.);float t=step(.985,h(floor(e)))*smoothstep(.5,.05,length(fract(e)-.5));c+=st*t*(1.-g)*smoothstep(.1,.4,y)*vec3(.9,.95,1.2);c+=sc*disc*smoothstep(.9988,.9993,k)*(1.-g*.8)*3.;gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(380,32,20),skyM);sky.frustumCulled=false;scene.add(sky);
const pm=new THREE.PMREMGenerator(renderer),envs=[],envS=new THREE.Scene();
const envFor=i=>{if(!envs[i]){const e=new THREE.Mesh(new THREE.SphereGeometry(50,32,20),skyM);envS.add(e);const f=new THREE.Mesh(new THREE.CircleGeometry(49,24).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(LEVELS[i].gnd)}));f.position.y=-3;envS.add(f);envs[i]=pm.fromScene(envS,.02,.1,100).texture;envS.remove(e,f)}return envs[i]};
// ---------- PADAJĄCY ŚNIEG ----------
const snowN=1500,snowG=new THREE.BufferGeometry(),sp=new Float32Array(snowN*3);for(let i=0;i<sp.length;i++)sp[i]=Math.random()*40;
snowG.setAttribute('position',new THREE.BufferAttribute(sp,3));const snow=new THREE.Points(snowG,new THREE.PointsMaterial({map:soft('255,255,255',.9),size:.17,transparent:true,opacity:.85,depthWrite:false}));snow.frustumCulled=false;scene.add(snow);
// ---------- PINGWINY ----------
const mix=(c,a,b,t)=>c.copy(col(a)).lerp(col(b),t),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const BODY=[[0,.1],[.3,.11],[.47,.28],[.545,.55],[.52,.82],[.43,1.06],[.375,1.2],[.405,1.4],[.4,1.58],[.29,1.78],[.12,1.87],[0,1.885]];
const pBody=hi=>{const g=lathe(BODY,hi?72:30,0,9,hi?5:2);return paint(g,(c,x,y,z)=>{const a=Math.abs(Math.atan2(x,z)),e=hi?.07:.14;mix(c,'#23283f','#434c70',ss(.2,1.8,y)*.5);let w=1-ss(-e,e,a-1.05*Math.sqrt(Math.max(0,1-((y-.58)/.56)**2)));if(y>1.2){const f=Math.hypot((a-.4)*.95,(y-1.5)*1.75);w=1-ss(.36-e,.36+e*.5,f)}const base=c.clone();mix(c,'#f3f1ee','#dfe6f7',ss(.9,.1,y)*.6);c.lerp(base,1-w);const k=1-ss(.1,.24,Math.hypot((a-.98)*.45,y-1.3));if(y<1.42)c.lerp(col('#ff9d3a'),k*.75)})};
const pHi=pBody(true),pLo=pBody(false);
function penguin(scarf,hat,hi){const g=new THREE.Group(),b=new THREE.Group();g.add(b);b.position.y=.12;const s=new THREE.Group();B(s,hi?pHi:pLo,FU,'#fff',0,0,0,1,1,.94);
 for(const q of[-1,1]){B(s,sph,GO,'#0d1020',q*.148,1.535,.342,.066,.088,.04,0,q*.35);B(s,sph6,GW,'#ffffff',q*.148+.022,1.572,.379,.013);B(s,sph6,GW,'#8896b8',q*.148-.018,1.508,.38,.008)}
 B(s,cone,GO,'#ff9a26',0,1.415,.47,.115,.3,.07,PI/2+.08);B(s,cone,GO,'#e0761a',0,1.375,.44,.09,.22,.045,PI/2-.02);
 const sw=new THREE.TorusGeometry(.375,.098,12,48);paint(sw,(c,x,y)=>{const a=Math.atan2(y,x);c.copy(col(scarf)).lerp(col('#fff4e6'),Math.sin(a*7)>.55?.92:0)});B(s,sw,KN,'#fff',0,1.17,0,1,1.02,1.15,PI/2);B(s,sph,KN,scarf,.2,1.13,-.36,.12,.1,.1);
 if(hat){B(s,new THREE.SphereGeometry(1,22,10,0,2*PI,0,1.4),KN,hat,0,1.6,-.03,.43,.44,.43);B(s,torus(.405,.075),KN,'#fff4e6',0,1.66,-.03,1,1,1,PI/2);B(s,sph,KN,'#fff4e6',0,2.09,-.03,.125)}
 b.add(bake(s));const tl=new THREE.Group(),ts=new THREE.Group();for(let i=0;i<7;i++)B(ts,box,KN,i%3==2?'#fff4e6':scarf,0,-i*.085,0,.19,.088,.05);for(let i=-2;i<3;i++)B(ts,box,KN,scarf,i*.04,-.64,0,.018,.11,.02);tl.add(bake(ts));tl.position.set(.2,1.1,-.45);b.add(tl);
 const wg=paint(new THREE.SphereGeometry(1,18,14),(c,x,y)=>mix(c,'#23283f','#4a5478',ss(0,1,y)*.4));{const P=wg.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i);P.setZ(i,P.getZ(i)*(.75+.35*Math.sin((y+1)*1.4)));P.setX(i,P.getX(i)+y*y*.25)}}
 const wings=[-1,1].map(q=>{const w=new THREE.Group(),o=new THREE.Group();B(o,wg,FU,'#fff',q*.045,-.33,0,q*.085,.4,.2);w.add(bake(o));w.position.set(q*.47,1.05,0);b.add(w);return w});
 const feet=[-1,1].map(q=>{const f=new THREE.Group(),o=new THREE.Group();B(o,sph,GO,'#f2efe9',0,.235,.08,.145,.115,.26);B(o,cyl,GO,'#f2efe9',0,.33,-.06,.13,.2,.14);B(o,torus(.128,.035),KN,scarf,0,.43,-.06,1,1,1,PI/2);for(let i=0;i<3;i++)B(o,box,MT,scarf,0,.345-i*.03,.085+i*.055,.12,.014,.02,-.5);B(o,box,MT,'#5a3a2a',0,.135,.05,.13,.035,.42);for(const z of[-.1,.2])B(o,box,ME,'#c9d2e2',0,.09,z,.03,.08,.06);B(o,box,ME,'#e4eaf4',0,.035,.05,.02,.06,.62);B(o,torus(.07,.012,PI*.6,8),ME,'#e4eaf4',0,.075,.36,1,1,1,0,-PI/2,-PI/2);f.add(bake(o));f.position.x=q*.2;g.add(f);return f});
 return{g,b,wings,feet,tail:tl,w:Math.random()*6}}
function skate(o,dt,time,v,lean,air){o.w+=dt*(2.2+v*.28)*(v>.5?1:0);const k=Math.min(1,v/6)*(air?0:1),q=Math.sin(o.w);
 o.b.rotation.set(.05+v*.016,q*.1*k,lean+q*.13*k);o.b.position.x=-q*.1*k;o.b.position.y=.12+Math.abs(Math.cos(o.w))*.03*k+(v<.5?Math.sin(time*2.2+o.w)*.012:0);
 o.feet.forEach((f,i)=>{const s=i?1:-1,p=Math.max(0,q*s);f.position.x=s*(.18+p*.09*k);f.position.z=-p*.22*k+(air?(i?.22:-.18):0);f.position.y=p*.05*k+(air?.14:0);f.rotation.set(p*.25*k,s*.3*p*k,0)});
 const fl=air?1.5:.35+k*.45;o.wings.forEach((g,i)=>{const s=i?1:-1;g.rotation.z+=(s*(fl+q*s*.3*k)-g.rotation.z)*.3;g.rotation.x+=(q*s*.35*k-g.rotation.x)*.3});o.tail.rotation.x=.12+v*.09+Math.sin(time*9)*.07*Math.min(1,.3+v/6);o.tail.rotation.z=Math.sin(time*6)*.08}
const pA=penguin('#e2453c',null,true),pB=penguin('#2f6bb5',null,true);let me=pA;scene.add(pA.g,pB.g);pB.g.visible=false;
const makeFish=gold=>{const g=new THREE.Group(),b=new THREE.SphereGeometry(1,30,20),P=b.attributes.position,m=gold?ME:GO;for(let i=0;i<P.count;i++){const z=P.getZ(i),k=z<0?1+z*.62:1-z*z*.12;P.setX(i,P.getX(i)*k);P.setY(i,P.getY(i)*k)}b.computeVertexNormals();
 paint(b,(c,x,y,z)=>{if(gold)return mix(c,'#ffb300','#ffe9a0',ss(-.6,.9,y));mix(c,'#ffd9b0','#ff5a30',ss(-.75,-.05,y));c.lerp(col('#c92d1e'),ss(.35,.95,y)*.7);c.lerp(col('#fff3e4'),(1-ss(.05,.1,Math.abs(z-.42)))*.9+(1-ss(.04,.09,Math.abs(z+.25)))*.85)});B(g,b,m,'#fff',0,0,0,.17,.29,.5);
 const fin=(pts,x,y,z,s,ry,rz=0)=>{const h=new THREE.Shape();h.moveTo(0,0);pts.forEach(p=>h.quadraticCurveTo(...p));B(g,new THREE.ExtrudeGeometry(h,{depth:.03,bevelEnabled:true,bevelSize:.015,bevelThickness:.012,bevelSegments:2,curveSegments:8}),m,gold?'#ffc933':'#ff8a2e',x,y,z,s,s,s,0,ry,rz)};
 fin([[.35,.1,.52,.42],[.4,.2,.36,0],[.4,-.2,.52,-.42],[.35,-.1,0,0]],.015,0,-.42,1,PI/2);fin([[.06,.32,.4,.26],[.36,.1,.42,0],[.2,.05,0,0]],.015,.24,.2,.9,PI/2);fin([[.05,-.2,.24,-.2],[.2,-.06,.2,0],[.1,.02,0,0]],.015,-.24,.12,.9,PI/2);for(const s of[-1,1]){fin([[.12,.1,.26,.02],[.2,-.12,.02,-.1],[0,-.05,0,0]],s*.15,-.02,.14,.9,s>0?PI/2-.7:PI/2+.7);B(g,sph,GO,'#ffffff',s*.125,.06,.31,.055,.08,.08);B(g,sph,GO,'#0d1020',s*.158,.06,.325,.032,.05,.05);B(g,sph6,GW,'#fff',s*.187,.085,.345,.011)}
 const o=new THREE.Group();o.add(g);if(gold)g.scale.setScalar(1.5);return o};
const fishA=bake(makeFish(false)),fishB=bake(makeFish(true));
// ---------- KAMIENICE ----------
const slope=(p,w,l,x,y,z,rx,m=RF)=>{const o=B(p,pln,m,'#fff',x,y,z,w,l,1,rx);o.userData.uv=[R(),0,w/9,1];return o};
const glass=(p,x,y,z,w,h,shop,lit)=>{const o=B(p,pln,GL,'#fff',x,y,z,w,h,1),i=shop?Math.floor(R()*4):(R()<(lit??.5)?0:1)+2*Math.floor(R()*4);o.userData.uv=shop?[i*.25+.004,.004,.242,.49]:[i*.125+.003,.504,.119,.492];return o};
const WIN={};
function winFrame(st,w,h,trim){const k=[st,w.toFixed(1),h.toFixed(1),trim].join();if(WIN[k])return WIN[k];const g=new THREE.Group(),t=.13,D=.17;
 for(const q of[-1,1])B(g,box,PL,trim,q*(w/2+t/2),0,D/2,t,h+.06,D);B(g,box,PL,trim,0,h/2+t/2,D/2,w+2*t,t,D);B(g,box,PL,trim,0,-h/2-.07,.14,w+.42,.12,.32);B(g,box,SN,SNW,0,-h/2+.02,.16,w+.36,.07,.27);
 B(g,box,MT,'#f4efe4',0,0,.055,.055,h,.05);B(g,box,MT,'#f4efe4',0,h*.17,.055,w,.055,.05);for(const q of[-1,1]){B(g,box,MT,'#f4efe4',q*(w/2-.03),0,.05,.06,h,.05);B(g,box,MT,'#f4efe4',0,q*(h/2-.03),.05,w,.06,.05)}
 if(st=='neo'){B(g,box,PL,trim,0,h/2+.36,.12,w+.3,.22,.18);B(g,box,PL,trim,0,h/2+.52,.17,w+.6,.09,.36);const s=new THREE.Shape();s.moveTo(-w/2-.3,0);s.lineTo(w/2+.3,0);s.lineTo(0,.42);B(g,new THREE.ExtrudeGeometry(s,{depth:.22,bevelEnabled:false}),PL,trim,0,h/2+.56,0);for(const q of[-1,1])B(g,box,SN,SNW,q*(w/4+.15),h/2+.81,.13,w/2+.36,.06,.3,0,0,-q*.72*Math.atan(.42/(w/2+.3))*1.38);for(const q of[-1,1])B(g,box,PL,trim,q*(w/2+.12),h/2+.38,.2,.12,.26,.2)}
 if(st=='sec'){B(g,torus(w/2+.07,.09,PI,20),PL,trim,0,h/2+.02,.1);B(g,new THREE.CircleGeometry(w/2,18,0,PI),MT,'#3f7a6a',0,h/2+.06,.06);for(let i=0;i<5;i++){const a=(i+.5)/5*PI;B(g,sph6,GO,'#e4b84e',Math.cos(a)*w*.3,h/2+.08+Math.sin(a)*w*.3,.08,.05)}B(g,sph,PL,trim,0,h/2+w/2+.12,.14,.15,.2,.13)}
 if(st=='bar'){B(g,torus(w*.62,.09,PI*.62,16),PL,trim,0,h/2-.14,.16,1,1,1,0,0,PI*.19);B(g,sph,PL,trim,0,h/2+.42,.16,.16,.19,.12);B(g,box,PL,trim,0,h/2+.2,.14,w+.44,.1,.26)}
 if(st=='plain')B(g,box,PL,trim,0,h/2+.24,.13,w+.4,.09,.28);
 return WIN[k]=bake(g)}
const win=(p,st,x,y,w,h,trim,lit,z=0)=>{glass(p,x,y,z+.03,w,h,false,lit);const f=winFrame(st,w,h,trim);f.children.forEach(m=>{const o=new THREE.Mesh(m.geometry,m.material);o.userData.keep=true;o.position.set(x,y,z);p.add(o)})};
const icicles=(p,x0,x1,y,z,n)=>{for(let i=0;i<n;i++){const l=.12+R()*R()*.6;B(p,con5,IC,'#d5ecff',x0+R()*(x1-x0),y-l/2,z,.028+l*.03,l,.028+l*.03,PI)}};
const wreath=(p,x,y,z,s=.4)=>{B(p,torus(s,.11*s/.4),MT,'#1f5a3c',x,y,z);for(let i=0;i<7;i++)B(p,sph6,GW,i%2?'#ff5a48':'#ffd27a',x+Math.cos(i*.9)*s,y+Math.sin(i*.9)*s,z+.1,.038);B(p,box,MT,'#c4262e',x,y-s,z+.08,.22,.12,.06)};
let shopN=0;
function house(p,x,w,o){const g=new THREE.Group();g.position.x=x;p.add(g);const{st,c}=o,tr=o.tr||'#efe6d4',fl=o.fl||2,G=3.7,F=3.15,H=G+fl*F+.35,D=9,n=o.n||(w>9.4?4:3),r=o.rh||(st=='mod'?2.4:3.7);
 B(g,box,o.brick?BR:PL,c,0,H/2,-D/2,w,H,D);B(g,box,MT,'#6b6660',0,.3,.05,w,.6,.14);
 // parter: witryny i drzwi
 const rust=st=='neo'||st=='bar';if(rust)for(let i=1;i<7;i++)B(g,box,PL,c,0,.55+i*.45,.03,w-.02,.36,.08);
 const sw=w*.31,sx=w*.29;for(const q of[-1,1]){const X=q*sx;glass(g,X,1.85,.09,sw,2.05,true);for(const e of[-1,1])B(g,box,WD,o.wood||'#5b3a28',X+e*sw/2,1.85,.13,.13,2.25,.16);B(g,box,WD,o.wood||'#5b3a28',X,2.93,.13,sw+.13,.14,.16);B(g,box,WD,o.wood||'#5b3a28',X,.62,.13,sw+.13,.46,.2);B(g,box,MT,'#2c2422',X,1.85,.11,.05,2.05,.05);B(g,box,SN,SNW,X,.88,.2,sw+.1,.06,.16)}
 const dw=w*.15;B(g,box,WD,o.door||'#43281c',0,1.25,.08,dw,2.4,.12);glass(g,0,2.72,.1,dw,.45,false,1);for(const y of[.85,1.75])for(const q of[-1,1])B(g,box,WD,'#6b4430',q*dw*.23,y,.15,dw*.34,.62,.04);B(g,sph6,ME,'#e0b050',dw*.38,1.2,.2,.05);B(g,box,PV,'#aaa',0,.1,.35,dw+.6,.2,.7);wreath(g,0,1.95,.2,.3);
 const id=shopN++%12,sg=B(g,box,SG,'#fff',0,3.32,.16,w*.86,.5,.1);sg.userData.uv=[0,1-(id+1)/12,1,1/12];
 if(o.awn){for(let i=0;i<10;i++)for(const q of[-1,1])B(g,box,MT,i%2?'#f3ead9':o.awn,q*sx+(i-4.5)*sw/9.4,2.92,.62,sw/9.4,.04,1.15,.42);for(const q of[-1,1])B(g,box,SN,SNW,q*sx,3.02,.52,sw+.12,.1,.85,.42)}
 for(const q of[-1,1])if(R()<.7){B(g,box,MT,IRON,q*(w/2-.38),2.9,.3,.05,.05,.5);B(g,box,GW,'#ffb85c',q*(w/2-.38),2.66,.5,.17,.26,.17);B(g,con5,MT,IRON,q*(w/2-.38),2.87,.5,.18,.16,.18)}
 B(g,box,PL,tr,0,G,.14,w+.04,.2,.34);B(g,box,SN,SNW,0,G+.12,.16,w,.06,.32);
 // piętra
 const wf={neo:st,sec:st,bar:st}[st]||'plain',ww=st=='mod'?1.35:1.05;for(let f=0;f<fl;f++){const y=G+F*f+1.62,h=(f?1.65:1.9)-(st=='sec'?.15:0);for(let i=0;i<n;i++){const X=(i-(n-1)/2)*(w-1.1)/n;if(o.bay&&f<2&&Math.abs(X)<1.2)continue;win(g,f&&wf=='neo'?'plain':wf,X,y,ww,h,tr,o.lit)}if(f)B(g,box,PL,tr,0,G+F*f+.1,.08,w,.12,.2)}
 if(o.bay){B(g,box,PL,c,0,G+F+.1,.45,2.6,F*2-.3,.95);B(g,box,PL,tr,0,G+.28,.5,2.9,.22,1.15);B(g,con5,PL,tr,0,G-.12,.25,1.1,.8,.5,PI);B(g,box,PL,tr,0,G+F*2,.5,2.9,.2,1.15);B(g,box,SN,SNW,0,G+F*2+.18,.5,2.8,.2,1.1);for(let f=0;f<2;f++)win(g,'plain',0,G+F*f+1.65,1.5,1.7,tr,.8,.93)}
 if(o.balc){const y=G+F+.42;B(g,box,PV,'#aaa',0,y-.1,.62,2.6,.15,1.1);for(let i=0;i<15;i++)B(g,box,ME,IRON,-1.25+i*2.5/14,y+.42,1.12,.035,.85,.035);for(const q of[-1,1])for(let i=0;i<5;i++)B(g,box,ME,IRON,q*1.25,y+.42,.2+i*.23,.035,.85,.035);B(g,box,ME,IRON,0,y+.86,1.12,2.56,.05,.06);B(g,box,SN,SNW,0,y+.92,1.12,2.5,.07,.1);for(let i=0;i<8;i++)B(g,sph6,GW,['#ffd27a','#ff6a50','#8fd0ff'][i%3],-1.2+i*.34,y+.72-Math.sin(i*1.4)*.08,1.18,.045)}
 if(rust||st=='sec')for(const q of[-1,1]){B(g,box,PL,tr,q*(w/2-.22),G+(H-G)/2,.09,.4,H-G,.18);B(g,box,PL,tr,q*(w/2-.22),H-.45,.14,.56,.3,.28)}
 // gzyms
 B(g,box,PL,tr,0,H-.3,.12,w,.34,.24);B(g,box,PL,tr,0,H-.02,.26,w+.06,.2,.6);B(g,box,PL,tr,0,H+.13,.36,w+.1,.12,.82);if(st!='mod')for(let i=0;i<w*2.2;i++)B(g,box,PL,tr,-w/2+.25+i/2.2,H-.19,.3,.17,.16,.26);
 B(g,cyl,SN,SNW,0,H+.27,.55,.15,w+.02,.24,0,0,PI/2);icicles(g,-w/2+.2,w/2-.2,H+.1,.74,Math.round(w*2.4));B(g,cyl6,ME,'#6b7078',w/2-.08,H/2,.18,.055,H,.055);
 // dach
 const e=.75,d=D/2+e,L=Math.hypot(d,r),a=Math.atan2(r,d);if(st=='mod'){B(g,box,PL,c,0,H+.65,-.1,w,1,.3);B(g,box,PL,tr,0,H+1.2,-.1,w+.1,.14,.5);B(g,box,SN,SNW,0,H+1.32,-.1,w,.13,.42)}
 slope(g,w+.06,L,0,H+.18+r/2,-D/2+d/2,a-PI/2);{const q=slope(g,w+.06,L,0,H+.18+r/2,-D/2-d/2,-a+PI/2);q.rotation.y=0;q.rotation.x=-(a-PI/2);q.scale.y=-L}B(g,cyl,SN,SNW,0,H+r+.2,-D/2,.2,w,.24,0,0,PI/2);
 for(const q of[-1,1]){const s=new THREE.Shape();s.moveTo(-D/2,0);s.lineTo(D/2,0);s.lineTo(0,r*D/2/d*1.12);B(g,new THREE.ShapeGeometry(s),BR,'#a5523a',q*(w/2-.01),H,-D/2,1,1,1,0,q*PI/2)}
 if(o.gab){ // szczyt nad gzymsem
  const s=new THREE.Shape(),b=w*(o.gab=='sec'?.36:.3),h=o.gab=='sec'?4:3.6;s.moveTo(-b,0);if(o.gab=='sec'){s.bezierCurveTo(-b,1.6,-b*.95,2.2,-b*.6,2.5);s.bezierCurveTo(-b*.45,h,b*.45,h,b*.6,2.5);s.bezierCurveTo(b*.95,2.2,b,1.6,b,0)}else if(o.gab=='bar'){s.quadraticCurveTo(-b,.9,-b*.72,1.1);s.quadraticCurveTo(-b*.95,1.9,-b*.5,2.4);s.quadraticCurveTo(-b*.4,h,0,h);s.quadraticCurveTo(b*.4,h,b*.5,2.4);s.quadraticCurveTo(b*.95,1.9,b*.72,1.1);s.quadraticCurveTo(b,.9,b,0)}else{s.lineTo(b,0);s.lineTo(0,h)}
  B(g,new THREE.ExtrudeGeometry(s,{depth:.45,bevelEnabled:true,bevelSize:.1,bevelThickness:.08,bevelSegments:2}),PL,c,0,H+.18,-.35);const pts=s.getPoints(24);for(let i=1;i<pts.length;i++){const u=pts[i-1],v=pts[i];if(Math.abs(u.y-v.y)+Math.abs(u.x-v.x)<.02||v.y+u.y<.3)continue;const q=B(g,box,SN,SNW,(u.x+v.x)/2,H+.3+(u.y+v.y)/2,-.12,u.distanceTo(v)+.1,.15,.62,0,0,Math.atan2(v.y-u.y,v.x-u.x))}win(g,'plain',0,H+1.35,.95,1.35,tr,.9,.18);if(o.gab!='tri'){B(g,cyl,PL,tr,0,H+2.75,.2,.42,.12,.42,PI/2);B(g,cyl,GO,o.gab=='sec'?'#3f7a6a':'#e4b84e',0,H+2.75,.24,.28,.12,.28,PI/2)}}
 else if(st!='mod')for(const q of w>8.6?[-1,1]:[0]){const X=q*w*.25,y=H+1.15,z=-.35;B(g,box,PL,tr,X,y,z-.55,1.25,1.3,1.9);glass(g,X,y+.05,z+.42,.78,.9,false,.6);B(g,box,MT,'#f4efe4',X,y+.05,z+.44,.05,.9,.04);for(const e2 of[-1,1])B(g,box,SN,SNW,X+e2*.38,y+.88,z-.45,.95,.17,2.2,0,0,-e2*.62)}
 for(const q of[-.3,.32]){if(R()<.25)continue;B(g,box,BR,'#b5654a',q*w,H+r+.3,-D/2-1.2,.75,2.2,.65);B(g,box,PL,tr,q*w,H+r+1.35,-D/2-1.2,.95,.14,.85);B(g,box,SN,SNW,q*w,H+r+1.48,-D/2-1.2,.85,.16,.75)}
 if(o.tur){const T=w/2-.2;B(g,cyl,PL,c,T,H/2+1.6,-.35,1.55,H-1.2,1.55);B(g,cone,PL,tr,T,1.7,-.35,1.5,1.6,1.5,PI);for(let f=0;f<fl+1;f++)for(const a of[-.55,.5]){const k=new THREE.Group();k.position.set(T,0,-.35);k.rotation.y=a+.25;g.add(k);win(k,'plain',0,G+F*f+1.6,.8,1.6,tr,.8,1.53)}B(g,cyl,PL,tr,T,H+1.05,-.35,1.75,.25,1.75);B(g,new THREE.ConeGeometry(1,1,18,8),ME,'#4f8a78',T,H+3.1,-.35,1.8,3.9,1.8);B(g,new THREE.ConeGeometry(1,1,18,1,true,-1.4,2.8),SN,SNW,T,H+3.32,-.33,1.72,3.7,1.72);B(g,sph,GO,'#e4b84e',T,H+5.15,-.35,.16)}
 return H}
const CS=['#e6bd7a','#d9957a','#eee0c2','#b3c6a6','#c9785a','#e8cf9c','#dba9a0','#efd592','#c2a184','#dcd3c4'],AW=['#b8323a','#2d6a4f','#2f5b95',null,null];
function row(cx,cz,ry,list){const g=new THREE.Group();g.position.set(cx,0,cz);g.rotation.y=ry;let L=0;list.forEach(o=>L+=o.w);let x=-L/2;list.forEach((o,i)=>{o={c:CS[Math.floor(R()*10)],awn:pick(AW),wood:pick(['#5b3a28','#2f4a3c','#5a2226','#2c3a5c']),lit:.5,...o};house(g,x+o.w/2,o.w-.02,o);x+=o.w});const b=bake(g);b.position.copy(g.position);b.rotation.copy(g.rotation);scene.add(b)}
const A2=A+WID+6.2,B2=BZ+WID+6.2;
{const h=(w,st,o={})=>({w,st,...o});
 // południowa, wschodnia (niebieska kamienica, secesja 1905 na narożniku), północna (neobarok), zachodnia (wczesna moderna)
 row(0,B2,PI,[h(9,'neo',{gab:'tri'}),h(8.4,'plain'),h(9.6,'neo',{fl:3,balc:1}),h(8.2,'plain',{fl:1}),h(9.4,'bar',{gab:'bar'}),h(8.6,'plain'),h(9.8,'neo',{balc:1}),h(8,'plain',{gab:'tri'}),h(9.2,'neo',{fl:3})]);
 row(A2,0,-PI/2,[h(9,'plain'),h(9.6,'neo',{c:'#6f9fd0',tr:'#f7f4ec',fl:3,balc:1}),h(8.4,'plain',{gab:'tri'}),h(9.2,'neo'),h(8.2,'plain'),h(9.4,'bar',{gab:'bar'}),h(10.4,'sec',{c:'#d8c49a',tr:'#f5eedd',fl:3,gab:'sec',balc:1,tur:1})].reverse());
 row(0,-B2,0,[h(10.4,'bar',{c:'#e3c27e',gab:'bar',fl:3,balc:1}),h(8.4,'plain'),h(9,'neo'),h(8.6,'plain',{gab:'tri'}),h(9.6,'neo',{fl:3,balc:1}),h(8.2,'plain'),h(9,'sec',{gab:'sec',c:'#cfd8c0'}),h(8.6,'plain',{fl:1}),h(9.4,'neo')]);
 row(-A2,0,PI/2,[h(9.2,'neo'),h(8.4,'plain'),h(10,'mod',{c:'#d6cdbb',fl:3,bay:1}),h(8.6,'plain',{gab:'tri'}),h(9.2,'mod',{c:'#b98d6d',bay:1}),h(8.4,'plain'),h(9.4,'neo',{gab:'tri'})])}
// blok śródrynkowy, przecięty uliczką; na wschód od niego otwarty plac
const ix0=-A+WID+4.2,ix1=16,iz=BZ-WID-4.2,icx=(ix0+ix1)/2,iw=ix1-ix0;
{const h=(w,st,o={})=>({w,st,...o}),n=5,f=iw/n;
 row(icx,iz,0,[h(f,'plain'),h(f,'neo',{balc:1}),h(f,'plain',{gab:'tri'}),h(f,'bar',{gab:'bar'}),h(f,'neo')]);row(icx,-iz,PI,[h(f,'neo',{fl:2}),h(f,'plain'),h(f,'sec',{gab:'sec'}),h(f,'plain'),h(f,'mod',{bay:1})]);
 const q=(2*iz)/7;for(const[X,ry]of[[ix0,-PI/2],[ix1,PI/2]])for(const s of[-1,1])row(X,s*q*2,ry,[h(q,'plain',{gab:s>0?'tri':null}),h(q,s>0?'neo':'plain'),h(q,'neo',{fl:s>0?2:3})]);}
// ---------- BAZYLIKA, BASZTA, DALSZE DOMY ----------
{const g=new THREE.Group();g.position.set(-94,0,-62);scene.add(g);const br='#b4553c',bk=(x,y,z,a,b,c)=>B(g,box,BR,br,x,y,z,a,b,c);bk(-20,10,0,42,20,14);bk(-20,5.5,0,42,11,26);
 for(const s of[-1,1]){slope(g,43,14.5,-20,25.6,s*3.7,s*(PI/2-1)-0+(s>0?-PI/2+.62:PI/2-.62)*0).rotation.set(s>0?-.66:-PI+.66,0,0);slope(g,43,7.6,-20,13.2,s*10,0).rotation.set(s>0?-1.05:-PI+1.05,0,0);for(let i=0;i<6;i++){bk(-38+i*7.4,6,s*13.3,1.3,12,1.4);B(g,box,GW,'#6a3c14',-34.5+i*7.4,6,s*13.05,1.6,5.5,.1);B(g,box,GW,'#6a3c14',-34.5+i*7.4,16,s*7.05,1.4,4.5,.1)}}
 for(let i=0;i<7;i++){const H=20+ (3-Math.abs(i-3))*3.4+1.4,z=(i-3)*2.15;bk(1.2,H/2,z,.9,H,2.1);B(g,box,SN,SNW,1.2,H+.14,z,1.2,.28,2.3);B(g,box,PL,'#e8e0d2',1.68,H-2.6,z,.06,3.2,.75);B(g,cyl,PL,'#e8e0d2',1.68,H-1,z,.37,.06,.37,0,0,PI/2)}
 for(const s of[-1,1]){bk(1.6,8,s*6.8,1.8,16,1.6);B(g,box,GW,'#8a4d18',1.72,11,s*3.2,.08,8,1.5);B(g,box,PL,'#e8e0d2',1.7,11,s*3.2,.06,8.6,2)}bk(2,16,0,1.6,32,1.5);B(g,cyl6,BR,br,1.5,33,0,1.4,4,1.4);B(g,cone,ME,'#4f8a78',1.5,38,0,1.5,6.5,1.5);B(g,sph,GO,'#e4b84e',1.5,41.4,0,.25);
 const t=new THREE.Group();t.position.set(-26,0,-94);scene.add(t);B(t,box,BR,'#a04a34',0,12,0,12,24,12);for(let y=5;y<22;y+=5)for(const x of[-3,3]){B(t,box,PL,'#e8e0d2',x,y,6.03,2.2,3.2,.08);B(t,box,GW,'#8a4d18',x,y,6.1,1.1,2,.05)}B(t,box,BR,'#8c3f2c',0,24,0,12.8,.8,12.8);const pg=new THREE.ConeGeometry(9.3,10,4);B(t,pg,MT,'#8c4030',0,29.4,0,1,1,1,0,PI/4);B(t,new THREE.ConeGeometry(6.6,7.1,4),SN,SNW,0,30.95,0,1,1,1,0,PI/4);
 const o=new THREE.Group();scene.add(o);for(let i=0;i<46;i++){const a=i/46*2*PI+R()*.08,d=104+R()*34,x=Math.sin(a)*d,z=Math.cos(a)*d*.95;if(x<-70&&z<-30&&z>-105)continue;const w=9+R()*6,H=7+R()*5,k=new THREE.Group();k.position.set(x,0,z);k.rotation.y=Math.round(R()*4)*PI/2;o.add(k);B(k,box,PL,pick(CS),0,H/2,0,w,H,9);for(const s of[-1,1]){slope(k,w+.5,6.4,0,H+1.9,s*2.5,0).rotation.set(s>0?-.92:-PI+.92,0,0)}for(const s of[-1,1])for(let q=0;q<6;q++)if(R()<.55)B(k,box,GW,'#a8652a',-w/2+1.2+(q%3)*(w-2.4)/2,2.4+3*(q>2),s*4.52,1,1.5,.06);B(k,box,BR,'#b5654a',w*.25,H+3.9,0,.8,2,.8)}
 for(const x of[g,t,o]){const b=bake(x);b.position.set(0,0,0);b.position.copy(x.position);scene.remove(x);scene.add(b)}}
// usuwa robocze grupy rzędów (zostają tylko sklejone siatki z właściwym położeniem)
// ---------- ZIEMIA I LÓD ----------
const flatG=new THREE.Group();scene.add(flatG);
{const g=new THREE.PlaneGeometry(700,700).rotateX(-PI/2);g.attributes.uv.array.forEach((v,i,a)=>a[i]=v*90);paint(g,c=>c.set('#dfe7f6'));const m=new THREE.Mesh(g,SN);m.position.y=-.08;m.receiveShadow=true;flatG.add(m)}
const strip=(ds,ys,m,uv=.16,jit=0,cols)=>{const n=ds.length,p=[],u=[],ix=[],c=[];for(let i=0;i<=SN_;i++){const s=i/SN_*LEN;for(let j=0;j<n;j++){const w=jit&&j&&j<n-1?jit:0,q=at(s,ds[j]+w*(Math.sin(s*1.9+j)+Math.sin(s*.73+j*2)*1.2)*.4),k=ys[j]*(1+(jit?Math.sin(s*1.3+j*1.7)*.28+Math.sin(s*3.1)*.14:0));p.push(q.x,k,q.z);u.push(q.x*uv,q.z*uv);const h=col(cols?cols[j]:'#fff');c.push(h.r,h.g,h.b);if(i<SN_&&j<n-1){const a=i*n+j;ix.push(a,a+1,a+n,a+1,a+n+1,a+n)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.receiveShadow=true;return o};
const SN_=360,PVs=PV.clone();PVs.side=DS;const SNs=SN.clone();SNs.side=DS;
flatG.add(strip([-WID-5,-WID-.7],[.03,.03],PVs),strip([WID+.7,WID+9],[.03,.03],PVs));
{const g=new THREE.PlaneGeometry(A-WID-ix1,2*iz).rotateX(-PI/2);g.translate((A-WID+ix1)/2-.5,.04,0);const P=g.attributes.position,U=g.attributes.uv;for(let i=0;i<4;i++)U.setXY(i,P.getX(i)*.16,P.getZ(i)*.16);paint(g,c=>c.set('#fff'));const m=new THREE.Mesh(g,PVs);m.receiveShadow=true;flatG.add(m)}
const banks=[strip([-WID-1.5,-WID-1.05,-WID-.6,-WID-.15,-WID+.35],[.02,.36,.5,.3,.012],SNs,.3,.3,Array(5).fill(SNW)),strip([WID-.35,WID+.15,WID+.6,WID+1.05,WID+1.5],[.012,.3,.5,.36,.02],SNs,.3,.3,Array(5).fill(SNW))];banks.forEach(b=>{b.castShadow=true;scene.add(b)});
const iceC=cv(1024,1024,(g,w,h)=>{g.fillStyle='#6d9cbd';g.fillRect(0,0,w,h);blobs(g,w,h,40,60,200,'rgba(40,92,132,.30)');blobs(g,w,h,40,40,170,'rgba(190,222,240,.26)');for(let i=0;i<14;i++){g.strokeStyle='rgba(225,242,252,.30)';let x=R()*w,y=R()*h,a=R()*6;for(let k=0;k<12;k++){g.lineWidth=.5+R()*1.6;g.beginPath();g.moveTo(x,y);x+=Math.cos(a)*30;y+=Math.sin(a)*30;a+=R()-.5;g.lineTo(x,y);g.stroke()}}
 for(let i=0;i<230;i++){g.strokeStyle=`rgba(255,255,255,${.1+R()*.3})`;g.lineWidth=.4+R()*.9;const x=R()*w,y=R()*h,r=60+R()*260,a=R()*6;g.beginPath();g.arc(x,y,r,a,a+.3+R()*.7);g.stroke()}blobs(g,w,h,14,14,50,'rgba(240,247,255,.26)');speck(g,w,h,5000,.12,200,255,1.5)});
const iceH=cv(512,512,(g,w,h)=>{g.fillStyle='#888';g.fillRect(0,0,w,h);blobs(g,w,h,50,20,90,'rgba(255,255,255,.12)');for(let i=0;i<120;i++){g.strokeStyle=`rgba(20,20,20,${.2+R()*.35})`;g.lineWidth=.8;const a=R()*6;g.beginPath();g.arc(R()*w,R()*h,40+R()*160,a,a+.8);g.stroke()}});
const refT=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType}),rc=new THREE.PerspectiveCamera(),refU={tR:{value:refT.texture},tM:{value:new THREE.Matrix4()},rOn:{value:1}};
const iceM=new THREE.MeshStandardMaterial({map:tx(iceC),normalMap:nmap(iceH,1.2),normalScale:NS(.35),roughness:.3,side:DS,vertexColors:true});
iceM.onBeforeCompile=s=>{Object.assign(s.uniforms,refU);s.vertexShader=s.vertexShader.replace('void main() {','uniform mat4 tM;varying vec4 vR;void main() {\nvR=tM*modelMatrix*vec4(position,1.);');
 s.fragmentShader=s.fragmentShader.replace('void main() {','uniform sampler2D tR;uniform float rOn;varying vec4 vR;void main() {').replace('#include <output_fragment>',`if(rOn>.5){vec2 q=vR.xy/vR.w+normal.xz*.018;float far=clamp(vR.w/40.,.15,1.);vec3 r=texture2D(tR,q).rgb*.28;for(int i=1;i<5;i++){float o=float(i)*.006*far;r+=(texture2D(tR,q+vec2(0.,o)).rgb+texture2D(tR,q-vec2(0.,o)).rgb)*.09;}float f=.10+.62*pow(1.-clamp(dot(normalize(vViewPosition),vec3(viewMatrix[1].xyz)),0.,1.),2.6);float dust=smoothstep(.45,.95,diffuseColor.r);outgoingLight=mix(outgoingLight,r,f*(1.-dust*.75));}\n#include <output_fragment>`)};
flatG.add(strip([-WID-.3,0,WID+.3],[0,0,0],iceM,.075));
// nawiany śnieg przy bandach
{const m=new THREE.MeshStandardMaterial({color:0xe9effb,roughness:.9,transparent:true,depthWrite:false,side:DS,alphaMap:tx(cv(256,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<256;i++){const l=40+Math.sin(i*.0491)*18+Math.sin(i*.147)*14+R()*22,k=g.createLinearGradient(0,0,l*1.7,0);k.addColorStop(0,'#fff');k.addColorStop(1,'#000');g.fillStyle=k;g.fillRect(0,i,w,1)}}),false)});
 for(const s of[-1,1]){const p=[],u=[],ix=[];for(let i=0;i<=SN_;i++){const q=i/SN_*LEN,a=at(q,s*(WID+.1)),b=at(q,s*(WID-2.6));p.push(a.x,.012,a.z,b.x,.012,b.z);u.push(0,q*.1,1,q*.1);if(i<SN_){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){const N=g.attributes.normal.array;for(let i=0;i<N.length;i++)N[i]*=-1}const o=new THREE.Mesh(g,m);o.receiveShadow=true;flatG.add(o)}}
// ---------- PRZESZKODY I MEBLE MIEJSKIE ----------
const clockT=tx(cv(256,256,(g,w)=>{g.fillStyle='#fdf6e0';g.fillRect(0,0,w,w);g.translate(128,128);g.strokeStyle='#26304f';g.lineWidth=9;g.beginPath();g.arc(0,0,118,0,7);g.stroke();for(let i=0;i<60;i++){g.rotate(PI/30);g.fillStyle='#26304f';i%5==4?g.fillRect(-4,-108,8,24):g.fillRect(-1,-108,2,9)}g.lineCap='round';g.lineWidth=11;g.beginPath();g.moveTo(0,12);g.lineTo(-40,-42);g.stroke();g.lineWidth=7;g.beginPath();g.moveTo(0,14);g.lineTo(62,-62);g.stroke();g.beginPath();g.arc(0,0,9,0,7);g.fill()}),true,false);
const postT=tx(cv(1024,512,(g,w,h)=>{g.fillStyle='#cfc3aa';g.fillRect(0,0,w,h);[['#b3282f','JARMARK','na rynku'],['#24518c','ŁYŻWY','co wieczór'],['#1c5a41','KONCERT','kolęd'],['#d98a1f','ŚWIEŻE','RYBY'],['#5a2a5c','TEATR','premiera']].forEach(([c,t,u],i)=>{const x=i*204+8,y=24+(i%2)*34;g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+5,y+6,186,400);g.fillStyle=c;g.fillRect(x,y,186,400);g.fillStyle='rgba(255,250,235,.95)';g.fillRect(x+10,y+10,166,4);g.font='800 34px Georgia,serif';g.textAlign='center';g.fillText(t,x+93,y+64);g.font='500 25px Georgia,serif';g.fillText(u,x+93,y+100);g.beginPath();if(i%2){for(let k=0;k<6;k++){const a=k*PI/3;g.moveTo(x+93,y+240);g.lineTo(x+93+Math.cos(a)*68,y+240+Math.sin(a)*68)}g.strokeStyle='#fffaf0';g.lineWidth=8;g.stroke()}else{g.moveTo(x+93,y+150);g.lineTo(x+148,y+320);g.lineTo(x+38,y+320);g.fill()}});speck(g,w,h,6000,.06)}),true,false);
const clockM=new THREE.MeshBasicMaterial({map:clockT,vertexColors:true}),postM=std({map:postT,roughness:.7});
const carShape=(()=>{const s=new THREE.Shape();s.moveTo(-2,.32);s.lineTo(-2.03,.75);s.quadraticCurveTo(-2,.98,-1.75,1);s.lineTo(1,.98);s.quadraticCurveTo(1.9,.92,2,.68);s.lineTo(2.02,.34);s.lineTo(1.72,.3);s.absarc(1.28,.34,.42,0,PI,false);s.lineTo(-.82,.3);s.absarc(-1.24,.34,.42,0,PI,false);s.lineTo(-2,.32);return new THREE.ExtrudeGeometry(s,{depth:1.5,bevelEnabled:true,bevelSize:.07,bevelThickness:.12,bevelSegments:4,curveSegments:12}).translate(0,0,-.75)})();
const cabG=(k)=>{const s=new THREE.Shape();s.moveTo(-1.75+k,.95);s.quadraticCurveTo(-1.6+k,1.5-k,-1.25+k,1.56-k);s.lineTo(.1-k,1.56-k);s.quadraticCurveTo(.4-k,1.5-k,1-k,.95);return new THREE.ExtrudeGeometry(s,{depth:1.3,bevelEnabled:true,bevelSize:.05,bevelThickness:.08,bevelSegments:3}).translate(0,0,-.65)};
const cab0=cabG(0);
const lamp1=(g,x,z,ry=0)=>{const o=new THREE.Group();o.position.set(x,0,z);o.rotation.y=ry;g.add(o);B(o,lathe([[.26,0],[.26,.12],[.16,.2],[.13,.6],[.17,.7],[.08,.85],[.06,2.6],[.05,4.4]],12),ME,IRON);B(o,sph6,ME,IRON,0,4.4,0,.1);for(const s of[-1,1]){B(o,torus(.3,.025,PI,12),ME,IRON,s*.3,4.42,0);B(o,box,GW,'#ffb866',s*.6,4.1,0,.19,.32,.19);for(const a of[-1,1])for(const b of[-1,1])B(o,box,ME,IRON,s*.6+a*.11,4.1,b*.11,.025,.38,.025);B(o,new THREE.ConeGeometry(.22,.2,4),ME,IRON,s*.6,4.39,0,1,1,1,0,PI/4);B(o,new THREE.ConeGeometry(.19,.13,4),SN,SNW,s*.6,4.46,0,1,1,1,0,PI/4);B(o,box,ME,IRON,s*.6,3.92,0,.27,.04,.27)}return o};
const barkC='#4d3d35';function tree(g,x,z,s){const o=new THREE.Group();o.position.set(x,0,z);o.scale.setScalar(s);g.add(o);const go=(p,d,l,r,k)=>{const e=p.clone().addScaledVector(d,l);bar(o,MT,barkC,p.toArray(),e.toArray(),r,r*.68);if(k<4&&Math.abs(d.y)<.85)bar(o,SN,SNW,[p.x,p.y+r*.8,p.z],[e.x,e.y+r*.6,e.z],r*.75,r*.5);if(!k)return;const n=k>3?3:2+(R()<.4);for(let i=0;i<n;i++){const a=R()*6.28+i*6.28/n,t=.45+R()*.4,q=new V3(Math.cos(a)*Math.sin(t),Math.cos(t),Math.sin(a)*Math.sin(t)).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0),d));q.y+=.12;go(e,q.normalize(),l*(.62+R()*.2),r*.64,k-1)}};go(new V3(0,0,0),new V3(0,1,0),1.7,.15,4);B(o,cyl,PV,'#999',0,.05,0,.7,.1,.7);B(o,cyl,SN,SNW,0,.1,0,.6,.06,.6);for(let i=0;i<26;i++)B(o,sph6,GW,'#ffc978',(R()-.5)*2.2,2.2+R()*2,(R()-.5)*2.2,.028)}
const KIND={
 car:{r:1.15,h:1.9,off:[-1.25,1.25],n:'zaparkowane auto',f:(g,i)=>{const c=['#a8242c','#285a96','#d9d3c4','#2f6b52','#3a3d48'][i%5],o=new THREE.Group();o.rotation.y=-PI/2;g.add(o);B(o,carShape,GO,c);B(o,cab0,GO,'#1b2230');B(o,box,GO,c,-.6,1.6,0,1.35,.07,1.36);for(const z of[-.74,.74])for(const x of[-1.32,-.42,.42])B(o,box,GO,c,x,1.27,z,.07,.62,.04,0,0,x>0?.75:x<-1?-.5:0);
  for(const x of[-1.24,1.28])for(const z of[-.76,.76]){B(o,cyl,MT,'#15171c',x,.34,z,.34,.24,.34,PI/2);B(o,cyl,ME,'#c5ccd8',x,.34,z+Math.sign(z)*.1,.19,.07,.19,PI/2);for(let k=0;k<5;k++)B(o,box,ME,'#8a92a0',x,.34,z+Math.sign(z)*.14,.05,.34,.02,0,0,k*PI/5)}
  for(const z of[-.56,.56]){B(o,sph,GW,'#fff0c8',2.05,.72,z,.06,.1,.17);B(o,box,GW,'#c41f1f',-2.1,.78,z,.05,.16,.26)}B(o,box,MT,'#20242e',2.09,.5,0,.05,.18,.9);B(o,box,ME,'#c5ccd8',2.1,.62,0,.04,.03,.9);B(o,box,MT,'#f3f3f3',2.12,.42,0,.03,.12,.5);for(const z of[-.88,.88])B(o,box,GO,c,.55,1.08,z,.14,.13,.16);
  B(o,sph,SN,SNW,-.6,1.63,0,.82,.17,.72);B(o,sph,SN,SNW,1.45,.95,0,.56,.12,.72);B(o,box,SN,SNW,-1.95,1.02,0,.25,.08,1.4)}},
 bench:{r:.65,h:.95,off:[-.75,.75],side:1,n:'ławkę',f:g=>{for(let i=0;i<5;i++)B(g,box,WD,'#a8683e',-.28+i*.135,.5+i*.004,0,.11,.055,2.3);for(let i=0;i<3;i++)B(g,box,WD,'#a8683e',-.4-i*.035,.68+i*.14,0,.05,.115,2.3,0,0,.2);for(const z of[-.92,.92]){B(g,torus(.24,.032,PI,12),ME,IRON,.02,.26,z);B(g,box,ME,IRON,0,.46,z,.74,.045,.07);B(g,box,ME,IRON,-.42,.74,z,.045,.6,.07,0,0,.2);for(const x of[-.26,.3])B(g,box,ME,IRON,x,.14,z,.045,.28,.07);B(g,torus(.13,.025,PI,10),ME,IRON,.14,.66,z)}for(let i=0;i<5;i++)B(g,sph,SN,SNW,.02,.56,-.92+i*.46,.32,.07+R()*.05,.31);B(g,cyl,SN,SNW,-.5,1.07,0,.05,2.25,.06,PI/2)}},
 pot:{r:.95,h:1.1,n:'donicę',f:g=>{B(g,lathe([[.55,0],[.62,.05],[.7,.4],[.8,.66],[.88,.7],[.88,.8],[.74,.8],[.7,.72],[0,.72]],20),PV,'#c9c9d2');for(let i=0;i<46;i++){const a=R()*6.28,r=Math.sqrt(R())*.6,h=.95-r*.35;B(g,con5,MT,pick(['#1d5a3b','#2a7049','#174a32']),Math.sin(a)*r,h,Math.cos(a)*r,.11,.42+R()*.2,.11,Math.cos(a)*r*1.1,0,-Math.sin(a)*r*1.1)}for(let i=0;i<14;i++){const a=R()*6.28,r=.3+R()*.38;B(g,sph6,GO,'#c8232c',Math.sin(a)*r,1.05-r*.35,Math.cos(a)*r,.055)}for(let i=0;i<9;i++){const a=i*.7,r=.18+R()*.4;B(g,sph,SN,SNW,Math.sin(a)*r,1.12-r*.4,Math.cos(a)*r,.2,.07,.2)}}},
 rack:{r:.7,h:1.05,off:[-.8,.8],side:1,n:'stojak rowerowy',f:g=>{for(const z of[-1.15,-.4,.35,1.1]){B(g,torus(.4,.035,PI,16),ME,'#b9c1d0',0,.55,z);for(const x of[-.4,.4])B(g,cyl6,ME,'#b9c1d0',x,.28,z,.035,.55,.035);B(g,torus(.4,.03,PI*.7,12),SN,SNW,0,.585,z,1,1,1,0,0,PI*.15)}const k=.05,w=x=>{B(g,torus(.33,.03),MT,'#16181e',x,.36,k);B(g,torus(.3,.012),ME,'#c5ccd8',x,.36,k);for(let i=0;i<6;i++)B(g,cyl6,ME,'#c5ccd8',x,.36,k,.005,.6,.005,0,0,i*PI/6)};w(-.52);w(.52);const c='#2f7a6a';bar(g,GO,c,[-.16,.33,k],[-.26,.84,k],.024);bar(g,GO,c,[-.24,.76,k],[.36,.82,k],.024);bar(g,GO,c,[-.16,.33,k],[.38,.74,k],.024);bar(g,GO,c,[-.52,.36,k],[-.24,.76,k],.018);bar(g,GO,c,[-.52,.36,k],[-.16,.33,k],.018);bar(g,ME,'#c5ccd8',[.34,.95,k],[.52,.36,k],.02);bar(g,ME,'#c5ccd8',[.36,.96,k-.25],[.36,.96,k+.25],.018);B(g,sph,MT,'#3a2418',-.28,.88,k,.15,.045,.08);B(g,sph,SN,SNW,-.28,.93,k,.14,.05,.08);B(g,box,WD,'#a8683e',.6,.92,k,.26,.2,.34);B(g,sph,SN,SNW,.6,1.02,k,.13,.06,.17)}},
 snowman:{r:.95,h:2.3,n:'bałwana',f:g=>{const b=(y,r)=>{const s=new THREE.SphereGeometry(r,26,18),P=s.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),Y=P.getY(i),z=P.getZ(i),k=1+(Math.sin(x*9)*Math.sin(Y*8+1)*Math.sin(z*9))*.045;P.setXYZ(i,x*k,Y*k*.93,z*k)}s.computeVertexNormals();B(g,s,SN,'#f1f5fd',0,y,0)};b(.66,.8);b(1.62,.56);b(2.33,.39);B(g,cone,GO,'#ff8420',0,2.32,.52,.055,.42,.055,PI/2);for(const s of[-1,1])B(g,sph6,GO,'#11131b',s*.13,2.44,.34,.045);for(let i=0;i<5;i++){const a=(i-2)*.28;B(g,sph6,GO,'#11131b',Math.sin(a)*.2,2.18-Math.cos(a)*.05+.02,.35,.024)}for(const y of[1.45,1.65,1.85])B(g,sph6,GO,'#11131b',0,y,.55-Math.abs(y-1.6)*.2,.045);B(g,lathe([[.45,0],[.45,.04],[.29,.06],[.27,.45],[.29,.48],[0,.48]],20),MT,'#22242e',0,2.6,-.02,1,1,1,-.08,0,.1);B(g,torus(.28,.03),MT,'#b8323a',-.01,2.7,-.02,1,1,1.6,PI/2);B(g,torus(.35,.09),KN,'#2f5b95',0,2,0,1,1,1.1,PI/2);B(g,box,KN,'#2f5b95',.2,1.72,.42,.16,.5,.05,-.25,0,.1);for(const s of[-1,1]){bar(g,MT,barkC,[s*.45,1.7,0],[s*1.15,2.1,.1],.035,.02);bar(g,MT,barkC,[s*.95,1.98,.07],[s*1.1,2.3,.1],.018);bar(g,MT,barkC,[s*1,2.01,.07],[s*1.28,1.98,.15],.018)}}},
 stall:{r:1.55,h:3,face:1,n:'stragan',f:(g,i)=>{const w='#9a6238',d='#5f3a22',c=['#b8323a','#2d6a4f'][i%2];B(g,box,WD,w,0,.52,.72,2.7,1.04,.12);for(const x of[-1.3,1.3]){B(g,box,WD,w,x,1.2,-.1,.1,2.4,1.7);B(g,box,WD,d,x,1.25,.78,.13,2.5,.13)}B(g,box,WD,w,0,1.2,-.93,2.7,2.4,.1);B(g,box,WD,d,0,1.07,.78,2.9,.09,.5);B(g,box,GW,'#6e3d14',0,1.75,-.86,2.4,1.15,.03);for(const y of[1.45,1.95])B(g,box,WD,d,0,y,-.72,2.4,.05,.26);for(let k=0;k<20;k++)B(g,k%2?sph6:box,GO,['#c8232c','#e4b84e','#2f5b95','#e8e0d2','#2c8258'][k%5],-1.1+(k%10)*.245,(k<10?1.45:1.95)+.13,-.7,.085,.1,.085);for(let k=0;k<9;k++){B(g,lathe([[0,0],[.1,.02],[.12,.12],[.06,.2],[0,.21]],10),GO,['#d98a3c','#8c4a20','#c8232c'][k%3],-1.15+k*.29,1.12,.82)}
  for(const s of[-1,1]){B(g,box,WD,d,0,2.72,-.05+s*.62,3.15,.08,1.5,s*.52);B(g,box,SN,SNW,0,2.84,-.05+s*.58,3.1,.16,1.36,s*.52)}B(g,cyl,SN,SNW,0,3.12,-.05,.13,3.12,.15,0,0,PI/2);for(let k=0;k<9;k++)B(g,cyl,MT,k%2?'#f3ead9':c,-1.32+k*.33,2.36,1.27,.165,.05,.2,PI/2);for(let k=0;k<13;k++)B(g,sph6,GW,['#ffd27a','#ff6048','#8fd0ff'][k%3],-1.45+k*.242,2.28-Math.abs(Math.sin(k*.785))*.1,1.36,.042);icicles(g,-1.4,1.4,2.3,1.32,8);B(g,sph6,GW,'#ffcf86',0,2.3,.3,.09);wreath(g,0,2.75,1.22,.2)}},
 cafe:{r:1.6,h:2.8,n:'ogródek kawiarni',f:g=>{B(g,cyl6,WD,'#8a5a38',0,1.4,0,.045,2.8,.045);const u=new THREE.ConeGeometry(1.75,.62,8,1,true);B(g,u,MT,'#a8323a',0,2.62,0);const v=B(g,new THREE.ConeGeometry(1.62,.55,8),SN,SNW,0,2.76,0);B(g,cyl,PV,'#999',0,.06,0,.42,.12,.42);B(g,cyl,WD,'#a8683e',0,.78,0,.6,.05,.6);B(g,cyl,SN,SNW,.16,.82,-.1,.36,.04,.33);for(const a of[.3,2.4,4.5]){const x=Math.sin(a)*1.08,z=Math.cos(a)*1.08;B(g,cyl,WD,'#a8683e',x,.46,z,.24,.05,.24);for(const q of[0,2.1,4.2])bar(g,ME,IRON,[x,.44,z],[x+Math.sin(q)*.2,0,z+Math.cos(q)*.2],.018);B(g,torus(.23,.02,PI,12),ME,IRON,x+Math.sin(a)*.18,.68,z+Math.cos(a)*.18,1,1.5,1,0,a);B(g,sph,KN,'#d9b27a',x,.51,z,.22,.05,.22)}B(g,cyl,GO,'#fff',-.22,.86,.18,.07,.1,.07);B(g,cyl,GO,'#5a2f18',-.22,.905,.18,.055,.02,.055);for(let k=0;k<16;k++)B(g,sph6,GW,'#ffcf86',Math.sin(k*.3927)*1.72,2.28,Math.cos(k*.3927)*1.72,.035)}},
 clock:{r:1.15,h:5,n:'słup z zegarem',tag:'Słup ogłoszeniowy z zegarem',f:g=>{B(g,lathe([[1.1,0],[1.1,.16],[1,.2],[.98,.5],[.88,.56]],32),PV,'#b9b9c2');B(g,new THREE.CylinderGeometry(.84,.84,2.5,40,1,true),postM,'#fff',0,1.78,0);const gr='#24543f';for(const y of[.58,3.03])B(g,torus(.86,.055),ME,gr,0,y,0,1,1,1,PI/2);B(g,lathe([[.86,0],[1.08,.1],[1.1,.2],[.98,.26],[.8,.42],[.5,.62],[.44,.8],[.44,.9]],32),ME,gr,0,3.05,0);B(g,lathe([[.9,0],[.62,.18],[.45,.33]],32),SN,SNW,0,3.36,0);B(g,box,ME,gr,0,4.5,0,1.16,1.16,1.16);for(const x of[-1,1])for(const z of[-1,1]){B(g,cyl6,ME,gr,x*.6,4.5,z*.6,.07,1.3,.07);B(g,sph6,GO,'#e4b84e',x*.6,5.2,z*.6,.08)}for(let i=0;i<4;i++){const a=i*PI/2;B(g,new THREE.CircleGeometry(.5,32),clockM,'#fff',Math.sin(a)*.6,4.5,Math.cos(a)*.6,1,1,1,0,a);B(g,torus(.52,.04),GO,'#e4b84e',Math.sin(a)*.6,4.5,Math.cos(a)*.6,1,1,1,0,a)}B(g,new THREE.ConeGeometry(1.02,.85,4),ME,gr,0,5.5,0,1,1,1,0,PI/4);B(g,new THREE.ConeGeometry(.8,.66,4),SN,SNW,0,5.63,0,1,1,1,0,PI/4);B(g,cyl6,ME,'#e4b84e',0,6.15,0,.02,.6,.02);B(g,sph,GO,'#e4b84e',0,6.05,0,.09)}},
 nepomuk:{r:1.05,h:5,face:1,n:'postument św. Jana Nepomucena',tag:'św. Jan Nepomucen',f:g=>{B(g,box,PV,'#b4b4bc',0,.14,0,1.9,.28,1.9);B(g,box,PV,'#c4c4cc',0,.4,0,1.5,.26,1.5);B(g,box,PL,'#b5b3b0',0,1.5,0,1.06,2,1.06);B(g,box,PL,'#c4c2be',0,2.54,0,1.34,.14,1.34);B(g,box,PL,'#a5a29e',0,1.5,.54,.72,1.3,.03);const o=new THREE.Group();o.position.y=2.6;g.add(o);const s=STONE;B(o,lathe([[.5,0],[.47,.1],[.38,.6],[.31,1],[.29,1.25],[.2,1.5],[.1,1.56]],40,.075,11),MT,s);B(o,lathe([[.42,.42],[.38,.8],[.34,1.1],[.31,1.35],[.12,1.55]],40,.03,16),MT,'#bab6ad',0,0,-.01);B(o,sph,MT,s,0,1.76,.02,.155,.2,.17);B(o,sph,MT,s,0,1.66,.1,.11,.12,.1);B(o,box,MT,s,0,1.95,0,.3,.1,.3);B(o,box,MT,s,0,2.03,0,.2,.06,.04);for(const q of[-1,1]){bar(o,MT,s,[q*.3,1.35,0],[q*.32,1,.2],.095,.08);bar(o,MT,s,[q*.32,1,.2],[-.02+q*.08,1.12,.36],.08,.055)}bar(o,MT,'#c9c5bb',[-.14,.95,.4],[.2,1.62,.34],.028);bar(o,MT,'#c9c5bb',[.02,1.5,.36],[.27,1.38,.36],.026);B(o,torus(.34,.014),GO,'#e4b84e',0,1.8,-.12);for(let i=0;i<5;i++){const a=(i-2)*.72;B(o,sph6,GW,'#ffd98a',Math.sin(a)*.34,1.8+Math.cos(a)*.34,-.12,.05)}for(const q of[-1,1])B(o,sph,SN,SNW,q*.26,1.42,-.02,.12,.05,.13);B(g,box,SN,SNW,0,2.63,0,1.28,.06,1.28);B(g,box,SN,SNW,0,.56,0,1.46,.07,1.46);for(const x of[-.65,.65])B(g,cyl,GW,'#ff6a3a',x,.38,.8,.07,.2,.07)}},
 fountain:{r:2.05,h:2.6,n:'zamarzniętą fontannę',tag:'Fontanna',f:g=>{B(g,lathe([[2.02,0],[2.02,.3],[1.96,.36],[1.72,.36],[1.68,.26],[0,.24]],44),PV,'#b9b9c4');B(g,cyl,IC,'#cfeaff',0,.28,0,1.68,.06,1.68);B(g,lathe([[2,0],[1.95,.05],[1.78,.05],[1.74,0]],44),SN,SNW,0,.36,0);const j=(x,z,h)=>{for(let k=0;k<9;k++){const a=R()*6.28,r=R()*.16,l=h*(.55+R()*.5);B(g,cone,IC,'#d2ecff',x+Math.sin(a)*r,.3+l/2,z+Math.cos(a)*r,.09+R()*.07,l,.09+R()*.07,Math.cos(a)*r*.5,0,-Math.sin(a)*r*.5)}for(let k=0;k<10;k++){const a=k*.63+R()*.3,q=.3+R()*.3,l=.3+R()*h*.4;B(g,cone,IC,'#e2f3ff',x+Math.sin(a)*q*.7,h*.75-l/2+R()*.2,z+Math.cos(a)*q*.7,.04,l,.04,PI+Math.cos(a)*.35,0,-Math.sin(a)*.35)}B(g,sph,SN,SNW,x,.3,z,.42,.12,.42);B(g,sph6,GW,'#4d9ad8',x,.36,z,.1)};j(0,0,2.4);for(let i=0;i<6;i++)j(Math.sin(i*1.047)*1.12,Math.cos(i*1.047)*1.12,1.15)}},
 couple:{r:1.25,h:2.9,face:1,n:'Parę Szamotulską',tag:'Para Szamotulska',f:g=>{B(g,lathe([[1.22,0],[1.22,.2],[1.14,.27],[0,.27]],36),PV,'#b4b4bc');const q=new THREE.Group();q.position.y=.27;g.add(q);const b=BRZ,d='#835a34',arm=(...p)=>{bar(q,ME,b,p[0],p[1],.085,.07);bar(q,ME,b,p[1],p[2],.07,.05);B(q,sph6,ME,b,...p[2],.065);B(q,sph6,ME,b,...p[1],.078)};
  B(q,lathe([[.66,.12],[.68,.2],[.55,.6],[.33,1.0],[.2,1.12]],64,.05,22),ME,b,.42,0,0);B(q,lathe([[.2,0],[.22,.12],[.28,.32],[.2,.46],[.07,.52]],24),ME,b,.42,1.08,0);B(q,lathe([[.3,0],[.36,.4],[.26,.9]],10),ME,d,.42,.2,.34,.8,1,.5);for(const s of[-1,1])B(q,sph,ME,d,.42+s*.16,.07,.12,.09,.07,.17);B(q,sph,ME,b,.42,1.8,.02,.15,.19,.16);B(q,new THREE.SphereGeometry(1,20,12,0,2*PI,0,1.7),ME,d,.42,1.84,-.05,.2,.21,.19);for(const s of[-1,1])B(q,box,ME,d,.42+s*.07,1.4,-.24,.07,.6,.02,-.12);
  for(const s of[-1,1]){bar(q,ME,b,[-.44+s*.12,.95,0],[-.44+s*.17,.5,s*.12+.04],.115,.095);bar(q,ME,d,[-.44+s*.17,.5,s*.12+.04],[-.44+s*.17,.08,s*.12],.1,.085);B(q,sph,ME,d,-.44+s*.17,.07,s*.12+.09,.095,.075,.19)}B(q,lathe([[.42,.55],[.4,.75],[.27,1.08],[.3,1.35],[.25,1.55],[.09,1.66]],32,.03,8),ME,b,-.44);B(q,torus(.275,.035),ME,d,-.44,1.09,0,1,1,1,PI/2);B(q,sph,ME,b,-.44,1.92,.02,.155,.2,.165);B(q,cyl,ME,d,-.44,2.04,0,.31,.035,.31);B(q,lathe([[.19,0],[.17,.2],[.18,.24],[0,.25]],18),ME,d,-.44,2.05,0);
  arm([-.2,1.48,.02],[.02,1.3,.2],[.2,1.28,.16]);arm([.2,1.44,.02],[.02,1.52,.12],[-.18,1.5,.12]);arm([-.68,1.48,0],[-.98,1.62,.05],[-1.02,1.95,.05]);arm([.64,1.44,0],[.86,1.2,.06],[.68,1.04,.14]);B(q,cyl,SN,SNW,-.44,2.31,0,.16,.05,.16);B(q,sph,SN,SNW,.42,2.03,-.05,.12,.05,.12);for(const x of[-.66,-.24,.24,.6])B(q,sph,SN,SNW,x,1.55,-.01,.07,.03,.08)}}};
const lampsAt=[];
{const g=new THREE.Group(),pens=new THREE.Group();
 // choinka i jarmark na wschodnim placu
 const T=26.5;{const c=['#174a32','#1d5a3b','#226845'];for(let i=0;i<9;i++){const y=1.7+i*1.28,r=3.9-i*.42,n=30-i*2;for(let k=0;k<n;k++){const a=k/n*6.283+i*.4,l=r*(.95+R()*.14);const b=B(g,con5,MT,c[(k+i)%3],T+Math.sin(a)*l*.5,y,Math.cos(a)*l*.5,.34,l*1.1,.22);b.quaternion.setFromUnitVectors(new V3(0,1,0),new V3(Math.sin(a),-.34,Math.cos(a)).normalize());if(k%2==0)B(g,sph,SN,SNW,T+Math.sin(a)*l*.72,y-.02,Math.cos(a)*l*.72,.3,.09,.3);if(k%3==0)B(g,sph6,GW,['#ffd27a','#ff5a44','#7fc4ff','#ffd27a'][(k/3+i)%4|0],T+Math.sin(a)*l*.96,y-.28,Math.cos(a)*l*.96,.1);if(k%5==1)B(g,sph,GO,['#c8232c','#e4b84e'][k%2],T+Math.sin(a)*l*.85,y-.42,Math.cos(a)*l*.85,.15)}B(g,cone,MT,c[0],T,y+.5,0,r*.62,2.3,r*.62)}B(g,cyl,MT,barkC,T,.9,0,.32,1.8,.32);B(g,lathe([[1.1,0],[1.2,.5],[1.2,.6],[0,.6]],20),WD,'#8a5a38',T);const st=new THREE.Shape();for(let i=0;i<10;i++){const a=i*PI/5+PI/2,q=i%2?.28:.68;i?st.lineTo(Math.cos(a)*q,Math.sin(a)*q):st.moveTo(q*0,q)}B(g,new THREE.ExtrudeGeometry(st,{depth:.12,bevelEnabled:false}),GW,'#ffcf66',T,14.2,-.06)}
 [[21.5,-19],[27,-20.5],[32,-17],[21.5,19],[27,20.5],[32,17],[32.3,-8.5],[32.3,8.5]].forEach(([x,z],i)=>{const o=new THREE.Group();o.position.set(x,0,z);o.rotation.y=Math.atan2(T-x,-z);g.add(o);KIND.stall.f(o,i)});
 // drzewka wzdłuż zachodniej strony, latarnie, girlandy
 for(let i=0;i<7;i++){const p=at(214+i*7.6,WID+3.4);tree(g,p.x,p.z,.95+R()*.25)}for(const[x,z]of[[20,-27],[33.5,-27],[20,27],[33.5,27]])tree(g,x,z,1);
 for(let i=0;i<18;i++){const s=i/18*LEN+9,pt=[];for(const d of[-WID-1.9,WID+1.9]){const p=at(s,d);pt.push(p);lamp1(g,p.x,p.z,p.a+PI/2);lampsAt.push(p)}
  if(i%2==0){const n=26,q=t=>[pt[0].x+(pt[1].x-pt[0].x)*t,5.3-Math.sin(t*PI)*1.15,pt[0].z+(pt[1].z-pt[0].z)*t];for(const p of pt)B(g,cyl6,ME,IRON,p.x,4.9,p.z,.03,1,.03);for(let k=0;k<n;k++){bar(g,MT,'#1b2a24',q(k/n),q((k+1)/n),.014);if(k)B(g,sph6,GW,['#ffd27a','#ff5a44','#ffd27a','#7fc4ff'][k%4],q(k/n)[0],q(k/n)[1]-.08,q(k/n)[2],.055)}if(i%4==0){const m=q(.5),o=new THREE.Group();o.position.set(m[0],m[1]-.75,m[2]);o.rotation.y=at(s).a;g.add(o);for(let k=0;k<6;k++){const a=k*PI/3;bar(o,GW,'#9fd4ff',[0,0,0],[Math.cos(a)*.55,Math.sin(a)*.55,0],.02);for(const e of[-.35,.35])bar(o,GW,'#9fd4ff',[Math.cos(a)*.33,Math.sin(a)*.33,0],[Math.cos(a+e)*.5,Math.sin(a+e)*.5,0],.015)}}}}
 // mieszkańcy: pingwiny na chodniku
 const sc=['#e2453c','#2f6bb5','#2c8258','#e8b23a','#8a4a9c'],ht=['#2f6bb5',null,'#c8232c','#2c8258',null];const proto=sc.map((c,i)=>penguin(c,ht[i],false));for(let i=0;i<18;i++){const s=R()*LEN,d=(R()<.5?-1:1)*(WID+2.4+R()*1.2),p=at(s,d),o=proto[i%5].g.clone(true);o.position.set(p.x,0,p.z);o.rotation.y=p.a+(d<0?PI/2*-1:PI/2)*-1+PI*0+(R()-.5)*.8;o.scale.setScalar(.8+R()*.3);pens.add(o)}
 [[23.4,-15.6],[28,-16.5],[24,15.5],[29,16],[29,-6.5]].forEach(([x,z],i)=>{const o=proto[i].g.clone(true);o.position.set(x,0,z);o.rotation.y=Math.atan2(x-T,z);pens.add(o)});
 // brama startowa
 const p=at(0),o=new THREE.Group();o.position.set(p.x,0,p.z);o.rotation.y=p.a;g.add(o);for(const s of[-1,1]){const x=s*(WID+.75);for(const z of[-.35,.35])B(o,box,WD,'#8a5a38',x,3,z,.26,6,.26);for(let y=.8;y<6;y+=1.3)B(o,box,WD,'#a8683e',x,y,0,.16,.12,.95,0,0,0);B(o,box,PV,'#aaa',x,.2,0,.8,.4,1.3);B(o,box,SN,SNW,x,.44,0,.75,.1,1.25);wreath(o,x,4.3,-.52,.38)}
 const sm=std({map:tx(cv(2048,256,(c,w,h)=>{const k=c.createLinearGradient(0,0,0,h);k.addColorStop(0,'#26345f');k.addColorStop(1,'#151d3a');c.fillStyle=k;c.fillRect(0,0,w,h);c.strokeStyle='#d8b36a';c.lineWidth=7;c.strokeRect(18,18,w-36,h-36);c.fillStyle='#f6e2b2';c.font='700 138px Georgia,"Times New Roman",serif';c.textAlign='center';c.textBaseline='middle';if('letterSpacing'in c)c.letterSpacing='16px';c.fillText('RYNEK SZAMOTUŁY',w/2,h/2+8)}),true,false),roughness:.5,emissive:0xffffff,emissiveIntensity:.25});sm.emissiveMap=sm.map;
 for(const q of[0,1])B(o,pln,sm,'#fff',0,5.7,q?.29:-.29,12.4,1.55,1,0,q?0:PI);B(o,box,WD,'#6b4329',0,5.7,0,13.6,1.8,.54);B(o,cyl,SN,SNW,0,6.66,0,.16,13.7,.4,0,0,PI/2);icicles(o,-6.6,6.6,4.82,-.2,34);for(let i=0;i<34;i++)B(o,sph6,GW,['#ffd27a','#ff5a44','#ffd27a','#7fc4ff'][i%4],-6.6+i*.4,4.78-Math.abs(Math.sin(i*.7))*.12,-.33,.06);
 for(const src of[g,pens]){const S=Array.from({length:8},()=>new THREE.Group());for(const c of[...src.children])S[((Math.atan2(c.position.x,c.position.z)/PI+1)*4|0)%8].add(c);S.forEach(s=>scene.add(bake(s)))}
 const l=new THREE.Mesh(new THREE.PlaneGeometry(WID*2+.4,1.3),std({vertexColors:false,transparent:true,opacity:.85,map:tx(cv(512,64,(c,w)=>{for(let x=0;x<32;x++)for(let y=0;y<4;y++){c.fillStyle=(x+y)%2?'#1c2350':'#f4f4f8';c.fillRect(x*16,y*16,16,16)}}),true,false),roughness:.4}));l.position.set(p.x,.016,p.z);l.rotation.set(-PI/2,0,p.a);l.receiveShadow=true;flatG.add(l)}
// poświaty latarń i plamy światła
const haloM=new THREE.PointsMaterial({map:soft('255,190,110',.55),size:2.6,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),poolM=new THREE.MeshBasicMaterial({map:soft('255,170,86',.8),transparent:true,opacity:.4,blending:THREE.AdditiveBlending,depthWrite:false}),aoM=new THREE.MeshBasicMaterial({map:soft('14,20,44',1),transparent:true,opacity:.55,depthWrite:false});
{const h=[],g=new THREE.Group(),m=new THREE.MeshBasicMaterial();for(const p of lampsAt){for(const s of[-1,1])h.push(p.x+Math.cos(p.a+PI/2)*.6*s,4.1,p.z-Math.sin(p.a+PI/2)*.6*s);B(g,pln,poolM,'#fff',p.x,.05,p.z,10,10,1,-PI/2)}
 for(let i=0;i<60;i++){const p=at(i/60*LEN,WID+5.2);B(g,pln,poolM,'#fff',p.x,.055,p.z,6,4,1,-PI/2,0,p.a)}B(g,pln,poolM,'#fff',26.5,.06,0,24,30,1,-PI/2);
 const b=bake(g,false);b.children.forEach(o=>{o.receiveShadow=false;o.renderOrder=2});scene.add(b);const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(h,3));scene.add(new THREE.Points(q,haloM))}
function applySky(v,i){skyU.a.value.set(v.sky[0]);skyU.m.value.set(v.sky[1]);skyU.b.value.set(v.sky[2]);skyU.s.value.set(...v.dir).normalize();skyU.sc.value.set(v.sc).multiplyScalar(v.sk2);skyU.cl.value=v.cl;skyU.st.value=v.st;skyU.disc.value=v.disc;scene.environment=envFor(i);scene.fog.color.set(v.fogC);scene.fog.near=v.fog[0];scene.fog.far=v.fog[1];
 hemi.intensity=v.hemi;hemi.color.set(v.hc);hemi.groundColor.set(v.gnd);sun.intensity=v.sun;sun.color.set(v.sunC);sunD.set(...v.dir).normalize();if(sunD.y<.32){sunD.y=.32;sunD.normalize()}GL.emissiveIntensity=v.lit;haloM.opacity=v.halo;poolM.opacity=v.halo*.42;tree2.intensity=v.pt*1.5;tree2.position.set(26.5,6,0);lamp2.intensity=v.pt;renderer.toneMappingExposure=v.exp;if(bloom)bloom.strength=v.bloom;snowG.setDrawRange(0,snowCount(v))}
const snowCount=v=>v.snow>1?1500:420,sunD=new V3();
// ---------- KOŃCOWY OBRAZ: odbicia, poświata, winieta ----------
let composer=null,bloom=null,Q=2;
try{const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});composer=new THREE.EffectComposer(renderer,rt);composer.addPass(new THREE.RenderPass(scene,cam));bloom=new THREE.UnrealBloomPass(new THREE.Vector2(256,256),.4,.55,1.05);composer.addPass(bloom);
 composer.addPass(new THREE.ShaderPass(new THREE.ShaderMaterial({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;vec2 q=u-.5;c*=1.-dot(q,q)*.55;float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,1.0);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'}),'tDiffuse'))}catch(e){composer=null}
const refl=new THREE.Matrix4(),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
function render3d(){refU.rOn.value=Q>0?1:0;if(Q>0){rc.fov=cam.fov;rc.aspect=cam.aspect;rc.near=cam.near;rc.far=cam.far;rc.projectionMatrix.copy(cam.projectionMatrix);rc.position.set(cam.position.x,-cam.position.y,cam.position.z);rc.up.set(0,-1,0);rc.lookAt(camL.x,-camL.y,camL.z);rc.updateMatrixWorld();refU.tM.value.multiplyMatrices(bias,rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  flatG.visible=false;snow.visible=false;const a=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(refT);renderer.clear();renderer.render(scene,rc);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=a;flatG.visible=snow.visible=true}
 if(composer&&Q>0)composer.render();else renderer.render(scene,cam)}
const M={white:std({vertexColors:false,color:0xf2f6ff}),gold:std({vertexColors:false,color:0xffc933,metalness:.6,roughness:.3}),fin:std({vertexColors:false,color:0xff8a2e})};
const mesh=(g,m,p,x,y,z,s)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.setScalar(s);p.add(o);return o};
// ---------- STAN GRY ----------
const P={x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,i:0,u:0,d:0,air:false,buf:0,coy:0,inv:0,hearts:3,time:0,lean:0,back:0,sp:0};
let frozen=0,slow=0,frames=0;const trP=[],inp={f:0,t:0,jump:false};let V=null,mode='menu',W=null,L=0,camYaw=0;const camP=new THREE.Vector3(),camL=new THREE.Vector3();
function build(i){if(W){scene.remove(W.g);W.g.traverse(o=>{if(o.geometry&&o.userData.own)o.geometry.dispose()})}
 L=i;const v=LEVELS[i],g=new THREE.Group();scene.add(g);applySky(v,i);
 W={g,obs:[],fish:[],sk:[],parts:[],lap:1,n:0,gold:0,seen:new Set()};
 PROPS.forEach(([s,d,k,min],n)=>{if(min>i)return;const K=KIND[k],p=at(s,d),src=new THREE.Group();K.f(src,n);const o=bake(src);o.children.forEach(c=>c.userData.own=1);o.position.set(p.x,0,p.z);let r=p.a;if(K.side)r+=Math.PI/2;if(K.face)r+=k=='stall'?(d<0?Math.PI/2*-1:Math.PI/2):Math.PI;if(k=='snowman')r+=Math.PI;o.rotation.y=r;g.add(o);
  const cs=(K.off||[0]).map(q=>({x:p.x+Math.sin(r)*q,z:p.z+Math.cos(r)*q}));W.obs.push({s,d,k,K,cs,r:K.r})});
 const cols=[['#2f6bb5','#c8232c'],['#2c8258','#e8b23a'],['#e8b23a','#2f6bb5']];
 for(let n=0;n<v.sk;n++){const o=penguin(...cols[n],true);g.add(o.g);W.sk.push({o,s:45+n*(LEN-60)/v.sk,d:0,ph:n*1.7,dir:n%2?1:-1,v:n%2?4.5:3.2,x:0,z:0,hit:0})}
 P.hearts=3;P.time=0;place(-4);spawnFish();hud()}
function place(s,d=0){const p=at(s,d);P.x=p.x;P.z=p.z;P.y=0;P.vx=P.vy=P.vz=0;P.yaw=camYaw=p.a;P.u=s;P.i=near(p.x,p.z).i;P.d=d;P.air=false;P.back=0;trP.length=0;snap()}
function spawnFish(){W.fish.forEach(f=>W.g.remove(f.g));W.fish=[];const add=(s,d,y,gold)=>{for(const o of W.obs){if(gold)break;const ds=Math.abs(o.s-s),w=o.r+1.15;if(ds<w+(o.K.off?1.2:0)&&Math.abs(d-o.d)<w)d=o.d+(o.d>0?-1:1)*w}d=Math.max(-5.3,Math.min(5.3,d));const p=at(s,d),g=(gold?fishB:fishA).clone();g.position.set(p.x,y,p.z);W.g.add(g);W.fish.push({g,x:p.x,z:p.z,y,s,d,gold,ph:Math.random()*6})};
 const rf=V?seeded(V.seed+V.wave*7919):Math.random,G=6,step=(LEN-30)/G;for(let i=0;i<G;i++){const s=16+i*step+rf()*(step-22),d=(rf()*2-1)*4,k=(rf()*2-1)*1.1;for(let n=0;n<4;n++)add(s+n*3.2,Math.max(-5,Math.min(5,d+k*n)),.95,false)}
 const b=W.obs.filter(o=>o.K.h<1.2);const o=b[((V?V.wave:W.lap)*3+L)%b.length];add(o.s,o.d,2.1,true)}
function hurt(what){if(P.inv>0)return;if(V){const k=Math.min(2,W.n);W.n-=k;P.inv=1.8;snd.hurt();hud();toast('Uwaga na '+what+'!'+(k?' Tracisz ryby: '+k:''));return}P.hearts--;W.hit=true;P.inv=1.8;snd.hurt();hud();if(P.hearts<=0){mode='lost';panel('Koniec jazdy','Ostatnie zderzenie: '+what+'. Złapane ryby: '+W.n+'. Spróbuj jeszcze raz.','Od nowa')}else toast('Uwaga na '+what+'!')}
function moveSk(k,dt){k.s+=k.dir*k.v*dt;if(V&&!V.host){const t=V.sk?.[W.sk.indexOf(k)];if(t){k.s+=(t.s-k.s)*Math.min(1,dt*4);k.d+=(t.d-k.d)*Math.min(1,dt*6)}}else{const ms=((k.s%LEN)+LEN)%LEN;let td=Math.sin(W.t*.5+k.ph)*3.6;for(const o of W.obs){let ds=(o.s-ms)*k.dir;if(ds>-3&&ds<8&&Math.abs(td-o.d)<o.r+1.4)td=o.d+(o.d>0?-1:1)*(o.r+1.4)}if(!V){let g=P.u%LEN-ms;if(g>LEN/2)g-=LEN;if(g<-LEN/2)g+=LEN;if(Math.abs(g)<14&&Math.abs(td-P.d)<2.2)td=Math.max(-5.2,Math.min(5.2,P.d+(k.d>P.d?2.4:-2.4)))}k.d+=(td-k.d)*Math.min(1,dt*1.3);}const p=at(k.s,k.d);k.x=p.x;k.z=p.z;k.a=p.a+(k.dir<0?Math.PI:0);k.hit-=dt;}
function step(dt){P.time+=dt;P.inv-=dt;P.buf-=dt;P.coy-=dt;W.t=(W.t||0)+dt;
 let fx=Math.sin(P.yaw),fz=Math.cos(P.yaw),fw=P.vx*fx+P.vz*fz;
 P.yaw+=inp.t*(P.air?1.5:2.35)*dt;fx=Math.sin(P.yaw);fz=Math.cos(P.yaw);fw=P.vx*fx+P.vz*fz;let lx=P.vx-fx*fw,lz=P.vz-fz*fw;
 if(!P.air){const g=Math.exp(-dt*2.6);lx*=g;lz*=g;if(inp.f>0)fw+=(14*inp.f-fw)*Math.min(1,dt*(fw<14*inp.f?.95:.3));else if(inp.f<0)fw+=((fw>.3?0:-2.5)-fw)*dt*2.6;else fw*=Math.exp(-dt*.28)}
 P.vx=fx*fw+lx;P.vz=fz*fw+lz;P.sp=Math.hypot(P.vx,P.vz);P.slip=Math.hypot(lx,lz);
 P.lean+=(-inp.t*Math.min(1,P.sp/9)*.38-P.lean)*Math.min(1,dt*7);
 P.x+=P.vx*dt;P.z+=P.vz*dt;
 if(P.buf>0&&P.coy>0){P.vy=9.6;P.air=true;P.buf=P.coy=0;snd.jump()}
 if(P.air){P.vy-=24*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.air=false;puff(P.x,0,P.z,6,M.white)}}else P.coy=.12;
 // bandy ze śniegu
 let q=near(P.x,P.z,P.i);const lim=WID-.55;if(Math.abs(q.d)>lim){const s=Math.sign(q.d),nx=-Math.cos(q.a)*s,nz=Math.sin(q.a)*s,o=Math.abs(q.d)-lim;P.x-=nx*o;P.z-=nz*o;const vn=P.vx*nx+P.vz*nz;if(vn>0){P.vx-=nx*vn*1.25;P.vz-=nz*vn*1.25;const k=Math.exp(-dt*.9);P.vx*=k;P.vz*=k;if(vn>3)puff(P.x,.2,P.z,5,M.white);let e=q.a-P.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));if(Math.abs(e)<1.7)P.yaw+=e*dt*3}q=near(P.x,P.z,q.i)}
 P.i=q.i;P.d=q.d;let du=q.s-((P.u%LEN)+LEN)%LEN;if(du>LEN/2)du-=LEN;if(du<-LEN/2)du+=LEN;P.u+=du;
 P.back=du<-.012?P.back+dt:0;if(P.back>1.4){P.back=0;toast('Zawróć, jedziesz pod prąd')}
 if(P.u>=W.lap*LEN){if(W.lap>=LAPS)return V?vFinish():finish();W.lap++;if(V)return vLap();const hp=P.hearts<3;if(hp)P.hearts++;spawnFish();snd.flag();toast((W.lap==LAPS?'Ostatnie okrążenie!':'Okrążenie '+W.lap)+(hp?' Serce odzyskane':''));hud()}
 // przeszkody
 for(const o of W.obs){if(P.y>o.K.h-.12)continue;for(const c of o.cs){const dx=P.x-c.x,dz=P.z-c.z,l=Math.hypot(dx,dz),m=o.r+.38;if(l<m&&l>0){const nx=dx/l,nz=dz/l;P.x=c.x+nx*m;P.z=c.z+nz*m;const vn=P.vx*nx+P.vz*nz;if(vn<0){P.vx-=nx*vn*1.6;P.vz-=nz*vn*1.6;if(vn<-3.2){puff(c.x+nx*o.r,.8,c.z+nz*o.r,8,M.white);hurt(o.K.n);if(mode!='play')return}}}}
  if(o.K.tag&&!W.seen.has(o.k)&&Math.abs(o.s-q.s)<11){W.seen.add(o.k);if(P.inv<=0)toast(o.K.tag)}}
 bump();for(const k of W.sk){moveSk(k,dt);
  const dx=P.x-k.x,dz=P.z-k.z,l=Math.hypot(dx,dz);if(l<.95&&P.y<1.6&&l>0){P.x=k.x+dx/l*.95;P.z=k.z+dz/l*.95;P.vx=P.vx*.35+dx/l*4;P.vz=P.vz*.35+dz/l*4;hurt('innego łyżwiarza');if(mode!='play')return}}
 for(const f of W.fish)if(!f.got){const x=f.x-P.x,y=f.y-P.y-.85,z=f.z-P.z;if(x*x+y*y+z*z<(f.gold?1.5:1.7)){if(V){grab(f);continue}f.got=true;f.g.visible=false;puff(f.x,f.y,f.z,7,f.gold?M.gold:M.fin);if(f.gold){W.gold++;W.n+=5;snd.gold();toast('Złota ryba! 5 ryb naraz')}else{W.n++;snd.fish(W.n)}if(W.n>=LEVELS[L].need&&!W.ok){W.ok=true;toast('Masz dość ryb! Dojedź do mety')}hud()}}
}
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function finish(){const need=LEVELS[L].need,ok=W.n>=need;mode='won';const s=ok?1+(W.n>=need+14)+!W.hit:0;if(ok){snd.win();save.open=Math.max(save.open,Math.min(L+1,2))}save.best[L]=Math.max(save.best[L]||0,W.n);store();const l=L==2;
 if(ok){sel=l?0:L+1;panel(l?'Rynek zdobyty!':'Trasa zaliczona!',`Ryby: ${W.n}, w tym złotych trafień: ${W.gold}. Czas ${mmss(P.time)}. Gwiazdki: ${s} z 3.`+(s<3?` Pełne trzy są za ${need+14} ryb i jazdę bez utraty serca.`:''),l?'Zagraj od początku':'Następna trasa')}
 else{sel=L;panel('Za mało ryb',`Masz ${W.n}, a potrzeba ${need}. Złota ryba nad ławką lub donicą liczy się za 5.`,'Jeszcze raz')}}
// ---------- EFEKTY I RYSOWANIE ----------
function puff(x,y,z,n,m){for(let i=0;i<n;i++){const o=mesh(sph,m,W.g,x,y+.1,z,.07+Math.random()*.09);o.castShadow=false;W.parts.push({o,l:.55,v:[(Math.random()-.5)*5,2+Math.random()*3,(Math.random()-.5)*5]})}}
const TN=70,trG=new THREE.BufferGeometry(),trA=new Float32Array(TN*6);{const ix=[];for(let i=0;i<TN-1;i++){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}trG.setIndex(ix)}trG.setAttribute('position',new THREE.BufferAttribute(trA,3));
const trail=[-1,1].map(s=>{const o=new THREE.Mesh(trG,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,side:DS,depthWrite:false}));o.frustumCulled=false;o.position.y=.02;scene.add(o);return o})[0];
let tt;function toast(s){$('toast').textContent=s;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),1700)}
const heart=o=>`<svg viewBox="0 0 24 22"><path d="M12 21C-6 9 5-3 12 5c7-8 18 4 0 16z" fill="${o?'#ff5a4e':'#e5d3c8'}"/></svg>`;
function hud(){if(V?.on){$('fc').textContent='Ty '+W.n;$('fish').setAttribute('aria-label','Twoje ryby: '+W.n);$('hearts').textContent='Rywal '+V.n;$('hearts').setAttribute('aria-label','Ryby rywala: '+V.n);$('lap').textContent='Okr. '+W.lap+'/'+LAPS;return}const n=LEVELS[L].need;$('fc').textContent=W.n+' / '+n;$('fish').setAttribute('aria-label','Ryby '+W.n+', potrzeba '+n);$('hearts').innerHTML=[1,2,3].map(i=>heart(i<=P.hearts)).join('');$('hearts').setAttribute('aria-label','Serca: '+P.hearts);$('lap').textContent='Okr. '+W.lap+'/'+LAPS}
const mc=$('map').getContext('2d');
function mini(){const X=x=>116+x*1.75,Z=z=>92+z*1.75,g=mc;g.clearRect(0,0,232,184);g.lineJoin='round';g.strokeStyle='#8fc4e8';g.lineWidth=WID*3.5;g.beginPath();for(let i=0;i<SMP;i+=6)g.lineTo(X(SP[i].x),Z(SP[i].z));g.closePath();g.stroke();
 const dot=(x,z,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(X(x),Z(z),r,0,7);g.fill()};W.obs.forEach(o=>dot(o.cs[0].x,o.cs[0].z,3.4,'#5a4a55'));W.fish.forEach(f=>f.got||dot(f.x,f.z,3.6,f.gold?'#ffb800':'#ff5a4e'));W.sk.forEach(k=>dot(k.x,k.z,4,'#2f6bb5'));if(V?.on){dot(V.x,V.z,8.5,'#fff');dot(V.x,V.z,6.5,V.host?'#2f6bb5':'#e2453c')}dot(P.x,P.z,8.5,'#fff');dot(P.x,P.z,6.5,V?.on?(V.host?'#e2453c':'#2f6bb5'):'#1c2350')}
function snap(){camP.set(P.x-Math.sin(camYaw)*7,P.y+3.7,P.z-Math.cos(camYaw)*7);camL.set(P.x,1.2,P.z)}
let mt=0;
function draw(dt,time){me.g.position.set(P.x,P.y,P.z);me.g.rotation.y=P.yaw;me.g.visible=mode!='play'||P.inv<=0||Math.floor(P.inv*12)%2==0;skate(me,dt,time,mode=='play'?P.sp:0,P.lean,P.air);drawRival(dt,time);
 for(const k of W.sk){if(mode!='play'&&!k.x){const p=at(k.s,k.d);k.x=p.x;k.z=p.z;k.a=p.a}k.o.g.position.set(k.x,0,k.z);k.o.g.rotation.y=k.a||0;skate(k.o,dt,time,k.v*1.6,0,false)}
 for(const f of W.fish)if(!f.got){f.g.position.y=f.y+Math.sin(time*2.5+f.ph)*.12;f.g.rotation.y=time*1.8+f.ph}
 W.parts=W.parts.filter(q=>{q.l-=dt;q.v[1]-=12*dt;q.o.position.x+=q.v[0]*dt;q.o.position.y+=q.v[1]*dt;q.o.position.z+=q.v[2]*dt;if(q.l<0){W.g.remove(q.o);return false}return true});
 if(mode=='play'&&!P.air&&P.slip>3.2&&Math.random()<.5)puff(P.x,0,P.z,1,M.white);
 trP.unshift([P.x,P.z,P.yaw,P.air]);if(trP.length>TN)trP.pop();for(let i=0;i<TN;i++){const p=trP[Math.min(i,trP.length-1)],w=p[3]?0:.16*(1-i/TN);trA.set([p[0]-Math.cos(p[2])*w,0,p[1]+Math.sin(p[2])*w,p[0]+Math.cos(p[2])*w,0,p[1]-Math.sin(p[2])*w],i*6)}trG.attributes.position.needsUpdate=true;
 if(mode=='menu'){const wide=innerWidth>=860,tall=innerHeight>innerWidth,a=P.yaw+.42+Math.sin(time*.22)*.12,r=tall?6.4:4.9;camP.set(P.x+Math.sin(a)*r,1.55,P.z+Math.cos(a)*r);const o=wide?1.35:0;camL.set(P.x+Math.cos(a)*o*-1,wide?1.2:tall?-.55:-.35,P.z+Math.sin(a)*o)}
 else{camYaw+=(P.yaw-camYaw)*(1-Math.exp(-dt*4.5));const s=Math.sin(camYaw),c=Math.cos(camYaw),r=7+P.sp*.09;camP.set(P.x-s*r,camP.y+(P.y*.5+3.3-camP.y)*Math.min(1,dt*6),P.z-c*r);camL.set(P.x+s*4,1.45+P.y*.4,P.z+c*4)}
 cam.position.copy(camP);cam.lookAt(camL);sky.position.copy(cam.position);{const q=68/2048,f=11,X=Math.round((P.x+Math.sin(camYaw)*f)/q/8)*q*8,Z=Math.round((P.z+Math.cos(camYaw)*f)/q/8)*q*8;sun.target.position.set(X,0,Z);sun.position.set(X,0,Z).addScaledVector(sunD,75)};lamp2.position.set(P.x+Math.sin(camYaw)*3-Math.cos(camYaw)*3,5,P.z+Math.cos(camYaw)*3+Math.sin(camYaw)*3);
 snow.position.set(P.x-20,-1,P.z-20);const w=LEVELS[L].snow;for(let i=0;i<snowCount(LEVELS[L]);i++){const j=i*3;sp[j+1]-=dt*(1.4+w);sp[j]+=dt*(w>1?6:.5);if(sp[j+1]<0)sp[j+1]=22;if(sp[j]>40)sp[j]=0}snowG.attributes.position.needsUpdate=true;
 render3d();if((mt+=dt)>.08&&mode=='play'){mt=0;mini()}}
function size(){const w=innerWidth,h=innerHeight,pr=Math.min(devicePixelRatio||1,[1.1,1.25,1.75][Q]);renderer.setPixelRatio(pr);renderer.setSize(w,h,false);if(composer){composer.setPixelRatio(pr);composer.setSize(w,h)}const k=Q>1?.6:.4;refT.setSize(Math.max(64,w*pr*k|0),Math.max(64,h*pr*k|0));frozen=0;cam.aspect=w/h;cam.fov=w<h?74:62;cam.updateProjectionMatrix()}
if(save.q!=null)Q=save.q;addEventListener('resize',size);size();const qb=()=>{$('q').textContent='Grafika: '+(save.q==null?'automatyczna':['oszczędna','średnia','wysoka'][save.q])};qb();$('q').onclick=()=>{save.q=save.q==null?2:save.q>0?save.q-1:null;Q=save.q??2;slow=frames=0;store();qb();size()};
// ---------- MENU ----------
let sel=Math.min(save.open,2);
function levels(){$('levels').innerHTML=LEVELS.map((l,i)=>`<button id="lv${i}" ${i>save.open?'disabled':''} aria-pressed="${i==sel}">${l.name}<small>${i>save.open?'zamknięta':save.best[i]?'rekord: '+(save.best[i]|0):'cel: '+l.need+' ryb'}</small></button>`).join('');
 LEVELS.forEach((l,i)=>$('lv'+i).onclick=()=>{sel=i;build(i);mode='menu';$('ttl').textContent='Rybobranie w Szamotułach';$('msg').textContent='Trzy okrążenia, cel: '+l.need+' ryb.';$('go').textContent='Jedź';levels()})}
const show=on=>{$('panel').hidden=on;$('hud').hidden=$('touch').hidden=$('map').hidden=!on};
function panel(t,m,b){$('ttl').textContent=t;$('msg').textContent=m;$('go').textContent=b;levels();show(false);inp.f=inp.t=0;inp.jump=false;held.clear();stick.reset()}
function play(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}
 if(mode!='pause'){build(sel);trP.length=0;toast('Złap '+LEVELS[L].need+' ryb w 3 okrążenia')}
 mode='play';snap();show(true);mini();document.activeElement?.blur()}
function pause(){if(V){held.clear();sync();stick.reset();return}if(mode=='play'){mode='pause';sel=L;panel('Pauza','Ryby: '+W.n+' z potrzebnych '+LEVELS[L].need+'. Okrążenie '+W.lap+' z '+LAPS+'.','Jedź dalej')}}
$('go').onclick=play;$('pause').onclick=()=>V?askLeave():pause();
const mu=()=>{$('mute').innerHTML='<svg viewBox="0 0 26 22" fill="none" stroke="#1c2350" stroke-width="2.5" stroke-linecap="round"><path d="M2 8h4l6-5v16l-6-5H2z" fill="#1c2350"/><path d="'+(save.mute?'M17 8l6 6M23 8l-6 6':'M17 8q3 3 0 6M20 4q7 7 0 14')+'"/></svg>';$('mute').setAttribute('aria-label',save.mute?'Włącz dźwięk':'Wyłącz dźwięk')};mu();$('mute').onclick=()=>{save.mute=!save.mute;store();mu();$('mute').blur()};
// ---------- STEROWANIE ----------
const held=new Set(),K={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',Space:'j'};
const sync=()=>{inp.t=held.has('l')-held.has('r');inp.f=held.has('u')-held.has('d');inp.jump=held.has('j')};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if((e.code=='KeyP'||e.code=='Escape')&&!e.repeat){V?.on?mode!='menu'&&!V.over&&askLeave():mode=='play'?pause():mode=='pause'&&play();return}const k=K[e.code];if(!k||mode!='play')return;e.preventDefault();if(k=='j'&&!e.repeat)P.buf=.15;held.add(k);sync()});
addEventListener('keyup',e=>{const k=K[e.code];if(k&&held.delete(k))sync()});
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>document.hidden&&pause());
const touchOn=()=>document.body.classList.add('t');if(matchMedia('(pointer:coarse)').matches)touchOn();addEventListener('touchstart',touchOn,{passive:true});
const stick={id:null,reset(){this.id=null;$('nub').style.transform=''}};
const mv=e=>{if(e.pointerId!==stick.id)return;const b=$('stick').getBoundingClientRect();let x=(e.clientX-b.left-66)/50,y=(e.clientY-b.top-66)/50;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}$('nub').style.transform=`translate(${x*40}px,${y*40}px)`;inp.t=Math.abs(x)<.15?0:-x;inp.f=y>.6?-1:y<-.1?Math.min(1,-y*1.6):.55};
$('stick').onpointerdown=e=>{stick.id=e.pointerId;$('stick').setPointerCapture(e.pointerId);mv(e)};$('stick').onpointermove=mv;
$('stick').onpointerup=$('stick').onpointercancel=()=>{stick.reset();inp.f=inp.t=0};
$('jump').onpointerdown=e=>{e.preventDefault();P.buf=.15};
// ---------- GRA WE DWOJE PRZEZ INTERNET ----------
// Przeglądarki łączą się bezpośrednio (WebRTC). Serwer PeerJS służy tylko do odnalezienia się po kodzie pokoju.
// Własny serwer PeerJS lub TURN można podać w pliku lib/siec.js.
// Gospodarz rozstrzyga: kto złapał rybę, kiedy pojawiają się nowe, kto był pierwszy i kiedy koniec.
const TITLE='Rybobranie w Szamotułach',BONUS=5,CODE=/^[A-HJ-NP-Z2-9]{6}$/,ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',PFX='rybobranie-szamotuly-1-';
const seeded=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const num=(v,lo,hi)=>typeof v=='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):0;
const send=m=>{if(V?.conn?.open)V.conn.send(m)};
const tag=(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx(cv(256,80,(g,w,h)=>{g.fillStyle='#1c2350';g.beginPath();g.moveTo(40,4);g.arcTo(252,4,252,76,34);g.arcTo(252,76,4,76,34);g.arcTo(4,76,4,4,34);g.arcTo(4,4,252,4,34);g.fill();g.fillStyle='#fff8f0';g.font='700 44px "Baloo 2","Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Rywal',w/2,h/2+3)}),true,false),fog:false,depthWrite:false}));s.scale.set(1.35,.42,1);s.visible=false;scene.add(s);return s})();

function duo(title,text,buttons,extra){const D=$('duo');D.replaceChildren();const add=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;D.append(e);return e};add('h1','',title);add('p','',text);extra?.(add,D);for(const[l,f,c]of buttons){const b=add('button',c||'big',l);b.onclick=f}$('panel').hidden=true;D.hidden=false}
const wake=()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}};
function closeNet(){const v=V;V=null;if(!v)return;clearInterval(v.iv);clearTimeout(v.to);clearTimeout(v.endT);v.dead=true;try{v.conn?.close()}catch(e){}try{v.peer?.destroy()}catch(e){}}
function leave(){closeNet();me=pA;pB.g.visible=tag.visible=false;$('duo').hidden=true;build(sel);mode='menu';panel(TITLE,'Trzy okrążenia rynku na łyżwach. Łap ryby i omijaj wszystko, co stoi na lodzie.','Jedź')}
const back=['Wróć do menu',leave,'soft'];
function fail(t,m){closeNet();mode='menu';me=pA;pB.g.visible=tag.visible=false;show(false);duo(t,m,[['Spróbuj jeszcze raz',duoMenu],back])}

function duoMenu(code){closeNet();mode='menu';const given=typeof code=='string'?code:'';
 duo('Gra we dwoje','Jedna osoba tworzy pokój i wysyła link, druga wchodzi. Ścigacie się przez 3 okrążenia o te same ryby. Zderzenie zabiera 2 ryby, a pierwsza osoba na mecie dostaje 5.',
  given?[['Dołącz do gry',()=>join(given)],['Utwórz własny pokój',host,'soft'],back]:[['Utwórz pokój',host],back],
  given?null:add=>{const l=add('label','','Masz kod od drugiej osoby?');l.htmlFor='kod';const r=add('div','wiersz'),i=document.createElement('input'),b=document.createElement('button');i.id='kod';i.maxLength=6;i.autocomplete='off';i.placeholder='np. K7RYBA';i.spellcheck=false;b.textContent='Dołącz';const go=()=>{const c=i.value.trim().toUpperCase();CODE.test(c)?join(c):(i.setAttribute('aria-invalid','true'),i.focus())};b.onclick=go;i.onkeydown=e=>{e.stopPropagation();if(e.key=='Enter')go()};r.append(i,b)})}

function open_(isHost,id){wake();closeNet();if(!window.Peer||!window.RTCPeerConnection){fail('Brak połączenia','Ta przeglądarka nie obsługuje gry we dwoje albo biblioteka się nie wczytała.');return null}
 const v=V={host:isHost,on:false,L:Math.min(sel,2),wave:1,seed:1,buf:[],n:0,lap:1,sk:null,seen:0};
 v.peer=id?new Peer(id,window.SIEC||{}):new Peer(window.SIEC||{});
 v.peer.on('error',e=>{if(v.dead||v.conn?.open)return;if(e.type=='unavailable-id')return host();
  if(e.type=='peer-unavailable')return fail('Nie ma takiego pokoju','Sprawdź kod. Pokój działa tylko wtedy, gdy druga osoba ma otwartą stronę z czekającą grą.');
  fail('Nie udało się połączyć','Serwer, który łączy graczy, nie odpowiada albo sieć go blokuje. Spróbuj ponownie za chwilę.')});
 v.peer.on('disconnected',()=>{if(!v.dead&&!v.conn?.open)setTimeout(()=>{if(!v.dead&&v.peer.disconnected&&!v.peer.destroyed)v.peer.reconnect()},1500)});return v}

function link(code){let u=new URL(location.href);u.hash='pokoj-'+code;try{if(parent!==window){const p=new URL(parent.location.href);if(p.searchParams.has('gra')){p.searchParams.set('pokoj',code);u=p}}}catch(e){}return u.href}
function host(){const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>ABC[b%32]).join(''),v=open_(true,PFX+code);if(!v)return;
 duo('Tworzę pokój…','To potrwa chwilę.',[back]);
 v.peer.on('open',()=>{if(v.dead||v.conn)return;const url=link(code);duo('Zaproś drugą osobę','Wyślij link albo podyktuj kod. Nie zamykaj tej strony, gra zacznie się, gdy ktoś dołączy.',[back],add=>{add('div','kod',code);const r=add('div','wiersz'),i=document.createElement('input'),b=document.createElement('button');i.readOnly=true;i.value=url;i.id='link';i.setAttribute('aria-label','Link do pokoju');b.textContent=navigator.share?'Wyślij':'Kopiuj';b.onclick=async()=>{try{if(navigator.share)await navigator.share({title:TITLE,url});else{await navigator.clipboard.writeText(url);b.textContent='Skopiowano'}}catch(e){if(e.name=='AbortError')return;i.focus();i.select();b.textContent='Skopiuj ręcznie'}};r.append(i,b);add('p','czeka','Czekam na drugą osobę…')})});
 v.peer.on('connection',c=>{if(v.conn){c.on('open',()=>{c.send({t:'full'});setTimeout(()=>c.close(),500)});return}v.conn=c;wire(v,c)})}
function join(code){const v=open_(false);if(!v)return;duo('Łączę…','Szukam pokoju '+code+'.',[back]);
 v.to=setTimeout(()=>{if(!v.dead&&!v.conn?.open)fail('Nie udało się połączyć','Wasze sieci nie pozwalają na bezpośrednie połączenie. Najczęściej pomaga zmiana sieci, np. domowe Wi-Fi zamiast internetu komórkowego.')},20000);
 v.peer.on('open',()=>{if(v.dead||v.conn)return;v.conn=v.peer.connect(PFX+code,{reliable:true,serialization:'json'});wire(v,v.conn)})}

function wire(v,c){c.on('open',()=>{if(v.dead)return;clearTimeout(v.to);v.seen=performance.now();v.iv=setInterval(()=>tick(v),50);lobby()});
 c.on('data',m=>{if(!v.dead&&m&&typeof m=='object'){v.seen=performance.now();recv(v,m)}});
 const gone=()=>{if(v.dead)return;if(v.host&&!v.iv){v.conn=null;return}lost()};c.on('close',gone);c.on('error',gone)}
const lost=()=>fail('Rywal się rozłączył','Druga osoba zamknęła grę albo straciła internet.');
function lobby(){const v=V;me=v.host?pA:pB;show(false);mode='menu';if(v.host)duo('Połączono!','Wybierz trasę i zacznijcie. Jedziesz w czerwonym szaliku.',[['Start',startMatch],['Zakończ',leave,'soft']],routes);else duo('Połączono!','Druga osoba wybiera trasę i zaraz wystartujecie. Jedziesz w niebieskim szaliku.',[['Zakończ',leave,'soft']])}
function routes(add){const r=add('div','trasy');LEVELS.forEach((l,i)=>{const b=document.createElement('button');b.textContent=l.name;b.setAttribute('aria-pressed',i==V.L);b.onclick=()=>{V.L=i;[...r.children].forEach((x,k)=>x.setAttribute('aria-pressed',k==i))};r.append(b)})}
function startMatch(){if(!V?.host||!V.conn?.open)return;const seed=crypto.getRandomValues(new Uint32Array(1))[0]%1e9;send({t:'start',L:V.L,seed});begin(V.L,seed)}
function begin(l,seed){const v=V;clearTimeout(v.endT);Object.assign(v,{on:true,L:l,seed,wave:1,buf:[],n:0,lap:1,sk:null,first:null,fin:[false,false],over:false,go:performance.now()+3200,cnt:4});
 me=v.host?pA:pB;v.o=v.host?pB:pA;wake();build(l);place(-4,v.host?-1.5:1.5);const p=at(-4,v.host?1.5:-1.5);Object.assign(v,{x:p.x,y:0,z:p.z,yaw:p.a,sp:0,lean:0,air:false});P.inv=0;$('duo').hidden=true;show(true);mode='count';hud();mini();document.activeElement?.blur()}
// Wywoływane 20 razy na sekundę
function tick(v){if(v.dead)return;if(performance.now()-v.seen>12000)return lost();
 if(!v.on)return send({t:'hi'});const r=x=>Math.round(x*1000)/1000,m={t:'s',p:[P.x,P.y,P.z,P.yaw,P.sp,P.lean].map(r),a:P.air?1:0,n:W.n,l:W.lap};if(v.host)m.k=W.sk.map(k=>[r(k.s),r(k.d)]);send(m)}
function recv(v,m){switch(m.t){
 case's':if(!v.on||!Array.isArray(m.p))return;{const q=m.p;v.buf.push({t:performance.now(),x:num(q[0],-99,99),y:num(q[1],0,9),z:num(q[2],-99,99),yaw:num(q[3],-1e4,1e4),sp:num(q[4],0,40),lean:num(q[5],-1,1),air:!!m.a});if(v.buf.length>30)v.buf.shift();const n=num(m.n,0,999)|0,l=num(m.l,1,LAPS)|0;if(n!=v.n||l!=v.lap){v.n=n;v.lap=l;hud()}if(!v.host&&Array.isArray(m.k))v.sk=m.k.map(k=>({s:num(k?.[0],-1e5,1e5),d:num(k?.[1],-6,6)}))}break;
 case'start':if(!v.host)begin(num(m.L,0,2)|0,num(m.seed,0,1e9)|0);break;
 case'claim':if(v.host&&v.on)award(1,num(m.w,0,9)|0,num(m.i,0,99)|0);break;
 case'take':if(!v.host&&v.on)taken(m.by?1:0,num(m.w,0,9)|0,num(m.i,0,99)|0);break;
 case'lap':if(v.host&&v.on)newWave(num(m.l,1,LAPS)|0);break;
 case'wave':if(!v.host&&v.on)setWave(num(m.w,1,LAPS)|0);break;
 case'fin':if(v.host&&v.on)finished(1);break;
 case'first':if(!v.host&&v.on)setFirst(m.by?1:0);break;
 case'end':if(!v.host&&v.on)result(num(m.g,0,999)|0,num(m.h,0,999)|0);break;
 case'full':fail('Pokój jest zajęty','W tym pokoju grają już dwie osoby. Utwórz własny.')}}
// ryby
function grab(f){const i=W.fish.indexOf(f);f.got=true;f.g.visible=false;puff(f.x,f.y,f.z,7,f.gold?M.gold:M.fin);f.gold?snd.gold():snd.fish(W.n+1);if(V.host)award(0,V.wave,i);else send({t:'claim',w:V.wave,i})}
function award(by,w,i){const f=w==V.wave&&W.fish[i];if(!f||f.by!=null)return;f.by=by;send({t:'take',w,i,by});if(by==0)gain(f);else if(!f.got){f.got=true;f.g.visible=false;puff(f.x,f.y,f.z,5,M.fin)}}
function taken(by,w,i){const f=w==V.wave&&W.fish[i];if(!f)return;if(by==1)gain(f);if(!f.got){f.got=true;f.g.visible=false;puff(f.x,f.y,f.z,5,M.fin)}}
function gain(f){W.n+=f.gold?5:1;if(f.gold){W.gold++;toast('Złota ryba! 5 ryb naraz')}hud()}
function newWave(n){if(V.wave<n){send({t:'wave',w:n});setWave(n)}}
function setWave(n){V.wave=n;spawnFish()}
function vLap(){if(V.host)newWave(W.lap);else send({t:'lap',l:W.lap});snd.flag();toast(W.lap==LAPS?'Ostatnie okrążenie!':'Okrążenie '+W.lap+'. Nowe ryby!');hud()}
// meta
function vFinish(){mode='wait';inp.f=inp.t=0;P.sp=0;snd.win();toast('Meta! Czekamy na rywala');if(V.host)finished(0);else send({t:'fin'})}
function finished(by){const v=V;if(v.fin[by]||v.over)return;v.fin[by]=true;if(v.first==null){send({t:'first',by});setFirst(by)}clearTimeout(v.endT);v.endT=setTimeout(()=>{if(v.dead||v.over)return;send({t:'end',h:W.n,g:v.n});result(W.n,v.n)},v.fin[0]&&v.fin[1]?700:20000)}
function setFirst(by){const mine=by==(V.host?0:1);V.first=by;if(mine){W.n+=BONUS;hud()}else toast('Rywal na mecie! Masz 20 sekund')}
function result(a,b){const v=V;if(v.over)return;v.over=true;mode='wait';held.clear();stick.reset();inp.f=inp.t=0;show(false);if(a>b)snd.win();
 duo(a>b?'Wygrywasz!':a<b?'Rywal wygrywa':'Remis!',`Twoje ryby: ${a}. Ryby rywala: ${b}. `+(v.first==null?'':'Premia za pierwsze miejsce na mecie (5 ryb): '+(v.first==(v.host?0:1)?'Ty.':'rywal.')),v.host?[['Rewanż',startMatch],['Zakończ',leave,'soft']]:[['Zakończ',leave,'soft']],v.host?routes:add=>add('p','czeka','Rewanż może zacząć druga osoba.'))}
function askLeave(){held.clear();sync();duo('Wychodzisz?','Gra toczy się dalej, rywal nie czeka.',[['Wracam na lód',()=>{$('duo').hidden=true}],['Zakończ grę',leave,'soft']])}
// drugi pingwin: płynny ruch z lekkim opóźnieniem 0,12 s
function drawRival(dt,time){const v=V,on=!!(v&&v.on);(me==pA?pB:pA).g.visible=on;tag.visible=on;if(!on)return;
 const T=performance.now()-120,b=v.buf;let i=b.length-1;while(i>0&&b[i-1].t>T)i--;if(b.length){const q=b[i],p=b[Math.max(0,i-1)],k=q.t>p.t?Math.max(0,Math.min(1.5,(T-p.t)/(q.t-p.t))):1,m=(a,c)=>a+(c-a)*k;v.x=m(p.x,q.x);v.y=Math.max(0,m(p.y,q.y));v.z=m(p.z,q.z);v.yaw=m(p.yaw,q.yaw);v.sp=q.sp;v.lean=q.lean;v.air=q.air}
 v.o.g.position.set(v.x,v.y,v.z);v.o.g.rotation.y=v.yaw;skate(v.o,dt,time,v.sp,v.lean,v.air);tag.position.set(v.x,v.y+2.75,v.z);
 if(mode=='count'){const left=Math.ceil((v.go-performance.now())/1000);if(left!=v.cnt){v.cnt=left;if(left>0){toast(String(left));beep(440,.12)}}if(left<=0){mode='play';toast('Start!');beep(880,.3)}}}
function bump(){if(!V?.on)return;const dx=P.x-V.x,dz=P.z-V.z,l=Math.hypot(dx,dz);if(l>0&&l<.95&&Math.abs(P.y-V.y)<1.4){const nx=dx/l,nz=dz/l;P.x=V.x+nx*.95;P.z=V.z+nz*.95;const vn=P.vx*nx+P.vz*nz;if(vn<0){P.vx-=nx*vn*1.2;P.vz-=nz*vn*1.2}P.vx+=nx*1.2;P.vz+=nz*1.2}}
$('we2').onclick=()=>duoMenu();addEventListener('pagehide',closeNet);
const invited=()=>{const m=/^#pokoj-(.{6})$/.exec(location.hash);if(m&&CODE.test(m[1])){show(false);duoMenu(m[1])}};

// ---------- START ----------
const H=1/120;let last=0,acc=0;
// Gdy klatki trwają za długo, gra sama schodzi z jakości
function tune(dt){if(save.q!=null||dt<=0||document.hidden)return;frames++;if(frames<40)return;slow+=((dt>.026?1:0)-slow)*.03;if(slow>.7&&Q>0){Q--;slow=0;frames=0;size()}}
function loop(ms){requestAnimationFrame(loop);const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(mode=='play'){acc+=dt;while(acc>=H&&mode=='play'){step(H);acc-=H}}else if(mode=='wait'&&V?.on){W.t+=dt;for(const k of W.sk)moveSk(k,dt)}tune(dt);if(mode!='pause'){frozen=0;draw(dt,ms/1000)}else if(frozen!=1){frozen=1;render3d()}}
const start=s=>{if(s&&Number.isInteger(s.L)&&LEVELS[s.L]){sel=s.L;build(s.L);W.lap=s.lap;W.n=s.n;W.gold=s.g;W.ok=W.n>=LEVELS[L].need;W.hit=!!s.x;P.hearts=s.hp;P.time=s.t;place(s.u);spawnFish();hud();mode='play';pause()}else{build(sel);levels();$('go').textContent='Jedź'}$('go').disabled=false;invited();requestAnimationFrame(loop)};
const hot=window.claude?.hot;hot?.snapshot?.(()=>mode=='play'||mode=='pause'?{L,lap:W.lap,n:W.n,g:W.gold,hp:P.hearts,t:P.time,u:P.u,x:!!W.hit}:{});
hot?.ready?hot.ready(start):start(hot?.data);
/*TEST*/
}

}
</script></body></html>
~~~~~

<!-- PLIK lib/siec.js c671cb15c7ee4c123cea73edef2577f2c80043b8052ed23fee53eaf05a2b5ad5 -->
~~~~~js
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
~~~~~

<!-- PLIK lib/czcionka.css 924485456afef9543feb23fd631eb3f76b029852ecae2e1814f727e3a7291fe4 -->
~~~~~css
@font-face{font-family:"Baloo 2";font-weight:500;font-display:swap;src:url(baloo-2-latin-ext-500-normal.woff2) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20C0}
@font-face{font-family:"Baloo 2";font-weight:700;font-display:swap;src:url(baloo-2-latin-ext-700-normal.woff2) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20C0}
@font-face{font-family:"Baloo 2";font-weight:800;font-display:swap;src:url(baloo-2-latin-ext-800-normal.woff2) format("woff2");unicode-range:U+0100-02BA,U+1E00-1E9F,U+20A0-20C0}
@font-face{font-family:"Baloo 2";font-weight:500;font-display:swap;src:url(baloo-2-latin-500-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+2190-2193,U+20AC}
@font-face{font-family:"Baloo 2";font-weight:700;font-display:swap;src:url(baloo-2-latin-700-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+2190-2193,U+20AC}
@font-face{font-family:"Baloo 2";font-weight:800;font-display:swap;src:url(baloo-2-latin-800-normal.woff2) format("woff2");unicode-range:U+0000-00FF,U+2000-206F,U+2190-2193,U+20AC}
~~~~~

## Załącznik B: pliki z npm

Skrypt z rozdziału 2 czyta tę tabelę. Nie zmieniaj jej układu. Z `peerjs.min.js` usuwana jest linia `sourceMappingURL`.

| Paczka | Ścieżka w paczce | Nazwa w `lib/` | SHA-256 |
|---|---|---|---|
| `three@0.147.0` | `build/three.min.js` | `three.min.js` | `f34446bf875b5fb0dcd93819ffe1d9e182d46634ee855f5d904c6c4ac7cdbc95` |
| `three@0.147.0` | `LICENSE` | `LICENCJA-three.txt` | `fbf3943930dacbf56aabb8dc5d816440bd16aa6f4cc78ddbdf12106ee1807832` |
| `three@0.147.0` | `examples/js/shaders/CopyShader.js` | `CopyShader.js` | `249592106188290488cb9419fc6231b701983cdc23c25c7805536cf06800ff48` |
| `three@0.147.0` | `examples/js/shaders/LuminosityHighPassShader.js` | `LuminosityHighPassShader.js` | `3c8552bb514a01009c07eb17e576f14db43cff64ce8cfab01667ab8db2e85afe` |
| `three@0.147.0` | `examples/js/postprocessing/Pass.js` | `Pass.js` | `56d47570c58858823bb644da48c4f49fa0eb9681e72674790dafb142fef7f056` |
| `three@0.147.0` | `examples/js/postprocessing/EffectComposer.js` | `EffectComposer.js` | `6c8bf2f6b06778fdadf7cfd09ef4c17d881428d1cdee953e3348b3f54df4bc75` |
| `three@0.147.0` | `examples/js/postprocessing/ShaderPass.js` | `ShaderPass.js` | `f0d8d767e089c99ad04f6714cd4fac29363d6b0207543cd4335922ea143856a6` |
| `three@0.147.0` | `examples/js/postprocessing/RenderPass.js` | `RenderPass.js` | `3c1a07df004b36c1fac6af2a443953ef589f88fb024dd0f01d5f9f6252dfc371` |
| `three@0.147.0` | `examples/js/postprocessing/UnrealBloomPass.js` | `UnrealBloomPass.js` | `1a5b8476addc578c179200bed5a0da54bb176c1b41ef89d2174ff76b0a4410e7` |
| `peerjs@1.5.4` | `dist/peerjs.min.js` | `peerjs.min.js` | `376d6b8bc4a57435a671d722716cbe385bcbea126574fe4ae3699d222e854e26` |
| `peerjs@1.5.4` | `LICENSE` | `LICENCJA-peerjs.txt` | `9407807dba7f47a79bfb3ac55759d63d77c9371ebd0616d5a093e97d3e810397` |
| `@fontsource/baloo-2@6.0.0` | `files/baloo-2-latin-500-normal.woff2` | `baloo-2-latin-500-normal.woff2` | `a652725833d7267be28d4f3a6bb259280ec038ef795da89ce3de13e29eea30fb` |
| `@fontsource/baloo-2@6.0.0` | `files/baloo-2-latin-700-normal.woff2` | `baloo-2-latin-700-normal.woff2` | `915de00fc380b395beae9f986db0ac7ae9e6481cdadf3ce85e4d8064636701ff` |
| `@fontsource/baloo-2@6.0.0` | `files/baloo-2-latin-800-normal.woff2` | `baloo-2-latin-800-normal.woff2` | `6363a432949299739c834be37949cc97e178df6557478433e5b3048a4efec3f3` |
| `@fontsource/baloo-2@6.0.0` | `files/baloo-2-latin-ext-500-normal.woff2` | `baloo-2-latin-ext-500-normal.woff2` | `f917ccc6b3c19fa8bc00313b4f020f4300a08197f388cdc2e1df28daac171de2` |
| `@fontsource/baloo-2@6.0.0` | `files/baloo-2-latin-ext-700-normal.woff2` | `baloo-2-latin-ext-700-normal.woff2` | `3557da02e5d85b0757644c0b50599b70f8b3e646c53e73ac66a6b032e3874216` |
| `@fontsource/baloo-2@6.0.0` | `files/baloo-2-latin-ext-800-normal.woff2` | `baloo-2-latin-ext-800-normal.woff2` | `7711f49f5b2f8c3dfba2c66560038de8a515ec6bfabf4536d4c847eb4568b156` |
| `@fontsource/baloo-2@6.0.0` | `LICENSE` | `LICENCJA-baloo-2.txt` | `ad09b05dc8bc678c9daf7c4c5f7ef1f55e5726127f4330b2e98e40b9dffcb860` |
