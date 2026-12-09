# Audyt treści: Przewodnik i komunikaty a KKK

Stan: commit `2c718f0`, 2026-12-09. Faza 2: tylko ocena, bez zmian w aplikacji.

## Metoda

**Źródło główne:** Katechizm Kościoła Katolickiego na katechizm.opoka.org.pl, pobrany 2026-12-09.
**Źródło kontrolne:** PDF KKK od właściciela (ks. A. Chorzępa, 2012). Plik leży lokalnie i nie trafia do repo.

Każdy numer KKK w tym dokumencie sprawdziłem w brzmieniu na opoka.org.pl i porównałem z PDF. Oba źródła zgadzają się co do treści. Różnice dotyczą formatowania.

Trzy zastrzeżenia do źródeł:

1. Kopia na opoka.org.pl pochodzi z 2007 r. W kilku paragrafach pokazuje obok siebie starsze i nowsze brzmienie (np. 2042, 2043, 2352). Tam przyjmuję brzmienie z PDF.
2. Kopia z 2007 r. nie zawiera zmiany paragrafu 2267 z 2018 r. Aplikacja go nie używa.
3. Formuł angielskich nie sprawdziłem. Opoka ma tylko tekst polski. Wszystko po angielsku ma status „niezweryfikowane”.

**Statusy w tabelach:**

| Status | Znaczenie | W interfejsie |
| --- | --- | --- |
| **KKK** | KKK mówi o tym wprost. Numer obok. | treść z numerem KKK |
| **opinia pobożna** | Praktyka, tradycja albo zdanie autora. KKK tego nie rozstrzyga. | etykieta „wskazówka” |
| **niezgodne** | Klasyfikacja przeczy KKK albo idzie dalej, niż KKK pozwala. | do poprawy |

Cytaty z KKK stoją w cudzysłowie obok numeru paragrafu. Propozycje tekstów do interfejsu też stoją w cudzysłowie, zawsze po słowie „Proponuję”, „Dodać” albo „Dopisać”.

„KKK” nie znaczy, że aplikacja ma dobrą kolumnę. Gdy KKK podaje warunek, a aplikacja go pomija, proponuję poprawkę także przy statusie „KKK”.

## Ustalenia ogólne

**G1. Kolumny „grzechy ciężkie / powszednie” mieszają materię z grzechem.**
KKK 1857: grzech śmiertelny wymaga trzech warunków naraz: materii poważnej, pełnej świadomości i całkowitej zgody. KKK 1858: materię ciężką określa Dekalog. KKK 1862: przy materii ciężkiej bez pełnego poznania lub zgody grzech jest powszedni.
Lista „grzechy ciężkie” mówi więc tylko o materii.
**Propozycja:** trzy kolumny: „Materia ciężka (KKK 1858)”, „Zależy od okoliczności”, „Materia lekka”. Nad każdą sekcją jedno zdanie: „Materia ciężka to grzech ciężki tylko przy pełnej świadomości i całkowitej zgodzie (KKK 1857). W razie wątpliwości omów z kapłanem.”

**G2. Grzechy główne to wady, nie miara ciężkości.** Potwierdzone, szczegóły niżej.

**G3. Brakuje rozróżnienia: pokusa, uczucie, zgoda.**
- Pokusa bez przyzwolenia nie szkodzi (KKK 1264, 2847).
- Pożądanie, „nie będąc samo w sobie grzechem, skłania człowieka do popełniania grzechów” (KKK 2515).
- Uczucia „same w sobie nie są ani dobre, ani złe” (KKK 1767).

Kilka pozycji nazywa grzechem coś, co według KKK grzechem nie jest. To podsyca skrupuły.

**G4. Przewodnik nie ma ani jednego numeru KKK**, a zakładka „O aplikacji” obiecuje „Zrozumienia natury grzechów według nauki Kościoła” (`index.html:547`).

**G5. Wewnętrzna sprzeczność:** „Nienawiść” stoi wśród grzechów powszednich (5. przykazanie) i wśród form ciężkich (gniew).

**G6. Dobre podstawy dla zasad aplikacji:**
- KKK 1861: „sąd nad osobami powierzyć sprawiedliwości i miłosierdziu Bożemu”. Wspiera zasadę „aplikacja nie wydaje wyroków”.
- KKK 1784: wychowanie sumienia „chroni lub uwalnia od (…) fałszywego poczucia winy”. Wspiera zasadę „ograniczać skrupuły”.

## Pięć znanych problemów: weryfikacja

