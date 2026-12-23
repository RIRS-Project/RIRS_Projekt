# AGENTS.md

Backtesting-Tool: trgovec zažene backtest strategije nad zgodovinskimi podatki, mentor ga pregleda. Vloge: `trader`, `mentor`, `admin`.
Besedila v aplikaciji in dokumentacija so v slovenščini, imena v kodi, commiti in PR-ji v angleščini.

V issue-jih in PR-jih piši »backtest« za zagon strategije in »automated test« za test kode.

## Struktura in ukazi

- `backend/` Node.js 24, TypeScript brez ogrodja: `npm ci`, `npm run typecheck`, `npm test`
- `frontend/` TypeScript in Vite: `npm ci`, `npm run build`
- `docs/` dokumentacija, `docs/adr/` odločitve, `docs/specs/` specifikacije novih funkcionalnosti

Testi backenda potrebujejo bazo:

```bash
docker run -d --name test-db -e POSTGRES_USER=backtester -e POSTGRES_PASSWORD=test -e POSTGRES_DB=backtester -p 5432:5432 postgres:16-alpine
DATABASE_URL=postgres://backtester:test@localhost:5432/backtester npm test
```

## Delo na issue-ju

Najprej preberi tip (`Bug`, `Task`, `Feature`) in oznako velikosti. Če katerega ni, ne spreminjaj kode, ampak v komentarju prosi, naj ga človek določi.

| Issue | Postopek |
|---|---|
| `Bug` ali `Task`, `size:small` | Spremeni samo, kar zahteva issue, in preveri. |
| `Bug` ali `Task`, `size:large` | Najprej napiši načrt in seznam, kaj mora po spremembi veljati. Oboje daj v opis PR, nato implementiraj in preveri vsako točko. |
| `Feature`, `size:small` | Najprej kratek `docs/specs/NNN-ime/spec.md` z odseki Zahteve, Načrt in Naloge, nato koda. |
| `Feature`, `size:large` | Najprej ločene datoteke `spec.md`, `plan.md` in `tasks.md` v `docs/specs/NNN-ime/`, nato koda po nalogah. |

- Pri napaki najprej napiši test, ki pade, nato popravek.
- Testov ne spreminjaj samo zato, da bi uspeli.
- Ne popravljaj stvari, ki niso del issue-ja. Omeni jih v opisu PR.

## Pull request

- En issue je en PR. Opis se začne s `Closes #<številka>`, sledi kaj je spremenjeno in kako je preverjeno.
- Ukazov, ki jih nisi pognal, ne navajaj kot uspešne.
- PR-ja ne odobri in ne združi. Pregleda ga drug agent, o združitvi odločajo pravila repozitorija.

## Popravki po pregledu

- Popravi samo težave iz zadnjega pregleda in pushaj vse popravke naenkrat.
- Dovoljeni so največ trije popravki. Ko ima PR oznako `needs-human`, ne spreminjaj ničesar več.

## Občutljive datoteke

Brez izrecne zahteve v issue-ju ne spreminjaj: `.github/`, `AGENTS.md`, `.env*`, `docker-compose.yml`, `Dockerfile`, `package.json`, `package-lock.json` in obstoječih migracij v `backend/db/migrations/`. Če je sprememba nujna, to zapiši v opis PR. Tak PR mora potrditi človek.
