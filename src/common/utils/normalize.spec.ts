import { escapeLike, normalize, normalizeNullable } from './normalize';

describe('normalize (rule 1)', () => {
  it('trims, collapses whitespace and lowercases', () => {
    expect(normalize('  Hello    World \t\n')).toBe('hello world');
  });

  it('applies NFKC (full-width and ligatures)', () => {
    expect(normalize('ＡＢＣ')).toBe('abc');
    expect(normalize('ﬁle')).toBe('file');
  });

  it.each([
    ['Oʻzbek', "o'zbek"],
    ['O‘zbek', "o'zbek"],
    ['O’zbek', "o'zbek"],
    ['Oʼzbek', "o'zbek"],
    ['O`zbek', "o'zbek"],
    ['gʻalla', "g'alla"],
  ])('unifies apostrophe variants: %s → %s', (input, expected) => {
    expect(normalize(input)).toBe(expected);
  });

  it('keeps non-Latin scripts', () => {
    expect(normalize('  Ўзбек  ТИЛИ ')).toBe('ўзбек тили');
  });

  it('keeps null for nullable values', () => {
    expect(normalizeNullable(null)).toBeNull();
    expect(normalizeNullable(undefined)).toBeNull();
    expect(normalizeNullable(' A ')).toBe('a');
  });

  it('escapes LIKE wildcards', () => {
    expect(escapeLike('50%_a\\b')).toBe('50\\%\\_a\\\\b');
  });
});
