# Teststatus · GØR DET VÆRRE! 1.1.1

## Kort til højtlæsning

- De seks tekstfelter til situation, hemmelighed, spørgsmål, åbning, benspænd og slutreplik er ændret på alle 144 kort. 207 af 432 svar har fået ny ordlyd. Kontrollen mod 1.1.0 bekræfter uændrede ID’er, værter, facitnumre, rækkefølge og rekvisitter.
- Alle 36 grundkort og 108 voksenkort er kørt gennem den lokale spilmotor i Edge. De 108 kort blev testet i ni delbunker med 12 i hver. Kontrollen omfattede 864 billedplaceringer, facit og point. Der blev også spillet en blandet omgang med otte fiktive spillere over 24 ture.
- Fælles validering, simulering af 72 spil med 792 ture og prøver af lokal lagring bestod.
- Tekstudtræk fra de printklare ark blev sammenholdt med alle kort. Hver af de 48 sider i det samlede sæt har tre kort. Stikprøver fra alle tre værter er gennemset visuelt.
- Vurderingen af ordlyden er redaktionel. Kortene er ikke afprøvet med et rigtigt festpublikum. Skærmene er simuleret, og der er ikke udført en fysisk prøveudskrift.

---

# Teststatus · GØR DET VÆRRE! 1.1.0

Lokal afprøvning, 16. december 2026. Testspillerne og kortene til importprøverne var fiktive.

## Kontrol før udgivelse på GitHub

- Testen i `tests/lagring.cjs` simulerer to faner, en mislykket lagring af importerede kort og helt afvist browserlagring. Den gamle fane kunne ikke overskrive nyere point. Et kort kunne ikke genåbne med en ældre kortfils facit. Spillet og omspil fungerede i hukommelsen ved afvist lagring.
- Kortværkstedet og spillet afviser dubletter med overflødige mellemrum. Store og små bogstaver i 624 filhenvisninger blev kontrolleret mod de faktiske filnavne.
- Udgivelsen har en selvstændig forside på `index.html`. Minispillet kan åbnes direkte fra forsiden.

## Spilmotor

| Prøve | Resultat |
| --- | --- |
| 3, 4, 5, 6, 7 og 8 spillere × 1, 2 og 3 omgange × hver vært alene og alle tre sammen | Alle 72 kombinationer bestod i Node.js. 792 simulerede ture. |
| Værtsfordeling og kortbunker | Alle 36 grundkort set. Ingen tidlige gentagelser i de kontrollerede bunker. Ved tre omgange med alle værter mødte hver spiller alle tre. |
| Benspænd | 2.376 træk i simuleringen. De seks oprindelige rekvisitter blev udelukket. Alle otte bonusmotiver blev trukket. Facit forblev uændret. Næste tur startede uden de tilføjede ting. |
| Point | 92 ture blev sprunget over uden point. Fortælleren kunne ikke give sig selv point. Testen sammenholdt tildelte point med forventet stilling. |

## Rigtig browser med netværket slået fra

Spillet blev åbnet fra lokale filer i en automatiseret Chromium-baseret browser på Windows med Playwright. Spilskærmene blev testet i Microsoft Edge 159. Der blev brugt både browserbetjening og direkte automatisering af brugerfladen.

- Alle tre værter blev testet hver for sig gennem deres 12 grundkort. Alle 216 viste rekvisitter blev sammenholdt med kortene. Prøven blev gentaget på den separate HTML-udgave.
- Ved otte spillere og tre omgange med **Under disken** blev der vist 24 forskellige kort. I en af de blandede prøver kom 15 af dem fra voksenpakken. Det er et tilfældigt udfald. Alle 108 ekstrakort blev valideret som data.
- Ved tre spillere blev overdragelse, skift af de to valgte ting, alle tre værter, påførte detaljer, ekstra genstand, afsløring og point afprøvet. En genindlæsning midt i det hemmelige valg viste overdragelsen og bevarede spillerens valg. En simuleret baggrundshændelse skjulte også missionen. Den offentlige skærm viste de tre svar uden facitmarkering, hemmelig tekst eller slutreplik.
- Finns timer blev testet med 2,25 sekunders blokering af browserens hovedtråd og genindlæsning under nedtællingen. Den fulgte den forløbne tid.
- To tryk samme sted med 130 ms mellemrum lod resultatet stå med delt sejr, 1–1–0. Efter genindlæsning var stillingen bevaret. Ved omspil blev navnene bevaret og pointene nulstillet. En efterfølgende tur blev sprunget over uden point.
- Dublerede spillernavne, automatisk navngivning af tomme felter og beskadiget lokal lagring blev afprøvet.
- Fuldskærm til og fra, tastaturfokus, lyd fra og til samt gemt lydstyrke på 10 % blev kontrolleret. Alle ni lyde gav afspilning uden afspilningsfejl eller overlap. Testen målte browserens lydafspilning, ikke højttalerens lydkvalitet.

