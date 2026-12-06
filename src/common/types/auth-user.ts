/** Authenticated principal attached to `request.user` by the JWT guard. */
export interface AuthUser {
  id: number;
  username: string;
  /** Effective permissions as `resource:action` strings (business rule 11). */
  permissions: ReadonlySet<string>;
  isStudent: boolean;
  isTeacher: boolean;
}

export interface JwtPayload {
  sub: number;
  username: string;
}
