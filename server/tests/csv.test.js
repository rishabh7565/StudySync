import { it, expect } from 'vitest';
import { escapeCsvCell, buildCsv } from '../utils/csv.js';

it('writes leading whitespace and formula characters as text', () => {
  for (const prefix of ['=', ' +', '  -', '@', '\t', '\r', '\n', '\uFEFF=']) {
    expect(
      escapeCsvCell(prefix + '1')
        .replace(/^"/, '')
        .startsWith("'")
    ).toBe(true);
  }
  expect(escapeCsvCell('CS-204')).toBe('CS-204');
});

it('preserves column order and quotes commas, embedded quotes and multiline text', () => {
  const csv = buildCsv(
    [
      { key: 'topic', label: 'Topic' },
      { label: 'Time', value: (r) => r.minutes },
    ],
    [
      { topic: 'a, "b"\nc', minutes: 0 },
      { topic: null, minutes: 25 },
    ]
  );
  expect(csv).toBe('Topic,Time\r\n"a, ""b""\nc",0\r\n,25');
});