## Kortværksted og galleri

- Oprettelse, redigering, duplikering, værtsskift, valg af facit, illustrationer, fritekst, rydning, annullering, fortrydelse og genindlæsning af kladde blev afprøvet. Sammenlægning med de to medfølgende pakker gav 36 + 108 + 1 kort. Der blev også kontrolleret for sammenfaldende ID'er.
- En egen fil med kort B13 blev hentet fra værkstedet og indlæst direkte i spillet. Badeand blev vist med billede og »Min blå Ø-billet« som tekst. Egen åbningsreplik, eget benspænd og korrekt svar 3 blev vist på de relevante skærme. Efter tildeling af ét point til Anders begyndte næste tur med stillingen 0–1–0. Efter tildeling af ét point til Anders begyndte næste tur med stillingen 0–1–0.
- JSON med 300 kort og BOM blev indlæst. 301 kort, en fil på 2 MiB plus én byte, tom liste, ødelagt JSON, dubletter, ugyldigt facit og gentagelser som Æ/æ blev afvist uden at ændre kladden. De fælles regler blev også prøvet med Unicode-normalisering og præcis 2 MiB.
- Søgning efter navn, nummer og kort-ID, bonus, vært, sortering, nulstilling og bladren blev afprøvet. Minispillet trak to forskellige ting fra udvalget. Ved filhentning af nr. 200 blev PNG målt til 1024 × 1024 og SVG sammenholdt med originalen.

## Skærme og grafik

Der blev taget skærmbilleder og lavet 112 målinger pr. layoutgennemgang. 14 spilskærme blev målt ved hver af størrelserne 360 × 800, 390 × 844, 412 × 915, 768 × 1024, 1280 × 800, 1366 × 768, 1480 × 924 og 1920 × 1080. Kontrollerne dækkede bl.a. vandret rulning, synlige knapper, overlap og trykflader under 48 × 48 CSS-pixel. Ingen af disse problemer blev registreret i slutgennemgangen af spillet. På små skærme kan der være behov for lodret rulning.

- Forside, spil, komponenter, kortværksted, rekvisitkasse, lyd, skærmskitser, invitation, bonusspil og løs HTML-fil blev åbnet lokalt ved de otte størrelser. Kontrollen af de 547 tilgængelige lokale filhenvisninger i disse visninger fandt ingen brudte henvisninger.
- 418 SVG-filer, 433 rasterfiler og 9 WAV-filer blev kontrolleret maskinelt. Der er 200 SVG- og 200 PNG-rekvisitter. Alle 200 PNG-motiver er 1024 × 1024 med gennemsigtighed. Der er 192 forskellige grundmotiver og 8 bonusmotiver. Alle 648 placeringer i voksenpakken blev også matchet med grafik.
- Illustrationer, mærker, figurer, avatarer, 48 ikoner, de tre sæt med 46 komponenter og 18 skærmskitser blev gennemset visuelt på oversigtsark og udvalgte detaljevisninger. Det var ikke en håndkontrol af hver pixel i original størrelse.
- Alle 36 trykte kort, facit, de 108 svar, 216 ting, de fem særskilte PDF-udtræk og 200 navne på otte brikark blev kontrolleret digitalt. Designguiden har 13 sider. Invitationen blev eksporteret til SVG og PNG i browseren.

## Fejl fundet under prøverne

- Enter i et eget benspænd kunne genåbne dialogen. Tastetrykket bliver nu håndteret én gang.
- Andet tryk efter sidste tur kunne ramme en handling på resultatskærmen. Dobbelttryk efter skærmskift blev derfor afprøvet ved samme koordinater, også med en langsom browser.
- Galleriets direkte filhentning blev blokeret under lokal åbning. Det kan nu også danne filerne i selve browseren. De originale billeder ligger fortsat i pakken.
- Komponenteksemplerne havde faste svarplaceringer. Rækkefølgen for B01, F01 og C01 sammenlignes nu med de rigtige kort i en automatisk test.

## Afgrænsning

Skærmmål, touch, låsning via synlighedshændelser og skift mellem høj- og bredformat blev simuleret. Der er ikke gennemført en fysisk prøve på Galaxy Tab S8 Ultra, Android-telefon eller i Samsung Internet, en rigtig skærmlåsning, en fysisk udskrift eller en fest med mennesker. Browseres lokale lagring og åbning af HTML fra en filapp kan variere. Den leverede designpakke havde ingen service worker eller PWA-installation at opdatere.

Se README.md for genkørsel. Browserprøverne brugte en lokal Playwright-opsætning. Den medfølgende version af testscriptet kan køres med en lokal installation af Playwright.
