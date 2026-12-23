# Naloge

## Implementacija

- [x] Dodaj izbiro stanja in polje za iskanje v `frontend/src/runs.ts`.
- [x] Združi filtre v `draw()` in dodaj sporočilo »Ni zadetkov«.
- [x] Skrij filter po stanju na seznamu »Deljeni zagoni«.
- [x] Dodaj US-18 v `docs/05-uporabniske-zgodbe.md` ter posodobi `docs/07-implementacijska-dokumentacija.md` in `README.md`.

## Preverjanje

- [x] `npm run build` v `frontend/` uspe.
- [x] Izbira enega stanja prikaže samo zagone v tem stanju, »Vsa stanja« prikaže vse.
- [x] Iskanje z velikimi in malimi črkami vrne iste zagone.
- [x] Stanje, iskanje in skupina sredstev delujejo hkrati.
- [x] Prazen rezultat prikaže »Ni zadetkov«, seznam brez zagonov pa »Ni zagonov«.
- [x] Filter po stanju ne vpliva na »Deljeni zagoni«, iskanje pa tam deluje.
- [x] Izbira za primerjavo se ob filtriranju ohrani.
- [x] Iskanje med nalaganjem ali po napaki ne prepiše prikaza.
