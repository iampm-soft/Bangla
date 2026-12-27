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