| # | Teza z zadania | Werdykt | Podstawa |
| --- | --- | --- | --- |
| 1 | Grzechy główne mają „formy ciężkie i lekkie”, a ciężkość wynika z materii i trzech warunków, nie z nazwy wady | **potwierdzone** | KKK 1857, 1858, 1865, 1866. KKK 1866: wady nazywa się „głównymi”, „ponieważ powodują inne grzechy i inne wady”. |
| 2 | Nienawiść jako powszednia, a KKK mówi inaczej | **potwierdzone** | KKK 2303: „Nienawiść jest grzechem ciężkim, gdy dobrowolnie życzy się bliźniemu poważnej szkody”. KKK 2302: gniew jest śmiertelny, gdy „posuwa się do dobrowolnego pragnienia zabójstwa lub ciężkiego zranienia”. |
| 3 | „Odrzucone nieczyste myśli” to nie grzech; zostawić „świadome rozkoszowanie się” (2528) | **teza potwierdzona, numer do poprawy** | Brak zgody wyklucza grzech ciężki (KKK 1857), a odrzucona pokusa nie szkodzi (KKK 1264, 2515, 2847). **Ale KKK 2528** to podsumowanie „W skrócie” z cytatem Mt 5,28: „Każdy, kto pożądliwie patrzy na kobietę…”. O upodobaniu w myślach mówi **KKK 2520**: „odrzucenie jakiegokolwiek upodobania w myślach nieczystych”. Proponuję cytować 2520 i 2528 razem. |
| 4 | „Hobby ponad modlitwę” to wskazówka, nie doktryna | **potwierdzone** | KKK nie zawiera takiej normy. Podobnych pozycji jest więcej, patrz status „opinia pobożna” w tabelach. |
| 5 | Lenistwo a KKK 2094 | **częściowo niezgodne** | KKK 1866 nazywa ten grzech „lenistwo lub znużenie duchowe”. KKK 2094: „Znużenie lub lenistwo duchowe posuwa się do odrzucenia radości pochodzącej od Boga i do odrazy wobec dobra Bożego”. To grzech przeciw miłości Boga. Z 8 przykładów aplikacji 1 pasuje wprost, 2 częściowo, a 5 dotyczy pracy i obowiązków. Szczegóły w tabeli „Lenistwo”. |

## Przykazania 1–10

Kolumna „Teraz” mówi, gdzie pozycja stoi w aplikacji: **C** = „grzechy ciężkie”, **P** = „grzechy powszednie”.

### 1. Nie będziesz miał bogów cudzych przede Mną

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Bałwochwalstwo | C | KKK | 2112–2114 | Bez zmian. Dopisać: „ubóstwienie stworzenia: władzy, przyjemności, pieniędzy” (2113). |
| Magia, wróżbiarstwo | C | KKK | 2116–2117 | Rozdzielić. „Magia i czary” to materia ciężka: „w poważnej sprzeczności z cnotą religijności” (2117). „Wróżby, horoskopy, spirytyzm” KKK każe odrzucić (2116), ale nie mówi wprost o ciężarze: kolumna „zależy”, „omów z kapłanem”. |
| Porzucenie wiary | C | KKK | 2089 | Nazwa KKK: apostazja, czyli „całkowite porzucenie wiary chrześcijańskiej” (2089). |
| Bluźnierstwo przeciw Bogu | C | KKK | 2148 | Usunąć z 1. przykazania. KKK omawia bluźnierstwo przy 2. przykazaniu, a pozycja już tam jest. |
| Stawianie czegoś ponad Boga | C | KKK | 2113 | Scalić z „Bałwochwalstwo”, to ta sama treść. |
| Przesądy | P | KKK | 2110–2111 | Nazwa KKK: zabobon. KKK 2111: „gdy przypisuje się jakieś magiczne znaczenie pewnym praktykom”. KKK nie podaje ciężaru: kolumna „zależy”. |
| Lekceważenie świętości | P | opinia pobożna | (2120) | Zbyt ogólne. Profanacja sakramentów i miejsc świętych to „świętokradztwo”, „grzech ciężki” (2120), czyli inna kolumna. Doprecyzować albo usunąć. |
| Przywiązanie do dóbr | P | KKK | 1863, 2536 | Przenieść do 10. przykazania lub do korzenia „chciwość”. |
| Stawianie hobby ponad modlitwę | P | opinia pobożna | brak | Oznaczyć „wskazówka”. |
| *Brak:* świętokradztwo, np. Komunia w stanie grzechu ciężkiego | brak | KKK | 2120, 1385, 1415 | Dodać do „materia ciężka”: KKK 2120 mówi wprost „grzech ciężki”. |
| *Brak:* rozpacz i zuchwała ufność | brak | KKK | 2091–2092 | Do rozważenia. |
| *Brak:* dobrowolne wątpienie w wiarę | brak | KKK | 2088 | Do rozważenia. KKK 2088 odróżnia wątpienie dobrowolne od niedobrowolnego. To ważne przy skrupułach. |

### 2. Nie będziesz brał imienia Pana Boga swego nadaremnie

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Bluźnierstwo | C | KKK | 2148 | Bez zmian. KKK 2148: „Ze swej natury jest grzechem ciężkim”. |
| Krzywoprzysięstwo | C | KKK | 2150–2152 | Bez zmian. KKK 2152: „Wiarołomstwo jest poważnym brakiem szacunku”. |
| Łamanie ślubów zakonnych | C | KKK | 2101–2103 | Obowiązek wypełnienia ślubu jest w KKK (2102). Ciężaru KKK nie podaje, a Kościół może zwolnić ze ślubu (2103). Przenieść do „zależy” i dodać „omów z kapłanem”. Uwaga: KKK omawia śluby przy 1. przykazaniu. |
| Przeklinanie z nienawiścią | C | KKK | 2148 | Doprecyzować: KKK 2148 opisuje bluźnierstwo jako polegające „na wypowiadaniu przeciw Bogu (…) słów nienawiści”. Scalić z „Bluźnierstwo”. |
| Przeklinanie z przyzwyczajenia | P | KKK | 2149, 1735 | Doprecyzować według 2149: „Przekleństwa posługujące się imieniem Boga bez intencji bluźnierstwa są brakiem szacunku wobec Pana”. Nawyk może zmniejszyć winę (1735). |
| Lekkomyślne używanie imienia Boga | P | KKK | 2146 | Bez zmian. |
| Nieprzemyślane obietnice Bogu | P | opinia pobożna | 2101–2102 | Ślub to „świadomą i dobrowolną obietnicę uczynioną Bogu” (2102), więc obietnica nieprzemyślana nim nie jest. Proponuję: „Niedotrzymanie przyrzeczenia złożonego Bogu” (2101) i wskazówka „omów z kapłanem”. |

