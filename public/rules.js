// Polish waste-sorting rules (Jednolity System Segregacji Odpadów, Regulation of the Minister of Environment of 29.12.2016)
// plus the items people most often get wrong. "varies" = municipalities differ; the app says so instead of guessing.
// Each item: pl (Polish name), en, bin, alt (search synonyms), note, varies, prompt (English phrase for the image model).
export const BINS = {
  paper: { pl: 'Papier', en: 'Paper', color: '#2f6fdb', lid: 'blue', desc: 'Clean paper and cardboard.', descPl: 'Czysty papier i tektura.' },
  glass: { pl: 'Szkło', en: 'Glass', color: '#1f9d55', lid: 'green', desc: 'Glass bottles and jars (packaging only).', descPl: 'Butelki i słoiki szklane (tylko opakowania).' },
  yellow: { pl: 'Metale i tworzywa sztuczne', en: 'Metals & plastics', color: '#e0b100', lid: 'yellow', desc: 'Plastic and metal packaging, drink cartons.', descPl: 'Opakowania z plastiku i metalu, kartony po napojach.' },
  bio: { pl: 'Bio', en: 'Bio (organic)', color: '#8a5a2b', lid: 'brown', desc: 'Kitchen and garden plant waste.', descPl: 'Roślinne odpady kuchenne i ogrodowe.' },
  mixed: { pl: 'Zmieszane', en: 'Mixed / residual', color: '#4b5563', lid: 'black or grey', desc: 'Everything that cannot be recycled in the other bins.', descPl: 'Wszystko, czego nie da się oddać do pozostałych pojemników.' },
  special: { pl: 'Punkt zbiórki / PSZOK', en: 'Special drop-off', color: '#b42318', lid: 'not a household bin', desc: 'Hazardous, electronic and bulky waste: shops, pharmacies or the municipal collection point (PSZOK).', descPl: 'Odpady niebezpieczne, elektroniczne i wielkogabarytowe: sklepy, apteki lub PSZOK.' },
};

