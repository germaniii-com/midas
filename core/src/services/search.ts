import { sql, type SQL, type SQLWrapper } from 'drizzle-orm';

/**
 * Split a free-text search string into whitespace-separated terms.
 * Whitespace-only or empty input yields no terms (no filtering).
 */
export function parseSearchTerms(search?: string): string[] {
  if (!search) return [];
  return search.trim().split(/\s+/).filter(Boolean);
}

/**
 * Build a case-insensitive "column LIKE %term%" SQL condition.
 * `%`, `_`, and `!` in the term are matched literally (escaped with `!`).
 */
export function likeContains(column: SQLWrapper, term: string): SQL {
  const pattern = `%${term.replace(/[!%_]/g, '!$&')}%`;
  return sql`${column} LIKE ${pattern} ESCAPE '!'`;
}