### 3. Pamiętaj, abyś dzień święty święcił

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Opuszczenie Mszy w niedzielę | C | KKK | 2180–2181 | Dodać warunek z KKK 2181: „dobrowolnie”, bez „ważnego powodu (np. choroba, pielęgnacja niemowląt)” i bez dyspensy. Dodać święta nakazane (2180). |
| Praca zarobkowa w niedzielę | C | **niezgodne** | 2185, 2187, 2188 | KKK nie nazywa jej grzechem ciężkim. KKK 2185: „Obowiązki rodzinne lub ważne zadania społeczne stanowią słuszne usprawiedliwienie”. Proponuję: „Niepotrzebne prace, które przeszkadzają w czci Bogu i odpoczynku” (2185), kolumna „zależy”. |
| Zmuszanie innych do pracy | C | KKK | 2187 | Brzmienie KKK: „unikać narzucania – bez potrzeby – drugiemu tego, co przeszkodziłoby mu w zachowywaniu dnia Pańskiego”. Ciężaru KKK nie podaje: kolumna „zależy”. |
| Spóźnienie na Mszę | P | opinia pobożna | brak | Oznaczyć „wskazówka”. |
| Rozproszenie podczas nabożeństwa | P | **niezgodne** | 2729, 1735 | KKK 2729: „Najczęstszą trudnością w naszej modlitwie jest roztargnienie”. KKK nie nazywa go grzechem. Mimowolne roztargnienie nie ma zgody. Proponuję: „Dobrowolne trwanie w roztargnieniu” jako wskazówka, albo usunąć. |
| Drobne prace domowe | P | **niezgodne** | 2185 | Obowiązki rodzinne usprawiedliwiają pracę w niedzielę (2185). Usunąć. Pozycja podsyca skrupuły. |

### 4. Czcij ojca swego i matkę swoją

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Krzywdzenie rodziców | C | KKK | 1858, 2214–2218 | Bez zmian. KKK 1858: „poważniejszym jest przemoc wobec rodziców aniżeli wobec kogoś obcego”. |
| Porzucenie w potrzebie | C | KKK | 2218 | Dodać „w miarę możności” (2218). |
| Poważne przekleństwa | C | opinia pobożna | 2214–2216 | Niejasne. Proponuję: „Poważne znieważenie rodziców”. |
| Całkowite zerwanie kontaktu | C | opinia pobożna | 2218 | KKK nie mówi o zerwaniu kontaktu. Bywa ono ochroną przed przemocą. Przenieść do „zależy” i dodać „omów z kapłanem”. |
| Nieposłuszeństwo | P | KKK | 2216–2217 | Dodać warunki z 2217: obowiązek posłuszeństwa trwa, „tak długo jak dziecko mieszka z rodzicami”, i nie obejmuje sytuacji, gdy „jest rzeczą moralnie złą być posłusznym danemu poleceniu”. |
| Brak szacunku | P | KKK | 2214–2215 | Bez zmian, kolumna „zależy”. |
| Rzadki kontakt | P | opinia pobożna | (2218) | Oznaczyć „wskazówka”. |
| Niecierpliwość | P | opinia pobożna | 1767 | Uczucie samo w sobie nie jest grzechem (1767). Oznaczyć „wskazówka”. |
| *Brak:* obowiązki rodziców, pracodawców, obywateli | brak | KKK | 2199, 2221–2231, 2240 | Dziś sekcja dotyczy tylko dzieci. Do decyzji, patrz D7. |