export const ITEMS = [
  // PAPER
  { pl: 'gazeta', en: 'newspaper', bin: 'paper', alt: 'gazety czasopismo magazyn ulotka', prompt: 'a newspaper' },
  { pl: 'karton / tektura', en: 'cardboard box', bin: 'paper', alt: 'karton paczka pudełko tektura', note: 'Flatten it. Remove tape and foil if you can.', notePl: 'Złóż na płasko. Jeśli możesz, usuń taśmę i folię.', prompt: 'a cardboard box' },
  { pl: 'zeszyt', en: 'notebook', bin: 'paper', alt: 'zeszyt notes kartka', note: 'Remove the plastic cover and metal spiral.', notePl: 'Zdejmij plastikową okładkę i metalową spiralę.', prompt: 'a paper notebook' },
  { pl: 'papierowa torba', en: 'paper bag', bin: 'paper', alt: 'torba papierowa', prompt: 'a paper bag' },
  { pl: 'papier biurowy', en: 'office paper', bin: 'paper', alt: 'kartka a4 wydruk', prompt: 'a sheet of white paper' },
  { pl: 'książka', en: 'book', bin: 'paper', alt: 'ksiazka', note: 'Hard covers go to mixed; better: donate the book.', notePl: 'Twarda okładka do zmieszanych; lepiej oddaj książkę dalej.', prompt: 'a book' },
  // PAPER TRAPS
  { pl: 'paragon', en: 'receipt (thermal paper)', bin: 'mixed', alt: 'paragon rachunek bilet termiczny', note: 'Thermal paper contains chemicals that spoil recycled paper.', notePl: 'Papier termiczny zawiera chemikalia, które psują makulaturę.', trap: true, prompt: 'a shop receipt' },
  { pl: 'zatłuszczony karton po pizzy', en: 'greasy pizza box', bin: 'mixed', alt: 'pizza pudełko po pizzy tłusty', note: 'Grease ruins paper recycling. A clean lid can go to paper.', notePl: 'Tłuszcz psuje recykling papieru. Czyste wieko może iść do papieru.', trap: true, prompt: 'a greasy pizza box' },
  { pl: 'chusteczka / ręcznik papierowy', en: 'used tissue or paper towel', bin: 'mixed', alt: 'chusteczki recznik papierowy serwetka', trap: true, prompt: 'a used paper tissue' },
  { pl: 'karton po mleku / soku', en: 'milk or juice carton', bin: 'yellow', alt: 'karton po mleku soku tetra pak napoje', note: 'Multi-layer cartons (Tetra Pak) go with plastics, not paper.', notePl: 'Kartony wielowarstwowe (Tetra Pak) idą do tworzyw, nie do papieru.', trap: true, prompt: 'a milk carton' },
  { pl: 'tapeta', en: 'wallpaper', bin: 'mixed', alt: 'tapety', trap: true, prompt: 'a roll of wallpaper' },
  { pl: 'pieluchy', en: 'diapers', bin: 'mixed', alt: 'pielucha pampers podpaski', trap: true, prompt: 'a used diaper' },
  // GLASS
  { pl: 'szklana butelka', en: 'glass bottle', bin: 'glass', alt: 'butelka szklana piwo wino', note: 'Empty; caps go to yellow.', notePl: 'Pusta; nakrętki do żółtego.', prompt: 'a glass bottle' },
  { pl: 'słoik', en: 'glass jar', bin: 'glass', alt: 'sloik słoiki', note: 'Empty; lids go to yellow.', notePl: 'Pusty; zakrętki do żółtego.', prompt: 'a glass jar' },
  { pl: 'szklany flakon po perfumach', en: 'glass perfume bottle', bin: 'glass', alt: 'perfumy flakon', prompt: 'a glass perfume bottle' },
  // GLASS TRAPS
  { pl: 'szklanka / kieliszek', en: 'drinking glass', bin: 'mixed', alt: 'szklanka kieliszek stłuczona szklanka', note: 'Tableware glass melts at a different temperature than packaging glass.', notePl: 'Szkło stołowe topi się w innej temperaturze niż szkło opakowaniowe.', trap: true, prompt: 'a drinking glass' },
  { pl: 'ceramika / porcelana', en: 'ceramic or porcelain', bin: 'mixed', alt: 'kubek talerz porcelana ceramika doniczka fajans', trap: true, prompt: 'a ceramic mug' },
  { pl: 'lustro', en: 'mirror', bin: 'mixed', alt: 'lusterko', note: 'Large mirrors: PSZOK.', notePl: 'Duże lustra: PSZOK.', trap: true, prompt: 'a mirror' },
  { pl: 'szyba / szkło okienne', en: 'window glass', bin: 'special', alt: 'szyba okno', trap: true, prompt: 'a pane of window glass' },
  { pl: 'żarówka', en: 'light bulb', bin: 'special', alt: 'zarowka żarówki led świetlówka', note: 'LED and fluorescent bulbs: shops or PSZOK.', notePl: 'Żarówki LED i świetlówki: sklepy lub PSZOK.', trap: true, prompt: 'a light bulb' },
  { pl: 'znicz', en: 'grave candle', bin: 'mixed', alt: 'znicz', note: 'Remove leftover wax; many municipalities accept the clean glass in glass.', notePl: 'Usuń resztki wosku; wiele gmin przyjmuje czyste szkło do zielonego.', varies: true, trap: true, prompt: 'a glass grave candle' },
  // YELLOW
  { pl: 'plastikowa butelka', en: 'plastic bottle', bin: 'yellow', alt: 'butelka pet plastikowa woda', note: 'Squash it; put the cap back on.', notePl: 'Zgnieć i zakręć nakrętkę z powrotem.', prompt: 'a plastic bottle' },
  { pl: 'puszka po napoju', en: 'drink can', bin: 'yellow', alt: 'puszka aluminium piwo cola', prompt: 'an aluminium drink can' },
  { pl: 'puszka po konserwie', en: 'food can', bin: 'yellow', alt: 'konserwa puszka', prompt: 'a tin food can' },
  { pl: 'reklamówka / folia', en: 'plastic bag or film', bin: 'yellow', alt: 'reklamowka torebka foliowa folia', prompt: 'a plastic bag' },
  { pl: 'kubek po jogurcie', en: 'yogurt cup', bin: 'yellow', alt: 'jogurt kubeczek', prompt: 'a plastic yogurt cup' },
  { pl: 'nakrętka / kapsel', en: 'bottle cap', bin: 'yellow', alt: 'nakretka kapsel zakretka', prompt: 'a bottle cap' },
  { pl: 'folia aluminiowa', en: 'aluminium foil', bin: 'yellow', alt: 'folia aluminiowa sreberko', prompt: 'crumpled aluminium foil' },
  { pl: 'opakowanie po chemii (puste)', en: 'empty detergent bottle', bin: 'yellow', alt: 'płyn do naczyń szampon detergent', prompt: 'a plastic detergent bottle' },
  { pl: 'styropian opakowaniowy', en: 'polystyrene packaging', bin: 'yellow', alt: 'styropian', note: 'Small packaging pieces only; construction polystyrene goes to PSZOK.', notePl: 'Tylko małe kawałki z opakowań; styropian budowlany do PSZOK.', varies: true, prompt: 'white polystyrene foam packaging' },
  { pl: 'plastikowe sztućce / kubek', en: 'plastic cutlery or cup', bin: 'yellow', alt: 'sztucce plastikowe kubek jednorazowy', prompt: 'a disposable plastic cup' },
  // YELLOW TRAPS
  { pl: 'opakowanie po oleju silnikowym / farbie', en: 'motor oil or paint container', bin: 'special', alt: 'olej silnikowy farba lakier rozpuszczalnik', trap: true, prompt: 'a paint can' },
  { pl: 'opakowanie po lekach', en: 'medicine packaging', bin: 'special', alt: 'leki tabletki blister', note: 'Unused medicines go back to a pharmacy.', notePl: 'Niewykorzystane leki oddaj do apteki.', trap: true, prompt: 'a blister pack of pills' },
  // BIO
  { pl: 'obierki / resztki owoców i warzyw', en: 'fruit and vegetable scraps', bin: 'bio', alt: 'obierki skorki banan jabłko warzywa', prompt: 'fruit and vegetable peels' },
  { pl: 'fusy z kawy / herbaty', en: 'coffee grounds or tea leaves', bin: 'bio', alt: 'fusy kawa herbata', prompt: 'used coffee grounds' },
  { pl: 'skorupki jaj', en: 'eggshells', bin: 'bio', alt: 'skorupki jajka', prompt: 'broken eggshells' },
  { pl: 'zwiędłe kwiaty / liście', en: 'wilted flowers or leaves', bin: 'bio', alt: 'kwiaty liście trawa', prompt: 'wilted flowers' },
  // BIO TRAPS
  { pl: 'mięso / kości', en: 'meat or bones', bin: 'mixed', alt: 'mieso kosci ości', note: 'Most municipalities: mixed. Some accept it in bio — check yours.', notePl: 'W większości gmin: zmieszane. Niektóre przyjmują do bio — sprawdź u siebie.', varies: true, trap: true, prompt: 'meat bones' },
  { pl: 'popiół', en: 'ash', bin: 'mixed', alt: 'popiol', note: 'Some municipalities collect ash separately.', notePl: 'Niektóre gminy zbierają popiół osobno.', varies: true, trap: true, prompt: 'grey ash' },
  { pl: 'olej spożywczy', en: 'cooking oil', bin: 'special', alt: 'olej frytura', trap: true, prompt: 'used cooking oil' },
  // MIXED
  { pl: 'niedopałki', en: 'cigarette butts', bin: 'mixed', alt: 'pety niedopałek', prompt: 'cigarette butts' },
  { pl: 'gąbka / ścierka', en: 'sponge or cloth', bin: 'mixed', alt: 'gabka scierka zmywak', prompt: 'a kitchen sponge' },
  { pl: 'worek z odkurzacza', en: 'vacuum cleaner bag', bin: 'mixed', alt: 'odkurzacz worek', prompt: 'a vacuum cleaner bag' },
  // SPECIAL
  { pl: 'baterie', en: 'batteries', bin: 'special', alt: 'bateria akumulator', note: 'Collection boxes in shops and schools.', notePl: 'Pojemniki w sklepach i szkołach.', prompt: 'AA batteries' },
  { pl: 'elektrośmieci', en: 'electronics', bin: 'special', alt: 'telefon ladowarka kabel elektronika sprzet rtv agd', note: 'Shops must take old devices back when you buy a new one; or PSZOK.', notePl: 'Sklep musi przyjąć stary sprzęt przy zakupie nowego; albo PSZOK.', prompt: 'an old mobile phone and charger' },
  { pl: 'ubrania', en: 'clothes', bin: 'special', alt: 'ubrania odzież tekstylia buty', note: 'Textile containers or PSZOK (separate collection since 2025).', notePl: 'Pojemniki na tekstylia lub PSZOK (osobna zbiórka od 2025).', prompt: 'old clothes' },
  { pl: 'leki', en: 'medicines', bin: 'special', alt: 'lekarstwa tabletki', note: 'Pharmacy collection boxes.', notePl: 'Pojemniki w aptekach.', prompt: 'medicine pills' },
  { pl: 'termometr rtęciowy', en: 'mercury thermometer', bin: 'special', alt: 'termometr', prompt: 'a glass thermometer' },
];

/** Simple accent-insensitive search over Polish and English names and synonyms. */
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
export function search(q, n = 8) {
  const t = fold(q.trim()); if (!t) return [];
  return ITEMS.map((it) => { const hay = fold(`${it.pl} ${it.en} ${it.alt || ''}`); const score = hay.includes(t) ? (fold(it.pl).startsWith(t) ? 3 : 2) : t.split(/\s+/).filter((w) => w.length > 2 && hay.includes(w)).length * 0.5; return { it, score }; })
    .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, n).map((x) => x.it);
}
