import { detectDirection } from './detect-direction';

describe('detectDirection', () => {
  it('returns ltr for English text', () => {
    expect(detectDirection('Hello world')).toBe('ltr');
  });

  it('returns ltr for an empty string', () => {
    expect(detectDirection('')).toBe('ltr');
  });

  it('returns rtl for Arabic text', () => {
    expect(detectDirection('مرحبا بالعالم')).toBe('rtl');
  });

  it('returns rtl for Hebrew text', () => {
    expect(detectDirection('שלום עולם')).toBe('rtl');
  });

  it('returns rtl when text contains any RTL character', () => {
    expect(detectDirection('Hello مرحبا')).toBe('rtl');
  });
});