### 5. Nie zabijaj

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Zabójstwo | C | KKK | 2268 | Brzmienie KKK: „zabójstwa bezpośredniego i zamierzonego”. |
| Samobójstwo | C | KKK | 2280–2283 | Dodać 2282: „Ciężkie zaburzenia psychiczne, strach (…) mogą zmniejszyć odpowiedzialność” i 2283: „Nie powinno się tracić nadziei”. Patrz D6. |
| Aborcja | C | KKK | 2270–2272 | Dodać „formalne współdziałanie” (2272) i zdanie z 2272: „Kościół nie zamierza przez to ograniczać zakresu miłosierdzia”. |
| Poważne pobicia | C | KKK | 2302 | KKK nie wymienia pobicia. Zasada z 2302: gniew z dobrowolnym pragnieniem „ciężkiego zranienia” to grzech śmiertelny. Proponuję: „Zadanie komuś poważnej krzywdy fizycznej”. |
| Jazda pod wpływem | C | KKK | 2290 | Brzmienie KKK: „Ci, którzy w stanie nietrzeźwym (…) zagrażają bezpieczeństwu drugiego człowieka i swemu własnemu (…) ponoszą poważną winę”. |
| Gniew i złość | P | **niezgodne** | 1767, 2302 | Rozdzielić na trzy pozycje. Uczucie gniewu bez zgody to nie grzech (1767). „Pragnienie odwetu” jest niedozwolone (2302), kolumna „zależy”. Gniew z dobrowolnym pragnieniem zabójstwa lub ciężkiego zranienia to materia ciężka (2302). |
| Nienawiść | P | **niezgodne** | 2303 | Osobna pozycja: grzech, „gdy człowiek dobrowolnie chce dla niego zła”. Grzech ciężki, „gdy dobrowolnie życzy się bliźniemu poważnej szkody”. |
| Życzenie źle | P | **niezgodne** | 2303 | Scalić z „Nienawiść” według kryterium z 2303. |
| Zaniedbanie zdrowia | P | KKK | 2288 | „Mamy się o nie rozsądnie troszczyć” (2288). Kolumna „zależy”. |
| *Brak:* zgorszenie | brak | KKK | 2284 | Dodać. KKK 2284: „Zgorszenie jest poważnym wykroczeniem, jeśli uczynkiem lub zaniedbaniem dobrowolnie doprowadza drugiego człowieka do poważnego wykroczenia”. |
| *Brak:* narkotyki | brak | KKK | 2291 | Dodać: „Jest ciężkim wykroczeniem, chyba że wynika ze wskazań ściśle lekarskich”. |

### 6. Nie cudzołóż

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Czyny nieczyste | C | KKK | 2351–2356 | Zbyt ogólne. Proponuję: „Dobrowolne czyny przeciw czystości”. Przy masturbacji dodać 2352: niedojrzałość uczuciowa, nawyki, lęk „mogą zmniejszyć, a nawet zredukować do minimum winę moralną”. |
| Pornografia | C | KKK | 2354 | Bez zmian. KKK: „Pornografia jest ciężką winą”. |
| Seks przed ślubem | C | KKK | 2353 | Nazwa KKK: „nierząd”, „w poważnej sprzeczności z godnością osoby”. |
| Cudzołóstwo | C | KKK | 2380–2381 | Bez zmian. |
| Nieczyste myśli (odrzucone) | P | **niezgodne** | 1264, 2515, 2847 | Usunąć z listy grzechów. Dodać informację: „Odrzucona pokusa to nie grzech, tylko walka” (1264, 2847). Myśli należą do 9. przykazania. |
| Nieprzyzwoite żarty | P | opinia pobożna | 2521–2523 | Oznaczyć „wskazówka”, oparta na wstydliwości. |
| Prowokacyjny strój | P | opinia pobożna | 2522 | KKK 2522: wstydliwość „wpływa na wybór ubioru”. Ciężaru KKK nie podaje. Oznaczyć „wskazówka”. |

### 7. Nie kradnij

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Kradzież większej wartości | C | KKK | 1858, 2408, 2412 | KKK nie podaje progu wartości. Dodać wyjątek z 2408 (nagła i oczywista konieczność) i obowiązek zwrotu (2412). |
| Oszustwa finansowe | C | KKK | 2409 | Bez zmian. |
| Lichwa | C | KKK | 2269 | KKK omawia ją przy 5. przykazaniu: lichwiarstwo, które powoduje głód i śmierć, to pośrednie zabójstwo. Doprecyzować. |
| Niepłacenie podatków | C | KKK | 2240, 2409 | KKK 2409 wymienia „przestępstwa podatkowe”, ciężaru nie podaje. Kolumna „zależy”. |
| Drobne kradzieże | P | KKK | 1862, 2408, 2412 | Materia lekka to pojęcie z 1862. KKK nie podaje progu. Dodać: obowiązek zwrotu (2412). |
| Marnotrawstwo | P | KKK | 2409 | Bez zmian. |
| Niewracanie pożyczek | P | **niezgodne** | 2409, 2411, 2412 | KKK 2409 wymienia „umyślnego zatrzymywania rzeczy pożyczonych” wśród wykroczeń przeciw 7. przykazaniu. Ciężar zależy od wartości. Przenieść do „zależy” i dodać zwrot (2412). |
| Drobne oszustwa | P | KKK | 2409, 2412 | Dodać obowiązek naprawienia szkody. |

### 8. Nie mów fałszywego świadectwa przeciw bliźniemu swemu

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Fałszywe świadectwo w sądzie | C | KKK | 2476 | Bez zmian. |
| Poważne oszczerstwa | C | KKK | 2477, 2479, 2487 | Dodać obowiązek naprawienia krzywd (2487). |
| Kłamstwa szkodzące | C | KKK | 2484 | Brzmienie KKK: kłamstwo staje się śmiertelne, „gdy poważnie narusza cnotę sprawiedliwości i miłości”. |
| Ujawnienie tajemnicy spowiedzi | C | KKK | 1467, 2490 | Obowiązek dotyczy spowiednika (2490). Dla świeckiego użytkownika lepsza pozycja: „Ujawnienie powierzonej tajemnicy bez poważnej przyczyny” (2491). Do decyzji. |
| Drobne kłamstwa | P | KKK | 2484 | Bez zmian. KKK: „Kłamstwo samo w sobie stanowi jedynie grzech powszedni”. |
| Plotkowanie | P | KKK | 2477, 2479 | Nazwa KKK: „obmowa”. Narusza sprawiedliwość i miłość (2479). Ciężar zależy od krzywdy: kolumna „zależy”, plus naprawienie (2487). |
| Ujawnianie sekretów | P | KKK | 2489–2491 | KKK 2491: nie wolno ujawniać „bez poważnej i proporcjonalnej przyczyny”. Kolumna „zależy”. |
| Przesadzanie | P | opinia pobożna | brak | Oznaczyć „wskazówka”. |
| *Brak:* pochopny sąd | brak | KKK | 2477–2478 | Do rozważenia. |
| *Brak:* pochlebstwo | brak | KKK | 2480 | Dobry przykład dla użytkownika. KKK sam podaje oba progi: „poważne przewinienie”, gdy przyczynia się do grzechów ciężkich, i „grzech powszedni”, gdy chodzi tylko o bycie miłym. |

