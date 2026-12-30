<?php
// Serwer gry „W pustyni i w puszczy”. Losuje pytania, sprawdza odpowiedzi i zapisuje wyniki.
// Przeglądarka nigdy nie dostaje listy pytań ani informacji, która odpowiedź jest dobra, dopóki uczeń nie odpowie.
declare(strict_types=1);
const NA_ETAP = 8;   // tyle różnych pytań w scenie (8 z 10 = 80% bazy w ukończonej grze)
const ZALICZA = 6;   // tyle dobrych odpowiedzi prowadzi dalej
const DANE = __DIR__ . '/dane';
const WYNIKI = DANE . '/wyniki.csv';   // plik z wynikami (otwiera się w Excelu)

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function koniec(array $o, int $kod = 200): never { http_response_code($kod); echo json_encode($o, JSON_UNESCAPED_UNICODE); exit; }
function blad(string $t, int $kod = 400): never { koniec(['blad' => $t], $kod); }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') blad('Tylko zapytania z gry.', 405);
$we = json_decode((string)file_get_contents('php://input', false, null, 0, 4096), true);
if (!is_array($we)) blad('Niepoprawne zapytanie.');
$TRESC = require __DIR__ . '/tresc.php';
$N = count($TRESC['pytania']);
if (!is_dir(DANE . '/gry') && !@mkdir(DANE . '/gry', 0770, true)) blad('Serwer nie może zapisywać w katalogu „dane”. Nadaj mu prawa zapisu.', 500);

/* ---------- nick ---------- */
function nickBlad(string $n, array $zakazane): ?string {
    if (!preg_match('/^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż]{2,10}$/u', $n)) return 'Nick może mieć od 2 do 10 znaków: tylko litery i cyfry, bez spacji.';
    $s = strtr(mb_strtolower($n), ['ą'=>'a','ć'=>'c','ę'=>'e','ł'=>'l','ń'=>'n','ó'=>'o','ś'=>'s','ź'=>'z','ż'=>'z','0'=>'o','1'=>'i','3'=>'e','4'=>'a','5'=>'s','7'=>'t','8'=>'b','v'=>'w','q'=>'k']);
    $s = preg_replace('/(.)\1+/', '$1', preg_replace('/[^a-z]/', '', $s));
    foreach ($zakazane as $z) if (str_contains($s, $z)) return 'Ten nick zawiera niedozwolone słowo. Wybierz inny.';
    return null;
}
/* ---------- gra w pliku ---------- */
function plik(string $id): string { if (!preg_match('/^[a-f0-9]{32}$/', $id)) blad('Nie ma takiej gry.', 404); return DANE . '/gry/' . $id . '.php'; }
const ZAMEK = "<?php exit; ?>\n";   // plik gry otwarty w przeglądarce jest pusty, nawet gdy .htaccess nie działa
function czytaj(string $t): ?array { $x = json_decode(substr($t, strlen(ZAMEK)), true); return is_array($x) ? $x : null; }
function tasuj(array $a): array { for ($i = count($a) - 1; $i > 0; $i--) { $j = random_int(0, $i); [$a[$i], $a[$j]] = [$a[$j], $a[$i]]; } return $a; }
/* najpierw pytania ostatnio błędne, potem najrzadziej oglądane; kolejność z bazy zostaje */
function losuj(array $g, int $e, array $pyt): array {
    $h = $g['hist'][$e] ?? []; $w = fn($i) => isset($h[$i]) ? ($h[$i][1] ? -1 : $h[$i][0]) : 0;
    $l = tasuj(array_keys($pyt[$e])); usort($l, fn($a, $b) => $w($a) <=> $w($b)); $l = array_slice($l, 0, NA_ETAP); sort($l); return $l;
}
function etap(array &$g, int $e, array $pyt): void { $g['etap'] = $e; $g['faza'] = 'punkt'; $g['los'] = losuj($g, $e, $pyt); $g['res'] = []; $g['uklad'] = null; }
function widziane(array $g): int { return array_sum(array_map('count', $g['widz'])); }
function stan(array $g): array { return ['nick'=>$g['nick'],'tryb'=>$g['tryb'],'etap'=>$g['etap'],'faza'=>$g['faza'],'res'=>$g['res'],'widziane'=>widziane($g),'proby'=>$g['proby'],'dobre'=>$g['dobre'],'bledne'=>$g['bledne']]; }
function zdobyte(array $g): int { return $g['etap'] + (in_array($g['faza'], ['rozmowa','zdobyty','koniec'], true) ? 1 : 0); }

/* ---------- wyniki: jeden wiersz na grę, aktualizowany na bieżąco ---------- */
function zapiszWynik(array $g, int $N): void {
    $f = @fopen(WYNIKI, 'c+'); if (!$f) return; flock($f, LOCK_EX);
    $w = []; while (($r = fgetcsv($f, 0, ';', '"', '')) !== false) if (count($r) > 5 && preg_match('/^[a-f0-9]{8}$/', (string)$r[0])) $w[$r[0]] = $r;
    $k = substr($g['id'], 0, 8);
    $w[$k] = [$k, $g['nick'], $g['tryb'] === 'trudny' ? 'trudny' : 'łatwy', date('Y-m-d H:i', $g['start']), date('Y-m-d H:i'), max($g['naj'], zdobyte($g)) . ' z ' . $N, $g['faza'] === 'koniec' ? 'tak' : 'nie', $g['dobre'], $g['bledne'], $g['proby'], widziane($g)];
    ftruncate($f, 0); rewind($f); fwrite($f, "\xEF\xBB\xBF");
    fputcsv($f, ['gra','nick','tryb','początek','ostatnio','zdobyte punkty','ukończona','dobre odpowiedzi','błędne odpowiedzi','złe zakończenia','poznane pytania'], ';', '"', '');
    foreach ($w as $r) fputcsv($f, $r, ';', '"', '');
    fflush($f); flock($f, LOCK_UN); fclose($f);
}

