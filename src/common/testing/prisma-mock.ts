/* Test-only helper (excluded from the build). */
import { AuthUser } from '../types/auth-user';

export type MockFn = jest.Mock;
export type PrismaMock = Record<string, Record<string, MockFn>> & {
  $transaction: MockFn;
  $queryRaw: MockFn;
  $executeRaw: MockFn;
};

/**
 * Auto-vivifying Prisma mock: `prisma.word.findUnique` is a jest.fn created on
 * first access. `$transaction(fn)` runs `fn` with the same mock.
 */
export function createPrismaMock(): PrismaMock {
  const models = new Map<string, Record<string, MockFn>>();
  const root: Record<string, unknown> = {
    $queryRaw: jest.fn().mockResolvedValue([]),
    $executeRaw: jest.fn().mockResolvedValue(0),
  };
  const proxy = new Proxy(root, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      if (!models.has(prop)) {
        const methods = new Map<string, MockFn>();
        models.set(
          prop,
          new Proxy({} as Record<string, MockFn>, {
            get(_t, method: string) {
              if (method === 'then') return undefined;
              if (!methods.has(method)) methods.set(method, jest.fn());
              return methods.get(method);
            },
          }),
        );
      }
      return models.get(prop);
    },
  });
  root.$transaction = jest.fn((arg: unknown) =>
    typeof arg === 'function'
      ? (arg as (tx: unknown) => unknown)(proxy)
      : Promise.all(arg as unknown[]),
  );
  return proxy as unknown as PrismaMock;
}

export function makeUser(
  overrides: Omit<Partial<AuthUser>, 'permissions'> & { permissions?: Iterable<string> } = {},
): AuthUser {
  return {
    id: 1,
    username: 'tester',
    isStudent: false,
    isTeacher: false,
    ...overrides,
    permissions: new Set(overrides.permissions ?? []),
  };
}
