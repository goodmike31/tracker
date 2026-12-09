# Analiza kodu: Rachunek Sumienia

Stan: gałąź `main`, commit `2c718f0`, 2026-12-09. Faza 1: tylko analiza, bez zmian w kodzie.

Odwołania `index.html:N` wskazują linię w pliku [index.html](../index.html).
Cztery tezy potwierdziłem testem w przeglądarce Chrome bez okna (headless). Opis testu jest w sekcji „Jak sprawdziłem”.

## Podsumowanie

1. Aplikacja to jeden plik `index.html` (1980 linii): HTML, CSS i JavaScript bez bibliotek, bez buildu, bez testów.
2. Dane leżą w `localStorage` pod kluczem `sins`. Schemat nie ma wersji. Uszkodzony wpis w `localStorage` wyłącza całą aplikację.
3. Ekran „Sprawdź” nie ma połączenia z „Dodaj”. Wynik testu ginie. Test pomija materię czynu, więc nie odróżnia grzechu ciężkiego od powszedniego.
4. Przewodnik jest zaszyty w HTML, nie ma numerów KKK i nie ma wersji EN. Tłumaczenie EN obejmuje nagłówki i 4 pytania testu. Reszta jest tylko po polsku.
5. **Krytyczne:** import kopii zapasowej pozwala wstrzyknąć i wykonać kod (XSS). Potwierdzone testem.
6. **Ważne dla spowiedzi:** ekran „Spowiedź” domyślnie pokazuje tylko 7 ostatnich dni. Starszy niewyspowiadany grzech ciężki nie trafia na listę. Potwierdzone testem.
7. Aplikacja nie ma service workera. Zdanie „działa w pełni offline” w zakładce „O aplikacji” nie ma pokrycia w kodzie.

## 1. Struktura repo, technologie, build, deployment

| Element | Stan |
| --- | --- |
| Pliki | `index.html`, `LICENSE` (MIT). Nic więcej. |
| Technologie | Czysty HTML, CSS, JavaScript w jednym pliku. Brak frameworka i zależności. |
| Build | Brak. Plik działa bez kompilacji. |
| Deployment | GitHub Pages, tryb `legacy`, źródło: gałąź `main`, katalog `/`. Adres: <https://goodmike31.github.io/tracker/> |
| Widoczność repo | Publiczne. |
| Historia | 9 commitów. |

**Skutek dla procesu:** każdy push do `main` od razu publikuje stronę. Tryb `legacy` przepuszcza pliki przez Jekylla, więc katalog `docs/` też trafi do sieci (np. `/tracker/docs/analiza-kodu`). Jeśli raporty mają zostać prywatne, trzeba je wykluczyć przed scaleniem do `main`.

Struktura `index.html`:

| Linie | Zawartość |
| --- | --- |
| 7–448 | CSS |
| 453–475 | Nagłówek, przełącznik języka, 8 zakładek (tylko emoji) |
| 480–570 | O aplikacji |
| 573–640 | Sprawdź |
| 643–703 | Dodaj |
| 706–726 | Lista |
| 729–1224 | Przewodnik (10 przykazań i 7 grzechów głównych, treść w HTML) |
| 1227–1230 | Statystyki |
| 1233–1247 | Spowiedź |
| 1250–1301 | Backup |
| 1305–1979 | JavaScript |

## 2. Dane: gdzie, format, schemat, wersja

**Magazyn:** `localStorage`. Brak IndexedDB, cookies i backendu.

| Klucz | Zawartość | Kod |
| --- | --- | --- |
| `sins` | tablica JSON z wpisami | odczyt `index.html:1473`, zapis m.in. `1541`, `1667`, `1676`, `1833`, `1891` |
| `preferredLanguage` | `pl` albo `en` | `index.html:1459`, `1464` |

**Schemat wpisu** (tworzony w `index.html:1528-1538`):

```json
{
  "id": 1733740800000,
  "description": "tekst",
  "date": "2026-12-09",
  "severity": "ciężki | powszedni",
  "commandment": "1".."10",
  "cardinal": "'' | pycha | chciwość | nieczystość | zazdrość | obżarstwo | gniew | lenistwo",
  "context": "tekst",
  "confessed": false,
  "createdAt": "2026-12-09T06:00:00.000Z"
}
```

Uwagi:

1. **Brak wersji schematu w `localStorage`.** Plik eksportu ma pole `version: '1.0'` (`index.html:1856`), ale import go nie czyta.
2. Wartości wyliczeniowe to polskie słowa ze znakami diakrytycznymi (`ciężki`, `chciwość`). Migracja musi je zachować jako zapisane wartości. Etykiety w interfejsie można zmieniać osobno.
3. `id` to `Date.now()` (liczba). Kod porównuje `id` przez `===` (`index.html:1664`, `1675`). Wpis z `id` jako tekst nie da się oznaczyć ani usunąć.
4. `date` to tekst `RRRR-MM-DD`. `new Date('RRRR-MM-DD')` czyta go jako północ UTC. Filtry okresu (`1594-1603`, `1757-1766`) porównują to z czasem lokalnym. Na granicy okresu wpis może wypaść o dzień.
5. `JSON.parse(localStorage.getItem('sins'))` stoi na najwyższym poziomie skryptu (`index.html:1473`) bez `try`. **Uszkodzony wpis wyłącza całą aplikację** (test „corrupt”).
6. Klucz `sins` dzielą wszystkie strony z domeny `goodmike31.github.io`. Ta sama domena hostuje dziś także `pl-asr-speech-data-survey`. Skrypt z każdej takiej strony może czytać i nadpisywać dane spowiedzi. Ryzyko jest niskie, ale realne.

## 3. „Sprawdź” a pole „Ciężkość” w „Dodaj”

**Połączenia nie ma.** Funkcja `verifyAction()` (`index.html:1551-1583`) wpisuje wynik tylko do `#verification-result`. Nie zapisuje go i nie przekazuje do formularza. Formularz „Dodaj” wymaga ręcznego wyboru „ciężki” albo „powszedni” (`index.html:657-663`, atrybut `required`). Trzeciej opcji nie ma.

Logika testu:

| Odpowiedzi | Wynik w aplikacji |
| --- | --- |
| Choć jedno „Nie” | „✅ TO NIE BYŁ GRZECH” |
| Choć jedna odpowiedź pośrednia | „⚠️ MOŻLIWY GRZECH POWSZEDNI” |
| Cztery „Tak” | „❌ TO BYŁ GRZECH. Przejdź do zakładki Dodaj” |

Problemy:

1. **Test nie pyta o materię.** KKK 1857 wymaga trzech warunków: materia poważna, pełna świadomość, całkowita zgoda. Cztery „Tak” przy materii lekkiej to grzech powszedni (KKK 1862). Aplikacja mówi tylko „to był grzech”.
2. Cztery pytania odpowiadają dwóm warunkom. Pytania 1 i 3 dotyczą świadomości (KKK 1859). Pytania 2 i 4 dotyczą zgody (KKK 1859, 1735).
3. Wyniki brzmią jak wyrok („TO NIE BYŁ GRZECH”, „TO BYŁ GRZECH”). Brakuje komunikatu „omów z kapłanem”.
4. „Nie” przy pytaniu o wiedzę daje „nie grzech”. KKK 1860 mówi, że ignorancja *niedobrowolna* może uwolnić od winy. KKK 1859 mówi, że ignorancja *zawiniona* zwiększa winę. Test tego nie rozróżnia.
5. Komunikaty wyniku są zaszyte po polsku (`1560-1581`). Klucze EN `resultNoSin` itd. istnieją (`1395-1400`), ale kod ich nie używa.

## 4. Treści Przewodnika i tłumaczenie

**Gdzie:** Przewodnik jest zaszyty w HTML (`index.html:734-1223`). Brak pliku danych. Każda sekcja ma dwie kolumny: „🔴 Grzechy ciężkie” i „🟡 Grzechy powszednie”. Grzechy główne mają „Formy ciężkie” i „Formy lekkie”.

**Numery KKK:** brak w całej aplikacji. Ocenę treści zawiera [audyt-tresci.md](audyt-tresci.md).

**Tłumaczenie:** słownik `translations` (`index.html:1308-1415`) i funkcja `setLanguage()` (`1417-1460`). Funkcja podmienia teksty selektorami CSS.

Po przełączeniu na EN zmieniają się:

- tytuł i 8 nagłówków zakładek;
- tytuły 4 rozwijanych sekcji „O aplikacji” i pierwszy akapit prywatności;
- instrukcja i treść 4 pytań testu.

Po przełączeniu na EN zostają po polsku:

