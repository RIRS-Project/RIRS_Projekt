# Filter po stanju in iskanje po strategiji na seznamu zagonov

Issue: #67. Uporabniška zgodba: US-18 v `docs/05-uporabniske-zgodbe.md`.

## Namen

Seznam zagonov je mogoče filtrirati samo po skupini sredstev. Pri velikem številu zagonov trgovec težko najde na primer vse osnutke ali vse zagone ene strategije.

## Zahteve

1. Trgovec lahko na seznamu »Moji zagoni« izbere eno stanje (Osnutek, Oddan mentorju, V pregledu, Zahtevane spremembe, Odobren, Umaknjen) ali »Vsa stanja«. Privzeto so prikazana vsa stanja.
2. Trgovec lahko išče po delu imena strategije. Iskanje ne razlikuje velikih in malih črk ter ne upošteva presledkov na začetku in koncu vnosa.
3. Filter po stanju, iskanje in obstoječi filter po skupini sredstev delujejo hkrati: prikazani so samo zagoni, ki ustrezajo vsem.
4. Če trgovec ima zagone, a noben ne ustreza filtrom, seznam prikaže »Ni zadetkov« s pojasnilom. Če zagonov sploh ni, ostane obstoječe sporočilo.
5. Izbira zagonov za primerjavo (US-09) se ob spremembi filtrov ohrani.

## Odločitve

- Iskanje deluje tudi na seznamu »Deljeni zagoni«. Filter po stanju je tam skrit in se ne upošteva, ker ta seznam stanja zagonov drugih trgovcev ne prikazuje.
- Izbrano stanje in iskani niz se ob menjavi seznama ohranita.
- Iskanje začne delovati pri prvem znaku, ker so vsi zagoni že naloženi v brskalniku.

## Zunaj obsega

- Spremembe backenda: odgovor `GET /api/backtests` že vsebuje `status` in `strategy_name`.
- Paginacija, razvrščanje in shranjevanje filtrov v naslov strani.
