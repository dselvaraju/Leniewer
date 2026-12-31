/** More rows than this in one label would hide the image. */
const MOST_ROWS = 8;

/** A line too long for the pane goes on in the next row. No-break spaces hold; on the image they are plain ones. */
function wrap(line: string, width: number): string[] {
  const rows = [''];
  for (const word of line.split(' ')) {
    const row = rows[rows.length - 1];
    if (row && row.length + word.length + 1 > width) rows.push(word);
    else rows[rows.length - 1] = row ? `${row} ${word}` : word;
  }
  return rows.map(row => row.replace(/\u00a0/g, ' '));
}

/** The rows of a label, about `width` letters wide. Values that do not fit whole are left to the list above the image. */
export function labelRows(lines: string[], width = Infinity): string[] {
  const values = lines.map(line => wrap(line, width));
  const all = values.flat();
  if (all.length <= MOST_ROWS) return all;
  const rows: string[] = [];
  for (const value of values) {
    if (rows.length + value.length >= MOST_ROWS) break;
    rows.push(...value);
  }
  return [...(rows.length ? rows : all.slice(0, MOST_ROWS - 1)), 'more in the list above'];
}
