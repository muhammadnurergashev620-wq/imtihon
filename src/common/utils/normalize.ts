/**
 * Apostrophe-like characters that are used interchangeably in Uzbek Latin
 * (oʻ, gʻ, tutuq belgisi ʼ) and in other languages. All are unified to U+0027.
 */
const APOSTROPHE_VARIANTS = /[‘’‚‛ʻʼʽʹˈ`´′＇]/g;

const WHITESPACE = /\s+/gu;

/**
 * Canonical search form of a user-entered value.
 *
 * Steps: Unicode NFKC → unify apostrophes → trim → collapse whitespace → lowercase.
 * This is the ONLY function allowed to produce `normalized_value` columns.
 */
export function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .replace(APOSTROPHE_VARIANTS, "'")
    .replace(WHITESPACE, ' ')
    .trim()
    .toLocaleLowerCase('und');
}

/** Normalizes nullable values, keeping null/undefined as null. */
export function normalizeNullable(value: string | null | undefined): string | null {
  return value == null ? null : normalize(value);
}

/** Escapes LIKE / ILIKE wildcard characters for safe prefix searches. */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
