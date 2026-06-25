import type { Element, ElementContent, Text } from 'hast';

/**
 * Pure functions that extract plain-text data (rows × cells) from a HAST `table`
 * element and convert it into various formats (CSV, TSV, Markdown).
 *
 * This file has no DOM dependency — it works only on the HAST tree, so it is
 * fully testable and reusable.
 */

/** Type guard that selects only element nodes. */
function isElement(node: ElementContent): node is Element {
  return node.type === 'element';
}

/** Recursively collects the values of all text nodes under a node. */
function collectText(node: ElementContent): string {
  if (node.type === 'text') {
    return (node as Text).value;
  }
  if (node.type === 'element') {
    let out = '';
    for (const child of node.children) {
      out += collectText(child);
    }
    return out;
  }
  // 'comment' and other node types — produce no text
  return '';
}

/** Finds the given tags among the element's direct children. */
function childrenByTag(parent: Element, ...tags: readonly string[]): Element[] {
  const set = new Set(tags);
  return parent.children.filter((c): c is Element => isElement(c) && set.has(c.tagName));
}

/**
 * Walks a HAST `table` element and collects the text of each cell.
 * Structure: table → (thead | tbody) → tr → (th | td). A `tr` placed directly
 * under the table is also supported.
 * Each cell's text is `trim()`-ed.
 */
export function extractTableData(table: Element): string[][] {
  const rows: string[][] = [];

  // collect the trs: first from thead/tbody/tfoot, then the direct ones
  const trElements: Element[] = [];
  const sections = childrenByTag(table, 'thead', 'tbody', 'tfoot');
  if (sections.length > 0) {
    for (const section of sections) {
      trElements.push(...childrenByTag(section, 'tr'));
    }
  }
  // in some HAST trees a tr can sit directly under the table
  trElements.push(...childrenByTag(table, 'tr'));

  for (const tr of trElements) {
    const cells = childrenByTag(tr, 'th', 'td');
    const row = cells.map((cell) => collectText(cell).trim());
    rows.push(row);
  }

  return rows;
}

/**
 * Escapes a single CSV cell per RFC 4180 rules.
 * If it contains a comma, quote, or newline — it is wrapped in quotes and
 * inner quotes are doubled.
 */
function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Converts rows to RFC 4180 CSV text (CRLF row separator). */
export function toCsv(rows: string[][]): string {
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

/**
 * Converts rows to TSV (tab-separated) text.
 * Tabs and newlines inside a cell are replaced with spaces (TSV has no escaping).
 */
export function toTsv(rows: string[][]): string {
  return rows
    .map((row) => row.map((cell) => cell.replace(/[\t\r\n]+/g, ' ')).join('\t'))
    .join('\n');
}

/** Escapes the `|` character for a Markdown table cell and removes newlines. */
function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');
}

/**
 * Converts rows to a GFM Markdown table.
 * The first row is taken as the header and a `---` separator row is added after it.
 * Returns an empty string for empty input.
 */
export function toMarkdown(rows: string[][]): string {
  if (rows.length === 0) {
    return '';
  }

  // table width — the longest row (to pad ragged rows)
  const colCount = rows.reduce((max, row) => Math.max(max, row.length), 0);

  const renderRow = (row: string[]): string => {
    const cells: string[] = [];
    for (let i = 0; i < colCount; i++) {
      cells.push(escapeMarkdownCell(row[i] ?? ''));
    }
    return `| ${cells.join(' | ')} |`;
  };

  const header = renderRow(rows[0]);
  const separator = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`;
  const body = rows.slice(1).map(renderRow);

  return [header, separator, ...body].join('\n');
}
