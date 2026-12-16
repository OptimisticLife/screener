import * as XLSX from 'xlsx';

function normHeader(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function toNum(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  const cleaned = String(val || '').replace(/[₹,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

export function parseHoldingsBase64(base64) {
  const workbook = XLSX.read(base64, { type: 'base64' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) throw new Error('No sheets found in file.');

  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { header: 1, defval: '' });
  let headerIdx = -1;
  let colIdx = { stockName: -1, symbol: -1, isin: -1, qty: -1, avgPrice: -1 };

  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const headers = rows[i].map(normHeader);
    const stockNameCol = headers.findIndex((h) => h === 'stock name' || h === 'company name' || h === 'name');
    const symbolCol = headers.findIndex((h) => h === 'symbol' || h === 'ticker' || h === 'nse symbol');
    const isinCol = headers.findIndex((h) => h === 'isin' || h === 'isin code');
    const qtyCol = headers.findIndex((h) => h === 'quantity' || h === 'qty' || h === 'shares');
    const avgCol = headers.findIndex(
      (h) => h === 'average buy price' || h === 'avg buy price' || h === 'avg price' || h === 'average price'
    );

    if (qtyCol !== -1 && avgCol !== -1 && (stockNameCol !== -1 || symbolCol !== -1 || isinCol !== -1)) {
      headerIdx = i;
      colIdx = { stockName: stockNameCol, symbol: symbolCol, isin: isinCol, qty: qtyCol, avgPrice: avgCol };
      break;
    }
  }

  const holdings = [];
  if (headerIdx !== -1) {
    for (let i = headerIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.every((c) => String(c || '').trim() === '')) continue;
      const qty = toNum(r[colIdx.qty]);
      const avgBuyPrice = toNum(r[colIdx.avgPrice]);
      if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(avgBuyPrice) || avgBuyPrice <= 0) continue;

      const symbol = colIdx.symbol !== -1 ? String(r[colIdx.symbol] || '').trim() : '';
      const isin = colIdx.isin !== -1 ? String(r[colIdx.isin] || '').trim() : '';
      const name = colIdx.stockName !== -1 ? String(r[colIdx.stockName] || '').trim() : symbol;
      if (!symbol && !isin && !name) continue;
      holdings.push({ symbol, isin, name: name || symbol, qty, avgBuyPrice });
    }
  }

  if (holdings.length === 0) {
    throw new Error('No valid holdings rows found in this file.');
  }
  return holdings;
}
