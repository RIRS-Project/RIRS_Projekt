// Simulator: iz poslov strategije izračuna metrike in dnevno krivuljo vrednosti računa.
// Definicije so v README (poglavje »Simulacija«).

export interface Trade {
  side: 'long' | 'short';
  entryTime: number; // ms od 1970 (UTC)
  exitTime: number;
  entryPrice: number;
  exitPrice: number;
  orderType?: 'maker' | 'taker'; // privzeto taker
}

// Stroški borze (tabela venues).
export interface Venue {
  makerPct: number; // delež vrednosti posla na stran
  takerPct: number;
  paySpread: boolean;
}

// Izmerjen razpon (bid-ask) v cenovnih enotah sredstva za sredstvo in leto; undefined, če podatka ni.
export type SpreadLookup = (ticker: string, year: number) => number | undefined;

// Zaključna cena sredstva po dnevih (UTC); dnevi brez svečk manjkajo.
export type DailyCloses = Map<number, number>;

export interface AssetTrades {
  ticker: string;
  trades: Trade[];
  closes: DailyCloses; // za vrednotenje odprtih pozicij
}

export interface SimulationInput {
  initialCapital: number;
  from: number; // začetek obdobja, ms (UTC)
  to: number; // konec obdobja, ms (UTC)
  assets: AssetTrades[];
  venue: Venue;
  spreadFor: SpreadLookup; // uporabi se samo pri borzah s paySpread
}

export interface TradeResult extends Trade {
  ticker: string;
  quantity: number;
  grossProfit: number;
  commission: number;
  spreadCost: number;
  netProfit: number;
}

export interface Costs {
  commission: number;
  spread: number;
  total: number;
}

export interface EquityPoint {
  date: string; // YYYY-MM-DD (UTC)
  value: number;
}

export interface SimulationResult {
  initialCapital: number;
  finalCapital: number;
  grossProfit: number;
  costs: Costs;
  netProfit: number; // neto = bruto - stroški
  returnPct: number;
  tradeCount: number;
  winRatePct: number;
  maxDrawdownPct: number;
  equityCurve: EquityPoint[];
  trades: TradeResult[];
}

export class SimulationError extends Error {}

const DAY_MS = 86_400_000;
const dayOf = (ms: number) => Math.floor(ms / DAY_MS);
const isoDate = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

// Zaključna cena dneva je `close` zadnje svečke tega dneva. Svečke morajo biti urejene po času.
export function dailyCloses(bars: { time: number; close: number }[]): DailyCloses {
  const closes: DailyCloses = new Map();
  for (const bar of bars) closes.set(dayOf(bar.time), bar.close);
  return closes;
}

function validate(input: SimulationInput): void {
  const { initialCapital, from, to, assets } = input;
  if (!(initialCapital > 0)) throw new SimulationError('Začetni kapital mora biti večji od 0');
  if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) throw new SimulationError('Neveljavno obdobje');
  const { makerPct, takerPct } = input.venue;
  if (!(makerPct >= 0) || !(takerPct >= 0)) throw new SimulationError('Provizija borze ne sme biti negativna');
  if (assets.length === 0) throw new SimulationError('Izberite vsaj eno sredstvo');
  if (new Set(assets.map((a) => a.ticker)).size !== assets.length) throw new SimulationError('Sredstvo je podvojeno');

  for (const { ticker, trades } of assets) {
    let previousExit = -Infinity;
    for (const t of trades) {
      if (t.side !== 'long' && t.side !== 'short') throw new SimulationError(`${ticker}: neveljavna smer posla`);
      if (t.orderType !== undefined && t.orderType !== 'maker' && t.orderType !== 'taker') {
        throw new SimulationError(`${ticker}: neveljavna vrsta naročila`);
      }
      if (![t.entryTime, t.exitTime].every(Number.isInteger) || t.exitTime < t.entryTime) {
        throw new SimulationError(`${ticker}: neveljaven čas posla`);
      }
      if (!(t.entryPrice > 0) || !(t.exitPrice > 0)) throw new SimulationError(`${ticker}: cena posla mora biti večja od 0`);
      if (t.entryTime < from || t.exitTime > to) throw new SimulationError(`${ticker}: posel je zunaj obdobja testa`);
      if (t.entryTime < previousExit) throw new SimulationError(`${ticker}: posla se prekrivata`);
      previousExit = t.exitTime;
    }
  }
}

interface Position {
  entryDay: number;
  exitDay: number;
  entryPrice: number;
  signedQuantity: number; // negativna pri short
  entryCosts: number; // provizija ob vstopu in razpon
  netProfit: number; // po izstopu
}