- odpowiedzi testu (klucze `answerYes` itd. istnieją, ale są nieużywane);
- wyniki testu (klucze istnieją, nieużywane);
- cały formularz „Dodaj”, lista, filtry, statystyki, spowiedź, backup;
- cały Przewodnik;
- listy punktów w „O aplikacji”;
- wszystkie `alert`, `confirm`, `prompt`;
- daty (zawsze `pl-PL`, `index.html:1659`, `1913`);
- plik „lista do spowiedzi”.

**Wniosek: EN jest niekompletne,** zgodnie z dopiskiem „w trakcie tłumaczenia” (`index.html:565`). Atrybut `<html lang="pl">` się nie zmienia, więc czytnik ekranu czyta tekst EN polskim głosem.

Drobne błędy w treści:

- `index.html:1357` i `1484`: „przeciw **bliźniego** swemu”. W HTML (`676`) i w KKK jest „bliźniemu”.
- `index.html:1189`: „Grubiaństtwo”.
- `index.html:1405`: EN „Remember to keep holy the **Sabbath** day”. Polska formuła KKK to „dzień święty”. Formuły EN nie sprawdziłem w źródle („niezweryfikowane”).
- Nazwy przykazań są w trzech kopiach: HTML `669-678`, `translations.pl.commandments`, `commandmentNames`. Kopie już się rozjechały.

## 5. Backup: walidacja, zgodność wsteczna, XSS

**Eksport** (`index.html:1851-1874`): plik `{ sins, exportDate, version: '1.0' }`. Działa.

**Import** (`index.html:1876-1901`):

1. Walidacja sprawdza tylko, czy `data.sins` to tablica. Nie sprawdza pól, typów ani długości.
2. Import zastępuje wszystkie dane bez scalania. Jedyna ochrona to `confirm`.
3. Pole `version` jest ignorowane. Zgodność wsteczna działa dziś przypadkiem: jest tylko jedna wersja.

**XSS:** lista i spowiedź budują HTML przez `innerHTML` z polami użytkownika bez escapowania.

| Pole | Miejsce | Wektor |
| --- | --- | --- |
| `description` | `index.html:1635`, `1790` | `<img src=x onerror=...>` wykonuje kod |
| `context` | `1639`, `1794` | jak wyżej |
| `cardinal` | `1638`, `1793` | jak wyżej (z importu) |
| `commandment` | `1625`, `1786` (wartość zapasowa) | jak wyżej (z importu) |
| `date` | `1633` przez `formatDate` | niskie ryzyko |
| `id` | `1644-1647` w atrybucie `onclick` | wstrzyknięcie JavaScriptu, działa po kliknięciu |

Dwie drogi ataku:

- **Import cudzego pliku backupu.** Ktoś podsuwa plik „z gotową listą”. Kod wykonuje się na liście i ma dostęp do wszystkich zapisanych grzechów. **Potwierdzone testem.**
- Wpis wpisany ręcznie (self-XSS). Ryzyko niskie, ale escapowanie usuwa oba przypadki.

`showSuccess` i `showError` używają `textContent`, więc są bezpieczne. `setLanguage` wstawia przez `innerHTML` tylko stałe teksty.

## 6. Offline, dostępność, testy

**Offline:** brak service workera i brak manifestu. Zdanie „Aplikacja działa w pełni offline po pierwszym załadowaniu” (`index.html:490`) nie ma pokrycia. Strona może zadziałać z pamięci podręcznej przeglądarki, ale nic tego nie gwarantuje.

**Dostępność:**

1. Zakładki to przyciski z samym emoji (`index.html:467-474`). Brak `aria-label`, `title`, `role="tab"`, `aria-selected`. Czytnik ekranu przeczyta „lupa”, „plus”, „schowek”.
2. Nagłówki Przewodnika i „O aplikacji” to `<div onclick>` (np. `495`, `735`). Nie dostają fokusu z klawiatury i nie mają `aria-expanded`. **Przewodnika nie da się otworzyć z klawiatury.**
3. W kodzie nie ma ani jednego atrybutu `aria-*`, `role` ani `tabindex`.
4. `showTab()` używa globalnego `event` (`index.html:1512`). Działa w obecnych przeglądarkach, ale nie przy wywołaniu z kodu.
5. Język strony się nie zmienia (`lang="pl"` na stałe).
6. Kontrast wg wytycznych dostępności treści internetowych (WCAG 2.1). Poziom AA wymaga 4,5:1 dla zwykłego tekstu:

