# Vstopna in izstopna cena v tabeli poslov

Issue: #78. Uporabniška zgodba: US-06 v `docs/05-uporabniske-zgodbe.md`.

## Zahteve

1. Tabela »Posli« na strani z rezultati testa za vsak posel prikaže vstopno in izstopno ceno.
2. Cena je izpisana z vsaj 2 in največ 8 decimalkami, da se pri valutnih parih (npr. 1.08345) ne izgubijo decimalke.

## Načrt

- `frontend/src/trades.ts`: stolpca »Vstopna cena« in »Izstopna cena« med stolpcema »Sredstvo« in »Rezultat«.
- Datum vstopa in izstopa sta vsak v svoji vrstici (obstoječi slog `td.period`), da nova stolpca na ozkem zaslonu ne stisneta datuma.
- Backend ostane enak: `GET /api/backtests/:id/trades` že vrača `entryPrice` in `exitPrice`.

## Naloge

- [x] Dodaj stolpca in izpis cen v `frontend/src/trades.ts`.
- [x] Posodobi opis tabele poslov v `docs/07-implementacijska-dokumentacija.md`.
- [x] Preveri `npm run build` in prikaz tabele v brskalniku.
