import { parseMarkdownIntoBlocks } from './parse-blocks';

describe('parseMarkdownIntoBlocks', () => {
  it('returns an empty array for an empty string', () => {
    expect(parseMarkdownIntoBlocks('')).toEqual([]);
  });

  it('splits a multi-block document into multiple blocks', () => {
    const md = '# Heading\n\nA paragraph here.\n\n- item one\n- item two\n';
    const blocks = parseMarkdownIntoBlocks(md);
    expect(blocks.length).toBeGreaterThan(1);
    for (const block of blocks) {
      expect(typeof block).toBe('string');
    }
  });

  it('concatenates each block back to ~the source', () => {
    const md = '# Heading\n\nA paragraph here.\n\n- item one\n- item two\n';
    const blocks = parseMarkdownIntoBlocks(md);
    expect(blocks.join('')).toBe(md);
  });
});
