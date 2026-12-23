# Načrt

Zahteve so v [spec.md](spec.md).

## Pristop

Vse spremembe kode so v `frontend/src/runs.ts`. Seznam je že v celoti naložen, zato se filtrira v brskalniku brez novih zahtevkov.

- **Stanje:** element `<select>` z možnostmi iz `STATUS_LABELS` (`frontend/src/status.ts`) in možnostjo »Vsa stanja«. Nazivi stanj ostanejo na enem mestu.
- **Iskanje:** polje `<input type="search">`, enako kot na strani Strategije. Niz in ime strategije se primerjata v malih črkah.
- **Združevanje:** funkcija `draw()` prikaže zagone, ki ustrezajo skupini sredstev, stanju in iskanemu nizu.
- **Prazen rezultat:** `draw()` loči med seznamom brez zagonov in seznamom brez zadetkov.
- **Nalaganje in napaka:** med nalaganjem in po neuspelem nalaganju sprememba filtra ne sme prepisati skeletona oziroma sporočila o napaki s starimi podatki.

## Preverjanje

Frontend nima avtomatskih testov, dodajanje orodja zanje pa bi zahtevalo spremembo `package.json`, ki ni del issue-ja. Zato se sprememba preveri z `npm run build` in s preizkusom v brskalniku po točkah iz [tasks.md](tasks.md).