### 9. Nie pożądaj żony bliźniego swego

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Świadome pożądanie nieczyste | C | KKK | 2520, 2528, 2380 | KKK 2520 wymienia „odrzucenie jakiegokolwiek upodobania w myślach nieczystych”. Mt 5,28 (2528). „Chrystus potępia cudzołóstwo nawet w postaci zwykłego pożądania” (2380). |
| Planowanie cudzołóstwa | C | KKK | 2380 | Bez zmian. |
| Fantazjowanie o osobach | C | KKK | 2520 | Dodać „dobrowolne”. Scalić z „Świadome pożądanie”, to ta sama treść. |
| Nieczyste myśli (odrzucone) | P | **niezgodne** | 1264, 1857, 2847 | Usunąć. Zastąpić zdaniem: „Myśl, którą odrzucasz, to pokusa, nie grzech”. |
| Mimowolne pożądanie | P | **niezgodne** | 2515, 1264 | Usunąć. Pożądanie „nie będąc samo w sobie grzechem” (2515). |
| Nieczyste marzenia | P | **niezgodne** | 1735, 1857, 2520 | Niejasne. Sen nie ma świadomości ani zgody, więc to nie grzech. Marzenie na jawie z upodobaniem to pozycja „Świadome pożądanie”. Usunąć. |

### 10. Ani żadnej rzeczy, która jego jest

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Silna zawiść szkodząca | C | KKK | 2539 | Kryterium z KKK: „Zazdrość jest grzechem śmiertelnym, gdy życzy bliźniemu poważnego zła”. |
| Planowanie kradzieży z zazdrości | C | KKK | 2534, 2536 | Bez zmian. |
| Radość z cudzego nieszczęścia | C | **niezgodne** | 2539 | KKK wymienia ją jako owoc zazdrości, ale nie nazywa jej zawsze grzechem ciężkim. Przenieść do „zależy” z kryterium z 2539. |
| Zazdrość o cudze dobra | P | KKK | 2537, 2539 | Dodać 2537: pragnienie, by coś otrzymać „w sposób sprawiedliwy”, nie jest wykroczeniem. |
| Niezadowolenie z losu | P | opinia pobożna | brak | Oznaczyć „wskazówka”. |
| Porównywanie się | P | opinia pobożna | brak | Oznaczyć „wskazówka”. Ryzyko skrupułów. |

**Formuła przykazań.** Tekst w aplikacji to wariant modlitewnikowy. Formuła katechetyczna KKK (tabela przed 2052, opoka i PDF) brzmi: „1. Nie będziesz miał cudzych bogów przede Mną”, „2. Nie będziesz brał imienia Pana Boga twego nadaremno”, „9. Nie pożądaj żony bliźniego twego”. Numeracja jest zgodna. Brzmienie zostawiam do decyzji (D9).

## Siedem grzechów głównych

**Ustalenie dla wszystkich siedmiu.** KKK 1865: grzech „rodzi wadę wskutek powtarzania tych samych czynów”. KKK 1866: wady „nazywa się (…) »głównymi«, ponieważ powodują inne grzechy i inne wady”. Ciężar ma konkretny czyn, a ocenia się go według przykazania (1858) i trzech warunków (1857).
**Propozycja:** jedna lista „korzeni” bez podziału na formy ciężkie i lekkie. Każdy korzeń ma opis z KKK i przykładowe przejawy. Każdy przejaw wskazuje przykazanie, przy którym ocenia się ciężar.

**Nazwy i kolejność wg KKK 1866:** pycha, chciwość, zazdrość, gniew, nieczystość, łakomstwo, lenistwo lub znużenie duchowe.
Aplikacja używa nazwy „obżarstwo” zamiast „łakomstwo” i „lenistwo” zamiast „lenistwo lub znużenie duchowe”. Zapisane wartości (`obżarstwo`, `lenistwo`) trzeba zostawić w danych dla zgodności. Zmienić tylko etykiety.

### Pycha

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| (korzeń) | brak | KKK | 1866, 1850, 2094, 2540 | Opis z 1850: grzech jest „miłością siebie, posuniętą aż do pogardy Boga”. Nienawiść do Boga „rodzi się z pychy” (2094). |
| Pogarda dla Boga | C | KKK | 2094 | Przejaw. Ocena przy 1. przykazaniu. |
| Arogancja wobec innych | C | opinia pobożna | brak | Przejaw, „wskazówka”. |
| Brak pokory | C | **niezgodne** | 1866 | Nazwa wady to nie miara ciężkości. Przejaw, „wskazówka”. |
| Przekonanie o nieomylności | C | opinia pobożna | brak | Przejaw, „wskazówka”. |
| Przechwałki, próżność, lekceważenie rad, nadmierna dbałość o wygląd | P | opinia pobożna | brak | Przejawy, „wskazówka”. |

