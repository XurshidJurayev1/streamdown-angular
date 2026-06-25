import { TestBed } from '@angular/core/testing';
import type { Element, ElementContent, Root, RootContent } from 'hast';
import { MarkdownService } from '../markdown.service';
import { extractTableData, toCsv, toTsv, toMarkdown } from './table-utils';

/** Recursively find the first element with the given tagName. */
function findElement(node: Root | RootContent | ElementContent, tagName: string): Element | undefined {
  if (node.type === 'element' && (node as Element).tagName === tagName) {
    return node as Element;
  }
  const children = (node as { children?: ElementContent[] }).children;
  if (children) {
    for (const child of children) {
      const found = findElement(child, tagName);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

describe('table-utils', () => {
  let svc: MarkdownService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    svc = TestBed.inject(MarkdownService);
  });

  function buildTable(md: string): Element {
    const root = svc.toHast(md);
    const table = findElement(root, 'table');
    if (!table) {
      throw new Error('no table element produced');
    }
    return table;
  }

  it('extractTableData returns the rows including the header', () => {
    const md = ['| Name | Age |', '| --- | --- |', '| Alice | 30 |', '| Bob | 25 |'].join('\n');
    const rows = extractTableData(buildTable(md));
    expect(rows).toEqual([
      ['Name', 'Age'],
      ['Alice', '30'],
      ['Bob', '25'],
    ]);
  });

  it('toCsv escapes a cell containing a comma by wrapping in quotes', () => {
    const rows = [['a', 'b,c']];
    expect(toCsv(rows)).toBe('a,"b,c"');
  });

  it('toCsv escapes a cell containing a quote by doubling it', () => {
    const rows = [['say "hi"', 'plain']];
    expect(toCsv(rows)).toBe('"say ""hi""",plain');
  });

  it('toCsv joins rows with CRLF', () => {
    const rows = [
      ['a', 'b'],
      ['c', 'd'],
    ];
    expect(toCsv(rows)).toBe('a,b\r\nc,d');
  });

  it('toTsv uses tabs to separate cells', () => {
    const rows = [
      ['a', 'b'],
      ['c', 'd'],
    ];
    expect(toTsv(rows)).toBe('a\tb\nc\td');
  });

  it('toMarkdown produces a header row plus a --- separator row', () => {
    const rows = [
      ['Name', 'Age'],
      ['Alice', '30'],
    ];
    const out = toMarkdown(rows);
    const lines = out.split('\n');
    expect(lines[0]).toBe('| Name | Age |');
    expect(lines[1]).toBe('| --- | --- |');
    expect(lines[2]).toBe('| Alice | 30 |');
  });

  it('toMarkdown returns empty string for no rows', () => {
    expect(toMarkdown([])).toBe('');
  });
});
