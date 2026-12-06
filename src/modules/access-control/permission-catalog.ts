/**
 * Every permission the API checks, as `resource:action`.
 * The seed inserts this catalog; roles are composed from it.
 */
export const P = {
  usersRead: 'users:read',
  usersCreate: 'users:create',
  usersUpdate: 'users:update',
  usersDelete: 'users:delete',

  studentsRead: 'students:read',
  studentsCreate: 'students:create',
  studentsUpdate: 'students:update',
  studentsDelete: 'students:delete',

  teachersRead: 'teachers:read',
  teachersCreate: 'teachers:create',
  teachersUpdate: 'teachers:update',
  teachersDelete: 'teachers:delete',

  rolesRead: 'roles:read',
  rolesCreate: 'roles:create',
  rolesUpdate: 'roles:update',
  rolesDelete: 'roles:delete',

  permissionsRead: 'permissions:read',
  permissionsCreate: 'permissions:create',
  permissionsUpdate: 'permissions:update',
  permissionsDelete: 'permissions:delete',

  /** Assign roles and permission overrides to users. */
  accessAssign: 'access:assign',

  languagesRead: 'languages:read',
  languagesCreate: 'languages:create',
  languagesUpdate: 'languages:update',
  languagesDelete: 'languages:delete',

  dictionariesRead: 'dictionaries:read',
  /** See dictionaries with is_active = false and their content. */
  dictionariesReadInactive: 'dictionaries:read-inactive',
  dictionariesCreate: 'dictionaries:create',
  dictionariesUpdate: 'dictionaries:update',
  dictionariesDelete: 'dictionaries:delete',

  grammarRead: 'grammar:read',
  grammarCreate: 'grammar:create',
  grammarUpdate: 'grammar:update',
  grammarDelete: 'grammar:delete',

  /** Words and all word content: meanings, translations, examples, collocations, meaning properties. */
  wordsRead: 'words:read',
  wordsCreate: 'words:create',
  wordsUpdate: 'words:update',
  wordsDelete: 'words:delete',

  pronunciationsRead: 'pronunciations:read',
  pronunciationsCreate: 'pronunciations:create',
  pronunciationsUpdate: 'pronunciations:update',
  pronunciationsDelete: 'pronunciations:delete',

  domainsRead: 'domains:read',
  domainsCreate: 'domains:create',
  domainsUpdate: 'domains:update',
  domainsDelete: 'domains:delete',

  thesaurusRead: 'thesaurus:read',
  thesaurusCreate: 'thesaurus:create',
  thesaurusUpdate: 'thesaurus:update',
  thesaurusDelete: 'thesaurus:delete',

  /** Manage own word list categories, lists and items. */
  wordListsManage: 'word-lists:manage',
  /** Read and manage other users' word lists. */
  wordListsManageAny: 'word-lists:manage-any',

  /** Track own learning progress. */
  progressManage: 'progress:manage',
  /** Read and change other users' progress. */
  progressManageAny: 'progress:manage-any',

  filesUploadImage: 'files:upload-image',
  filesUploadAudio: 'files:upload-audio',
} as const;

export type PermissionKey = (typeof P)[keyof typeof P];

export const ALL_PERMISSIONS: PermissionKey[] = Object.values(P);

const contentReads: PermissionKey[] = [
  P.languagesRead,
  P.dictionariesRead,
  P.grammarRead,
  P.wordsRead,
  P.pronunciationsRead,
  P.domainsRead,
  P.thesaurusRead,
];

const learnerPermissions: PermissionKey[] = [
  ...contentReads,
  P.wordListsManage,
  P.progressManage,
  P.filesUploadImage,
];

const contentWrites: PermissionKey[] = ALL_PERMISSIONS.filter((p) =>
  /^(dictionaries|grammar|words|pronunciations|domains|thesaurus):(create|update|delete)$/.test(p),
);

/** Seeded roles (ASSUMPTION, see DECISIONS.md). */
export const ROLE_DEFINITIONS: Record<
  'admin' | 'teacher' | 'student',
  { description: string; permissions: PermissionKey[] }
> = {
  admin: { description: 'Full access to everything', permissions: ALL_PERMISSIONS },
  teacher: {
    description: 'Manages dictionary content; reads students',
    permissions: [
      ...learnerPermissions,
      ...contentWrites,
      P.dictionariesReadInactive,
      P.filesUploadAudio,
      P.studentsRead,
      P.studentsUpdate,
      P.usersRead,
    ],
  },
  student: {
    description: 'Reads active dictionaries; manages own word lists and progress',
    permissions: learnerPermissions,
  },
};

export function splitPermission(permission: string): { resource: string; action: string } {
  const [resource, action] = permission.split(':');
  return { resource, action };
}