$co = $we['co'] ?? '';
if ($co === 'nowa') {
    $nick = trim((string)($we['nick'] ?? '')); if ($b = nickBlad($nick, $TRESC['zakazane'])) blad($b, 422);
    $hist = []; $st = (string)($we['stara'] ?? '');
    if (preg_match('/^[a-f0-9]{32}$/', $st) && is_file(plik($st))) { $x = czytaj((string)file_get_contents(plik($st))); if ($x && $x['nick'] === $nick) $hist = $x['hist']; }
    $g = ['id'=>bin2hex(random_bytes(16)),'nick'=>$nick,'tryb'=>($we['tryb'] ?? '') === 'trudny' ? 'trudny' : 'latwy','start'=>time(),'widz'=>[],'hist'=>$hist,'proby'=>0,'dobre'=>0,'bledne'=>0,'naj'=>0];
    etap($g, 0, $TRESC['pytania']);
    if (@file_put_contents(plik($g['id']), ZAMEK . json_encode($g), LOCK_EX) === false) blad('Serwer nie może zapisywać w katalogu „dane”. Nadaj mu prawa zapisu.', 500);
    zapiszWynik($g, $N); koniec(['id' => $g['id'], 'stan' => stan($g)]);
}
$p = plik((string)($we['id'] ?? '')); $f = @fopen($p, 'r+'); if (!$f) blad('Nie ma takiej gry.', 404);
flock($f, LOCK_EX); $g = czytaj((string)stream_get_contents($f)); if (!$g) blad('Zapis gry jest uszkodzony.', 500);
$o = []; $wynik = false; $e = $g['etap'];
switch ($co) {
    case 'stan': break;
    case 'pytanie':
        if ($g['faza'] !== 'punkt') blad('Ta scena nie czeka na odpowiedź.', 409);
        $q = $TRESC['pytania'][$e][$g['los'][count($g['res'])]];
        if (!$g['uklad']) $g['uklad'] = tasuj(range(1, count($q) - 1));
        $o['pytanie'] = ['tresc' => $q[0], 'odp' => array_map(fn($i) => $q[$i], $g['uklad'])]; break;
    case 'odp':
        if ($g['faza'] !== 'punkt' || !$g['uklad']) blad('Ta scena nie czeka na odpowiedź.', 409);
        if (($we['nr'] ?? null) !== count($g['res'])) blad('To pytanie ma już odpowiedź.', 409);
        $w = $we['wybor'] ?? null; if (!is_int($w) || !isset($g['uklad'][$w])) blad('Nie ma takiej odpowiedzi.');
        $id = $g['los'][count($g['res'])]; $ok = $g['uklad'][$w] === 1; $o['dobrze'] = $ok; $o['poprawna'] = array_search(1, $g['uklad'], true);
        $g['res'][] = $ok ? 1 : 0; $g['uklad'] = null; $g[$ok ? 'dobre' : 'bledne']++;
        if (!in_array($id, $g['widz'][$e] ?? [], true)) $g['widz'][$e][] = $id;
        $g['hist'][$e][$id] = [($g['hist'][$e][$id][0] ?? 0) + 1, $ok ? 0 : 1];
        $zle = count($g['res']) - array_sum($g['res']);
        if ($zle > NA_ETAP - ZALICZA) { $g['faza'] = 'porazka'; $g['naj'] = max($g['naj'], $e); $wynik = true; }
        elseif (count($g['res']) >= NA_ETAP) { $g['faza'] = 'rozmowa'; $g['naj'] = max($g['naj'], $e + 1); $wynik = true; } break;
    case 'scena': // nazwa i rozmowa tylko dla zdobytych punktów
        $i = $we['ktora'] ?? -1; if (!is_int($i) || $i < 0 || $i > $N) blad('Nie ma takiej sceny.');
        if ($i === $N ? $g['faza'] !== 'koniec' : $i >= zdobyte($g)) blad('Ten punkt nie jest jeszcze zdobyty.', 403);
        $o['scena'] = $i === $N ? $TRESC['final'] : $TRESC['sceny'][$i]; unset($o['scena']['porazka']); break;
    case 'porazka': if ($g['faza'] !== 'porazka') blad('Ta opowieść trwa dalej.', 409); $o['tekst'] = $TRESC['sceny'][$e]['porazka']; break;
    case 'dalej':
        if ($g['faza'] === 'porazka') { $g['proby']++; if ($g['tryb'] === 'trudny') { $g['widz'] = []; etap($g, 0, $TRESC['pytania']); } else etap($g, $e, $TRESC['pytania']); $wynik = true; }
        elseif ($g['faza'] === 'rozmowa') $g['faza'] = 'zdobyty';
        elseif ($g['faza'] === 'zdobyty') { if ($e < $N - 1) etap($g, $e + 1, $TRESC['pytania']); else { $g['faza'] = 'koniec'; $wynik = true; } } break;
    default: blad('Nieznane polecenie.');
}
$o['stan'] = stan($g); $o['nazwy'] = array_map(fn($s) => $s['nazwa'], array_slice($TRESC['sceny'], 0, zdobyte($g)));
$j = ZAMEK . json_encode($g); ftruncate($f, 0); rewind($f); fwrite($f, $j); fflush($f); flock($f, LOCK_UN); fclose($f);
if ($wynik) zapiszWynik($g, $N);
koniec($o);
