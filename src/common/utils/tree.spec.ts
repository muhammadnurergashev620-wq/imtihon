import { BadRequestException } from '@nestjs/common';
import { assertNoCycle, buildTree } from './tree';

// 1 ─ 2 ─ 3 ;  4
const parents: Record<number, number | null> = { 1: null, 2: 1, 3: 2, 4: null };
const getParent = (id: number) => Promise.resolve(parents[id] ?? null);

describe('tree utils (rule 7)', () => {
  it('allows moving to an unrelated node or to the root', async () => {
    await expect(assertNoCycle(2, 4, getParent)).resolves.toBeUndefined();
    await expect(assertNoCycle(3, null, getParent)).resolves.toBeUndefined();
  });

  it('rejects self-parenting', async () => {
    await expect(assertNoCycle(2, 2, getParent)).rejects.toThrow(BadRequestException);
  });

  it('rejects moving a node under its descendant', async () => {
    await expect(assertNoCycle(1, 3, getParent)).rejects.toThrow(/cycle/);
  });

  it('builds a forest preserving order', () => {
    const tree = buildTree([
      { id: 1, parentId: null },
      { id: 2, parentId: 1 },
      { id: 3, parentId: 1 },
      { id: 4, parentId: null },
    ]);
    expect(tree.map((n) => n.id)).toEqual([1, 4]);
    expect(tree[0].children.map((n) => n.id)).toEqual([2, 3]);
  });
});
