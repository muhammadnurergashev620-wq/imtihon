import { BadRequestException } from '@nestjs/common';

/** Upper bound on tree depth; protects against corrupted data loops. */
export const MAX_TREE_DEPTH = 64;

/**
 * Ensures that making `newParentId` the parent of `nodeId` does not create a cycle.
 * Walks up the ancestors of the new parent; if `nodeId` is found, the move is rejected.
 *
 * @param getParentId returns the parent id of a node, or null for a root.
 */
export async function assertNoCycle(
  nodeId: number,
  newParentId: number | null,
  getParentId: (id: number) => Promise<number | null>,
): Promise<void> {
  if (newParentId === null) return;
  if (newParentId === nodeId) {
    throw new BadRequestException('A node cannot be its own parent');
  }
  let current: number | null = newParentId;
  for (let depth = 0; current !== null; depth++) {
    if (depth > MAX_TREE_DEPTH) {
      throw new BadRequestException(`Tree depth exceeds ${MAX_TREE_DEPTH}`);
    }
    if (current === nodeId) {
      throw new BadRequestException(
        'Moving the node under its own descendant would create a cycle',
      );
    }
    current = await getParentId(current);
  }
}

export type TreeNode<T> = T & { children: TreeNode<T>[] };

/** Builds a forest from flat rows; rows whose parent is missing become roots. */
export function buildTree<T extends { id: number; parentId: number | null }>(
  rows: readonly T[],
): TreeNode<T>[] {
  const nodes = new Map<number, TreeNode<T>>(rows.map((row) => [row.id, { ...row, children: [] }]));
  const roots: TreeNode<T>[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId === null ? undefined : nodes.get(node.parentId);
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}
