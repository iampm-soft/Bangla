// USTAWIENIA GRY: tu można bezpiecznie zmieniać liczby i nazwy.
const USTAW = {
  czas: 300,                 // sekundy na zakupy (300 = 5 minut)
  spacer: 1.15,              // prędkość wózka bez naciskania strzałek (metry na sekundę)
  szybko: 4.2,               // prędkość ze strzałką do przodu
  // długość listy: ile różnych produktów i ile sekund na zapamiętanie
  listy: [
    { nazwa: 'Krótka', ile: 4, nauka: 40 },
    { nazwa: 'Średnia', ile: 6, nauka: 60 },
    { nazwa: 'Długa', ile: 9, nauka: 90 }
  ],
  // budżet = zwykłe ceny z listy razy ta liczba (im mniej, tym trudniej); osobno dla każdej długości listy
  budzet: [1.05, 0.98, 0.93]
};

// PRODUKTY: cena = zwykła cena w zł, max = ile sztuk najwyżej może być na liście,
// formy = jak się odmienia przy 1, przy 2-4 i przy 5 sztukach.
const PRODUKTY = [
  { id: 'jablko', nazwa: 'Jabłka', cena: 1.5, max: 10, dzial: 'owoce', formy: ['jabłko', 'jabłka', 'jabłek'] },
  { id: 'banan', nazwa: 'Banany', cena: 1.5, max: 8, dzial: 'owoce', formy: ['banan', 'banany', 'bananów'] },
  { id: 'pomarancza', nazwa: 'Pomarańcze', cena: 2, max: 8, dzial: 'owoce', formy: ['pomarańcza', 'pomarańcze', 'pomarańczy'] },
  { id: 'pomidor', nazwa: 'Pomidory', cena: 1.5, max: 10, dzial: 'owoce', formy: ['pomidor', 'pomidory', 'pomidorów'] },
  { id: 'marchewka', nazwa: 'Marchewki', cena: 1, max: 10, dzial: 'owoce', formy: ['marchewka', 'marchewki', 'marchewek'] },
  { id: 'ogorek', nazwa: 'Ogórki', cena: 2.5, max: 6, dzial: 'owoce', formy: ['ogórek', 'ogórki', 'ogórków'] },
  { id: 'mleko', nazwa: 'Mleko', cena: 4, max: 5, dzial: 'nabial', formy: ['mleko', 'mleka', 'mlek'] },
  { id: 'maslo', nazwa: 'Masło', cena: 7, max: 3, dzial: 'nabial', formy: ['masło', 'masła', 'maseł'] },
  { id: 'ser', nazwa: 'Ser', cena: 9, max: 3, dzial: 'nabial', formy: ['ser', 'sery', 'serów'] },
  { id: 'jogurt', nazwa: 'Jogurt', cena: 2.5, max: 6, dzial: 'nabial', formy: ['jogurt', 'jogurty', 'jogurtów'] },
  { id: 'jajka', nazwa: 'Jajka', cena: 8, max: 3, dzial: 'nabial', formy: ['pudełko jajek', 'pudełka jajek', 'pudełek jajek'] },
  { id: 'maka', nazwa: 'Mąka', cena: 4, max: 4, dzial: 'sypkie', formy: ['mąka', 'mąki', 'mąk'] },
  { id: 'cukier', nazwa: 'Cukier', cena: 5, max: 4, dzial: 'sypkie', formy: ['cukier', 'cukry', 'cukrów'] },
  { id: 'makaron', nazwa: 'Makaron', cena: 5, max: 4, dzial: 'sypkie', formy: ['makaron', 'makarony', 'makaronów'] },
  { id: 'dzem', nazwa: 'Dżem', cena: 7, max: 3, dzial: 'sypkie', formy: ['dżem', 'dżemy', 'dżemów'] },
  { id: 'chleb', nazwa: 'Chleb', cena: 6, max: 3, dzial: 'pieczywo', formy: ['chleb', 'chleby', 'chlebów'] },
  { id: 'woda', nazwa: 'Woda', cena: 2.5, max: 6, dzial: 'napoje', formy: ['butelka wody', 'butelki wody', 'butelek wody'] },
  { id: 'sok', nazwa: 'Sok', cena: 6, max: 4, dzial: 'napoje', formy: ['sok', 'soki', 'soków'] },
  { id: 'cola', nazwa: 'Cola', cena: 7, max: 4, dzial: 'napoje', formy: ['cola', 'cole', 'coli'] },
  { id: 'kwiaty', nazwa: 'Kwiaty', cena: 20, max: 1, dzial: 'kwiaty', formy: ['bukiet kwiatów', 'bukiety kwiatów', 'bukietów kwiatów'] }
];
const DZIALY = {
  owoce: { kolor: '#2f8f3e', regal: 'skrzynki' }, nabial: { kolor: '#1f6fb8', regal: 'chlodnia' }, sypkie: { kolor: '#c7541b', regal: 'polki' },
  pieczywo: { kolor: '#8a4b1e', regal: 'drewno' }, napoje: { kolor: '#12858a', regal: 'polki' }, kwiaty: { kolor: '#b32a6b', regal: 'wiadra' }
};
