export interface PermissionFacts {
  resource: string;
  action: string;
  isTeacherOnly: boolean;
  isStudentOnly: boolean;
}

export interface EffectivePermissionInput {
  rolePermissions: PermissionFacts[];
  overrides: Array<{ isAllowed: boolean; permission: PermissionFacts }>;
  isStudent: boolean;
  isTeacher: boolean;
}

export const permissionKey = (p: Pick<PermissionFacts, 'resource' | 'action'>): string =>
  `${p.resource}:${p.action}`;

/**
 * Business rule 11.
 * 1. Start with the union of all role permissions.
 * 2. Apply user overrides: is_allowed=false removes, is_allowed=true adds.
 * 3. Drop teacher-only permissions for non-teachers and student-only ones for non-students.
 */
export function resolveEffectivePermissions(input: EffectivePermissionInput): Set<string> {
  const facts = new Map<string, PermissionFacts>();
  for (const permission of input.rolePermissions) {
    facts.set(permissionKey(permission), permission);
  }
  for (const override of input.overrides) {
    const key = permissionKey(override.permission);
    if (override.isAllowed) facts.set(key, override.permission);
    else facts.delete(key);
  }
  const result = new Set<string>();
  for (const [key, permission] of facts) {
    if (permission.isTeacherOnly && !input.isTeacher) continue;
    if (permission.isStudentOnly && !input.isStudent) continue;
    result.add(key);
  }
  return result;
}
