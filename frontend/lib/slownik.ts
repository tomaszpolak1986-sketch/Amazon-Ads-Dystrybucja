/**
 * Objasnienia pojec pokazywane po najechaniu myszka na naglowek kolumny
 * albo kafelek. Klucz to tekst naglowka (wielkosc liter bez znaczenia).
 * Jedno miejsce dla calego panelu - ta sama kolumna znaczy wszedzie to samo.
 */
const OBJASNIENIA: Record<string, string> = {
  // Wskazniki
  "wydatek": "Ile kosztowały kliknięcia w reklamy w wybranym okresie. Płacisz tylko za kliknięcie, nie za wyświetlenie.",
  "sprzedaż": "Wartość zamówień, które Amazon przypisał reklamom: zakup do 7 dni (Sponsored Products) lub 14 dni (Brands, Display) od kliknięcia.",
  "sprzedaż z reklam": "Wartość zamówień, które Amazon przypisał reklamom: zakup do 7 dni (Sponsored Products) lub 14 dni (Brands, Display) od kliknięcia.",
  "sprzedaż całkowita": "Cały przychód sklepu na Amazonie — z reklam i bez reklam. Pochodzi z raportu sprzedaży Seller Central.",
  "acos": "Wydatek ÷ sprzedaż z reklam. Jaka część sprzedaży z reklamy poszła na samą reklamę. Im niżej, tym lepiej. Przykład: 100 € wydatku i 400 € sprzedaży = 25%.",
  "tacos": "Wydatek ÷ sprzedaż całkowita. Jaką część całego obrotu zjada reklama. Im niżej, tym lepiej — najlepiej pokazuje, czy reklama się opłaca.",
  "roas": "Sprzedaż z reklam ÷ wydatek. Ile euro sprzedaży daje 1 € reklamy. Im wyżej, tym lepiej (odwrotność ACOS).",
  "troas": "Sprzedaż całkowita ÷ wydatek. Ile euro całego obrotu przypada na 1 € reklamy. Im wyżej, tym lepiej (odwrotność TACOS).",
  "fba": "Jaka część sprzedaży z reklam jest wysyłana przez Amazon (FBA). Reszta to wysyłka własna (FBM).",
  "zamówienia": "Liczba zamówień przypisanych reklamom w wybranym okresie.",
  "zam.": "Liczba zamówień przypisanych reklamom w wybranym okresie.",
  "cpc": "Średni koszt jednego kliknięcia: wydatek ÷ kliknięcia.",
  "ctr": "Kliknięcia ÷ wyświetlenia. Czy reklama przyciąga wzrok: zdjęcie, tytuł, cena. Niski CTR = reklama jest pomijana.",
  "cvr": "Zamówienia ÷ kliknięcia. Czy oferta przekonuje: zdjęcia, opis, opinie, cena. Niski CVR przy dobrym CTR = problem jest w ofercie, nie w stawce.",
  "wyśw.": "Ile razy reklama pokazała się klientom.",
  "wyświetlenia": "Ile razy reklama pokazała się klientom.",
  "klik.": "Ile razy klienci kliknęli reklamę.",
  "kliknięcia": "Ile razy klienci kliknęli reklamę.",
  "udział reklam": "Jaka część całego obrotu pochodzi z reklam: sprzedaż z reklam ÷ sprzedaż całkowita.",
  "góra wyników": "Udział wyświetleń na górze pierwszej strony wyników wyszukiwania. Niski udział przy dobrym ACOS = tracisz tani, dobry ruch.",
  "cpc / stawka": "Ile ze swojej stawki maksymalnej faktycznie płacisz. Dużo poniżej 100% = jest zapas, można obniżyć stawkę bez utraty pozycji.",

  // Sugestie i kolejka
  "sugestia": "Co panel proponuje zrobić i dlaczego. To tylko propozycja — nic nie idzie do Amazona bez zatwierdzenia.",
  "czego dotyczy": "Keyword, target, fraza, produkt albo kampania, której dotyczy pozycja.",
  "zmiana": "Obecna wartość (przekreślona) → nowa, która trafi do Amazona po zatwierdzeniu. Nową wartość można poprawić przed wysłaniem.",
  "co się zmienia": "Które ustawienie zmieni się w Amazonie, np. stawka, budżet albo status.",
  "waga": "Ile pieniędzy w skali 30 dni stoi za tą pozycją: strata do odzyskania albo zapas do wykorzystania. Lista jest sortowana od największej wagi.",
  "ocena": "Krótka ocena panelu: czy dana pozycja działa dobrze, za drogo czy nie sprzedaje.",

  // Struktura kampanii
  "rynek": "Kraj Amazona, czyli profil reklamowy (np. DE, FR, UK).",
  "profil": "Profil reklamowy — konto reklamowe na jednym rynku Amazona.",
  "portfolio": "Folder grupujący kampanie, np. jedną linię produktów.",
  "kampania": "Kampania reklamowa. Ma budżet dzienny i strategię licytacji, dzieli się na grupy reklam.",
  "kampanie": "Kampanie reklamowe. Każda ma budżet dzienny i strategię licytacji.",
  "kampanii": "Liczba kampanii w portfolio.",
  "grupa reklam": "Część kampanii: zawiera produkty i to, na co licytujemy (keywordy albo targety), oraz stawkę domyślną.",
  "keyword / target": "Na co licytujemy: keyword (słowo kluczowe) albo target (konkretny ASIN, kategoria lub kierowanie automatyczne).",
  "keyword": "Słowo kluczowe, które sami ustawiliśmy w kampanii.",
  "fraza wyszukiwania": "To, co klient faktycznie wpisał w wyszukiwarkę Amazona, zanim zobaczył reklamę.",
  "fraza": "To, co klient faktycznie wpisał w wyszukiwarkę Amazona.",
  "fraz": "Liczba różnych fraz wyszukiwania.",
  "fragment frazy": "Słowo albo para słów, które powtarzają się w wielu frazach wyszukiwania.",
  "z keyworda": "Przez który keyword lub target wyświetliła się reklama na tę frazę.",
  "produkt": "Reklamowany produkt (SKU / ASIN).",
  "asin-y": "Numery produktów Amazona (ASIN).",
  "dopasowanie": "Jak dokładnie fraza klienta musi pasować do keyworda: ścisłe (exact), wyrażenie (phrase) albo przybliżone (broad).",
  "stawka": "Maksymalna kwota, jaką chcesz zapłacić za jedno kliknięcie. Zwykle płacisz mniej — tyle, ile potrzeba, żeby wygrać aukcję.",
  "stawka domyślna": "Stawka grupy reklam, której używają keywordy i targety bez własnej stawki.",
  "budżet": "Dzienny budżet kampanii. Gdy się skończy, reklamy znikają do północy.",
  "placement": "Miejsce wyświetlenia reklamy: góra wyników, reszta wyników, karty produktów albo Amazon Business.",
  "modyfikator": "Dopłata procentowa do stawki w danym miejscu wyświetlenia. Np. +50% na górze wyników: stawka 1 € → do 1,50 € tylko tam.",
  "status": "Stan obiektu (aktywny, wstrzymany, zarchiwizowany) albo stan zmiany (wykonana, częściowa, nieudana).",
  "poziom": "Gdzie działa ustawienie: cała kampania albo jedna grupa reklam.",
  "gdzie": "Kampania i grupa reklam, w której obowiązuje wykluczenie.",
  "wykluczenie": "Fraza albo ASIN, przy którym reklama ma się nie wyświetlać.",
  "wykluczona fraza": "Fraza, przy której reklama ma się nie wyświetlać.",
  "typ": "Rodzaj: dopasowanie wykluczenia albo rodzaj reklamy, zależnie od tabeli.",
  "rodzaj": "Rodzaj wykluczenia: fraza albo ASIN.",
  "marnuje": "Ile wydano na frazy z tym fragmentem, które nic nie sprzedały.",
  "gdzie się pali": "Kampanie, w których ta fraza kosztuje najwięcej bez sprzedaży.",
  "przebieg wydatku": "Jak zmieniał się wydatek dzień po dniu w wybranym okresie.",
  "acos poza": "ACOS reklam wyświetlanych poza Amazonem (inne strony i aplikacje).",
  "acos na amazonie": "ACOS tych samych reklam wyświetlanych na Amazonie — do porównania.",

  // Historia zmian
  "kiedy": "Kiedy zmiana została wysłana.",
  "obiekt": "Czego dotyczyła zmiana: kampania, grupa, keyword, target, produkt.",
  "pole": "Które ustawienie zostało zmienione.",
  "źródło": "Skąd przyszła zmiana: MANUAL — ręcznie z ekranu, SUGGESTION — z sugestii, RULE — z reguły.",
  "miesiąc": "Miesiąc kalendarzowy.",
};

export function objasnienie(tekst: string | null | undefined): string | null {
  if (!tekst) return null;
  const klucz = tekst.replace(/\s+/g, " ").trim().toLowerCase();
  return OBJASNIENIA[klucz] ?? null;
}