### Chciwość

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| (korzeń) | brak | KKK | 1866, 2536 | Opis z 2536: przykazanie zabrania „nieumiarkowanej zachłanności, zrodzonej z pozbawionej miary żądzy bogactw i ich potęgi”. |
| Skrajne skąpstwo | C | opinia pobożna | brak | Przejaw, „wskazówka”. |
| Lichwa i wyzysk | C | KKK | 2269, 2409 | Przejaw. Ocena przy 7. przykazaniu. |
| Kradzież z chciwości | C | KKK | 2408 | Przejaw. Ocena przy 7. przykazaniu. |
| Pieniądze ponad Boga | C | KKK | 2113 | Przejaw. Bałwochwalstwo pieniędzy, ocena przy 1. przykazaniu. |
| Przywiązanie do dóbr | P | KKK | 1863, 2536 | Przejaw. |
| Niechęć do dzielenia | P | opinia pobożna | brak | Przejaw, „wskazówka”. |
| Zazdrość o pieniądze | P | **niezgodne** | 2539 | To zazdrość, nie chciwość. Przenieść do korzenia „zazdrość”. |
| Niepotrzebne oszczędzanie | P | opinia pobożna | brak | Usunąć albo „wskazówka”. Rozsądne oszczędzanie nie jest grzechem. Pozycja podsyca skrupuły. |

### Zazdrość

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| (korzeń) | brak | KKK | 1866, 2538–2540 | Opis z 2539: „smutek doznawany z powodu dobra drugiego człowieka i nadmierne pragnienie przywłaszczenia go sobie”. |
| Nienawiść z zazdrości | C | KKK | 2539, 2303 | Przejaw. Ocena według 2303. |
| Radość z cudzego nieszczęścia | C | **niezgodne** | 2539 | Przejaw, ocena według 2539. Nie zawsze ciężka. |
| Szkodzenie z zawiści | C | KKK | 2539 | Przejaw. |
| Plotki z zazdrości | C | KKK | 2539, 2477 | Przejaw. Ocena przy 8. przykazaniu. |
| Smutek z cudzego sukcesu | P | KKK | 2539 | To definicja zazdrości. Przejaw. Samo uczucie bez zgody to nie grzech (1767). |
| Porównywanie się, niezadowolenie z losu | P | opinia pobożna | brak | Przejawy, „wskazówka”. |
| Zazdrość o talenty | P | KKK | 2539 | Przejaw. |

### Gniew

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| (korzeń) | brak | KKK | 1866, 2302 | Opis z 2302: „Gniew jest pragnieniem odwetu”. |
| Złość prowadząca do przemocy | C | KKK | 2302 | Przejaw. Ocena przy 5. przykazaniu. |
| Planowanie zemsty | C | KKK | 2302 | Przejaw. KKK: „Pragnienie odwetu celem zaszkodzenia karanemu jest niedozwolone”. |
| Nienawiść do osoby | C | KKK | 2303 | **Wyjąć z gniewu** zgodnie z zadaniem. Nienawiść to osobna pozycja przy 5. przykazaniu (2303). |
| Niszczenie w gniewie | C | KKK | 2409 | Przejaw. „Świadome wyrządzanie szkody (…) domaga się odszkodowania” (2409). |
| Chwilowy gniew, irytacja | P | **niezgodne** | 1767 | Samo uczucie to nie grzech (1767). Zostawić tylko „dobrowolne podsycanie gniewu” jako przejaw. |
| Niecierpliwość, grubiaństwo | P | opinia pobożna | brak | Przejawy, „wskazówka”. Poprawić literówkę „Grubiaństtwo”. |

### Nieczystość

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| (korzeń) | brak | KKK | 1866, 2351 | Opis z 2351: „Rozwiązłość jest nieuporządkowanym pożądaniem lub nieumiarkowanym korzystaniem z przyjemności cielesnych”. |
| Czyny nieczyste, pornografia, stosunki przed ślubem, cudzołóstwo | C | KKK | 2352–2354, 2380 | Przejawy. Ocena przy 6. przykazaniu. |
| Świadome pożądanie | C | KKK | 2520 | Przejaw. Ocena przy 9. przykazaniu. |
| Nieczyste myśli (odrzucone) | P | **niezgodne** | 1264, 2847 | Usunąć. |
| Nieczyste żarty, niepotrzebne patrzenie, prowokacyjny strój | P | opinia pobożna | 2520–2522 | Przejawy, „wskazówka”. |

