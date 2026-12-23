import { errorMessage, getJson } from './api';

interface Trade {
  ticker: string;
  side: 'long' | 'short';
  entryTime: number;
  exitTime: number;
  entryPrice: number;
  exitPrice: number;
  netProfit: number;
}
interface TradesPage {
  page: number;
  pages: number;
  total: number;
  trades: Trade[];
}

const SIDE_LABELS = { long: 'dolga', short: 'kratka' };
const money = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}`;
// Valutni pari imajo več decimalk kot kripto (npr. 1.08345), zato cene ne zaokrožimo na 2.
const price = (value: number) => value.toLocaleString('en-US', { useGrouping: false, minimumFractionDigits: 2, maximumFractionDigits: 8 });
const dateTime = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');

// Tabela poslov po času vstopa s paginacijo po 20 (strežnik vrača strani).
export async function renderTrades(container: HTMLElement, backtestId: number, onUnauthorized: () => void, page = 1): Promise<void> {
  const { status, data } = await getJson(`/api/backtests/${backtestId}/trades?page=${page}`);
  if (status === 401) return onUnauthorized();
  container.replaceChildren();
  if (status !== 200) {
    const error = document.createElement('p');
    error.className = 'error';
    error.textContent = errorMessage(data, 'Poslov ni mogoče naložiti.');
    container.append(error);
    return;
  }
  const result = data as TradesPage;
  if (result.total === 0) {
    container.textContent = 'Strategija v tem obdobju ni sklenila poslov.';
    return;
  }

  const table = document.createElement('table');
  table.innerHTML = '<thead><tr><th>Datum</th><th>Sredstvo</th><th>Vstopna cena</th><th>Izstopna cena</th><th>Rezultat</th></tr></thead>';
  const body = table.createTBody();
  for (const trade of result.trades) {
    const row = body.insertRow();
    const period = row.insertCell();
    period.className = 'period';
    for (const text of [`${dateTime(trade.entryTime)} →`, dateTime(trade.exitTime)]) period.append(Object.assign(document.createElement('span'), { textContent: text }));
    row.insertCell().textContent = `${trade.ticker} (${SIDE_LABELS[trade.side]})`;
    row.insertCell().textContent = price(trade.entryPrice);
    row.insertCell().textContent = price(trade.exitPrice);
    const outcome = row.insertCell();
    outcome.className = trade.netProfit >= 0 ? 'pnl-up' : 'pnl-down';
    outcome.textContent = money(trade.netProfit);
  }

  const nav = document.createElement('div');
  nav.className = 'pager';
  const button = (label: string, target: number, disabled: boolean) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.disabled = disabled;
    b.addEventListener('click', () => renderTrades(container, backtestId, onUnauthorized, target));
    return b;
  };
  const info = document.createElement('span');
  info.textContent = `Stran ${result.page} od ${result.pages} (${result.total} poslov)`;
  nav.append(button('Prejšnja', result.page - 1, result.page <= 1), info, button('Naslednja', result.page + 1, result.page >= result.pages));
  container.append(table, nav);
}
