# IPI Akademija — Projekat 1 (Student Fun Zone)

Web aplikacija razvijena u okviru predmeta **Web programiranje** na **IPI Akademiji Tuzla**, koristeći čisti **HTML5**, **CSS3** i **JavaScript** (bez eksternih frontend frameworka).

## Opis projekta

Aplikacija predstavlja interaktivni studentski portal sa centralnom navigacijom i **Student Fun Zone** menijem u kojem se nalaze različiti moduli za crtanje, organizaciju, igru i provjeru znanja, uz vizuelni identitet prilagođen paleti boja **#F7F5EF** (topla krem pozadina) i **#9CAF88** (sage zelena).

## Sadržaj i moduli

* **Početna i navigacija:** Brzo kretanje između početnog pregleda i dostupnih modula putem gornje navigacione trake i *Student Fun Zone* padajućeg menija.
* **Interaktivni Whiteboard:** Crtanje na `<canvas>` površini, alati za rad i upravljanje platnom.
* **Visual Board:** Radni prostor sa karticama, bilješkama i elementima koje je moguće dodavati, pomjerati i uređivati.
* **Kanban Board:** Organizacija zadataka kroz kolone (*To Do*, *In Progress*, *Done*) uz *drag-and-drop* prebacivanje i čuvanje stanja.
* **Akvarijum:** Interaktivna scena sa elementima u akvarijumu, pozicijama i čuvanjem stanja.
* **Bingo Challenge:** Interaktivna 5×5 Bingo ploča sa označavanjem polja, inicijalima, detekcijom niza, resetom i čuvanjem stanja u `localStorage`.
* **Kviz:** Interaktivni kviz sa pitanjima jednostrukog (`radio`) i višestrukog (`checkbox`) izbora, automatskim bodovanjem, vizuelnim označavanjem tačnih/netačnih pitanja, resetom i čuvanjem rezultata u `localStorage`.

## Struktura projekta

* `index.html` — struktura stranice i sekcije svih modula
* `style.css` — zajednički stilovi, CSS varijable (`#F7F5EF` i `#9CAF88`) i stilovi pojedinih modula
* `app.js` — klijentska logika, interaktivnost i rad sa `localStorage`
* `README.md` — dokumentacija projekta

## Pokretanje projekta

1. Klonirajte ili preuzmite repozitorij na računar.
2. Otvorite projekat u editoru (npr. PyCharm) ili pokrenite lokalni statički server / otvori `index.html` u web pregledniku.

## Autor

* Amel Kamenjaković