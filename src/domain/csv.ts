import { type LedgerRowWithBalance, formatDateTime } from './selectors';

/** Escapes quotes and neutralizes spreadsheet formula-injection prefixes (=, +, -, @, tab, CR). */
export function sanitizeCsvCell(raw: string | number): string {
  const text = String(raw);
  const dangerousStart = /^[=+\-@\t\r]/;
  const safe = dangerousStart.test(text) ? `'${text}` : text;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

/** Builds a formula-safe UTF-8 CSV string from a member's ledger rows. */
export function buildLedgerCsv(rows: readonly LedgerRowWithBalance[]): string {
  const header = [
    'Date/Time',
    'Type',
    'Amount',
    'Related Session',
    'Booking ID',
    'Running Balance',
    'Description',
  ]
    .map(sanitizeCsvCell)
    .join(',');

  const lines = rows.map(({ entry, runningBalance, offerTitle }) => {
    const signedAmount =
      entry.amount > 0 ? `+${entry.amount}` : entry.amount < 0 ? `${entry.amount}` : '0';
    return [
      formatDateTime(entry.date),
      entry.type,
      signedAmount,
      offerTitle,
      entry.bookingId,
      String(runningBalance),
      entry.description,
    ]
      .map(sanitizeCsvCell)
      .join(',');
  });

  return [header, ...lines].join('\r\n');
}

/** Triggers a safe client-side file download for generated CSV content. */
export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