// Stanje sredstva med izračunom krivulje.
interface AssetAccount {
  closes: DailyCloses;
  positions: Position[]; // po času, brez prekrivanja
  next: number; // prva pozicija, ki še ni zaprta
  balance: number; // kapital sredstva in neto dobički zaprtih poslov
  price: number; // zadnja znana cena odprte pozicije
}

// Vrednost sredstva ob koncu dneva. Kliče se za vsak dan obdobja po vrsti.
function valueAtClose(account: AssetAccount, day: number): number {
  const { closes, positions } = account;
  while (account.next < positions.length && positions[account.next]!.exitDay <= day) {
    account.balance += positions[account.next]!.netProfit;
    account.next++;
  }
  const open = positions[account.next];
  if (!open || open.entryDay > day) return account.balance;

  // Dan brez svečk ohrani zadnjo ceno; cene izpred vstopa se ne uporabijo.
  if (open.entryDay === day) account.price = open.entryPrice;
  account.price = closes.get(day) ?? account.price;
  return account.balance + open.signedQuantity * (account.price - open.entryPrice) - open.entryCosts;
}

export function simulate(input: SimulationInput): SimulationResult {
  validate(input);
  const { initialCapital, from, to, assets, venue, spreadFor } = input;
  const perAsset = initialCapital / assets.length; // enakomerna delitev kapitala

  const results: TradeResult[] = [];
  const accounts: AssetAccount[] = [];

  for (const { ticker, trades, closes } of assets) {
    const positions: Position[] = [];
    accounts.push({ closes, positions, next: 0, balance: perAsset, price: 0 });

    for (const t of [...trades].sort((a, b) => a.entryTime - b.entryTime)) {
      // Celoten kapital sredstva, brez vzvoda. Velikost ni odvisna od prejšnjih stroškov, zato je bruto dobiček
      // enak pri vseh borzah.
      const quantity = perAsset / t.entryPrice;
      const direction = t.side === 'long' ? 1 : -1;
      const grossProfit = direction * (t.exitPrice - t.entryPrice) * quantity;

      // Provizija: odstotek vrednosti posla ob vstopu in ob izstopu (maker ali taker po vrsti naročila).
      const pct = (t.orderType ?? 'taker') === 'maker' ? venue.makerPct : venue.takerPct;
      const commission = pct * quantity * (t.entryPrice + t.exitPrice);
      // Razpon: enkrat na posel, po letu vstopa; samo pri borzah s paySpread.
      let spreadCost = 0;
      if (venue.paySpread) {
        const year = new Date(t.entryTime).getUTCFullYear();
        const spread = spreadFor(ticker, year);
        if (spread === undefined) throw new SimulationError(`Ni podatka o razponu za ${ticker} v letu ${year}`);
        spreadCost = spread * quantity;
      }
      const netProfit = grossProfit - commission - spreadCost;

      positions.push({
        entryDay: dayOf(t.entryTime),
        exitDay: dayOf(t.exitTime),
        entryPrice: t.entryPrice,
        signedQuantity: direction * quantity,
        entryCosts: pct * quantity * t.entryPrice + spreadCost,
        netProfit,
      });
      results.push({ ...t, ticker, quantity, grossProfit, commission, spreadCost, netProfit });
    }
  }

  // Dnevna krivulja: vsota vrednosti sredstev (zaprti posli in odprta pozicija) na konec vsakega dne obdobja.
  const equityCurve: EquityPoint[] = [];
  let peak = initialCapital;
  let maxDrawdownPct = 0;
  for (let day = dayOf(from); day <= dayOf(to); day++) {
    const value = accounts.reduce((sum, account) => sum + valueAtClose(account, day), 0);
    equityCurve.push({ date: isoDate(day), value });
    peak = Math.max(peak, value);
    maxDrawdownPct = Math.max(maxDrawdownPct, ((peak - value) / peak) * 100);
  }

  const grossProfit = results.reduce((sum, t) => sum + t.grossProfit, 0);
  const commission = results.reduce((sum, t) => sum + t.commission, 0);
  const spread = results.reduce((sum, t) => sum + t.spreadCost, 0);
  const netProfit = grossProfit - commission - spread;
  const winners = results.filter((t) => t.netProfit > 0).length;

  return {
    initialCapital,
    finalCapital: initialCapital + netProfit,
    grossProfit,
    costs: { commission, spread, total: commission + spread },
    netProfit,
    returnPct: (netProfit / initialCapital) * 100,
    tradeCount: results.length,
    winRatePct: results.length ? (winners / results.length) * 100 : 0,
    maxDrawdownPct,
    equityCurve,
    trades: results,
  };
}