| Para kolorów | Kontrast | Gdzie | AA |
| --- | --- | --- | --- |
| biały na `#ff9800` | 2,16:1 | etykieta „🟡 Powszedni” | nie |
| `#ef6c00` na `#fff3e0` | 2,81:1 | wynik „możliwy grzech” | nie |
| biały na `#3498db` | 3,15:1 | przyciski, aktywna zakładka, nagłówki Przewodnika | nie |
| `#7f8c8d` na `#f8f9fa` | 3,30:1 | podpisy statystyk | nie |
| biały na `#f44336` | 3,68:1 | etykieta „🔴 Ciężki” | nie |
| biały na `#e74c3c` | 3,82:1 | przycisk „Usuń” | nie |
| `#666` na `#ffebee` | 5,02:1 | szczegóły wpisu | tak |
| biały na `#34495e` | 9,29:1 | nagłówek aplikacji | tak |

**Testy:** brak. Brak `package.json`, testów jednostkowych, CI i lintera.

## Ryzyka i dług techniczny

Kolejność według wagi. Faza 1 niczego nie naprawia. Kolumna „Zakres” mówi, czy plan z Fazy 3 to obejmuje.

| # | Ryzyko | Waga | Zakres |
| --- | --- | --- | --- |
| R1 | XSS przez import i pola tekstowe | krytyczna | tak (migracja i bezpieczeństwo) |
| R2 | Domyślnie 7 dni na ekranie „Spowiedź”: stary grzech ciężki znika z listy (wbrew KKK 1456) | wysoka | częściowo (punkt f) |
| R3 | Uszkodzony `localStorage` wyłącza aplikację | wysoka | tak (wersja schematu, walidacja) |
| R4 | Brak wersji schematu: przyszłe pola (P2) bez migracji | wysoka | tak |
| R5 | „Sprawdź” wydaje wyroki i pomija materię | wysoka | tak (punkt a) |
| R6 | „Oznacz jako wyspowiadane” dotyczy tylko wybranego okresu. Plik „lista do spowiedzi” bierze wszystkie niewyspowiadane. Ekran i plik pokazują co innego. | średnia | częściowo (punkty e, f) |
| R7 | Statystyka „Najczęściej łamane przykazanie” to ranking. Przy zerze wpisów pokazuje „1.” (test „empty”). | średnia | tak (punkt h) |
| R8 | Zdanie o offline bez service workera | średnia | nie, decyzja właściciela |
| R9 | Dostępność: klawiatura, czytnik, kontrast | średnia | nie, decyzja właściciela |
| R10 | Wspólny `localStorage` z innymi stronami `goodmike31.github.io` | niska | częściowo (punkt i: szyfrowanie) |
| R11 | Trzy kopie nazw przykazań, rozjechane | niska | przy okazji punktu b |
| R12 | Martwy kod: drugi `DOMContentLoaded` (`1490-1494`) i nieprawidłowy blok CSS `.commandment-names` (`436-447`) | niska | nie |
| R13 | `alert`, `confirm`, `prompt` tylko po polsku | niska | nie |
| R14 | Brak testów i CI | średnia | częściowo (punkt a: testy tabeli decyzji) |

**Uwaga do testów jednostkowych z punktu a.** Repo nie ma żadnego narzędzia do testów. Najprostsza droga bez nowych zależności: wyjąć tabelę decyzji do osobnego pliku `.js`, testować przez wbudowany `node --test` (Node 18+) i dołączać do strony tagiem `<script>`. To nie wymaga buildu ani `npm install`.

## Jak sprawdziłem

Test w Chrome bez okna, na kopii `index.html` w katalogu tymczasowym (nie w repo). Przed załadowaniem strony skrypt wpisał dane do `localStorage`, a po załadowaniu odczytał wynik z DOM.

| Przypadek | Dane | Wynik |
| --- | --- | --- |
| attack | opis `<img src=x onerror=...>`, `id` z kodem, grzech ciężki sprzed 30 dni | kod z opisu **wykonał się**; kod z `id` jest w `onclick`; stary grzech ciężki **nie ma go** na domyślnej liście spowiedzi |
| benign (kontrola) | zwykły opis | kod się nie wykonał, więc test odróżnia przypadki |
| empty | brak danych | statystyka: „1. Najczęściej łamane przykazanie” przy 0 wpisów |
| corrupt | `sins` = „to nie jest JSON” | skrypt aplikacji przestał działać |

Kontrast policzyłem wzorem WCAG 2.1. Kontrola wzoru: czarny na białym daje 21:1, `#767676` na białym daje 4,54:1. Obie wartości zgadzają się z normą.
