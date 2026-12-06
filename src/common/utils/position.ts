import { BadRequestException } from '@nestjs/common';

export interface MaxPositionResult {
  _max: { position: number | null };
}

/**
 * Returns the position for a new sibling: one greater than the current maximum,
 * or 1 for the first sibling.
 */
export async function nextPosition(getMax: () => Promise<MaxPositionResult>): Promise<number> {
  const result = await getMax();
  return (result._max.position ?? 0) + 1;
}

/**
 * Validates that `orderedIds` is an exact permutation of `currentIds`
 * (no duplicates, no missing or foreign ids).
 */
export function assertPermutation(
  currentIds: readonly number[],
  orderedIds: readonly number[],
): void {
  const current = new Set(currentIds);
  const ordered = new Set(orderedIds);
  const missing = currentIds.filter((id) => !ordered.has(id));
  const unknown = orderedIds.filter((id) => !current.has(id));
  if (ordered.size !== orderedIds.length || missing.length > 0 || unknown.length > 0) {
    throw new BadRequestException({
      message: 'ids must list every sibling exactly once',
      details: { missing, unknown, duplicates: ordered.size !== orderedIds.length },
    });
  }
}

/**
 * Rewrites positions 1..n following `orderedIds`. Must be called inside a transaction.
 * Only rows whose position actually changes are updated.
 */
export async function applyOrder(
  current: ReadonlyArray<{ id: number; position: number }>,
  orderedIds: readonly number[],
  update: (id: number, position: number) => Promise<unknown>,
): Promise<void> {
  assertPermutation(
    current.map((row) => row.id),
    orderedIds,
  );
  const positions = new Map(current.map((row) => [row.id, row.position]));
  for (const [index, id] of orderedIds.entries()) {
    const position = index + 1;
    if (positions.get(id) !== position) {
      await update(id, position);
    }
  }
}
