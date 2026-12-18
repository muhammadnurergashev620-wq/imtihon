import { ForbiddenException } from '@nestjs/common';
import { RequestUser } from '../decorator/current-user.decorator';
import { Roles } from '../enum';

/**
 * The learning center an ADMIN is limited to. SUPERADMIN (and other roles) get undefined: no limit here.
 * An ADMIN without a center sees no center data at all.
 */
export function adminCenterId(actor: RequestUser): number | undefined {
  if (actor.role !== Roles.ADMIN) {
    return undefined;
  }
  if (!actor.centerId) {
    throw new ForbiddenException('No learning center is assigned to this admin');
  }
  return actor.centerId;
}

/** Throws 403 when an ADMIN asks for a learning center other than their own. */
export function checkCenterAccess(actor: RequestUser, centerId: number) {
  const own = adminCenterId(actor);
  if (own !== undefined && own !== centerId) {
    throw new ForbiddenException('You can only see your own learning center');
  }
}
