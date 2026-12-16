# GØR DET VÆRRE! · 1.1.1

## Installation på telefon og tablet

- Webappen har sin egen installationsside, appikoner og en startadresse, der åbner spillet direkte.
- De 144 kort, spillets grafik og lyde kan bruges uden net efter første vellykkede indlæsning. Browseren gemmer fortsat runderne lokalt.

## Webrettelse efter udgivelsen af 1.1.1

- Rekvisitkassen og Kortværkstedet viser nu de 200 motiver direkte fra siden. Det forebygger manglende billeder, når mange motiver skal vises samtidig.

## Kort til højtlæsning

- Alle 36 grundkort og 108 kort i Under disken har fået ny ordlyd. Den hemmelige tekst beskriver, hvad der skete. Åbningen hjælper fortælleren i gang, og sidste replik kommer efter gættet.
- Bjarne giver fortælleren en opgave. Finn giver vidnet en rolle og en replik eller et spørgsmål. Connie sætter en ny person på det fiktive opkald.
- Kortnumre, værter, de seks rekvisitter og facitnummeret på hvert kort er bevaret. Egne importerede kort beholder deres egen ordlyd.
- Værksted, spil og trykfiler bruger den samme tekst. Voksenpakken findes nu også på tryk.

# GØR DET VÆRRE! · 1.1.0

Web- og offlineudgave på grundlag af designpakke 1.1. Grundkortene, de oprindelige trykfiler og bonusspillet er bevaret. De 108 kort fra den medfølgende JSON er et separat tilvalg.

## Webudgivelse

- GitHub Pages åbner spillets forside. Genvejen **Træk to ting** starter minispillet direkte.
- Ens svar og rekvisitter adskilt af ekstra mellemrum afvises nu som dubletter i både spil og kortværksted.
- Browserprøverne kan køres på den udgivne side eller offline i et isoleret vindue.
- En gammel fane kan ikke længere overskrive nyere point. Et spil med kort, der ikke kunne gemmes, beskyttes mod at blive gendannet med en forkert kortfil.
- Kortværkstedet reserverer voksenpakkens ID’er, også når man opretter mange egne kort.

## Nye funktioner

- Gem og genoptag et igangværende spil lokalt. Når en spiller ser sin hemmelige mission, skjuler spillet den ved baggrundsskift og genindlæsning. Den offentlige skærm kan genåbnes med samme valg.
- Tilvælg **Under disken · 18+** ved spilstart. De tre værter har hver 12 grundkort og 36 tilvalgskort. Med begge pakker kan I spille med 144 kort.
- Brug værternes benspænd, skriv jeres egen detalje og træk, udskift eller fjern en ekstra rekvisit. Benspændet ændrer aldrig hvilket svar der er rigtigt.
- Justér lydstyrke og bevægelse. Afprøv de ni signaler fra indstillingerne. En ny afspilning standser den forrige.
- Filtrér rekvisitkassen på bl.a. nummer, kort, vært og bonus. Se det store motiv, blad gennem udvalget og prøv minispillet **Forklar lige de to!**.
- Arbejd med egne kort i kortværkstedet. Kombinér kortpakker, vælg seks illustrationer i rækkefølge og gennemse kortet før eksport.
- Hent grundkort, blanke kort, stemmekort, pointark og regler som separate PDF-filer. Den oprindelige samlede trykfil ligger fortsat i `07-Print`.

## Rettelser

- Kortværkstedet og spillet anvender samme regler ved import og eksport. En fil kan indeholde op til 300 kort og fylde op til 2 MiB. Forkerte felter og dubletter i en fil afvises.
- Gemte kort og de aktuelle indstillinger går ikke længere tabt ved en almindelig genindlæsning, når browseren tillader lagring.
- Værtseksemplerne i komponentbiblioteket følger nu B01, F01 og C01. Connies facit står ved det første svar, Finns ved det tredje og Bjarnes ved det andet.
- Enter i et selvskrevet benspænd gemmer detaljen og lukker dialogen én gang. Fokus kan fortsætte fra det valgte element.
- Galleriet kan fremstille downloads direkte i browseren, også når lokale filhenvisninger ikke udløser en hentning.
- Kortbiblioteket indlejres fra samme kilder i spil, værksted og galleri. En kontrol kan sammenligne indholdet med grundfilerne.

## Grafik og betjening

- Bjarne åbner festen og står på den samlede resultatskærm. Værtsportrætter bruges i små felter, mens de store illustrationer vises med deres oprindelige proportioner.
- De tre temaer bruger pakkens skrifter, paletter og talmarkører. Værterne har forskellige effekter for ild, guldglimt og opkald. Reduceret bevægelse kan slå dem fra.
- På brede skærme kan situation og gæt stå ved siden af hinanden. På telefonen følger de hinanden lodret. Knapper, kontrast, fokus og plads til lange navne er gennemgået.
- De 200 originale vektormotiver, de 200 gennemsigtige PNG-filer, 48 ikoner og 138 temadele er med i projektet. De leverede titler og Finns temafarve var allerede rettet i designpakken og er bevaret.

## Kontrol

[Teststatus](TESTSTATUS.md) beskriver afprøvningen og dens begrænsninger. `Nyt-og-kontrolleret.txt` indeholder de oprindelige noter fra designpakken.