### Łakomstwo (w aplikacji: obżarstwo)

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| (korzeń) | brak | KKK | 1866, 2290 | Zmienić nazwę na „łakomstwo” (1866). Opis z 2290: „Cnota umiarkowania uzdalnia do unikania wszelkiego rodzaju nadużyć dotyczących pożywienia, alkoholu, tytoniu i leków”. |
| Alkoholizm | C | **niezgodne** | 1735, 1860 | Uzależnienie to stan, nie pojedynczy czyn. Nawyki i „zaburzenia patologiczne” zmniejszają winę (1735, 1860). Proponuję: „Dobrowolne upicie się”, „omów z kapłanem”, oraz zachętę do szukania pomocy. |
| Upijanie do nieprzytomności | C | opinia pobożna | 2290 | KKK wymaga umiarkowania (2290). Wprost „poważną winę” KKK podaje przy zagrożeniu innych. Ciężkość samego upicia to tradycja moralna, nie tekst KKK. |
| Objadanie do wymiotów | C | **niezgodne** | 1735, 1860 | Opis pasuje do zaburzenia odżywiania. KKK: „zaburzenia patologiczne” zmniejszają winę (1860). Usunąć. Pozycja może zranić osobę chorą. |
| Zaniedbanie rodziny przez nałogi | C | opinia pobożna | 2290, 2218 | Przejaw, „wskazówka”. |
| Przejadanie się, nadmierne picie, łakomstwo, brak umiarkowania | P | KKK | 2290 | Przejawy. „Łakomstwo” to nazwa korzenia, więc usunąć z listy przejawów. |

### Lenistwo lub znużenie duchowe

| Treść | Teraz | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| (korzeń) | brak | KKK | 1866, 2094, 2733 | Zmienić nazwę na „lenistwo lub znużenie duchowe” (1866). Opis z 2094: „posuwa się do odrzucenia radości pochodzącej od Boga i do odrazy wobec dobra Bożego”. |
| Zobojętnienie na zbawienie | C | KKK | 2094 | Pasuje wprost. Nazwa KKK: „obojętność”. |
| Zaniedbanie życia duchowego | C | KKK | 2094 | Pasuje częściowo. Nazwa KKK: „oziębłość”. KKK nie nazywa jej grzechem ciężkim: przejaw bez etykiety ciężkości. |
| Lenistwo w modlitwie | P | KKK | 2733 | Pasuje częściowo. KKK 2733 opisuje znużenie w modlitwie jako „rodzaj depresji”. Dodać uwagę: zniechęcenie i depresja to nie to samo co grzech. Omów z kapłanem, a przy depresji szukaj też pomocy lekarza. |
| Lenistwo szkodzące rodzinie | C | opinia pobożna | brak | Nie dotyczy acedii. Przejaw, „wskazówka”. |
| Odmowa pracy bez powodu | C | opinia pobożna | 2427 | KKK 2427: „Praca jest zatem obowiązkiem”. Ciężaru KKK nie podaje. Przejaw, „wskazówka”. |
| Odkładanie obowiązków, brak zaangażowania | P | opinia pobożna | brak | Nie dotyczy acedii. Przejawy, „wskazówka”. |
| Próżnowanie w pracy | P | KKK | 2409 | KKK 2409 wymienia „źle wykonane prace” przy 7. przykazaniu. Przejaw, ocena przy 7. przykazaniu. |

## Inne treści aplikacji

| Miejsce | Treść | Status | KKK | Proponowana poprawka |
| --- | --- | --- | --- | --- |
| Dodaj, `index.html:660` | „Grzech ciężki (obowiązek spowiedzi)” | KKK | 1457 | Bez zmian. |
| Dodaj, `index.html:661` | „Grzech powszedni (zalecana spowiedź)” | KKK | 1458 | Bez zmian. KKK: „nie jest ściśle konieczne, niemniej jest przez Kościół gorąco zalecane”. |
| Dodaj | Wybór tylko „ciężki” albo „powszedni”, pole wymagane | **niezgodne** | 1857, 1862 | Dodać trzeci stan „wątpliwy – omów z kapłanem” (punkt a). |
| Sprawdź, `index.html:1567` | „✅ TO NIE BYŁ GRZECH” | **niezgodne** | 1859–1860 | Wyrok zamiast sugestii. Ignorancja zawiniona nie zwalnia z winy (1859). Proponuję: „Prawdopodobnie brak winy ciężkiej. W razie wątpliwości omów z kapłanem”. |
| Sprawdź, `index.html:1573` | „⚠️ MOŻLIWY GRZECH POWSZEDNI” | KKK | 1862 | Treść zgodna z 1862. Zmienić formę na sugestię. |
| Sprawdź, `index.html:1579` | „❌ TO BYŁ GRZECH” | **niezgodne** | 1857, 1862 | Wynik pomija materię. Przy materii lekkiej to grzech powszedni (1862). |
| Spowiedź | Domyślny okres 7 dni | **niezgodne** | 1456 | Należy wyznać „wszystkie grzechy śmiertelne, których są świadomi” (1456). Domyślnie: „wszystkie niewyspowiadane”. Grzechy ciężkie zawsze na liście. |
| Statystyki | „Najczęściej łamane przykazanie” | opinia pobożna | 1784 | Ranking jest sprzeczny z zasadą aplikacji. KKK 1784 mówi o uwalnianiu od „fałszywego poczucia winy”. Zmiana w punkcie h. |
| Przewodnik, nagłówek | „☠️ Siedem Grzechów Głównych” | opinia pobożna | 1866 | Nazwa zgodna z KKK. Czaszka to wybór stylu. Do decyzji. |
| Przewodnik, wstęp | „przykłady grzechów ciężkich i powszednich” | **niezgodne** | 1857–1858 | „przykłady materii ciężkiej i lekkiej” (G1). |
| Spowiedź (brak) | Żal, postanowienie poprawy, zadośćuczynienie | brak | 1448, 1451, 1459–1460 | Brak w aplikacji. Wchodzi w punkty d i e. |
| Spowiedź (brak) | Rachunek sumienia „w świetle słowa Bożego” | brak | 1454 | Brak w aplikacji. Wchodzi w punkt g. |
| Spowiedź (brak) | Naprawienie krzywd | brak | 1459, 2412, 2487 | Brak w aplikacji. Wchodzi w punkt d. |

