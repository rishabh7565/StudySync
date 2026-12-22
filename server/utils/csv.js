const FORMULA_PREFIX = /^(?:[\t\r\n]|\s*[=+\-@])/;

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);

  // Neutralize spreadsheet formula injection (Excel / Google Sheets).
  if (FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }

  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsv(headers, rows) {
  const headerLine = headers.map((h) => escapeCsvCell(h.label)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCsvCell(typeof h.value === 'function' ? h.value(row) : row[h.key])).join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
}
