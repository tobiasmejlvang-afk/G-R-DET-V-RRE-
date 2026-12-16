# GØR DET VÆRRE! · 1.1.1

**Dårlige forklaringer. Endnu dårligere selskab.**

For 3–8 voksne på én skærm. I kan spille med eller uden alkohol. Et pas koster aldrig point.

[Spil nu](https://tobiasmejlvang-afk.github.io/G-R-DET-V-RRE-/Spil.html) · [Forside og værktøjer](https://tobiasmejlvang-afk.github.io/G-R-DET-V-RRE-/) · [Hent 1.1.1](https://github.com/tobiasmejlvang-afk/G-R-DET-V-RRE-/releases/tag/v1.1.1)

## Installér på Android

Åbn [installationssiden](https://tobiasmejlvang-afk.github.io/G-R-DET-V-RRE-/Installer.html) i en almindelig Chrome-fane. Vælg **⋮ → Installer og opret genvej → Installer**. Når siden viser **Klar til at spille offline**, kan du spille alle 144 kort uden net. Print og værktøjer kræver net ved brug af webappen.

Åbn i den samme browser og profil for at fortsætte et gemt spil. Behold webstedsdata. ZIP-filen og den separate HTML-fil er til manuel brug og kan ikke installeres som en Android-app.

## Kort til højtlæsning

Alle kort i denne tekstudgave er omskrevet. Spil direkte i [Spil.html](Spil.html) eller åbn [forsiden](Start.html). Kortsamlingen har samme kortnumre, rekvisitter og svarplaceringer som i 1.1.0.

- [Grundpakken til print](07-Print/36-kort.pdf) indeholder 36 kort.
- [Under disken til print](07-Print/Under-disken-108-kort.pdf) indeholder 108 kort.
- [Begge pakker til print](07-Print/Alle-144-kort.pdf) indeholder alle 144 kort på 48 A4-ark.

Læs situationen, spørgsmålet og de tre svar højt. Åbningsreplikken er et forslag. Giv fortælleren et benspænd, hvis I har lyst. Med Finn læser vidnet sin egen opgave. Med Connie spiller fortælleren et telefonopkald og får en ny lytter. Vent med slutreplikken til efter afsløringen.

Kortfilerne i 06-Kort kan også indlæses i en ældre udgave via **Egne kort**. Har I selv redigeret et kort med samme nummer, så gem jeres egen kopi som JSON først. Vælg **Egne kort uden grundpakken**, hvis I kun vil trække fra den fil, I har indlæst.

## Kom i gang

Pak hele ZIP-filen ud. Åbn [Start.html](Start.html) i en nyere browser med JavaScript. Herfra er der adgang til spil, kortværksted, rekvisitter, print, invitationer og designguide.

Vil I kun spille, kan I åbne [Spil.html](Spil.html) direkte. Den separate fil `Gor-det-vaerre-1.1.1.html` kan også kopieres alene til en telefon eller tablet. Vælg en browser til at åbne filen, hvis filhåndteringens forhåndsvisning ikke afvikler JavaScript. Alle spillets kort, billeder, skrifter, ikoner og lyde ligger i filen. Genveje til de øvrige værktøjer findes i den komplette pakke.

1. Tryk **Start et spil** og skriv navnene i bordrækkefølge. Tilføj op til otte spillere.
2. Vælg 1–3 omgange. Med **Alle tre** og tre omgange får hver spiller en tur med hver vært i den fulde grundpakke.
3. De 36 grundkort er klar. Vælg **Under disken · 18+** for at blande 108 ekstra kort i bunken.
4. Giv skærmen til fortælleren. Læs missionen i smug og vælg præcis to rekvisitter. Skjul svaret, før resten af bordet ser skærmen.
5. Find på en forklaring med begge ting. Bordet kan give et benspænd. Tilføj også gerne en detalje eller en ekstra ting. Facit ligger fast.
6. Alle andre viser samtidig én, to eller tre fingre. Afslør svaret og markér dem, der gættede rigtigt. Hver får ét point. En oversprunget tur giver ingen point.

**Bjarne Brandvarm** gør historien værre. **Finn på Is** indkalder et vidne. Start hans ti sekunder, når vidnet har talt. **Connie Cocktail** ændrer et opdigtet telefonopkald efter første sætning. Ingen skal ringe til nogen.

I toppen kan I justere lyd, afprøve signalerne og begrænse bevægelse. Spillet følger også enhedens indstilling for reduceret bevægelse.

## Egne kort og rekvisitter

- Åbn [Kortværksted](06-Kort/Kortvaerksted.html). Opret eller duplikér et kort. Vælg vært, skriv situation, hemmelighed, tre svar og replikker. Markér facit.
- Brug **Vælg fra 200 rekvisitter** eller skriv jeres egne ord. Ukendte ting vises som tekst. Gem kortet og hent kortpakken som JSON.
- Gå til **Start et spil → Egne kort** og vælg filen. Brug jeres kort alene eller sammen med andre kort. Ved samme kort-ID har den indlæste udgave forrang. En fil må fylde op til 2 MiB og rumme 1–300 kort. Facit i JSON tælles fra 0 til 2. På skærmen står der 1 til 3.
- Prøv [Bjarnes rekvisitkasse](05-Grafik/Rekvisitter.html). Søg efter navn, nummer eller kort-ID, og brug **Forklar lige de to!** til en hurtig improvisation med to forskellige ting fra udvalget.

## Lagring og offlinebrug

Spillet virker uden konto, net eller installation. Når browseren tillader lokal lagring, husker den spillet, indstillingerne og importerede kort. En hemmelig mission genåbner bag overdragelsesskærmen. Værkstedets lokale arbejde er adskilt fra spillets kort. Brug JSON til at flytte kort mellem værktøjerne eller til en ny enhed.

Gem altid en ekstra JSON-kopi af jeres egne kort. Lokal lagring kan være knyttet til filens placering og browserprofil. Den kan forsvinde ved flytning, privat browsing eller rydning af browserdata. Spillet bruger `gdv.game.v1` og `gdv.cards.v1`, værkstedet `gdv.editor.v1`. Lad den tidligere udgave og egne filer ligge, til I har kontrolleret jeres eksport.

## Print og ekstra materiale

[Print og invitationer](Start.html#materialer) samler grundkort, blanke kort, stemmekort, pointark, regler, 8 A4-ark med 200 rekvisitbrikker og en redigerbar invitation. Print i faktisk størrelse. Grundkortene og de 108 ekstrakort kan printes hver for sig eller samlet. Se også [designguiden](Designguide.pdf) og det oprindelige bonusspil [Kvitteringen, tak!](12-Bonus/Kvitteringen-tak.html).

## Genbyg og kontrollér

Spillet kan spilles direkte. Kun genbygning kræver Python 3.10 eller nyere. Kør fra mappen med `Start.html`. På Windows kan `python` erstattes med `py -3`.

```text
python 10-Designsystem/spilkilde/byg.py --portable Gor-det-vaerre-1.1.1.html
node tests/kortdata.cjs
node tests/spilmotor.cjs
node tests/lagring.cjs
python tests/medier.py .
python 10-Designsystem/spilkilde/tryk.py
python tests/tryk.py
```

Byggeren opdaterer `Spil.html` og de markerede datablokke i galleriet og værkstedet. Redigér spillet i `10-Designsystem/spilkilde`, reglerne i `10-Designsystem/kortdata.js` og kortfilerne i `06-Kort`. Illustrationernes katalog er `05-Grafik/rekvisitter.json`. Brug `--game-only` eller `--tools-only` ved afgrænsede ændringer. Medietesten kræver Pillow og printtesten pypdf. Nye PDF-filer dannes med reportlab og pypdf. Skriftlicenser findes i `03-Skrifter`.

Til den valgfrie browserprøve kræves Node.js og Playwright med Chromium. Kør `node tests/browser.cjs` for alle prøver eller f.eks. `node tests/browser.cjs gameFlow layout`. Miljøvariablen `GDV_BROWSER` kan sættes til `msedge`, hvis Microsoft Edge er installeret. `GDV_FILE` kan pege på en separat spilfil. Testen bruger en isoleret browserprofil med fiktive navne og gemmer kortvarigt skærmbilleder og rapporter i den viste midlertidige mappe.

Til webprøver sættes miljøvariablen `GDV_URL` til den fulde adresse på `Spil.html`. Uden den variabel afprøves den lokale fil uden net. Ved genbygning opdateres også GitHub Pages-forsiden `index.html` fra `Start.html`.

Se [ændringer](CHANGELOG.md) og [teststatus](TESTSTATUS.md).
