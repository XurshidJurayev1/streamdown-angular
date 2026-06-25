import type { Element } from 'hast';
import { extractCodeInfo, languageToExtension } from './code-block-utils';

function buildPre(className: string[] | undefined, code: string): Element {
  const codeEl: Element = {
    type: 'element',
    tagName: 'code',
    properties: className ? { className } : {},
    children: [{ type: 'text', value: code }],
  };
  return {
    type: 'element',
    tagName: 'pre',
    properties: {},
    children: [codeEl],
  };
}

describe('extractCodeInfo', () => {
  it('extracts the language from language-* class and the raw code', () => {
    const pre = buildPre(['language-ts'], 'const x = 1;');
    const info = extractCodeInfo(pre);
    expect(info.language).toBe('ts');
    expect(info.code).toBe('const x = 1;');
  });

  it('defaults the language to "text" when no language class is present', () => {
    const pre = buildPre(undefined, 'plain code');
    const info = extractCodeInfo(pre);
    expect(info.language).toBe('text');
    expect(info.code).toBe('plain code');
  });

  it('lowercases the language', () => {
    const pre = buildPre(['language-TS'], 'x');
    expect(extractCodeInfo(pre).language).toBe('ts');
  });
});

describe('languageToExtension', () => {
  it('maps typescript to ts', () => {
    expect(languageToExtension('typescript')).toBe('ts');
  });

  it('maps python to py', () => {
    expect(languageToExtension('python')).toBe('py');
  });

  it('maps javascript to js', () => {
    expect(languageToExtension('javascript')).toBe('js');
  });

  it('is case-insensitive', () => {
    expect(languageToExtension('TypeScript')).toBe('ts');
  });

  it('defaults to txt for unknown languages', () => {
    expect(languageToExtension('whatisthis')).toBe('txt');
  });
});