## Sprawdzenie numerów KKK z planu Fazy 3

| Punkt | Numer z zadania | Wynik |
| --- | --- | --- |
| d, rodzaj | 1853 | **zgodne.** KKK: grzechy „myślą, mową, uczynkiem i zaniedbaniem”. |
| d, ile razy | brak numeru | **niezweryfikowane.** KKK 1420–1498 nie wspomina o liczbie grzechów. Obowiązek podania liczby jest w Kodeksie Prawa Kanonicznego (kan. 988 § 1), ale tego nie sprawdziłem w źródle. |
| d, postanowienie | 1451 | **zgodne.** Żal to „ból duszy (…) z postanowieniem niegrzeszenia w przyszłości”. |
| d, naprawienie | 1459 | **zgodne.** „oddać rzeczy ukradzione, przywrócić dobrą sławę (…), wynagrodzić krzywdy”. Także 2412 i 2487. |
| e, pokuta | 1459–1460 | **zgodne.** |
| f, obowiązek roczny | 1457 | **zgodne.** „przynajmniej raz w roku wyznać wiernie wszystkie swoje grzechy ciężkie”. Także 2042. |
| f, Komunia | 1457 | **zgodne z zastrzeżeniem.** KKK 1457 ma wyjątek: „chyba że ma ważny motyw przyjęcia Komunii, a nie ma możliwości przystąpienia do spowiedzi”. Ostrzeżenie w aplikacji powinno kończyć się „omów z kapłanem”. Także 1385, 1415. |
| g, słowo Boże | 1454 | **zgodne.** „rachunek sumienia, przeprowadzony w świetle słowa Bożego”. |
| struktura | 1448 | **zgodne.** Akty penitenta: „żal, wyznanie grzechów i zadośćuczynienie”. |

## Niezweryfikowane

1. Wszystkie teksty angielskie, w tym formuła Dekalogu EN („Sabbath day” czy „Lord's Day”).
2. Kodeks Prawa Kanonicznego, kan. 988 § 1 (liczba grzechów).
3. Numer telefonu wsparcia przy pozycji „Samobójstwo”, jeśli właściciel zechce go dodać.
4. Progi „drobna” i „większa” wartość przy 7. przykazaniu. KKK ich nie podaje. To tradycja moralna, więc status „opinia pobożna”.

## Decyzje dla właściciela przed Fazą 3

| # | Pytanie | Moja rekomendacja |
| --- | --- | --- |
| D1 | Skąd „Sprawdź” bierze materię? Przykazanie jej nie wyznacza: 7. przykazanie obejmuje kradzież drobną i dużą. | Gdy użytkownik wybierze pozycję z Przewodnika, materia pochodzi z niej. W innym razie dodatkowe pytanie: „Czy sprawa była poważna? Tak / Nie / Nie wiem”. „Nie wiem” daje stan „wątpliwy”. |
| D2 | Jak 4 pytania mają się do 3 warunków z KKK 1857? | Pytania 1 i 3 to „pełna świadomość”. Pytania 2 i 4 to „całkowita zgoda”. Bez zmiany liczby pytań. |
| D3 | Co daje odpowiedź „Nie” przy pytaniu o wiedzę? | „Powszedni lub brak winy”, z dopiskiem: „Jeśli niewiedza była z Twojej winy, omów z kapłanem” (1859–1860). |
| D4 | Pole „ile razy” bez numeru KKK? | Zostawić jako pole opcjonalne bez numeru KKK, z etykietą „wskazówka”. |
| D5 | Czy raporty w `docs/` mają być publiczne? Pages je opublikuje po scaleniu do `main`. | Wykluczyć `docs/` z Pages przez `_config.yml` albo trzymać raporty poza `main`. |
| D6 | Czy przy „Samobójstwo” dodać KKK 2282–2283 i numer telefonu wsparcia? | Tak dla KKK 2282–2283. Numer telefonu tylko po sprawdzeniu w źródle. |
| D7 | Czy uzupełnić luki: świętokradztwo, zgorszenie, narkotyki, pochlebstwo, obowiązki rodziców? | Dodać tylko pozycje, przy których KKK wprost podaje ciężar: 2120, 2284, 2291, 2480. Resztę odłożyć. |
| D8 | Skąd brać tekst KKK po angielsku do wersji EN? | vatican.va. Do czasu sprawdzenia EN Przewodnika oznaczyć „niezweryfikowane”. |
| D9 | Formuła przykazań: modlitewnikowa (dziś) czy katechetyczna KKK? | Zostawić modlitewnikową, numeracja jest zgodna. Poprawić tylko literówkę „bliźniego” na „bliźniemu” w JS. |
